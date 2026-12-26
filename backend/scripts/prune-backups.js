import "dotenv/config";

import {
  readdir,
  lstat,
  unlink,
} from "node:fs/promises";

import { join } from "node:path";
import { homedir } from "node:os";

const DAY = 24 * 60 * 60 * 1000;

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Production retention must be configured separately.",
    );
  }

  const apply = process.argv.includes("--apply");

  const directory = join(
    homedir(),
    ".devhire-backups",
    "postgresql",
  );

  const entries = await readdir(directory, {
    withFileTypes: true,
  });

  const files = new Set(
    entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name),
  );

  const backups = [];

  const pattern =
    /^devhire-(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z-[a-f0-9-]{36}\.dump$/;

  for (const filename of files) {
    const match = filename.match(pattern);

    if (!match || !files.has(`${filename}.sha256`)) {
      continue;
    }

    const [, y, m, d, h, min, s, ms] = match;

    const timestamp = Date.parse(
      `${y}-${m}-${d}T${h}:${min}:${s}.${ms}Z`,
    );

    if (!Number.isFinite(timestamp)) {
      continue;
    }

    backups.push({
      filename,
      timestamp,
    });
  }

  backups.sort((a, b) => b.timestamp - a.timestamp);

  const now = Date.now();
  const retained = new Set();
  const weeks = new Set();
  const months = new Set();

  for (const [index, backup] of backups.entries()) {
    const age = (now - backup.timestamp) / DAY;

    const date = new Date(backup.timestamp);

    const week = Math.floor(
      (backup.timestamp / DAY + 3) / 7,
    );

    const month = date.toISOString().slice(0, 7);

    if (index < 3 || age <= 7) {
      retained.add(backup.filename);
    }

    if (age <= 28 && !weeks.has(week)) {
      weeks.add(week);
      retained.add(backup.filename);
    }

    if (age <= 92 && !months.has(month)) {
      months.add(month);
      retained.add(backup.filename);
    }
  }

  const expired = backups.filter(
    (backup) => !retained.has(backup.filename),
  );

  console.log(
    "Retention mode:",
    apply ? "APPLY" : "PREVIEW",
  );

  console.log("Completed backups:", backups.length);
  console.log("Backups retained:", retained.size);
  console.log("Expired backups:", expired.length);

  for (const backup of expired) {
    const archive = join(directory, backup.filename);
    const checksum = `${archive}.sha256`;

    if (!apply) {
      console.log("Would remove:", backup.filename);
      continue;
    }

    const archiveInfo = await lstat(archive);
    const checksumInfo = await lstat(checksum);

    if (
      !archiveInfo.isFile() ||
      !checksumInfo.isFile()
    ) {
      throw new Error("Unsafe backup file detected.");
    }

    await unlink(archive);
    await unlink(checksum);

    console.log("Removed:", backup.filename);
  }

  console.log("Backup retention completed.");
}

main().catch(() => {
  console.error("Backup retention failed.");
  process.exitCode = 1;
});

import "dotenv/config";

import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  mkdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join, resolve } from "node:path";
import { homedir } from "node:os";

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env,
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "ignore", "ignore"],
    });

    child.once("error", () => {
      reject(new Error(`Unable to start ${command}.`));
    });

    child.once("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(`${command} failed with exit code ${code}.`),
        );
      }
    });
  });
}

async function sha256(file) {
  const hash = createHash("sha256");

  for await (const chunk of createReadStream(file)) {
    hash.update(chunk);
  }

  return hash.digest("hex");
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Production backup storage must be configured first.",
    );
  }

  const url = new URL(process.env.DATABASE_URL || "");

  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    throw new Error(
      "This backup script currently supports local PostgreSQL only.",
    );
  }

  const database = decodeURIComponent(url.pathname.slice(1));
  const user = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);

  if (!database || !user) {
    throw new Error("Invalid database configuration.");
  }

  const backupDirectory = resolve(
    homedir(),
    ".devhire-backups",
    "postgresql",
  );

  await mkdir(backupDirectory, {
    recursive: true,
    mode: 0o700,
  });

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const filename =
    `devhire-${timestamp}-${randomUUID()}.dump`;

  const destination = join(backupDirectory, filename);
  const temporary = `${destination}.partial`;
  const checksumFile = `${destination}.sha256`;

  const env = {
    ...process.env,
    PGHOST: url.hostname.replace(/^\[|\]$/g, ""),
    PGPORT: url.port || "5432",
    PGDATABASE: database,
    PGUSER: user,
    PGPASSWORD: password,
    PGSSLMODE: "disable",
    PGCONNECT_TIMEOUT: "10",
  };

  delete env.DATABASE_URL;
  delete env.PGSERVICE;
  delete env.PGSERVICEFILE;
  delete env.PGHOSTADDR;
  delete env.PGOPTIONS;

  let published = false;

  try {
    console.log("Creating PostgreSQL backup...");

    await run(
      "pg_dump",
      [
        "--format=custom",
        "--compress=6",
        "--no-password",
        "--file",
        temporary,
      ],
      env,
    );

    const info = await stat(temporary);

    if (!info.isFile() || info.size === 0) {
      throw new Error("Backup archive is empty.");
    }

    await run(
      "pg_restore",
      ["--list", temporary],
      env,
    );

    const checksum = await sha256(temporary);

    await rename(temporary, destination);
    published = true;

    await writeFile(
      checksumFile,
      `${checksum}  ${filename}\n`,
      {
        encoding: "utf8",
        flag: "wx",
        mode: 0o600,
      },
    );

    console.log("Database backup: SUCCESS");
    console.log("Archive validation: PASSED");
    console.log("Backup size:", info.size, "bytes");
    console.log("SHA-256:", checksum);
    console.log("Backup location:", destination);
  } catch (error) {
    await rm(temporary, { force: true });

    if (published) {
      await rm(destination, { force: true });
      await rm(checksumFile, { force: true });
    }

    throw error;
  }
}

main().catch(() => {
  console.error("Database backup failed.");
  process.exitCode = 1;
});

import "dotenv/config";

import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  readdir,
  readFile,
  lstat,
} from "node:fs/promises";
import { join } from "node:path";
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
    throw new Error("Production restoration is not permitted.");
  }

  const url = new URL(process.env.DATABASE_URL || "");

  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  ) {
    throw new Error("Only local database restoration is supported.");
  }

  const sourceDatabase = decodeURIComponent(
    url.pathname.slice(1),
  );

  const backupDirectory = join(
    homedir(),
    ".devhire-backups",
    "postgresql",
  );

  const entries = await readdir(backupDirectory, {
    withFileTypes: true,
  });

  const backups = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        /^devhire-[0-9TZ-]+-[a-f0-9-]{36}\.dump$/.test(
          entry.name,
        ),
    )
    .map((entry) => entry.name)
    .filter((name) =>
      entries.some(
        (entry) =>
          entry.isFile() &&
          entry.name === `${name}.sha256`,
      ),
    )
    .sort()
    .reverse();

  if (!backups.length) {
    throw new Error("No completed database backups found.");
  }

  const filename = backups[0];
  const archive = join(backupDirectory, filename);
  const checksumFile = `${archive}.sha256`;

  if (!(await lstat(archive)).isFile()) {
    throw new Error("Invalid backup archive.");
  }

  if (!(await lstat(checksumFile)).isFile()) {
    throw new Error("Invalid checksum file.");
  }

  const checksumContent = await readFile(
    checksumFile,
    "utf8",
  );

  const expected = checksumContent.trim().split(/\s+/)[0];

  if (!/^[a-f0-9]{64}$/.test(expected)) {
    throw new Error("Invalid backup checksum.");
  }

  const actual = await sha256(archive);

  if (expected !== actual) {
    throw new Error("Backup integrity verification failed.");
  }

  console.log("Backup checksum: VERIFIED");

  const recoveryDatabase =
    `devhire_recovery_${randomUUID().replace(/-/g, "")}`;

  if (recoveryDatabase === sourceDatabase) {
    throw new Error("Unsafe recovery database name.");
  }

  const env = { ...process.env };

  for (const key of Object.keys(env)) {
    if (/^PG/i.test(key)) {
      delete env[key];
    }
  }

  Object.assign(env, {
    PGHOST: url.hostname.replace(/^\[|\]$/g, ""),
    PGPORT: url.port || "5432",
    PGDATABASE: "postgres",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: "disable",
    PGCONNECT_TIMEOUT: "10",
  });

  delete env.DATABASE_URL;

  await run(
    "pg_restore",
    ["--list", archive],
    env,
  );

  console.log("Backup archive: VALID");
  console.log("Recovery database:", recoveryDatabase);

  await run(
    "psql",
    [
      "-X",
      "--no-password",
      "--set=ON_ERROR_STOP=1",
      "--command",
      `CREATE DATABASE "${recoveryDatabase}" TEMPLATE template0;`,
    ],
    env,
  );

  console.log("Isolated recovery database created.");

  const recoveryEnv = {
    ...env,
    PGDATABASE: recoveryDatabase,
  };

  await run(
    "pg_restore",
    [
      "--no-password",
      "--exit-on-error",
      "--single-transaction",
      "--no-owner",
      "--no-privileges",
      "--dbname",
      recoveryDatabase,
      archive,
    ],
    recoveryEnv,
  );

  await run(
    "psql",
    [
      "-X",
      "--no-password",
      "--set=ON_ERROR_STOP=1",
      "--command",
      "SELECT COUNT(*) FROM public.users; SELECT COUNT(*) FROM public.jobs; SELECT COUNT(*) FROM public.applications;",
    ],
    recoveryEnv,
  );

  console.log("Database restoration: SUCCESS");
  console.log("Core database tables: ACCESSIBLE");
  console.log("Original database: UNCHANGED");
  console.log("Recovery database:", recoveryDatabase);
}

main().catch((error) => {
  console.error("Database restoration failed.");

  if (/failed with exit code/.test(error.message)) {
    console.error(error.message);
  }

  process.exitCode = 1;
});

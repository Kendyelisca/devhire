import {
  mkdir,
  writeFile,
  open,
  unlink,
} from "node:fs/promises";

import { constants } from "node:fs";
import path from "node:path";

import {
  storageConfig,
  MAX_CV_SIZE,
} from "../../config/storage.config.js";

import {
  validateStorageKey,
  validateCVBuffer,
  storageError,
} from "./storageUtils.js";

function resolveFilePath(key) {
  return path.join(
    storageConfig.localDirectory,
    validateStorageKey(key),
  );
}

export const localStorage = {
  async put(key, buffer) {
    const filePath = resolveFilePath(key);

    validateCVBuffer(buffer);

    await mkdir(storageConfig.localDirectory, {
      recursive: true,
      mode: 0o700,
    });

    await writeFile(filePath, buffer, {
      flag: "wx",
      mode: 0o600,
    });
  },

  async get(key) {
    const filePath = resolveFilePath(key);

    let handle;

    try {
      handle = await open(
        filePath,
        constants.O_RDONLY | (constants.O_NOFOLLOW || 0),
      );

      const stat = await handle.stat();

      if (
        !stat.isFile() ||
        stat.size < 5 ||
        stat.size > MAX_CV_SIZE
      ) {
        throw storageError("Invalid stored CV.");
      }

      const buffer = Buffer.alloc(stat.size);
      let offset = 0;

      while (offset < buffer.length) {
        const { bytesRead } = await handle.read(
          buffer,
          offset,
          buffer.length - offset,
          offset,
        );

        if (!bytesRead) {
          throw storageError("Incomplete stored CV.");
        }

        offset += bytesRead;
      }

      const finalStat = await handle.stat();

      if (finalStat.size !== stat.size) {
        throw storageError("Stored CV changed during download.");
      }

      return buffer;
    } catch (error) {
      if (error.code === "ENOENT") {
        throw storageError("CV not found.", 404);
      }

      throw error;
    } finally {
      await handle?.close();
    }
  },

  async remove(key) {
    const filePath = resolveFilePath(key);

    try {
      await unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  },
};

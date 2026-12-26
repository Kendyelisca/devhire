import { storageConfig } from "../../config/storage.config.js";

import { scanCV } from "./cvScanner.service.js";
import { localStorage } from "./localStorage.js";
import { r2Storage } from "./r2Storage.js";

import {
  generateStorageKey,
  validateStorageKey,
  validateCVBuffer,
  sanitizeCVFileName,
  storageError,
} from "./storageUtils.js";

function getAdapter(provider) {
  switch (provider) {
    case "LOCAL":
      return localStorage;

    case "R2":
      return r2Storage;

    default:
      throw storageError("Unsupported CV storage provider.");
  }
}

export async function storeCV(file) {
  const buffer = validateCVBuffer(file?.buffer);

  await scanCV(buffer);

  const storageProvider = storageConfig.provider;
  const storageKey = generateStorageKey();

  const metadata = {
    storageProvider,
    storageKey,
    fileName: sanitizeCVFileName(file.originalname),
    mimeType: "application/pdf",
    fileSize: buffer.length,
  };

  await getAdapter(storageProvider).put(
    storageKey,
    buffer,
  );

  return metadata;
}

export async function retrieveCV(cv) {
  const provider = cv.storageProvider;

  validateStorageKey(cv.storageKey);

  const buffer = await getAdapter(provider).get(
    cv.storageKey,
  );

  validateCVBuffer(buffer);

  if (buffer.length !== cv.fileSize) {
    throw storageError("Stored CV integrity check failed.");
  }

  await scanCV(buffer);

  return {
    buffer,
    fileName: sanitizeCVFileName(cv.fileName),
    mimeType: "application/pdf",
    fileSize: buffer.length,
  };
}

export async function removeCV(cv) {
  validateStorageKey(cv.storageKey);

  await getAdapter(cv.storageProvider).remove(
    cv.storageKey,
  );
}

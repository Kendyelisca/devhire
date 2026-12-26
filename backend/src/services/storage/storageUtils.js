import { randomUUID } from "node:crypto";
import { MAX_CV_SIZE } from "../../config/storage.config.js";

export function storageError(message, status = 500) {
  return Object.assign(new Error(message), { status });
}

export function generateStorageKey() {
  return `${randomUUID()}.pdf`;
}

export function validateStorageKey(key) {
  if (
    typeof key !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.pdf$/i.test(key)
  ) {
    throw storageError("Invalid CV storage reference.");
  }

  return key;
}

export function validateCVBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    throw storageError("Invalid CV file.", 400);
  }

  if (buffer.length > MAX_CV_SIZE) {
    throw storageError("Your CV must not exceed 5 MB.", 413);
  }

  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw storageError("The uploaded file is not a valid PDF.", 400);
  }

  return buffer;
}

export function sanitizeCVFileName(fileName) {
  const name = String(fileName || "")
    .split(/[\\/]/)
    .pop()
    .replace(/[\x00-\x1F\x7F]/g, "")
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\.pdf$/i, "")
    .trim()
    .slice(0, 240);

  return `${name || "candidate-cv"}.pdf`;
}

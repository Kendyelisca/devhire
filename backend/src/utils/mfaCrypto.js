import "dotenv/config";

import {
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
} from "node:crypto";

function getEncryptionKey() {
  const configured = process.env.MFA_ENCRYPTION_KEY;

  if (!configured) {
    throw new Error("MFA encryption key is not configured.");
  }

  const key = Buffer.from(configured, "base64");

  if (
    key.length !== 32 ||
    key.toString("base64") !== configured
  ) {
    throw new Error("Invalid MFA encryption key.");
  }

  return key;
}

export function validateMfaEncryptionKey() {
  getEncryptionKey();
}

export function encryptMfaSecret(secret, userId) {
  const key = getEncryptionKey();
  const iv = randomBytes(12);

  const cipher = createCipheriv(
    "aes-256-gcm",
    key,
    iv,
  );

  cipher.setAAD(
    Buffer.from(`devhire:mfa:v1:${userId}`, "utf8"),
  );

  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();

  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptMfaSecret(value, userId) {
  const parts = value.split(".");

  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted MFA secret.");
  }

  const [, ivValue, tagValue, encryptedValue] = parts;

  const iv = Buffer.from(ivValue, "base64url");
  const tag = Buffer.from(tagValue, "base64url");

  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error("Invalid encrypted MFA secret.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv,
    { authTagLength: 16 },
  );

  decipher.setAAD(
    Buffer.from(`devhire:mfa:v1:${userId}`, "utf8"),
  );

  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(
      Buffer.from(encryptedValue, "base64url"),
    ),
    decipher.final(),
  ]).toString("utf8");
}

export function generateChallengeToken() {
  return randomBytes(32).toString("base64url");
}

export function hashChallengeToken(token) {
  return createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function normalizeRecoveryCode(code) {
  return code
    .trim()
    .replace(/[\s-]/g, "")
    .toUpperCase();
}

export function generateRecoveryCodes(count = 10) {
  const codes = new Set();

  while (codes.size < count) {
    const value = randomBytes(16)
      .toString("hex")
      .toUpperCase();

    codes.add(value.match(/.{4}/g).join("-"));
  }

  return [...codes];
}

export function hashRecoveryCode(code, userId) {
  return createHmac(
    "sha256",
    getEncryptionKey(),
  )
    .update(
      `devhire:recovery:v1:${userId}:${normalizeRecoveryCode(code)}`,
      "utf8",
    )
    .digest("hex");
}

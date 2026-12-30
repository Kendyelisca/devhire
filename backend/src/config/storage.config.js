import "dotenv/config";
import { fileURLToPath } from "node:url";

const isProduction = process.env.NODE_ENV === "production";

const provider = (
  process.env.CV_STORAGE_PROVIDER ||
  (isProduction ? "R2" : "LOCAL")
).trim().toUpperCase();

if (!["LOCAL", "R2"].includes(provider)) {
  throw new Error("Invalid CV_STORAGE_PROVIDER.");
}

if (isProduction && provider !== "R2") {
  throw new Error("Production CV storage must use R2.");
}

export const MAX_CV_SIZE = 5 * 1024 * 1024;

export const storageConfig = Object.freeze({
  provider,

  localDirectory: fileURLToPath(
    new URL("../../uploads/cvs/", import.meta.url),
  ),

  r2: Object.freeze({
    accountId: process.env.R2_ACCOUNT_ID?.trim() || "",
    accessKeyId: process.env.R2_ACCESS_KEY_ID?.trim() || "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY?.trim() || "",
    bucket: process.env.R2_BUCKET_NAME?.trim() || "",
  }),
});

export function validateR2Config() {
  const config = storageConfig.r2;

  if (!/^[a-f0-9]{32}$/i.test(config.accountId)) {
    throw new Error("Invalid or missing R2_ACCOUNT_ID.");
  }

  if (!config.accessKeyId || !config.secretAccessKey) {
    throw new Error("Missing R2 storage credentials.");
  }

  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(config.bucket)) {
    throw new Error("Invalid or missing R2_BUCKET_NAME.");
  }

  if (
    isProduction &&
    config.bucket !== "devhire-production-cvs"
  ) {
    throw new Error(
      "Production R2 storage must use devhire-production-cvs.",
    );
  }

  return config;
}

if (provider === "R2") {
  validateR2Config();
}

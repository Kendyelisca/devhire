import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import {
  validateR2Config,
  MAX_CV_SIZE,
} from "../../config/storage.config.js";

import {
  validateStorageKey,
  validateCVBuffer,
  storageError,
} from "./storageUtils.js";

let client;

function getClient() {
  const config = validateR2Config();

  if (!client) {
    client = new S3Client({
      region: "auto",

      endpoint:
        `https://${config.accountId}.r2.cloudflarestorage.com`,

      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },

      maxAttempts: 2,

      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }

  return {
    client,
    bucket: config.bucket,
  };
}

function mapStorageError(error) {
  if (error.status) {
    return error;
  }

  if (
    error.name === "NoSuchKey" ||
    error.name === "NotFound" ||
    error.$metadata?.httpStatusCode === 404
  ) {
    return storageError("CV not found.", 404);
  }

  return storageError(
    "CV storage is temporarily unavailable.",
    503,
  );
}

export const r2Storage = {
  async put(key, buffer) {
    validateStorageKey(key);
    validateCVBuffer(buffer);

    const { client, bucket } = getClient();

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: "application/pdf",
          ContentLength: buffer.length,
          ContentDisposition: "attachment",
          CacheControl: "private, no-store",
          IfNoneMatch: "*",
        }),
        {
          abortSignal: AbortSignal.timeout(30000),
        },
      );
    } catch (error) {
      throw mapStorageError(error);
    }
  },

  async get(key) {
    validateStorageKey(key);

    const { client, bucket } = getClient();

    const abortSignal = AbortSignal.timeout(30000);

    let body;

    function abortBody() {
      body?.destroy?.();
    }

    try {
      const result = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
        {
          abortSignal,
        },
      );

      body = result.Body;

      abortSignal.addEventListener("abort", abortBody, {
        once: true,
      });

      abortSignal.throwIfAborted();

      if (
        !body ||
        !Number.isSafeInteger(result.ContentLength) ||
        result.ContentLength < 5 ||
        result.ContentLength > MAX_CV_SIZE
      ) {
        throw storageError("Invalid stored CV.");
      }

      const buffer = Buffer.alloc(result.ContentLength);

      let offset = 0;

      for await (const chunk of body) {
        abortSignal.throwIfAborted();

        const data = Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(chunk);

        if (data.length > buffer.length - offset) {
          throw storageError("Stored CV exceeds expected size.");
        }

        data.copy(buffer, offset);

        offset += data.length;
      }

      abortSignal.throwIfAborted();

      if (offset !== buffer.length) {
        throw storageError("Incomplete stored CV.");
      }

      return buffer;
    } catch (error) {
      throw mapStorageError(error);
    } finally {
      abortSignal.removeEventListener("abort", abortBody);

      body?.destroy?.();
    }
  },


  async remove(key) {
    validateStorageKey(key);

    const { client, bucket } = getClient();

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
        {
          abortSignal: AbortSignal.timeout(15000),
        },
      );
    } catch (error) {
      throw mapStorageError(error);
    }
  },
};

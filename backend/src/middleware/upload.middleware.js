import multer from "multer";
import path from "node:path";

import { MAX_CV_SIZE } from "../config/storage.config.js";

import {
  validateCVBuffer,
  storageError,
} from "../services/storage/storageUtils.js";

// Protect memory before Multer buffers uploaded files.
const MAX_CONCURRENT_CV_UPLOADS = 2;

let activeUploads = 0;

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_CV_SIZE,
    files: 1,
    fields: 5,
    fieldSize: 20 * 1024,
    parts: 6,
  },

  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (extension !== ".pdf" || file.mimetype !== "application/pdf") {
      return callback(storageError("Only PDF CV files are allowed.", 400));
    }

    callback(null, true);
  },
});

const parseUpload = upload.single("cv");

function parseCVUpload(req, res) {
  return new Promise((resolve, reject) => {
    let settled = false;

    function onRequestClose() {
      if (!req.complete) {
        finish(storageError("CV upload interrupted.", 400));
      }
    }

    function finish(error) {
      if (settled) return;

      settled = true;

      req.off("close", onRequestClose);

      if (error) {
        reject(error);
      } else {
        resolve();
      }
    }

    req.once("close", onRequestClose);

    if (req.destroyed && !req.complete) {
      return finish(storageError("CV upload interrupted.", 400));
    }

    try {
      parseUpload(req, res, (error) => {
        if (settled) {
          delete req.file;
          return;
        }

        finish(error);
      });
    } catch (error) {
      finish(error);
    }
  });
}

export const withCVUpload = (handler) => {
  return async (req, res, next) => {
    if (activeUploads >= MAX_CONCURRENT_CV_UPLOADS) {
      res.setHeader("Retry-After", "5");

      return res.status(503).json({
        message: "CV upload service is busy. Please try again shortly.",
      });
    }

    activeUploads += 1;

    try {
      await parseCVUpload(req, res);

      if (res.destroyed || res.writableEnded) {
        return;
      }

      if (!req.file) {
        return res.status(400).json({
          message: "Please upload your CV.",
        });
      }

      validateCVBuffer(req.file.buffer);

      // Hold the upload slot until application processing completes.
      await handler(req, res, next);
    } catch (error) {
      if (res.destroyed || res.writableEnded) {
        return;
      }

      if (error instanceof multer.MulterError) {
        return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
          message:
            error.code === "LIMIT_FILE_SIZE"
              ? "Your CV must not exceed 5 MB."
              : "Invalid file upload.",
        });
      }

      return next(error);
    } finally {
      // Release the file reference and upload slot.
      delete req.file;
      activeUploads -= 1;
    }
  };
};

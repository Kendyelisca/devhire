import multer from "multer";
import path from "node:path";

import {
  MAX_CV_SIZE,
} from "../config/storage.config.js";

import {
  validateCVBuffer,
} from "../services/storage/storageUtils.js";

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
    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    if (
      extension !== ".pdf" ||
      file.mimetype !== "application/pdf"
    ) {
      const error = new Error(
        "Only PDF CV files are allowed.",
      );

      error.status = 400;

      return callback(error);
    }

    callback(null, true);
  },
});

export const uploadCV = (req, res, next) => {
  upload.single("cv")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      return res
        .status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400)
        .json({
          message:
            error.code === "LIMIT_FILE_SIZE"
              ? "Your CV must not exceed 5 MB."
              : "Invalid file upload.",
        });
    }

    if (error) {
      return next(error);
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload your CV.",
      });
    }

    try {
      validateCVBuffer(req.file.buffer);
      return next();
    } catch (validationError) {
      return next(validationError);
    }
  });
};

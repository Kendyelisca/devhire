import multer from "multer";
import path from "node:path";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 5,
    fieldSize: 20 * 1024,
    parts: 6,
  },

  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (extension !== ".pdf" || file.mimetype !== "application/pdf") {
      const error = new Error("Only PDF CV files are allowed.");

      error.status = 400;

      return callback(error);
    }

    callback(null, true);
  },
});

export const uploadCV = (req, res, next) => {
  upload.single("cv")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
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

    const signature = req.file.buffer.subarray(0, 5).toString("ascii");

    if (signature !== "%PDF-") {
      return res.status(400).json({
        message: "The uploaded file is not a valid PDF.",
      });
    }

    next();
  });
};

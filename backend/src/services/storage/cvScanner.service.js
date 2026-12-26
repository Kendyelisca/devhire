import "dotenv/config";
import net from "node:net";

import {
  validateCVBuffer,
  storageError,
} from "./storageUtils.js";

const isProduction =
  process.env.NODE_ENV === "production";

const scanMode = (
  process.env.CV_SCAN_MODE ||
  (isProduction ? "required" : "disabled")
).trim().toLowerCase();

if (!["required", "disabled"].includes(scanMode)) {
  throw new Error("Invalid CV_SCAN_MODE.");
}

if (isProduction && scanMode !== "required") {
  throw new Error(
    "CV malware scanning is required in production.",
  );
}

const host =
  process.env.CLAMAV_HOST?.trim() || "127.0.0.1";

const port = Number(
  process.env.CLAMAV_PORT || 3310,
);

if (
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  throw new Error("Invalid CLAMAV_PORT.");
}

function unavailableError() {
  return storageError(
    "CV security screening is temporarily unavailable. Please try again later.",
    503,
  );
}

export async function scanCV(buffer) {
  validateCVBuffer(buffer);

  if (scanMode === "disabled") {
    return {
      scanned: false,
      status: "SKIPPED",
    };
  }

  return new Promise((resolve, reject) => {
    const socket = net.createConnection({
      host,
      port,
    });

    let settled = false;
    let response = Buffer.alloc(0);

    const deadline = setTimeout(() => {
      finish(unavailableError());
    }, 30000);

    function finish(error, result) {
      if (settled) return;

      settled = true;

      clearTimeout(deadline);
      socket.destroy();

      if (error) {
        reject(error);
      } else {
        resolve(result);
      }
    }

    socket.once("connect", () => {
      const length = Buffer.alloc(4);
      length.writeUInt32BE(buffer.length);

      socket.write(
        Buffer.concat([
          Buffer.from("zINSTREAM\0"),
          length,
          buffer,
          Buffer.alloc(4),
        ]),
      );
    });

    socket.on("data", (chunk) => {
      if (response.length + chunk.length > 4096) {
        return finish(unavailableError());
      }

      response = Buffer.concat([
        response,
        chunk,
      ]);

      const terminator = response.indexOf(0);

      if (terminator === -1) return;

      const result = response
        .subarray(0, terminator)
        .toString("utf8")
        .trim();

      if (result === "stream: OK") {
        return finish(null, {
          scanned: true,
          status: "CLEAN",
        });
      }

      if (
        result.startsWith("stream: ") &&
        result.endsWith(" FOUND")
      ) {
        return finish(
          storageError(
            "Your CV failed security screening. Please upload a clean PDF.",
            422,
          ),
        );
      }

      finish(unavailableError());
    });

    socket.once("error", () => {
      finish(unavailableError());
    });

    socket.once("close", () => {
      if (!settled) {
        finish(unavailableError());
      }
    });
  });
}

export const cvScanMode = scanMode;

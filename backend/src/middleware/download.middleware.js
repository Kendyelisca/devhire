const MAX_CONCURRENT_CV_DOWNLOADS = 2;
const DOWNLOAD_TIMEOUT_MS = 120_000;

let activeDownloads = 0;

export const withCVDownload = (handler) => {
  return async (req, res, next) => {
    if (activeDownloads >= MAX_CONCURRENT_CV_DOWNLOADS) {
      res.setHeader("Retry-After", "5");

      return res.status(503).json({
        message:
          "CV download service is busy. Please try again shortly.",
      });
    }

    activeDownloads += 1;

    let resolveResponse;

    const responseDone = new Promise((resolve) => {
      resolveResponse = resolve;
    });

    const deadline = setTimeout(() => {
      if (!res.writableFinished && !res.destroyed) {
        res.destroy();
      }
    }, DOWNLOAD_TIMEOUT_MS);

    function onResponseDone() {
      clearTimeout(deadline);

      res.off("finish", onResponseDone);
      res.off("close", onResponseDone);

      resolveResponse();
    }

    res.once("finish", onResponseDone);
    res.once("close", onResponseDone);

    if (res.writableFinished || res.destroyed) {
      onResponseDone();
    }

    try {
      if (!res.destroyed && !res.writableEnded) {
        await handler(req, res, next);
      }
    } catch (error) {
      if (!res.destroyed && !res.writableEnded) {
        next(error);
      }
    } finally {
      await responseDone;

      activeDownloads -= 1;
    }
  };
};

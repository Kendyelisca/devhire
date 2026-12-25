import {
  getPlatformStatistics,
} from "../services/admin.service.js";

export async function getStatistics(req, res, next) {
  try {
    const statistics = await getPlatformStatistics();

    return res.status(200).json({
      success: true,
      statistics,
    });
  } catch (error) {
    next(error);
  }
}

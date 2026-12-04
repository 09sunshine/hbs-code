import { Router, Request, Response, NextFunction } from "express";
import { StorageService } from "../../services/storage.service.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/rbac.middleware.js";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";

export const uploadsRouter = Router();

uploadsRouter.post("/image", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    // If multipart/form-data or base64 JSON payload is passed
    const { base64Data, fileName = "upload.png", mimeType = "image/png" } = req.body;

    if (!base64Data || typeof base64Data !== "string") {
      throw AppError.badRequest("base64Data image payload is required.");
    }

    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");

    // Strictly enforce max 5MB payload
    if (buffer.length > 5 * 1024 * 1024) {
      throw AppError.badRequest("Uploaded image file size must be less than 5MB.");
    }

    const normalizedMime = String(mimeType).toLowerCase();
    const allowedMimes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowedMimes.includes(normalizedMime)) {
      throw AppError.badRequest("Only PNG, JPG, JPEG, and WebP image formats are allowed.");
    }

    const file = await StorageService.uploadFile(buffer, fileName, normalizedMime === "image/jpg" ? "image/jpeg" : normalizedMime);
    return sendSuccess(res, file, "Image uploaded successfully.", 201);
  } catch (err) {
    next(err);
  }
});

uploadsRouter.post(
  "/event-thumbnail",
  authenticate,
  requireRole(["ADMIN", "SUPER_ADMIN"]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { base64Data, fileName = "thumbnail.jpg", mimeType = "image/jpeg" } = req.body;

      if (!base64Data || typeof base64Data !== "string") {
        throw AppError.badRequest("base64Data image payload is required.");
      }

      const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(cleanBase64, "base64");

      // Strictly enforce file size < 1MB (1,048,576 bytes)
      if (buffer.length > 1048576) {
        throw AppError.badRequest("Thumbnail image file size must be less than 1MB.");
      }

      // Strictly enforce PNG, JPG, JPEG, WebP formats
      const normalizedMime = String(mimeType).toLowerCase();
      const allowedMimes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
      if (!allowedMimes.includes(normalizedMime)) {
        throw AppError.badRequest("Only PNG, JPG, and JPEG image formats are allowed for event thumbnails.");
      }

      const file = await StorageService.uploadFile(
        buffer,
        fileName,
        normalizedMime === "image/jpg" ? "image/jpeg" : normalizedMime,
        "event-thumbnails",
      );
      return sendSuccess(res, file, "Event thumbnail uploaded to Supabase storage successfully.", 201);
    } catch (err) {
      next(err);
    }
  },
);


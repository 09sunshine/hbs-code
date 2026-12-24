import { Router, Request, Response, NextFunction } from "express";
import { StorageService } from "../../services/storage.service.js";
import { authenticate, optionalAuthenticate } from "../../middleware/auth.middleware.js";
import { requireRole } from "../../middleware/rbac.middleware.js";
import { mediaUploadLimiter } from "../../middleware/rate-limiter.middleware.js";
import { sendSuccess } from "../../utils/response.js";
import { AppError } from "../../errors/app-error.js";

export const uploadsRouter = Router();

const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const ALLOWED_FOLDERS = new Set([
  "media",
  "partner-logos",
  "speaker-headshots",
  "exhibitor-logos",
  "sponsor-logos",
  "volunteer-photos",
  "project-images",
  "staff-photos",
]);
const ALLOWED_PURPOSES: Record<string, string> = {
  "speaker-headshot": "speaker-headshots",
  "partner-logo": "partner-logos",
  "sponsor-logo": "sponsor-logos",
  "exhibitor-logo": "exhibitor-logos",
  "volunteer-photo": "volunteer-photos",
  "project-image": "project-images",
  "staff-photo": "staff-photos",
};

function parseValidatedImagePayload(body: any, maxBytes: number) {
  const { base64Data, fileName = "upload.png", mimeType = "image/png" } = body || {};

  if (!base64Data || typeof base64Data !== "string") {
    throw AppError.badRequest("base64Data image payload is required.");
  }

  // Strictly block SVG / non-raster base64 payloads even if mimeType is spoofed
  if (/^data:image\/svg/i.test(base64Data) || /^data:(text|application)\//i.test(base64Data)) {
    throw AppError.badRequest("SVG, HTML, and script payloads are strictly prohibited. Upload PNG, JPG, JPEG, or WebP.");
  }

  const normalizedMime = String(mimeType).toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIMES.has(normalizedMime)) {
    throw AppError.badRequest("Only PNG, JPG, JPEG, and WebP image formats are allowed.");
  }

  const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
  const buffer = Buffer.from(cleanBase64, "base64");

  if (buffer.length === 0) {
    throw AppError.badRequest("Uploaded image cannot be empty.");
  }

  if (buffer.length > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    throw AppError.badRequest(`Uploaded image file size must be less than ${maxMb}MB.`);
  }

  const safeMime = normalizedMime === "image/jpg" ? "image/jpeg" : normalizedMime;
  if (!StorageService.validateMagicBytes(buffer, safeMime)) {
    throw AppError.badRequest("File signature does not match declared PNG/JPG/WebP image format.");
  }

  const safeOrigName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "upload.png";
  return { buffer, safeOrigName, safeMime };
}

/**
 * Public/Applicant rate-limited image uploader for Speaker headshots & Partner logos.
 * Enforces strict 2MB limit, PNG/JPG/JPEG/WebP magic-byte verification, and UUID storage names.
 */
uploadsRouter.post(
  "/application-media",
  mediaUploadLimiter,
  optionalAuthenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const purposeRaw = String(req.body?.purpose || "").toLowerCase().trim();
      const targetFolder = ALLOWED_PURPOSES[purposeRaw];
      if (!targetFolder) {
        throw AppError.badRequest("Invalid upload purpose. Must be 'speaker-headshot' or 'partner-logo'.");
      }

      const { buffer, safeOrigName, safeMime } = parseValidatedImagePayload(req.body, 2 * 1024 * 1024);
      const file = await StorageService.uploadFile(buffer, safeOrigName, safeMime, targetFolder);
      return sendSuccess(res, file, "Application media uploaded securely.", 201);
    } catch (err) {
      next(err);
    }
  },
);

uploadsRouter.post("/image", mediaUploadLimiter, authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestedFolder = String(req.body?.folder || "media").toLowerCase().trim();
    const targetFolder = ALLOWED_FOLDERS.has(requestedFolder) ? requestedFolder : "media";
    const { buffer, safeOrigName, safeMime } = parseValidatedImagePayload(req.body, 5 * 1024 * 1024);

    const file = await StorageService.uploadFile(buffer, safeOrigName, safeMime, targetFolder);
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


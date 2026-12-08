import path from "path";
import crypto from "crypto";
import fs from "fs/promises";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export interface StoredFile {
  fileName: string;
  originalName: string;
  fileUrl: string;
  mimeType: string;
  size: number;
  storageDriver: "supabase" | "local";
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export class StorageService {
  private static supabaseInstance: SupabaseClient | null = null;
  private static bucketVerified = false;
  private static localDir = path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR);

  /**
   * Initializes and returns the Supabase Storage client
   */
  static getSupabaseClient(): SupabaseClient | null {
    if (this.supabaseInstance) return this.supabaseInstance;

    if (
      env.SUPABASE_URL &&
      env.SUPABASE_URL.startsWith("http") &&
      !env.SUPABASE_URL.includes("your-project") &&
      (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY)
    ) {
      try {
        const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY!;
        this.supabaseInstance = createClient(env.SUPABASE_URL, key, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        });
        logger.info({ bucket: env.SUPABASE_STORAGE_BUCKET }, "Supabase Storage client initialized successfully.");
        return this.supabaseInstance;
      } catch (err: any) {
        logger.warn({ error: err.message }, "Failed to initialize Supabase Storage client. Using fallback.");
      }
    }
    return null;
  }

  /**
   * Ensures the storage bucket exists and is configured with public read access in Supabase
   */
  static async ensureBucketExists(supabase: SupabaseClient): Promise<void> {
    if (this.bucketVerified) return;
    try {
      const bucketName = env.SUPABASE_STORAGE_BUCKET;
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();

      if (!listError && buckets) {
        const existingBucket = buckets.find((b) => b.name === bucketName);
        if (!existingBucket) {
          const { error: createError } = await supabase.storage.createBucket(bucketName, {
            public: true,
            fileSizeLimit: 10485760, // 10MB
            allowedMimeTypes: Array.from(ALLOWED_MIME_TYPES),
          });
          if (createError) {
            logger.warn({ error: createError.message }, "Could not auto-create Supabase storage bucket.");
          } else {
            this.bucketVerified = true;
            logger.info({ bucketName }, "Supabase storage bucket created with public read access.");
          }
        } else if (!existingBucket.public) {
          const { error: updateError } = await supabase.storage.updateBucket(bucketName, {
            public: true,
            fileSizeLimit: 10485760, // 10MB
            allowedMimeTypes: Array.from(ALLOWED_MIME_TYPES),
          });
          if (updateError) {
            logger.warn({ error: updateError.message }, "Could not make Supabase storage bucket public.");
          } else {
            this.bucketVerified = true;
            logger.info({ bucketName }, "Supabase storage bucket updated to public read access.");
          }
        } else {
          this.bucketVerified = true;
        }
      }
    } catch (e: any) {
      logger.warn({ error: e.message }, "Error checking/creating Supabase storage bucket.");
    }
  }

  /**
   * Validates file signature (magic numbers) to prevent file extension spoofing
   */
  static validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
    if (buffer.length < 4) return false;

    if (mimeType === "image/png") {
      // 89 50 4E 47
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    }
    if (mimeType === "image/jpeg") {
      // FF D8 FF
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === "image/webp") {
      // RIFF .... WEBP
      return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    }
    if (mimeType === "application/pdf") {
      // %PDF
      return buffer.toString("ascii", 0, 4) === "%PDF";
    }

    return false;
  }

  /**
   * Stores a file in Supabase Storage and returns its public URL
   */
  static async uploadFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string = "media",
  ): Promise<StoredFile> {
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new Error(`Unsupported MIME type: ${mimeType}. Allowed: JPEG, PNG, WebP, PDF.`);
    }

    if (!this.validateMagicBytes(fileBuffer, mimeType)) {
      throw new Error("File content signature does not match declared MIME type.");
    }

    const ext = path.extname(originalName).toLowerCase() || (mimeType === "application/pdf" ? ".pdf" : ".png");
    const safeFileName = `${crypto.randomUUID()}${ext}`;
    const storagePath = `${folder}/${safeFileName}`;

    const supabase = this.getSupabaseClient();

    // Primary: Supabase Storage
    if (supabase) {
      try {
        await this.ensureBucketExists(supabase);

        const { data, error } = await supabase.storage
          .from(env.SUPABASE_STORAGE_BUCKET)
          .upload(storagePath, fileBuffer, {
            contentType: mimeType,
            cacheControl: "31536000",
            upsert: true,
          });

        if (error) {
          throw new Error(`Supabase Storage upload failed: ${error.message}`);
        }

        const { data: publicUrlData } = supabase.storage
          .from(env.SUPABASE_STORAGE_BUCKET)
          .getPublicUrl(storagePath);

        logger.info(
          { storagePath, publicUrl: publicUrlData.publicUrl, size: fileBuffer.length },
          "File uploaded to Supabase Storage successfully.",
        );

        return {
          fileName: safeFileName,
          originalName,
          fileUrl: publicUrlData.publicUrl,
          mimeType,
          size: fileBuffer.length,
          storageDriver: "supabase",
        };
      } catch (err: any) {
        logger.error({ error: err.message }, "Supabase upload failed.");
        if (env.NODE_ENV === "production") {
          throw new Error("Production cloud storage upload failed. Please retry shortly.");
        }
      }
    }

    if (env.NODE_ENV === "production") {
      throw new Error("Production cloud storage (Supabase) is not configured.");
    }

    // Local disk fallback for offline development or missing Supabase credentials
    await fs.mkdir(this.localDir, { recursive: true });
    const localDestination = path.join(this.localDir, safeFileName);
    await fs.writeFile(localDestination, fileBuffer);

    logger.info({ safeFileName, size: fileBuffer.length }, "File stored in local fallback directory.");

    return {
      fileName: safeFileName,
      originalName,
      fileUrl: `/uploads/${safeFileName}`,
      mimeType,
      size: fileBuffer.length,
      storageDriver: "local",
    };
  }

  /**
   * Deletes a file from Supabase Storage
   */
  static async deleteFile(filePath: string): Promise<boolean> {
    const supabase = this.getSupabaseClient();
    if (supabase) {
      try {
        const { error } = await supabase.storage
          .from(env.SUPABASE_STORAGE_BUCKET)
          .remove([filePath]);
        return !error;
      } catch {
        return false;
      }
    }
    return false;
  }
}

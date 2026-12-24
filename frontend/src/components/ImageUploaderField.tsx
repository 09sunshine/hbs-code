import React, { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Loader2 } from "lucide-react";
import { ApiService } from "../services/api.service";
import { onApiCacheInvalidate } from "../api/client";

/**
 * Validates external URLs on the frontend before rendering clickable links,
 * blocking javascript:, data:, or vbscript: XSS vectors.
 */
export function safeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Subscribes a public-facing page to instant cross-tab / same-tab Admin updates.
 */
export function usePublicDirectorySync(refreshFn: () => void) {
  const fnRef = useRef(refreshFn);
  fnRef.current = refreshFn;

  useEffect(() => {
    const trigger = () => {
      fnRef.current();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "hbs:sync-pulse") {
        trigger();
      }
    };
    const onCacheInv = (prefix?: string) => {
      if (!prefix || prefix.includes("admin") || prefix.includes("speaker") || prefix.includes("partner") || prefix.includes("exhibitor") || prefix.includes("sponsor")) {
        trigger();
      }
    };

    window.addEventListener("hbs:admin-data-mutated", trigger);
    window.addEventListener("focus", trigger);
    window.addEventListener("storage", onStorage);
    const unsub = onApiCacheInvalidate(onCacheInv);

    return () => {
      window.removeEventListener("hbs:admin-data-mutated", trigger);
      window.removeEventListener("focus", trigger);
      window.removeEventListener("storage", onStorage);
      unsub();
    };
  }, []);
}

export function ImageUploaderField({
  label,
  hint,
  value,
  onChange,
  purpose,
  adminFolder,
  required = false,
  shape = "logo",
  errorMessage,
}: {
  label: string;
  hint?: string;
  value?: string;
  onChange: (url: string) => void;
  purpose?: "speaker-headshot" | "partner-logo" | "sponsor-logo" | "exhibitor-logo" | "volunteer-photo" | "project-image" | "staff-photo";
  adminFolder?: string;
  required?: boolean;
  shape?: "logo" | "portrait";
  errorMessage?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState("");

  const maxBytes = adminFolder ? 5 * 1024 * 1024 : 2 * 1024 * 1024;
  const maxLabel = adminFolder ? "5MB" : "2MB";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError("");

    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!allowed.includes(file.type.toLowerCase())) {
      setLocalError("Only PNG, JPG, JPEG, or WebP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > maxBytes) {
      setLocalError(`Image must be smaller than ${maxLabel}.`);
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = String(reader.result || "");
      if (!base64Data) return;
      setUploading(true);
      try {
        let res: any;
        if (adminFolder) {
          res = await ApiService.uploadImage({
            folder: adminFolder,
            base64Data,
            fileName: file.name,
            mimeType: file.type || "image/jpeg",
          });
        } else {
          res = await ApiService.uploadApplicationMedia({
            purpose: purpose || "partner-logo",
            base64Data,
            fileName: file.name,
            mimeType: file.type || "image/jpeg",
          });
        }
        if (res?.fileUrl) {
          onChange(res.fileUrl);
        } else {
          setLocalError("Upload failed. Please try again.");
        }
      } catch (err: any) {
        setLocalError(err.message || "Failed to upload image.");
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
        {label} {required && <span style={{ color: "var(--crimson)" }}>*</span>}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          padding: 12,
          borderRadius: 10,
          border: `1.5px dashed ${errorMessage || localError ? "#c5221f" : "#d6cfc2"}`,
          background: "#faf8f5",
        }}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          style={{
            width: shape === "portrait" ? 88 : 112,
            height: shape === "portrait" ? 88 : 74,
            borderRadius: shape === "portrait" ? 12 : 10,
            border: "1px solid #ddd6ca",
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            cursor: uploading ? "wait" : "pointer",
            padding: 0,
            flexShrink: 0,
          }}
        >
          {uploading ? (
            <Loader2 size={22} className="spin" style={{ color: "var(--crimson)" }} />
          ) : value ? (
            <img
              src={value}
              alt={label}
              style={{
                width: "100%",
                height: "100%",
                objectFit: shape === "portrait" ? "cover" : "contain",
                padding: shape === "portrait" ? 0 : 6,
              }}
            />
          ) : (
            <>
              <Upload size={20} style={{ color: "var(--crimson)", marginBottom: 4 }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: "#666" }}>Upload</span>
            </>
          )}
        </button>

        <div style={{ flex: "1 1 200px" }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 4 }}>
            <button
              type="button"
              className="button small outline"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Uploading…" : value ? "Change Image" : "Choose Image"}
            </button>
            {value && !uploading && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  if (inputRef.current) inputRef.current.value = "";
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  background: "#fce8e6",
                  color: "#c5221f",
                  border: "1px solid #fad2cf",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Trash2 size={12} /> Remove
              </button>
            )}
          </div>
          <p style={{ margin: 0, fontSize: 12, color: "#666", lineHeight: 1.4 }}>
            {hint || `PNG, JPG, JPEG, or WebP (max ${maxLabel}). Saved securely to cloud storage.`}
          </p>
        </div>
      </div>

      {(localError || errorMessage) && (
        <div style={{ marginTop: 6, fontSize: 12, color: "#c5221f", fontWeight: 600 }}>
          {localError || errorMessage}
        </div>
      )}
    </div>
  );
}

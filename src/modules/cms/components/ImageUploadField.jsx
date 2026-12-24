"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB per cmsapis.md

const inputClass =
  "w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-yellow-400/70 focus:outline-none transition";

export default function ImageUploadField({
  label = "Image",
  value,
  onChange,
  onFileSelect,
  selectedFile = null,
  placeholder = "/image.png or https://res.cloudinary.com/...",
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");

  const handleFile = async (file) => {
    if (!file) return;
    setError("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPEG, JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be 5 MB or smaller.");
      return;
    }

    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read image file."));
        reader.readAsDataURL(file);
      });
      onChange(dataUrl);
      if (onFileSelect) onFileSelect(file);
    } catch (err) {
      setError(err.message || "Failed to load image preview.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    onChange("");
    if (onFileSelect) onFileSelect(null);
    setError("");
  };

  const handleUrlChange = (e) => {
    onChange(e.target.value);
    if (onFileSelect) onFileSelect(null);
    setError("");
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-neutral-300">{label} *</label>
        {(value || selectedFile) && (
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-400 hover:bg-red-500/10 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove Image
          </button>
        )}
      </div>

      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Preview"
            className="h-44 w-full object-cover sm:h-52"
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/55 opacity-0 transition group-hover:opacity-100 sm:flex">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-black hover:bg-neutral-200 transition"
            >
              <Upload className="h-3.5 w-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
          {selectedFile && (
            <div className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-1 font-mono text-[13px] text-yellow-300 backdrop-blur">
              Ready to upload: {selectedFile.name}
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-900/60 px-4 text-center text-neutral-400 hover:border-yellow-400/70 hover:text-neutral-200 transition"
        >
          <ImagePlus className="h-6 w-6 text-yellow-400/90" />
          <span className="text-[15px] font-medium">Click to upload image</span>
          <span className="text-sm text-neutral-500">
            JPEG, PNG, WebP (max 5 MB) · Uploads to Cloudinary on save
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <input
        type="text"
        value={selectedFile ? "" : value}
        onChange={handleUrlChange}
        placeholder={
          selectedFile ? "File selected — clear to enter a URL instead" : placeholder
        }
        className={inputClass}
      />

      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}

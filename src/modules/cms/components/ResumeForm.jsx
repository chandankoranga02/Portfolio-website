"use client";

import { useRef, useState } from "react";
import { FileText, Trash2, Upload } from "lucide-react";

const MAX_PDF_SIZE = 10 * 1024 * 1024; // 10 MB per cmsapis.md

const inputClass =
  "w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-yellow-400/70 focus:outline-none transition";
const labelClass = "mb-1.5 block text-sm font-medium text-neutral-300";

function isValidUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function ResumeForm({ initialValues, onSubmit, onCancel, saving }) {
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    title: initialValues?.title || "Resume",
    url: initialValues?.url || "",
    fileName: initialValues?.fileName || "",
    isActive: initialValues?.isActive ?? true,
  });
  const [pdfFile, setPdfFile] = useState(null);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "url") {
      setPdfFile(null);
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleFile = (file) => {
    if (!file) return;
    setError("");

    if (file.type !== "application/pdf") {
      setError("Only PDF files (application/pdf) are allowed.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    if (file.size > MAX_PDF_SIZE) {
      setError("Resume PDF must be 10 MB or smaller.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setPdfFile(file);
    setForm((prev) => ({
      ...prev,
      fileName: file.name,
      title: prev.title === "Resume" ? file.name.replace(/\.[^.]+$/, "") : prev.title,
    }));
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleClearFile = () => {
    setPdfFile(null);
    setForm((prev) => ({ ...prev, url: "", fileName: "" }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!pdfFile && !isValidUrl(form.url.trim())) {
      return setError("Upload a PDF file or enter a valid http:// or https:// URL.");
    }

    try {
      await onSubmit(
        {
          title: form.title.trim() || "Resume",
          url: form.url.trim(),
          fileName: pdfFile ? pdfFile.name : form.fileName.trim(),
          isActive: Boolean(form.isActive),
        },
        pdfFile
      );
    } catch (err) {
      setError(err.message || "Failed to save resume.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* PDF Upload (sent directly as multipart field "file" to /api/resume) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-300">
            Upload Resume PDF (max 10 MB)
          </span>
          {(form.fileName || form.url || pdfFile) && (
            <button
              type="button"
              onClick={handleClearFile}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-red-400 hover:bg-red-500/10 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-900/60 px-4 py-7 text-center text-neutral-400 hover:border-yellow-400/70 hover:text-neutral-200 transition"
        >
          {pdfFile || form.fileName ? (
            <>
              <FileText className="h-6 w-6 text-yellow-400" />
              <span className="text-[15px] font-medium text-neutral-100">
                {pdfFile ? pdfFile.name : form.fileName}
              </span>
              <span className="text-sm text-neutral-500">
                {pdfFile ? "Ready to upload on save · " : ""}Click to replace PDF
              </span>
            </>
          ) : (
            <>
              <Upload className="h-6 w-6 text-yellow-400/90" />
              <span className="text-[15px] font-medium">Click to select PDF</span>
              <span className="text-sm text-neutral-500">
                Uploads to Cloudinary via /api/resume (field: file)
              </span>
            </>
          )}
        </button>

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="resume-title">Title / Version</label>
        <input
          id="resume-title"
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="Chandan Koranga Resume 2026"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="resume-url">
          Resume URL (or upload a PDF above) {!pdfFile && "*"}
        </label>
        <input
          id="resume-url"
          name="url"
          value={pdfFile ? "" : form.url}
          onChange={handleChange}
          placeholder={
            pdfFile
              ? "PDF selected — clear to enter a URL instead"
              : "https://res.cloudinary.com/... or https://drive.google.com/..."
          }
          className={inputClass}
          required={!pdfFile}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 text-[15px] font-medium text-neutral-200">
        <input
          type="checkbox"
          name="isActive"
          checked={form.isActive}
          onChange={handleChange}
          className="h-4 w-4 accent-yellow-400"
        />
        Set as active resume on portfolio
      </label>

      <div className="flex flex-col-reverse gap-2.5 border-t border-neutral-800 pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-neutral-800 px-5 py-2.5 text-[15px] font-medium text-neutral-300 hover:bg-neutral-900 transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-semibold text-black hover:bg-yellow-300 disabled:opacity-60 transition"
        >
          {saving ? "Saving..." : initialValues ? "Update Resume" : "Save Resume"}
        </button>
      </div>
    </form>
  );
}

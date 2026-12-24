"use client";

import { useState } from "react";
import ImageUploadField from "./ImageUploadField";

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

export default function ProjectForm({ initialValues, defaultOrder = 1, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState({
    name: initialValues?.name || "",
    desc: initialValues?.desc || "",
    tech: Array.isArray(initialValues?.tech) ? initialValues.tech.join(", ") : "",
    image: initialValues?.image || "",
    github: initialValues?.github || "",
    live: initialValues?.live || "",
    order: initialValues?.order ?? defaultOrder,
    isVisible: initialValues?.isVisible ?? true,
  });
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) return setError("Project name is required.");
    if (!form.desc.trim()) return setError("Description is required.");
    if (!imageFile && !form.image.trim()) {
      return setError("Please upload an image or provide an image URL.");
    }
    if (!isValidUrl(form.github.trim())) {
      return setError("GitHub must be a valid http:// or https:// URL.");
    }
    if (form.live.trim() && !isValidUrl(form.live.trim())) {
      return setError("Live URL must be a valid http:// or https:// URL.");
    }

    const techList = form.tech
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      await onSubmit(
        {
          name: form.name.trim(),
          desc: form.desc.trim(),
          tech: techList,
          image: form.image.trim(),
          github: form.github.trim(),
          live: form.live.trim(),
          order: Number(form.order) || 0,
          isVisible: Boolean(form.isVisible),
        },
        imageFile
      );
    } catch (err) {
      setError(err.message || "Failed to save project.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <ImageUploadField
        label="Project Image"
        value={form.image}
        onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
        selectedFile={imageFile}
        onFileSelect={setImageFile}
        placeholder="/urlShortner.png or https://res.cloudinary.com/..."
      />

      <div>
        <label className={labelClass} htmlFor="proj-name">Project Name *</label>
        <input
          id="proj-name"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Advanced URL Shortener"
          className={inputClass}
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="proj-desc">Description *</label>
        <textarea
          id="proj-desc"
          name="desc"
          rows={4}
          value={form.desc}
          onChange={handleChange}
          placeholder="Short description of the project..."
          className={`${inputClass} resize-none`}
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="proj-tech">Tech Stack (comma separated)</label>
        <input
          id="proj-tech"
          name="tech"
          value={form.tech}
          onChange={handleChange}
          placeholder="React, Node.js, Express, MongoDB"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="proj-github">GitHub URL *</label>
          <input
            id="proj-github"
            name="github"
            value={form.github}
            onChange={handleChange}
            placeholder="https://github.com/..."
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="proj-live">Live URL (optional)</label>
          <input
            id="proj-live"
            name="live"
            value={form.live}
            onChange={handleChange}
            placeholder="https://..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-32">
          <label className={labelClass} htmlFor="proj-order">Display Order</label>
          <input
            id="proj-order"
            name="order"
            type="number"
            min={0}
            value={form.order}
            onChange={handleChange}
            className={inputClass}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-[15px] font-medium text-neutral-200 sm:mt-5">
          <input
            type="checkbox"
            name="isVisible"
            checked={form.isVisible}
            onChange={handleChange}
            className="h-4 w-4 accent-yellow-400"
          />
          Visible on portfolio
        </label>
      </div>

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
          {saving ? "Saving..." : initialValues ? "Update Project" : "Add Project"}
        </button>
      </div>
    </form>
  );
}

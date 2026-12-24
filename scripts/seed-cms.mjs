import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initialExperiences, initialProjects } from "../src/modules/cms/data/initialData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "https://portoflio-backend-zh7f.onrender.com").replace(/\/+$/, "");

const MIME_BY_EXT = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

async function checkHealth() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status}) at ${API_BASE}/health`);
  }
}

async function appendImage(formData, imagePath) {
  const relative = imagePath.replace(/^\/+/, "");
  const fullPath = path.join(PUBLIC_DIR, relative);
  const ext = path.extname(fullPath).toLowerCase();
  const mimeType = MIME_BY_EXT[ext] || "image/png";
  const buffer = await readFile(fullPath);
  formData.append("image", new Blob([buffer], { type: mimeType }), path.basename(fullPath));
}

async function uploadExperiences() {
  console.log(`\nUploading ${initialExperiences.length} experiences to ${API_BASE}/api/experiences ...`);

  for (const exp of initialExperiences) {
    const formData = new FormData();
    formData.append("role", exp.role);
    formData.append("company", exp.company);
    formData.append("duration", exp.duration);
    formData.append("desc", exp.desc);
    formData.append("tech", JSON.stringify(exp.tech || []));
    formData.append("live", exp.live || "");
    formData.append("order", String(exp.order ?? 0));
    formData.append("isVisible", String(exp.isVisible ?? true));
    await appendImage(formData, exp.image);

    const res = await fetch(`${API_BASE}/api/experiences`, {
      method: "POST",
      body: formData,
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      console.error(`  [FAIL] ${exp.company}: ${payload?.error || payload?.message || res.status}`);
    } else {
      console.log(`  [OK]   ${exp.role} @ ${exp.company}`);
    }
  }
}

async function uploadProjects() {
  console.log(`\nUploading ${initialProjects.length} projects to ${API_BASE}/api/projects ...`);

  for (const proj of initialProjects) {
    const formData = new FormData();
    formData.append("name", proj.name);
    formData.append("desc", proj.desc);
    formData.append("tech", JSON.stringify(proj.tech || []));
    formData.append("github", proj.github);
    formData.append("live", proj.live || "");
    formData.append("order", String(proj.order ?? 0));
    formData.append("isVisible", String(proj.isVisible ?? true));
    await appendImage(formData, proj.image);

    const res = await fetch(`${API_BASE}/api/projects`, {
      method: "POST",
      body: formData,
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      console.error(`  [FAIL] ${proj.name}: ${payload?.error || payload?.message || res.status}`);
    } else {
      console.log(`  [OK]   ${proj.name}`);
    }
  }
}

async function main() {
  try {
    await checkHealth();
  } catch (err) {
    console.error(`Cannot reach CMS backend at ${API_BASE}. Start the backend server first.\nDetails: ${err.message}`);
    process.exit(1);
  }

  await uploadExperiences();
  await uploadProjects();
  console.log("\nDone! (Resume was skipped as requested.)");
}

main();

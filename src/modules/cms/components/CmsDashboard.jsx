"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  ExternalLink,
  FileText,
  FolderKanban,
  LogOut,
  Plus,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { logoutSession } from "@/lib/auth/authClient";
import { cmsApi } from "../services/cmsApi";
import ProjectsPanel from "./ProjectsPanel";
import ExperiencePanel from "./ExperiencePanel";
import ResumePanel from "./ResumePanel";
import ItemModal from "./ItemModal";
import ProjectForm from "./ProjectForm";
import ExperienceForm from "./ExperienceForm";
import ResumeForm from "./ResumeForm";

const TABS = [
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "resume", label: "Resume", icon: FileText },
];

function sortByOrder(list) {
  return [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export default function CmsDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("projects");
  const [projects, setProjects] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [modal, setModal] = useState(null); // { type, item }
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? "" : prev));
    }, 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setApiError("");
    setNeedsAuth(false);
    try {
      const [proj, exp, res] = await Promise.all([
        cmsApi.listProjects(),
        cmsApi.listExperiences(),
        cmsApi.listResumes(),
      ]);
      setProjects(sortByOrder(proj));
      setExperiences(sortByOrder(exp));
      setResumes(res);
    } catch (err) {
      setNeedsAuth(err?.status === 401 || err?.status === 403);
      setApiError(err.message || "Failed to load content from CMS API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [proj, exp, res] = await Promise.all([
          cmsApi.listProjects(),
          cmsApi.listExperiences(),
          cmsApi.listResumes(),
        ]);
        if (cancelled) return;
        setProjects(sortByOrder(proj));
        setExperiences(sortByOrder(exp));
        setResumes(res);
      } catch (err) {
        if (!cancelled) {
          setNeedsAuth(err?.status === 401 || err?.status === 403);
          setApiError(err.message || "Failed to load content from CMS API.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = async () => {
    await logoutSession("cms");
    router.push("/terminal");
  };

  // --- Projects CRUD ---
  const saveProject = async (data, imageFile = null) => {
    setSaving(true);
    try {
      const editing = modal?.item;
      if (editing) {
        const updated = await cmsApi.updateProject(editing.id, data, imageFile);
        setProjects((prev) =>
          sortByOrder(prev.map((p) => (p.id === editing.id ? updated : p)))
        );
        flash("Project updated.");
      } else {
        const created = await cmsApi.createProject(data, imageFile);
        setProjects((prev) => sortByOrder([...prev, created]));
        flash("Project added.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (item) => {
    if (!window.confirm(`Delete project "${item.name}"?`)) return;
    try {
      await cmsApi.deleteProject(item.id);
      setProjects((prev) => prev.filter((p) => p.id !== item.id));
      flash("Project deleted.");
    } catch (err) {
      setApiError(err.message || "Failed to delete project.");
    }
  };

  const toggleProjectVisibility = async (item) => {
    try {
      const next = !item.isVisible;
      const updated = await cmsApi.updateProject(item.id, { isVisible: next });
      setProjects((prev) =>
        prev.map((p) => (p.id === item.id ? updated : p))
      );
    } catch (err) {
      setApiError(err.message || "Failed to update project visibility.");
    }
  };

  const moveProject = async (item, dir) => {
    const sorted = sortByOrder(projects);
    const idx = sorted.findIndex((p) => p.id === item.id);
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;

    const current = sorted[idx];
    const target = sorted[targetIdx];
    const currentOrder = current.order ?? idx + 1;
    const targetOrder = target.order ?? targetIdx + 1;
    const swappedCurrentOrder =
      targetOrder === currentOrder ? currentOrder + dir : targetOrder;

    try {
      await Promise.all([
        cmsApi.updateProject(current.id, { order: swappedCurrentOrder }),
        cmsApi.updateProject(target.id, { order: currentOrder }),
      ]);
      setProjects((prev) =>
        sortByOrder(
          prev.map((p) => {
            if (p.id === current.id) return { ...p, order: swappedCurrentOrder };
            if (p.id === target.id) return { ...p, order: currentOrder };
            return p;
          })
        )
      );
    } catch (err) {
      setApiError(err.message || "Failed to reorder projects.");
    }
  };

  // --- Experience CRUD ---
  const saveExperience = async (data, imageFile = null) => {
    setSaving(true);
    try {
      const editing = modal?.item;
      if (editing) {
        const updated = await cmsApi.updateExperience(editing.id, data, imageFile);
        setExperiences((prev) =>
          sortByOrder(prev.map((e) => (e.id === editing.id ? updated : e)))
        );
        flash("Experience updated.");
      } else {
        const created = await cmsApi.createExperience(data, imageFile);
        setExperiences((prev) => sortByOrder([...prev, created]));
        flash("Experience added.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const deleteExperience = async (item) => {
    if (!window.confirm(`Delete "${item.role}" at "${item.company}"?`)) return;
    try {
      await cmsApi.deleteExperience(item.id);
      setExperiences((prev) => prev.filter((e) => e.id !== item.id));
      flash("Experience deleted.");
    } catch (err) {
      setApiError(err.message || "Failed to delete experience.");
    }
  };

  const toggleExperienceVisibility = async (item) => {
    try {
      const next = !item.isVisible;
      const updated = await cmsApi.updateExperience(item.id, { isVisible: next });
      setExperiences((prev) =>
        prev.map((e) => (e.id === item.id ? updated : e))
      );
    } catch (err) {
      setApiError(err.message || "Failed to update experience visibility.");
    }
  };

  const moveExperience = async (item, dir) => {
    const sorted = sortByOrder(experiences);
    const idx = sorted.findIndex((e) => e.id === item.id);
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;

    const current = sorted[idx];
    const target = sorted[targetIdx];
    const currentOrder = current.order ?? idx + 1;
    const targetOrder = target.order ?? targetIdx + 1;
    const swappedCurrentOrder =
      targetOrder === currentOrder ? currentOrder + dir : targetOrder;

    try {
      await Promise.all([
        cmsApi.updateExperience(current.id, { order: swappedCurrentOrder }),
        cmsApi.updateExperience(target.id, { order: currentOrder }),
      ]);
      setExperiences((prev) =>
        sortByOrder(
          prev.map((e) => {
            if (e.id === current.id) return { ...e, order: swappedCurrentOrder };
            if (e.id === target.id) return { ...e, order: currentOrder };
            return e;
          })
        )
      );
    } catch (err) {
      setApiError(err.message || "Failed to reorder experiences.");
    }
  };

  // --- Resume CRUD ---
  const saveResume = async (data, pdfFile = null) => {
    setSaving(true);
    try {
      const editing = modal?.item;
      if (editing) {
        const updated = await cmsApi.updateResume(editing.id, data, pdfFile);
        setResumes((prev) =>
          prev.map((r) => {
            if (r.id === editing.id) return updated;
            return data.isActive ? { ...r, isActive: false } : r;
          })
        );
        flash("Resume updated.");
      } else {
        const created = await cmsApi.createResume(data, pdfFile);
        setResumes((prev) => [
          created,
          ...(data.isActive ? prev.map((r) => ({ ...r, isActive: false })) : prev),
        ]);
        flash("Resume added.");
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const deleteResume = async (item) => {
    if (!window.confirm(`Delete resume "${item.title || "Resume"}"?`)) return;
    try {
      await cmsApi.deleteResume(item.id);
      setResumes((prev) => prev.filter((r) => r.id !== item.id));
      flash("Resume deleted.");
    } catch (err) {
      setApiError(err.message || "Failed to delete resume.");
    }
  };

  const setActiveResume = async (item) => {
    try {
      await cmsApi.updateResume(item.id, { isActive: true });
      setResumes((prev) =>
        prev.map((r) => ({ ...r, isActive: r.id === item.id }))
      );
      flash(`"${item.title || "Resume"}" is now active.`);
    } catch (err) {
      setApiError(err.message || "Failed to activate resume.");
    }
  };

  const activeResume = resumes.find((r) => r.isActive);
  const addButtonLabel =
    activeTab === "projects"
      ? "Add Project"
      : activeTab === "experience"
      ? "Add Experience"
      : "Upload / Add Resume";

  const counts = {
    projects: projects.length,
    experience: experiences.length,
    resume: resumes.length,
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-neutral-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
              Portfolio <span className="text-yellow-400">CMS</span>
            </h1>
            <span
              className={`hidden rounded-full border px-2.5 py-0.5 font-mono text-[13px] sm:inline-block ${
                apiError
                  ? "border-red-500/40 bg-red-500/10 text-red-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              }`}
            >
              {apiError ? "API Error" : "Live API"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-200 hover:border-yellow-400/60 hover:text-yellow-400 disabled:opacity-50 sm:px-3.5 sm:text-sm transition"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/terminal"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-200 hover:border-yellow-400/60 hover:text-yellow-400 sm:px-3.5 sm:text-sm transition"
            >
              <Terminal className="h-4 w-4" />
              <span className="hidden sm:inline">Terminal</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-300 hover:border-yellow-400/60 hover:text-yellow-400 sm:px-3.5 sm:text-sm transition"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">View Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-medium text-neutral-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 sm:px-3.5 sm:text-sm transition"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Quick Stats */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5">
            <p className="text-sm font-medium uppercase tracking-wider text-neutral-500">
              Projects
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-100">
              {projects.length}
            </p>
            <p className="mt-1 text-sm text-neutral-400">
              {projects.filter((p) => p.isVisible).length} visible on site
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5">
            <p className="text-sm font-medium uppercase tracking-wider text-neutral-500">
              Experience
            </p>
            <p className="mt-2 text-3xl font-bold text-neutral-100">
              {experiences.length}
            </p>
            <p className="mt-1 text-sm text-neutral-400">
              {experiences.filter((e) => e.isVisible).length} visible on site
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5">
            <p className="text-sm font-medium uppercase tracking-wider text-neutral-500">
              Active Resume
            </p>
            <p className="mt-2 truncate text-lg font-semibold text-yellow-400">
              {activeResume ? activeResume.title || "Resume" : "None set"}
            </p>
            <p className="mt-1 text-sm text-neutral-400">
              {resumes.length} total version{resumes.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {apiError && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span>{apiError}</span>
            <div className="flex shrink-0 items-center gap-2">
              {needsAuth && (
                <Link
                  href="/terminal"
                  className="rounded-lg border border-yellow-400/40 bg-yellow-400/10 px-3 py-1 text-sm font-medium text-yellow-300 hover:bg-yellow-400/20 transition"
                >
                  Open Terminal
                </Link>
              )}
              <button
                type="button"
                onClick={loadAll}
                className="rounded-lg border border-red-500/40 px-3 py-1 text-sm font-medium hover:bg-red-500/20 transition"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="mb-6 rounded-xl border border-yellow-400/30 bg-yellow-400/10 px-4 py-3 text-sm text-yellow-200">
            {notice}
          </div>
        )}

        {/* Toolbar */}
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/60 p-1.5 sm:w-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-[15px] font-medium transition sm:flex-none ${
                    active
                      ? "bg-yellow-400 text-black shadow-sm"
                      : "text-neutral-400 hover:text-neutral-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[13px] ${
                      active ? "bg-black/15 text-black" : "bg-neutral-800 text-neutral-400"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setModal({ type: activeTab, item: null })}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-semibold text-black hover:bg-yellow-300 transition"
          >
            <Plus className="h-4 w-4" />
            {addButtonLabel}
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="rounded-2xl border border-neutral-800 py-20 text-center text-sm text-neutral-500">
            Loading content from API...
          </div>
        ) : activeTab === "projects" ? (
          <ProjectsPanel
            items={projects}
            onEdit={(item) => setModal({ type: "projects", item })}
            onDelete={deleteProject}
            onToggleVisibility={toggleProjectVisibility}
            onMove={moveProject}
          />
        ) : activeTab === "experience" ? (
          <ExperiencePanel
            items={experiences}
            onEdit={(item) => setModal({ type: "experience", item })}
            onDelete={deleteExperience}
            onToggleVisibility={toggleExperienceVisibility}
            onMove={moveExperience}
          />
        ) : (
          <ResumePanel
            items={resumes}
            onEdit={(item) => setModal({ type: "resume", item })}
            onDelete={deleteResume}
            onSetActive={setActiveResume}
          />
        )}
      </main>

      {/* Modal */}
      {modal && (
        <ItemModal
          title={
            modal.item
              ? `Edit ${modal.type === "projects" ? "Project" : modal.type === "experience" ? "Experience" : "Resume"}`
              : `Add ${modal.type === "projects" ? "Project" : modal.type === "experience" ? "Experience" : "Resume"}`
          }
          subtitle={
            modal.type === "resume"
              ? "Upload a PDF to Cloudinary or paste a public URL."
              : "Upload an image or paste a URL, then fill in the details below."
          }
          onClose={() => setModal(null)}
        >
          {modal.type === "projects" && (
            <ProjectForm
              initialValues={modal.item}
              defaultOrder={projects.length + 1}
              onSubmit={saveProject}
              onCancel={() => setModal(null)}
              saving={saving}
            />
          )}
          {modal.type === "experience" && (
            <ExperienceForm
              initialValues={modal.item}
              defaultOrder={experiences.length + 1}
              onSubmit={saveExperience}
              onCancel={() => setModal(null)}
              saving={saving}
            />
          )}
          {modal.type === "resume" && (
            <ResumeForm
              initialValues={modal.item}
              onSubmit={saveResume}
              onCancel={() => setModal(null)}
              saving={saving}
            />
          )}
        </ItemModal>
      )}
    </div>
  );
}

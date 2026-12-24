import Image from "next/image";
import { cmsApi } from "@/modules/cms/services/cmsApi";

export default async function Projects() {
  let projects = [];

  try {
    projects = await cmsApi.getPublicProjects();
  } catch {
    projects = [];
  }

  return (
    <section
      id="projects"
      className="min-h-screen bg-gradient-to-br from-black via-[#020617] to-[#07122a] text-white px-6 sm:px-10 lg:px-20 py-24 relative overflow-hidden"
    >
      {/* Background Glow */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-indigo-500/10 blur-[130px] rounded-full"></div>

      {/* Heading */}
      <div className="text-center mb-16 relative z-10">
        <p className="text-yellow-400 uppercase tracking-[7px] text-sm mb-3 font-semibold">
          MY WORK
        </p>

        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
          Featured <span className="text-yellow-400">Projects</span>
        </h2>

        <div className="w-24 h-1 bg-yellow-400 mx-auto mt-5 rounded-full"></div>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="relative z-10 max-w-2xl mx-auto rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-14 text-center text-gray-400">
          Projects will appear here shortly.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-8 relative z-10">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group flex flex-col bg-white/[0.04] border border-white/10 rounded-2xl sm:rounded-3xl overflow-hidden backdrop-blur-2xl hover:-translate-y-3 hover:border-yellow-400/70 hover:shadow-[0_0_35px_rgba(59,130,246,0.12)] transition-all duration-500"
            >
              {/* Image */}
              <div className="overflow-hidden">
                <Image
                  src={project.image}
                  alt={project.name}
                  width={512}
                  height={640}
                  className="w-full h-40 sm:h-48 md:h-60 object-cover group-hover:scale-110 transition duration-700"
                />
              </div>

              {/* Content */}
              <div className="p-4 sm:p-5 md:p-6 flex flex-col flex-1">
                <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-2 sm:mb-3 group-hover:text-yellow-400 transition">
                  {project.name}
                </h3>

                <p className="text-gray-300 text-xs sm:text-sm leading-6 sm:leading-7 mb-4 sm:mb-5">
                  {project.desc}
                </p>

                {/* Tech Stack */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {(project.tech || []).map((item, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 text-xs rounded-full bg-white/5 border border-white/10 text-gray-300"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                {/* Buttons */}
                <div className="flex gap-3 mt-auto">
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 text-center py-3 rounded-xl border border-white/10 hover:border-yellow-400 hover:text-yellow-400 transition"
                  >
                    GitHub
                  </a>

                  {project.live && project.live !== "#" && (
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 text-center py-3 rounded-xl bg-yellow-400 text-black font-semibold hover:scale-105 transition"
                    >
                      Live Demo
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

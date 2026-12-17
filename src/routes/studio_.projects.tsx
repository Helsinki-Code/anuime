import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { CharacterThemeSurface } from "@/components/anuime-v2/system-preview";
import { sceneCatalog } from "@/lib/anuime/scene-catalog";
import { ProjectStorageError, listLocalProjects } from "@/lib/anuime/scene-projects";
import type { LocalSceneProject } from "@/lib/anuime/scene-projects";

import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/studio_/projects")({
  head: () =>
    getSeoHead({
      title: "Studio projects",
      description: "Open, resume and manage the AnUIme Studio scenes saved on this device.",
      path: "/studio/projects",
    }),
  component: StudioProjectsPage,
});

type LoadState =
  | { status: "loading" }
  | { status: "ready"; projects: LocalSceneProject[]; corruptIds: string[] }
  | { status: "error"; message: string };

function StudioProjectsPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    listLocalProjects(sceneCatalog)
      .then((result) => {
        if (active) setState({ status: "ready", ...result });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          message:
            error instanceof ProjectStorageError ? error.message : "Projects could not be read.",
        });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
            Studio · Projects
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Your scenes on this device
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
            Projects are stored locally in this browser. Open one to keep directing it, or start a
            new scene with any character.
          </p>
        </div>
        <Link to="/studio" className="world-primary-action">
          New scene <span aria-hidden="true">↗</span>
        </Link>
      </div>

      <section aria-live="polite" className="mt-10">
        {state.status === "loading" ? (
          <p className="text-muted-foreground">Reading local projects…</p>
        ) : state.status === "error" ? (
          <p role="alert" className="border p-5">
            {state.message}
          </p>
        ) : state.projects.length === 0 ? (
          <div className="border p-8">
            <h2 className="text-xl font-semibold">No saved scenes yet</h2>
            <p className="mt-2 text-muted-foreground">
              Save a scene in Studio and it will appear here.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="studio-projects">
            {state.projects.map((project) => (
              <li key={project.id}>
                <CharacterThemeSurface
                  character={project.scene.world}
                  mode={project.scene.lighting}
                  className="grid h-full content-between gap-6 border p-5"
                >
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                      {project.scene.world} · {project.scene.lighting} ·{" "}
                      {project.scene.sections.length} sections
                      {project.scene.pages?.length
                        ? ` · ${project.scene.pages.length + 1} pages`
                        : ""}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">{project.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Revision {project.revision} · updated{" "}
                      <time dateTime={project.updatedAt}>
                        {new Date(project.updatedAt).toLocaleString()}
                      </time>
                    </p>
                  </div>
                  <Link
                    to="/studio"
                    search={{ project: project.id }}
                    className="world-primary-action justify-self-start"
                  >
                    Open in Studio <span aria-hidden="true">↗</span>
                  </Link>
                </CharacterThemeSurface>
              </li>
            ))}
          </ul>
        )}
        {state.status === "ready" && state.corruptIds.length > 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">
            {state.corruptIds.length} project(s) could not be read and were skipped.
          </p>
        ) : null}
      </section>
    </main>
  );
}

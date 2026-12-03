import {
  createFileRoute,
  Link,
  redirect,
  useRouter,
} from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { type FormEvent, useState } from "react";
import { ProjectShell } from "../../components/ProjectShell";
import {
  createProjectIssue,
  getProjectCreationOptions,
  listExecutionProjects,
  listProjectIssues,
  updateProjectIssue,
} from "../../lib/projects.functions";

export const Route = createFileRoute("/projetos/problemas")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: async () => ({
    issues: await listProjectIssues(),
    projects: await listExecutionProjects(),
    options: await getProjectCreationOptions(),
  }),
  component: IssuesPage,
});

function IssuesPage() {
  const { issues, projects, options } = Route.useLoaderData();
  const create = useServerFn(createProjectIssue);
  const update = useServerFn(updateProjectIssue);
  const router = useRouter();
  const [filter, setFilter] = useState("active");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const visible = issues.filter(
    (i) =>
      filter === "all" ||
      (filter === "active"
        ? ["open", "in_progress"].includes(i.status)
        : i.status === filter),
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy("create");
    await create({
      data: {
        projectId: String(f.get("projectId")),
        title: String(f.get("title")),
        description: String(f.get("description")),
        severity: String(f.get("severity")) as
          "low" | "medium" | "high" | "critical",
        category: String(f.get("category")) as
          | "impediment"
          | "risk"
          | "quality"
          | "scope"
          | "client"
          | "technical"
          | "other",
        ownerUserId: String(f.get("ownerUserId")) || undefined,
        dueDate: String(f.get("dueDate")) || undefined,
      },
    });
    setOpen(false);
    await router.invalidate();
    setBusy("");
  }
  async function resolve(id: string) {
    setBusy(id);
    await update({ data: { id, status: "resolved" } });
    await router.invalidate();
    setBusy("");
  }
  return (
    <ProjectShell
      title="Problemas e impedimentos"
      eyebrow="PROJETOS · CONTROLE DE RISCOS"
      action={
        <button className={primary} onClick={() => setOpen(true)}>
          Novo problema
        </button>
      }
    >
      <div className="mb-4 grid grid-cols-4 gap-3 max-lg:grid-cols-2">
        <Metric
          label="Em aberto"
          value={issues.filter((i) => i.status === "open").length}
        />
        <Metric
          label="Em andamento"
          value={issues.filter((i) => i.status === "in_progress").length}
        />
        <Metric
          label="Críticos"
          value={
            issues.filter(
              (i) =>
                i.severity === "critical" &&
                !["closed", "resolved"].includes(i.status),
            ).length
          }
        />
        <Metric
          label="Resolvidos"
          value={
            issues.filter((i) => ["resolved", "closed"].includes(i.status))
              .length
          }
        />
      </div>
      <section className="overflow-hidden rounded-2xl border border-[#dce4ed] bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4eaf0] px-4 py-3">
          <div>
            <h2 className="text-[12px] font-extrabold text-[#173f6d]">
              Registro central
            </h2>
            <p className="mt-1 text-[9px] text-[#78889a]">
              Bloqueios, responsáveis e resolução em todos os projetos.
            </p>
          </div>
          <div className="flex gap-1.5">
            {[
              ["active", "Ativos"],
              ["resolved", "Resolvidos"],
              ["all", "Todos"],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`h-7 rounded-md px-2.5 text-[9px] font-bold ${filter === id ? "bg-[#0a3568] text-white" : "border border-[#dce4ed] bg-white text-[#64778d]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>
        <div className="divide-y divide-[#e8edf2]">
          {visible.length === 0 ? (
            <p className="p-8 text-center text-[10px] text-[#7a899a]">
              Nenhum problema neste filtro.
            </p>
          ) : (
            visible.map((issue) => (
              <article
                key={issue.id}
                className="grid grid-cols-[1fr_auto] gap-4 p-4 hover:bg-[#fafbfd]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[8px] font-extrabold text-[#66809a]">
                      {issue.project_code} · {issue.code}
                    </span>
                    <span className={severityClass(issue.severity)}>
                      {severityLabel(issue.severity)}
                    </span>
                    <span className="rounded-full bg-[#eef2f6] px-2 py-0.5 text-[8px] font-bold text-[#587089]">
                      {statusLabel(issue.status)}
                    </span>
                  </div>
                  <Link
                    to="/projetos/$projectId"
                    params={{ projectId: issue.project_id }}
                    className="mt-2 block text-[12px] font-extrabold text-[#173f6d] no-underline"
                  >
                    {issue.title}
                  </Link>
                  <p className="mt-1 text-[9px] text-[#6c7f93]">
                    {issue.project_name}
                    {issue.task_code
                      ? ` · ${issue.task_code} ${issue.task_name}`
                      : ""}{" "}
                    · Responsável: {issue.owner_name ?? "Não definido"}
                  </p>
                </div>
                {!["resolved", "closed", "cancelled"].includes(
                  issue.status,
                ) && (
                  <button
                    disabled={busy === issue.id}
                    onClick={() => resolve(issue.id)}
                    className="self-center rounded-md border border-[#bfcfca] bg-[#f4faf7] px-2.5 py-1.5 text-[9px] font-bold text-[#3d725e]"
                  >
                    Resolver
                  </button>
                )}
              </article>
            ))
          )}
        </div>
      </section>
      {open && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#071a32]/55 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <form
            onSubmit={submit}
            className="w-full max-w-[620px] rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-extrabold text-[#173f6d]">
                  Registrar problema
                </h2>
                <p className="mt-1 text-[9px] text-[#718196]">
                  O item aparecerá no controle central e no projeto.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="size-8 rounded-lg border border-[#dce4ed] bg-white"
              >
                ×
              </button>
            </div>
            <div className="grid gap-3">
              <Field label="Projeto">
                <select name="projectId" required className={input}>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Título">
                <input name="title" required className={input} />
              </Field>
              <Field label="Descrição">
                <textarea name="description" className={input + " min-h-20"} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Severidade">
                  <select name="severity" className={input}>
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </Field>
                <Field label="Categoria">
                  <select name="category" className={input}>
                    <option value="impediment">Impedimento</option>
                    <option value="risk">Risco</option>
                    <option value="quality">Qualidade</option>
                    <option value="scope">Escopo</option>
                    <option value="client">Cliente</option>
                    <option value="technical">Técnico</option>
                    <option value="other">Outro</option>
                  </select>
                </Field>
                <Field label="Responsável">
                  <select name="ownerUserId" className={input}>
                    <option value="">Não definido</option>
                    {options.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Prazo">
                  <input name="dueDate" type="date" className={input} />
                </Field>
              </div>
            </div>
            <footer className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={secondary}
              >
                Cancelar
              </button>
              <button disabled={busy === "create"} className={primary}>
                {busy === "create" ? "Salvando…" : "Registrar"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </ProjectShell>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[#dce4ed] bg-white px-4 py-3">
      <span className="text-[8px] font-bold uppercase tracking-[.7px] text-[#78899b]">
        {label}
      </span>
      <strong className="mt-1 block text-[18px] text-[#173f6d]">{value}</strong>
    </div>
  );
}
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span className="mb-1 block text-[8px] font-extrabold uppercase tracking-[.5px] text-[#64788f]">
        {label}
      </span>
      {children}
    </label>
  );
}
function severityLabel(v: string) {
  return (
    (
      {
        low: "Baixa",
        medium: "Média",
        high: "Alta",
        critical: "Crítica",
      } as Record<string, string>
    )[v] ?? v
  );
}
function statusLabel(v: string) {
  return (
    (
      {
        open: "Aberto",
        in_progress: "Em andamento",
        resolved: "Resolvido",
        closed: "Fechado",
        cancelled: "Cancelado",
      } as Record<string, string>
    )[v] ?? v
  );
}
function severityClass(v: string) {
  return `rounded-full px-2 py-0.5 text-[8px] font-extrabold ${v === "critical" ? "bg-[#fde7e4] text-[#a53d35]" : v === "high" ? "bg-[#fff0d9] text-[#9b641e]" : "bg-[#eaf1f8] text-[#3f6d96]"}`;
}
const input =
  "w-full rounded-lg border border-[#ccd8e4] bg-white px-3 py-2 text-[10px] text-[#27435f] outline-none focus:border-[#6b93ba]";
const primary =
  "h-8 cursor-pointer rounded-lg border-0 bg-[#062a63] px-3.5 text-[9px] font-bold text-white shadow-sm disabled:opacity-50";
const secondary =
  "h-8 cursor-pointer rounded-lg border border-[#d8e0ea] bg-white px-3.5 text-[9px] font-bold text-[#52677f]";

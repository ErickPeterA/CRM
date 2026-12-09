import {
  createFileRoute,
  Link,
  redirect,
  useRouter,
} from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { type FormEvent, useState } from "react";
import { ProjectShell } from "../../components/ProjectShell";
import { ProjectGantt } from "../../components/ProjectGantt";
import {
  addTaskComment,
  addTaskChecklistItem,
  addTaskDependency,
  addTimeLog,
  archiveProjectTask,
  createProjectIssue,
  createProjectBaseline,
  createProjectPhase,
  createProjectTask,
  downloadProjectDocument,
  deleteProjectAutomationRule,
  deleteProjectBaseline,
  editProjectTaskDetails,
  duplicateProjectTask,
  getExecutionProject,
  getProjectCreationOptions,
  getProjectViewPreference,
  removeProjectMember,
  reviewProjectDocument,
  saveProjectAutomationRule,
  saveProjectViewPreference,
  saveTaskOrganization,
  toggleTaskTimer,
  toggleTaskFollower,
  updateExecutionProject,
  updateProjectIssue,
  updateExecutionTask,
  toggleTaskChecklistItem,
  upsertProjectMember,
  uploadProjectDocument,
  type ExecutionTask,
  type ProjectBaseline,
  type ProjectView,
} from "../../lib/projects.functions";

export const Route = createFileRoute("/projetos/$projectId")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: async ({ params }) => ({
    data: await getExecutionProject({ data: { id: params.projectId } }),
    options: await getProjectCreationOptions(),
    defaultProjectView: await getProjectViewPreference(),
  }),
  component: ProjectWorkspace,
});
const lanes = [
  ["todo", "A fazer"],
  ["in_progress", "Em andamento"],
  ["in_review", "Em validação"],
  ["blocked", "Bloqueadas"],
  ["done", "Concluídas"],
] as const;
function ProjectWorkspace() {
  const { user } = Route.useRouteContext();
  const { data, options, defaultProjectView } = Route.useLoaderData();
  const {
    project,
    phases,
    ungrouped,
    comments,
    timeLogs,
    dependencies,
    activity,
    issues,
    documents,
    checklist,
    members,
    automationRules,
    automationRuns,
    baselines,
    followers,
  } = data;
  const tasks = [...phases.flatMap((p) => p.tasks), ...ungrouped];
  const update = useServerFn(updateExecutionTask);
  const comment = useServerFn(addTaskComment);
  const addChecklist = useServerFn(addTaskChecklistItem);
  const toggleChecklist = useServerFn(toggleTaskChecklistItem);
  const createTask = useServerFn(createProjectTask);
  const createPhase = useServerFn(createProjectPhase);
  const editTask = useServerFn(editProjectTaskDetails);
  const organizeTask = useServerFn(saveTaskOrganization);
  const duplicateTask = useServerFn(duplicateProjectTask);
  const archiveTask = useServerFn(archiveProjectTask);
  const taskTimer = useServerFn(toggleTaskTimer);
  const toggleFollower = useServerFn(toggleTaskFollower);
  const logTime = useServerFn(addTimeLog);
  const dependency = useServerFn(addTaskDependency);
  const createIssue = useServerFn(createProjectIssue);
  const updateIssue = useServerFn(updateProjectIssue);
  const updateProject = useServerFn(updateExecutionProject);
  const uploadDocument = useServerFn(uploadProjectDocument);
  const downloadDocument = useServerFn(downloadProjectDocument);
  const reviewDocument = useServerFn(reviewProjectDocument);
  const saveMember = useServerFn(upsertProjectMember);
  const removeMember = useServerFn(removeProjectMember);
  const saveAutomation = useServerFn(saveProjectAutomationRule);
  const saveDefaultProjectView = useServerFn(saveProjectViewPreference);
  const deleteAutomation = useServerFn(deleteProjectAutomationRule);
  const createBaseline = useServerFn(createProjectBaseline);
  const deleteBaseline = useServerFn(deleteProjectBaseline);
  const router = useRouter();
  const [view, setView] = useState<
    | "board"
    | "list"
    | "phases"
    | "gantt"
    | "issues"
    | "documents"
    | "activity"
    | "settings"
    | "members"
    | "automations"
    | "baselines"
  >(defaultProjectView);
  const [projectView, setProjectView] = useState<ProjectView>(defaultProjectView);
  const [savedProjectView, setSavedProjectView] = useState<ProjectView>(defaultProjectView);
  const [selected, setSelected] = useState<ExecutionTask | null>(null);
  const [creating, setCreating] = useState<"task" | "phase" | null>(null);
  const [busy, setBusy] = useState("");
  const [automationAction, setAutomationAction] = useState<
    "set_project_health" | "set_task_priority" | "notify_owner" | "assign_project_owner" | "create_followup_task"
  >("notify_owner");
  function openProjectView(nextView: ProjectView) {
    setProjectView(nextView);
    setView(nextView);
  }
  async function makeProjectViewDefault() {
    setBusy("project-view-preference");
    await saveDefaultProjectView({ data: { view: projectView } });
    setSavedProjectView(projectView);
    setBusy("");
  }
  async function submitTaskOrganization(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    setBusy("organize-task");
    const f = new FormData(e.currentTarget);
    await organizeTask({ data: {
      id: selected.id,
      phaseId: String(f.get("phaseId")) || null,
      tags: String(f.get("tags")).split(",").map(x => x.trim()).filter(Boolean),
      reminderAt: String(f.get("reminderAt")) ? new Date(String(f.get("reminderAt"))).toISOString() : null,
      recurrenceRule: (String(f.get("recurrenceRule")) || null) as "daily" | "weekly" | "monthly" | null,
      sequence: Number(f.get("sequence")) || selected.sequence,
    }});
    await router.invalidate();
    setSelected(null);
    setBusy("");
  }
  async function change(task: ExecutionTask, status: ExecutionTask["status"]) {
    setBusy(task.id);
    await update({
      data: {
        id: task.id,
        status,
        progress:
          status === "done" ? 100 : status === "todo" ? 0 : task.progress,
      },
    });
    await router.invalidate();
    setBusy("");
  }
  async function submitAutomation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy("automation");
    await saveAutomation({
      data: {
        projectId: project.id,
        name: String(f.get("name")),
        triggerType: String(f.get("triggerType")) as "task_status_changed" | "task_created" | "task_overdue",
        conditionValue: String(
          f.get("conditionValue"),
        ) as ExecutionTask["status"],
        actionType: automationAction,
        actionValue:
          ["notify_owner","assign_project_owner"].includes(automationAction)
            ? null
            : String(f.get("actionValue")),
        enabled: true,
      },
    });
    form.reset();
    setAutomationAction("notify_owner");
    await router.invalidate();
    setBusy("");
  }
  async function removeAutomation(id: string) {
    setBusy(id);
    await deleteAutomation({ data: { id } });
    await router.invalidate();
    setBusy("");
  }
  async function submitBaseline(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy("baseline");
    await createBaseline({
      data: {
        projectId: project.id,
        name: String(new FormData(form).get("name")),
      },
    });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function removeBaseline(id: string) {
    setBusy(id);
    await deleteBaseline({ data: { id } });
    await router.invalidate();
    setBusy("");
  }
  async function submitComment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = e.currentTarget;
    const formData = new FormData(form);
    const body = String(formData.get("body"));
    setBusy("comment");
    await comment({ data: { taskId: selected.id, body,mentionUserIds:formData.getAll("mentions").map(String),notifyAll:formData.get("notifyAll")==="on" } });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function submitTime(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy("time");
    await logTime({
      data: {
        projectId: project.id,
        taskId: selected.id,
        workDate: String(f.get("workDate")),
        hours: Number(f.get("hours")),
        description: String(f.get("description")),
      },
    });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function submitDependency(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy("dependency");
    await dependency({
      data: {
        predecessorTaskId: String(f.get("predecessorTaskId")),
        successorTaskId: selected.id,
        dependencyType: String(f.get("dependencyType")) as
          | "finish_to_start"
          | "start_to_start"
          | "finish_to_finish"
          | "start_to_finish",
        lagDays: Number(f.get("lagDays")),
      },
    });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function submitIssue(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy("issue");
    await createIssue({
      data: {
        projectId: project.id,
        taskId: String(f.get("taskId")) || undefined,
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
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function resolveIssue(id: string) {
    setBusy(id);
    await updateIssue({ data: { id, status: "resolved" } });
    await router.invalidate();
    setBusy("");
  }
  async function submitDocument(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get("file");
    if (!(file instanceof File) || !file.size) return;
    setBusy("document");
    await uploadDocument({
      data: {
        projectId: project.id,
        taskId: String(f.get("taskId")) || undefined,
        issueId: String(f.get("issueId")) || undefined,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        base64: await fileToBase64(file),
        category: String(f.get("category")) as
          | "document"
          | "evidence"
          | "deliverable"
          | "meeting"
          | "approval"
          | "other",
        visibility: String(f.get("visibility")) as "internal" | "client",
        description: String(f.get("description")),
      },
    });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function download(id: string) {
    setBusy(id);
    const file = await downloadDocument({ data: { id } });
    const bytes = Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: file.mimeType }));
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
    setBusy("");
  }
  async function submitSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy("settings");
    await updateProject({
      data: {
        id: project.id,
        name: String(f.get("name")),
        description: String(f.get("description")),
        status: String(f.get("status")) as
          "planning" | "active" | "on_hold" | "completed" | "cancelled",
        health: String(f.get("health")) as
          "on_track" | "attention" | "at_risk" | "blocked",
        priority: String(f.get("priority")) as
          "low" | "medium" | "high" | "critical",
        ownerUserId: String(f.get("ownerUserId")) || undefined,
        startDate: String(f.get("startDate")) || null,
        dueDate: String(f.get("dueDate")) || null,
        budget: Number(f.get("budget")) || 0,
        billingModel: String(f.get("billingModel")) as
          "fixed" | "hourly" | "internal",
        hourlyRate: Number(f.get("hourlyRate")) || 0,
        hourlyCost: Number(f.get("hourlyCost")) || 0,
      },
    });
    await router.invalidate();
    setBusy("");
  }
  async function submitTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy("create-task");
    await createTask({
      data: {
        projectId: project.id,
        phaseId: String(f.get("phaseId")) || undefined,
        parentTaskId: String(f.get("parentTaskId")) || undefined,
        name: String(f.get("name")),
        description: String(f.get("description")),
        instructions: String(f.get("instructions")),
        priority: String(f.get("priority")) as
          "low" | "medium" | "high" | "critical",
        assigneeUserId: String(f.get("assigneeUserId")) || undefined,
        startDate: String(f.get("startDate")) || undefined,
        dueDate: String(f.get("dueDate")) || undefined,
        plannedHours: Number(f.get("plannedHours")) || 0,
        acceptanceCriteria: String(f.get("acceptanceCriteria")) || undefined,
        evidenceRequired: String(f.get("evidenceRequired")) || undefined,
      },
    });
    setCreating(null);
    await router.invalidate();
    setBusy("");
  }
  async function submitPhase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy("create-phase");
    await createPhase({
      data: {
        projectId: project.id,
        name: String(f.get("name")),
        description: String(f.get("description")),
        startDate: String(f.get("startDate")) || undefined,
        dueDate: String(f.get("dueDate")) || undefined,
        acceptanceCriteria: String(f.get("acceptanceCriteria")) || undefined,
      },
    });
    setCreating(null);
    await router.invalidate();
    setBusy("");
  }
  async function submitChecklist(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = e.currentTarget;
    const title = String(new FormData(form).get("title"));
    setBusy("checklist");
    await addChecklist({ data: { taskId: selected.id, title } });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function toggleCheck(id: string, completed: boolean) {
    setBusy(id);
    await toggleChecklist({ data: { id, completed } });
    await router.invalidate();
    setBusy("");
  }
  async function submitTaskEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const f = new FormData(e.currentTarget);
    setBusy("edit-task");
    await editTask({
      data: {
        id: selected.id,
        phaseId: String(f.get("phaseId")) || null,
        parentTaskId: String(f.get("parentTaskId")) || null,
        name: String(f.get("name")),
        description: String(f.get("description")),
        instructions: String(f.get("instructions")),
        priority: String(f.get("priority")) as
          "low" | "medium" | "high" | "critical",
        assigneeUserId: String(f.get("assigneeUserId")) || null,
        reviewerUserId: String(f.get("reviewerUserId")) || null,
        startDate: String(f.get("startDate")) || null,
        dueDate: String(f.get("dueDate")) || null,
        plannedHours: Number(f.get("plannedHours")) || 0,
        acceptanceCriteria: String(f.get("acceptanceCriteria")) || null,
        evidenceRequired: String(f.get("evidenceRequired")) || null,
      },
    });
    setSelected(null);
    await router.invalidate();
    setBusy("");
  }
  async function submitMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy("member");
    await saveMember({
      data: {
        projectId: project.id,
        userId: String(f.get("userId")),
        role: String(f.get("role")) as
          "owner" | "manager" | "member" | "reviewer" | "viewer",
        allocationPercent: Number(f.get("allocationPercent")) || null,
      },
    });
    form.reset();
    await router.invalidate();
    setBusy("");
  }
  async function deleteMember(userId: string) {
    setBusy(userId);
    await removeMember({ data: { projectId: project.id, userId } });
    await router.invalidate();
    setBusy("");
  }
  async function decideDocument(id: string, status: "approved" | "rejected") {
    setBusy(id);
    await reviewDocument({ data: { id, status, note: "" } });
    await router.invalidate();
    setBusy("");
  }
  return (
    <ProjectShell
      title={project.name}
      eyebrow={`${project.code} · ${project.client_name ?? "PROJETO INTERNO"}`}
      action={
        <div className="flex gap-2">
          <button
            onClick={() => setCreating("phase")}
            className="h-8 rounded-lg border border-[#d8e0ea] bg-white px-3 text-[9px] font-bold text-[#4d6380]"
          >
            Nova fase
          </button>
          <button
            onClick={() => setCreating("task")}
            className="h-8 rounded-lg border-0 bg-[#062a63] px-3 text-[9px] font-bold text-white"
          >
            Nova tarefa
          </button>
          <Link
            to="/projetos"
            className="rounded-[10px] border border-[#d8e0ea] bg-white px-4 py-2.5 text-[10px] font-bold text-[#4d6380] no-underline"
          >
            ← Portfólio
          </Link>
        </div>
      }
    >
      <section className="grid grid-cols-[1fr_auto] gap-5 rounded-2xl border border-[#dce4ed] bg-white p-5 max-lg:grid-cols-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#e8f0f8] px-2.5 py-1 text-[8px] font-extrabold text-[#35658f]">
              {status(project.status)}
            </span>
            <span className="rounded-full bg-[#eef3e8] px-2.5 py-1 text-[8px] font-extrabold text-[#52733e]">
              {priority(project.priority)}
            </span>
          </div>
          <p className="mt-3 max-w-[850px] text-[10px] leading-5 text-[#60748a]">
            {project.description ||
              `Projeto criado a partir de ${project.product_name}.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[9px] text-[#718196]">
            <span>
              <b className="text-[#304b68]">Responsável:</b>{" "}
              {project.owner_name ?? "Não definido"}
            </span>
            <span>
              <b className="text-[#304b68]">Prazo:</b>{" "}
              {project.due_date ? date(project.due_date) : "Não definido"}
            </span>
            <span>
              <b className="text-[#304b68]">Planejado:</b>{" "}
              {project.planned_hours}h
            </span>
            <span>
              <b className="text-[#304b68]">Apontado:</b> {project.actual_hours}
              h
            </span>
          </div>
        </div>
        <div className="min-w-[210px]">
          <div className="flex justify-between text-[10px] font-extrabold text-[#315574]">
            <span>Progresso geral</span>
            <span>{project.progress}%</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e6edf3]">
            <i
              className="block h-full rounded-full bg-[#4c80ae]"
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <p className="mt-3 text-right text-[8px] text-[#7c8b9d]">
            {project.tasks_done} de {project.tasks_total} tarefas concluídas
          </p>
        </div>
      </section>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#dce4ed]">
        <div className="flex gap-1">
          {(
            [
              ["project", "Projeto"],
              [
                "issues",
                `Problemas (${issues.filter((i) => !["resolved", "closed", "cancelled"].includes(i.status)).length})`,
              ],
              ["documents", `Documentos (${documents.length})`],
              ["members", `Equipe (${members.length})`],
              ["automations", `Automações (${automationRules.length})`],
              ["baselines", `Baselines (${baselines.length})`],
              ["activity", "Atividade"],
              ["settings", "Configurações"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => id === "project" ? setView(projectView) : setView(id)}
              className={`cursor-pointer border-0 border-b-2 px-4 py-3 text-[10px] font-bold ${(id === "project" ? ["board", "list", "phases", "gantt"].includes(view) : view === id) ? "border-[#123f78] bg-transparent text-[#123f78]" : "border-transparent bg-transparent text-[#748399]"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {["board", "list", "phases", "gantt"].includes(view) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[9px] text-[#748399]">
            {tasks.length} tarefas · {project.tasks_blocked} bloqueadas
          </span>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-[9px] font-bold text-[#60748a]">
              Visualização
              <select value={projectView} onChange={(event) => openProjectView(event.target.value as ProjectView)} className="cursor-pointer rounded-lg border border-[#cfd9e5] bg-white px-3 py-2 text-[9px] font-bold text-[#315574] outline-none focus:border-[#123f78]">
                <option value="board">Quadro</option>
                <option value="list">Lista</option>
                <option value="phases">Fases</option>
                <option value="gantt">Gantt</option>
              </select>
            </label>
            <button type="button" title={savedProjectView === projectView ? "Esta é sua visualização padrão" : "Tornar esta visualização padrão"} aria-label={savedProjectView === projectView ? "Visualização padrão" : "Tornar visualização padrão"} disabled={busy === "project-view-preference" || savedProjectView === projectView} onClick={makeProjectViewDefault} className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[#cfd9e5] bg-white text-[14px] text-[#426686] disabled:cursor-default disabled:bg-[#f8fafc] disabled:opacity-65">
              {busy === "project-view-preference" ? '…' : savedProjectView === projectView ? '★' : '☆'}
            </button>
          </div>
        </div>
      )}
      {view === "board" && (
        <section className="mt-4 grid grid-cols-5 gap-3 overflow-x-auto pb-3 max-2xl:grid-cols-[repeat(5,minmax(235px,1fr))]">
          {lanes.map(([id, label]) => {
            const items = tasks.filter((t) => t.status === id);
            return (
              <div
                key={id}
                className="min-h-[430px] rounded-xl bg-[#eaf0f6] p-2.5"
              >
                <header className="mb-2 flex items-center justify-between px-1 py-1">
                  <strong className="text-[10px] text-[#294b6d]">
                    {label}
                  </strong>
                  <span className="grid size-5 place-items-center rounded-full bg-white text-[8px] font-bold text-[#60748a]">
                    {items.length}
                  </span>
                </header>
                <div className="grid gap-2">
                  {items.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      busy={busy === task.id}
                      onOpen={() => setSelected(task)}
                      onChange={(s) => change(task, s)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}
      {view === "list" && (
        <section className="mt-4 overflow-hidden rounded-xl border border-[#dce4ed] bg-white">
          <div className="grid grid-cols-[110px_1fr_150px_120px_100px] gap-3 border-b border-[#e4e9ef] bg-[#f7f9fc] px-4 py-3 text-[8px] font-extrabold tracking-[.7px] text-[#718196]">
            <span>CÓDIGO</span>
            <span>TAREFA</span>
            <span>RESPONSÁVEL</span>
            <span>STATUS</span>
            <span>PRAZO</span>
          </div>
          {tasks.map((task) => (
            <button
              key={task.id}
              onClick={() => setSelected(task)}
              className="grid w-full cursor-pointer grid-cols-[110px_1fr_150px_120px_100px] gap-3 border-0 border-b border-[#edf0f4] bg-white px-4 py-3 text-left text-[9px] text-[#52667d] hover:bg-[#fafbfd]"
            >
              <b className="text-[#315f8b]">{task.code}</b>
              <strong className="text-[#263f5b]">{task.name}</strong>
              <span>{task.assignee_name ?? "Não definido"}</span>
              <span>{taskStatus(task.status)}</span>
              <span>{task.due_date ? date(task.due_date) : "—"}</span>
            </button>
          ))}
        </section>
      )}
      {view === "phases" && (
        <section className="mt-4 grid gap-3">
          {phases.map((phase) => (
            <details
              key={phase.id}
              className="rounded-xl border border-[#d9e2eb] bg-white"
            >
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                <span className="grid size-8 place-items-center rounded-lg bg-[#e9f0f8] text-[9px] font-extrabold text-[#315f8b]">
                  {phase.code}
                </span>
                <div>
                  <strong className="text-[12px] text-[#173d68]">
                    {phase.name}
                  </strong>
                  <small className="mt-1 block text-[8px] text-[#748399]">
                    {phase.tasks.length} tarefas
                  </small>
                </div>
                <div className="ml-auto w-32">
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#e7edf3]">
                    <i
                      className="block h-full bg-[#4f80ad]"
                      style={{ width: `${phase.progress}%` }}
                    />
                  </div>
                  <span className="mt-1 block text-right text-[8px] text-[#748399]">
                    {phase.progress}%
                  </span>
                </div>
              </summary>
              <div className="border-t border-[#e4e9ef] p-3">
                {phase.tasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => setSelected(task)}
                    className="flex w-full cursor-pointer items-center gap-3 border-0 border-b border-[#edf0f4] bg-white p-3 text-left"
                  >
                    <span className="text-[8px] font-bold text-[#52769a]">
                      {task.code}
                    </span>
                    <strong className="text-[10px] text-[#304b68]">
                      {task.name}
                    </strong>
                    <span className="ml-auto text-[8px] text-[#718196]">
                      {taskStatus(task.status)}
                    </span>
                  </button>
                ))}
              </div>
            </details>
          ))}
        </section>
      )}
      {view === "gantt" && (
        <ProjectGantt
          phases={phases}
          tasks={tasks}
          dependencies={dependencies}
          startDate={project.start_date}
          dueDate={project.due_date}
        />
      )}
      {view === "issues" && (
        <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="overflow-hidden rounded-xl border border-[#dce4ed] bg-white">
            <header className="border-b border-[#e4e9ef] px-4 py-3">
              <h3 className="text-[11px] font-extrabold text-[#294b6d]">
                Problemas do projeto
              </h3>
              <p className="mt-1 text-[8px] text-[#748399]">
                Impedimentos ligados ao projeto ou a uma tarefa.
              </p>
            </header>
            <div className="divide-y divide-[#edf0f4]">
              {issues.length ? (
                issues.map((issue) => (
                  <article
                    key={issue.id}
                    className="grid grid-cols-[1fr_auto] gap-3 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <b className="text-[8px] text-[#52769a]">
                          {issue.code}
                        </b>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[8px] font-bold ${issue.severity === "critical" ? "bg-[#fde7e4] text-[#a53d35]" : issue.severity === "high" ? "bg-[#fff0d9] text-[#99611d]" : "bg-[#eaf1f8] text-[#416d95]"}`}
                        >
                          {issueSeverity(issue.severity)}
                        </span>
                        <span className="text-[8px] text-[#77889a]">
                          {issueStatus(issue.status)}
                        </span>
                      </div>
                      <strong className="mt-2 block text-[11px] text-[#273f59]">
                        {issue.title}
                      </strong>
                      {issue.description && (
                        <p className="mt-1 text-[9px] leading-4 text-[#6a7d91]">
                          {issue.description}
                        </p>
                      )}
                      <small className="mt-2 block text-[8px] text-[#8593a2]">
                        {issue.task_code
                          ? `${issue.task_code} · ${issue.task_name} · `
                          : ""}
                        {issue.owner_name ?? "Sem responsável"}
                      </small>
                    </div>
                    {!["resolved", "closed", "cancelled"].includes(
                      issue.status,
                    ) && (
                      <button
                        disabled={busy === issue.id}
                        onClick={() => resolveIssue(issue.id)}
                        className="self-center rounded-md border border-[#bfd1c8] bg-[#f4faf7] px-2.5 py-1.5 text-[8px] font-bold text-[#3d725e]"
                      >
                        Resolver
                      </button>
                    )}
                  </article>
                ))
              ) : (
                <p className="p-8 text-center text-[9px] text-[#748399]">
                  Nenhum problema registrado.
                </p>
              )}
            </div>
          </div>
          <form
            onSubmit={submitIssue}
            className="h-fit rounded-xl border border-[#dce4ed] bg-white p-4"
          >
            <h3 className="text-[11px] font-extrabold text-[#294b6d]">
              Registrar problema
            </h3>
            <div className="mt-3 grid gap-2.5">
              <MiniField label="Título">
                <input name="title" required className={drawerInput} />
              </MiniField>
              <MiniField label="Descrição">
                <textarea
                  name="description"
                  className={drawerInput + " min-h-16"}
                />
              </MiniField>
              <MiniField label="Tarefa relacionada">
                <select name="taskId" className={drawerInput}>
                  <option value="">Projeto em geral</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} · {t.name}
                    </option>
                  ))}
                </select>
              </MiniField>
              <div className="grid grid-cols-2 gap-2">
                <MiniField label="Severidade">
                  <select name="severity" className={drawerInput}>
                    <option value="medium">Média</option>
                    <option value="low">Baixa</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </MiniField>
                <MiniField label="Categoria">
                  <select name="category" className={drawerInput}>
                    <option value="impediment">Impedimento</option>
                    <option value="risk">Risco</option>
                    <option value="quality">Qualidade</option>
                    <option value="scope">Escopo</option>
                    <option value="client">Cliente</option>
                    <option value="technical">Técnico</option>
                    <option value="other">Outro</option>
                  </select>
                </MiniField>
                <MiniField label="Responsável">
                  <select name="ownerUserId" className={drawerInput}>
                    <option value="">Não definido</option>
                    {options.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </MiniField>
                <MiniField label="Prazo">
                  <input type="date" name="dueDate" className={drawerInput} />
                </MiniField>
              </div>
              <button
                disabled={busy === "issue"}
                className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white"
              >
                {busy === "issue" ? "Salvando…" : "Registrar problema"}
              </button>
            </div>
          </form>
        </section>
      )}
      {view === "documents" && (
        <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="overflow-hidden rounded-xl border border-[#dce4ed] bg-white">
            <header className="border-b border-[#e4e9ef] px-4 py-3">
              <h3 className="text-[11px] font-extrabold text-[#294b6d]">
                Documentos e evidências
              </h3>
              <p className="mt-1 text-[8px] text-[#748399]">
                Arquivos versionados do projeto, das tarefas e entregáveis.
              </p>
            </header>
            <div className="divide-y divide-[#edf0f4]">
              {documents.length ? (
                documents.map((doc) => (
                  <article key={doc.id} className="flex items-center gap-3 p-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#eaf1f8] text-[9px] font-bold text-[#416d95]">
                      {documentIcon(doc.category)}
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate text-[10px] text-[#29445f]">
                        {doc.name}
                      </strong>
                      <small className="mt-1 block text-[8px] text-[#7b8999]">
                        {documentCategory(doc.category)} · v{doc.version} ·{" "}
                        {formatBytes(doc.size_bytes)}
                        {doc.task_code ? ` · ${doc.task_code}` : ""} ·{" "}
                        {doc.visibility === "client"
                          ? "Visível ao cliente"
                          : "Interno"}
                      </small>
                      {doc.approval_status !== "not_required" && (
                        <span
                          className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[7px] font-bold ${doc.approval_status === "approved" ? "bg-[#e4f2e8] text-[#3f754c]" : doc.approval_status === "rejected" ? "bg-[#f8e8e6] text-[#9b463d]" : "bg-[#fff0d9] text-[#93611f]"}`}
                        >
                          {documentApproval(doc.approval_status)}
                        </span>
                      )}
                    </div>
                    <div className="ml-auto flex shrink-0 gap-1.5">
                      {doc.approval_status === "pending" && (
                        <>
                          <button
                            disabled={busy === doc.id}
                            onClick={() => decideDocument(doc.id, "approved")}
                            className="rounded-md border-0 bg-[#e4f2e8] px-2 py-1.5 text-[8px] font-bold text-[#3f754c]"
                          >
                            Aprovar
                          </button>
                          <button
                            disabled={busy === doc.id}
                            onClick={() => decideDocument(doc.id, "rejected")}
                            className="rounded-md border-0 bg-[#f8e8e6] px-2 py-1.5 text-[8px] font-bold text-[#9b463d]"
                          >
                            Rejeitar
                          </button>
                        </>
                      )}
                      <button
                        disabled={busy === doc.id}
                        onClick={() => download(doc.id)}
                        className="rounded-md border border-[#d5e0eb] bg-white px-2.5 py-1.5 text-[8px] font-bold text-[#506b86]"
                      >
                        Baixar
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <p className="p-8 text-center text-[9px] text-[#748399]">
                  Nenhum documento enviado.
                </p>
              )}
            </div>
          </div>
          <form
            onSubmit={submitDocument}
            className="h-fit rounded-xl border border-[#dce4ed] bg-white p-4"
          >
            <h3 className="text-[11px] font-extrabold text-[#294b6d]">
              Adicionar arquivo
            </h3>
            <p className="mt-1 text-[8px] text-[#748399]">
              Até 10 MB. Arquivos com o mesmo nome recebem nova versão.
            </p>
            <div className="mt-3 grid gap-2.5">
              <MiniField label="Arquivo">
                <input
                  type="file"
                  name="file"
                  required
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Tipo">
                <select name="category" className={drawerInput}>
                  <option value="document">Documento</option>
                  <option value="evidence">Evidência</option>
                  <option value="deliverable">Entregável</option>
                  <option value="meeting">Reunião</option>
                  <option value="approval">Aprovação</option>
                  <option value="other">Outro</option>
                </select>
              </MiniField>
              <MiniField label="Tarefa relacionada">
                <select name="taskId" className={drawerInput}>
                  <option value="">Projeto em geral</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} · {t.name}
                    </option>
                  ))}
                </select>
              </MiniField>
              <MiniField label="Problema relacionado">
                <select name="issueId" className={drawerInput}>
                  <option value="">Nenhum</option>
                  {issues.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.code} · {i.title}
                    </option>
                  ))}
                </select>
              </MiniField>
              <MiniField label="Visibilidade">
                <select name="visibility" className={drawerInput}>
                  <option value="internal">Somente equipe interna</option>
                  <option value="client">Visível ao cliente</option>
                </select>
              </MiniField>
              <MiniField label="Descrição">
                <textarea
                  name="description"
                  className={drawerInput + " min-h-14"}
                />
              </MiniField>
              <button
                disabled={busy === "document"}
                className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white"
              >
                {busy === "document" ? "Enviando…" : "Enviar arquivo"}
              </button>
            </div>
          </form>
        </section>
      )}
      {view === "members" && (
        <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="overflow-hidden rounded-xl border border-[#dce4ed] bg-white">
            <header className="border-b border-[#e4e9ef] px-4 py-3">
              <h3 className="text-[11px] font-extrabold text-[#294b6d]">
                Equipe do projeto
              </h3>
              <p className="mt-1 text-[8px] text-[#748399]">
                Papéis, responsabilidade e percentual de alocação.
              </p>
            </header>
            <div className="divide-y divide-[#edf0f4]">
              {members.map((member) => (
                <article
                  key={member.user_id}
                  className="grid grid-cols-[1fr_110px_110px_auto] items-center gap-3 p-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 place-items-center rounded-full bg-[#e7eef6] text-[8px] font-extrabold text-[#315f8b]">
                      {memberInitials(member.name)}
                    </span>
                    <div>
                      <strong className="block text-[10px] text-[#29445f]">
                        {member.name}
                      </strong>
                      <small className="text-[8px] text-[#8492a1]">
                        {member.email}
                      </small>
                    </div>
                  </div>
                  <span className="text-[9px] font-bold text-[#526a82]">
                    {memberRole(member.role)}
                  </span>
                  <span className="text-[9px] text-[#6b7e92]">
                    {member.allocation_percent ?? 0}% alocado
                  </span>
                  <button
                    disabled={
                      member.role === "owner" || busy === member.user_id
                    }
                    onClick={() => deleteMember(member.user_id)}
                    className="rounded-md border border-[#e4d1ce] bg-white px-2 py-1.5 text-[8px] font-bold text-[#985047] disabled:opacity-35"
                  >
                    Remover
                  </button>
                </article>
              ))}
            </div>
          </div>
          <form
            onSubmit={submitMember}
            className="h-fit rounded-xl border border-[#dce4ed] bg-white p-4"
          >
            <h3 className="text-[11px] font-extrabold text-[#294b6d]">
              Adicionar ou atualizar
            </h3>
            <p className="mt-1 text-[8px] text-[#748399]">
              Selecionar alguém já presente atualiza o papel e a alocação.
            </p>
            <div className="mt-3 grid gap-2.5">
              <MiniField label="Pessoa">
                <select
                  required
                  name="userId"
                  defaultValue=""
                  className={drawerInput}
                >
                  <option value="" disabled>
                    Selecionar pessoa
                  </option>
                  {options.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </MiniField>
              <MiniField label="Papel">
                <select
                  name="role"
                  defaultValue="member"
                  className={drawerInput}
                >
                  <option value="owner">Responsável</option>
                  <option value="manager">Gestor</option>
                  <option value="member">Membro</option>
                  <option value="reviewer">Revisor</option>
                  <option value="viewer">Observador</option>
                </select>
              </MiniField>
              <MiniField label="Alocação no projeto">
                <input
                  type="number"
                  name="allocationPercent"
                  min="0"
                  max="100"
                  defaultValue="100"
                  className={drawerInput}
                />
              </MiniField>
              <button
                disabled={busy === "member"}
                className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white"
              >
                {busy === "member" ? "Salvando…" : "Salvar membro"}
              </button>
            </div>
          </form>
        </section>
      )}
      {view === "automations" && (
        <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="overflow-hidden rounded-xl border border-[#dce4ed] bg-white">
            <header className="border-b border-[#e4e9ef] px-4 py-3">
              <h3 className="text-[11px] font-extrabold text-[#294b6d]">
                Regras ativas
              </h3>
              <p className="mt-1 text-[8px] text-[#748399]">
                Ações executadas automaticamente quando uma tarefa muda de
                status.
              </p>
            </header>
            <div className="divide-y divide-[#edf0f4]">
              {automationRules.map((rule) => (
                <article
                  key={rule.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-3 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-[10px] text-[#294866]">
                        {rule.name}
                      </strong>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[7px] font-bold ${rule.enabled ? "bg-[#e4f2e8] text-[#3f754c]" : "bg-[#eef1f4] text-[#77889a]"}`}
                      >
                        {rule.enabled ? "Ativa" : "Inativa"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[8px] text-[#687c91]">
                      Quando a tarefa ficar{" "}
                      <b>{taskStatus(rule.condition_value)}</b>,{" "}
                      {automationActionLabel(
                        rule.action_type,
                        rule.action_value,
                      )}
                      .
                    </p>
                  </div>
                  <button
                    disabled={busy === rule.id}
                    onClick={() => removeAutomation(rule.id)}
                    className="rounded-md border border-[#ead5d2] bg-white px-2.5 py-1.5 text-[8px] font-bold text-[#9a4a42]"
                  >
                    Remover
                  </button>
                </article>
              ))}
              {!automationRules.length && (
                <p className="p-8 text-center text-[9px] text-[#748399]">
                  Nenhuma automação configurada.
                </p>
              )}
            </div>
          </div>
          <form
            onSubmit={submitAutomation}
            className="h-fit rounded-xl border border-[#dce4ed] bg-white p-4"
          >
            <h3 className="text-[11px] font-extrabold text-[#294b6d]">
              Nova automação
            </h3>
            <div className="mt-3 grid gap-2.5">
              <MiniField label="Nome da regra">
                <input
                  name="name"
                  required
                  placeholder="Ex.: sinalizar tarefa bloqueada"
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Gatilho">
                <select name="triggerType" className={drawerInput}>
                  <option value="task_status_changed">Status da tarefa alterado</option>
                  <option value="task_created">Tarefa criada</option>
                  <option value="task_overdue">Tarefa atrasada</option>
                </select>
              </MiniField>
              <MiniField label="Quando a tarefa mudar para">
                <select name="conditionValue" className={drawerInput}>
                  <option value="todo">A fazer</option>
                  <option value="in_progress">Em andamento</option>
                  <option value="in_review">Em validação</option>
                  <option value="blocked">Bloqueada</option>
                  <option value="done">Concluída</option>
                  <option value="cancelled">Cancelada</option>
                </select>
              </MiniField>
              <MiniField label="Executar ação">
                <select
                  value={automationAction}
                  onChange={(e) =>
                    setAutomationAction(
                      e.target.value as typeof automationAction,
                    )
                  }
                  className={drawerInput}
                >
                  <option value="notify_owner">
                    Notificar responsável do projeto
                  </option>
                  <option value="set_project_health">
                    Alterar saúde do projeto
                  </option>
                  <option value="set_task_priority">
                    Alterar prioridade da tarefa
                  </option>
                  <option value="assign_project_owner">Atribuir ao responsável do projeto</option>
                  <option value="create_followup_task">Criar tarefa de acompanhamento</option>
                </select>
              </MiniField>
              {automationAction === "set_project_health" && (
                <MiniField label="Nova saúde">
                  <select name="actionValue" className={drawerInput}>
                    <option value="on_track">No prazo</option>
                    <option value="attention">Atenção</option>
                    <option value="at_risk">Em risco</option>
                    <option value="blocked">Bloqueado</option>
                  </select>
                </MiniField>
              )}
              {automationAction === "set_task_priority" && (
                <MiniField label="Nova prioridade">
                  <select name="actionValue" className={drawerInput}>
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </MiniField>
              )}
              {automationAction === "create_followup_task" && (
                <MiniField label="Nome da nova tarefa"><input name="actionValue" required className={drawerInput}/></MiniField>
              )}
              <button
                disabled={busy === "automation"}
                className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white"
              >
                {busy === "automation" ? "Salvando…" : "Criar automação"}
              </button>
            </div>
          </form>
          <section className="lg:col-span-2 rounded-xl border border-[#dce4ed] bg-white p-4"><h3 className="text-[11px] font-extrabold text-[#294b6d]">Histórico de execuções</h3><div className="mt-3 grid gap-2">{automationRuns.map(run=><div key={run.id} className="grid grid-cols-[1fr_140px] gap-3 border-t border-[#edf0f4] pt-2 text-[8px] text-[#60748a]"><span><b>{run.rule_name??"Regra removida"}</b>{run.task_name?` · ${run.task_name}`:""}</span><span className="text-right">{new Date(run.created_at).toLocaleString("pt-BR")}</span></div>)}{!automationRuns.length&&<p className="text-[8px] text-[#8290a0]">Nenhuma execução registrada.</p>}</div></section>
        </section>
      )}
      {view === "baselines" && (
        <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid gap-3">
            {baselines.map((baseline) => {
              const stats = baselineStats(baseline, tasks, project.due_date);
              return (
                <article
                  key={baseline.id}
                  className="rounded-xl border border-[#dce4ed] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[8px] font-bold uppercase tracking-[.6px] text-[#718196]">
                        PLANO CONGELADO
                      </span>
                      <h3 className="mt-1 text-[12px] font-extrabold text-[#294866]">
                        {baseline.name}
                      </h3>
                      <p className="mt-1 text-[8px] text-[#8290a0]">
                        {new Date(baseline.created_at).toLocaleString("pt-BR")}{" "}
                        · {baseline.creator_name ?? "Sistema"}
                      </p>
                    </div>
                    <button
                      disabled={busy === baseline.id}
                      onClick={() => removeBaseline(baseline.id)}
                      className="rounded-md border border-[#ead5d2] bg-white px-2.5 py-1.5 text-[8px] font-bold text-[#9a4a42]"
                    >
                      Remover
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-4 gap-2 max-md:grid-cols-2">
                    <BaselineMetric
                      label="Prazo original"
                      value={
                        baseline.snapshot.project.due_date
                          ? date(baseline.snapshot.project.due_date)
                          : "Sem prazo"
                      }
                    />
                    <BaselineMetric
                      label="Desvio do projeto"
                      value={
                        stats.projectDelay === null
                          ? "—"
                          : `${stats.projectDelay > 0 ? "+" : ""}${stats.projectDelay} dias`
                      }
                      danger={(stats.projectDelay ?? 0) > 0}
                    />
                    <BaselineMetric
                      label="Tarefas atrasadas"
                      value={String(stats.delayedTasks)}
                      danger={stats.delayedTasks > 0}
                    />
                    <BaselineMetric
                      label="Horas adicionadas"
                      value={`${stats.hoursDelta > 0 ? "+" : ""}${stats.hoursDelta.toFixed(1)}h`}
                      danger={stats.hoursDelta > 0}
                    />
                  </div>
                </article>
              );
            })}
            {!baselines.length && (
              <div className="rounded-xl border border-dashed border-[#ccd8e4] bg-white p-10 text-center">
                <h3 className="text-[12px] text-[#294866]">
                  Nenhuma baseline criada
                </h3>
                <p className="mt-2 text-[9px] text-[#748399]">
                  Congele o cronograma aprovado para acompanhar alterações de
                  prazo e esforço.
                </p>
              </div>
            )}
          </div>
          <form
            onSubmit={submitBaseline}
            className="h-fit rounded-xl border border-[#dce4ed] bg-white p-4"
          >
            <h3 className="text-[11px] font-extrabold text-[#294b6d]">
              Criar baseline
            </h3>
            <p className="mt-1 text-[8px] leading-4 text-[#748399]">
              Salva uma fotografia imutável das datas, horas e progresso atuais.
            </p>
            <div className="mt-3 grid gap-2">
              <MiniField label="Nome do plano">
                <input
                  required
                  name="name"
                  placeholder="Ex.: Plano aprovado v1"
                  className={drawerInput}
                />
              </MiniField>
              <button
                disabled={busy === "baseline"}
                className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white"
              >
                {busy === "baseline"
                  ? "Salvando…"
                  : "Congelar cronograma atual"}
              </button>
            </div>
          </form>
        </section>
      )}
      {view === "activity" && (
        <section className="mt-4 overflow-hidden rounded-xl border border-[#dce4ed] bg-white">
          <header className="border-b border-[#e4e9ef] bg-[#f8fafc] px-5 py-4">
            <h3 className="text-[11px] font-extrabold text-[#294b6d]">
              Histórico do projeto
            </h3>
            <p className="mt-1 text-[8px] text-[#748399]">
              Alterações, comentários, horas e dependências
            </p>
          </header>
          <div className="divide-y divide-[#edf0f4]">
            {activity.length ? (
              activity.map((item) => (
                <div key={item.id} className="flex gap-3 p-4">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-[#5d87ac]" />
                  <div>
                    <p className="text-[10px] text-[#40566f]">
                      <b>{item.actor_name ?? "Sistema"}</b>{" "}
                      {activityLabel(item.action)}
                      {item.task_name && (
                        <>
                          {" "}
                          em <b>{item.task_name}</b>
                        </>
                      )}
                    </p>
                    <span className="mt-1 block text-[8px] text-[#8a97a6]">
                      {new Date(item.created_at).toLocaleString("pt-BR")}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="p-8 text-center text-[9px] text-[#748399]">
                Nenhuma atividade registrada.
              </p>
            )}
          </div>
        </section>
      )}
      {view === "settings" && (
        <form
          onSubmit={submitSettings}
          className="mt-4 overflow-hidden rounded-xl border border-[#dce4ed] bg-white"
        >
          <header className="border-b border-[#e4e9ef] px-5 py-4">
            <h3 className="text-[12px] font-extrabold text-[#294b6d]">
              Configurações do projeto
            </h3>
            <p className="mt-1 text-[8px] text-[#748399]">
              Planejamento, responsabilidade, orçamento e modelo de cobrança.
            </p>
          </header>
          <div className="grid gap-4 p-5">
            <div className="grid gap-3 md:grid-cols-[1fr_220px]">
              <MiniField label="Nome do projeto">
                <input
                  name="name"
                  required
                  defaultValue={project.name}
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Responsável">
                <select
                  name="ownerUserId"
                  defaultValue={project.owner_user_id ?? ""}
                  className={drawerInput}
                >
                  <option value="">Não definido</option>
                  {options.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </MiniField>
            </div>
            <MiniField label="Descrição">
              <textarea
                name="description"
                defaultValue={project.description}
                className={drawerInput + " min-h-20"}
              />
            </MiniField>
            <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
              <MiniField label="Status">
                <select
                  name="status"
                  defaultValue={project.status}
                  className={drawerInput}
                >
                  <option value="planning">Planejamento</option>
                  <option value="active">Em execução</option>
                  <option value="on_hold">Pausado</option>
                  <option value="completed">Concluído</option>
                  <option value="cancelled">Cancelado</option>
                </select>
              </MiniField>
              <MiniField label="Saúde">
                <select
                  name="health"
                  defaultValue={project.health}
                  className={drawerInput}
                >
                  <option value="on_track">No prazo</option>
                  <option value="attention">Atenção</option>
                  <option value="at_risk">Em risco</option>
                  <option value="blocked">Bloqueado</option>
                </select>
              </MiniField>
              <MiniField label="Prioridade">
                <select
                  name="priority"
                  defaultValue={project.priority}
                  className={drawerInput}
                >
                  <option value="low">Baixa</option>
                  <option value="medium">Média</option>
                  <option value="high">Alta</option>
                  <option value="critical">Crítica</option>
                </select>
              </MiniField>
              <MiniField label="Início">
                <input
                  type="date"
                  name="startDate"
                  defaultValue={project.start_date ?? ""}
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Prazo">
                <input
                  type="date"
                  name="dueDate"
                  defaultValue={project.due_date ?? ""}
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Modelo de cobrança">
                <select
                  name="billingModel"
                  defaultValue={project.billing_model}
                  className={drawerInput}
                >
                  <option value="fixed">Valor fechado</option>
                  <option value="hourly">Por hora</option>
                  <option value="internal">Projeto interno</option>
                </select>
              </MiniField>
            </div>
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#dce4ed] bg-[#f8fafc] p-4 max-md:grid-cols-1">
              <MiniField label="Orçamento / contrato (R$)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="budget"
                  defaultValue={project.budget ?? 0}
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Valor da hora (R$)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="hourlyRate"
                  defaultValue={project.hourly_rate}
                  className={drawerInput}
                />
              </MiniField>
              <MiniField label="Custo interno/hora (R$)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="hourlyCost"
                  defaultValue={project.hourly_cost}
                  className={drawerInput}
                />
              </MiniField>
              <div>
                <span className="text-[8px] font-bold text-[#718196]">
                  CUSTO REALIZADO
                </span>
                <strong className="mt-1 block text-[13px] text-[#294b6d]">
                  {money(Number(project.actual_cost))}
                </strong>
              </div>
              <div>
                <span className="text-[8px] font-bold text-[#718196]">
                  VALOR FATURÁVEL
                </span>
                <strong className="mt-1 block text-[13px] text-[#294b6d]">
                  {money(Number(project.billable_value))}
                </strong>
              </div>
              <div>
                <span className="text-[8px] font-bold text-[#718196]">
                  MARGEM ESTIMADA
                </span>
                <strong
                  className={`mt-1 block text-[13px] ${Number(project.billable_value) - Number(project.actual_cost) < 0 ? "text-[#a3483e]" : "text-[#397054]"}`}
                >
                  {money(
                    Number(project.billable_value) -
                      Number(project.actual_cost),
                  )}
                </strong>
              </div>
            </div>
          </div>
          <footer className="flex justify-end border-t border-[#e4e9ef] px-5 py-3">
            <button
              disabled={busy === "settings"}
              className="h-8 rounded-lg border-0 bg-[#062a63] px-4 text-[9px] font-bold text-white"
            >
              {busy === "settings" ? "Salvando…" : "Salvar configurações"}
            </button>
          </footer>
        </form>
      )}
      {creating && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#07182e]/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCreating(null);
          }}
        >
          <form
            onSubmit={creating === "task" ? submitTask : submitPhase}
            className="max-h-[90vh] w-full max-w-[720px] overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e0e6ed] bg-white px-5 py-4">
              <div>
                <h2 className="text-[14px] font-extrabold text-[#173d68]">
                  {creating === "task" ? "Nova tarefa" : "Nova fase"}
                </h2>
                <p className="mt-1 text-[8px] text-[#748399]">
                  {creating === "task"
                    ? "Adicione uma atividade ou subtarefa ao projeto."
                    : "Organize as tarefas em uma nova etapa de execução."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreating(null)}
                className="size-8 rounded-lg border border-[#dce4ed] bg-white"
              >
                ×
              </button>
            </header>
            <div className="grid gap-3 p-5">
              <MiniField label="Nome">
                <input required name="name" className={drawerInput} />
              </MiniField>
              <MiniField label="Descrição">
                <textarea
                  name="description"
                  className={drawerInput + " min-h-20"}
                />
              </MiniField>
              {creating === "task" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <MiniField label="Fase">
                      <select name="phaseId" className={drawerInput}>
                        <option value="">Sem fase</option>
                        {phases.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} · {p.name}
                          </option>
                        ))}
                      </select>
                    </MiniField>
                    <MiniField label="Tarefa pai">
                      <select name="parentTaskId" className={drawerInput}>
                        <option value="">Tarefa principal</option>
                        {tasks
                          .filter((t) => !t.parent_task_id)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.code} · {t.name}
                            </option>
                          ))}
                      </select>
                    </MiniField>
                    <MiniField label="Responsável">
                      <select name="assigneeUserId" className={drawerInput}>
                        <option value="">Não definido</option>
                        {options.users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </MiniField>
                    <MiniField label="Prioridade">
                      <select
                        name="priority"
                        defaultValue="medium"
                        className={drawerInput}
                      >
                        <option value="low">Baixa</option>
                        <option value="medium">Média</option>
                        <option value="high">Alta</option>
                        <option value="critical">Crítica</option>
                      </select>
                    </MiniField>
                    <MiniField label="Início">
                      <input
                        type="date"
                        name="startDate"
                        className={drawerInput}
                      />
                    </MiniField>
                    <MiniField label="Prazo">
                      <input
                        type="date"
                        name="dueDate"
                        className={drawerInput}
                      />
                    </MiniField>
                    <MiniField label="Horas planejadas">
                      <input
                        type="number"
                        name="plannedHours"
                        min="0"
                        step="0.25"
                        defaultValue="0"
                        className={drawerInput}
                      />
                    </MiniField>
                  </div>
                  <MiniField label="Como executar">
                    <textarea
                      name="instructions"
                      className={drawerInput + " min-h-20"}
                    />
                  </MiniField>
                  <MiniField label="Critério de aceite">
                    <textarea
                      name="acceptanceCriteria"
                      className={drawerInput + " min-h-16"}
                    />
                  </MiniField>
                  <MiniField label="Evidência necessária">
                    <textarea
                      name="evidenceRequired"
                      className={drawerInput + " min-h-16"}
                    />
                  </MiniField>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <MiniField label="Início">
                      <input
                        type="date"
                        name="startDate"
                        className={drawerInput}
                      />
                    </MiniField>
                    <MiniField label="Prazo">
                      <input
                        type="date"
                        name="dueDate"
                        className={drawerInput}
                      />
                    </MiniField>
                  </div>
                  <MiniField label="Critério de conclusão">
                    <textarea
                      name="acceptanceCriteria"
                      className={drawerInput + " min-h-20"}
                    />
                  </MiniField>
                </>
              )}
            </div>
            <footer className="sticky bottom-0 flex justify-end gap-2 border-t border-[#e0e6ed] bg-white px-5 py-3">
              <button
                type="button"
                onClick={() => setCreating(null)}
                className="h-8 rounded-lg border border-[#d8e0ea] bg-white px-3 text-[9px] font-bold text-[#52667d]"
              >
                Cancelar
              </button>
              <button
                disabled={busy.startsWith("create-")}
                className="h-8 rounded-lg border-0 bg-[#062a63] px-4 text-[9px] font-bold text-white"
              >
                {busy.startsWith("create-") ? "Salvando…" : "Criar"}
              </button>
            </footer>
          </form>
        </div>
      )}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#07182e]/45"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <aside className="h-full w-full max-w-[560px] overflow-y-auto bg-white shadow-2xl">
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e0e6ed] bg-white p-5">
              <div>
                <span className="text-[8px] font-extrabold text-[#52769a]">
                  {selected.code}
                </span>
                <h2 className="mt-1 text-[16px] font-extrabold text-[#173d68]">
                  {selected.name}
                </h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="cursor-pointer border-0 bg-transparent text-xl text-[#718196]"
              >
                ×
              </button>
            </header>
            <div className="grid gap-4 p-5">
              <div className="flex flex-wrap gap-2">
                <button disabled={busy === "task-timer"} onClick={async()=>{setBusy("task-timer");await taskTimer({data:{taskId:selected.id}});await router.invalidate();setBusy("")}} className="rounded-lg border border-[#cfd9e5] bg-white px-3 py-2 text-[9px] font-bold text-[#315574]">▶ Iniciar/parar cronômetro</button>
                <button disabled={busy === "duplicate-task"} onClick={async()=>{setBusy("duplicate-task");await duplicateTask({data:{id:selected.id}});await router.invalidate();setBusy("")}} className="rounded-lg border border-[#cfd9e5] bg-white px-3 py-2 text-[9px] font-bold text-[#315574]">Duplicar</button>
                <button disabled={busy === "archive-task"} onClick={async()=>{if(!confirm("Arquivar esta tarefa?"))return;setBusy("archive-task");await archiveTask({data:{id:selected.id}});setSelected(null);await router.invalidate();setBusy("")}} className="rounded-lg border border-[#e2c7c4] bg-white px-3 py-2 text-[9px] font-bold text-[#a04435]">Arquivar</button>
              </div>
              <section className="grid grid-cols-2 gap-3">
                <Info label="Status" value={taskStatus(selected.status)} />
                <Info label="Prioridade" value={priority(selected.priority)} />
                <Info
                  label="Responsável"
                  value={selected.assignee_name ?? "Não definido"}
                />
                <Info
                  label="Horas"
                  value={`${selected.actual_hours}h / ${selected.planned_hours}h`}
                />
              </section>
              <details className="rounded-xl border border-[#dce4ed] bg-white">
                <summary className="cursor-pointer list-none px-4 py-3 text-[10px] font-extrabold text-[#315574]">Organização, lembrete e recorrência</summary>
                <form onSubmit={submitTaskOrganization} className="grid gap-3 border-t border-[#e4e9ef] p-4">
                  <div className="grid grid-cols-2 gap-2">
                    <MiniField label="Marco / fase"><select name="phaseId" defaultValue={selected.phase_id??""} className={drawerInput}><option value="">Sem marco</option>{phases.map(p=><option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}</select></MiniField>
                    <MiniField label="Ordem"><input name="sequence" type="number" min="1" defaultValue={selected.sequence} className={drawerInput}/></MiniField>
                    <MiniField label="Lembrete"><input name="reminderAt" type="datetime-local" defaultValue={selected.reminder_at?selected.reminder_at.slice(0,16):""} className={drawerInput}/></MiniField>
                    <MiniField label="Recorrência"><select name="recurrenceRule" defaultValue={selected.recurrence_rule??""} className={drawerInput}><option value="">Não repetir</option><option value="daily">Diária</option><option value="weekly">Semanal</option><option value="monthly">Mensal</option></select></MiniField>
                  </div>
                  <MiniField label="Tags (separadas por vírgula)"><input name="tags" defaultValue={selected.tags?.join(", ")??""} className={drawerInput}/></MiniField>
                  <button disabled={busy==="organize-task"} className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white">{busy==="organize-task"?"Salvando…":"Salvar organização"}</button>
                </form>
              </details>
              <details className="rounded-xl border border-[#dce4ed] bg-white">
                <summary className="cursor-pointer list-none px-4 py-3 text-[10px] font-extrabold text-[#315574]">
                  Editar detalhes da tarefa
                </summary>
                <form
                  onSubmit={submitTaskEdit}
                  className="grid gap-2.5 border-t border-[#e4e9ef] p-4"
                >
                  <MiniField label="Nome">
                    <input
                      name="name"
                      required
                      defaultValue={selected.name}
                      className={drawerInput}
                    />
                  </MiniField>
                  <div className="grid grid-cols-2 gap-2">
                    <MiniField label="Fase">
                      <select
                        name="phaseId"
                        defaultValue={selected.phase_id ?? ""}
                        className={drawerInput}
                      >
                        <option value="">Sem fase</option>
                        {phases.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.code} · {p.name}
                          </option>
                        ))}
                      </select>
                    </MiniField>
                    <MiniField label="Tarefa pai">
                      <select
                        name="parentTaskId"
                        defaultValue={selected.parent_task_id ?? ""}
                        className={drawerInput}
                      >
                        <option value="">Tarefa principal</option>
                        {tasks
                          .filter(
                            (t) => t.id !== selected.id && !t.parent_task_id,
                          )
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.code} · {t.name}
                            </option>
                          ))}
                      </select>
                    </MiniField>
                    <MiniField label="Responsável">
                      <select
                        name="assigneeUserId"
                        defaultValue={selected.assignee_user_id ?? ""}
                        className={drawerInput}
                      >
                        <option value="">Não definido</option>
                        {options.users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </MiniField>
                    <MiniField label="Revisor">
                      <select
                        name="reviewerUserId"
                        defaultValue=""
                        className={drawerInput}
                      >
                        <option value="">Não definido</option>
                        {options.users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </MiniField>
                    <MiniField label="Prioridade">
                      <select
                        name="priority"
                        defaultValue={selected.priority}
                        className={drawerInput}
                      >
                        <option value="low">Baixa</option>
                        <option value="medium">Média</option>
                        <option value="high">Alta</option>
                        <option value="critical">Crítica</option>
                      </select>
                    </MiniField>
                    <MiniField label="Horas planejadas">
                      <input
                        type="number"
                        name="plannedHours"
                        min="0"
                        step="0.25"
                        defaultValue={selected.planned_hours}
                        className={drawerInput}
                      />
                    </MiniField>
                    <MiniField label="Início">
                      <input
                        type="date"
                        name="startDate"
                        defaultValue={selected.start_date ?? ""}
                        className={drawerInput}
                      />
                    </MiniField>
                    <MiniField label="Prazo">
                      <input
                        type="date"
                        name="dueDate"
                        defaultValue={selected.due_date ?? ""}
                        className={drawerInput}
                      />
                    </MiniField>
                  </div>
                  <MiniField label="Descrição">
                    <textarea
                      name="description"
                      defaultValue={selected.description}
                      className={drawerInput + " min-h-16"}
                    />
                  </MiniField>
                  <MiniField label="Como executar">
                    <textarea
                      name="instructions"
                      defaultValue={selected.instructions}
                      className={drawerInput + " min-h-16"}
                    />
                  </MiniField>
                  <MiniField label="Critério de aceite">
                    <textarea
                      name="acceptanceCriteria"
                      defaultValue={selected.acceptance_criteria ?? ""}
                      className={drawerInput + " min-h-14"}
                    />
                  </MiniField>
                  <MiniField label="Evidência necessária">
                    <textarea
                      name="evidenceRequired"
                      defaultValue={selected.evidence_required ?? ""}
                      className={drawerInput + " min-h-14"}
                    />
                  </MiniField>
                  <button
                    disabled={busy === "edit-task"}
                    className="h-8 rounded-lg border-0 bg-[#062a63] text-[9px] font-bold text-white"
                  >
                    {busy === "edit-task" ? "Salvando…" : "Salvar detalhes"}
                  </button>
                </form>
              </details>
              <Block title="Descrição">
                {selected.description || "Sem descrição."}
              </Block>
              <Block title="Como executar">
                {selected.instructions || "Sem instruções."}
              </Block>
              <Block title="Evidência esperada">
                {selected.evidence_required || "Não definida."}
              </Block>
              <Block title="Critério de aceite">
                {selected.acceptance_criteria || "Não definido."}
              </Block>
              <section>
                <h3 className="mb-2 text-[10px] font-extrabold text-[#315574]">
                  Atualizar status
                </h3>
                <div className="flex flex-wrap gap-2">
                  {lanes.map(([id, label]) => (
                    <button
                      key={id}
                      disabled={busy === selected.id}
                      onClick={async () => {
                        await change(selected, id);
                        setSelected({ ...selected, status: id });
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-[9px] font-bold ${selected.status === id ? "border-[#123f78] bg-[#123f78] text-white" : "border-[#d8e0ea] bg-white text-[#52667d]"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-[10px] font-extrabold text-[#315574]">
                  Atribuir responsável
                </h3>
                <select
                  value={selected.assignee_user_id ?? ""}
                  onChange={async (e) => {
                    await update({
                      data: {
                        id: selected.id,
                        assigneeUserId: e.target.value || null,
                      },
                    });
                    await router.invalidate();
                    setSelected(null);
                  }}
                  className="w-full rounded-[10px] border border-[#d8e0ea] bg-[#fafbfe] px-3 py-2.5 text-[10px]"
                >
                  <option value="">Não definido</option>
                  {options.users.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </section>
              <TaskCollaboration
                task={selected}
                tasks={tasks}
                comments={comments}
                timeLogs={timeLogs}
                dependencies={dependencies}
                checklist={checklist.filter(
                  (item) => item.task_id === selected.id,
                )}
                members={members}
                followers={followers.filter(item=>item.task_id===selected.id)}
                currentUserId={user?.id??""}
                busy={busy}
                onComment={submitComment}
                onTime={submitTime}
                onDependency={submitDependency}
                onChecklist={submitChecklist}
                onToggleChecklist={toggleCheck}
                onToggleFollow={async(follow)=>{await toggleFollower({data:{taskId:selected.id,follow}});await router.invalidate()}}
              />
            </div>
          </aside>
        </div>
      )}
    </ProjectShell>
  );
}
function TaskCollaboration({
  task,
  tasks,
  comments,
  timeLogs,
  dependencies,
  checklist,
  members,
  followers,
  currentUserId,
  busy,
  onComment,
  onTime,
  onDependency,
  onChecklist,
  onToggleChecklist,
  onToggleFollow,
}: {
  task: ExecutionTask;
  tasks: ExecutionTask[];
  comments: Array<{
    id: string;
    task_id: string;
    body: string;
    created_at: string;
    author_name: string | null;
    mentions?:Array<{id:string;name:string}>;
  }>;
  timeLogs: Array<{
    id: string;
    task_id: string | null;
    work_date: string;
    hours: string;
    description: string;
    user_name: string;
  }>;
  dependencies: Array<{
    predecessor_task_id: string;
    successor_task_id: string;
    dependency_type: string;
    lag_days: number;
    predecessor_code: string;
    predecessor_name: string;
  }>;
  checklist: Array<{
    id: string;
    task_id: string;
    title: string;
    completed: boolean;
    sequence: number;
  }>;
  members:Array<{user_id:string;name:string}>;
  followers:Array<{user_id:string;name:string}>;
  currentUserId:string;
  busy: string;
  onComment: (event: FormEvent<HTMLFormElement>) => void;
  onTime: (event: FormEvent<HTMLFormElement>) => void;
  onDependency: (event: FormEvent<HTMLFormElement>) => void;
  onChecklist: (event: FormEvent<HTMLFormElement>) => void;
  onToggleChecklist: (id: string, completed: boolean) => void;
  onToggleFollow:(follow:boolean)=>void;
}) {
  const predecessors = dependencies.filter(
    (item) => item.successor_task_id === task.id,
  );
  return (
    <>
      <section className="border-t border-[#e3e8ee] pt-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[10px] font-extrabold text-[#315574]">
            Checklist
          </h3>
          <span className="text-[8px] text-[#7b8999]">
            {checklist.filter((i) => i.completed).length}/{checklist.length}
          </span>
        </div>
        <div className="mb-2 grid gap-1.5">
          {checklist.map((item) => (
            <label
              key={item.id}
              className="flex items-center gap-2 rounded-lg border border-[#e0e6ed] bg-[#fafbfd] px-3 py-2 text-[9px] text-[#4e6278]"
            >
              <input
                type="checkbox"
                checked={item.completed}
                disabled={busy === item.id}
                onChange={(e) => onToggleChecklist(item.id, e.target.checked)}
              />
              <span className={item.completed ? "line-through opacity-60" : ""}>
                {item.title}
              </span>
            </label>
          ))}
        </div>
        <form onSubmit={onChecklist} className="flex gap-2">
          <input
            required
            name="title"
            placeholder="Novo item do checklist"
            className={drawerInput}
          />
          <button
            disabled={busy === "checklist"}
            className="shrink-0 rounded-lg border-0 bg-[#e8f0f8] px-3 text-[8px] font-bold text-[#315f8b]"
          >
            Adicionar
          </button>
        </form>
      </section>
      <section className="border-t border-[#e3e8ee] pt-4">
        <h3 className="mb-3 text-[10px] font-extrabold text-[#315574]">
          Dependências
        </h3>
        <div className="mb-3 grid gap-2">
          {predecessors.map((item) => (
            <div
              key={item.predecessor_task_id}
              className="rounded-lg border border-[#dce4ed] bg-[#fafbfd] p-3 text-[9px] text-[#52667d]"
            >
              <b>{item.predecessor_code}</b> · {item.predecessor_name}
              <span className="mt-1 block text-[8px] text-[#8794a3]">
                {dependencyLabel(item.dependency_type)} · intervalo{" "}
                {item.lag_days} dia(s)
              </span>
            </div>
          ))}
        </div>
        <form
          onSubmit={onDependency}
          className="grid grid-cols-[1fr_115px_62px] gap-2"
        >
          <select
            required
            name="predecessorTaskId"
            defaultValue=""
            className={drawerInput}
          >
            <option value="" disabled>
              Adicionar predecessora
            </option>
            {tasks
              .filter((item) => item.id !== task.id)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} · {item.name}
                </option>
              ))}
          </select>
          <select
            name="dependencyType"
            defaultValue="finish_to_start"
            className={drawerInput}
          >
            <option value="finish_to_start">Fim → início</option>
            <option value="start_to_start">Início → início</option>
            <option value="finish_to_finish">Fim → fim</option>
            <option value="start_to_finish">Início → fim</option>
          </select>
          <input
            name="lagDays"
            type="number"
            defaultValue="0"
            title="Intervalo em dias"
            className={drawerInput}
          />
          <button
            disabled={busy === "dependency"}
            className="col-span-full justify-self-end rounded-lg border-0 bg-[#123f78] px-3 py-2 text-[9px] font-bold text-white"
          >
            Adicionar dependência
          </button>
        </form>
      </section>
      <section className="border-t border-[#e3e8ee] pt-4">
        <h3 className="mb-3 text-[10px] font-extrabold text-[#315574]">
          Apontar horas
        </h3>
        <form
          onSubmit={onTime}
          className="grid grid-cols-[135px_80px_1fr] gap-2"
        >
          <input
            required
            name="workDate"
            type="date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            className={drawerInput}
          />
          <input
            required
            name="hours"
            type="number"
            min="0.25"
            max="24"
            step="0.25"
            placeholder="Horas"
            className={drawerInput}
          />
          <input
            name="description"
            placeholder="Descrição do trabalho"
            className={drawerInput}
          />
          <button
            disabled={busy === "time"}
            className="col-span-full justify-self-end rounded-lg border-0 bg-[#123f78] px-3 py-2 text-[9px] font-bold text-white"
          >
            Registrar horas
          </button>
        </form>
        <div className="mt-3 grid gap-2">
          {timeLogs
            .filter((item) => item.task_id === task.id)
            .slice(0, 5)
            .map((item) => (
              <div
                key={item.id}
                className="flex justify-between rounded-lg bg-[#f6f8fb] p-2.5 text-[8px] text-[#60748a]"
              >
                <span>
                  <b>{item.user_name}</b> · {date(item.work_date)}
                </span>
                <strong>{item.hours}h</strong>
              </div>
            ))}
        </div>
      </section>
      <section className="border-t border-[#e3e8ee] pt-4">
        <div className="mb-3 flex items-center justify-between"><div><h3 className="text-[10px] font-extrabold text-[#315574]">Comentários</h3><p className="mt-1 text-[7px] text-[#8290a0]">{followers.length} seguidores</p></div><button type="button" onClick={()=>onToggleFollow(!followers.some(x=>x.user_id===currentUserId))} className="rounded-lg border border-[#d7e0e9] bg-white px-3 py-2 text-[8px] font-bold text-[#315574]">{followers.some(x=>x.user_id===currentUserId)?"Deixar de seguir":"Seguir tarefa"}</button></div>
        <form onSubmit={onComment}>
          <textarea
            required
            name="body"
            rows={3}
            placeholder="Escreva uma atualização, decisão ou impedimento…"
            className={drawerInput}
          />
          <div className="mt-2 grid grid-cols-2 gap-2"><label><span className="mb-1 block text-[8px] font-bold text-[#60748a]">Mencionar usuários</span><select name="mentions" multiple className={drawerInput+" min-h-20"}>{members.map(member=><option key={member.user_id} value={member.user_id}>@{member.name}</option>)}</select></label><label className="flex items-center gap-2 rounded-lg border border-[#d7e0e9] p-3 text-[8px] text-[#60748a]"><input type="checkbox" name="notifyAll"/>Notificar todos do projeto</label></div>
          <button
            disabled={busy === "comment"}
            className="mt-2 rounded-lg border-0 bg-[#123f78] px-3 py-2 text-[9px] font-bold text-white"
          >
            Comentar
          </button>
        </form>
        <div className="mt-4 grid gap-3">
          {comments
            .filter((item) => item.task_id === task.id)
            .map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-[#dce4ed] bg-[#fafbfd] p-3"
              >
                <div className="flex justify-between text-[8px]">
                  <b className="text-[#315574]">
                    {item.author_name ?? "Sistema"}
                  </b>
                  <span className="text-[#8a97a6]">
                    {new Date(item.created_at).toLocaleString("pt-BR")}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-[9px] leading-5 text-[#52667d]">
                  {item.body}
                </p>
                {(item.mentions?.length??0)>0&&<p className="mt-2 text-[7px] font-bold text-[#52769a]">{item.mentions?.map(x=>`@${x.name}`).join(" · ")}</p>}
              </article>
            ))}
        </div>
      </section>
    </>
  );
}
function TaskCard({
  task,
  busy,
  onOpen,
  onChange,
}: {
  task: ExecutionTask;
  busy: boolean;
  onOpen: () => void;
  onChange: (s: ExecutionTask["status"]) => void;
}) {
  return (
    <article className="rounded-xl border border-[#d8e1eb] bg-white p-3 shadow-[0_3px_10px_rgba(4,37,88,.04)]">
      <button
        onClick={onOpen}
        className="w-full cursor-pointer border-0 bg-transparent text-left"
      >
        <span className="text-[7px] font-extrabold text-[#5d7fa0]">
          {task.code}
        </span>
        <h3 className="mt-1.5 text-[10px] leading-4 font-extrabold text-[#294866]">
          {task.name}
        </h3>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[8px] text-[#748399]">
            {task.assignee_name ?? "Sem responsável"}
          </span>
          <span className="rounded bg-[#f0f3f7] px-1.5 py-1 text-[7px] font-bold text-[#60748a]">
            {priority(task.priority)}
          </span>
        </div>
      </button>
      <div className="mt-3 flex gap-1 border-t border-[#edf0f4] pt-2">
        {task.status !== "todo" && (
          <button
            disabled={busy}
            onClick={() => onChange("todo")}
            className="cursor-pointer border-0 bg-transparent text-[8px] text-[#718196]"
          >
            ← A fazer
          </button>
        )}
        {task.status !== "done" && (
          <button
            disabled={busy}
            onClick={() =>
              onChange(task.status === "in_review" ? "done" : "in_progress")
            }
            className="ml-auto cursor-pointer border-0 bg-transparent text-[8px] font-bold text-[#315f8b]"
          >
            {task.status === "in_review" ? "Concluir" : "Avançar →"}
          </button>
        )}
      </div>
    </article>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#dce4ed] bg-[#fafbfd] p-3">
      <span className="text-[8px] font-bold text-[#748399]">{label}</span>
      <strong className="mt-1 block text-[10px] text-[#304b68]">{value}</strong>
    </div>
  );
}
function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 text-[10px] font-extrabold text-[#315574]">
        {title}
      </h3>
      <p className="rounded-xl border border-[#dce4ed] bg-[#fafbfd] p-3 text-[10px] leading-5 text-[#52667d]">
        {children}
      </p>
    </section>
  );
}
function date(v: string) {
  return new Date(v + "T12:00:00").toLocaleDateString("pt-BR");
}
function status(v: string) {
  return (
    (
      {
        planning: "Planejamento",
        active: "Em execução",
        on_hold: "Pausado",
        completed: "Concluído",
        cancelled: "Cancelado",
      } as Record<string, string>
    )[v] ?? v
  );
}
function priority(v: string) {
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
function taskStatus(v: string) {
  return (
    (
      {
        todo: "A fazer",
        in_progress: "Em andamento",
        in_review: "Em validação",
        blocked: "Bloqueada",
        done: "Concluída",
        cancelled: "Cancelada",
      } as Record<string, string>
    )[v] ?? v
  );
}
function dependencyLabel(value: string) {
  return (
    (
      {
        finish_to_start: "Fim → início",
        start_to_start: "Início → início",
        finish_to_finish: "Fim → fim",
        start_to_finish: "Início → fim",
      } as Record<string, string>
    )[value] ?? value
  );
}
function activityLabel(value: string) {
  return (
    (
      {
        "project.created": "criou o projeto",
        "task.updated": "atualizou a tarefa",
        "comment.added": "adicionou um comentário",
        "time.logged": "registrou horas",
        "dependency.added": "criou uma dependência",
      } as Record<string, string>
    )[value] ?? "realizou uma alteração"
  );
}
function MiniField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span className="mb-1 block text-[8px] font-bold uppercase tracking-[.45px] text-[#718196]">
        {label}
      </span>
      {children}
    </label>
  );
}
function issueSeverity(value: string) {
  return (
    (
      {
        low: "Baixa",
        medium: "Média",
        high: "Alta",
        critical: "Crítica",
      } as Record<string, string>
    )[value] ?? value
  );
}
function issueStatus(value: string) {
  return (
    (
      {
        open: "Aberto",
        in_progress: "Em andamento",
        resolved: "Resolvido",
        closed: "Fechado",
        cancelled: "Cancelado",
      } as Record<string, string>
    )[value] ?? value
  );
}
function documentCategory(value: string) {
  return (
    (
      {
        document: "Documento",
        evidence: "Evidência",
        deliverable: "Entregável",
        meeting: "Reunião",
        approval: "Aprovação",
        other: "Outro",
      } as Record<string, string>
    )[value] ?? value
  );
}
function documentApproval(value: string) {
  return (
    (
      {
        pending: "Aguardando aprovação",
        approved: "Aprovado",
        rejected: "Rejeitado",
        not_required: "Sem aprovação",
      } as Record<string, string>
    )[value] ?? value
  );
}
function automationActionLabel(type: string, value: string | null) {
  if (type === "notify_owner") return "notificar o responsável do projeto";
  if (type === "set_project_health")
    return `alterar a saúde para ${({ on_track: "No prazo", attention: "Atenção", at_risk: "Em risco", blocked: "Bloqueado" } as Record<string, string>)[value ?? ""] ?? value}`;
  return `alterar a prioridade para ${priority(value ?? "")}`;
}
function BaselineMetric({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="rounded-lg bg-[#f7f9fc] p-3">
      <span className="text-[7px] font-bold uppercase tracking-[.4px] text-[#7d8c9c]">
        {label}
      </span>
      <strong
        className={`mt-1 block text-[10px] ${danger ? "text-[#a3483e]" : "text-[#304b68]"}`}
      >
        {value}
      </strong>
    </div>
  );
}
function baselineStats(
  baseline: ProjectBaseline,
  currentTasks: ExecutionTask[],
  currentDue: string | null,
) {
  const original = new Map(baseline.snapshot.tasks.map((t) => [t.id, t]));
  let delayedTasks = 0;
  for (const task of currentTasks) {
    const prior = original.get(task.id);
    if (
      prior?.due_date &&
      task.due_date &&
      daysBetween(prior.due_date, task.due_date) > 0
    )
      delayedTasks++;
  }
  const originalHours = baseline.snapshot.tasks.reduce(
    (s, t) => s + Number(t.planned_hours),
    0,
  );
  const currentHours = currentTasks.reduce(
    (s, t) => s + Number(t.planned_hours),
    0,
  );
  return {
    projectDelay:
      baseline.snapshot.project.due_date && currentDue
        ? daysBetween(baseline.snapshot.project.due_date, currentDue)
        : null,
    delayedTasks,
    hoursDelta: currentHours - originalHours,
  };
}
function daysBetween(from: string, to: string) {
  return Math.round(
    (new Date(to + "T12:00:00").getTime() -
      new Date(from + "T12:00:00").getTime()) /
      86400000,
  );
}
function memberRole(value: string) {
  return (
    (
      {
        owner: "Responsável",
        manager: "Gestor",
        member: "Membro",
        reviewer: "Revisor",
        viewer: "Observador",
      } as Record<string, string>
    )[value] ?? value
  );
}
function memberInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
}
function documentIcon(value: string) {
  return (
    (
      {
        document: "DOC",
        evidence: "EVD",
        deliverable: "ENT",
        meeting: "ATA",
        approval: "OK",
        other: "ARQ",
      } as Record<string, string>
    )[value] ?? "ARQ"
  );
}
function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
async function fileToBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
const drawerInput =
  "w-full rounded-lg border border-[#d8e0ea] bg-[#fafbfe] px-2.5 py-2 text-[9px] text-[#40566f] outline-none focus:border-[#5f86aa]";

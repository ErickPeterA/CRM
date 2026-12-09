import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { ProjectShell } from "../../components/ProjectShell";
import {
  archiveProjectTask,
  duplicateProjectTask,
  listGlobalProjectTasks,
  toggleTaskTimer,
  updateExecutionTask,
  type GlobalProjectTask,
} from "../../lib/projects.functions";

export const Route = createFileRoute("/projetos/tarefas")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: () => listGlobalProjectTasks(),
  component: GlobalTasksPage,
});

const statuses = [
  ["todo", "A fazer"], ["in_progress", "Em andamento"], ["in_review", "Em revisão"],
  ["blocked", "Bloqueadas"], ["done", "Concluídas"],
] as const;

function GlobalTasksPage() {
  const tasks = Route.useLoaderData();
  const router = useRouter();
  const update = useServerFn(updateExecutionTask);
  const archive = useServerFn(archiveProjectTask);
  const duplicate = useServerFn(duplicateProjectTask);
  const timer = useServerFn(toggleTaskTimer);
  const [view, setView] = useState<"list" | "board">("list");
  const [scope, setScope] = useState<"open" | "overdue" | "all">("open");
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [busy, setBusy] = useState("");
  const projects = useMemo(() => Array.from(new Map(tasks.map(t => [t.project_id, `${t.project_code} · ${t.project_name}`]))), [tasks]);
  const visible = tasks.filter(task => {
    if (project && task.project_id !== project) return false;
    if (scope === "open" && ["done", "cancelled"].includes(task.status)) return false;
    if (scope === "overdue" && !task.is_overdue) return false;
    const haystack = `${task.code} ${task.name} ${task.project_code} ${task.project_name} ${task.assignee_name ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });
  async function run(id: string, action: () => Promise<unknown>) {
    setBusy(id); try { await action(); await router.invalidate(); } finally { setBusy(""); }
  }
  return <ProjectShell title="Tarefas" eyebrow="PROJETOS E EXECUÇÃO · VISÃO GLOBAL">
    <section className="grid grid-cols-4 gap-3 max-lg:grid-cols-2">
      <Metric value={tasks.filter(t => !["done","cancelled"].includes(t.status)).length} label="Tarefas abertas" />
      <Metric value={tasks.filter(t => t.is_overdue).length} label="Atrasadas" danger />
      <Metric value={tasks.filter(t => t.status === "blocked").length} label="Bloqueadas" danger />
      <Metric value={tasks.filter(t => t.status === "done").length} label="Concluídas" />
    </section>
    <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-[#dce4ed] bg-white p-3">
      <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar tarefa, projeto ou pessoa…" className="min-w-[260px] flex-1 rounded-lg border border-[#d7e0e9] px-3 py-2 text-[10px] outline-none" />
      <select value={project} onChange={e=>setProject(e.target.value)} className={control}><option value="">Todos os projetos</option>{projects.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
      <select value={scope} onChange={e=>setScope(e.target.value as typeof scope)} className={control}><option value="open">Abertas</option><option value="overdue">Atrasadas</option><option value="all">Todas</option></select>
      <div className="flex rounded-lg bg-[#edf2f7] p-1"><button onClick={()=>setView("list")} className={toggle(view==="list")}>Lista</button><button onClick={()=>setView("board")} className={toggle(view==="board")}>Quadro</button></div>
    </div>
    {view === "list" ? <section className="mt-3 overflow-x-auto rounded-xl border border-[#dce4ed] bg-white">
      <div className="grid min-w-[980px] grid-cols-[105px_1fr_190px_150px_120px_190px] gap-3 border-b bg-[#f7f9fc] px-4 py-3 text-[8px] font-extrabold text-[#718196]"><span>CÓDIGO</span><span>TAREFA</span><span>PROJETO</span><span>RESPONSÁVEL</span><span>STATUS</span><span>AÇÕES</span></div>
      {visible.map(task=><TaskRow key={task.id} task={task} busy={busy===task.id} onStatus={status=>run(task.id,()=>update({data:{id:task.id,status}}))} onDuplicate={()=>run(task.id,()=>duplicate({data:{id:task.id}}))} onArchive={()=>run(task.id,()=>archive({data:{id:task.id}}))} onTimer={()=>run(task.id,()=>timer({data:{taskId:task.id}}))}/>) }
      {!visible.length && <p className="p-10 text-center text-[10px] text-[#748399]">Nenhuma tarefa nesta visão.</p>}
    </section> : <section className="mt-3 grid grid-cols-5 gap-3 overflow-x-auto pb-3 max-2xl:grid-cols-[repeat(5,minmax(245px,1fr))]">{statuses.map(([id,label])=><div key={id} className="min-h-[400px] rounded-xl bg-[#eaf0f6] p-2.5"><strong className="px-1 text-[10px] text-[#294b6d]">{label} · {visible.filter(t=>t.status===id).length}</strong><div className="mt-3 grid gap-2">{visible.filter(t=>t.status===id).map(task=><article key={task.id} className="rounded-xl border border-[#d8e1ea] bg-white p-3"><Link to="/projetos/$projectId" params={{projectId:task.project_id}} className="text-[8px] font-bold text-[#52769a] no-underline">{task.project_code} · {task.code}</Link><h3 className="mt-2 text-[10px] text-[#263f5b]">{task.name}</h3><p className={`mt-2 text-[8px] ${task.is_overdue?'font-bold text-[#a04435]':'text-[#748399]'}`}>{task.due_date?date(task.due_date):"Sem prazo"} · {task.assignee_name??"Sem responsável"}</p><select disabled={busy===task.id} value={task.status} onChange={e=>run(task.id,()=>update({data:{id:task.id,status:e.target.value as GlobalProjectTask["status"]}}))} className="mt-3 w-full rounded-lg border border-[#d7e0e9] px-2 py-2 text-[8px]">{statuses.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></article>)}</div></div>)}</section>}
  </ProjectShell>;
}

function TaskRow({task,busy,onStatus,onDuplicate,onArchive,onTimer}:{task:GlobalProjectTask;busy:boolean;onStatus:(s:GlobalProjectTask["status"])=>void;onDuplicate:()=>void;onArchive:()=>void;onTimer:()=>void}) {
  return <article className="grid min-w-[980px] grid-cols-[105px_1fr_190px_150px_120px_190px] items-center gap-3 border-b border-[#edf0f4] px-4 py-3 text-[9px] text-[#52667d]"><b className="text-[#315f8b]">{task.code}</b><div><strong className="block text-[10px] text-[#263f5b]">{task.name}</strong><small className={task.is_overdue?"font-bold text-[#a04435]":"text-[#8290a0]"}>{task.due_date?date(task.due_date):"Sem prazo"}{task.tags?.length?` · ${task.tags.join(", ")}`:""}</small></div><Link to="/projetos/$projectId" params={{projectId:task.project_id}} className="font-bold text-[#315f8b] no-underline">{task.project_code} · {task.project_name}</Link><span>{task.assignee_name??"Não definido"}</span><select disabled={busy} value={task.status} onChange={e=>onStatus(e.target.value as GlobalProjectTask["status"])} className="rounded-lg border border-[#d7e0e9] px-2 py-2 text-[8px]">{statuses.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select><div className="flex gap-1"><button disabled={busy} onClick={onTimer} title="Iniciar/parar cronômetro" className={action}>▶</button><button disabled={busy} onClick={onDuplicate} title="Duplicar" className={action}>Duplicar</button><button disabled={busy} onClick={onArchive} title="Arquivar" className={`${action} text-[#a04435]`}>Arquivar</button></div></article>;
}
function Metric({value,label,danger=false}:{value:number;label:string;danger?:boolean}){return <article className="rounded-xl border border-[#dce4ed] bg-white p-4"><strong className={`text-[24px] ${danger&&value?'text-[#a04435]':'text-[#173d68]'}`}>{value}</strong><p className="mt-1 text-[9px] text-[#748399]">{label}</p></article>}
const control="rounded-lg border border-[#d7e0e9] bg-white px-3 py-2 text-[9px] text-[#52667d]";
const action="cursor-pointer rounded-md border border-[#d7e0e9] bg-white px-2 py-1.5 text-[8px] font-bold text-[#52667d] disabled:opacity-50";
const toggle=(active:boolean)=>`rounded-md border-0 px-3 py-1.5 text-[8px] font-bold ${active?'bg-white text-[#123f78] shadow-sm':'bg-transparent text-[#748399]'}`;
const date=(value:string)=>new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");


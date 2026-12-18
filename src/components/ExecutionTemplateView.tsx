import { useMemo, useState } from "react";
import "./project-workspace.css";

type Fields = Record<string, string>;
export type ExecutionTemplate = {
  version: string;
  status: "draft" | "in_review" | "approved" | "inactive";
  sourcePages: number[];
  overview: Fields;
  phases: { code: string; name: string; fields: Fields }[];
  tasks: { code: string; name: string; fields: Fields }[];
};
export function ExecutionTemplateView({
  template,
}: {
  template: ExecutionTemplate | null;
}) {
  const [phase, setPhase] = useState(template?.phases[0]?.code ?? "");
  const [mapOpen, setMapOpen] = useState(false);
  const tasks = useMemo(
    () =>
      template?.tasks.filter(
        (task) =>
          phaseCode(task.fields["Fase à qual pertence"]) === phaseCode(phase),
      ) ?? [],
    [template, phase],
  );
  if (!template)
    return (
      <section className="project-workspace rounded-[22px] border border-dashed border-[#cfd9e5] bg-white p-12 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#eef3f8] text-xl text-[#527192]">
          ◇
        </span>
        <h3 className="mt-5 text-base text-[#163d69]">
          Template de execução em preparação
        </h3>
        <p className="mx-auto mt-2 max-w-[520px] text-[11px] leading-6 text-[#748399]">
          Este produto ainda não possui um processo operacional cadastrado.
        </p>
      </section>
    );
  const summary = [
    "Objetivo operacional",
    "Resultado final esperado",
    "Escopo vigente",
    "Fora do escopo",
    "Entregáveis finais",
    "Critério final de aceite",
    "Pré-requisitos / dependências",
  ];
  const planning = [
    "Duração",
    "Horas internas estimadas",
    "Perfil responsável",
    "Perfis de apoio (caso necessário)",
    "Participação do cliente",
    "Número padrão de reuniões",
    "Marcos principais",
    "Dependências externas",
    "Variáveis que alteram esforço/prazo",
  ];
  return (
    <div className="project-workspace grid gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#c5d4e3] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(4,37,88,.04)]">
        <span className="text-[10px] font-extrabold tracking-[.8px] text-[#173f6d]">EXECUÇÃO INTERNA</span>
        <span className="rounded-full bg-[#dfeaf5] px-2.5 py-1 text-[9px] font-extrabold text-[#315b84]">Versão {template.version}</span>
        <span className="rounded-full bg-[#dfeaf5] px-2.5 py-1 text-[9px] font-extrabold text-[#315b84]">{status(template.status)}</span>
      </div>
      <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <Card title="Base de execução">
          <FieldGrid fields={template.overview} labels={summary} />
        </Card>
        <Card title="Esforço e governança">
          <FieldGrid fields={template.overview} labels={planning} />
        </Card>
      </section>
      <section className="overflow-hidden rounded-2xl border border-[#b8c9db] bg-white shadow-[0_8px_24px_rgba(4,37,88,.06)]">
        <button type="button" aria-expanded={mapOpen} onClick={() => setMapOpen((value) => !value)} className="flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-[#eaf1f8] p-4 text-left transition hover:bg-[#e2ebf5]">
          <div>
            <h3 className="text-[17px] font-extrabold text-[#0b376a]">Mapa de fases</h3>
            <p className="mt-1 text-[10px] font-semibold text-[#536d89]">Fluxo padrão do produto</p>
          </div>
          <span className="flex items-center gap-3"><span className="rounded-full bg-white px-3 py-2 text-[9px] font-extrabold text-[#315b84]">{template.phases.length} fases · {template.tasks.length} tarefas</span><span className={`text-lg font-bold text-[#315b84] transition ${mapOpen ? "rotate-180" : ""}`}>⌄</span></span>
        </button>
        {mapOpen && <div className="grid lg:grid-cols-[260px_1fr]">
          <nav className="border-r border-[#e8edf3] bg-[#f7f9fc] p-2.5">
            {template.phases.map((item) => (
              <button
                key={item.code}
                onClick={() => setPhase(item.code)}
                className={`mb-1 flex w-full items-start gap-2.5 rounded-[10px] border-0 p-2.5 text-left ${phase === item.code ? "bg-[#0a356b] text-white shadow-sm" : "bg-transparent text-[#304b69] hover:bg-white"}`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-lg text-[9px] font-extrabold ${phase === item.code ? "bg-white/10 text-[#d7e9fa]" : "bg-[#e5edf6] text-[#3c658c]"}`}
                >
                  {item.code}
                </span>
                <span>
                  <strong className="block text-[11px] leading-4 font-extrabold">
                    {item.name}
                  </strong>
                  <small
                    className={`mt-1 block text-[8px] ${phase === item.code ? "text-[#9eb6cf]" : "text-[#8998a9]"}`}
                  >
                    {
                      template.tasks.filter(
                        (task) =>
                          phaseCode(task.fields["Fase à qual pertence"]) ===
                          phaseCode(item.code),
                      ).length
                    }{" "}
                    tarefas
                  </small>
                </span>
              </button>
            ))}
          </nav>
          <div className="min-w-0 p-4">
            {template.phases
              .filter((item) => item.code === phase)
              .map((item) => (
                <div key={item.code}>
                  <h4 className="text-[14px] font-extrabold text-[#173d68]">
                    {item.code} · {item.name}
                  </h4>
                  <FieldGrid
                    fields={item.fields}
                    labels={Object.keys(item.fields).filter(
                      (label) => label !== "Nome",
                    )}
                  />
                </div>
              ))}
            <div className="mt-4 border-t border-[#e8edf3] pt-4">
              <p className="mb-3 text-[10px] font-extrabold tracking-[.8px] text-[#365b80]">
                TAREFAS DA FASE
              </p>
              <div className="grid gap-1.5">
                {tasks.map((task) => (
                  <details
                    key={task.code}
                    className="group rounded-[10px] border border-[#dce4ed] bg-[#fbfcfe]"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5">
                      <span className="rounded-lg bg-[#e7eff8] px-2.5 py-1.5 text-[8px] font-extrabold text-[#34628f]">
                        {task.code}
                      </span>
                      <strong className="text-[12px] font-extrabold text-[#173f6d]">
                        {task.name}
                      </strong>
                      <span className="ml-auto text-[#72849a] transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <div className="border-t border-[#e7ecf2] bg-white p-3.5">
                      <FieldGrid
                        fields={task.fields}
                        labels={Object.keys(task.fields).filter(
                          (label) =>
                            ![
                              "Código da tarefa",
                              "Fase à qual pertence",
                            ].includes(label),
                        )}
                      />
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>}
      </section>
    </div>
  );
}
function FieldGrid({ fields, labels }: { fields: Fields; labels: string[] }) {
  const visibleFields = labels.filter((label) => fields[label]);
  return (
    <div className="overflow-hidden border-t border-[#d8e3ee] bg-white">
      {visibleFields.map((label, index) => (
          <div
            key={label}
            className={`grid gap-1 px-4 py-3 md:grid-cols-[180px_1fr] md:gap-4 ${index ? "border-t border-[#e5ebf2]" : ""}`}
          >
            <p className="text-[10px] font-extrabold leading-5 text-[#173f6d]">
              {label}
            </p>
            <p className="text-[10px] leading-5 font-medium text-[#344a62]">
              {fields[label]}
            </p>
          </div>
        ))}
    </div>
  );
}
function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="overflow-hidden rounded-2xl border border-[#b8c9db] bg-white shadow-[0_8px_24px_rgba(4,37,88,.06)]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex w-full cursor-pointer items-center justify-between border-0 bg-[#eaf1f8] px-4 py-3.5 text-left transition hover:bg-[#e2ebf5]">
        <h3 className="text-[17px] font-extrabold text-[#0b376a]">{title}</h3>
        <span className={`text-lg font-bold text-[#315b84] transition ${open ? "rotate-180" : ""}`}>⌄</span>
      </button>
      {open && children}
    </section>
  );
}
function status(value: string) {
  return value === "approved"
    ? "Aprovado"
    : value === "in_review"
      ? "Em validação"
      : value === "draft"
        ? "Rascunho"
        : "Inativo";
}
function phaseCode(value: string | undefined) {
  const match = value?.match(/^\s*(\d{1,2})/);
  return match ? String(Number(match[1])).padStart(2, "0") : "";
}

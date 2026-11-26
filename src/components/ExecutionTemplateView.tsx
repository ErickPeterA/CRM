import { useMemo, useState } from "react";

type Fields = Record<string, string>;
export type ExecutionTemplate = {
  version: string;
  status: string;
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
      <section className="rounded-[22px] border border-dashed border-[#cfd9e5] bg-white p-12 text-center">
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
    <div className="grid gap-5">
      <section className="relative overflow-hidden rounded-[24px] bg-[#082d5f] p-[clamp(28px,4vw,48px)] text-white">
        <div className="relative z-[1] max-w-[820px]">
          <div className="flex flex-wrap gap-2">
            <Badge>EXECUÇÃO INTERNA</Badge>
            <Badge>VERSÃO {template.version}</Badge>
            <Badge>{status(template.status)}</Badge>
          </div>
          <h2 className="mt-7 text-[clamp(1.8rem,3.6vw,3rem)] leading-[1.08] font-bold tracking-[-1.6px]">
            Como este produto será executado
          </h2>
          <p className="mt-4 max-w-[760px] text-[13px] leading-7 text-[#bfd0e4]">
            {template.overview["Objetivo operacional"]}
          </p>
        </div>
        <span className="absolute -right-28 -bottom-36 size-[330px] rounded-full border border-white/10 shadow-[0_0_0_55px_#ffffff08,0_0_0_110px_#ffffff05]" />
      </section>
      <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <Card title="Visão operacional" eyebrow="BASE DE EXECUÇÃO">
          <FieldGrid fields={template.overview} labels={summary} />
        </Card>
        <Card title="Planejamento padrão" eyebrow="ESFORÇO E GOVERNANÇA">
          <FieldGrid fields={template.overview} labels={planning} />
        </Card>
      </section>
      <section className="overflow-hidden rounded-[22px] border border-[#d7e0eb] bg-white">
        <header className="flex items-start justify-between gap-4 border-b border-[#e8edf3] p-6">
          <div>
            <p className="text-[9px] font-extrabold tracking-[1.2px] text-[#4776a5]">
              MAPA DE FASES
            </p>
            <h3 className="mt-2 text-lg text-[#153b68]">
              Fluxo padrão do produto
            </h3>
          </div>
          <span className="rounded-full bg-[#edf3f9] px-3 py-2 text-[9px] font-bold text-[#496b8e]">
            {template.phases.length} fases · {template.tasks.length} tarefas
          </span>
        </header>
        <div className="grid lg:grid-cols-[280px_1fr]">
          <nav className="border-r border-[#e8edf3] bg-[#f7f9fc] p-3">
            {template.phases.map((item) => (
              <button
                key={item.code}
                onClick={() => setPhase(item.code)}
                className={`mb-1 flex w-full items-start gap-3 rounded-xl border-0 p-3 text-left ${phase === item.code ? "bg-[#082d5f] text-white" : "bg-transparent text-[#50647c] hover:bg-white"}`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-lg text-[9px] font-extrabold ${phase === item.code ? "bg-white/10 text-[#d7e9fa]" : "bg-[#e5edf6] text-[#3c658c]"}`}
                >
                  {item.code}
                </span>
                <span>
                  <strong className="block text-[10px] leading-4">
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
          <div className="min-w-0 p-5">
            {template.phases
              .filter((item) => item.code === phase)
              .map((item) => (
                <div key={item.code}>
                  <h4 className="text-base text-[#173d68]">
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
            <div className="mt-6 border-t border-[#e8edf3] pt-5">
              <p className="mb-3 text-[9px] font-extrabold tracking-[1px] text-[#75869a]">
                TAREFAS DA FASE
              </p>
              <div className="grid gap-2">
                {tasks.map((task) => (
                  <details
                    key={task.code}
                    className="group rounded-xl border border-[#dce4ed] bg-[#fbfcfe]"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                      <span className="rounded-lg bg-[#e7eff8] px-2.5 py-1.5 text-[8px] font-extrabold text-[#34628f]">
                        {task.code}
                      </span>
                      <strong className="text-[11px] text-[#314b68]">
                        {task.name}
                      </strong>
                      <span className="ml-auto text-[#72849a] transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <div className="border-t border-[#e7ecf2] bg-white p-4">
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
        </div>
      </section>
    </div>
  );
}
function FieldGrid({ fields, labels }: { fields: Fields; labels: string[] }) {
  return (
    <div className="mt-4 grid gap-3">
      {labels
        .filter((label) => fields[label])
        .map((label) => (
          <div
            key={label}
            className="rounded-xl border border-[#e2e8ef] bg-[#fafbfd] p-4"
          >
            <p className="text-[8px] font-extrabold uppercase tracking-[.7px] text-[#6f8197]">
              {label}
            </p>
            <p className="mt-2 text-[11px] leading-6 text-[#354a62]">
              {fields[label]}
            </p>
          </div>
        ))}
    </div>
  );
}
function Card({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[22px] border border-[#d7e0eb] bg-white p-6">
      <p className="text-[9px] font-extrabold tracking-[1.1px] text-[#4776a5]">
        {eyebrow}
      </p>
      <h3 className="mt-2 text-lg text-[#153b68]">{title}</h3>
      {children}
    </section>
  );
}
function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-white/12 bg-white/[.08] px-3 py-1.5 text-[8px] font-extrabold tracking-[.8px] text-[#d8e8f7]">
      {children}
    </span>
  );
}
function status(value: string) {
  return value === "approved"
    ? "APROVADO"
    : value === "in_review"
      ? "EM VALIDAÇÃO"
      : value === "draft"
        ? "RASCUNHO"
        : "INATIVO";
}
function phaseCode(value: string | undefined) {
  const match = value?.match(/^\s*(\d{1,2})/);
  return match ? String(Number(match[1])).padStart(2, "0") : "";
}

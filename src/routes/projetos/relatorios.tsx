import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ProjectShell } from "../../components/ProjectShell";
import { getProjectFinancialReport } from "../../lib/projects.functions";

export const Route = createFileRoute("/projetos/relatorios")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: () => getProjectFinancialReport(),
  component: FinancialReports,
});

function FinancialReports() {
  const rows = Route.useLoaderData();
  const budget = rows.reduce((s, r) => s + Number(r.budget), 0);
  const cost = rows.reduce((s, r) => s + Number(r.actual_cost), 0);
  const revenue = rows.reduce((s, r) => s + Number(r.billable_value), 0);
  const margin = revenue - cost;
  return (
    <ProjectShell
      title="Relatórios e custos"
      eyebrow="PROJETOS · DESEMPENHO FINANCEIRO"
    >
      <section className="grid grid-cols-4 gap-3 max-lg:grid-cols-2">
        <Metric label="Orçamento total" value={money(budget)} />
        <Metric
          label="Custo realizado"
          value={money(cost)}
          alert={budget > 0 && cost > budget}
        />
        <Metric label="Valor faturável" value={money(revenue)} />
        <Metric
          label="Margem estimada"
          value={money(margin)}
          alert={margin < 0}
        />
      </section>
      <section className="mt-5 overflow-hidden rounded-2xl border border-[#dce4ed] bg-white">
        <header className="border-b border-[#e3e9ef] px-5 py-4">
          <h2 className="text-[13px] font-extrabold text-[#173d68]">
            Desempenho por projeto
          </h2>
          <p className="mt-1 text-[9px] text-[#748399]">
            Considera apenas apontamentos aprovados para custos e faturamento.
          </p>
        </header>
        <div className="grid grid-cols-[minmax(220px,1fr)_110px_110px_110px_110px_150px] gap-3 border-b border-[#e4e9ef] bg-[#f7f9fc] px-4 py-3 text-[8px] font-extrabold text-[#718196]">
          <span>PROJETO</span>
          <span>ORÇAMENTO</span>
          <span>CUSTO</span>
          <span>FATURÁVEL</span>
          <span>MARGEM</span>
          <span>CONSUMO</span>
        </div>
        {rows.map((row) => (
          <article
            key={row.id}
            className="grid grid-cols-[minmax(220px,1fr)_110px_110px_110px_110px_150px] items-center gap-3 border-b border-[#edf0f4] px-4 py-3"
          >
            <div>
              <Link
                to="/projetos/$projectId"
                params={{ projectId: row.id }}
                className="text-[10px] font-extrabold text-[#315f8b] no-underline"
              >
                {row.code} · {row.name}
              </Link>
              <small className="mt-1 block text-[8px] text-[#8290a0]">
                {row.client_name ?? "Projeto interno"} ·{" "}
                {Number(row.approved_hours).toFixed(1)}h aprovadas
              </small>
            </div>
            <Cell value={money(Number(row.budget))} />
            <Cell value={money(Number(row.actual_cost))} />
            <Cell value={money(Number(row.billable_value))} />
            <Cell
              value={money(Number(row.margin))}
              danger={Number(row.margin) < 0}
            />
            <div>
              <div className="flex justify-between text-[8px] text-[#64778d]">
                <span>{row.budget_consumed}%</span>
                <span>{Number(row.billable_hours).toFixed(1)}h faturáveis</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e7edf3]">
                <i
                  className={`block h-full ${row.budget_consumed > 100 ? "bg-[#c85b50]" : row.budget_consumed > 80 ? "bg-[#c09145]" : "bg-[#5286b2]"}`}
                  style={{ width: `${Math.min(100, row.budget_consumed)}%` }}
                />
              </div>
            </div>
          </article>
        ))}
        {!rows.length && (
          <p className="p-10 text-center text-[9px] text-[#748399]">
            Nenhum projeto disponível.
          </p>
        )}
      </section>
    </ProjectShell>
  );
}
function Metric({
  label,
  value,
  alert = false,
}: {
  label: string;
  value: string;
  alert?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#dce4ed] bg-white px-4 py-3">
      <span className="text-[8px] font-bold uppercase tracking-[.6px] text-[#78899b]">
        {label}
      </span>
      <strong
        className={`mt-1 block text-[17px] ${alert ? "text-[#a3483e]" : "text-[#173f6d]"}`}
      >
        {value}
      </strong>
    </div>
  );
}
function Cell({ value, danger = false }: { value: string; danger?: boolean }) {
  return (
    <strong
      className={`text-[9px] ${danger ? "text-[#a3483e]" : "text-[#40566f]"}`}
    >
      {value}
    </strong>
  );
}
function money(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

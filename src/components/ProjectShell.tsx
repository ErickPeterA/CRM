import {
  Link,
  useNavigate,
  useRouteContext,
  useRouter,
} from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { logout } from "../lib/auth.functions";
import "./project-workspace.css";

export function ProjectShell({
  children,
  title,
  eyebrow,
  action,
}: {
  children: ReactNode;
  title: string;
  eyebrow: string;
  action?: ReactNode;
}) {
  const { user } = useRouteContext({ from: "__root__" });
  const logoutFn = useServerFn(logout);
  const navigate = useNavigate();
  const router = useRouter();
  return (
    <div className="project-workspace min-h-screen bg-[#f4f6fa] text-[#172033] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-[260px] flex-col overflow-y-auto bg-[#031b42] px-4 py-5 text-white max-lg:w-[76px] max-lg:px-3">
        <Link
          to="/"
          className="flex h-12 items-center gap-3 px-2 text-white no-underline"
        >
          <img
            src="/Logopp.png?v=20261015-2"
            alt="Resulta"
            className="size-16 object-contain"
          />
          <strong className="text-[17px] max-lg:hidden">Resulta</strong>
        </Link>
        <Link
          to="/"
          className="mx-1 mt-7 rounded-[14px] border border-white/10 bg-white/[.055] p-4 text-white no-underline max-lg:grid max-lg:place-items-center max-lg:p-3"
        >
          <span className="text-[8px] font-bold tracking-[1.5px] text-[#8198b8] max-lg:hidden">
            MÓDULO ATUAL
          </span>
          <div className="mt-2 flex items-center justify-between">
            <div className="max-lg:hidden">
              <strong className="block text-[14px]">Projetos e Execução</strong>
              <small className="mt-1 block text-[8px] text-[#8198b8]">
                Planejamento e operação
              </small>
            </div>
            <span>◇</span>
          </div>
        </Link>
        <nav className="mt-7 grid gap-1">
          <Nav to="/projetos" icon="▤">
            Painel e projetos
          </Nav>
          <Nav to="/projetos/tarefas" icon="✓">
            Tarefas
          </Nav>
          <Nav to="/projetos/marcos" icon="◆">
            Marcos
          </Nav>
          <Nav to="/projetos/calendario" icon="□">
            Calendário
          </Nav>
          <Nav to="/projetos/problemas" icon="!">
            Problemas
          </Nav>
          <Nav to="/projetos/notificacoes" icon="◉">
            Notificações
          </Nav>
          <Nav to="/projetos/feed" icon="@">
            Feed da equipe
          </Nav>
          <span className="mt-5 px-3 text-[8px] font-bold tracking-[1.5px] text-[#6680a0] max-lg:hidden">
            GESTÃO
          </span>
          <Nav to="/projetos/equipe" icon="◎">
            Equipe e capacidade
          </Nav>
          <Nav to="/projetos/apontamentos" icon="◷">
            Apontamentos
          </Nav>
          <Nav to="/projetos/financeiro" icon="$">
            Financeiro
          </Nav>
          <Nav to="/projetos/relatorios" icon="▥">
            Relatórios e custos
          </Nav>
          <Nav to="/projetos/templates" icon="◇">
            Templates
          </Nav>
        </nav>
        <div className="mt-auto flex items-center gap-2 rounded-xl bg-black/10 p-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-[#d9ae61] text-[10px] font-bold text-[#062a63]">
            {initials(user?.name ?? "")}
          </span>
          <div className="min-w-0 max-lg:hidden">
            <strong className="block truncate text-[10px]">{user?.name}</strong>
            <small className="block truncate text-[8px] text-[#8198b8]">
              {user?.email}
            </small>
          </div>
          <button
            className="ml-auto cursor-pointer border-0 bg-transparent text-[9px] text-[#8198b8] max-lg:hidden"
            onClick={async () => {
              await logoutFn();
              await router.invalidate();
              await navigate({ to: "/login" });
            }}
          >
            Sair
          </button>
        </div>
      </aside>
      <main className="min-h-screen min-w-0 lg:col-start-2 max-lg:ml-[76px]">
        <header className="flex min-h-[88px] flex-wrap items-center justify-between gap-3 border-b border-[#dfe4ec] bg-white/75 px-[clamp(22px,3.5vw,52px)] py-5">
          <div>
            <p className="mb-1 text-[8px] font-extrabold tracking-[1.5px] text-[#748399]">
              {eyebrow}
            </p>
            <h1 className="m-0 text-[clamp(1.5rem,2.6vw,2rem)] font-bold tracking-[-1px] text-[#062a63]">
              {title}
            </h1>
          </div>
          {action}
        </header>
        <div className="mx-auto max-w-[1500px] p-[clamp(20px,3.5vw,48px)]">
          {children}
        </div>
      </main>
    </div>
  );
}
function Nav({
  to,
  icon,
  children,
}: {
  to:
    | "/projetos"
    | "/projetos/tarefas"
    | "/projetos/marcos"
    | "/projetos/calendario"
    | "/projetos/problemas"
    | "/projetos/notificacoes"
    | "/projetos/feed"
    | "/projetos/equipe"
    | "/projetos/apontamentos"
    | "/projetos/financeiro"
    | "/projetos/relatorios"
    | "/projetos/templates";
  icon: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      activeProps={{ className: "bg-white/10 !text-white" }}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#a6bad3] no-underline hover:bg-white/[.07] max-lg:justify-center"
    >
      <span className="w-4 text-center">{icon}</span>
      <span className="max-lg:hidden">{children}</span>
    </Link>
  );
}
function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
}

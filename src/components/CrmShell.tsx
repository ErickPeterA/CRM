import { Link, useNavigate, useRouteContext, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type ReactNode } from 'react'
import { logout } from '../lib/auth.functions'
import { createJourneySsoCode } from '../lib/journey-sso.functions'

export function CrmShell({ children, title, eyebrow, action, fluid = false }: { children: ReactNode; title: string; eyebrow: string; action?: ReactNode; fluid?: boolean }) {
  const { user } = useRouteContext({ from: '__root__' })
  const logoutFn = useServerFn(logout)
  const createJourneySsoCodeFn = useServerFn(createJourneySsoCode)
  const navigate = useNavigate()
  const router = useRouter()
  const [journeyLoading, setJourneyLoading] = useState(false)
  const [journeyError, setJourneyError] = useState(false)

  async function openJourney() {
    if (journeyLoading) return

    const journeyWindow = window.open('about:blank', '_blank')
    setJourneyLoading(true)
    setJourneyError(false)

    try {
      const url = await createJourneySsoCodeFn()
      if (journeyWindow) {
        journeyWindow.opener = null
        journeyWindow.location.replace(url)
      }
      else window.location.assign(url)
    } catch (cause) {
      journeyWindow?.close()
      if (cause instanceof Error && cause.message.includes('AUTHENTICATION_REQUIRED')) {
        await navigate({ to: '/login' })
        return
      }
      setJourneyError(true)
    } finally {
      setJourneyLoading(false)
    }
  }

  return <div className="min-h-screen bg-[#f4f6fa] text-[#172033] lg:grid lg:grid-cols-[260px_1fr] print:block print:bg-white">
    <aside className="fixed inset-y-0 left-0 z-20 flex w-[260px] flex-col bg-[#031b42] px-4 py-5 text-white max-lg:w-[76px] max-lg:px-3 print:hidden">
      <Link className="flex h-12 items-center gap-3 px-2 text-white no-underline" to="/"><img src="/Logopp.png?v=20261015-2" alt="Resulta" className="size-16 object-contain" /><div className="grid max-lg:hidden"><strong className="text-[17px] leading-none">Resulta</strong><small className="mt-1 text-[8px] tracking-[1.8px] text-[#8198b8]">WORKSPACE</small></div></Link>
      <Link to="/" title="Trocar de módulo" className="group mx-1 mt-7 overflow-hidden rounded-[14px] border border-white/10 bg-white/[.055] p-4 text-white no-underline transition duration-200 hover:-translate-y-0.5 hover:border-[#8ed9c0]/40 hover:bg-white/[.09] hover:shadow-[0_12px_28px_#081d1625] max-lg:mx-0 max-lg:grid max-lg:place-items-center max-lg:p-3">
        <div className="flex items-center justify-between max-lg:hidden"><span className="text-[8px] font-bold tracking-[1.6px] text-[#8198b8]">MÓDULO ATUAL</span><span className="text-[8px] text-[#758ead] transition group-hover:text-[#c6d5e8]">TROCAR</span></div>
        <div className="mt-3 flex items-center justify-between max-lg:mt-0"><div className="grid gap-1 max-lg:hidden"><strong className="text-[15px] font-semibold tracking-[-.2px]">CRM</strong><small className="text-[8px] text-[#8198b8]">Relacionamento e vendas</small></div><ModuleSwitchIcon /></div>
      </Link>
      <SidebarSection label="COMERCIAL">
        <NavLink to="/crm" icon={<PipelineIcon />}>Pipeline</NavLink>
        <NavLink to="/crm/arquivados" icon={<ArchiveIcon />}>Arquivados</NavLink>
        <NavLink to="/clientes" icon={<BuildingIcon />}>Clientes e contatos</NavLink>
        <NavLink to="/produtos" icon={<BoxIcon />}>Portfólio</NavLink>
      </SidebarSection>
      <SidebarSection label="GESTÃO" className="mt-6"><NavLink to="/crm/propostas" icon={<DocumentIcon />}>Propostas</NavLink><div className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] text-[#8198b8] max-lg:hidden"><ChartIcon /> Indicadores <span className="ml-auto text-[8px]">em breve</span></div></SidebarSection>
      <SidebarSection label="ACESSOS" className="mt-6"><button type="button" onClick={openJourney} disabled={journeyLoading} className="flex w-full cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent px-3 py-2.5 text-left text-[12px] text-[#a6bad3] transition hover:bg-white/[.07] hover:text-white disabled:cursor-wait disabled:opacity-60 max-lg:justify-center max-lg:px-0 [&_svg]:size-4" title="Abrir Jornada em nova aba"><JourneyIcon /><span className="max-lg:hidden">{journeyLoading ? 'Abrindo Jornada...' : 'Jornada'} <span aria-hidden="true">↗</span></span></button></SidebarSection>
      {journeyError && <p role="alert" className="mt-3 rounded-lg bg-[#6d3028] px-3 py-2 text-[10px] text-white max-lg:px-2 max-lg:text-[8px]">Não foi possível abrir a Jornada. Tente novamente.</p>}
      <div className="mt-auto pt-6"><div className="flex items-center gap-2.5 rounded-xl bg-black/10 p-2.5 max-lg:justify-center max-lg:bg-transparent max-lg:p-0"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d9ae61] text-[10px] font-extrabold text-[#062a63]">{initials(user?.name ?? '')}</span><div className="grid min-w-0 max-lg:hidden"><strong className="truncate text-[10px]">{user?.name}</strong><small className="truncate text-[8px] text-[#8198b8]">{user?.email}</small></div><button className="ml-auto cursor-pointer border-0 bg-transparent text-[10px] text-[#8198b8] max-lg:hidden" onClick={async () => { await logoutFn(); await router.invalidate(); await navigate({ to: '/login' }) }}>Sair</button></div></div>
    </aside>
    <main className="min-w-0 lg:col-start-2 max-lg:ml-[76px] print:m-0">
      <header className="flex min-h-[88px] items-center justify-between border-b border-[#dfe4ec] bg-white/75 px-[clamp(22px,3.5vw,52px)] py-5 backdrop-blur-sm print:hidden"><div><p className="mb-1 text-[9px] font-extrabold tracking-[1.6px] text-[#748399]">{eyebrow}</p><h1 className="m-0 text-[clamp(1.5rem,2.6vw,2rem)] font-bold tracking-[-1px] text-[#062a63]">{title}</h1></div>{action}</header>
      <div className={fluid ? 'p-[clamp(18px,2.5vw,36px)] print:p-0' : 'mx-auto max-w-[1440px] p-[clamp(20px,4vw,56px)] print:max-w-none print:p-0'}>{children}</div>
    </main>
  </div>
}

function SidebarSection({ label, children, className = 'mt-7' }: { label: string; children: ReactNode; className?: string }) { return <section className={className}><p className="mb-2 px-3 text-[8px] font-bold tracking-[1.5px] text-[#758ead] max-lg:hidden">{label}</p><nav className="grid gap-1">{children}</nav></section> }
function NavLink({ to, icon, children }: { to: '/crm' | '/crm/arquivados' | '/crm/propostas' | '/clientes' | '/produtos'; icon: ReactNode; children: ReactNode }) { return <Link to={to} activeOptions={{ exact: to === '/crm' }} activeProps={{ className: 'bg-white/10 !text-white' }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] text-[#a6bad3] no-underline transition hover:bg-white/[.07] hover:text-white max-lg:justify-center max-lg:px-0 [&_svg]:size-4"><span>{icon}</span><span className="max-lg:hidden">{children}</span></Link> }
function initials(name: string) { return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() }
const iconClass = 'size-4 fill-none stroke-current stroke-[1.7]'
function PipelineIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="M4 5h16M6 9v10m6-10v10m6-10v10M4 19h16" /></svg> }
function ArchiveIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="M4 8v12h16V8M3 4h18v4H3V4Zm6 8h6" /></svg> }
function BuildingIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="M4 21V3h11v18M15 9h5v12M8 7h3M8 11h3M8 15h3M2 21h20" /></svg> }
function BoxIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8M12 13v8" /></svg> }
function DocumentIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="M6 2h8l4 4v16H6V2Zm8 0v5h4M9 12h6M9 16h6" /></svg> }
function ChartIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="M4 20V10m6 10V4m6 16v-7m5 7H2" /></svg> }
function JourneyIcon() { return <svg viewBox="0 0 24 24" className={iconClass}><path d="M5 19 19 5M9 5h10v10M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4" /></svg> }
function ModuleSwitchIcon() { return <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-[#a6bad3] stroke-[1.6] transition group-hover:translate-x-0.5 group-hover:stroke-[#bce8d6]"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7m-3-3 3 3-3 3"/></svg> }

import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent, type ReactNode } from 'react'
import { ConfigShell } from '../../components/ConfigShell'
import { adminData, createUser, updateAdministratorSupport, updateUserRole } from '../../lib/catalog.functions'

export const Route=createFileRoute('/admin/usuarios')({beforeLoad:({context})=>{const {user}=context;if(!user)throw redirect({to:'/login'});if(!user.permissions.includes('admin.manage'))throw redirect({to:'/'});return{user}},loader:()=>adminData(),component:UsersPage})
const modules=[{code:'processos',name:'Processos',detail:'Rotinas e portfólio'},{code:'crm',name:'CRM',detail:'Clientes e oportunidades'},{code:'contratos',name:'Contratos',detail:'Documentos e assinaturas'},{code:'projetos',name:'Projetos e Execução',detail:'Planejamento e entregas'},{code:'suporte',name:'Suporte / Chamados',detail:'Acesso exclusivo da equipe DEV'}] as const
type ModuleCode=(typeof modules)[number]['code']
const permissionModules=(permissions:string[])=>modules.filter(module=>permissions.includes(`module.${module.code}`)).map(module=>module.code)

function UsersPage(){const data=Route.useLoaderData();const update=useServerFn(updateUserRole);const create=useServerFn(createUser);const router=useRouter();const[creating,setCreating]=useState(false);const[message,setMessage]=useState('');const[error,setError]=useState('');const[busy,setBusy]=useState(false)
  const updateAdminSupport = useServerFn(updateAdministratorSupport)
  async function submitAdminSupport(event: FormEvent<HTMLFormElement>, id: string, email: string) {
    event.preventDefault()
    const enabled = new FormData(event.currentTarget).has('support')
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await updateAdminSupport({ data: { id, enabled } })
      await router.invalidate()
      setMessage(`Acesso ao Suporte de ${email} atualizado.`)
    } catch {
      setError('Não foi possível salvar o acesso ao Suporte. Confira se a migration do módulo foi aplicada.')
    } finally {
      setBusy(false)
    }
  }
  async function submitCreate(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError('');const form=new FormData(event.currentTarget);try{await create({data:{email:String(form.get('email')),password:String(form.get('password')),modules:form.getAll('modules') as ModuleCode[]}});setCreating(false);setMessage('Login criado com sucesso.');await router.invalidate()}catch(cause){setError(cause instanceof Error&&cause.message.includes('EMAIL_ALREADY_EXISTS')?'Este e-mail já está cadastrado.':'Não foi possível criar o login. Confira os dados e tente novamente.')}finally{setBusy(false)}}
  async function submitUpdate(event:FormEvent<HTMLFormElement>,id:string,email:string){event.preventDefault();setBusy(true);setError('');const form=new FormData(event.currentTarget);try{await update({data:{id,status:String(form.get('status')) as 'active'|'inactive',password:String(form.get('password')),modules:form.getAll('modules') as ModuleCode[]}});setMessage(`Acesso de ${email} atualizado.`);await router.invalidate()}catch{setError('Não foi possível atualizar este usuário.')}finally{setBusy(false)}}
  return <ConfigShell title="Gerenciar usuários" description="Crie logins, redefina senhas e escolha os módulos disponíveis para cada pessoa." action={<button type="button" onClick={()=>setCreating(value=>!value)} className="rounded-xl border-0 bg-[#042558] px-5 py-3 text-xs font-bold text-white shadow-[0_8px_20px_rgba(4,37,88,.18)]">{creating?'Cancelar':'+ Novo login'}</button>}>
    <section className="mb-6 grid grid-cols-3 gap-3 max-md:grid-cols-1"><Stat label="Usuários cadastrados" value={String(data.users.length)}/><Stat label="Acessos ativos" value={String(data.users.filter(user=>user.status==='active').length)}/><Stat label="Módulos controlados" value="04"/></section>
    {creating&&<form onSubmit={submitCreate} className="mb-6 overflow-hidden rounded-[20px] border border-[#dce3eb] bg-white shadow-[0_12px_35px_rgba(4,37,88,.06)]"><div className="border-b border-[#edf0f5] px-6 py-5"><h2 className="text-base text-[#163e32]">Criar novo login</h2><p className="mt-1 text-[10px] text-[#7b899e]">O nome exibido será criado automaticamente a partir do e-mail.</p></div><div className="grid gap-5 p-6 md:grid-cols-2"><Field label="E-mail (real ou fictício)"><input name="email" type="email" required placeholder="usuario@gmail.com" className={input}/></Field><Field label="Senha inicial"><input name="password" type="password" minLength={8} required placeholder="Mínimo de 8 caracteres" className={input}/></Field><div className="md:col-span-2"><p className={label}>Módulos disponíveis</p><ModuleChecks/></div><button disabled={busy} className="justify-self-end rounded-xl border-0 bg-[#70a84f] px-5 py-3 text-xs font-bold text-white disabled:opacity-60 md:col-span-2">{busy?'Criando...':'Criar login'}</button></div></form>}
    {message&&<p role="status" className="mb-5 rounded-xl border border-[#cde4d6] bg-[#eaf5ee] px-4 py-3 text-xs text-[#286c4f]">{message}</p>}{error&&<p role="alert" className="mb-5 rounded-xl border border-[#f0d0c9] bg-[#fff0ed] px-4 py-3 text-xs text-[#a04435]">{error}</p>}
    <div className="mb-4 flex items-end justify-between"><div><p className="text-[9px] font-extrabold tracking-[1.4px] text-[#7b899e]">USUÁRIOS DO SISTEMA</p><h2 className="mt-1 text-lg text-[#163e32]">Acessos cadastrados</h2></div><span className="text-[10px] text-[#899691]">{data.users.length} {data.users.length===1?'usuário':'usuários'}</span></div>
    <div className="grid gap-4">{data.users.map(user=><form key={user.id} onSubmit={event=>user.is_admin ? submitAdminSupport(event,user.id,user.email) : submitUpdate(event,user.id,user.email)} className="rounded-[18px] border border-[#dfe4ec] bg-white p-5 shadow-[0_7px_24px_rgba(4,37,88,.035)]"><div className="flex items-start justify-between gap-4 border-b border-[#edf0f5] pb-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-[#e5edf7] text-xs font-extrabold text-[#31547e]">{user.name.slice(0,2).toUpperCase()}</span><div><strong className="block text-sm text-[#193f34]">{user.email}</strong><small className="mt-1 block text-[9px] text-[#8190a4]">{user.is_admin?'Administrador principal':'Usuário do sistema'}</small></div></div><span className={`rounded-full px-3 py-1.5 text-[8px] font-bold ${user.status==='active'?'bg-[#e5f3e9] text-[#397254]':'bg-[#f1f2f4] text-[#78818d]'}`}>{user.status==='active'?'ATIVO':'INATIVO'}</span></div>{user.is_admin?<div className="grid gap-5 pt-5 xl:grid-cols-[150px_230px_1fr_auto]"><p className="self-start text-xs leading-5 text-[#62738a] xl:col-span-2">Os módulos padrão fazem parte do perfil administrador. O acesso ao Suporte é configurado individualmente.</p><div><p className={label}>Módulos permitidos</p><ModuleChecks selected={permissionModules(user.permission_codes)} administrator /></div><button disabled={busy} className="self-end rounded-xl border border-[#d5deea] bg-white px-5 py-3 text-xs font-bold text-[#365273] hover:bg-[#f6f8fb] disabled:opacity-60">Salvar</button></div>:<div className="grid gap-5 pt-5 xl:grid-cols-[150px_230px_1fr_auto]"><Field label="Status"><select name="status" defaultValue={user.status==='locked'?'inactive':user.status} className={input}><option value="active">Ativo</option><option value="inactive">Inativo</option></select></Field><Field label="Nova senha (opcional)"><input name="password" type="password" minLength={8} placeholder="Manter senha atual" className={input}/></Field><div><p className={label}>Módulos permitidos</p><ModuleChecks selected={permissionModules(user.permission_codes)}/></div><button disabled={busy} className="self-end rounded-xl border border-[#d5deea] bg-white px-5 py-3 text-xs font-bold text-[#365273] hover:bg-[#f6f8fb] disabled:opacity-60">Salvar</button></div>}</form>)}</div>
  </ConfigShell>}
const input='mt-2 w-full rounded-xl border border-[#dce2ea] bg-[#fbfcfd] px-3 py-3 text-xs text-[#26384f] outline-none transition focus:border-[#6085ad] focus:bg-white';const label='text-[9px] font-bold uppercase tracking-[.8px] text-[#66768c]'
function Field({label:fieldLabel,children}:{label:string;children:ReactNode}){return <label className={label}>{fieldLabel}{children}</label>}
function ModuleChecks({ selected = [], administrator = false }: { selected?: string[]; administrator?: boolean }) {
  return <div className="mt-2 grid gap-2 sm:grid-cols-2">
    {modules.map(module => {
      const locked = administrator && module.code !== 'suporte'
      return <label key={module.code} className={`flex items-center gap-3 rounded-xl border border-[#e0e6ed] bg-[#fafbfd] p-3 transition has-checked:border-[#7aa75e] has-checked:bg-[#f1f7ed] ${locked ? 'cursor-default' : 'cursor-pointer'}`}>
        <input type="checkbox" name={administrator ? 'support' : 'modules'} value={module.code}
          defaultChecked={locked || selected.includes(module.code)} disabled={locked} className="size-4 accent-[#629443]" />
        <span><strong className="block text-[10px] text-[#345044]">{module.name}</strong>
          <small className="mt-0.5 block text-[8px] text-[#84918b]">{module.detail}</small></span>
      </label>
    })}
  </div>
}
function Stat({label:statLabel,value}:{label:string;value:string}){return <article className="rounded-2xl border border-[#dfe4ec] bg-white p-5"><p className="text-[8px] font-extrabold uppercase tracking-[1.2px] text-[#8491a3]">{statLabel}</p><strong className="mt-2 block text-2xl tracking-[-1px] text-[#062a63]">{value}</strong></article>}

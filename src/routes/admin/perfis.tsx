import { createFileRoute, redirect } from '@tanstack/react-router'
export const Route=createFileRoute('/admin/perfis')({beforeLoad:()=>{throw redirect({to:'/admin/usuarios'})}})

import {
  createFileRoute,
  Link,
  redirect,
  useRouter,
} from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ProjectShell } from "../../components/ProjectShell";
import {
  listProjectNotifications,
  markProjectNotificationRead,
  getPushConfiguration,
  savePushSubscription,
  removePushSubscription,
  processProjectReminders,
} from "../../lib/projects.functions";

export const Route = createFileRoute("/projetos/notificacoes")({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: "/login" });
  },
  loader: async () => ({items:await listProjectNotifications(),push:await getPushConfiguration()}),
  component: NotificationsPage,
});

function NotificationsPage() {
  const {items,push} = Route.useLoaderData();
  const mark = useServerFn(markProjectNotificationRead);
  const subscribePush=useServerFn(savePushSubscription);const unsubscribePush=useServerFn(removePushSubscription);const processReminders=useServerFn(processProjectReminders);
  const router = useRouter();
  const [filter, setFilter] = useState<"unread" | "all">("unread");
  const [busy, setBusy] = useState("");
  const visible = items.filter((item) => filter === "all" || !item.read_at);
  const unread = items.filter((item) => !item.read_at).length;
  async function read(id: string) {
    setBusy(id);
    await mark({ data: { id, all: false } });
    await router.invalidate();
    setBusy("");
  }
  async function readAll() {
    setBusy("all");
    await mark({ data: { all: true } });
    await router.invalidate();
    setBusy("");
  }
  async function enablePush(){if(!push.publicKey){alert("Configure VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY no servidor.");return}setBusy("push");const permission=await Notification.requestPermission();if(permission!=="granted"){setBusy("");return}const registration=await navigator.serviceWorker.register("/project-push-sw.js");const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(push.publicKey)});const json=subscription.toJSON();await subscribePush({data:{endpoint:subscription.endpoint,p256dh:json.keys?.p256dh??"",auth:json.keys?.auth??"",userAgent:navigator.userAgent}});await router.invalidate();setBusy("")}
  async function disablePush(){setBusy("push");const registration=await navigator.serviceWorker.getRegistration("/project-push-sw.js");const subscription=await registration?.pushManager.getSubscription();if(subscription){await unsubscribePush({data:{endpoint:subscription.endpoint}});await subscription.unsubscribe()}await router.invalidate();setBusy("")}
  async function syncReminders(){setBusy("sync");await processReminders();await router.invalidate();setBusy("")}
  return (
    <ProjectShell
      title="Notificações"
      eyebrow="PROJETOS · CENTRAL OPERACIONAL"
      action={
        <button
          disabled={!unread || busy === "all"}
          onClick={readAll}
          className="h-8 rounded-lg border border-[#d8e0ea] bg-white px-3 text-[9px] font-bold text-[#4d6380] disabled:opacity-50"
        >
          Marcar todas como lidas
        </button>
      }
    >
      <section className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce4ed] bg-white p-4"><div><h2 className="text-[11px] font-bold text-[#294866]">Notificações no Windows</h2><p className="mt-1 text-[8px] text-[#748399]">Receba menções e lembretes mesmo quando o CRM estiver fechado.</p></div><div className="flex gap-2"><button onClick={syncReminders} disabled={busy==="sync"} className="rounded-lg border border-[#d7e0e9] bg-white px-3 py-2 text-[8px] font-bold text-[#52667d]">Processar lembretes</button><button onClick={push.subscribed?disablePush:enablePush} disabled={busy==="push"} className="rounded-lg border-0 bg-[#123f78] px-3 py-2 text-[8px] font-bold text-white">{push.subscribed?"Desativar push":"Ativar no Windows"}</button></div></section>
      <section className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
        <Metric label="Não lidas" value={unread} />
        <Metric
          label="Prazos e atrasos"
          value={
            items.filter(
              (i) =>
                ["task_overdue", "task_due_soon"].includes(i.kind) &&
                !i.read_at,
            ).length
          }
        />
        <Metric
          label="Riscos e aprovações"
          value={
            items.filter(
              (i) =>
                ["issue_critical", "approval_pending"].includes(i.kind) &&
                !i.read_at,
            ).length
          }
        />
      </section>
      <div className="mt-5 flex gap-1 rounded-xl border border-[#dce4ed] bg-white p-1 w-fit">
        {(
          [
            ["unread", "Não lidas"],
            ["all", "Todas"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`h-7 rounded-lg border-0 px-3 text-[9px] font-bold ${filter === id ? "bg-[#123f78] text-white" : "bg-transparent text-[#60748a]"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <section className="mt-3 overflow-hidden rounded-2xl border border-[#dce4ed] bg-white">
        <div className="divide-y divide-[#edf0f4]">
          {visible.map((item) => (
            <article
              key={item.id}
              className={`grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 ${item.read_at ? "bg-white opacity-65" : "bg-[#fbfcfe]"}`}
            >
              <span
                className={`grid size-9 place-items-center rounded-xl text-[10px] font-extrabold ${kindStyle(item.kind)}`}
              >
                {kindIcon(item.kind)}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-[10px] text-[#294866]">
                    {item.title}
                  </strong>
                  {!item.read_at && (
                    <i className="size-1.5 rounded-full bg-[#2f6fa7]" />
                  )}
                </div>
                <Link
                  to="/projetos/$projectId"
                  params={{ projectId: item.project_id }}
                  className="mt-1 block text-[9px] text-[#5f748a] no-underline"
                >
                  {item.project_code} · {item.project_name} — {item.message}
                </Link>
                <small className="mt-1 block text-[7px] text-[#8a97a6]">
                  {new Date(item.created_at).toLocaleString("pt-BR")}
                </small>
              </div>
              {!item.read_at && (
                <button
                  disabled={busy === item.id}
                  onClick={() => read(item.id)}
                  className="rounded-md border border-[#d8e0ea] bg-white px-2.5 py-1.5 text-[8px] font-bold text-[#5a7087]"
                >
                  Marcar como lida
                </button>
              )}
            </article>
          ))}
          {!visible.length && (
            <p className="p-10 text-center text-[9px] text-[#748399]">
              Nenhuma notificação neste filtro.
            </p>
          )}
        </div>
      </section>
    </ProjectShell>
  );
}
function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[#dce4ed] bg-white px-4 py-3">
      <span className="text-[8px] font-bold uppercase tracking-[.6px] text-[#78899b]">
        {label}
      </span>
      <strong className="mt-1 block text-[18px] text-[#173f6d]">{value}</strong>
    </div>
  );
}
function kindIcon(kind: string) {
  return (
    (
      {
        task_overdue: "!",
        task_due_soon: "D",
        issue_critical: "R",
        approval_pending: "A",
        assignment: "@",
        system: "i",
      } as Record<string, string>
    )[kind] ?? "i"
  );
}
function urlBase64ToUint8Array(value:string){const padding="=".repeat((4-value.length%4)%4);const base64=(value+padding).replace(/-/g,"+").replace(/_/g,"/");const raw=atob(base64);return Uint8Array.from([...raw].map(char=>char.charCodeAt(0)))}
function kindStyle(kind: string) {
  return kind === "task_overdue" || kind === "issue_critical"
    ? "bg-[#fde8e5] text-[#a4473e]"
    : kind === "approval_pending"
      ? "bg-[#fff1dc] text-[#94611e]"
      : "bg-[#e8f0f8] text-[#3f6d96]";
}

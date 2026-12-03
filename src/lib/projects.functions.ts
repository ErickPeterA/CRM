import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requirePermission } from "./auth.server";
import { query, transaction } from "./db.server";

const uuid = z.string().uuid();
const projectStatus = z.enum([
  "planning",
  "active",
  "on_hold",
  "completed",
  "cancelled",
]);
const taskStatus = z.enum([
  "todo",
  "in_progress",
  "in_review",
  "blocked",
  "done",
  "cancelled",
]);
const priority = z.enum(["low", "medium", "high", "critical"]);

export type ExecutionProjectSummary = {
  id: string;
  code: string;
  name: string;
  description: string;
  status: string;
  health: string;
  priority: string;
  start_date: string | null;
  due_date: string | null;
  progress: number;
  planned_hours: string;
  actual_hours: string;
  budget: string | null;
  billing_model: "fixed" | "hourly" | "internal";
  hourly_rate: string;
  hourly_cost: string;
  actual_cost: string;
  billable_value: string;
  client_name: string | null;
  product_name: string | null;
  owner_name: string | null;
  tasks_total: number;
  tasks_done: number;
  tasks_blocked: number;
};
export type ExecutionTask = {
  id: string;
  project_id: string;
  phase_id: string | null;
  parent_task_id: string | null;
  code: string;
  name: string;
  description: string;
  instructions: string;
  status:
    "todo" | "in_progress" | "in_review" | "blocked" | "done" | "cancelled";
  priority: "low" | "medium" | "high" | "critical";
  assignee_user_id: string | null;
  assignee_name: string | null;
  reviewer_name: string | null;
  start_date: string | null;
  due_date: string | null;
  planned_hours: string;
  actual_hours: string;
  progress: number;
  evidence_required: string | null;
  evidence_url: string | null;
  acceptance_criteria: string | null;
  sequence: number;
  template_fields: Record<string, string>;
};
export type TaskChecklistItem = {
  id: string;
  task_id: string;
  title: string;
  completed: boolean;
  sequence: number;
  completed_at: string | null;
  completed_by_name: string | null;
};
export type ExecutionPhase = {
  id: string;
  code: string;
  name: string;
  description: string;
  status: string;
  sequence: number;
  start_date: string | null;
  due_date: string | null;
  progress: number;
  acceptance_criteria: string | null;
  tasks: ExecutionTask[];
};
export type TaskComment = {
  id: string;
  task_id: string;
  body: string;
  created_at: string;
  author_name: string | null;
};
export type TimeLog = {
  id: string;
  task_id: string | null;
  work_date: string;
  hours: string;
  description: string;
  approval_status: string;
  user_name: string;
};
export type TaskDependency = {
  predecessor_task_id: string;
  successor_task_id: string;
  dependency_type: string;
  lag_days: number;
  predecessor_code: string;
  predecessor_name: string;
  successor_code: string;
  successor_name: string;
};
export type ProjectActivity = {
  id: string;
  task_id: string | null;
  action: string;
  details: Record<string, string | number | boolean | null>;
  created_at: string;
  actor_name: string | null;
  task_name: string | null;
};
export type ProjectIssue = {
  id: string;
  project_id: string;
  task_id: string | null;
  code: string;
  title: string;
  description: string;
  status: "open" | "in_progress" | "resolved" | "closed" | "cancelled";
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  owner_user_id: string | null;
  owner_name: string | null;
  reporter_name: string | null;
  task_code: string | null;
  task_name: string | null;
  project_code: string;
  project_name: string;
  due_date: string | null;
  resolution: string;
  resolved_at: string | null;
  created_at: string;
};
export type ProjectDocument = {
  id: string;
  project_id: string;
  task_id: string | null;
  issue_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  category:
    "document" | "evidence" | "deliverable" | "meeting" | "approval" | "other";
  visibility: "internal" | "client";
  version: number;
  description: string;
  uploader_name: string | null;
  task_code: string | null;
  task_name: string | null;
  created_at: string;
  approval_status: "not_required" | "pending" | "approved" | "rejected";
  reviewer_name: string | null;
  reviewed_at: string | null;
  review_note: string | null;
};
export type ProjectMember = {
  project_id: string;
  user_id: string;
  name: string;
  email: string;
  role: "owner" | "manager" | "member" | "reviewer" | "viewer";
  allocation_percent: number | null;
  joined_at: string;
};
export type ProjectNotification = {
  id: string;
  project_id: string;
  project_code: string;
  project_name: string;
  task_id: string | null;
  issue_id: string | null;
  kind:
    | "task_overdue"
    | "task_due_soon"
    | "issue_critical"
    | "approval_pending"
    | "assignment"
    | "system";
  title: string;
  message: string;
  read_at: string | null;
  created_at: string;
};
export type ProjectAutomationRule = {
  id: string;
  project_id: string;
  name: string;
  trigger_type: "task_status_changed";
  condition_value: string;
  action_type: "set_project_health" | "set_task_priority" | "notify_owner";
  action_value: string | null;
  enabled: boolean;
  created_at: string;
};
export type ProjectBaseline = {
  id: string;
  project_id: string;
  name: string;
  snapshot: {
    project: {
      start_date: string | null;
      due_date: string | null;
      planned_hours: string;
      progress: number;
    };
    tasks: Array<{
      id: string;
      code: string;
      name: string;
      start_date: string | null;
      due_date: string | null;
      planned_hours: string;
      progress: number;
    }>;
  };
  creator_name: string | null;
  created_at: string;
};
export type ProjectFinancialSummary = {
  id: string;
  code: string;
  name: string;
  client_name: string | null;
  status: string;
  budget: string;
  planned_hours: string;
  approved_hours: string;
  billable_hours: string;
  actual_cost: string;
  billable_value: string;
  margin: string;
  budget_consumed: number;
};

export const listExecutionProjects = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    return (
      await query<ExecutionProjectSummary>(`
    select p.id,p.code,p.name,p.description,p.status,p.health,p.priority,p.start_date,p.due_date,p.progress,p.planned_hours,p.budget,p.billing_model,p.hourly_rate::text,p.hourly_cost::text,
      coalesce((select sum(hours) from execution_time_logs where project_id=p.id),0)::text as actual_hours,coalesce(c.trade_name,c.legal_name) as client_name,pp.name as product_name,u.name as owner_name,
      (coalesce((select sum(hours) from execution_time_logs where project_id=p.id and approval_status='approved'),0)*p.hourly_cost)::text as actual_cost,
      (case when p.billing_model='fixed' then coalesce(p.budget,0) when p.billing_model='hourly' then coalesce((select sum(hours) from execution_time_logs where project_id=p.id and approval_status='approved' and billable),0)*p.hourly_rate else 0 end)::text as billable_value,
      count(distinct t.id)::int as tasks_total,count(distinct t.id) filter(where t.status='done')::int as tasks_done,
      count(distinct t.id) filter(where t.status='blocked')::int as tasks_blocked
    from execution_projects p left join clients c on c.id=p.client_id left join portfolio_products pp on pp.id=p.product_id
    left join users u on u.id=p.owner_user_id left join execution_project_tasks t on t.project_id=p.id
    where p.archived_at is null
    group by p.id,c.trade_name,c.legal_name,pp.name,u.name order by case p.status when 'active' then 1 when 'planning' then 2 else 3 end,p.updated_at desc
  `)
    ).rows;
  },
);

export const listProjectNotifications = createServerFn({
  method: "GET",
}).handler(async () => {
  const actor = await requirePermission("projects.read");
  return transaction(async (client) => {
    await client.query(
      `insert into execution_project_notifications(project_id,user_id,task_id,kind,title,message,dedupe_key) select t.project_id,$1,t.id,'task_overdue','Tarefa atrasada',t.code||' · '||t.name,'overdue:'||t.id::text from execution_project_tasks t join execution_projects p on p.id=t.project_id and p.archived_at is null where t.due_date<current_date and t.status not in ('done','cancelled') and (t.assignee_user_id=$1 or p.owner_user_id=$1) on conflict(user_id,dedupe_key) do nothing`,
      [actor.id],
    );
    await client.query(
      `insert into execution_project_notifications(project_id,user_id,task_id,kind,title,message,dedupe_key) select t.project_id,$1,t.id,'task_due_soon','Prazo se aproximando',t.code||' · '||t.name||' vence em '||to_char(t.due_date,'DD/MM/YYYY'),'due-soon:'||t.id::text||':'||t.due_date::text from execution_project_tasks t join execution_projects p on p.id=t.project_id and p.archived_at is null where t.due_date between current_date and current_date+interval '3 days' and t.status not in ('done','cancelled') and (t.assignee_user_id=$1 or p.owner_user_id=$1) on conflict(user_id,dedupe_key) do nothing`,
      [actor.id],
    );
    await client.query(
      `insert into execution_project_notifications(project_id,user_id,issue_id,kind,title,message,dedupe_key) select i.project_id,$1,i.id,'issue_critical','Problema crítico',i.code||' · '||i.title,'critical-issue:'||i.id::text from execution_project_issues i join execution_projects p on p.id=i.project_id and p.archived_at is null where i.severity='critical' and i.status in ('open','in_progress') and (i.owner_user_id=$1 or p.owner_user_id=$1) on conflict(user_id,dedupe_key) do nothing`,
      [actor.id],
    );
    await client.query(
      `insert into execution_project_notifications(project_id,user_id,kind,title,message,dedupe_key) select distinct d.project_id,$1,'approval_pending','Aprovação pendente',d.name||' aguarda revisão','approval:'||d.id::text from execution_project_documents d join execution_project_members m on m.project_id=d.project_id and m.user_id=$1 and m.role in ('owner','manager','reviewer') where d.approval_status='pending' on conflict(user_id,dedupe_key) do nothing`,
      [actor.id],
    );
    return (
      await client.query<ProjectNotification>(
        `select n.id,n.project_id,p.code as project_code,p.name as project_name,n.task_id,n.issue_id,n.kind,n.title,n.message,n.read_at,n.created_at from execution_project_notifications n join execution_projects p on p.id=n.project_id where n.user_id=$1 order by (n.read_at is null) desc,n.created_at desc limit 150`,
        [actor.id],
      )
    ).rows;
  });
});

export const markProjectNotificationRead = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid.optional(), all: z.boolean().default(false) }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.read");
    if (data.all)
      await query(
        "update execution_project_notifications set read_at=coalesce(read_at,now()) where user_id=$1",
        [actor.id],
      );
    else if (data.id)
      await query(
        "update execution_project_notifications set read_at=coalesce(read_at,now()) where id=$1 and user_id=$2",
        [data.id, actor.id],
      );
    return { ok: true };
  });

export const getProjectFinancialReport = createServerFn({
  method: "GET",
}).handler(async () => {
  await requirePermission("projects.read");
  return (
    await query<ProjectFinancialSummary>(
      `select p.id,p.code,p.name,coalesce(c.trade_name,c.legal_name) as client_name,p.status,coalesce(p.budget,0)::text as budget,p.planned_hours::text,coalesce(sum(l.hours) filter(where l.approval_status='approved'),0)::text as approved_hours,coalesce(sum(l.hours) filter(where l.approval_status='approved' and l.billable),0)::text as billable_hours,(coalesce(sum(l.hours) filter(where l.approval_status='approved'),0)*p.hourly_cost)::text as actual_cost,(case when p.billing_model='fixed' then coalesce(p.budget,0) when p.billing_model='hourly' then coalesce(sum(l.hours) filter(where l.approval_status='approved' and l.billable),0)*p.hourly_rate else 0 end)::text as billable_value,((case when p.billing_model='fixed' then coalesce(p.budget,0) when p.billing_model='hourly' then coalesce(sum(l.hours) filter(where l.approval_status='approved' and l.billable),0)*p.hourly_rate else 0 end)-coalesce(sum(l.hours) filter(where l.approval_status='approved'),0)*p.hourly_cost)::text as margin,case when coalesce(p.budget,0)>0 then round(((coalesce(sum(l.hours) filter(where l.approval_status='approved'),0)*p.hourly_cost)/p.budget*100))::int else 0 end as budget_consumed from execution_projects p left join clients c on c.id=p.client_id left join execution_time_logs l on l.project_id=p.id where p.archived_at is null group by p.id,c.trade_name,c.legal_name order by p.updated_at desc`,
    )
  ).rows;
});

export const getProjectCreationOptions = createServerFn({
  method: "GET",
}).handler(async () => {
  await requirePermission("projects.write");
  const [clients, products, users] = await Promise.all([
    query<{ id: string; name: string }>(
      "select id,coalesce(trade_name,legal_name) as name from clients where archived_at is null order by name",
    ),
    query<{ id: string; code: string; name: string; has_template: boolean }>(
      `select p.id,p.code,p.name,exists(select 1 from portfolio_product_execution_templates e where e.product_id=p.id and e.status<>'inactive') as has_template from portfolio_products p where p.archived_at is null order by p.code`,
    ),
    query<{ id: string; name: string }>(
      "select id,name from users where status='active' and deactivated_at is null order by name",
    ),
  ]);
  return { clients: clients.rows, products: products.rows, users: users.rows };
});

export const getProjectCalendar = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    const [tasks, projects] = await Promise.all([
      query<{
        id: string;
        project_id: string;
        project_code: string;
        project_name: string;
        code: string;
        name: string;
        status: string;
        priority: string;
        start_date: string | null;
        due_date: string | null;
        assignee_name: string | null;
      }>(
        `select t.id,t.project_id,p.code as project_code,p.name as project_name,t.code,t.name,t.status,t.priority,t.start_date,t.due_date,u.name as assignee_name from execution_project_tasks t join execution_projects p on p.id=t.project_id and p.archived_at is null left join users u on u.id=t.assignee_user_id where t.status not in ('cancelled') and (t.start_date is not null or t.due_date is not null) order by coalesce(t.due_date,t.start_date),t.sequence`,
      ),
      query<{
        id: string;
        code: string;
        name: string;
        start_date: string | null;
        due_date: string | null;
        status: string;
        owner_name: string | null;
      }>(
        `select p.id,p.code,p.name,p.start_date,p.due_date,p.status,u.name as owner_name from execution_projects p left join users u on u.id=p.owner_user_id where p.archived_at is null and (p.start_date is not null or p.due_date is not null) order by coalesce(p.due_date,p.start_date)`,
      ),
    ]);
    return { tasks: tasks.rows, projects: projects.rows };
  },
);

export const getResourceCapacity = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    return (
      await query<{
        id: string;
        name: string;
        email: string;
        active_projects: number;
        open_tasks: number;
        blocked_tasks: number;
        planned_hours: string;
        logged_hours: string;
        overdue_tasks: number;
      }>(`
    select u.id,u.name,u.email::text,count(distinct t.project_id) filter(where p.status in ('planning','active'))::int as active_projects,
      count(distinct t.id) filter(where t.status not in ('done','cancelled'))::int as open_tasks,
      count(distinct t.id) filter(where t.status='blocked')::int as blocked_tasks,
      coalesce((select sum(t2.planned_hours) from execution_project_tasks t2 join execution_projects p2 on p2.id=t2.project_id and p2.archived_at is null where t2.assignee_user_id=u.id and t2.status not in ('done','cancelled')),0)::text as planned_hours,
      coalesce((select sum(l.hours) from execution_time_logs l where l.user_id=u.id and l.work_date>=date_trunc('month',current_date)::date),0)::text as logged_hours,
      count(distinct t.id) filter(where t.due_date<current_date and t.status not in ('done','cancelled'))::int as overdue_tasks
    from users u left join execution_project_tasks t on t.assignee_user_id=u.id left join execution_projects p on p.id=t.project_id and p.archived_at is null
    where u.status='active' and u.deactivated_at is null group by u.id order by open_tasks desc,u.name
  `)
    ).rows;
  },
);

export const listProjectTimesheets = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    return (
      await query<{
        id: string;
        project_id: string;
        project_code: string;
        project_name: string;
        task_id: string | null;
        task_code: string | null;
        task_name: string | null;
        user_id: string;
        user_name: string;
        work_date: string;
        hours: string;
        description: string;
        billable: boolean;
        approval_status: "pending" | "approved" | "rejected";
        created_at: string;
      }>(`
    select l.id,l.project_id,p.code as project_code,p.name as project_name,l.task_id,t.code as task_code,t.name as task_name,l.user_id,u.name as user_name,l.work_date,l.hours::text,l.description,l.billable,l.approval_status,l.created_at
    from execution_time_logs l join execution_projects p on p.id=l.project_id join users u on u.id=l.user_id left join execution_project_tasks t on t.id=l.task_id
    where p.archived_at is null order by case l.approval_status when 'pending' then 1 else 2 end,l.work_date desc,l.created_at desc
  `)
    ).rows;
  },
);

export const reviewTimeLog = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid, status: z.enum(["approved", "rejected"]) }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const log = (
        await client.query<{
          project_id: string;
          task_id: string | null;
          hours: string;
        }>(
          "select project_id,task_id,hours::text from execution_time_logs where id=$1 for update",
          [data.id],
        )
      ).rows[0];
      if (!log) throw new Error("NOT_FOUND");
      await client.query(
        "update execution_time_logs set approval_status=$1 where id=$2",
        [data.status, data.id],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'time.reviewed',$4::jsonb)`,
        [
          log.project_id,
          log.task_id,
          actor.id,
          JSON.stringify({
            time_log_id: data.id,
            status: data.status,
            hours: log.hours,
          }),
        ],
      );
      return { ok: true };
    });
  });

export const createExecutionProject = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().trim().min(2).max(240),
      description: z.string().trim().max(4000).default(""),
      clientId: uuid.optional(),
      productId: uuid,
      ownerUserId: uuid.optional(),
      startDate: z.string().date().optional(),
      dueDate: z.string().date().optional(),
      priority: priority.default("medium"),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const template = (
        await client.query<{
          id: string;
          content: {
            overview: Record<string, string>;
            phases: Array<{
              code: string;
              name: string;
              fields: Record<string, string>;
            }>;
            tasks: Array<{
              code: string;
              name: string;
              fields: Record<string, string>;
            }>;
          };
        }>(
          `
      select id,content from portfolio_product_execution_templates where product_id=$1 and status<>'inactive' order by created_at desc limit 1
    `,
          [data.productId],
        )
      ).rows[0];
      if (!template) throw new Error("EXECUTION_TEMPLATE_REQUIRED");
      const next = (
        await client.query<{ value: number }>(
          "select coalesce(max((substring(code from '[0-9]+$'))::int),0)+1 as value from execution_projects where code ~ '^PRJ-[0-9]+$'",
        )
      ).rows[0].value;
      const code = `PRJ-${String(next).padStart(4, "0")}`;
      const plannedHours = template.content.tasks.reduce(
        (sum, task) =>
          sum + numberFrom(task.fields["Horas internas estimadas"]),
        0,
      );
      const saved = (
        await client.query<{ id: string }>(
          `insert into execution_projects(code,name,description,client_id,product_id,template_version_id,owner_user_id,status,priority,start_date,due_date,planned_hours,created_by)
      values($1,$2,$3,$4,$5,$6,$7,'planning',$8,$9,$10,$11,$12) returning id`,
          [
            code,
            data.name,
            data.description,
            data.clientId ?? null,
            data.productId,
            template.id,
            data.ownerUserId ?? actor.id,
            data.priority,
            data.startDate ?? null,
            data.dueDate ?? null,
            plannedHours,
            actor.id,
          ],
        )
      ).rows[0];
      await client.query(
        `insert into execution_project_members(project_id,user_id,role,allocation_percent) values($1,$2,'owner',100) on conflict do nothing`,
        [saved.id, data.ownerUserId ?? actor.id],
      );
      const phaseIds = new Map<string, string>();
      for (const [index, phase] of template.content.phases.entries()) {
        const row = (
          await client.query<{ id: string }>(
            `insert into execution_project_phases(project_id,code,name,description,sequence,acceptance_criteria) values($1,$2,$3,$4,$5,$6) returning id`,
            [
              saved.id,
              phase.code,
              phase.name,
              phase.fields["Objetivo"] ?? "",
              index + 1,
              phase.fields["Critério de saída / marco"] ?? null,
            ],
          )
        ).rows[0];
        phaseIds.set(normalizePhase(phase.code), row.id);
      }
      for (const [index, task] of template.content.tasks.entries()) {
        const fields = task.fields;
        const phase = normalizePhase(fields["Fase à qual pertence"] ?? "");
        await client.query(
          `insert into execution_project_tasks(project_id,phase_id,code,name,description,instructions,planned_hours,evidence_required,acceptance_criteria,sequence,template_fields)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)`,
          [
            saved.id,
            phaseIds.get(phase) ?? null,
            task.code,
            task.name,
            fields["Descrição da tarefa"] ?? "",
            fields["Como fazer - passo a passo"] ?? "",
            numberFrom(fields["Horas internas estimadas"]),
            fields["Evidência de execução"] ?? null,
            fields["Critério de aceite / qualidade"] ?? null,
            index + 1,
            JSON.stringify(fields),
          ],
        );
      }
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details) values($1,$2,'project.created',$3::jsonb)`,
        [
          saved.id,
          actor.id,
          JSON.stringify({
            code,
            template_version_id: template.id,
            tasks: template.content.tasks.length,
          }),
        ],
      );
      return { id: saved.id, code };
    });
  });

export const getExecutionProject = createServerFn({ method: "GET" })
  .validator(z.object({ id: uuid }))
  .handler(async ({ data }) => {
    await requirePermission("projects.read");
    const project = (
      await query<
        ExecutionProjectSummary & {
          client_id: string | null;
          product_id: string | null;
          owner_user_id: string | null;
          visibility: string;
        }
      >(
        `
    select p.*,coalesce(c.trade_name,c.legal_name) as client_name,pp.name as product_name,u.name as owner_name,
      coalesce((select sum(hours) from execution_time_logs where project_id=p.id),0)::text as actual_hours,
      (coalesce((select sum(hours) from execution_time_logs where project_id=p.id and approval_status='approved'),0)*p.hourly_cost)::text as actual_cost,
      (case when p.billing_model='fixed' then coalesce(p.budget,0) when p.billing_model='hourly' then coalesce((select sum(hours) from execution_time_logs where project_id=p.id and approval_status='approved' and billable),0)*p.hourly_rate else 0 end)::text as billable_value,
      (select count(*) from execution_project_tasks where project_id=p.id)::int as tasks_total,
      (select count(*) from execution_project_tasks where project_id=p.id and status='done')::int as tasks_done,
      (select count(*) from execution_project_tasks where project_id=p.id and status='blocked')::int as tasks_blocked
    from execution_projects p left join clients c on c.id=p.client_id left join portfolio_products pp on pp.id=p.product_id left join users u on u.id=p.owner_user_id
    where p.id=$1 and p.archived_at is null`,
        [data.id],
      )
    ).rows[0];
    if (!project) throw new Error("NOT_FOUND");
    const phases = (
      await query<Omit<ExecutionPhase, "tasks">>(
        "select * from execution_project_phases where project_id=$1 order by sequence",
        [data.id],
      )
    ).rows;
    const tasks = (
      await query<ExecutionTask>(
        `select t.*,a.name as assignee_name,r.name as reviewer_name,coalesce(sum(l.hours),0)::text as actual_hours
    from execution_project_tasks t left join users a on a.id=t.assignee_user_id left join users r on r.id=t.reviewer_user_id left join execution_time_logs l on l.task_id=t.id
    where t.project_id=$1 group by t.id,a.name,r.name order by t.sequence`,
        [data.id],
      )
    ).rows;
    const [
      comments,
      timeLogs,
      dependencies,
      activity,
      issues,
      documents,
      checklist,
      members,
      automationRules,
      baselines,
    ] = await Promise.all([
      query<TaskComment>(
        `select c.id,c.task_id,c.body,c.created_at,u.name as author_name from execution_task_comments c left join users u on u.id=c.author_user_id join execution_project_tasks t on t.id=c.task_id where t.project_id=$1 order by c.created_at desc`,
        [data.id],
      ),
      query<TimeLog>(
        `select l.id,l.task_id,l.work_date,l.hours::text,l.description,l.approval_status,u.name as user_name from execution_time_logs l join users u on u.id=l.user_id where l.project_id=$1 order by l.work_date desc,l.created_at desc`,
        [data.id],
      ),
      query<TaskDependency>(
        `select d.*,p.code as predecessor_code,p.name as predecessor_name,s.code as successor_code,s.name as successor_name from execution_task_dependencies d join execution_project_tasks p on p.id=d.predecessor_task_id join execution_project_tasks s on s.id=d.successor_task_id where p.project_id=$1 order by p.sequence,s.sequence`,
        [data.id],
      ),
      query<ProjectActivity>(
        `select a.id::text,a.task_id,a.action,a.details,a.created_at,u.name as actor_name,t.name as task_name from execution_project_activity a left join users u on u.id=a.actor_user_id left join execution_project_tasks t on t.id=a.task_id where a.project_id=$1 order by a.created_at desc limit 100`,
        [data.id],
      ),
      issueQuery(
        "where i.project_id=$1 order by case i.status when 'open' then 1 when 'in_progress' then 2 else 3 end,case i.severity when 'critical' then 1 when 'high' then 2 else 3 end,i.created_at desc",
        [data.id],
      ),
      query<ProjectDocument>(
        `select d.id,d.project_id,d.task_id,d.issue_id,d.name,d.mime_type,d.size_bytes,d.category,d.visibility,d.version,d.description,d.created_at,d.approval_status,d.reviewed_at,d.review_note,u.name as uploader_name,rv.name as reviewer_name,t.code as task_code,t.name as task_name from execution_project_documents d left join users u on u.id=d.uploaded_by left join users rv on rv.id=d.reviewed_by left join execution_project_tasks t on t.id=d.task_id where d.project_id=$1 order by d.created_at desc`,
        [data.id],
      ),
      query<TaskChecklistItem>(
        `select i.id,i.task_id,i.title,i.completed,i.sequence,i.completed_at,u.name as completed_by_name from execution_task_checklist_items i left join users u on u.id=i.completed_by where i.task_id=any(select id from execution_project_tasks where project_id=$1) order by i.task_id,i.sequence`,
        [data.id],
      ),
      query<ProjectMember>(
        `select m.project_id,m.user_id,u.name,u.email::text,m.role,m.allocation_percent,m.joined_at from execution_project_members m join users u on u.id=m.user_id where m.project_id=$1 order by case m.role when 'owner' then 1 when 'manager' then 2 when 'reviewer' then 3 else 4 end,u.name`,
        [data.id],
      ),
      query<ProjectAutomationRule>(
        `select id,project_id,name,trigger_type,condition_value,action_type,action_value,enabled,created_at from execution_project_automation_rules where project_id=$1 order by created_at`,
        [data.id],
      ),
      query<ProjectBaseline>(
        `select b.id,b.project_id,b.name,b.snapshot,b.created_at,u.name as creator_name from execution_project_baselines b left join users u on u.id=b.created_by where b.project_id=$1 order by b.created_at desc`,
        [data.id],
      ),
    ]);
    const ungrouped = tasks.filter((task) => !task.phase_id);
    return {
      project,
      phases: phases.map((phase) => ({
        ...phase,
        tasks: tasks.filter((task) => task.phase_id === phase.id),
      })),
      ungrouped,
      comments: comments.rows,
      timeLogs: timeLogs.rows,
      dependencies: dependencies.rows,
      activity: activity.rows,
      issues: issues.rows,
      documents: documents.rows,
      checklist: checklist.rows,
      members: members.rows,
      automationRules: automationRules.rows,
      baselines: baselines.rows,
    };
  });

export const listProjectIssues = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    return (
      await issueQuery(
        "where p.archived_at is null order by case i.status when 'open' then 1 when 'in_progress' then 2 else 3 end,case i.severity when 'critical' then 1 when 'high' then 2 else 3 end,i.created_at desc",
        [],
      )
    ).rows;
  },
);

export const createProjectIssue = createServerFn({ method: "POST" })
  .validator(
    z.object({
      projectId: uuid,
      taskId: uuid.nullable().optional(),
      title: z.string().trim().min(2).max(240),
      description: z.string().trim().max(6000).default(""),
      severity: priority.default("medium"),
      category: z
        .enum([
          "impediment",
          "risk",
          "quality",
          "scope",
          "client",
          "technical",
          "other",
        ])
        .default("impediment"),
      ownerUserId: uuid.nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      if (data.taskId) {
        const task = (
          await client.query<{ project_id: string }>(
            "select project_id from execution_project_tasks where id=$1",
            [data.taskId],
          )
        ).rows[0];
        if (!task || task.project_id !== data.projectId)
          throw new Error("INVALID_TASK");
      }
      const next = (
        await client.query<{ value: number }>(
          "select coalesce(max((substring(code from '[0-9]+$'))::int),0)+1 as value from execution_project_issues where project_id=$1",
          [data.projectId],
        )
      ).rows[0].value;
      const code = `ISS-${String(next).padStart(3, "0")}`;
      const saved = (
        await client.query<{ id: string }>(
          `insert into execution_project_issues(project_id,task_id,code,title,description,severity,category,owner_user_id,reporter_user_id,due_date) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
          [
            data.projectId,
            data.taskId ?? null,
            code,
            data.title,
            data.description,
            data.severity,
            data.category,
            data.ownerUserId ?? null,
            actor.id,
            data.dueDate ?? null,
          ],
        )
      ).rows[0];
      if (data.taskId)
        await client.query(
          "update execution_project_tasks set status='blocked',updated_at=now() where id=$1 and status not in ('done','cancelled')",
          [data.taskId],
        );
      await client.query(
        "update execution_projects set health=case when $2='critical' then 'critical' else 'at_risk' end,updated_at=now() where id=$1",
        [data.projectId, data.severity],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'issue.created',$4::jsonb)`,
        [
          data.projectId,
          data.taskId ?? null,
          actor.id,
          JSON.stringify({
            issue_id: saved.id,
            code,
            title: data.title,
            severity: data.severity,
          }),
        ],
      );
      return { id: saved.id, code };
    });
  });

export const updateProjectIssue = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid,
      status: z
        .enum(["open", "in_progress", "resolved", "closed", "cancelled"])
        .optional(),
      severity: priority.optional(),
      ownerUserId: uuid.nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      resolution: z.string().trim().max(6000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const issue = (
        await client.query<{ project_id: string; task_id: string | null }>(
          "select project_id,task_id from execution_project_issues where id=$1 for update",
          [data.id],
        )
      ).rows[0];
      if (!issue) throw new Error("NOT_FOUND");
      await client.query(
        `update execution_project_issues set status=coalesce($1,status),severity=coalesce($2,severity),owner_user_id=case when $3 then $4 else owner_user_id end,due_date=case when $5 then $6 else due_date end,resolution=coalesce($7,resolution),resolved_at=case when $1 in ('resolved','closed') then now() when $1 in ('open','in_progress') then null else resolved_at end,updated_at=now() where id=$8`,
        [
          data.status ?? null,
          data.severity ?? null,
          "ownerUserId" in data,
          data.ownerUserId ?? null,
          "dueDate" in data,
          data.dueDate ?? null,
          data.resolution ?? null,
          data.id,
        ],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'issue.updated',$4::jsonb)`,
        [issue.project_id, issue.task_id, actor.id, JSON.stringify(data)],
      );
      return { ok: true };
    });
  });

export const uploadProjectDocument = createServerFn({ method: "POST" })
  .validator(
    z.object({
      projectId: uuid,
      taskId: uuid.nullable().optional(),
      issueId: uuid.nullable().optional(),
      name: z.string().trim().min(1).max(255),
      mimeType: z.string().trim().max(160).default("application/octet-stream"),
      base64: z.string().min(1),
      category: z
        .enum([
          "document",
          "evidence",
          "deliverable",
          "meeting",
          "approval",
          "other",
        ])
        .default("document"),
      visibility: z.enum(["internal", "client"]).default("internal"),
      description: z.string().trim().max(2000).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    const bytes = Buffer.from(data.base64, "base64");
    if (bytes.length > 10 * 1024 * 1024) throw new Error("FILE_TOO_LARGE");
    return transaction(async (client) => {
      const version = (
        await client.query<{ value: number }>(
          "select coalesce(max(version),0)+1 as value from execution_project_documents where project_id=$1 and lower(name)=lower($2)",
          [data.projectId, data.name],
        )
      ).rows[0].value;
      const saved = (
        await client.query<{ id: string }>(
          `insert into execution_project_documents(project_id,task_id,issue_id,name,mime_type,size_bytes,data,category,visibility,version,description,uploaded_by,approval_status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
          [
            data.projectId,
            data.taskId ?? null,
            data.issueId ?? null,
            data.name,
            data.mimeType,
            bytes.length,
            bytes,
            data.category,
            data.visibility,
            version,
            data.description,
            actor.id,
            ["deliverable", "approval"].includes(data.category)
              ? "pending"
              : "not_required",
          ],
        )
      ).rows[0];
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'document.uploaded',$4::jsonb)`,
        [
          data.projectId,
          data.taskId ?? null,
          actor.id,
          JSON.stringify({
            document_id: saved.id,
            name: data.name,
            category: data.category,
            version,
          }),
        ],
      );
      return { id: saved.id, version };
    });
  });

export const downloadProjectDocument = createServerFn({ method: "GET" })
  .validator(z.object({ id: uuid }))
  .handler(async ({ data }) => {
    await requirePermission("projects.read");
    const row = (
      await query<{ name: string; mime_type: string; data: Buffer }>(
        "select name,mime_type,data from execution_project_documents where id=$1",
        [data.id],
      )
    ).rows[0];
    if (!row) throw new Error("NOT_FOUND");
    return {
      name: row.name,
      mimeType: row.mime_type,
      base64: row.data.toString("base64"),
    };
  });

export const reviewProjectDocument = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid,
      status: z.enum(["approved", "rejected"]),
      note: z.string().trim().max(2000).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const doc = (
        await client.query<{
          project_id: string;
          task_id: string | null;
          name: string;
        }>(
          "select project_id,task_id,name from execution_project_documents where id=$1 for update",
          [data.id],
        )
      ).rows[0];
      if (!doc) throw new Error("NOT_FOUND");
      await client.query(
        "update execution_project_documents set approval_status=$1,reviewed_by=$2,reviewed_at=now(),review_note=$3 where id=$4",
        [data.status, actor.id, data.note, data.id],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'document.reviewed',$4::jsonb)`,
        [
          doc.project_id,
          doc.task_id,
          actor.id,
          JSON.stringify({
            document_id: data.id,
            name: doc.name,
            status: data.status,
            note: data.note,
          }),
        ],
      );
      return { ok: true };
    });
  });

export const upsertProjectMember = createServerFn({ method: "POST" })
  .validator(
    z.object({
      projectId: uuid,
      userId: uuid,
      role: z.enum(["owner", "manager", "member", "reviewer", "viewer"]),
      allocationPercent: z.number().int().min(0).max(100).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      await client.query(
        `insert into execution_project_members(project_id,user_id,role,allocation_percent) values($1,$2,$3,$4) on conflict(project_id,user_id) do update set role=excluded.role,allocation_percent=excluded.allocation_percent`,
        [
          data.projectId,
          data.userId,
          data.role,
          data.allocationPercent ?? null,
        ],
      );
      if (data.role === "owner")
        await client.query(
          "update execution_projects set owner_user_id=$1,updated_at=now() where id=$2",
          [data.userId, data.projectId],
        );
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details) values($1,$2,'member.updated',$3::jsonb)`,
        [
          data.projectId,
          actor.id,
          JSON.stringify({
            user_id: data.userId,
            role: data.role,
            allocation_percent: data.allocationPercent ?? null,
          }),
        ],
      );
      return { ok: true };
    });
  });

export const removeProjectMember = createServerFn({ method: "POST" })
  .validator(z.object({ projectId: uuid, userId: uuid }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const project = (
        await client.query<{ owner_user_id: string | null }>(
          "select owner_user_id from execution_projects where id=$1",
          [data.projectId],
        )
      ).rows[0];
      if (!project) throw new Error("NOT_FOUND");
      if (project.owner_user_id === data.userId)
        throw new Error("OWNER_CANNOT_BE_REMOVED");
      await client.query(
        "delete from execution_project_members where project_id=$1 and user_id=$2",
        [data.projectId, data.userId],
      );
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details) values($1,$2,'member.removed',$3::jsonb)`,
        [data.projectId, actor.id, JSON.stringify({ user_id: data.userId })],
      );
      return { ok: true };
    });
  });

export const saveProjectAutomationRule = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid.optional(),
      projectId: uuid,
      name: z.string().trim().min(2).max(160),
      conditionValue: taskStatus,
      actionType: z.enum([
        "set_project_health",
        "set_task_priority",
        "notify_owner",
      ]),
      actionValue: z.string().trim().max(80).nullable().optional(),
      enabled: z.boolean().default(true),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    if (
      data.actionType === "set_project_health" &&
      !["on_track", "attention", "at_risk", "blocked"].includes(
        data.actionValue ?? "",
      )
    )
      throw new Error("INVALID_ACTION_VALUE");
    if (
      data.actionType === "set_task_priority" &&
      !["low", "medium", "high", "critical"].includes(data.actionValue ?? "")
    )
      throw new Error("INVALID_ACTION_VALUE");
    const row = (
      await query<{ id: string }>(
        `insert into execution_project_automation_rules(id,project_id,name,trigger_type,condition_value,action_type,action_value,enabled,created_by) values(coalesce($1,gen_random_uuid()),$2,$3,'task_status_changed',$4,$5,$6,$7,$8) on conflict(id) do update set name=excluded.name,condition_value=excluded.condition_value,action_type=excluded.action_type,action_value=excluded.action_value,enabled=excluded.enabled,updated_at=now() returning id`,
        [
          data.id ?? null,
          data.projectId,
          data.name,
          data.conditionValue,
          data.actionType,
          data.actionValue ?? null,
          data.enabled,
          actor.id,
        ],
      )
    ).rows[0];
    return { id: row.id };
  });

export const deleteProjectAutomationRule = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid }))
  .handler(async ({ data }) => {
    await requirePermission("projects.write");
    await query("delete from execution_project_automation_rules where id=$1", [
      data.id,
    ]);
    return { ok: true };
  });

export const createProjectBaseline = createServerFn({ method: "POST" })
  .validator(
    z.object({ projectId: uuid, name: z.string().trim().min(2).max(160) }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const project = (
        await client.query<{
          start_date: string | null;
          due_date: string | null;
          planned_hours: string;
          progress: number;
        }>(
          "select start_date::text,due_date::text,planned_hours::text,progress from execution_projects where id=$1",
          [data.projectId],
        )
      ).rows[0];
      if (!project) throw new Error("NOT_FOUND");
      const tasks = (
        await client.query<{
          id: string;
          code: string;
          name: string;
          start_date: string | null;
          due_date: string | null;
          planned_hours: string;
          progress: number;
        }>(
          "select id,code,name,start_date::text,due_date::text,planned_hours::text,progress from execution_project_tasks where project_id=$1 order by sequence",
          [data.projectId],
        )
      ).rows;
      const saved = (
        await client.query<{ id: string }>(
          "insert into execution_project_baselines(project_id,name,snapshot,created_by) values($1,$2,$3::jsonb,$4) returning id",
          [
            data.projectId,
            data.name,
            JSON.stringify({ project, tasks }),
            actor.id,
          ],
        )
      ).rows[0];
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details) values($1,$2,'baseline.created',$3::jsonb)`,
        [
          data.projectId,
          actor.id,
          JSON.stringify({
            baseline_id: saved.id,
            name: data.name,
            tasks: tasks.length,
          }),
        ],
      );
      return { id: saved.id };
    });
  });

export const deleteProjectBaseline = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid }))
  .handler(async ({ data }) => {
    await requirePermission("projects.write");
    await query("delete from execution_project_baselines where id=$1", [
      data.id,
    ]);
    return { ok: true };
  });

export const updateExecutionProject = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid,
      name: z.string().trim().min(2).max(240).optional(),
      description: z.string().trim().max(4000).optional(),
      status: projectStatus.optional(),
      health: z
        .enum(["on_track", "attention", "at_risk", "blocked"])
        .optional(),
      priority: priority.optional(),
      ownerUserId: uuid.nullable().optional(),
      startDate: z.string().date().nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      budget: z.number().min(0).nullable().optional(),
      billingModel: z.enum(["fixed", "hourly", "internal"]).optional(),
      hourlyRate: z.number().min(0).optional(),
      hourlyCost: z.number().min(0).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const current = (
        await client.query<{ id: string }>(
          "select id from execution_projects where id=$1 for update",
          [data.id],
        )
      ).rows[0];
      if (!current) throw new Error("NOT_FOUND");
      await client.query(
        `update execution_projects set name=coalesce($1,name),description=coalesce($2,description),status=coalesce($3,status),health=coalesce($4,health),priority=coalesce($5,priority),owner_user_id=case when $6 then $7 else owner_user_id end,start_date=case when $8 then $9 else start_date end,due_date=case when $10 then $11 else due_date end,budget=case when $12 then $13 else budget end,billing_model=coalesce($14,billing_model),hourly_rate=coalesce($15,hourly_rate),hourly_cost=coalesce($16,hourly_cost),updated_at=now() where id=$17`,
        [
          data.name ?? null,
          data.description ?? null,
          data.status ?? null,
          data.health ?? null,
          data.priority ?? null,
          "ownerUserId" in data,
          data.ownerUserId ?? null,
          "startDate" in data,
          data.startDate ?? null,
          "dueDate" in data,
          data.dueDate ?? null,
          "budget" in data,
          data.budget ?? null,
          data.billingModel ?? null,
          data.hourlyRate ?? null,
          data.hourlyCost ?? null,
          data.id,
        ],
      );
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details) values($1,$2,'project.updated',$3::jsonb)`,
        [data.id, actor.id, JSON.stringify(data)],
      );
      return { ok: true };
    });
  });

export const createProjectPhase = createServerFn({ method: "POST" })
  .validator(
    z.object({
      projectId: uuid,
      name: z.string().trim().min(2).max(240),
      description: z.string().trim().max(2000).default(""),
      startDate: z.string().date().nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      acceptanceCriteria: z.string().trim().max(4000).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      await client.query(
        "select id from execution_projects where id=$1 for update",
        [data.projectId],
      );
      const sequence = (
        await client.query<{ value: number }>(
          "select coalesce(max(sequence),0)+1 as value from execution_project_phases where project_id=$1",
          [data.projectId],
        )
      ).rows[0].value;
      const code = `PH-${String(sequence).padStart(2, "0")}`;
      const saved = (
        await client.query<{ id: string }>(
          `insert into execution_project_phases(project_id,code,name,description,sequence,start_date,due_date,acceptance_criteria) values($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
          [
            data.projectId,
            code,
            data.name,
            data.description,
            sequence,
            data.startDate ?? null,
            data.dueDate ?? null,
            data.acceptanceCriteria ?? null,
          ],
        )
      ).rows[0];
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details) values($1,$2,'phase.created',$3::jsonb)`,
        [
          data.projectId,
          actor.id,
          JSON.stringify({ phase_id: saved.id, code, name: data.name }),
        ],
      );
      return { id: saved.id, code };
    });
  });

export const createProjectTask = createServerFn({ method: "POST" })
  .validator(
    z.object({
      projectId: uuid,
      phaseId: uuid.nullable().optional(),
      parentTaskId: uuid.nullable().optional(),
      name: z.string().trim().min(2).max(240),
      description: z.string().trim().max(6000).default(""),
      instructions: z.string().trim().max(10000).default(""),
      priority: priority.default("medium"),
      assigneeUserId: uuid.nullable().optional(),
      reviewerUserId: uuid.nullable().optional(),
      startDate: z.string().date().nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      plannedHours: z.number().min(0).max(100000).default(0),
      acceptanceCriteria: z.string().trim().max(4000).nullable().optional(),
      evidenceRequired: z.string().trim().max(2000).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      await client.query(
        "select id from execution_projects where id=$1 for update",
        [data.projectId],
      );
      if (data.phaseId) {
        const phase = (
          await client.query<{ project_id: string }>(
            "select project_id from execution_project_phases where id=$1",
            [data.phaseId],
          )
        ).rows[0];
        if (!phase || phase.project_id !== data.projectId)
          throw new Error("INVALID_PHASE");
      }
      if (data.parentTaskId) {
        const parent = (
          await client.query<{ project_id: string }>(
            "select project_id from execution_project_tasks where id=$1",
            [data.parentTaskId],
          )
        ).rows[0];
        if (!parent || parent.project_id !== data.projectId)
          throw new Error("INVALID_PARENT");
      }
      const sequence = (
        await client.query<{ value: number }>(
          "select coalesce(max(sequence),0)+1 as value from execution_project_tasks where project_id=$1",
          [data.projectId],
        )
      ).rows[0].value;
      const code = `TASK-${String(sequence).padStart(3, "0")}`;
      const saved = (
        await client.query<{ id: string }>(
          `insert into execution_project_tasks(project_id,phase_id,parent_task_id,code,name,description,instructions,priority,assignee_user_id,reviewer_user_id,start_date,due_date,planned_hours,acceptance_criteria,evidence_required,sequence) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning id`,
          [
            data.projectId,
            data.phaseId ?? null,
            data.parentTaskId ?? null,
            code,
            data.name,
            data.description,
            data.instructions,
            data.priority,
            data.assigneeUserId ?? null,
            data.reviewerUserId ?? null,
            data.startDate ?? null,
            data.dueDate ?? null,
            data.plannedHours,
            data.acceptanceCriteria ?? null,
            data.evidenceRequired ?? null,
            sequence,
          ],
        )
      ).rows[0];
      await client.query(
        "update execution_projects set planned_hours=planned_hours+$1,updated_at=now() where id=$2",
        [data.plannedHours, data.projectId],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'task.created',$4::jsonb)`,
        [
          data.projectId,
          saved.id,
          actor.id,
          JSON.stringify({
            code,
            name: data.name,
            parent_task_id: data.parentTaskId ?? null,
          }),
        ],
      );
      return { id: saved.id, code };
    });
  });

export const addTaskChecklistItem = createServerFn({ method: "POST" })
  .validator(
    z.object({ taskId: uuid, title: z.string().trim().min(1).max(500) }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const task = (
        await client.query<{ project_id: string }>(
          "select project_id from execution_project_tasks where id=$1",
          [data.taskId],
        )
      ).rows[0];
      if (!task) throw new Error("NOT_FOUND");
      const sequence = (
        await client.query<{ value: number }>(
          "select coalesce(max(sequence),0)+1 as value from execution_task_checklist_items where task_id=$1",
          [data.taskId],
        )
      ).rows[0].value;
      const saved = (
        await client.query<{ id: string }>(
          "insert into execution_task_checklist_items(task_id,title,sequence) values($1,$2,$3) returning id",
          [data.taskId, data.title, sequence],
        )
      ).rows[0];
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'checklist.added',$4::jsonb)`,
        [
          task.project_id,
          data.taskId,
          actor.id,
          JSON.stringify({ item_id: saved.id, title: data.title }),
        ],
      );
      return { id: saved.id };
    });
  });

export const toggleTaskChecklistItem = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid, completed: z.boolean() }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const item = (
        await client.query<{ task_id: string; project_id: string }>(
          "select i.task_id,t.project_id from execution_task_checklist_items i join execution_project_tasks t on t.id=i.task_id where i.id=$1",
          [data.id],
        )
      ).rows[0];
      if (!item) throw new Error("NOT_FOUND");
      await client.query(
        "update execution_task_checklist_items set completed=$1,completed_by=case when $1 then $2 else null end,completed_at=case when $1 then now() else null end where id=$3",
        [data.completed, actor.id, data.id],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'checklist.updated',$4::jsonb)`,
        [
          item.project_id,
          item.task_id,
          actor.id,
          JSON.stringify({ item_id: data.id, completed: data.completed }),
        ],
      );
      return { ok: true };
    });
  });

export const editProjectTaskDetails = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid,
      phaseId: uuid.nullable().optional(),
      parentTaskId: uuid.nullable().optional(),
      name: z.string().trim().min(2).max(240),
      description: z.string().trim().max(6000).default(""),
      instructions: z.string().trim().max(10000).default(""),
      priority: priority,
      assigneeUserId: uuid.nullable().optional(),
      reviewerUserId: uuid.nullable().optional(),
      startDate: z.string().date().nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      plannedHours: z.number().min(0).max(100000),
      acceptanceCriteria: z.string().trim().max(4000).nullable().optional(),
      evidenceRequired: z.string().trim().max(2000).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const current = (
        await client.query<{ project_id: string; planned_hours: string }>(
          "select project_id,planned_hours::text from execution_project_tasks where id=$1 for update",
          [data.id],
        )
      ).rows[0];
      if (!current) throw new Error("NOT_FOUND");
      if (data.parentTaskId === data.id) throw new Error("INVALID_PARENT");
      await client.query(
        `update execution_project_tasks set phase_id=case when $1 then $2 else phase_id end,parent_task_id=case when $3 then $4 else parent_task_id end,name=$5,description=$6,instructions=$7,priority=$8,assignee_user_id=case when $9 then $10 else assignee_user_id end,reviewer_user_id=case when $11 then $12 else reviewer_user_id end,start_date=case when $13 then $14 else start_date end,due_date=case when $15 then $16 else due_date end,planned_hours=$17,acceptance_criteria=$18,evidence_required=$19,updated_at=now() where id=$20`,
        [
          "phaseId" in data,
          data.phaseId ?? null,
          "parentTaskId" in data,
          data.parentTaskId ?? null,
          data.name,
          data.description,
          data.instructions,
          data.priority,
          "assigneeUserId" in data,
          data.assigneeUserId ?? null,
          "reviewerUserId" in data,
          data.reviewerUserId ?? null,
          "startDate" in data,
          data.startDate ?? null,
          "dueDate" in data,
          data.dueDate ?? null,
          data.plannedHours,
          data.acceptanceCriteria ?? null,
          data.evidenceRequired ?? null,
          data.id,
        ],
      );
      await client.query(
        "update execution_projects set planned_hours=greatest(0,planned_hours+$1-$2),updated_at=now() where id=$3",
        [data.plannedHours, Number(current.planned_hours), current.project_id],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'task.details_updated',$4::jsonb)`,
        [
          current.project_id,
          data.id,
          actor.id,
          JSON.stringify({ name: data.name, planned_hours: data.plannedHours }),
        ],
      );
      return { ok: true };
    });
  });

export const updateExecutionTask = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid,
      status: taskStatus.optional(),
      assigneeUserId: uuid.nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      priority: priority.optional(),
      progress: z.number().int().min(0).max(100).optional(),
      evidenceUrl: z.string().trim().max(2000).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const current = (
        await client.query<{ project_id: string; status: string }>(
          "select project_id,status from execution_project_tasks where id=$1 for update",
          [data.id],
        )
      ).rows[0];
      if (!current) throw new Error("NOT_FOUND");
      const done = data.status === "done";
      const progress = done ? 100 : data.progress;
      await client.query(
        `update execution_project_tasks set status=coalesce($1,status),assignee_user_id=case when $2 then $3 else assignee_user_id end,due_date=case when $4 then $5 else due_date end,priority=coalesce($6,priority),progress=coalesce($7,progress),evidence_url=case when $8 then $9 else evidence_url end,completed_at=case when $1='done' then now() when $1 is not null then null else completed_at end,updated_at=now() where id=$10`,
        [
          data.status ?? null,
          "assigneeUserId" in data,
          data.assigneeUserId ?? null,
          "dueDate" in data,
          data.dueDate ?? null,
          data.priority ?? null,
          progress ?? null,
          "evidenceUrl" in data,
          data.evidenceUrl ?? null,
          data.id,
        ],
      );
      if (data.status)
        await runTaskAutomations(
          client,
          current.project_id,
          data.id,
          data.status,
        );
      await recalculate(client, current.project_id);
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'task.updated',$4::jsonb)`,
        [current.project_id, data.id, actor.id, JSON.stringify(data)],
      );
      return { ok: true };
    });
  });

export const addTaskComment = createServerFn({ method: "POST" })
  .validator(
    z.object({ taskId: uuid, body: z.string().trim().min(1).max(10000) }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const task = (
        await client.query<{ project_id: string }>(
          "select project_id from execution_project_tasks where id=$1",
          [data.taskId],
        )
      ).rows[0];
      if (!task) throw new Error("NOT_FOUND");
      await client.query(
        `insert into execution_task_comments(task_id,author_user_id,body) values($1,$2,$3)`,
        [data.taskId, actor.id, data.body],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'comment.added',$4::jsonb)`,
        [
          task.project_id,
          data.taskId,
          actor.id,
          JSON.stringify({ preview: data.body.slice(0, 120) }),
        ],
      );
      return { ok: true };
    });
  });
export const addTimeLog = createServerFn({ method: "POST" })
  .validator(
    z.object({
      projectId: uuid,
      taskId: uuid.optional(),
      workDate: z.string().date(),
      hours: z.number().positive().max(24),
      description: z.string().trim().max(2000).default(""),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      await client.query(
        `insert into execution_time_logs(project_id,task_id,user_id,work_date,hours,description) values($1,$2,$3,$4,$5,$6)`,
        [
          data.projectId,
          data.taskId ?? null,
          actor.id,
          data.workDate,
          data.hours,
          data.description,
        ],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'time.logged',$4::jsonb)`,
        [
          data.projectId,
          data.taskId ?? null,
          actor.id,
          JSON.stringify({ hours: data.hours, work_date: data.workDate }),
        ],
      );
      return { ok: true };
    });
  });

export const addTaskDependency = createServerFn({ method: "POST" })
  .validator(
    z.object({
      predecessorTaskId: uuid,
      successorTaskId: uuid,
      dependencyType: z
        .enum([
          "finish_to_start",
          "start_to_start",
          "finish_to_finish",
          "start_to_finish",
        ])
        .default("finish_to_start"),
      lagDays: z.number().int().min(-365).max(365).default(0),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    if (data.predecessorTaskId === data.successorTaskId)
      throw new Error("INVALID_DEPENDENCY");
    return transaction(async (client) => {
      const rows = await client.query<{ id: string; project_id: string }>(
        "select id,project_id from execution_project_tasks where id=any($1::uuid[])",
        [[data.predecessorTaskId, data.successorTaskId]],
      );
      if (
        rows.rowCount !== 2 ||
        rows.rows[0].project_id !== rows.rows[1].project_id
      )
        throw new Error("INVALID_DEPENDENCY");
      await client.query(
        `insert into execution_task_dependencies(predecessor_task_id,successor_task_id,dependency_type,lag_days) values($1,$2,$3,$4) on conflict(predecessor_task_id,successor_task_id) do update set dependency_type=excluded.dependency_type,lag_days=excluded.lag_days`,
        [
          data.predecessorTaskId,
          data.successorTaskId,
          data.dependencyType,
          data.lagDays,
        ],
      );
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'dependency.added',$4::jsonb)`,
        [
          rows.rows[0].project_id,
          data.successorTaskId,
          actor.id,
          JSON.stringify({
            predecessor_task_id: data.predecessorTaskId,
            type: data.dependencyType,
            lag_days: data.lagDays,
          }),
        ],
      );
      return { ok: true };
    });
  });

function issueQuery(suffix: string, params: unknown[]) {
  return query<ProjectIssue>(
    `select i.id,i.project_id,i.task_id,i.code,i.title,i.description,i.status,i.severity,i.category,i.owner_user_id,i.due_date,i.resolution,i.resolved_at,i.created_at,o.name as owner_name,r.name as reporter_name,t.code as task_code,t.name as task_name,p.code as project_code,p.name as project_name from execution_project_issues i join execution_projects p on p.id=i.project_id left join execution_project_tasks t on t.id=i.task_id left join users o on o.id=i.owner_user_id left join users r on r.id=i.reporter_user_id ${suffix}`,
    params,
  );
}

function normalizePhase(value: string) {
  const match = value.match(/^\s*(\d{1,2})/);
  return match
    ? String(Number(match[1])).padStart(2, "0")
    : value.trim().toLowerCase();
}
function numberFrom(value: string | undefined) {
  if (!value) return 0;
  const match = value.replace(",", ".").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}
async function recalculate(client: import("pg").PoolClient, projectId: string) {
  await client.query(
    `update execution_project_phases p set progress=coalesce((select round(avg(t.progress))::int from execution_project_tasks t where t.phase_id=p.id),0),updated_at=now() where p.project_id=$1`,
    [projectId],
  );
  await client.query(
    `update execution_projects p set progress=coalesce((select round(avg(t.progress))::int from execution_project_tasks t where t.project_id=p.id),0),updated_at=now() where p.id=$1`,
    [projectId],
  );
}

async function runTaskAutomations(
  client: import("pg").PoolClient,
  projectId: string,
  taskId: string,
  status: string,
) {
  const rules = (
    await client.query<ProjectAutomationRule>(
      "select * from execution_project_automation_rules where project_id=$1 and enabled and trigger_type='task_status_changed' and condition_value=$2",
      [projectId, status],
    )
  ).rows;
  for (const rule of rules) {
    if (rule.action_type === "set_project_health")
      await client.query(
        "update execution_projects set health=$1,updated_at=now() where id=$2",
        [rule.action_value, projectId],
      );
    if (rule.action_type === "set_task_priority")
      await client.query(
        "update execution_project_tasks set priority=$1,updated_at=now() where id=$2",
        [rule.action_value, taskId],
      );
    if (rule.action_type === "notify_owner")
      await client.query(
        `insert into execution_project_notifications(project_id,user_id,task_id,kind,title,message,dedupe_key) select p.id,p.owner_user_id,$2,'system',$3,t.code||' · '||t.name||' mudou para '||$4,'automation:'||$5::text||':'||$2::text||':'||$4 from execution_projects p join execution_project_tasks t on t.id=$2 where p.id=$1 and p.owner_user_id is not null on conflict(user_id,dedupe_key) do nothing`,
        [projectId, taskId, rule.name, status, rule.id],
      );
    await client.query(
      `insert into execution_project_activity(project_id,task_id,action,details) values($1,$2,'automation.executed',$3::jsonb)`,
      [
        projectId,
        taskId,
        JSON.stringify({
          rule_id: rule.id,
          rule_name: rule.name,
          action: rule.action_type,
          value: rule.action_value,
        }),
      ],
    );
  }
}

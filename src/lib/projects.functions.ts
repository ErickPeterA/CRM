import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requirePermission } from "./auth.server";
import { query, transaction } from "./db.server";
import { getVapidPublicKey, sendPushToUsers } from "./push.server";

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
const projectView = z.enum(["board", "list", "phases", "gantt"]);

export type ProjectView = z.infer<typeof projectView>;

export const getProjectViewPreference = createServerFn({ method: "GET" }).handler(
  async (): Promise<ProjectView> => {
    const actor = await requirePermission("projects.read");
    const result = await query<{ preference_value: string }>(
      `select preference_value from user_preferences
       where user_id = $1 and preference_key = 'projects.default_view'`,
      [actor.id],
    );
    return projectView.catch("board").parse(result.rows[0]?.preference_value);
  },
);

export const saveProjectViewPreference = createServerFn({ method: "POST" })
  .validator(z.object({ view: projectView }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.read");
    await query(
      `insert into user_preferences (user_id, preference_key, preference_value)
       values ($1, 'projects.default_view', $2)
       on conflict (user_id, preference_key) do update
       set preference_value = excluded.preference_value, updated_at = now()`,
      [actor.id, data.view],
    );
    return { ok: true };
  });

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
  tags: string[];
  reminder_at: string | null;
  recurrence_rule: string | null;
};

export type GlobalProjectTask = ExecutionTask & {
  project_code: string;
  project_name: string;
  phase_name: string | null;
  is_overdue: boolean;
};

export type ProjectMilestone = {
  id: string;
  project_id: string;
  project_code: string;
  project_name: string;
  code: string;
  name: string;
  description: string;
  status: "pending" | "active" | "completed" | "blocked";
  start_date: string | null;
  due_date: string | null;
  progress: number;
  visibility: "internal" | "client";
  owner_user_id: string | null;
  owner_name: string | null;
  tasks_total: number;
  tasks_done: number;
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
  parent_comment_id: string | null;
  mentions: Array<{id:string;name:string}>;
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

export type ProjectDashboard = {
  myTasks: GlobalProjectTask[];
  overdue: GlobalProjectTask[];
  recentActivity: Array<
    ProjectActivity & { project_code: string; project_name: string }
  >;
  hoursThisWeek: string;
  pendingApprovals: number;
  criticalIssues: number;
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
  trigger_type: "task_status_changed" | "task_created" | "task_overdue";
  condition_field: string;
  condition_operator: string;
  condition_value: string;
  action_type: "set_project_health" | "set_task_priority" | "notify_owner" | "assign_project_owner" | "create_followup_task";
  action_value: string | null;
  delay_minutes: number;
  enabled: boolean;
  created_at: string;
};
export type ProjectAutomationRun={id:string;rule_id:string|null;rule_name:string|null;task_id:string|null;task_name:string|null;status:string;details:Record<string,string>;created_at:string};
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

export type ProjectEvent = {
  id: string; project_id: string | null; task_id: string | null; title: string;
  description: string; event_type: "event" | "meeting" | "deadline";
  starts_at: string; ends_at: string; location: string | null; meeting_url: string | null;
  recurrence_rule: "daily" | "weekly" | "monthly" | null; reminder_minutes: number | null;
  project_code: string | null; project_name: string | null; organizer_name: string | null;
  attendee_names: string[];
};

export type ProjectExpense = { id:string;project_id:string;project_code:string;project_name:string;task_id:string|null;category:string;description:string;amount:string;expense_date:string;billable:boolean;approval_status:"pending"|"approved"|"rejected";submitter_name:string|null };
export type ProjectInvoice = { id:string;project_id:string;project_code:string;project_name:string;number:string;description:string;amount:string;issue_date:string;due_date:string|null;status:"draft"|"issued"|"paid"|"overdue"|"cancelled" };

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

export const getProjectOperationalReport=createServerFn({method:"GET"}).handler(async()=>{await requirePermission("projects.read");const[status,priority,people,hours,issues,milestones]=await Promise.all([
  query<{label:string;value:number}>("select status as label,count(*)::int as value from execution_project_tasks where archived_at is null group by status order by status"),
  query<{label:string;value:number}>("select priority as label,count(*)::int as value from execution_project_tasks where archived_at is null and status not in ('done','cancelled') group by priority order by priority"),
  query<{label:string;value:number;overdue:number}>(`select coalesce(u.name,'Não definido') as label,count(t.id)::int as value,count(t.id) filter(where t.due_date<current_date)::int as overdue from execution_project_tasks t left join users u on u.id=t.assignee_user_id where t.archived_at is null and t.status not in ('done','cancelled') group by u.name order by value desc limit 15`),
  query<{month:string;hours:string;billable_hours:string}>(`select to_char(work_date,'YYYY-MM') as month,sum(hours)::text as hours,coalesce(sum(hours) filter(where billable),0)::text as billable_hours from execution_time_logs where work_date>=current_date-interval '11 months' group by 1 order by 1`),
  query<{label:string;value:number}>("select status as label,count(*)::int as value from execution_project_issues group by status order by status"),
  query<{label:string;value:number}>("select status as label,count(*)::int as value from execution_project_phases where archived_at is null group by status order by status"),
]);return{status:status.rows,priority:priority.rows,people:people.rows,hours:hours.rows,issues:issues.rows,milestones:milestones.rows}});

export const getProjectFinanceWorkspace=createServerFn({method:"GET"}).handler(async()=>{await requirePermission("projects.read");const[projects,expenses,invoices]=await Promise.all([
  getProjectFinancialReport(),
  query<ProjectExpense>(`select e.id,e.project_id,p.code as project_code,p.name as project_name,e.task_id,e.category,e.description,e.amount::text,e.expense_date,e.billable,e.approval_status,u.name as submitter_name from execution_project_expenses e join execution_projects p on p.id=e.project_id left join users u on u.id=e.submitted_by order by e.expense_date desc,e.created_at desc`),
  query<ProjectInvoice>(`select i.id,i.project_id,p.code as project_code,p.name as project_name,i.number,i.description,i.amount::text,i.issue_date,i.due_date,i.status from execution_project_invoices i join execution_projects p on p.id=i.project_id order by i.issue_date desc,i.created_at desc`),
]);return{projects,expenses:expenses.rows,invoices:invoices.rows}});

export const saveProjectExpense=createServerFn({method:"POST"}).validator(z.object({projectId:uuid,taskId:uuid.nullable().optional(),category:z.string().trim().min(2).max(100),description:z.string().trim().min(2).max(1000),amount:z.number().positive().max(999999999),expenseDate:z.string().date(),billable:z.boolean().default(false)})).handler(async({data})=>{const actor=await requirePermission("projects.write");const row=(await query<{id:string}>(`insert into execution_project_expenses(project_id,task_id,category,description,amount,expense_date,billable,submitted_by) values($1,$2,$3,$4,$5,$6,$7,$8) returning id`,[data.projectId,data.taskId??null,data.category,data.description,data.amount,data.expenseDate,data.billable,actor.id])).rows[0];return{id:row.id}});
export const reviewProjectExpense=createServerFn({method:"POST"}).validator(z.object({id:uuid,status:z.enum(["approved","rejected"])})).handler(async({data})=>{const actor=await requirePermission("projects.write");await query("update execution_project_expenses set approval_status=$1,reviewed_by=$2,reviewed_at=now() where id=$3",[data.status,actor.id,data.id]);return{ok:true}});
export const saveProjectInvoice=createServerFn({method:"POST"}).validator(z.object({projectId:uuid,number:z.string().trim().min(1).max(80),description:z.string().trim().max(1000).default(""),amount:z.number().positive(),issueDate:z.string().date(),dueDate:z.string().date().nullable().optional(),status:z.enum(["draft","issued","paid","overdue","cancelled"]).default("draft")})).handler(async({data})=>{const actor=await requirePermission("projects.write");const row=(await query<{id:string}>(`insert into execution_project_invoices(project_id,number,description,amount,issue_date,due_date,status,paid_at,created_by) values($1,$2,$3,$4,$5,$6,$7,case when $7='paid' then now() else null end,$8) returning id`,[data.projectId,data.number,data.description,data.amount,data.issueDate,data.dueDate??null,data.status,actor.id])).rows[0];return{id:row.id}});
export const updateProjectInvoiceStatus=createServerFn({method:"POST"}).validator(z.object({id:uuid,status:z.enum(["draft","issued","paid","overdue","cancelled"])})).handler(async({data})=>{await requirePermission("projects.write");await query("update execution_project_invoices set status=$1,paid_at=case when $1='paid' then now() else paid_at end where id=$2",[data.status,data.id]);return{ok:true}});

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
    const [tasks, projects, events] = await Promise.all([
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
      query<ProjectEvent>(
        `select e.*,p.code as project_code,p.name as project_name,u.name as organizer_name,
         coalesce(array_agg(au.name) filter(where au.id is not null),'{}') as attendee_names
         from execution_project_events e left join execution_projects p on p.id=e.project_id
         left join users u on u.id=e.organizer_user_id left join execution_project_event_attendees ea on ea.event_id=e.id
         left join users au on au.id=ea.user_id group by e.id,p.code,p.name,u.name order by e.starts_at`,
      ),
    ]);
    return { tasks: tasks.rows, projects: projects.rows, events: events.rows };
  },
);

export const saveProjectEvent = createServerFn({ method: "POST" }).validator(z.object({
  id:uuid.optional(),projectId:uuid.nullable().optional(),taskId:uuid.nullable().optional(),title:z.string().trim().min(2).max(240),
  description:z.string().trim().max(6000).default(""),eventType:z.enum(["event","meeting","deadline"]).default("event"),
  startsAt:z.string().datetime(),endsAt:z.string().datetime(),location:z.string().trim().max(500).nullable().optional(),
  meetingUrl:z.string().trim().max(2000).nullable().optional(),recurrenceRule:z.enum(["daily","weekly","monthly"]).nullable().optional(),
  reminderMinutes:z.number().int().min(0).max(43200).nullable().optional(),attendeeUserIds:z.array(uuid).max(100).default([]),
})).handler(async({data})=>{const actor=await requirePermission("projects.write");return transaction(async client=>{
  const row=(await client.query<{id:string}>(`insert into execution_project_events(id,project_id,task_id,title,description,event_type,starts_at,ends_at,location,meeting_url,recurrence_rule,reminder_minutes,organizer_user_id,created_by)
  values(coalesce($1,gen_random_uuid()),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13) on conflict(id) do update set project_id=excluded.project_id,task_id=excluded.task_id,title=excluded.title,description=excluded.description,event_type=excluded.event_type,starts_at=excluded.starts_at,ends_at=excluded.ends_at,location=excluded.location,meeting_url=excluded.meeting_url,recurrence_rule=excluded.recurrence_rule,reminder_minutes=excluded.reminder_minutes,updated_at=now() returning id`,[data.id??null,data.projectId??null,data.taskId??null,data.title,data.description,data.eventType,data.startsAt,data.endsAt,data.location??null,data.meetingUrl??null,data.recurrenceRule??null,data.reminderMinutes??null,actor.id])).rows[0];
  await client.query("delete from execution_project_event_attendees where event_id=$1",[row.id]);
  for(const userId of data.attendeeUserIds)await client.query("insert into execution_project_event_attendees(event_id,user_id) values($1,$2) on conflict do nothing",[row.id,userId]);
  return {id:row.id};});});

export const deleteProjectEvent=createServerFn({method:"POST"}).validator(z.object({id:uuid})).handler(async({data})=>{await requirePermission("projects.write");await query("delete from execution_project_events where id=$1",[data.id]);return{ok:true}});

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
        "select * from execution_project_phases where project_id=$1 and archived_at is null order by sequence",
        [data.id],
      )
    ).rows;
    const tasks = (
      await query<ExecutionTask>(
        `select t.*,a.name as assignee_name,r.name as reviewer_name,coalesce(sum(l.hours),0)::text as actual_hours
    from execution_project_tasks t left join users a on a.id=t.assignee_user_id left join users r on r.id=t.reviewer_user_id left join execution_time_logs l on l.task_id=t.id
    where t.project_id=$1 and t.archived_at is null group by t.id,a.name,r.name order by t.sequence`,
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
      automationRuns,
      baselines,
      followers,
    ] = await Promise.all([
      query<TaskComment>(
        `select c.id,c.task_id,c.body,c.created_at,c.parent_comment_id,u.name as author_name,
         coalesce(jsonb_agg(jsonb_build_object('id',mu.id,'name',mu.name)) filter(where mu.id is not null),'[]') as mentions
         from execution_task_comments c left join users u on u.id=c.author_user_id join execution_project_tasks t on t.id=c.task_id
         left join execution_task_comment_mentions cm on cm.comment_id=c.id left join users mu on mu.id=cm.user_id
         where t.project_id=$1 group by c.id,u.name order by c.created_at desc`,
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
      query<ProjectAutomationRun>(
        `select r.id::text,r.rule_id,a.name as rule_name,r.task_id,t.name as task_name,r.status,r.details,r.created_at
         from execution_project_automation_runs r left join execution_project_automation_rules a on a.id=r.rule_id
         left join execution_project_tasks t on t.id=r.task_id where r.project_id=$1 order by r.created_at desc limit 50`,
        [data.id],
      ),
      query<ProjectBaseline>(
        `select b.id,b.project_id,b.name,b.snapshot,b.created_at,u.name as creator_name from execution_project_baselines b left join users u on u.id=b.created_by where b.project_id=$1 order by b.created_at desc`,
        [data.id],
      ),
      query<{task_id:string;user_id:string;name:string}>(`select f.task_id,f.user_id,u.name from execution_task_followers f join users u on u.id=f.user_id join execution_project_tasks t on t.id=f.task_id where t.project_id=$1 order by u.name`,[data.id]),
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
      automationRuns: automationRuns.rows,
      baselines: baselines.rows,
      followers: followers.rows,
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
      triggerType: z.enum(["task_status_changed","task_created","task_overdue"]).default("task_status_changed"),
      conditionValue: taskStatus,
      actionType: z.enum([
        "set_project_health",
        "set_task_priority",
        "notify_owner",
        "assign_project_owner",
        "create_followup_task",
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
        `insert into execution_project_automation_rules(id,project_id,name,trigger_type,condition_value,action_type,action_value,enabled,created_by) values(coalesce($1,gen_random_uuid()),$2,$3,$4,$5,$6,$7,$8,$9) on conflict(id) do update set name=excluded.name,trigger_type=excluded.trigger_type,condition_value=excluded.condition_value,action_type=excluded.action_type,action_value=excluded.action_value,enabled=excluded.enabled,updated_at=now() returning id`,
        [
          data.id ?? null,
          data.projectId,
          data.name,
          data.triggerType,data.conditionValue,data.actionType,data.actionValue ?? null,data.enabled,actor.id,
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
      await runTaskAutomations(client,data.projectId,saved.id,"todo","task_created");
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
        await client.query<{ project_id: string; status: string; recurrence_rule: string | null; due_date: string | null }>(
          "select project_id,status,recurrence_rule,due_date from execution_project_tasks where id=$1 for update",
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
      if (data.status === "done" && current.status !== "done" && current.recurrence_rule) {
        const interval = current.recurrence_rule === "daily" ? "1 day" : current.recurrence_rule === "weekly" ? "7 days" : "1 month";
        const sequence = (await client.query<{ value: number }>(
          "select coalesce(max(sequence),0)+1 as value from execution_project_tasks where project_id=$1",
          [current.project_id],
        )).rows[0].value;
        await client.query(
          `insert into execution_project_tasks(project_id,phase_id,parent_task_id,code,name,description,instructions,status,
           priority,assignee_user_id,reviewer_user_id,start_date,due_date,planned_hours,progress,evidence_required,
           acceptance_criteria,sequence,template_fields,tags,reminder_at,recurrence_rule)
           select project_id,phase_id,parent_task_id,$1,name,description,instructions,'todo',priority,assignee_user_id,
           reviewer_user_id,case when start_date is null then null else start_date+$2::interval end,
           case when due_date is null then null else due_date+$2::interval end,planned_hours,0,evidence_required,
           acceptance_criteria,$3,template_fields,tags,case when reminder_at is null then null else reminder_at+$2::interval end,
           recurrence_rule from execution_project_tasks where id=$4`,
          [`TASK-${String(sequence).padStart(3,"0")}`,interval,sequence,data.id],
        );
      }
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
    z.object({ taskId: uuid, body: z.string().trim().min(1).max(10000),parentCommentId:uuid.nullable().optional(),mentionUserIds:z.array(uuid).max(100).default([]),notifyAll:z.boolean().default(false) }),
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
      const comment=(await client.query<{id:string}>(
        `insert into execution_task_comments(task_id,author_user_id,body,parent_comment_id) values($1,$2,$3,$4) returning id`,
        [data.taskId, actor.id, data.body,data.parentCommentId??null],
      )).rows[0];
      const allowed=(await client.query<{id:string}>(`select distinct u.id from users u join execution_project_members m on m.user_id=u.id where m.project_id=$1 and u.id=any($2::uuid[])`,[task.project_id,data.mentionUserIds])).rows.map(x=>x.id);
      for(const userId of allowed)await client.query("insert into execution_task_comment_mentions(comment_id,user_id) values($1,$2) on conflict do nothing",[comment.id,userId]);
      const recipients=(await client.query<{id:string}>(`select distinct user_id as id from execution_task_followers where task_id=$1 union select unnest($2::uuid[])${data.notifyAll?" union select user_id from execution_project_members where project_id=$3":""}`,[data.taskId,allowed,task.project_id])).rows.map(x=>x.id).filter(id=>id!==actor.id);
      for(const userId of recipients)await client.query(`insert into execution_project_notifications(project_id,user_id,task_id,kind,title,message,dedupe_key) values($1,$2,$3,'system','Novo comentário',left($4,300),$5) on conflict(user_id,dedupe_key) do nothing`,[task.project_id,userId,data.taskId,data.body,`comment:${comment.id}:${userId}`]);
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details) values($1,$2,$3,'comment.added',$4::jsonb)`,
        [
          task.project_id,
          data.taskId,
          actor.id,
          JSON.stringify({ preview: data.body.slice(0, 120) }),
        ],
      );
      await sendPushToUsers(recipients,{title:`${actor.name} comentou em uma tarefa`,body:data.body.slice(0,180),url:`/projetos/${task.project_id}`,tag:`comment-${comment.id}`});
      return { ok: true,id:comment.id };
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

const globalTaskSelect = `select t.*,p.code as project_code,p.name as project_name,
  ph.name as phase_name,a.name as assignee_name,r.name as reviewer_name,
  coalesce((select sum(l.hours) from execution_time_logs l where l.task_id=t.id),0)::text as actual_hours,
  (t.due_date<current_date and t.status not in ('done','cancelled')) as is_overdue
  from execution_project_tasks t
  join execution_projects p on p.id=t.project_id and p.archived_at is null
  left join execution_project_phases ph on ph.id=t.phase_id
  left join users a on a.id=t.assignee_user_id
  left join users r on r.id=t.reviewer_user_id`;

export const listGlobalProjectTasks = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    return (
      await query<GlobalProjectTask>(
        `${globalTaskSelect} where t.archived_at is null
         order by case when t.due_date<current_date and t.status not in ('done','cancelled') then 0 else 1 end,
         t.due_date nulls last,p.code,t.sequence`,
      )
    ).rows;
  },
);

export const getProjectDashboard = createServerFn({ method: "GET" }).handler(
  async (): Promise<ProjectDashboard> => {
    const actor = await requirePermission("projects.read");
    await transaction(async(client)=>{const overdue=(await client.query<{id:string;project_id:string;status:string}>(`select id,project_id,status from execution_project_tasks where archived_at is null and due_date<current_date and status not in ('done','cancelled')`)).rows;for(const task of overdue)await runTaskAutomations(client,task.project_id,task.id,task.status,"task_overdue")});
    const [mine, overdue, activity, hours, approvals, issues] = await Promise.all([
      query<GlobalProjectTask>(
        `${globalTaskSelect} where t.archived_at is null and t.assignee_user_id=$1
         and t.status not in ('done','cancelled') order by t.due_date nulls last limit 8`,
        [actor.id],
      ),
      query<GlobalProjectTask>(
        `${globalTaskSelect} where t.archived_at is null and t.due_date<current_date
         and t.status not in ('done','cancelled') order by t.due_date limit 8`,
      ),
      query<ProjectActivity & { project_code: string; project_name: string }>(
        `select a.id::text,a.task_id,a.action,a.details,a.created_at,u.name as actor_name,
         t.name as task_name,p.code as project_code,p.name as project_name
         from execution_project_activity a join execution_projects p on p.id=a.project_id
         left join users u on u.id=a.actor_user_id left join execution_project_tasks t on t.id=a.task_id
         where p.archived_at is null order by a.created_at desc limit 10`,
      ),
      query<{ total: string }>(
        `select coalesce(sum(hours),0)::text as total from execution_time_logs
         where user_id=$1 and work_date>=date_trunc('week',current_date)::date`,
        [actor.id],
      ),
      query<{ total: number }>(
        "select count(*)::int as total from execution_time_logs where approval_status='pending'",
      ),
      query<{ total: number }>(
        `select count(*)::int as total from execution_project_issues i join execution_projects p on p.id=i.project_id
         where p.archived_at is null and i.severity='critical' and i.status in ('open','in_progress')`,
      ),
    ]);
    return {
      myTasks: mine.rows,
      overdue: overdue.rows,
      recentActivity: activity.rows,
      hoursThisWeek: hours.rows[0]?.total ?? "0",
      pendingApprovals: approvals.rows[0]?.total ?? 0,
      criticalIssues: issues.rows[0]?.total ?? 0,
    };
  },
);

export const listProjectMilestones = createServerFn({ method: "GET" }).handler(
  async () => {
    await requirePermission("projects.read");
    return (
      await query<ProjectMilestone>(
        `select ph.id,ph.project_id,p.code as project_code,p.name as project_name,ph.code,ph.name,
         ph.description,ph.status,ph.start_date,ph.due_date,ph.progress,ph.visibility,ph.owner_user_id,
         u.name as owner_name,count(t.id)::int as tasks_total,
         count(t.id) filter(where t.status='done')::int as tasks_done
         from execution_project_phases ph join execution_projects p on p.id=ph.project_id and p.archived_at is null
         left join users u on u.id=ph.owner_user_id
         left join execution_project_tasks t on t.phase_id=ph.id and t.archived_at is null
         where ph.archived_at is null group by ph.id,p.code,p.name,u.name
         order by ph.due_date nulls last,p.code,ph.sequence`,
      )
    ).rows;
  },
);

export const saveProjectMilestone = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: uuid.optional(),
      projectId: uuid,
      name: z.string().trim().min(2).max(240),
      description: z.string().trim().max(6000).default(""),
      status: z.enum(["pending", "active", "completed", "blocked"]).default("pending"),
      startDate: z.string().date().nullable().optional(),
      dueDate: z.string().date().nullable().optional(),
      ownerUserId: uuid.nullable().optional(),
      visibility: z.enum(["internal", "client"]).default("internal"),
    }),
  )
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      let id = data.id;
      let action = "milestone.updated";
      if (id) {
        const result = await client.query(
          `update execution_project_phases set name=$1,description=$2,status=$3,start_date=$4,due_date=$5,
           owner_user_id=$6,visibility=$7,progress=case when $3='completed' then 100 else progress end,updated_at=now()
           where id=$8 and project_id=$9 and archived_at is null`,
          [data.name,data.description,data.status,data.startDate ?? null,data.dueDate ?? null,
           data.ownerUserId ?? null,data.visibility,id,data.projectId],
        );
        if (!result.rowCount) throw new Error("NOT_FOUND");
      } else {
        action = "milestone.created";
        const next = (await client.query<{ value: number }>(
          "select coalesce(max(sequence),0)+1 as value from execution_project_phases where project_id=$1",
          [data.projectId],
        )).rows[0].value;
        const code = `M${String(next).padStart(2, "0")}`;
        id = (await client.query<{ id: string }>(
          `insert into execution_project_phases(project_id,code,name,description,status,sequence,start_date,due_date,owner_user_id,visibility)
           values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
          [data.projectId,code,data.name,data.description,data.status,next,data.startDate ?? null,
           data.dueDate ?? null,data.ownerUserId ?? null,data.visibility],
        )).rows[0].id;
      }
      await client.query(
        `insert into execution_project_activity(project_id,actor_user_id,action,details)
         values($1,$2,$3,$4::jsonb)`,
        [data.projectId,actor.id,action,JSON.stringify({ milestone_id: id, name: data.name })],
      );
      return { id };
    });
  });

export const archiveProjectTask = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const task = (await client.query<{ project_id: string; name: string }>(
        "update execution_project_tasks set archived_at=now(),updated_at=now() where id=$1 and archived_at is null returning project_id,name",
        [data.id],
      )).rows[0];
      if (!task) throw new Error("NOT_FOUND");
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details)
         values($1,$2,$3,'task.archived',$4::jsonb)`,
        [task.project_id,data.id,actor.id,JSON.stringify({ name: task.name })],
      );
      await recalculate(client, task.project_id);
      return { ok: true };
    });
  });

export const duplicateProjectTask = createServerFn({ method: "POST" })
  .validator(z.object({ id: uuid }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const current = (await client.query<ExecutionTask>(
        "select * from execution_project_tasks where id=$1 and archived_at is null",
        [data.id],
      )).rows[0];
      if (!current) throw new Error("NOT_FOUND");
      const sequence = (await client.query<{ value: number }>(
        "select coalesce(max(sequence),0)+1 as value from execution_project_tasks where project_id=$1",
        [current.project_id],
      )).rows[0].value;
      const code = `TASK-${String(sequence).padStart(3,"0")}`;
      const saved = (await client.query<{ id: string }>(
        `insert into execution_project_tasks(project_id,phase_id,parent_task_id,code,name,description,instructions,
         status,priority,assignee_user_id,reviewer_user_id,start_date,due_date,planned_hours,progress,evidence_required,
         acceptance_criteria,sequence,template_fields,tags,reminder_at,recurrence_rule)
         values($1,$2,$3,$4,$5,$6,$7,'todo',$8,$9,$10,$11,$12,$13,0,$14,$15,$16,$17,$18,$19,$20) returning id`,
        [current.project_id,current.phase_id,current.parent_task_id,code,`${current.name} (cópia)`,current.description,
         current.instructions,current.priority,current.assignee_user_id,null,current.start_date,current.due_date,
         Number(current.planned_hours),current.evidence_required,current.acceptance_criteria,sequence,
         JSON.stringify(current.template_fields ?? {}),current.tags ?? [],current.reminder_at,current.recurrence_rule],
      )).rows[0];
      await client.query(
        `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details)
         values($1,$2,$3,'task.duplicated',$4::jsonb)`,
        [current.project_id,saved.id,actor.id,JSON.stringify({ source_task_id: data.id, code })],
      );
      return { id: saved.id };
    });
  });

export const saveTaskOrganization = createServerFn({ method: "POST" })
  .validator(z.object({
    id: uuid,
    phaseId: uuid.nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    reminderAt: z.string().datetime().nullable().optional(),
    recurrenceRule: z.enum(["daily","weekly","monthly"]).nullable().optional(),
    sequence: z.number().int().positive().optional(),
  }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    const task = (await query<{ project_id: string }>(
      `update execution_project_tasks set phase_id=case when $1 then $2 else phase_id end,
       tags=coalesce($3,tags),reminder_at=case when $4 then $5 else reminder_at end,
       recurrence_rule=case when $6 then $7 else recurrence_rule end,sequence=coalesce($8,sequence),updated_at=now()
       where id=$9 and archived_at is null returning project_id`,
      ["phaseId" in data,data.phaseId ?? null,data.tags ?? null,"reminderAt" in data,data.reminderAt ?? null,
       "recurrenceRule" in data,data.recurrenceRule ?? null,data.sequence ?? null,data.id],
    )).rows[0];
    if (!task) throw new Error("NOT_FOUND");
    await query(
      `insert into execution_project_activity(project_id,task_id,actor_user_id,action,details)
       values($1,$2,$3,'task.organized',$4::jsonb)`,
      [task.project_id,data.id,actor.id,JSON.stringify(data)],
    );
    return { ok: true };
  });

export const toggleTaskTimer = createServerFn({ method: "POST" })
  .validator(z.object({ taskId: uuid }))
  .handler(async ({ data }) => {
    const actor = await requirePermission("projects.write");
    return transaction(async (client) => {
      const running = (await client.query<{ id: string; task_id: string; project_id: string; started_at: string }>(
        "select id,task_id,project_id,started_at from execution_task_timers where user_id=$1 and stopped_at is null for update",
        [actor.id],
      )).rows[0];
      if (running) {
        const seconds = Math.max(60,Math.floor((Date.now()-new Date(running.started_at).getTime())/1000));
        const hours = Math.round((seconds/3600)*100)/100;
        const log = (await client.query<{ id: string }>(
          `insert into execution_time_logs(project_id,task_id,user_id,work_date,hours,description)
           values($1,$2,$3,current_date,$4,'Cronômetro da tarefa') returning id`,
          [running.project_id,running.task_id,actor.id,hours],
        )).rows[0];
        await client.query("update execution_task_timers set stopped_at=now(),created_time_log_id=$1 where id=$2",[log.id,running.id]);
        return { running: false, hours, taskId: running.task_id };
      }
      const task = (await client.query<{ project_id: string }>(
        "select project_id from execution_project_tasks where id=$1 and archived_at is null",
        [data.taskId],
      )).rows[0];
      if (!task) throw new Error("NOT_FOUND");
      await client.query(
        "insert into execution_task_timers(task_id,project_id,user_id) values($1,$2,$3)",
        [data.taskId,task.project_id,actor.id],
      );
      return { running: true, hours: 0, taskId: data.taskId };
    });
  });

export const toggleTaskFollower=createServerFn({method:"POST"}).validator(z.object({taskId:uuid,follow:z.boolean()})).handler(async({data})=>{const actor=await requirePermission("projects.read");if(data.follow)await query("insert into execution_task_followers(task_id,user_id) values($1,$2) on conflict do nothing",[data.taskId,actor.id]);else await query("delete from execution_task_followers where task_id=$1 and user_id=$2",[data.taskId,actor.id]);return{following:data.follow}});
export const getTaskFollowers=createServerFn({method:"GET"}).validator(z.object({taskId:uuid})).handler(async({data})=>{const actor=await requirePermission("projects.read");const rows=(await query<{id:string;name:string}>("select u.id,u.name from execution_task_followers f join users u on u.id=f.user_id where f.task_id=$1 order by u.name",[data.taskId])).rows;return{followers:rows,following:rows.some(x=>x.id===actor.id)}});
export const getProjectCollaborationFeed=createServerFn({method:"GET"}).handler(async()=>{await requirePermission("projects.read");return(await query<{id:string;project_id:string;project_code:string;project_name:string;task_id:string|null;task_name:string|null;actor_name:string|null;action:string;details:Record<string,string|number|boolean|null>;created_at:string}>(`select a.id::text,a.project_id,p.code as project_code,p.name as project_name,a.task_id,t.name as task_name,u.name as actor_name,a.action,a.details,a.created_at from execution_project_activity a join execution_projects p on p.id=a.project_id left join execution_project_tasks t on t.id=a.task_id left join users u on u.id=a.actor_user_id where p.archived_at is null order by a.created_at desc limit 200`)).rows});

export const getPushConfiguration=createServerFn({method:"GET"}).handler(async()=>{const actor=await requirePermission("projects.read");const[subs,prefs]=await Promise.all([query<{total:number}>("select count(*)::int as total from user_push_subscriptions where user_id=$1",[actor.id]),query<Record<string,boolean|string|null>>("select * from user_project_notification_preferences where user_id=$1",[actor.id])]);return{publicKey:getVapidPublicKey(),subscribed:(subs.rows[0]?.total??0)>0,preferences:prefs.rows[0]??null}});
export const savePushSubscription=createServerFn({method:"POST"}).validator(z.object({endpoint:z.string().url(),p256dh:z.string().min(1),auth:z.string().min(1),userAgent:z.string().max(1000).optional()})).handler(async({data})=>{const actor=await requirePermission("projects.read");await query(`insert into user_push_subscriptions(user_id,endpoint,p256dh,auth,user_agent) values($1,$2,$3,$4,$5) on conflict(endpoint) do update set user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,user_agent=excluded.user_agent,last_used_at=now()`,[actor.id,data.endpoint,data.p256dh,data.auth,data.userAgent??null]);return{ok:true}});
export const removePushSubscription=createServerFn({method:"POST"}).validator(z.object({endpoint:z.string().url()})).handler(async({data})=>{const actor=await requirePermission("projects.read");await query("delete from user_push_subscriptions where user_id=$1 and endpoint=$2",[actor.id,data.endpoint]);return{ok:true}});
export const saveNotificationPreferences=createServerFn({method:"POST"}).validator(z.object({pushEnabled:z.boolean(),mentions:z.boolean(),assignments:z.boolean(),commentsOnFollowed:z.boolean(),taskReminders:z.boolean(),eventReminders:z.boolean(),overdue:z.boolean()})).handler(async({data})=>{const actor=await requirePermission("projects.read");await query(`insert into user_project_notification_preferences(user_id,push_enabled,mentions,assignments,comments_on_followed,task_reminders,event_reminders,overdue) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(user_id) do update set push_enabled=excluded.push_enabled,mentions=excluded.mentions,assignments=excluded.assignments,comments_on_followed=excluded.comments_on_followed,task_reminders=excluded.task_reminders,event_reminders=excluded.event_reminders,overdue=excluded.overdue,updated_at=now()`,[actor.id,data.pushEnabled,data.mentions,data.assignments,data.commentsOnFollowed,data.taskReminders,data.eventReminders,data.overdue]);return{ok:true}});

export const processProjectReminders=createServerFn({method:"POST"}).handler(async()=>{await requirePermission("projects.read");const due=(await query<{dedupe_key:string;user_id:string;project_id:string;task_id:string|null;title:string;message:string;url:string}>(`select 'task-reminder:'||t.id||':'||t.reminder_at as dedupe_key,t.assignee_user_id as user_id,t.project_id,t.id as task_id,'Lembrete de tarefa' as title,t.code||' · '||t.name as message,'/projetos/'||t.project_id as url from execution_project_tasks t left join user_project_notification_preferences pr on pr.user_id=t.assignee_user_id where t.reminder_at<=now() and t.reminder_at>now()-interval '1 day' and t.assignee_user_id is not null and t.status not in ('done','cancelled') and coalesce(pr.task_reminders,true) union all select 'event-reminder:'||e.id||':'||e.starts_at,ea.user_id,e.project_id,null,'Evento em breve',e.title,'/projetos/calendario' from execution_project_events e join execution_project_event_attendees ea on ea.event_id=e.id left join user_project_notification_preferences pr on pr.user_id=ea.user_id where e.starts_at-e.reminder_minutes*interval '1 minute'<=now() and e.starts_at>now() and coalesce(pr.event_reminders,true)`)).rows;let sent=0;for(const item of due){const fresh=(await query<{ok:boolean}>(`insert into execution_reminder_deliveries(dedupe_key,user_id,channel,status) values($1,$2,'in_app','sent') on conflict do nothing returning true as ok`,[item.dedupe_key,item.user_id])).rows[0];if(!fresh)continue;if(item.project_id)await query(`insert into execution_project_notifications(project_id,user_id,task_id,kind,title,message,dedupe_key) values($1,$2,$3,'system',$4,$5,$6) on conflict(user_id,dedupe_key) do nothing`,[item.project_id,item.user_id,item.task_id,item.title,item.message,item.dedupe_key]);await sendPushToUsers([item.user_id],{title:item.title,body:item.message,url:item.url,tag:item.dedupe_key});sent++}return{processed:due.length,sent}});

type TemplateValue=string|number|boolean|null|string[];
export type AdvancedProjectTemplate={id:string;name:string;description:string;version:number;status:string;source_project_id:string|null;content:{project:Record<string,TemplateValue>;phases:Array<Record<string,TemplateValue>>;tasks:Array<Record<string,TemplateValue>>};created_at:string;updated_at:string};
export const listAdvancedProjectTemplates=createServerFn({method:"GET"}).handler(async()=>{await requirePermission("projects.read");return(await query<AdvancedProjectTemplate>("select * from execution_project_templates where status<>'inactive' order by name,version desc")).rows});
export const saveProjectAsTemplate=createServerFn({method:"POST"}).validator(z.object({projectId:uuid,name:z.string().trim().min(2).max(200),description:z.string().trim().max(2000).default("")})).handler(async({data})=>{const actor=await requirePermission("projects.write");return transaction(async client=>{const project=(await client.query<Record<string,unknown>>("select name,description,priority,planned_hours,billing_model,hourly_rate,hourly_cost,visibility from execution_projects where id=$1",[data.projectId])).rows[0];if(!project)throw new Error("NOT_FOUND");const phases=(await client.query<Record<string,unknown>>("select id,code,name,description,status,sequence,start_date,due_date,acceptance_criteria,visibility from execution_project_phases where project_id=$1 and archived_at is null order by sequence",[data.projectId])).rows;const tasks=(await client.query<Record<string,unknown>>("select phase_id,parent_task_id,code,name,description,instructions,priority,planned_hours,acceptance_criteria,evidence_required,sequence,tags,recurrence_rule from execution_project_tasks where project_id=$1 and archived_at is null order by sequence",[data.projectId])).rows;const version=(await client.query<{value:number}>("select coalesce(max(version),0)+1 as value from execution_project_templates where name=$1",[data.name])).rows[0].value;const saved=(await client.query<{id:string}>("insert into execution_project_templates(name,description,version,source_project_id,content,created_by) values($1,$2,$3,$4,$5::jsonb,$6) returning id",[data.name,data.description,version,data.projectId,JSON.stringify({project,phases,tasks}),actor.id])).rows[0];return{id:saved.id,version}})});
export const createProjectFromAdvancedTemplate=createServerFn({method:"POST"}).validator(z.object({templateId:uuid,name:z.string().trim().min(2).max(240),ownerUserId:uuid.nullable().optional(),startDate:z.string().date().nullable().optional(),phaseCodes:z.array(z.string()).optional()})).handler(async({data})=>{const actor=await requirePermission("projects.write");return transaction(async client=>{const template=(await client.query<AdvancedProjectTemplate>("select * from execution_project_templates where id=$1 and status='active'",[data.templateId])).rows[0];if(!template)throw new Error("NOT_FOUND");const count=(await client.query<{value:number}>("select count(*)::int+1 as value from execution_projects")).rows[0].value,code=`PRJ-${String(count).padStart(4,"0")}`;const p=template.content.project;const saved=(await client.query<{id:string}>(`insert into execution_projects(code,name,description,owner_user_id,priority,start_date,planned_hours,billing_model,hourly_rate,hourly_cost,visibility,created_by) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,[code,data.name,String(p.description??""),data.ownerUserId??actor.id,String(p.priority??"medium"),data.startDate??null,Number(p.planned_hours??0),String(p.billing_model??"fixed"),Number(p.hourly_rate??0),Number(p.hourly_cost??0),String(p.visibility??"internal"),actor.id])).rows[0];const phaseMap=new Map<string,string>();for(const phase of template.content.phases.filter(x=>!data.phaseCodes?.length||data.phaseCodes.includes(String(x.code)))){const row=(await client.query<{id:string}>(`insert into execution_project_phases(project_id,code,name,description,status,sequence,acceptance_criteria,visibility) values($1,$2,$3,$4,'pending',$5,$6,$7) returning id`,[saved.id,String(phase.code),String(phase.name),String(phase.description??""),Number(phase.sequence),phase.acceptance_criteria??null,String(phase.visibility??"internal")])).rows[0];phaseMap.set(String(phase.id),row.id)}for(const task of template.content.tasks){const phaseId=task.phase_id?phaseMap.get(String(task.phase_id)):null;if(task.phase_id&&!phaseId)continue;await client.query(`insert into execution_project_tasks(project_id,phase_id,code,name,description,instructions,priority,planned_hours,acceptance_criteria,evidence_required,sequence,tags,recurrence_rule) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,[saved.id,phaseId??null,String(task.code),String(task.name),String(task.description??""),String(task.instructions??""),String(task.priority??"medium"),Number(task.planned_hours??0),task.acceptance_criteria??null,task.evidence_required??null,Number(task.sequence),task.tags??[],task.recurrence_rule??null])}return{id:saved.id,code}})});

export const listRecurringProjects=createServerFn({method:"GET"}).handler(async()=>{await requirePermission("projects.read");return(await query<{id:string;template_id:string;template_name:string;name_pattern:string;recurrence_rule:"weekly"|"monthly"|"quarterly"|"yearly";next_run_date:string;owner_user_id:string|null;owner_name:string|null;enabled:boolean}>(`select r.id,r.template_id,t.name as template_name,r.name_pattern,r.recurrence_rule,r.next_run_date,r.owner_user_id,u.name as owner_name,r.enabled from execution_recurring_projects r join execution_project_templates t on t.id=r.template_id left join users u on u.id=r.owner_user_id order by r.next_run_date`)).rows});
export const saveRecurringProject=createServerFn({method:"POST"}).validator(z.object({templateId:uuid,namePattern:z.string().trim().min(2).max(240),recurrenceRule:z.enum(["weekly","monthly","quarterly","yearly"]),nextRunDate:z.string().date(),ownerUserId:uuid.nullable().optional()})).handler(async({data})=>{const actor=await requirePermission("projects.write");const row=(await query<{id:string}>(`insert into execution_recurring_projects(template_id,name_pattern,recurrence_rule,next_run_date,owner_user_id,created_by) values($1,$2,$3,$4,$5,$6) returning id`,[data.templateId,data.namePattern,data.recurrenceRule,data.nextRunDate,data.ownerUserId??null,actor.id])).rows[0];return{id:row.id}});
export const processRecurringProjects=createServerFn({method:"POST"}).handler(async()=>{await requirePermission("projects.write");const due=await listRecurringProjects();let created=0;for(const item of due.filter(x=>x.enabled&&x.next_run_date<=new Date().toISOString().slice(0,10))){const stamp=new Date(item.next_run_date+"T12:00:00").toLocaleDateString("pt-BR");await createProjectFromAdvancedTemplate({data:{templateId:item.template_id,name:item.name_pattern.replace("{data}",stamp),ownerUserId:item.owner_user_id,startDate:item.next_run_date}});await query(`update execution_recurring_projects set next_run_date=case recurrence_rule when 'weekly' then next_run_date+7 when 'monthly' then (next_run_date+interval '1 month')::date when 'quarterly' then (next_run_date+interval '3 months')::date else (next_run_date+interval '1 year')::date end where id=$1`,[item.id]);created++}return{created}});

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
    `update execution_project_phases p set progress=coalesce((select round(avg(t.progress))::int from execution_project_tasks t where t.phase_id=p.id and t.archived_at is null),0),updated_at=now() where p.project_id=$1`,
    [projectId],
  );
  await client.query(
    `update execution_projects p set progress=coalesce((select round(avg(t.progress))::int from execution_project_tasks t where t.project_id=p.id and t.archived_at is null),0),updated_at=now() where p.id=$1`,
    [projectId],
  );
}

async function runTaskAutomations(
  client: import("pg").PoolClient,
  projectId: string,
  taskId: string,
  status: string,
  triggerType: "task_status_changed" | "task_created" | "task_overdue" = "task_status_changed",
) {
  const rules = (
    await client.query<ProjectAutomationRule>(
      `select * from execution_project_automation_rules r where r.project_id=$1 and r.enabled and r.trigger_type=$2
       and ($2<>'task_status_changed' or r.condition_value=$3)
       and ($2<>'task_overdue' or not exists(select 1 from execution_project_automation_runs x where x.rule_id=r.id and x.task_id=$4 and x.status='success'))`,
      [projectId,triggerType,status,taskId],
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
    if (rule.action_type === "assign_project_owner")
      await client.query(
        `update execution_project_tasks t set assignee_user_id=p.owner_user_id,updated_at=now()
         from execution_projects p where t.id=$1 and p.id=$2`,
        [taskId,projectId],
      );
    if (rule.action_type === "create_followup_task") {
      const sequence=(await client.query<{value:number}>("select coalesce(max(sequence),0)+1 as value from execution_project_tasks where project_id=$1",[projectId])).rows[0].value;
      await client.query(
        `insert into execution_project_tasks(project_id,code,name,sequence,priority)
         values($1,$2,$3,$4,'medium')`,
        [projectId,`TASK-${String(sequence).padStart(3,"0")}`,rule.action_value||`Acompanhamento: ${rule.name}`,sequence],
      );
    }
    await client.query(
      `insert into execution_project_automation_runs(rule_id,project_id,task_id,status,details)
       values($1,$2,$3,'success',$4::jsonb)`,
      [rule.id,projectId,taskId,JSON.stringify({trigger:triggerType,status,action:rule.action_type})],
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

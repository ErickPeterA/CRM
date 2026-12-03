-- Governança de documentos e aprovações formais.
alter table execution_project_documents
  add column if not exists approval_status text not null default 'not_required' check (approval_status in ('not_required','pending','approved','rejected')),
  add column if not exists reviewed_by uuid references users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_note text;

create index if not exists execution_documents_approval_idx on execution_project_documents(project_id,approval_status) where approval_status <> 'not_required';

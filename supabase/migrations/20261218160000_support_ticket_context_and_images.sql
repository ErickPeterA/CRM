alter table support_tickets
  add column project_id text check (char_length(project_id) between 1 and 160),
  add column project_name text check (char_length(project_name) between 1 and 200),
  add column source_tab text check (char_length(source_tab) between 1 and 160);

alter table support_ticket_attachments
  add column content_sha256 text check (content_sha256 ~ '^[0-9a-f]{64}$');

-- Preserve reserved legacy metadata rows while allowing only one uploaded image per ticket.
create unique index support_ticket_one_image_idx
  on support_ticket_attachments (ticket_id) where content_sha256 is not null;

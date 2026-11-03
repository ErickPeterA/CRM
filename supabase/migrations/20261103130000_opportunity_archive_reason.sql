alter table commercial_opportunities
  add column archive_reason text,
  add column archived_by uuid references users(id) on delete set null;

update commercial_opportunities
set archive_reason = 'Arquivado antes da exigência de justificativa'
where archived_at is not null;

alter table commercial_opportunities
  add constraint commercial_opportunities_archive_reason_check
  check (
    (archived_at is null and archive_reason is null and archived_by is null)
    or
    (archived_at is not null and length(trim(archive_reason)) between 5 and 1000)
  );

create index commercial_opportunities_archived_at_idx
  on commercial_opportunities(archived_at desc)
  where archived_at is not null;

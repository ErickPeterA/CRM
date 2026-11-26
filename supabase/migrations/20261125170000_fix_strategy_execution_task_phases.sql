-- Normaliza referencias de fase como "1 - ..." para "01 - ..." nos templates ja importados.
-- Necessario porque parte da fonte usa um digito nas tarefas e dois digitos no mapa de fases.
update portfolio_product_execution_templates template
set content = jsonb_set(
  template.content,
  '{tasks}',
  coalesce((
    select jsonb_agg(
      case
        when task->'fields'->>'Fase à qual pertence' ~ '^\s*\d{1,2}' then
          jsonb_set(
            task,
            array['fields', 'Fase à qual pertence'],
            to_jsonb(
              lpad((substring(task->'fields'->>'Fase à qual pertence' from '^\s*(\d{1,2})'))::int::text, 2, '0') ||
              coalesce(substring(task->'fields'->>'Fase à qual pertence' from '^\s*\d{1,2}(.*)$'), '')
            )
          )
        else task
      end
      order by ordinal
    )
    from jsonb_array_elements(template.content->'tasks') with ordinality as items(task, ordinal)
  ), '[]'::jsonb)
), updated_at = now()
where template.content->>'code' like 'EST-%'
  and jsonb_typeof(template.content->'tasks') = 'array';

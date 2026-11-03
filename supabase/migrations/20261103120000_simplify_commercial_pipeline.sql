-- A Jornada passa a conduzir oportunidades somente até Qualificação.
-- Consolida cards da etapa removida sem apagar o diagnóstico armazenado na jornada.
update commercial_opportunities
set stage = 'qualificacao', updated_at = now()
where stage = 'diagnostico';

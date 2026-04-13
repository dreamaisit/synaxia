-- ============================================================
-- Synaxia — Migration 002: adiciona ativo em ministerios
-- ============================================================
-- ATENÇÃO: NÃO EXECUTAR sem aprovação explícita.
-- ============================================================

-- Adiciona coluna ativo com default true (não quebra dados existentes)
ALTER TABLE ministerios
  ADD COLUMN ativo boolean NOT NULL DEFAULT true;

-- Índice para os filtros ?ativo=true / ?ativo=false usados nas listagens
CREATE INDEX idx_ministerios_ativo ON ministerios(ativo);

-- ============================================================
-- FIM DA MIGRATION 002
-- ============================================================

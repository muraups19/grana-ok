-- ============================================================
--  grana.ok — Migração 004: Saldo acumulado entre meses
--  Execute no SQL Editor do Supabase (Project > SQL Editor).
--  Seguro para rodar mais de uma vez.
-- ============================================================

-- Quando ligado, o que sobra de um mês (entradas − saídas) entra
-- como "saldo anterior" no mês seguinte.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS carry_over  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS carry_start INTEGER;   -- YYYYMM: mês a partir do qual o saldo acumula

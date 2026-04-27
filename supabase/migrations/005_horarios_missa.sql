-- Horários de missas regulares por paróquia (configurados no onboarding)
CREATE TABLE IF NOT EXISTS horarios_missa (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id uuid        NOT NULL REFERENCES paroquias(id) ON DELETE CASCADE,
  dia_semana  int         NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  horario     time        NOT NULL,
  ativo       boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (paroquia_id, dia_semana, horario)
);

CREATE INDEX IF NOT EXISTS idx_horarios_missa_paroquia
  ON horarios_missa(paroquia_id);

ALTER TABLE horarios_missa ENABLE ROW LEVEL SECURITY;

CREATE POLICY "horarios_missa_paroquia_isolamento"
  ON horarios_missa
  USING (
    paroquia_id = (
      SELECT paroquia_id FROM usuarios WHERE id = auth.uid()
    )
  );

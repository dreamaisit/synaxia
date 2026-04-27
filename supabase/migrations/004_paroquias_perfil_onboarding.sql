-- Perfil estendido da paróquia e flag de onboarding
ALTER TABLE paroquias
  ADD COLUMN IF NOT EXISTS cidade               text,
  ADD COLUMN IF NOT EXISTS diocese              text,
  ADD COLUMN IF NOT EXISTS telefone             text,
  ADD COLUMN IF NOT EXISTS onboarding_completo  boolean NOT NULL DEFAULT false;

ALTER TABLE paroquias
  ADD COLUMN IF NOT EXISTS cnpj     text,
  ADD COLUMN IF NOT EXISTS whatsapp text;

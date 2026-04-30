-- Username único do coordenador (número de WhatsApp usado como login alternativo)
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS username text UNIQUE;

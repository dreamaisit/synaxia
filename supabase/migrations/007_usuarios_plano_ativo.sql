-- Adiciona flag de controle de acesso por pagamento (piloto: todos ativos por padrão)
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS plano_ativo boolean DEFAULT true;

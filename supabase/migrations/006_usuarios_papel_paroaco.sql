-- Adiciona papel 'paroaco' à constraint existente em usuarios
ALTER TABLE usuarios
  DROP CONSTRAINT usuarios_papel_check;

ALTER TABLE usuarios
  ADD CONSTRAINT usuarios_papel_check
  CHECK (papel IN ('coordenador', 'coordenador_geral', 'paroaco'));

-- =============================================================================
-- Synaxia — Migration 001: Schema Inicial
-- =============================================================================
-- ATENÇÃO: NÃO EXECUTAR sem aprovação explícita do responsável técnico.
-- =============================================================================

-- =============================================================================
-- 1. TABELAS
-- =============================================================================

-- 1.1 paroquias — tenant raiz; uma linha por paróquia
CREATE TABLE paroquias (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       text        NOT NULL,
  endereco   text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 usuarios — coordenadores; vinculados ao Supabase Auth
CREATE TABLE usuarios (
  id          uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  paroquia_id uuid        NOT NULL REFERENCES paroquias(id) ON DELETE CASCADE,
  nome        text        NOT NULL,
  email       text        NOT NULL,
  papel       text        NOT NULL CHECK (papel IN ('coordenador', 'coordenador_geral')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- 1.3 ministerios
CREATE TABLE ministerios (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id uuid        NOT NULL REFERENCES paroquias(id) ON DELETE CASCADE,
  nome        text        NOT NULL,
  tipo        text        NOT NULL CHECK (tipo IN ('liturgia','coral','mesce','coroinhas','acólitos')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- 1.4 usuario_ministerio — coordenador gerencia quais ministérios
CREATE TABLE usuario_ministerio (
  usuario_id    uuid NOT NULL REFERENCES usuarios(id)    ON DELETE CASCADE,
  ministerio_id uuid NOT NULL REFERENCES ministerios(id) ON DELETE CASCADE,
  PRIMARY KEY (usuario_id, ministerio_id)
);

-- 1.5 membros — nunca fazem login; identificados pelo WhatsApp
CREATE TABLE membros (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id uuid        NOT NULL REFERENCES paroquias(id) ON DELETE CASCADE,
  nome        text        NOT NULL,
  whatsapp    text        NOT NULL,
  email       text,
  ativo       boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (paroquia_id, whatsapp)   -- mesmo número não pode ser membro duplicado na paróquia
);

-- 1.6 membro_ministerio — membro pertence a um ou mais ministérios
CREATE TABLE membro_ministerio (
  membro_id     uuid        NOT NULL REFERENCES membros(id)     ON DELETE CASCADE,
  ministerio_id uuid        NOT NULL REFERENCES ministerios(id) ON DELETE CASCADE,
  entrou_em     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (membro_id, ministerio_id)
);

-- 1.7 excecoes_recorrentes — indisponibilidades fixas do membro
--     Consultadas pelo algoritmo de justiça antes de gerar a escala
CREATE TABLE excecoes_recorrentes (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  membro_id  uuid        NOT NULL REFERENCES membros(id) ON DELETE CASCADE,
  tipo       text        NOT NULL CHECK (tipo IN ('dia_semana','dia_mes','ultimo_dia_semana_mes')),
  dia_semana int         CHECK (dia_semana BETWEEN 0 AND 6),   -- 0=domingo, 6=sábado
  dia_mes    int         CHECK (dia_mes    BETWEEN 1 AND 31),
  descricao  text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.8 ciclos — período de coleta de disponibilidade e geração de escala
CREATE TABLE ciclos (
  id                       uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  ministerio_id            uuid        NOT NULL REFERENCES ministerios(id) ON DELETE CASCADE,
  nome                     text        NOT NULL,
  data_inicio              date        NOT NULL,
  data_fim                 date        NOT NULL,
  deadline_disponibilidade timestamptz NOT NULL,
  status                   text        NOT NULL DEFAULT 'rascunho'
                                       CHECK (status IN ('rascunho','coletando','fechado','escalado','publicado')),
  created_at               timestamptz NOT NULL DEFAULT now(),
  CHECK (data_fim >= data_inicio)
);

-- 1.9 celebracoes — cada missa/celebração dentro de um ciclo
CREATE TABLE celebracoes (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  ciclo_id            uuid        NOT NULL REFERENCES ciclos(id) ON DELETE CASCADE,
  data                date        NOT NULL,
  horario             time        NOT NULL,
  tipo_missa          text,
  link_spotify        text,
  leituras_liturgicas text,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- 1.10 disponibilidades — resposta do membro para uma celebração
CREATE TABLE disponibilidades (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  membro_id      uuid        NOT NULL REFERENCES membros(id)     ON DELETE CASCADE,
  celebracao_id  uuid        NOT NULL REFERENCES celebracoes(id) ON DELETE CASCADE,
  disponivel     boolean     NOT NULL,
  origem         text        NOT NULL CHECK (origem IN ('whatsapp','portal')),
  mensagem_bruta text,                  -- texto original do WhatsApp antes da interpretação IA
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (membro_id, celebracao_id)     -- uma resposta por membro por celebração
);

-- 1.11 escalas — resultado do algoritmo de justiça
CREATE TABLE escalas (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  celebracao_id           uuid        NOT NULL REFERENCES celebracoes(id)  ON DELETE CASCADE,
  ministerio_id           uuid        NOT NULL REFERENCES ministerios(id)  ON DELETE CASCADE,
  membro_id               uuid        NOT NULL REFERENCES membros(id)      ON DELETE CASCADE,
  status                  text        NOT NULL DEFAULT 'pendente'
                                      CHECK (status IN ('pendente','confirmado','pediu_troca','substituido')),
  justificativa_algoritmo text,        -- log de por que o algoritmo escolheu este membro
  created_at              timestamptz NOT NULL DEFAULT now()
);

-- 1.12 substituicoes — pedido de troca após publicação da escala
CREATE TABLE substituicoes (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  escala_id           uuid        NOT NULL REFERENCES escalas(id)  ON DELETE CASCADE,
  solicitado_por      uuid        NOT NULL REFERENCES membros(id)  ON DELETE CASCADE,
  substituto_sugerido uuid        REFERENCES membros(id)           ON DELETE SET NULL,
  status              text        NOT NULL DEFAULT 'pendente'
                                  CHECK (status IN ('pendente','aceito','recusado')),
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- 1.13 mensagens_whatsapp — log completo de conversas (LGPD: dados sensíveis)
CREATE TABLE mensagens_whatsapp (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  membro_id  uuid        NOT NULL REFERENCES membros(id) ON DELETE CASCADE,
  direcao    text        NOT NULL CHECK (direcao IN ('entrada','saida')),
  conteudo   text        NOT NULL,
  tipo       text        NOT NULL CHECK (tipo IN (
                           'disponibilidade',
                           'resposta_disponibilidade',
                           'notificacao_escala',
                           'confirmacao',
                           'lembrete'
                         )),
  status     text        NOT NULL DEFAULT 'enviado'
                         CHECK (status IN ('enviado','entregue','falhou')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =============================================================================
-- 2. ÍNDICES
-- =============================================================================

-- Lookups frequentes por tenant
CREATE INDEX idx_usuarios_paroquia    ON usuarios(paroquia_id);
CREATE INDEX idx_ministerios_paroquia ON ministerios(paroquia_id);
CREATE INDEX idx_membros_paroquia     ON membros(paroquia_id);

-- Identificação rápida de membro por número WhatsApp (recebimento de mensagem)
CREATE INDEX idx_membros_whatsapp     ON membros(whatsapp);

-- Algoritmo de justiça e geração de escala
CREATE INDEX idx_excecoes_membro      ON excecoes_recorrentes(membro_id);
CREATE INDEX idx_ciclos_ministerio    ON ciclos(ministerio_id);
CREATE INDEX idx_ciclos_status        ON ciclos(status);
CREATE INDEX idx_celebracoes_ciclo    ON celebracoes(ciclo_id);
CREATE INDEX idx_celebracoes_data     ON celebracoes(data);
CREATE INDEX idx_dispon_membro        ON disponibilidades(membro_id);
CREATE INDEX idx_dispon_celebracao    ON disponibilidades(celebracao_id);
CREATE INDEX idx_escalas_celebracao   ON escalas(celebracao_id);
CREATE INDEX idx_escalas_ministerio   ON escalas(ministerio_id);
CREATE INDEX idx_escalas_membro       ON escalas(membro_id);
CREATE INDEX idx_escalas_status       ON escalas(status);
CREATE INDEX idx_substituicoes_escala ON substituicoes(escala_id);

-- Log WhatsApp — ordenação cronológica e busca por membro
CREATE INDEX idx_msgs_membro      ON mensagens_whatsapp(membro_id);
CREATE INDEX idx_msgs_created_at  ON mensagens_whatsapp(created_at DESC);

-- =============================================================================
-- 3. FUNÇÃO HELPER — auth_paroquia_id()
-- =============================================================================
-- Retorna a paroquia_id do usuário autenticado.
-- SECURITY DEFINER garante que a função lê a tabela usuarios mesmo quando
-- o RLS da tabela bloquearia o acesso direto.
-- =============================================================================

CREATE OR REPLACE FUNCTION auth_paroquia_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT paroquia_id
  FROM   usuarios
  WHERE  id = auth.uid()
$$;

-- =============================================================================
-- 4. ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE paroquias            ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios             ENABLE ROW LEVEL SECURITY;
ALTER TABLE ministerios          ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuario_ministerio   ENABLE ROW LEVEL SECURITY;
ALTER TABLE membros              ENABLE ROW LEVEL SECURITY;
ALTER TABLE membro_ministerio    ENABLE ROW LEVEL SECURITY;
ALTER TABLE excecoes_recorrentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ciclos               ENABLE ROW LEVEL SECURITY;
ALTER TABLE celebracoes          ENABLE ROW LEVEL SECURITY;
ALTER TABLE disponibilidades     ENABLE ROW LEVEL SECURITY;
ALTER TABLE escalas              ENABLE ROW LEVEL SECURITY;
ALTER TABLE substituicoes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE mensagens_whatsapp   ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 4.1 paroquias — coordenador enxerga apenas a sua paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY paroquias_select ON paroquias
  FOR SELECT TO authenticated
  USING (id = auth_paroquia_id());

-- -----------------------------------------------------------------------------
-- 4.2 usuarios — CRUD restrito à mesma paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY usuarios_select ON usuarios
  FOR SELECT TO authenticated
  USING (paroquia_id = auth_paroquia_id());

CREATE POLICY usuarios_insert ON usuarios
  FOR INSERT TO authenticated
  WITH CHECK (paroquia_id = auth_paroquia_id());

CREATE POLICY usuarios_update ON usuarios
  FOR UPDATE TO authenticated
  USING     (paroquia_id = auth_paroquia_id())
  WITH CHECK (paroquia_id = auth_paroquia_id());

CREATE POLICY usuarios_delete ON usuarios
  FOR DELETE TO authenticated
  USING (paroquia_id = auth_paroquia_id());

-- -----------------------------------------------------------------------------
-- 4.3 ministerios — CRUD restrito à mesma paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY ministerios_select ON ministerios
  FOR SELECT TO authenticated
  USING (paroquia_id = auth_paroquia_id());

CREATE POLICY ministerios_insert ON ministerios
  FOR INSERT TO authenticated
  WITH CHECK (paroquia_id = auth_paroquia_id());

CREATE POLICY ministerios_update ON ministerios
  FOR UPDATE TO authenticated
  USING     (paroquia_id = auth_paroquia_id())
  WITH CHECK (paroquia_id = auth_paroquia_id());

CREATE POLICY ministerios_delete ON ministerios
  FOR DELETE TO authenticated
  USING (paroquia_id = auth_paroquia_id());

-- -----------------------------------------------------------------------------
-- 4.4 usuario_ministerio — vinculações de coordenadores da mesma paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY usuario_ministerio_select ON usuario_ministerio
  FOR SELECT TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY usuario_ministerio_insert ON usuario_ministerio
  FOR INSERT TO authenticated
  WITH CHECK (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY usuario_ministerio_delete ON usuario_ministerio
  FOR DELETE TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.5 membros — SERVICE ROLE ONLY
-- Membros não têm conta no Supabase Auth. Todo acesso a esta tabela
-- ocorre via backend Fastify usando a service role key (bypassa RLS).
-- Nenhuma policy para `authenticated` → acesso direto via anon/JWT negado.
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- 4.6 membro_ministerio — via ministério da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY membro_ministerio_select ON membro_ministerio
  FOR SELECT TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY membro_ministerio_insert ON membro_ministerio
  FOR INSERT TO authenticated
  WITH CHECK (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY membro_ministerio_delete ON membro_ministerio
  FOR DELETE TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.7 excecoes_recorrentes — via membro da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY excecoes_select ON excecoes_recorrentes
  FOR SELECT TO authenticated
  USING (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY excecoes_insert ON excecoes_recorrentes
  FOR INSERT TO authenticated
  WITH CHECK (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY excecoes_update ON excecoes_recorrentes
  FOR UPDATE TO authenticated
  USING (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY excecoes_delete ON excecoes_recorrentes
  FOR DELETE TO authenticated
  USING (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.8 ciclos — via ministério da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY ciclos_select ON ciclos
  FOR SELECT TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY ciclos_insert ON ciclos
  FOR INSERT TO authenticated
  WITH CHECK (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY ciclos_update ON ciclos
  FOR UPDATE TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  )
  WITH CHECK (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY ciclos_delete ON ciclos
  FOR DELETE TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.9 celebracoes — via ciclo → ministério da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY celebracoes_select ON celebracoes
  FOR SELECT TO authenticated
  USING (
    ciclo_id IN (
      SELECT c.id
      FROM   ciclos       c
      JOIN   ministerios  m ON m.id = c.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY celebracoes_insert ON celebracoes
  FOR INSERT TO authenticated
  WITH CHECK (
    ciclo_id IN (
      SELECT c.id
      FROM   ciclos       c
      JOIN   ministerios  m ON m.id = c.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY celebracoes_update ON celebracoes
  FOR UPDATE TO authenticated
  USING (
    ciclo_id IN (
      SELECT c.id
      FROM   ciclos       c
      JOIN   ministerios  m ON m.id = c.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  )
  WITH CHECK (
    ciclo_id IN (
      SELECT c.id
      FROM   ciclos       c
      JOIN   ministerios  m ON m.id = c.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY celebracoes_delete ON celebracoes
  FOR DELETE TO authenticated
  USING (
    ciclo_id IN (
      SELECT c.id
      FROM   ciclos       c
      JOIN   ministerios  m ON m.id = c.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.10 disponibilidades — via membro da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY disponibilidades_select ON disponibilidades
  FOR SELECT TO authenticated
  USING (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY disponibilidades_insert ON disponibilidades
  FOR INSERT TO authenticated
  WITH CHECK (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY disponibilidades_update ON disponibilidades
  FOR UPDATE TO authenticated
  USING (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY disponibilidades_delete ON disponibilidades
  FOR DELETE TO authenticated
  USING (
    membro_id IN (
      SELECT id FROM membros WHERE paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.11 escalas — via ministério da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY escalas_select ON escalas
  FOR SELECT TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY escalas_insert ON escalas
  FOR INSERT TO authenticated
  WITH CHECK (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY escalas_update ON escalas
  FOR UPDATE TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  )
  WITH CHECK (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY escalas_delete ON escalas
  FOR DELETE TO authenticated
  USING (
    ministerio_id IN (
      SELECT id FROM ministerios WHERE paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.12 substituicoes — via escala → ministério da paróquia
-- -----------------------------------------------------------------------------
CREATE POLICY substituicoes_select ON substituicoes
  FOR SELECT TO authenticated
  USING (
    escala_id IN (
      SELECT e.id
      FROM   escalas      e
      JOIN   ministerios  m ON m.id = e.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY substituicoes_insert ON substituicoes
  FOR INSERT TO authenticated
  WITH CHECK (
    escala_id IN (
      SELECT e.id
      FROM   escalas      e
      JOIN   ministerios  m ON m.id = e.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY substituicoes_update ON substituicoes
  FOR UPDATE TO authenticated
  USING (
    escala_id IN (
      SELECT e.id
      FROM   escalas      e
      JOIN   ministerios  m ON m.id = e.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

CREATE POLICY substituicoes_delete ON substituicoes
  FOR DELETE TO authenticated
  USING (
    escala_id IN (
      SELECT e.id
      FROM   escalas      e
      JOIN   ministerios  m ON m.id = e.ministerio_id
      WHERE  m.paroquia_id = auth_paroquia_id()
    )
  );

-- -----------------------------------------------------------------------------
-- 4.13 mensagens_whatsapp — SERVICE ROLE ONLY
-- Dados sensíveis (LGPD). Acesso exclusivo via backend com service role.
-- Nenhuma policy para `authenticated` → acesso direto via JWT negado.
-- -----------------------------------------------------------------------------

-- =============================================================================
-- FIM DA MIGRATION 001
-- =============================================================================

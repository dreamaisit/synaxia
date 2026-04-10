// Tipos base — espelham o schema do banco

export type Paroquia = {
  id: string
  nome: string
  slug: string
  created_at: string
}

export type Usuario = {
  id: string
  paroquia_id: string
  nome: string
  email: string
  papel: 'admin' | 'coordenador'
  created_at: string
}

export type Ministerio = {
  id: string
  paroquia_id: string
  nome: string
  descricao: string | null
  created_at: string
}

export type Membro = {
  id: string
  paroquia_id: string
  nome: string
  telefone: string // identificador WhatsApp
  ativo: boolean
  created_at: string
}

export type ExcecaoRecorrente = {
  id: string
  membro_id: string
  tipo: 'dia_semana' | 'dia_mes' | 'ultimo_dia_semana_mes'
  dia_semana: number | null // 0=domingo ... 6=sábado
  dia_mes: number | null    // 1–31
  descricao: string
  created_at: string
}

export type Escala = {
  id: string
  paroquia_id: string
  ministerio_id: string
  data: string // ISO date
  status: 'rascunho' | 'publicada' | 'encerrada'
  created_at: string
}

export type EscalaMembro = {
  id: string
  escala_id: string
  membro_id: string
  status: 'pendente' | 'confirmado' | 'recusado'
  created_at: string
}

export type Disponibilidade = {
  id: string
  membro_id: string
  data_inicio: string
  data_fim: string
  disponivel: boolean
  created_at: string
}

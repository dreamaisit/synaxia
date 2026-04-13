# Synaxia — Contexto do Projeto

## O que é
Plataforma web de gestão de escalas pastorais para paróquias católicas.

## Stack
- Frontend: Next.js com TypeScript
- Backend: Node.js com Fastify
- Banco: PostgreSQL via Supabase (RLS multi-tenant)
- Auth: Supabase Auth
- WhatsApp: Baileys (piloto) → WhatsApp Business API (escala)
- Agente IA: OpenAI GPT-4o mini para interpretação de disponibilidade
- Deploy: Vercel (frontend) + Railway ou Render (backend)

## Decisões importantes
- Membro nunca faz login obrigatório — interage via WhatsApp
- Algoritmo de justiça: prioridade por quem serviu há mais tempo, desempate aleatório
- Camada de WhatsApp é isolada — troca de Baileys por API oficial sem reescrita
- Multi-tenant: cada paróquia é um tenant isolado por RLS no Supabase
- LGPD: dados sensíveis criptografados, export e deleção suportados

## Regras para o Claude Code
- Sempre mostre o plano antes de executar
- Uma feature por vez
- Sempre escreva testes após cada feature
- Nunca aplique migrações de banco sem minha aprovação explícita
- Faça commits após cada feature funcionando

# Nornir

## Visão Geral

Nornir é um assistente inteligente de agenda que conecta suas fontes de informação (email, calendários, notas) e emite alertas contextuais no momento certo. Ele não apenas mostra seus compromissos — ele **entende** seu tempo.

## Nome e Mitologia

O nome vem das **Nornir** — as três Nornas da mitologia nórdica que governam o destino:

- **Urd** (Urðr) → Passado — o que já aconteceu
- **Verdandi** (Verðandi) → Presente — o que está acontecendo
- **Skuld** → Futuro — o que deverá ser

Essas três dimensões organizam todos os eventos da app.

## O Problema

Hoje vivemos em um mar de informações fragmentadas:
- Compromissos no Google Calendar, Apple Calendar, Outlook
- Lembretes em apps de TODO
- Emails importantes se perdem entre newsletters
- Notas em apps isolados
- Lembretes que chegam no momento errado (ou nunca chegam)

Não existe uma camada inteligente que **junte tudo** e te avise no momento certo.

## A Solução

Nornir é essa camada inteligente. Ele:

1. **Conecta** suas fontes via Composio/Nango (email, calendários, notas)
2. **Coleta** compromissos, anotações e lembretes de todas as fontes
3. **Classifica** cada evento nas três dimensões temporais:
   - **Urd**: eventos passados — para análise de padrões e hábitos
   - **Verdandi**: eventos de hoje — para ações imediatas
   - **Skuld**: eventos futuros — para planejamento e lembretes
4. **Analisa** com AI (LangGraph + OpenRouter) para entender contexto e prioridade
5. **Emite alertas** inteligentes — no momento certo, com a informação certa

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Runtime | Node.js |
| AI/Orchestration | LangGraph |
| LLM Provider | OpenRouter |
| Integrações | Composio, Nango |
| Database | A definir (sugestão: Postgres) |
| Frontend | A definir |

## Funcionalidades Core

### Urd (Passado)
- Histórico de compromissos
- Análise de padrões ("você sempre adia reuniões de segunda")
- Resumo semanal/mensal automático

### Verdandi (Presente)
- Dashboard do dia
- Alertas em tempo real
- Status de compromissos em andamento

### Skuld (Futuro)
- Lembretes inteligentes (não apenas "daqui a 30 min")
- Sugestões de reagendamento
- Previsão de conflitos de agenda
- Notificações proativas baseadas em contexto

### AI Layer
- Priorização automática de eventos
- Detecção de conflitos
- Sugestões de tempo livre
- Resumo inteligente de emails relevantes para compromissos

## Arquitetura Conceitual

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   URD       │     │  VERDANDI   │     │   SKULD     │
│  (Passado)  │     │  (Presente) │     │  (Futuro)   │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                    ┌──────┴──────┐
                    │   NORNIR    │
                    │  AI Engine  │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
        ┌─────┴─────┐ ┌───┴───┐ ┌─────┴─────┐
        │ Composio   │ │ Nango │ │ OpenRouter │
        │ (Email,    │ │ (OAuth│ │ (LLM)     │
        │ Calendar)  │ │ mgmt) │ │           │
        └───────────┘ └───────┘ └───────────┘
```

## Status

- [x] Definição do nome
- [x] Repository criado
- [ ] Arquitetura técnica detalhada
- [ ] Setup do projeto (package.json, tsconfig, etc.)
- [ ] Schema do banco de dados
- [ ] Integração Composio
- [ ] AI Engine (LangGraph)
- [ ] Frontend
- [ ] Sistema de alertas

# FinTrack Pro — Gestão Financeira e Reembolsos Corporativos

**FinTrack Pro** é uma aplicação web full-stack estruturada em monorepo (`/frontend` e `/backend`) para solicitação, aprovação, auditoria e conciliação de reembolsos corporativos.

O projeto foi desenhado como alvo de estudo realista para **Engenharia de Segurança e Modelagem de Ameaças (STRIDE)**, contemplando fluxos típicos de sistemas corporativos: autenticação stateless via JWT, controle de acesso baseado em papéis (RBAC), persistência relacional em SQLite, trilha de auditoria, exportação de relatórios e integração assíncrona via Webhook externo.

---

## Sumário

- [Stack Tecnológica](#stack-tecnológica)
- [Arquitetura do Sistema](#arquitetura-do-sistema)
- [Estrutura do Monorepo](#estrutura-do-monorepo)
- [Instalação e Execução Local](#instalação-e-execução-local)
- [Credenciais Iniciais (Seed Automático)](#credenciais-iniciais-seed-automático)
- [Endpoints da API e Fluxos de Dados](#endpoints-da-api-e-fluxos-de-dados)
- [Modelagem de Ameaças (STRIDE)](#modelagem-de-ameaças-stride)

---

## Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend (`/frontend`)** | React 18+, Vite, TypeScript, Tailwind CSS, Lucide Icons, React Router DOM, Axios |
| **Backend (`/backend`)** | Node.js, Express, TypeScript (`tsx`), SQLite (`better-sqlite3`), `jsonwebtoken` (JWT), `bcryptjs`, `cors`, `dotenv` |

---

## Arquitetura do Sistema

```mermaid
flowchart LR
    subgraph Client ["Cliente (Navegador)"]
        FE["Frontend SPA\n(React + Vite + Tailwind)"]
    end

    subgraph AppServer ["Servidor de Aplicação (Backend)"]
        API["API REST\n(Node.js + Express + TS)"]
        AUTH["Middleware JWT & RBAC"]
        AUDIT["Serviço de Auditoria"]
    end

    subgraph Storage ["Armazenamento Local"]
        DB[("Banco SQLite\nusers, expenses, audit_logs")]
    end

    subgraph External ["Serviço Externo"]
        GW["Gateway de Pagamento\n(Simulação de Webhook)"]
    end

    FE -- "HTTPS/HTTP + Bearer JWT\n(JSON / CSV)" --> API
    API --> AUTH
    AUTH --> DB
    API --> AUDIT
    AUDIT --> DB
    GW -- "POST /api/webhooks/payment-callback\n(JSON Payload)" --> API
```

### Descrição dos Componentes

1. **Frontend (`/frontend` — SPA React + TypeScript):**
   - Interface web consumindo a API REST via `Axios`.
   - Armazena o token JWT e metadados da sessão do usuário no `localStorage` para autenticação nas requisições subsequentes (`Authorization: Bearer <token>`).
   - Renderiza visões e controles condicionais conforme o perfil (`colaborador` vs. `gestor`), incluindo dashboard de métricas, criação de despesas, aprovação/rejeição, visualização de detalhes, exportação de relatórios (JSON/CSV) e trilha de auditoria.

2. **API REST (`/backend` — Node.js + Express + TypeScript):**
   - Expõe endpoints organizados por domínio (`/api/auth`, `/api/expenses`, `/api/reports`, `/api/audit-logs`, `/api/webhooks`).
   - Implementa autenticação via JWT (`jsonwebtoken`), hash de senhas com `bcryptjs` e middleware de autorização por papel (`colaborador` e `gestor`).
   - Valida payloads de entrada, centraliza tratamento de erros e registra eventos críticos na tabela `audit_logs`.

3. **Banco de Dados SQLite (`better-sqlite3`):**
   - Armazenamento local em arquivo único configurado por `DATABASE_URL` (padrão `./data/fintrack.db`).
   - Contém três tabelas principais com integridade referencial (`PRAGMA foreign_keys = ON`):
     - `users`: contas, credenciais com hash bcrypt e papel (`colaborador` | `gestor`).
     - `expenses`: solicitações de reembolso, status de aprovação, status de pagamento e referência de transação.
     - `audit_logs`: histórico imutável (append-only na aplicação) de ações críticas (login, cadastro, criação, aprovação/rejeição, exportação e callbacks de webhook).
   - Executa inicialização de schema e **seed automático idempotente** ao iniciar o servidor.

4. **Gateway de Pagamento Externo (Simulação de Webhook):**
   - Representa um sistema parceiro externo que notifica assincronamente a liquidação ou falha de um reembolso aprovado através do endpoint `POST /api/webhooks/payment-callback`.
   - Atualiza `payment_status` e `transaction_id` da despesa correspondente e grava um registro de auditoria (`WEBHOOK_PAYMENT_RECEIVED`).

---

## Estrutura do Monorepo

```text
.
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── config/
│       │   └── env.ts
│       ├── db/
│       │   ├── database.ts
│       │   └── seed.ts
│       ├── middleware/
│       │   ├── auth.ts
│       │   └── errorHandler.ts
│       ├── routes/
│       │   ├── audit.routes.ts
│       │   ├── auth.routes.ts
│       │   ├── expenses.routes.ts
│       │   ├── reports.routes.ts
│       │   └── webhooks.routes.ts
│       ├── services/
│       │   └── audit.service.ts
│       ├── types/
│       │   └── index.ts
│       └── server.ts
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── components/
        │   ├── AuditLogsTable.tsx
        │   ├── ExpenseDetailModal.tsx
        │   ├── ExpenseFormModal.tsx
        │   ├── ExpensesTable.tsx
        │   ├── Navbar.tsx
        │   └── SummaryCards.tsx
        ├── contexts/
        │   └── AuthContext.tsx
        ├── pages/
        │   ├── AuditPage.tsx
        │   ├── DashboardPage.tsx
        │   └── LoginPage.tsx
        ├── services/
        │   └── api.ts
        ├── types/
        │   └── index.ts
        ├── utils/
        │   └── format.ts
        ├── App.tsx
        ├── index.css
        └── main.tsx
```

---

## Instalação e Execução Local

### Pré-requisitos
- **Node.js** 18+ (recomendado LTS ou superior)
- **npm** 9+

### 1. Configurar e iniciar o Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

> No Windows PowerShell, use `Copy-Item .env.example .env` no lugar de `cp`.
> Caso o arquivo `.env` não seja criado, o backend utiliza valores padrão de desenvolvimento e cria o banco automaticamente em `./data/fintrack.db`.

O servidor será iniciado em `http://localhost:3001`.

### 2. Configurar e iniciar o Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A aplicação web estará disponível em `http://localhost:5173`.

### 3. Scripts de Validação e Build

```bash
# Backend
cd backend
npm run typecheck
npm run build

# Frontend
cd frontend
npm run typecheck
npm run build
```

---

## Credenciais Iniciais (Seed Automático)

Na primeira execução do backend, os seguintes usuários e lançamentos de exemplo são criados automaticamente no SQLite:

| Perfil (`role`) | E-mail | Senha | Permissões |
| :--- | :--- | :--- | :--- |
| **Gestor** (`gestor`) | `gestor@fintrack.local` | `Senha@123` | Visualizar todas as despesas, aprovar/rejeitar, exportar consolidado, visualizar auditoria e simular webhook |
| **Colaborador** (`colaborador`) | `user@fintrack.local` | `Senha@123` | Criar despesas, visualizar apenas suas despesas e exportar suas despesas aprovadas |

---

## Endpoints da API e Fluxos de Dados

Base URL padrão: `http://localhost:3001/api`

### 1. Saúde da Aplicação
| Método | Endpoint | Autenticação | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Pública | Verifica disponibilidade da API |

### 2. Autenticação e Sessão
| Método | Endpoint | Autenticação | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Pública | Cadastra novo usuário (`name`, `email`, `password`, opcional `role`), gera hash bcrypt e retorna JWT |
| `POST` | `/api/auth/login` | Pública | Valida credenciais, registra auditoria (`USER_LOGIN` / `USER_LOGIN_FAILED`) e retorna JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Retorna dados do usuário autenticado |

**Fluxo de Autenticação:**
`Cliente → POST /api/auth/login → Consulta users (SQLite) → Verifica senha (bcrypt) → Assina JWT (HS256) → Registra audit_logs → Retorna { token, user }`

### 3. Gestão de Despesas e Reembolsos
| Método | Endpoint | Autenticação / Papel | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/expenses` | Bearer JWT (`colaborador` / `gestor`) | Lista despesas (`colaborador` vê apenas as próprias; `gestor` vê todas). Aceita filtros `?status=` e `?category=` |
| `POST` | `/api/expenses` | Bearer JWT (`colaborador` / `gestor`) | Cria nova solicitação de reembolso (`title`, `category`, `amount`, `description`, `receiptRef`) com status `pendente` |
| `GET` | `/api/expenses/:id` | Bearer JWT (dono ou `gestor`) | Retorna detalhes completos de uma despesa específica |
| `PATCH` | `/api/expenses/:id/status` | Bearer JWT (`gestor`) | Atualiza status (`pendente`, `aprovado`, `rejeitado`), grava revisor/data e registra auditoria |

**Fluxo de Criação e Aprovação:**
1. `Colaborador → POST /api/expenses → Valida JWT e payload → Insere em expenses (status: pendente) → Registra EXPENSE_CREATED em audit_logs`
2. `Gestor → PATCH /api/expenses/:id/status → Valida JWT + role === 'gestor' → Atualiza status/reviewed_by → Registra EXPENSE_APPROVED / EXPENSE_REJECTED em audit_logs`

### 4. Relatórios e Auditoria
| Método | Endpoint | Autenticação / Papel | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reports/export` | Bearer JWT (`colaborador` / `gestor`) | Exporta despesas com status `aprovado` em JSON (`?format=json`, padrão) ou CSV (`?format=csv`). Registra `REPORT_EXPORTED` em `audit_logs` |
| `GET` | `/api/audit-logs` | Bearer JWT (`gestor`) | Lista os registros recentes da tabela `audit_logs` |

### 5. Integração Externa (Webhook de Pagamento)
| Método | Endpoint | Autenticação | Descrição |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/webhooks/payment-callback` | Pública (Gateway Externo) | Recebe confirmação de pagamento via JSON (`expenseId`, `transactionId`, `status`), atualiza `payment_status` e registra `WEBHOOK_PAYMENT_RECEIVED` em `audit_logs` |

**Exemplo de simulação via `curl`:**
```bash
curl -X POST http://localhost:3001/api/webhooks/payment-callback \
  -H "Content-Type: application/json" \
  -d '{
    "expenseId": 1,
    "transactionId": "TXN-2026-998877",
    "status": "pago"
  }'
```

---

## Modelagem de Ameaças (STRIDE)

> Esta tabela está preparada para o exercício de análise de ameaças sobre os componentes, fronteiras de confiança e fluxos de dados do **FinTrack Pro**.

| Elemento/Fluxo | Categoria STRIDE | Ameaça Identificada | Impacto | Mitigação Proposta |
| :--- | :--- | :--- | :--- | :--- |
| | | | | |

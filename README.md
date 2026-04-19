# Controle Financeiro

Aplicacao completa de controle de gastos pessoais com Next.js, React, Tailwind CSS, Auth.js com Google OAuth, Prisma ORM e PostgreSQL.

## 1. Arquitetura escolhida

- **Frontend e backend:** Next.js App Router com React Server Components.
- **UI:** Tailwind CSS 4, componentes responsivos e estados de loading/empty/error.
- **Autenticacao:** Auth.js/NextAuth v5 com Google OAuth e sessoes persistidas no PostgreSQL.
- **Banco:** PostgreSQL com Prisma ORM 7 e migration versionada.
- **Mutacoes:** Server Actions para CRUD de gastos, categorias e perfil.
- **Autorizacao:** `proxy.ts` para redirecionamento inicial e `requireUser()`/`requireUserId()` em toda leitura ou mutacao protegida.
- **Graficos:** Recharts no client, recebendo dados agregados no server.
- **Deploy:** pronto para Vercel ou qualquer host compativel com Next.js em runtime Node.

## 2. Estrutura de pastas

```txt
.
+-- app/
|   +-- (app)/
|   |   +-- categories/
|   |   |   +-- actions.ts
|   |   |   +-- page.tsx
|   |   +-- dashboard/
|   |   |   +-- page.tsx
|   |   +-- expenses/
|   |   |   +-- [id]/edit/page.tsx
|   |   |   +-- actions.ts
|   |   |   +-- new/page.tsx
|   |   |   +-- page.tsx
|   |   +-- monthly/
|   |   |   +-- actions.ts
|   |   |   +-- loading.tsx
|   |   |   +-- page.tsx
|   |   +-- profile/
|   |   |   +-- actions.ts
|   |   |   +-- page.tsx
|   |   +-- reserve/
|   |   |   +-- actions.ts
|   |   |   +-- loading.tsx
|   |   |   +-- page.tsx
|   |   +-- wedding/
|   |   |   +-- page.tsx
|   |   +-- layout.tsx
|   |   +-- loading.tsx
|   +-- api/auth/[...nextauth]/route.ts
|   +-- login/page.tsx
|   +-- globals.css
|   +-- layout.tsx
|   +-- page.tsx
+-- components/
|   +-- ui/
|   |   +-- confirm-submit-button.tsx
|   |   +-- empty-state.tsx
|   |   +-- form-error.tsx
|   |   +-- submit-button.tsx
|   +-- app-shell.tsx
|   +-- category-manager.tsx
|   +-- dashboard-charts.tsx
|   +-- expense-form.tsx
|   +-- monthly-entry-form.tsx
|   +-- nav-link.tsx
|   +-- profile-form.tsx
|   +-- reserve-entry-form.tsx
+-- lib/
|   +-- constants.ts
|   +-- default-categories.ts
|   +-- format.ts
|   +-- prisma.ts
|   +-- reserve.ts
|   +-- session.ts
+-- prisma/
|   +-- migrations/20260418120000_init/migration.sql
|   +-- migrations/20260419113000_import_spreadsheet_fields/migration.sql
|   +-- migrations/20260419143000_add_reserve_entries/migration.sql
|   +-- schema.prisma
+-- scripts/
|   +-- import-finance-xlsx.ps1
+-- types/next-auth.d.ts
+-- auth.ts
+-- proxy.ts
+-- docker-compose.yml
+-- prisma.config.ts
+-- next.config.ts
+-- package.json
+-- .env.example
```

## 3. Modelagem do banco

### Auth.js

- `User`: usuario autenticado pelo Google.
- `Account`: conta OAuth vinculada ao usuario.
- `Session`: sessao persistida no banco.
- `VerificationToken`: suporte Auth.js.
- `Authenticator`: suporte futuro a WebAuthn/passkeys.

### Dominio financeiro

- `Category`
  - `id`
  - `userId`
  - `name`
  - `color`
  - `type`: `EXPENSE` ou `INCOME`
  - `createdAt`
  - `updatedAt`

- `WeddingGuest`
  - convidados importados da aba de casamento.
  - campos principais: `name`, `side`, `status`, `sourceSheet`, `sourceRow`.

- `WeddingTask`
  - tarefas e custos planejados da aba de casamento.
  - campos principais: `title`, `plannedAmount`, `dueDate`, `notes`.

- `SpreadsheetNote`
  - resumos, saldos e observacoes da planilha que nao sao lancamentos diretos.
  - campos principais: `title`, `value`, `note`, `sourceSheet`, `sourceRow`.
  - chave unica opcional: `importKey`

- `ReserveEntry`
  - valores guardados separados de gastos e receitas.
  - campos principais: `title`, `amount`, `date`, `person`, `installment`, `notes`, `sourceSheet`, `sourceRow`.
  - chave unica opcional: `importKey`

- `Expense`
  - `id`
  - `userId`
  - `categoryId`
  - `title`
  - `amount`: `Decimal(12,2)`
  - `date`
  - `notes`
  - `paymentMethod`: `CREDIT_CARD`, `DEBIT_CARD`, `PIX`, `CASH`, `BANK_TRANSFER`, `BANK_SLIP`, `OTHER`
  - `type`: `EXPENSE` ou `INCOME`
  - `status`: `PAID`, `PENDING`, `CANCELLED`
  - `createdAt`
  - `updatedAt`

## 4. Codigo completo por arquivo

O codigo completo esta nos arquivos do projeto. Os principais caminhos sao:

- `app/page.tsx`: landing page publica.
- `app/login/page.tsx`: tela de login com Google.
- `app/api/auth/[...nextauth]/route.ts`: rota Auth.js.
- `app/(app)/layout.tsx`: layout protegido.
- `app/(app)/dashboard/page.tsx`: resumo mensal, semanal e graficos.
- `app/(app)/expenses/page.tsx`: listagem, filtros e exclusao de gastos.
- `app/(app)/expenses/new/page.tsx`: criacao de gasto.
- `app/(app)/expenses/[id]/edit/page.tsx`: edicao de gasto.
- `app/(app)/expenses/actions.ts`: Server Actions do CRUD de gastos.
- `app/(app)/monthly/page.tsx`: controle e criacao de lancamentos mes a mes.
- `app/(app)/monthly/actions.ts`: Server Actions da aba mensal.
- `app/(app)/reserve/page.tsx`: controle separado de valores de reserva.
- `app/(app)/reserve/actions.ts`: Server Actions da aba Reserva.
- `app/(app)/categories/page.tsx`: CRUD de categorias.
- `app/(app)/categories/actions.ts`: Server Actions do CRUD de categorias.
- `app/(app)/profile/page.tsx`: tela de perfil.
- `app/(app)/profile/actions.ts`: atualizacao de perfil.
- `app/(app)/wedding/page.tsx`: convidados e tarefas do casamento importados da planilha.
- `components/expense-form.tsx`: formulario de gasto com validacoes.
- `components/monthly-entry-form.tsx`: formulario rapido para lancamentos por mes.
- `components/reserve-entry-form.tsx`: formulario para adicionar valores de reserva.
- `components/category-manager.tsx`: formulario e lista editavel de categorias.
- `components/dashboard-charts.tsx`: graficos Recharts.
- `components/app-shell.tsx`: navegacao responsiva e logout.
- `lib/prisma.ts`: Prisma Client singleton com adapter PostgreSQL.
- `lib/reserve.ts`: regras compartilhadas para separar reserva de lancamentos.
- `lib/session.ts`: protecao server-side de sessoes.
- `auth.ts`: Auth.js, Google provider, Prisma Adapter e categorias padrao no primeiro login.
- `proxy.ts`: protecao inicial de rotas privadas.
- `prisma/schema.prisma`: schema do banco.
- `prisma/migrations/20260418120000_init/migration.sql`: migration inicial.
- `prisma/migrations/20260419113000_import_spreadsheet_fields/migration.sql`: campos e tabelas de importacao.
- `prisma/migrations/20260419143000_add_reserve_entries/migration.sql`: tabela de reservas e migracao dos valores antigos.
- `scripts/import-finance-xlsx.ps1`: importador da planilha Excel local.

## 5. Autenticacao Google configurada

Variaveis usadas:

```env
AUTH_SECRET="PLACEHOLDER_GENERATE_WITH_NPX_AUTH_SECRET"
AUTH_GOOGLE_ID="PLACEHOLDER_GOOGLE_CLIENT_ID"
AUTH_GOOGLE_SECRET="PLACEHOLDER_GOOGLE_CLIENT_SECRET"
AUTH_URL="http://localhost:3000"
```

Callback local autorizado no Google Cloud:

```txt
http://localhost:3000/api/auth/callback/google
```

Callback de producao:

```txt
https://PLACEHOLDER_DEPLOY_DOMAIN/api/auth/callback/google
```

Origem JavaScript local:

```txt
http://localhost:3000
```

Origem JavaScript de producao:

```txt
https://PLACEHOLDER_DEPLOY_DOMAIN
```

## 6. Integracao com banco

O Prisma usa `DATABASE_URL` em `prisma.config.ts` e `lib/prisma.ts`.

Exemplo local:

```env
DATABASE_URL="postgresql://PLACEHOLDER_USER:PLACEHOLDER_PASSWORD@localhost:5432/PLACEHOLDER_DATABASE?schema=public"
```

O projeto usa `@prisma/adapter-pg`, requerido pela linha atual do Prisma 7 para PostgreSQL.

## 7. Setup local

1. Instale dependencias:

```bash
npm install
```

2. Copie o arquivo de ambiente:

```powershell
Copy-Item .env.example .env
```

3. Preencha os `PLACEHOLDER` em `.env`.

4. Suba o PostgreSQL local:

```bash
docker compose up -d
```

5. Gere o Prisma Client:

```bash
npm run db:generate
```

6. Aplique a migration:

```bash
npm run db:deploy
```

7. Rode em desenvolvimento:

```bash
npm run dev
```

8. Abra:

```txt
http://localhost:3000
```

## 8. Deploy passo a passo

### Vercel

1. Crie um banco PostgreSQL gerenciado, por exemplo Vercel Postgres, Neon, Supabase ou Railway.

2. Crie o projeto na Vercel apontando para este repositorio.

3. Configure as variaveis em **Project Settings > Environment Variables**:

```env
DATABASE_URL="postgresql://PLACEHOLDER_PROD_USER:PLACEHOLDER_PROD_PASSWORD@PLACEHOLDER_PROD_HOST:5432/PLACEHOLDER_PROD_DATABASE?schema=public"
AUTH_SECRET="PLACEHOLDER_PROD_AUTH_SECRET"
AUTH_GOOGLE_ID="PLACEHOLDER_GOOGLE_CLIENT_ID"
AUTH_GOOGLE_SECRET="PLACEHOLDER_GOOGLE_CLIENT_SECRET"
AUTH_URL="https://PLACEHOLDER_DEPLOY_DOMAIN"
```

4. Gere um segredo forte:

```bash
npx auth secret
```

5. No Google Cloud Console, adicione:

```txt
https://PLACEHOLDER_DEPLOY_DOMAIN
https://PLACEHOLDER_DEPLOY_DOMAIN/api/auth/callback/google
```

6. Aplique migrations no banco de producao antes do primeiro acesso:

```powershell
$env:DATABASE_URL="postgresql://PLACEHOLDER_PROD_USER:PLACEHOLDER_PROD_PASSWORD@PLACEHOLDER_PROD_HOST:5432/PLACEHOLDER_PROD_DATABASE?schema=public"
npm run db:deploy
Remove-Item Env:\DATABASE_URL
```

7. Publique:

```bash
npx vercel deploy --prod
```

### Build command

```bash
npm run build
```

### Start command

```bash
npm run start
```

## 9. Scripts

```json
{
  "dev": "next dev",
  "build": "prisma generate && next build",
  "start": "next start",
  "lint": "eslint",
  "db:generate": "prisma generate",
  "db:migrate": "prisma migrate dev",
  "db:deploy": "prisma migrate deploy",
  "db:studio": "prisma studio"
}
```

## 10. Importar a planilha local

Com Docker e banco rodando, aplique as migrations:

```powershell
npm run db:deploy
```

Depois rode o importador:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\import-finance-xlsx.ps1 -WorkbookPath "C:\Users\Samuel\Desktop\Controle financeiro 2025.xlsx"
```

O importador:

- associa os dados ao primeiro usuario cadastrado no banco, ou ao email informado com `-UserEmail`;
- cria categorias ausentes automaticamente;
- importa despesas e receitas das abas `2025`, `2026` e `2027`;
- importa valores de reserva para a tabela `ReserveEntry`, fora dos lancamentos de gastos;
- preserva `pessoa`, `parcela/classificacao`, aba e linha de origem;
- importa convidados e tarefas da aba de casamento;
- guarda resumos e observacoes no banco para auditoria;
- substitui apenas registros importados anteriormente, sem apagar lancamentos manuais.

Para importar para um usuario especifico:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\import-finance-xlsx.ps1 -UserEmail "PLACEHOLDER_EMAIL" -WorkbookPath "C:\Users\Samuel\Desktop\Controle financeiro 2025.xlsx"
```

## 11. Controle mensal

A aba `Mensal` fica em `/monthly` e foi criada para controlar os lancamentos mes a mes, no mesmo formato de uso da planilha importada.

Nessa tela voce pode:

- selecionar o mes no topo da pagina;
- navegar para o mes anterior ou seguinte;
- cadastrar despesa ou receita informando dia, titulo, valor, categoria, pessoa, parcela/classificacao, forma de pagamento, status e observacoes;
- acompanhar totais do mes por receitas, despesas, saldo e pendencias;
- visualizar resumo por pessoa;
- editar qualquer lancamento pela tela completa de edicao;
- excluir lancamentos do mes diretamente pela tabela.

Os registros criados nessa aba usam a mesma tabela `Expense`, entao aparecem automaticamente no dashboard, nos filtros de gastos e nos graficos.

## 12. Reserva

A aba `Reserva` fica em `/reserve` e concentra valores guardados sem misturar com `Gastos`, `Mensal` ou `Dashboard`.

Nessa tela voce pode:

- cadastrar um novo valor guardado;
- acompanhar a reserva acumulada;
- ver quanto foi reservado no mes atual;
- consultar valores importados da planilha;
- excluir lancamentos de reserva quando necessario.

As reservas importadas anteriormente como gastos sao movidas pela migration `20260419143000_add_reserve_entries` para `ReserveEntry` e removidas da tabela `Expense`.

## 13. Checklist final de publicacao

- [ ] `DATABASE_URL` de producao preenchida.
- [ ] `AUTH_SECRET` forte preenchido.
- [ ] `AUTH_GOOGLE_ID` preenchido.
- [ ] `AUTH_GOOGLE_SECRET` preenchido.
- [ ] `AUTH_URL` com dominio final.
- [ ] Google OAuth com origem e callback de producao.
- [ ] `npm run lint` passando.
- [ ] `npm run build` passando.
- [ ] `npm run db:deploy` executado no banco de producao.
- [ ] Primeiro login testado com Google.
- [ ] Criacao, edicao, filtro e exclusao de gastos testados.
- [ ] Criacao, edicao e exclusao de categorias testadas.
- [ ] Dashboard testado com registros reais.
- [ ] Layout validado em mobile e desktop.

## Referencias oficiais

- Next.js App Router: https://nextjs.org/docs/app/getting-started/installation
- Auth.js instalacao: https://authjs.dev/getting-started/installation?framework=next-js
- Auth.js Google Provider: https://authjs.dev/getting-started/providers/google
- Auth.js deployment: https://authjs.dev/getting-started/deployment
- Prisma 7 upgrade: https://www.prisma.io/docs/v6/orm/more/upgrades/to-v7
- Prisma generators: https://docs.prisma.io/docs/orm/prisma-schema/overview/generators
- Vercel environment variables: https://vercel.com/docs/environment-variables

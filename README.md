# Sistema de Operações Industrial

Sistema web para gestão de projetos industriais (ex.: usinas em regime de **Safra/Entressafra**), com:

- Criação de **projetos**
- Cadastro manual de **setores** e acompanhamento da **evolução individual** (gráfico)
- **Andamento geral** do projeto, registrado manualmente como `Safra` ou `Entressafra` (gráfico)
- Modal de **Absenteísmo**
- Controle de **Ordens de Serviço (OS)**: abertas, fechadas e total
- Cadastro de **empresas terceirizadas** e acompanhamento da evolução de cada uma
- Modal de **gastos com materiais e óleos**, com lançamento manual convertido em `gasto` ou `ganho` em R$
- **Exportação de relatório completo em Excel** (todas as informações do projeto, em abas)
- **Dois painéis**:
  - `/admin` — administrativo (cria, edita e exclui tudo)
  - `/consulta` — apenas consulta (painel geral e evolução individual, somente leitura)

---

## 1. Stack utilizada

- **Back-end:** Node.js + Express
- **Banco de dados:** MongoDB (Mongoose) — local ou MongoDB Atlas
- **Front-end:** HTML + CSS + JavaScript puro (sem build), gráficos com Chart.js via CDN
- **Exportação de relatório:** ExcelJS
- **Deploy sugerido:** Render (arquivo `render.yaml` incluso)

---

## 2. Estrutura de pastas

```
industrial-ops-system/
├── config/
│   └── db.js                # conexão com o MongoDB
├── middleware/
│   └── auth.js               # proteção das rotas administrativas
├── models/                   # schemas Mongoose
│   ├── Project.js
│   ├── Sector.js
│   ├── ProgressEntry.js
│   ├── Absenteeism.js
│   ├── ServiceOrder.js
│   ├── OutsourcedCompany.js
│   └── Expense.js
├── routes/                   # rotas REST (uma por recurso)
├── public/
│   ├── admin/                # painel administrativo (index.html + admin.js)
│   ├── consulta/              # painel de consulta (index.html + consulta.js)
│   └── shared/                # CSS e helper de API compartilhados
├── scripts/
│   └── seed.js                # popula o banco com dados de exemplo (opcional)
├── server.js                  # ponto de entrada da aplicação
├── render.yaml                 # configuração de deploy no Render
├── package.json
└── .env.example
```

---

## 3. Como rodar localmente

### Pré-requisitos
- Node.js 18+
- Uma instância do MongoDB (local, Docker, ou um cluster gratuito no [MongoDB Atlas](https://www.mongodb.com/atlas))

### Passos

```bash
# 1. Clonar o repositório
git clone https://github.com/SEU_USUARIO/industrial-ops-system.git
cd industrial-ops-system

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# edite o .env e informe MONGODB_URI e ADMIN_KEY

# 4. (Opcional) Popular o banco com dados de exemplo
npm run seed

# 5. Rodar o servidor
npm start
# ou, em desenvolvimento (com reload automático):
npm run dev
```

A aplicação sobe em `http://localhost:3000`, com:
- Painel administrativo: `http://localhost:3000/admin/`
- Painel de consulta: `http://localhost:3000/consulta/`

---

## 4. Autenticação administrativa

Não há um sistema de login de usuários — em vez disso, o **painel administrativo** exige uma
**chave (`ADMIN_KEY`)**, definida no `.env` do servidor. Essa chave deve ser digitada uma única vez
no campo "Chave administrativa" do painel `/admin` (ela fica salva no navegador via `localStorage`)
e é enviada em todas as requisições de criação/edição/exclusão através do header `x-admin-key`.

O **painel de consulta** (`/consulta`) usa apenas rotas de leitura (`GET`) e **não exige** chave nenhuma —
é seguro compartilhar esse link com qualquer pessoa que precise apenas acompanhar os números.

> Para um ambiente de produção mais robusto, recomenda-se evoluir esse mecanismo para autenticação
> por usuário/senha com JWT — a estrutura de middleware (`middleware/auth.js`) já está isolada para
> facilitar essa substituição futura.

---

## 5. Configurando o MongoDB

### Opção A — MongoDB Atlas (recomendado para produção/Render)
1. Crie uma conta gratuita em https://www.mongodb.com/atlas
2. Crie um cluster gratuito (M0)
3. Crie um usuário de banco de dados e libere o acesso de rede (0.0.0.0/0 para simplificar, ou o IP do Render)
4. Copie a *connection string* e cole em `MONGODB_URI` no `.env` (ou nas variáveis de ambiente do Render)

### Opção B — MongoDB local
```
MONGODB_URI=mongodb://localhost:27017/industrial_ops
```

---

## 6. Publicando no GitHub

```bash
git init
git add .
git commit -m "Sistema de Operações Industrial - versão inicial"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/industrial-ops-system.git
git push -u origin main
```

O `.gitignore` já está configurado para não versionar `node_modules/` e `.env`.

---

## 7. Deploy no Render

O repositório já inclui um `render.yaml` pronto. Para publicar:

1. Suba o projeto no GitHub (passo anterior)
2. No painel do [Render](https://render.com), clique em **New +** → **Blueprint**
3. Selecione o repositório — o Render vai detectar o `render.yaml` automaticamente
4. Preencha as variáveis de ambiente solicitadas:
   - `MONGODB_URI` — sua connection string do MongoDB Atlas
   - `ADMIN_KEY` — uma chave forte de sua escolha
5. Clique em **Apply** — o Render instala as dependências (`npm install`) e inicia o servidor (`npm start`)

Alternativamente, sem usar o Blueprint:
- **New +** → **Web Service** → conecte o repositório
- Build Command: `npm install`
- Start Command: `npm start`
- Configure as mesmas variáveis de ambiente acima

Após o deploy, os painéis ficam disponíveis em:
- `https://SEU-APP.onrender.com/admin/`
- `https://SEU-APP.onrender.com/consulta/`

---

## 8. Principais rotas da API

Todas as rotas de escrita (`POST`, `PUT`, `DELETE`) exigem o header `x-admin-key`.

| Recurso | Rotas |
|---|---|
| Projetos | `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id` |
| Setores | `GET /api/sectors/project/:projectId`, `POST /api/sectors`, `POST /api/sectors/:id/evolution`, `PUT/DELETE /api/sectors/:id` |
| Andamento geral | `GET /api/progress/project/:projectId`, `POST /api/progress`, `DELETE /api/progress/:id` |
| Absenteísmo | `GET /api/absenteeism/project/:projectId`, `POST /api/absenteeism`, `DELETE /api/absenteeism/:id` |
| Ordens de Serviço | `GET /api/service-orders/project/:projectId`, `GET .../summary`, `POST /api/service-orders`, `PUT/DELETE /api/service-orders/:id` |
| Terceirizadas | `GET /api/outsourced/project/:projectId`, `POST /api/outsourced`, `POST /api/outsourced/:id/evolution`, `PUT/DELETE /api/outsourced/:id` |
| Gastos | `GET /api/expenses/project/:projectId`, `GET .../summary`, `POST /api/expenses`, `DELETE /api/expenses/:id` |
| Relatório | `GET /api/reports/project/:projectId/excel` (baixa um `.xlsx` completo) |

---

## 9. Próximos passos sugeridos (opcional)

- Autenticação multiusuário (JWT) no lugar da chave única de admin
- Upload de anexos/fotos nas OS e nos registros de evolução
- Exportação também em PDF, além do Excel
- Notificações automáticas quando uma OS ficar aberta por muito tempo

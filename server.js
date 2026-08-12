require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const connectDB = require('./config/db');

const app = express();

// Conecta ao MongoDB
connectDB();

// Middlewares gerais
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
app.use(morgan('dev'));

// Arquivos estaticos dos dois paineis
app.use('/admin', express.static(path.join(__dirname, 'public/admin')));
app.use('/consulta', express.static(path.join(__dirname, 'public/consulta')));
app.use('/shared', express.static(path.join(__dirname, 'public/shared')));

// Rotas da API
app.use('/api/projects', require('./routes/projects'));
app.use('/api/sectors', require('./routes/sectors'));
app.use('/api/progress', require('./routes/progress'));
app.use('/api/absenteeism', require('./routes/absenteeism'));
app.use('/api/service-orders', require('./routes/serviceOrders'));
app.use('/api/outsourced', require('./routes/outsourced'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/reports', require('./routes/reports'));

// Healthcheck (util para o Render)
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Pagina inicial: direciona para os dois paineis do sistema
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8" />
      <title>Sistema de Operacoes Industrial</title>
      <style>
        body { font-family: Arial, sans-serif; background:#0f172a; color:#f1f5f9; display:flex; align-items:center; justify-content:center; height:100vh; margin:0; }
        .card { background:#1e293b; padding:40px; border-radius:12px; text-align:center; box-shadow:0 10px 30px rgba(0,0,0,.4); }
        a { display:inline-block; margin:10px; padding:14px 28px; border-radius:8px; text-decoration:none; font-weight:bold; }
        .admin { background:#2563eb; color:#fff; }
        .consulta { background:#16a34a; color:#fff; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>Sistema de Operacoes Industrial</h1>
        <p>Selecione o painel desejado:</p>
        <a class="admin" href="/admin/">Painel Administrativo</a>
        <a class="consulta" href="/consulta/">Painel de Consulta</a>
      </div>
    </body>
    </html>
  `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

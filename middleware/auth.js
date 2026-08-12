// Middleware simples para proteger rotas administrativas (criar/editar/excluir).
// O painel administrativo envia a chave no header "x-admin-key".
// O painel de consulta so usa rotas GET, que nao passam por este middleware.
function adminAuth(req, res, next) {
  const key = req.header('x-admin-key');

  if (!key || key !== process.env.ADMIN_KEY) {
    return res.status(401).json({
      error: 'Acesso nao autorizado. Informe a chave administrativa correta.'
    });
  }

  next();
}

module.exports = adminAuth;

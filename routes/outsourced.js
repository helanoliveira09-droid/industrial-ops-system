const express = require('express');
const router = express.Router();
const OutsourcedCompany = require('../models/OutsourcedCompany');
const adminAuth = require('../middleware/auth');

// LISTAR empresas terceirizadas de um projeto
router.get('/project/:projectId', async (req, res) => {
  try {
    const companies = await OutsourcedCompany.find({ project: req.params.projectId }).sort({
      name: 1
    });
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBTER uma empresa (com historico de evolucao)
router.get('/:id', async (req, res) => {
  try {
    const company = await OutsourcedCompany.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Empresa nao encontrada.' });
    res.json(company);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR empresa terceirizada (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { project, name, service, contact, currentEvolution } = req.body;
    const company = await OutsourcedCompany.create({
      project,
      name,
      service,
      contact,
      currentEvolution: currentEvolution || 0,
      history: currentEvolution
        ? [{ percentage: currentEvolution, note: 'Evolucao inicial' }]
        : []
    });
    res.status(201).json(company);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ADICIONAR ponto de evolucao a empresa terceirizada (admin)
router.post('/:id/evolution', adminAuth, async (req, res) => {
  try {
    const { percentage, note, date } = req.body;
    const company = await OutsourcedCompany.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Empresa nao encontrada.' });

    company.history.push({ percentage, note, date: date || Date.now() });
    company.currentEvolution = percentage;
    await company.save();

    res.status(201).json(company);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ATUALIZAR dados basicos da empresa (admin)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const company = await OutsourcedCompany.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!company) return res.status(404).json({ error: 'Empresa nao encontrada.' });
    res.json(company);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR empresa (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const company = await OutsourcedCompany.findByIdAndDelete(req.params.id);
    if (!company) return res.status(404).json({ error: 'Empresa nao encontrada.' });
    res.json({ message: 'Empresa excluida com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

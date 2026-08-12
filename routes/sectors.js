const express = require('express');
const router = express.Router();
const Sector = require('../models/Sector');
const adminAuth = require('../middleware/auth');

// LISTAR setores de um projeto
router.get('/project/:projectId', async (req, res) => {
  try {
    const sectors = await Sector.find({ project: req.params.projectId }).sort({ name: 1 });
    res.json(sectors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBTER um setor (com historico completo, para grafico de evolucao individual)
router.get('/:id', async (req, res) => {
  try {
    const sector = await Sector.findById(req.params.id);
    if (!sector) return res.status(404).json({ error: 'Setor nao encontrado.' });
    res.json(sector);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR setor manualmente (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { project, name, responsible, currentEvolution } = req.body;
    const sector = await Sector.create({
      project,
      name,
      responsible,
      currentEvolution: currentEvolution || 0,
      history: currentEvolution
        ? [{ percentage: currentEvolution, note: 'Evolucao inicial' }]
        : []
    });
    res.status(201).json(sector);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ADICIONAR novo ponto de evolucao ao setor (admin) - alimenta o grafico individual
router.post('/:id/evolution', adminAuth, async (req, res) => {
  try {
    const { percentage, note, date } = req.body;
    const sector = await Sector.findById(req.params.id);
    if (!sector) return res.status(404).json({ error: 'Setor nao encontrado.' });

    sector.history.push({ percentage, note, date: date || Date.now() });
    sector.currentEvolution = percentage;
    await sector.save();

    res.status(201).json(sector);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ATUALIZAR dados basicos do setor (admin)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const sector = await Sector.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!sector) return res.status(404).json({ error: 'Setor nao encontrado.' });
    res.json(sector);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR setor (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const sector = await Sector.findByIdAndDelete(req.params.id);
    if (!sector) return res.status(404).json({ error: 'Setor nao encontrado.' });
    res.json({ message: 'Setor excluido com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

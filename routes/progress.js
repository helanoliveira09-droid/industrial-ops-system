const express = require('express');
const router = express.Router();
const ProgressEntry = require('../models/ProgressEntry');
const adminAuth = require('../middleware/auth');

// LISTAR historico de andamento geral de um projeto (para o grafico)
router.get('/project/:projectId', async (req, res) => {
  try {
    const entries = await ProgressEntry.find({ project: req.params.projectId }).sort({ date: 1 });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR registro manual de andamento (Safra ou Entressafra) (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const entry = await ProgressEntry.create(req.body);
    res.status(201).json(entry);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR registro de andamento (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const entry = await ProgressEntry.findByIdAndDelete(req.params.id);
    if (!entry) return res.status(404).json({ error: 'Registro nao encontrado.' });
    res.json({ message: 'Registro excluido com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

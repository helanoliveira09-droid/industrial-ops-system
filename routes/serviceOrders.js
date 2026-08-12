const express = require('express');
const router = express.Router();
const ServiceOrder = require('../models/ServiceOrder');
const adminAuth = require('../middleware/auth');

// LISTAR OS de um projeto
router.get('/project/:projectId', async (req, res) => {
  try {
    const orders = await ServiceOrder.find({ project: req.params.projectId })
      .populate('sector', 'name')
      .sort({ openDate: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// RESUMO de quantidade aberta/fechada/total (usado nos cards do painel)
router.get('/project/:projectId/summary', async (req, res) => {
  try {
    const projectId = req.params.projectId;
    const [open, closed, total] = await Promise.all([
      ServiceOrder.countDocuments({ project: projectId, status: 'aberta' }),
      ServiceOrder.countDocuments({ project: projectId, status: 'fechada' }),
      ServiceOrder.countDocuments({ project: projectId })
    ]);
    res.json({ open, closed, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR OS (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const order = await ServiceOrder.create(req.body);
    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ATUALIZAR OS - ex: fechar a OS (admin)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const payload = { ...req.body };
    if (payload.status === 'fechada' && !payload.closeDate) {
      payload.closeDate = Date.now();
    }
    const order = await ServiceOrder.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!order) return res.status(404).json({ error: 'OS nao encontrada.' });
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR OS (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const order = await ServiceOrder.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ error: 'OS nao encontrada.' });
    res.json({ message: 'OS excluida com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

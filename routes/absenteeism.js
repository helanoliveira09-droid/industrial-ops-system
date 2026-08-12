const express = require('express');
const router = express.Router();
const Absenteeism = require('../models/Absenteeism');
const adminAuth = require('../middleware/auth');

// LISTAR registros de absenteismo de um projeto (usado no modal de absenteismo)
router.get('/project/:projectId', async (req, res) => {
  try {
    const records = await Absenteeism.find({ project: req.params.projectId })
      .populate('sector', 'name')
      .sort({ date: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR registro de absenteismo (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const record = await Absenteeism.create(req.body);
    res.status(201).json(record);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR registro de absenteismo (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const record = await Absenteeism.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ error: 'Registro nao encontrado.' });
    res.json({ message: 'Registro excluido com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

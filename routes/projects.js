const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const adminAuth = require('../middleware/auth');

// LISTAR todos os projetos (consulta e admin)
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBTER um projeto especifico
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projeto nao encontrado.' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR projeto (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const project = await Project.create(req.body);
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ATUALIZAR projeto (admin)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!project) return res.status(404).json({ error: 'Projeto nao encontrado.' });
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR projeto (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projeto nao encontrado.' });
    res.json({ message: 'Projeto excluido com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

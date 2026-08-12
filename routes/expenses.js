const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const adminAuth = require('../middleware/auth');

// LISTAR gastos de um projeto (usado no modal de gastos com materiais/oleos)
router.get('/project/:projectId', async (req, res) => {
  try {
    const expenses = await Expense.find({ project: req.params.projectId }).sort({ date: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// RESUMO financeiro: total de gastos, total de ganhos e saldo
router.get('/project/:projectId/summary', async (req, res) => {
  try {
    const expenses = await Expense.find({ project: req.params.projectId });
    const totalGasto = expenses
      .filter((e) => e.kind === 'gasto')
      .reduce((sum, e) => sum + e.totalValue, 0);
    const totalGanho = expenses
      .filter((e) => e.kind === 'ganho')
      .reduce((sum, e) => sum + e.totalValue, 0);

    res.json({
      totalGasto: Number(totalGasto.toFixed(2)),
      totalGanho: Number(totalGanho.toFixed(2)),
      saldo: Number((totalGanho - totalGasto).toFixed(2))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRIAR registro de gasto/ganho com material ou oleo (admin)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { project, category, description, quantity, unit, unitValue, kind, date, note } =
      req.body;

    const totalValue = Number(quantity) * Number(unitValue);

    const expense = await Expense.create({
      project,
      category,
      description,
      quantity,
      unit,
      unitValue,
      totalValue,
      kind,
      date,
      note
    });

    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// EXCLUIR registro (admin)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ error: 'Registro nao encontrado.' });
    res.json({ message: 'Registro excluido com sucesso.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

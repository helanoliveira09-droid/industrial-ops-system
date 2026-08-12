const mongoose = require('mongoose');

// Registro de gastos com materiais/oleos. "kind" define se o valor em
// dinheiro representa um gasto (saida) ou um ganho (entrada/economia).
const expenseSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    category: { type: String, enum: ['material', 'oleo'], required: true },
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'un' },
    unitValue: { type: Number, required: true, min: 0 },
    totalValue: { type: Number, required: true, min: 0 },
    kind: { type: String, enum: ['gasto', 'ganho'], default: 'gasto' },
    date: { type: Date, default: Date.now },
    note: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);

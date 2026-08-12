const mongoose = require('mongoose');

// Registro manual do andamento geral do projeto, classificado como
// Safra ou Entressafra, usado para montar o grafico de andamento geral.
const progressEntrySchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    type: { type: String, enum: ['Safra', 'Entressafra'], required: true },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    date: { type: Date, default: Date.now },
    note: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProgressEntry', progressEntrySchema);

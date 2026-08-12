const mongoose = require('mongoose');

// Cada registro de evolucao guarda um percentual e uma data/observacao,
// permitindo montar o grafico de evolucao individual do setor.
const evolutionEntrySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    note: { type: String, default: '' }
  },
  { _id: true }
);

const sectorSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    name: { type: String, required: true, trim: true },
    responsible: { type: String, default: '' },
    currentEvolution: { type: Number, default: 0, min: 0, max: 100 },
    history: [evolutionEntrySchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sector', sectorSchema);

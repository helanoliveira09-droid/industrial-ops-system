const mongoose = require('mongoose');

const outsourcedEvolutionSchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    note: { type: String, default: '' }
  },
  { _id: true }
);

const outsourcedCompanySchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    name: { type: String, required: true, trim: true },
    service: { type: String, default: '' },
    contact: { type: String, default: '' },
    currentEvolution: { type: Number, default: 0, min: 0, max: 100 },
    status: { type: String, enum: ['ativa', 'inativa'], default: 'ativa' },
    history: [outsourcedEvolutionSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('OutsourcedCompany', outsourcedCompanySchema);

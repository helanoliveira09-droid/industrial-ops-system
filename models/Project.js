const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    responsible: { type: String, default: '' },
    startDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['ativo', 'pausado', 'concluido'],
      default: 'ativo'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);

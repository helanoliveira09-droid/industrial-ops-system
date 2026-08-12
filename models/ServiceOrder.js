const mongoose = require('mongoose');

const serviceOrderSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    sector: { type: mongoose.Schema.Types.ObjectId, ref: 'Sector', default: null },
    number: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['aberta', 'fechada'], default: 'aberta' },
    openDate: { type: Date, default: Date.now },
    closeDate: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceOrder', serviceOrderSchema);

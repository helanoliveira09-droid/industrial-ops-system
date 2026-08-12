const mongoose = require('mongoose');

const absenteeismSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    sector: { type: mongoose.Schema.Types.ObjectId, ref: 'Sector', default: null },
    date: { type: Date, default: Date.now },
    totalEmployees: { type: Number, required: true, min: 0 },
    absentEmployees: { type: Number, required: true, min: 0 },
    reason: { type: String, default: '' }
  },
  { timestamps: true }
);

// Percentual de absenteismo calculado dinamicamente.
absenteeismSchema.virtual('percentage').get(function () {
  if (!this.totalEmployees) return 0;
  return Number(((this.absentEmployees / this.totalEmployees) * 100).toFixed(2));
});

absenteeismSchema.set('toJSON', { virtuals: true });
absenteeismSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Absenteeism', absenteeismSchema);

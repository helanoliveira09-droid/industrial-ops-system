// Script opcional para popular o banco com um projeto de exemplo.
// Executar com: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const Project = require('../models/Project');
const Sector = require('../models/Sector');
const ProgressEntry = require('../models/ProgressEntry');
const Absenteeism = require('../models/Absenteeism');
const ServiceOrder = require('../models/ServiceOrder');
const OutsourcedCompany = require('../models/OutsourcedCompany');
const Expense = require('../models/Expense');

async function seed() {
  await connectDB();

  const project = await Project.create({
    name: 'Usina Exemplo - Safra 2026',
    description: 'Projeto de exemplo criado pelo script de seed.',
    location: 'Alagoas, BR',
    responsible: 'Equipe de Operacoes',
    status: 'ativo'
  });

  const sector1 = await Sector.create({
    project: project._id,
    name: 'Moagem',
    responsible: 'Joao Silva',
    currentEvolution: 65,
    history: [
      { percentage: 20, note: 'Inicio da safra', date: new Date('2026-04-01') },
      { percentage: 45, note: 'Manutencao preventiva', date: new Date('2026-05-15') },
      { percentage: 65, note: 'Producao estabilizada', date: new Date('2026-06-20') }
    ]
  });

  await Sector.create({
    project: project._id,
    name: 'Caldeira',
    responsible: 'Maria Souza',
    currentEvolution: 40,
    history: [{ percentage: 40, note: 'Ajustes de operacao', date: new Date('2026-06-01') }]
  });

  await ProgressEntry.create([
    { project: project._id, type: 'Safra', percentage: 30, date: new Date('2026-04-01'), note: 'Inicio da safra' },
    { project: project._id, type: 'Safra', percentage: 55, date: new Date('2026-05-10') },
    { project: project._id, type: 'Entressafra', percentage: 80, date: new Date('2026-01-15'), note: 'Manutencao geral' }
  ]);

  await Absenteeism.create({
    project: project._id,
    sector: sector1._id,
    totalEmployees: 40,
    absentEmployees: 3,
    reason: 'Atestados medicos'
  });

  await ServiceOrder.create([
    { project: project._id, sector: sector1._id, number: 'OS-001', description: 'Troca de rolamento', status: 'fechada', closeDate: new Date() },
    { project: project._id, sector: sector1._id, number: 'OS-002', description: 'Vazamento hidraulico', status: 'aberta' }
  ]);

  await OutsourcedCompany.create({
    project: project._id,
    name: 'Terceirizada ABC Manutencao',
    service: 'Manutencao eletrica',
    contact: '(82) 99999-0000',
    currentEvolution: 50,
    history: [{ percentage: 50, note: 'Contrato em andamento' }]
  });

  await Expense.create([
    { project: project._id, category: 'oleo', description: 'Oleo hidraulico 20L', quantity: 5, unit: 'L', unitValue: 45, totalValue: 225, kind: 'gasto' },
    { project: project._id, category: 'material', description: 'Correia industrial', quantity: 2, unit: 'un', unitValue: 300, totalValue: 600, kind: 'gasto' }
  ]);

  console.log('Seed concluido. Projeto criado:', project.name);
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Erro no seed:', err);
  process.exit(1);
});

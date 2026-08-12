const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');

const Project = require('../models/Project');
const Sector = require('../models/Sector');
const ProgressEntry = require('../models/ProgressEntry');
const Absenteeism = require('../models/Absenteeism');
const ServiceOrder = require('../models/ServiceOrder');
const OutsourcedCompany = require('../models/OutsourcedCompany');
const Expense = require('../models/Expense');

// Exporta todas as informacoes de um projeto em um unico arquivo Excel,
// com uma aba para cada area do sistema. Disponivel tanto no painel
// administrativo quanto no painel de consulta.
router.get('/project/:projectId/excel', async (req, res) => {
  try {
    const projectId = req.params.projectId;

    const [project, sectors, progress, absenteeism, serviceOrders, outsourced, expenses] =
      await Promise.all([
        Project.findById(projectId),
        Sector.find({ project: projectId }),
        ProgressEntry.find({ project: projectId }).sort({ date: 1 }),
        Absenteeism.find({ project: projectId }).populate('sector', 'name').sort({ date: 1 }),
        ServiceOrder.find({ project: projectId }).populate('sector', 'name').sort({ openDate: 1 }),
        OutsourcedCompany.find({ project: projectId }),
        Expense.find({ project: projectId }).sort({ date: 1 })
      ]);

    if (!project) return res.status(404).json({ error: 'Projeto nao encontrado.' });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistema de Operacoes Industrial';
    workbook.created = new Date();

    // ---- Aba Resumo ----
    const resumo = workbook.addWorksheet('Resumo do Projeto');
    resumo.columns = [
      { header: 'Campo', key: 'campo', width: 25 },
      { header: 'Valor', key: 'valor', width: 50 }
    ];
    resumo.addRows([
      { campo: 'Nome', valor: project.name },
      { campo: 'Descricao', valor: project.description },
      { campo: 'Local', valor: project.location },
      { campo: 'Responsavel', valor: project.responsible },
      { campo: 'Status', valor: project.status },
      { campo: 'Data de inicio', valor: project.startDate ? project.startDate.toISOString().split('T')[0] : '' },
      { campo: 'Total de setores', valor: sectors.length },
      { campo: 'Total de empresas terceirizadas', valor: outsourced.length },
      { campo: 'Total de OS', valor: serviceOrders.length },
      { campo: 'OS abertas', valor: serviceOrders.filter((o) => o.status === 'aberta').length },
      { campo: 'OS fechadas', valor: serviceOrders.filter((o) => o.status === 'fechada').length }
    ]);
    resumo.getRow(1).font = { bold: true };

    // ---- Aba Setores ----
    const wsSetores = workbook.addWorksheet('Setores');
    wsSetores.columns = [
      { header: 'Setor', key: 'name', width: 25 },
      { header: 'Responsavel', key: 'responsible', width: 20 },
      { header: 'Evolucao atual (%)', key: 'currentEvolution', width: 20 },
      { header: 'Historico (data | % | obs.)', key: 'history', width: 60 }
    ];
    sectors.forEach((s) => {
      wsSetores.addRow({
        name: s.name,
        responsible: s.responsible,
        currentEvolution: s.currentEvolution,
        history: s.history
          .map((h) => `${h.date.toISOString().split('T')[0]} | ${h.percentage}% | ${h.note || ''}`)
          .join('  //  ')
      });
    });
    wsSetores.getRow(1).font = { bold: true };

    // ---- Aba Andamento Geral (Safra/Entressafra) ----
    const wsProgress = workbook.addWorksheet('Andamento Geral');
    wsProgress.columns = [
      { header: 'Data', key: 'date', width: 14 },
      { header: 'Tipo', key: 'type', width: 14 },
      { header: 'Percentual (%)', key: 'percentage', width: 16 },
      { header: 'Observacao', key: 'note', width: 40 }
    ];
    progress.forEach((p) => {
      wsProgress.addRow({
        date: p.date.toISOString().split('T')[0],
        type: p.type,
        percentage: p.percentage,
        note: p.note
      });
    });
    wsProgress.getRow(1).font = { bold: true };

    // ---- Aba Absenteismo ----
    const wsAbs = workbook.addWorksheet('Absenteismo');
    wsAbs.columns = [
      { header: 'Data', key: 'date', width: 14 },
      { header: 'Setor', key: 'sector', width: 20 },
      { header: 'Total de funcionarios', key: 'total', width: 20 },
      { header: 'Ausentes', key: 'ausentes', width: 14 },
      { header: 'Percentual (%)', key: 'percentual', width: 16 },
      { header: 'Motivo', key: 'motivo', width: 30 }
    ];
    absenteeism.forEach((a) => {
      wsAbs.addRow({
        date: a.date.toISOString().split('T')[0],
        sector: a.sector ? a.sector.name : '-',
        total: a.totalEmployees,
        ausentes: a.absentEmployees,
        percentual: a.totalEmployees ? Number(((a.absentEmployees / a.totalEmployees) * 100).toFixed(2)) : 0,
        motivo: a.reason
      });
    });
    wsAbs.getRow(1).font = { bold: true };

    // ---- Aba Ordens de Servico ----
    const wsOS = workbook.addWorksheet('Ordens de Servico');
    wsOS.columns = [
      { header: 'Numero', key: 'number', width: 14 },
      { header: 'Setor', key: 'sector', width: 20 },
      { header: 'Descricao', key: 'description', width: 40 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Abertura', key: 'openDate', width: 14 },
      { header: 'Fechamento', key: 'closeDate', width: 14 }
    ];
    serviceOrders.forEach((o) => {
      wsOS.addRow({
        number: o.number,
        sector: o.sector ? o.sector.name : '-',
        description: o.description,
        status: o.status,
        openDate: o.openDate ? o.openDate.toISOString().split('T')[0] : '',
        closeDate: o.closeDate ? o.closeDate.toISOString().split('T')[0] : ''
      });
    });
    wsOS.getRow(1).font = { bold: true };

    // ---- Aba Empresas Terceirizadas ----
    const wsTerc = workbook.addWorksheet('Empresas Terceirizadas');
    wsTerc.columns = [
      { header: 'Empresa', key: 'name', width: 25 },
      { header: 'Servico', key: 'service', width: 25 },
      { header: 'Contato', key: 'contact', width: 20 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Evolucao atual (%)', key: 'currentEvolution', width: 18 },
      { header: 'Historico (data | % | obs.)', key: 'history', width: 60 }
    ];
    outsourced.forEach((c) => {
      wsTerc.addRow({
        name: c.name,
        service: c.service,
        contact: c.contact,
        status: c.status,
        currentEvolution: c.currentEvolution,
        history: c.history
          .map((h) => `${h.date.toISOString().split('T')[0]} | ${h.percentage}% | ${h.note || ''}`)
          .join('  //  ')
      });
    });
    wsTerc.getRow(1).font = { bold: true };

    // ---- Aba Gastos (materiais/oleos) ----
    const wsGastos = workbook.addWorksheet('Gastos Materiais e Oleos');
    wsGastos.columns = [
      { header: 'Data', key: 'date', width: 14 },
      { header: 'Categoria', key: 'category', width: 14 },
      { header: 'Descricao', key: 'description', width: 30 },
      { header: 'Quantidade', key: 'quantity', width: 14 },
      { header: 'Unidade', key: 'unit', width: 12 },
      { header: 'Valor unitario (R$)', key: 'unitValue', width: 18 },
      { header: 'Valor total (R$)', key: 'totalValue', width: 18 },
      { header: 'Tipo', key: 'kind', width: 12 },
      { header: 'Observacao', key: 'note', width: 30 }
    ];
    expenses.forEach((e) => {
      wsGastos.addRow({
        date: e.date.toISOString().split('T')[0],
        category: e.category,
        description: e.description,
        quantity: e.quantity,
        unit: e.unit,
        unitValue: e.unitValue,
        totalValue: e.totalValue,
        kind: e.kind,
        note: e.note
      });
    });
    wsGastos.getRow(1).font = { bold: true };

    const totalGasto = expenses.filter((e) => e.kind === 'gasto').reduce((s, e) => s + e.totalValue, 0);
    const totalGanho = expenses.filter((e) => e.kind === 'ganho').reduce((s, e) => s + e.totalValue, 0);
    wsGastos.addRow({});
    wsGastos.addRow({ description: 'TOTAL GASTO', totalValue: Number(totalGasto.toFixed(2)) }).font = { bold: true };
    wsGastos.addRow({ description: 'TOTAL GANHO', totalValue: Number(totalGanho.toFixed(2)) }).font = { bold: true };
    wsGastos.addRow({ description: 'SALDO', totalValue: Number((totalGanho - totalGasto).toFixed(2)) }).font = { bold: true };

    // Envia o arquivo para download
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=relatorio_${project.name.replace(/\s+/g, '_')}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

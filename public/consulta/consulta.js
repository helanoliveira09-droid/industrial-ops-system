// ===== Painel de consulta: somente leitura, sem chave administrativa =====
let currentProjectId = null;
let progressChartInstance = null;
let sectorEvolutionChartInstance = null;
let outsourcedEvolutionChartInstance = null;

document.addEventListener('DOMContentLoaded', loadProjects);

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

async function loadProjects() {
  try {
    const projects = await apiRequest('/projects');
    const select = document.getElementById('projectSelect');
    select.innerHTML = '<option value="">Selecione um projeto...</option>' +
      projects.map((p) => `<option value="${p._id}">${p.name}</option>`).join('');

    if (projects.length > 0) {
      select.value = projects[0]._id;
      currentProjectId = projects[0]._id;
      renderProjectInfo(projects[0]);
      document.getElementById('dashboardArea').style.display = 'block';
      loadDashboard();
    }
  } catch (err) {
    showToast('Erro ao carregar projetos: ' + err.message);
  }
}

function renderProjectInfo(project) {
  document.getElementById('projectInfo').innerHTML =
    `Status: <b>${project.status}</b> &nbsp;|&nbsp; Responsavel: <b>${project.responsible || '-'}</b>`;
}

async function onProjectChange() {
  const select = document.getElementById('projectSelect');
  currentProjectId = select.value;
  if (!currentProjectId) {
    document.getElementById('dashboardArea').style.display = 'none';
    return;
  }
  const project = await apiRequest(`/projects/${currentProjectId}`);
  renderProjectInfo(project);
  document.getElementById('dashboardArea').style.display = 'block';
  loadDashboard();
}

async function loadDashboard() {
  await Promise.all([
    loadOsSummary(),
    loadExpenses(),
    loadProgressChart(),
    loadSectors(),
    loadAbsenteeism(),
    loadOS(),
    loadOutsourced()
  ]);
}

async function loadOsSummary() {
  const summary = await apiRequest(`/service-orders/project/${currentProjectId}/summary`);
  document.getElementById('kpiOsAbertas').textContent = summary.open;
  document.getElementById('kpiOsFechadas').textContent = summary.closed;
  document.getElementById('kpiOsTotal').textContent = summary.total;
}

async function loadProgressChart() {
  const entries = await apiRequest(`/progress/project/${currentProjectId}`);
  const ctx = document.getElementById('progressChart');
  const labels = entries.map((e) => formatDate(e.date));
  const safraData = entries.map((e) => (e.type === 'Safra' ? e.percentage : null));
  const entressafraData = entries.map((e) => (e.type === 'Entressafra' ? e.percentage : null));

  if (progressChartInstance) progressChartInstance.destroy();
  progressChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Safra', data: safraData, borderColor: '#2563eb', backgroundColor: '#2563eb', spanGaps: true },
        { label: 'Entressafra', data: entressafraData, borderColor: '#7c3aed', backgroundColor: '#7c3aed', spanGaps: true }
      ]
    },
    options: {
      responsive: true,
      scales: { y: { min: 0, max: 100, ticks: { color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' } } },
      plugins: { legend: { labels: { color: '#f1f5f9' } } }
    }
  });
}

async function loadSectors() {
  const sectors = await apiRequest(`/sectors/project/${currentProjectId}`);
  const container = document.getElementById('sectorsList');
  if (sectors.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhum setor cadastrado.</div>';
    return;
  }
  container.innerHTML = sectors.map((s) => `
    <div class="card">
      <h4 style="margin:0 0 4px;">${s.name}</h4>
      <div style="color:var(--text-muted); font-size:13px; margin-bottom:8px;">${s.responsible || 'Sem responsavel'}</div>
      <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${s.currentEvolution}%;"></div></div>
      <div style="text-align:right; font-size:13px; margin:6px 0 10px;">${s.currentEvolution}%</div>
      <button class="btn btn-secondary" style="width:100%; font-size:12px;" onclick="openSectorEvolution('${s._id}')">Ver evolucao</button>
    </div>`).join('');
}

async function openSectorEvolution(id) {
  const sector = await apiRequest(`/sectors/${id}`);
  document.getElementById('sectorEvolutionTitle').textContent = `Evolucao - ${sector.name}`;
  const ctx = document.getElementById('sectorEvolutionChart');
  const labels = sector.history.map((h) => formatDate(h.date));
  const data = sector.history.map((h) => h.percentage);

  if (sectorEvolutionChartInstance) sectorEvolutionChartInstance.destroy();
  sectorEvolutionChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Evolucao (%)', data, borderColor: '#2563eb', backgroundColor: '#2563eb' }] },
    options: { scales: { y: { min: 0, max: 100, ticks: { color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' } } }, plugins: { legend: { labels: { color: '#f1f5f9' } } } }
  });

  openModal('modalSectorEvolution');
}

async function loadAbsenteeism() {
  const records = await apiRequest(`/absenteeism/project/${currentProjectId}`);
  const container = document.getElementById('absenteeismList');
  if (records.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhum registro.</div>';
    return;
  }
  container.innerHTML = `<table><thead><tr><th>Data</th><th>Setor</th><th>%</th></tr></thead><tbody>` +
    records.slice(0, 10).map((r) => `
      <tr><td>${formatDate(r.date)}</td><td>${r.sector ? r.sector.name : '-'}</td><td>${r.percentage}%</td></tr>`).join('') +
    '</tbody></table>';
}

async function loadOS() {
  const orders = await apiRequest(`/service-orders/project/${currentProjectId}`);
  const container = document.getElementById('osList');
  if (orders.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhuma OS.</div>';
    return;
  }
  container.innerHTML = `<table><thead><tr><th>Numero</th><th>Setor</th><th>Status</th></tr></thead><tbody>` +
    orders.slice(0, 10).map((o) => `
      <tr><td>${o.number}</td><td>${o.sector ? o.sector.name : '-'}</td><td><span class="tag ${o.status}">${o.status}</span></td></tr>`).join('') +
    '</tbody></table>';
}

async function loadOutsourced() {
  const companies = await apiRequest(`/outsourced/project/${currentProjectId}`);
  const container = document.getElementById('outsourcedList');
  if (companies.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhuma empresa cadastrada.</div>';
    return;
  }
  container.innerHTML = companies.map((c) => `
    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border); padding:8px 0;">
      <div><b>${c.name}</b> <span class="tag ${c.status}">${c.status}</span><br/><span style="color:var(--text-muted); font-size:13px;">${c.service || '-'}</span></div>
      <button class="btn btn-secondary" style="font-size:12px;" onclick="openOutsourcedEvolution('${c._id}')">${c.currentEvolution}%</button>
    </div>`).join('');
}

async function openOutsourcedEvolution(id) {
  const company = await apiRequest(`/outsourced/${id}`);
  document.getElementById('outsourcedEvolutionTitle').textContent = `Evolucao - ${company.name}`;
  const ctx = document.getElementById('outsourcedEvolutionChart');
  const labels = company.history.map((h) => formatDate(h.date));
  const data = company.history.map((h) => h.percentage);

  if (outsourcedEvolutionChartInstance) outsourcedEvolutionChartInstance.destroy();
  outsourcedEvolutionChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Evolucao (%)', data, borderColor: '#16a34a', backgroundColor: '#16a34a' }] },
    options: { scales: { y: { min: 0, max: 100, ticks: { color: '#94a3b8' } }, x: { ticks: { color: '#94a3b8' } } }, plugins: { legend: { labels: { color: '#f1f5f9' } } } }
  });

  openModal('modalOutsourcedEvolution');
}

async function loadExpenses() {
  const [expenses, summary] = await Promise.all([
    apiRequest(`/expenses/project/${currentProjectId}`),
    apiRequest(`/expenses/project/${currentProjectId}/summary`)
  ]);

  document.getElementById('kpiSaldo').textContent = formatMoney(summary.saldo);
  document.getElementById('expensesSummary').innerHTML =
    `Gasto: ${formatMoney(summary.totalGasto)} &nbsp;|&nbsp; Ganho: ${formatMoney(summary.totalGanho)} &nbsp;|&nbsp; Saldo: ${formatMoney(summary.saldo)}`;

  const container = document.getElementById('expensesList');
  if (expenses.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhum lancamento.</div>';
    return;
  }
  container.innerHTML = `<table><thead><tr><th>Data</th><th>Descricao</th><th>Valor</th><th>Tipo</th></tr></thead><tbody>` +
    expenses.slice(0, 10).map((e) => `
      <tr><td>${formatDate(e.date)}</td><td>${e.description}</td><td>${formatMoney(e.totalValue)}</td><td><span class="tag ${e.kind}">${e.kind}</span></td></tr>`).join('') +
    '</tbody></table>';
}

function exportReport() {
  if (!currentProjectId) return showToast('Selecione um projeto.');
  window.open(`/api/reports/project/${currentProjectId}/excel`, '_blank');
}

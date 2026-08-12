// ===== Estado global do painel administrativo =====
let currentProjectId = null;
let sectorsCache = [];
let outsourcedCache = [];
let progressChartInstance = null;
let sectorEvolutionChartInstance = null;
let outsourcedEvolutionChartInstance = null;
let activeSectorId = null;
let activeOutsourcedId = null;

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('adminKeyInput').value = getAdminKey();
  loadProjects();
});

function saveAdminKey() {
  const key = document.getElementById('adminKeyInput').value.trim();
  setAdminKey(key);
  showToast('Chave administrativa salva neste navegador.');
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// ===== Projetos =====
async function loadProjects() {
  try {
    const projects = await apiRequest('/projects');
    const select = document.getElementById('projectSelect');
    select.innerHTML = '<option value="">Selecione um projeto...</option>' +
      projects.map((p) => `<option value="${p._id}">${p.name}</option>`).join('');

    if (currentProjectId) {
      select.value = currentProjectId;
    } else if (projects.length > 0) {
      select.value = projects[0]._id;
      currentProjectId = projects[0]._id;
    }

    if (currentProjectId) {
      const project = projects.find((p) => p._id === currentProjectId);
      renderProjectInfo(project);
      document.getElementById('dashboardArea').style.display = 'block';
      loadDashboard();
    }
  } catch (err) {
    showToast('Erro ao carregar projetos: ' + err.message);
  }
}

function renderProjectInfo(project) {
  if (!project) return;
  document.getElementById('projectInfo').innerHTML =
    `Status: <b>${project.status}</b> &nbsp;|&nbsp; Responsavel: <b>${project.responsible || '-'}</b>`;
}

function onProjectChange() {
  const select = document.getElementById('projectSelect');
  currentProjectId = select.value;
  if (!currentProjectId) {
    document.getElementById('dashboardArea').style.display = 'none';
    return;
  }
  document.getElementById('dashboardArea').style.display = 'block';
  loadDashboard();
}

async function createProject() {
  try {
    const body = {
      name: document.getElementById('npName').value.trim(),
      description: document.getElementById('npDescription').value.trim(),
      location: document.getElementById('npLocation').value.trim(),
      responsible: document.getElementById('npResponsible').value.trim()
    };
    if (!body.name) return showToast('Informe o nome do projeto.');

    const project = await apiRequest('/projects', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Projeto criado com sucesso.');
    closeModal('modalNewProject');
    currentProjectId = project._id;
    await loadProjects();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

// ===== Dashboard geral =====
async function loadDashboard() {
  await Promise.all([
    loadOsSummary(),
    loadExpensesSummary(),
    loadProgressChart(),
    loadSectors(),
    loadOutsourced()
  ]);
  populateSectorSelects();
}

async function loadOsSummary() {
  try {
    const summary = await apiRequest(`/service-orders/project/${currentProjectId}/summary`);
    document.getElementById('kpiOsAbertas').textContent = summary.open;
    document.getElementById('kpiOsFechadas').textContent = summary.closed;
    document.getElementById('kpiOsTotal').textContent = summary.total;
  } catch (err) {
    showToast('Erro ao carregar OS: ' + err.message);
  }
}

async function loadExpensesSummary() {
  try {
    const summary = await apiRequest(`/expenses/project/${currentProjectId}/summary`);
    document.getElementById('kpiSaldo').textContent = formatMoney(summary.saldo);
  } catch (err) {
    showToast('Erro ao carregar gastos: ' + err.message);
  }
}

// ===== Andamento geral (grafico Safra/Entressafra) =====
async function loadProgressChart() {
  try {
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

    renderProgressHistory(entries);
  } catch (err) {
    showToast('Erro ao carregar andamento: ' + err.message);
  }
}

function renderProgressHistory(entries) {
  const container = document.getElementById('progressHistoryList');
  if (entries.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhum registro ainda.</div>';
    return;
  }
  container.innerHTML = entries
    .slice()
    .reverse()
    .map(
      (e) => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid var(--border);">
        <span><span class="tag ${e.type}">${e.type}</span> ${e.percentage}% - ${formatDate(e.date)} ${e.note ? '- ' + e.note : ''}</span>
        <button class="btn btn-danger" style="padding:4px 10px; font-size:12px;" onclick="deleteProgress('${e._id}')">Excluir</button>
      </div>`
    )
    .join('');
}

async function createProgress() {
  try {
    const body = {
      project: currentProjectId,
      type: document.getElementById('pgType').value,
      percentage: Number(document.getElementById('pgPercentage').value),
      date: document.getElementById('pgDate').value || undefined,
      note: document.getElementById('pgNote').value.trim()
    };
    await apiRequest('/progress', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Andamento registrado.');
    document.getElementById('pgPercentage').value = '';
    document.getElementById('pgNote').value = '';
    loadProgressChart();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function deleteProgress(id) {
  try {
    await apiRequest(`/progress/${id}`, { method: 'DELETE', adminKey: getAdminKey() });
    loadProgressChart();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

// ===== Setores =====
async function loadSectors() {
  try {
    sectorsCache = await apiRequest(`/sectors/project/${currentProjectId}`);
    const container = document.getElementById('sectorsList');

    if (sectorsCache.length === 0) {
      container.innerHTML = '<div class="empty-state">Nenhum setor cadastrado.</div>';
      return;
    }

    container.innerHTML = sectorsCache
      .map(
        (s) => `
      <div class="card">
        <h4 style="margin:0 0 4px;">${s.name}</h4>
        <div style="color:var(--text-muted); font-size:13px; margin-bottom:8px;">${s.responsible || 'Sem responsavel'}</div>
        <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${s.currentEvolution}%;"></div></div>
        <div style="text-align:right; font-size:13px; margin:6px 0 10px;">${s.currentEvolution}%</div>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-secondary" style="flex:1; font-size:12px;" onclick="openSectorEvolution('${s._id}')">Evolucao</button>
          <button class="btn btn-danger" style="font-size:12px;" onclick="deleteSector('${s._id}')">Excluir</button>
        </div>
      </div>`
      )
      .join('');
  } catch (err) {
    showToast('Erro ao carregar setores: ' + err.message);
  }
}

async function createSector() {
  try {
    const body = {
      project: currentProjectId,
      name: document.getElementById('nsName').value.trim(),
      responsible: document.getElementById('nsResponsible').value.trim(),
      currentEvolution: Number(document.getElementById('nsEvolution').value) || 0
    };
    if (!body.name) return showToast('Informe o nome do setor.');

    await apiRequest('/sectors', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Setor adicionado.');
    closeModal('modalNewSector');
    document.getElementById('nsName').value = '';
    document.getElementById('nsResponsible').value = '';
    document.getElementById('nsEvolution').value = 0;
    loadSectors();
    populateSectorSelects();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function deleteSector(id) {
  if (!confirm('Excluir este setor?')) return;
  try {
    await apiRequest(`/sectors/${id}`, { method: 'DELETE', adminKey: getAdminKey() });
    loadSectors();
    populateSectorSelects();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function openSectorEvolution(id) {
  activeSectorId = id;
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

async function addSectorEvolution() {
  try {
    const body = {
      percentage: Number(document.getElementById('seNewPercentage').value),
      note: document.getElementById('seNewNote').value.trim()
    };
    await apiRequest(`/sectors/${activeSectorId}/evolution`, { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Evolucao registrada.');
    document.getElementById('seNewPercentage').value = '';
    document.getElementById('seNewNote').value = '';
    openSectorEvolution(activeSectorId);
    loadSectors();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

function populateSectorSelects() {
  const options = '<option value="">Nao especificado</option>' +
    sectorsCache.map((s) => `<option value="${s._id}">${s.name}</option>`).join('');
  document.getElementById('abSector').innerHTML = options;
  document.getElementById('osSector').innerHTML = options;
}

// ===== Absenteismo =====
async function loadAbsenteeism() {
  try {
    const records = await apiRequest(`/absenteeism/project/${currentProjectId}`);
    const container = document.getElementById('absenteeismList');
    if (records.length === 0) {
      container.innerHTML = '<div class="empty-state">Nenhum registro.</div>';
      return;
    }
    container.innerHTML = `<table><thead><tr><th>Data</th><th>Setor</th><th>%</th><th>Motivo</th><th></th></tr></thead><tbody>` +
      records.map((r) => `
        <tr>
          <td>${formatDate(r.date)}</td>
          <td>${r.sector ? r.sector.name : '-'}</td>
          <td>${r.percentage}%</td>
          <td>${r.reason || '-'}</td>
          <td><button class="btn btn-danger" style="padding:3px 8px; font-size:11px;" onclick="deleteAbsenteeism('${r._id}')">Excluir</button></td>
        </tr>`).join('') + '</tbody></table>';
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function createAbsenteeism() {
  try {
    const body = {
      project: currentProjectId,
      sector: document.getElementById('abSector').value || null,
      date: document.getElementById('abDate').value || undefined,
      totalEmployees: Number(document.getElementById('abTotal').value),
      absentEmployees: Number(document.getElementById('abAbsent').value),
      reason: document.getElementById('abReason').value.trim()
    };
    await apiRequest('/absenteeism', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Absenteismo registrado.');
    document.getElementById('abTotal').value = '';
    document.getElementById('abAbsent').value = '';
    document.getElementById('abReason').value = '';
    loadAbsenteeism();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function deleteAbsenteeism(id) {
  try {
    await apiRequest(`/absenteeism/${id}`, { method: 'DELETE', adminKey: getAdminKey() });
    loadAbsenteeism();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

document.getElementById('modalAbsenteeism').addEventListener('transitionend', () => {});
document.querySelector('button[onclick="openModal(\'modalAbsenteeism\')"]')?.addEventListener('click', loadAbsenteeism);

// Garante que a lista carregue toda vez que o modal abrir (fallback simples de evento de clique)
document.addEventListener('click', (e) => {
  if (e.target.matches('button[onclick*="modalAbsenteeism"]')) loadAbsenteeism();
  if (e.target.matches('button[onclick*="modalOS"]')) loadOS();
  if (e.target.matches('button[onclick*="modalOutsourced"]') && !e.target.matches('button[onclick*="modalOutsourcedEvolution"]')) loadOutsourced();
  if (e.target.matches('button[onclick*="modalExpenses"]')) loadExpenses();
});

// ===== Ordens de Servico (OS) =====
async function loadOS() {
  try {
    const orders = await apiRequest(`/service-orders/project/${currentProjectId}`);
    const container = document.getElementById('osList');
    if (orders.length === 0) {
      container.innerHTML = '<div class="empty-state">Nenhuma OS.</div>';
      return;
    }
    container.innerHTML = `<table><thead><tr><th>Numero</th><th>Setor</th><th>Status</th><th></th></tr></thead><tbody>` +
      orders.map((o) => `
        <tr>
          <td>${o.number}</td>
          <td>${o.sector ? o.sector.name : '-'}</td>
          <td><span class="tag ${o.status}">${o.status}</span></td>
          <td style="display:flex; gap:6px;">
            ${o.status === 'aberta' ? `<button class="btn btn-success" style="padding:3px 8px; font-size:11px;" onclick="closeOS('${o._id}')">Fechar</button>` : ''}
            <button class="btn btn-danger" style="padding:3px 8px; font-size:11px;" onclick="deleteOS('${o._id}')">Excluir</button>
          </td>
        </tr>`).join('') + '</tbody></table>';
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function createOS() {
  try {
    const body = {
      project: currentProjectId,
      number: document.getElementById('osNumber').value.trim(),
      sector: document.getElementById('osSector').value || null,
      description: document.getElementById('osDescription').value.trim()
    };
    if (!body.number) return showToast('Informe o numero da OS.');

    await apiRequest('/service-orders', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('OS aberta.');
    document.getElementById('osNumber').value = '';
    document.getElementById('osDescription').value = '';
    loadOS();
    loadOsSummary();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function closeOS(id) {
  try {
    await apiRequest(`/service-orders/${id}`, { method: 'PUT', body: { status: 'fechada' }, adminKey: getAdminKey() });
    loadOS();
    loadOsSummary();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function deleteOS(id) {
  try {
    await apiRequest(`/service-orders/${id}`, { method: 'DELETE', adminKey: getAdminKey() });
    loadOS();
    loadOsSummary();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

// ===== Empresas terceirizadas =====
async function loadOutsourced() {
  try {
    outsourcedCache = await apiRequest(`/outsourced/project/${currentProjectId}`);
    const container = document.getElementById('outsourcedList');
    if (outsourcedCache.length === 0) {
      container.innerHTML = '<div class="empty-state">Nenhuma empresa cadastrada.</div>';
      return;
    }
    container.innerHTML = outsourcedCache.map((c) => `
      <div style="border-bottom:1px solid var(--border); padding:10px 0;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <b>${c.name}</b> <span class="tag ${c.status}">${c.status}</span><br/>
            <span style="color:var(--text-muted); font-size:13px;">${c.service || '-'}</span>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-secondary" style="font-size:12px;" onclick="openOutsourcedEvolution('${c._id}')">Evolucao (${c.currentEvolution}%)</button>
            <button class="btn btn-danger" style="font-size:12px;" onclick="deleteOutsourced('${c._id}')">Excluir</button>
          </div>
        </div>
      </div>`).join('');
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function createOutsourced() {
  try {
    const body = {
      project: currentProjectId,
      name: document.getElementById('ocName').value.trim(),
      service: document.getElementById('ocService').value.trim(),
      contact: document.getElementById('ocContact').value.trim(),
      currentEvolution: Number(document.getElementById('ocEvolution').value) || 0
    };
    if (!body.name) return showToast('Informe o nome da empresa.');

    await apiRequest('/outsourced', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Empresa adicionada.');
    document.getElementById('ocName').value = '';
    document.getElementById('ocService').value = '';
    document.getElementById('ocContact').value = '';
    document.getElementById('ocEvolution').value = 0;
    loadOutsourced();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function deleteOutsourced(id) {
  if (!confirm('Excluir esta empresa?')) return;
  try {
    await apiRequest(`/outsourced/${id}`, { method: 'DELETE', adminKey: getAdminKey() });
    loadOutsourced();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function openOutsourcedEvolution(id) {
  activeOutsourcedId = id;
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

async function addOutsourcedEvolution() {
  try {
    const body = {
      percentage: Number(document.getElementById('oeNewPercentage').value),
      note: document.getElementById('oeNewNote').value.trim()
    };
    await apiRequest(`/outsourced/${activeOutsourcedId}/evolution`, { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Evolucao registrada.');
    document.getElementById('oeNewPercentage').value = '';
    document.getElementById('oeNewNote').value = '';
    openOutsourcedEvolution(activeOutsourcedId);
    loadOutsourced();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

// ===== Gastos (materiais e oleos) =====
async function loadExpenses() {
  try {
    const [expenses, summary] = await Promise.all([
      apiRequest(`/expenses/project/${currentProjectId}`),
      apiRequest(`/expenses/project/${currentProjectId}/summary`)
    ]);

    document.getElementById('expensesSummary').innerHTML =
      `Gasto total: ${formatMoney(summary.totalGasto)} &nbsp;|&nbsp; Ganho total: ${formatMoney(summary.totalGanho)} &nbsp;|&nbsp; Saldo: ${formatMoney(summary.saldo)}`;

    const container = document.getElementById('expensesList');
    if (expenses.length === 0) {
      container.innerHTML = '<div class="empty-state">Nenhum lancamento.</div>';
      return;
    }
    container.innerHTML = `<table><thead><tr><th>Data</th><th>Categoria</th><th>Descricao</th><th>Valor</th><th>Tipo</th><th></th></tr></thead><tbody>` +
      expenses.map((e) => `
        <tr>
          <td>${formatDate(e.date)}</td>
          <td>${e.category}</td>
          <td>${e.description}</td>
          <td>${formatMoney(e.totalValue)}</td>
          <td><span class="tag ${e.kind}">${e.kind}</span></td>
          <td><button class="btn btn-danger" style="padding:3px 8px; font-size:11px;" onclick="deleteExpense('${e._id}')">Excluir</button></td>
        </tr>`).join('') + '</tbody></table>';
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function createExpense() {
  try {
    const body = {
      project: currentProjectId,
      category: document.getElementById('exCategory').value,
      description: document.getElementById('exDescription').value.trim(),
      quantity: Number(document.getElementById('exQuantity').value),
      unit: document.getElementById('exUnit').value.trim() || 'un',
      unitValue: Number(document.getElementById('exUnitValue').value),
      kind: document.getElementById('exKind').value,
      note: document.getElementById('exNote').value.trim()
    };
    if (!body.description) return showToast('Informe a descricao.');

    await apiRequest('/expenses', { method: 'POST', body, adminKey: getAdminKey() });
    showToast('Lancamento registrado.');
    document.getElementById('exDescription').value = '';
    document.getElementById('exQuantity').value = '';
    document.getElementById('exUnitValue').value = '';
    document.getElementById('exNote').value = '';
    loadExpenses();
    loadExpensesSummary();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

async function deleteExpense(id) {
  try {
    await apiRequest(`/expenses/${id}`, { method: 'DELETE', adminKey: getAdminKey() });
    loadExpenses();
    loadExpensesSummary();
  } catch (err) {
    showToast('Erro: ' + err.message);
  }
}

// ===== Exportar relatorio =====
function exportReport() {
  if (!currentProjectId) return showToast('Selecione um projeto.');
  window.open(`/api/reports/project/${currentProjectId}/excel`, '_blank');
}

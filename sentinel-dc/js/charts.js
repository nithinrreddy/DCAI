/* ═══════════════════════════════════════════════════════════════
   SENTINEL DC — CHARTS MODULE
   All Chart.js visualizations
   ═══════════════════════════════════════════════════════════════ */

const OFFENSE_COLORS = {
  'THEFT/OTHER':               '#378ADD',
  'THEFT F/AUTO':              '#185FA5',
  'MOTOR VEHICLE THEFT':       '#EF9F27',
  'ASSAULT W/DANGEROUS WEAPON':'#E24B4A',
  'BURGLARY':                  '#1D9E75',
  'ROBBERY':                   '#D4537E',
  'SEX ABUSE':                 '#7F77DD',
  'HOMICIDE':                  '#D85A30',
  'ARSON':                     '#888780',
};

const WARD_COLORS = [
  '#E24B4A','#E24B4A','#EF9F27','#EF9F27',
  '#378ADD','#378ADD','#1D9E75','#1D9E75',
];

let _offenseChart, _trendChart, _wardPolicyChart, _sectorRiskChart;

function destroyChart(ref) { if (ref) { try { ref.destroy(); } catch(e) {} } }

function renderOffenseChart(crimeData) {
  const byOffense = groupBy(crimeData, 'OFFENSE');
  const sorted = Object.entries(byOffense).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const labels = sorted.map(([k]) => k.length > 18 ? k.slice(0, 17) + '…' : k);
  const values = sorted.map(([, v]) => v);
  const bgColors = sorted.map(([k]) => OFFENSE_COLORS[k] || '#888780');

  destroyChart(_offenseChart);
  const ctx = document.getElementById('offenseChart');
  if (!ctx) return;
  _offenseChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ data: values, backgroundColor: bgColors, borderRadius: 5, borderSkipped: false }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 9 }, autoSkip: false, maxRotation: 38 }, grid: { display: false } },
        y: { ticks: { font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.04)' } },
      },
    },
  });
}

function renderTrendChart(crimeData) {
  const monthly = {};
  crimeData.forEach(inc => {
    if (!inc.REPORT_DAT) return;
    const d = new Date(inc.REPORT_DAT);
    const key = d.getMonth();
    monthly[key] = (monthly[key] || 0) + 1;
  });
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const vals = months.map((_, i) => monthly[i] || 0);

  destroyChart(_trendChart);
  const ctx = document.getElementById('trendChart');
  if (!ctx) return;
  _trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Incidents',
        data: vals,
        borderColor: '#1a3a6e',
        backgroundColor: 'rgba(26,58,110,0.07)',
        tension: 0.42,
        fill: true,
        pointRadius: 3,
        pointBackgroundColor: '#1a3a6e',
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.04)' } },
      },
    },
  });
}

function renderWardPolicyChart(crimeData) {
  const byWard = groupBy(crimeData, 'WARD');
  const sorted = Object.entries(byWard).sort((a, b) => Number(a[0]) - Number(b[0]));
  const labels = sorted.map(([w]) => `Ward ${w}`);
  const values = sorted.map(([, v]) => v);
  const bgColors = values.map((v, i) => {
    const max = Math.max(...values);
    const ratio = v / max;
    if (ratio > 0.75) return '#E24B4A';
    if (ratio > 0.5)  return '#EF9F27';
    return '#378ADD';
  });

  destroyChart(_wardPolicyChart);
  const ctx = document.getElementById('wardPolicyChart');
  if (!ctx) return;
  _wardPolicyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: bgColors,
        borderRadius: 5,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.04)' } },
      },
    },
  });
}

function renderSectorRiskChart(sectorData, crimeData) {
  const byDistrict = groupBy(crimeData, 'DISTRICT');
  const districts = Object.entries(byDistrict).sort((a,b) => Number(a[0]) - Number(b[0])).slice(0, 7);
  const labels = districts.map(([d]) => `District ${d}`);
  const values = districts.map(([, v]) => v);
  const max = Math.max(...values) || 1;
  const bgColors = values.map(v => {
    const r = v / max;
    if (r > 0.75) return '#E24B4A';
    if (r > 0.45) return '#EF9F27';
    return '#1D9E75';
  });

  destroyChart(_sectorRiskChart);
  const ctx = document.getElementById('sectorRiskChart');
  if (!ctx) return;
  _sectorRiskChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: bgColors,
        borderRadius: 5,
      }],
    },
    options: {
      indexAxis: 'y',
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.04)' } },
        y: { ticks: { font: { size: 11 } }, grid: { display: false } },
      },
    },
  });
}

function renderWardBars(crimeData) {
  const byWard = groupBy(crimeData, 'WARD');
  const sorted = Object.entries(byWard).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = sorted[0]?.[1] || 1;
  let html = '';
  sorted.forEach(([ward, count], i) => {
    const pct = Math.round((count / max) * 100);
    const risk = pct > 70 ? { l: 'HIGH', c: 'risk-high' } : pct > 40 ? { l: 'MED', c: 'risk-med' } : { l: 'LOW', c: 'risk-low' };
    html += `<div class="ward-row">
      <div class="ward-label">Ward ${ward}</div>
      <div class="ward-bar-wrap"><div class="ward-bar" style="width:0%;background:${WARD_COLORS[i] || '#378ADD'}" data-pct="${pct}"></div></div>
      <div class="ward-count">${count}</div>
      <div class="ward-risk ${risk.c}">${risk.l}</div>
    </div>`;
  });
  const el = document.getElementById('ward-bars');
  if (el) {
    el.innerHTML = html || '<div class="loading-msg">No ward data available</div>';
    /* Animate bars after render */
    setTimeout(() => {
      el.querySelectorAll('.ward-bar').forEach(b => {
        b.style.width = b.dataset.pct + '%';
      });
    }, 50);
  }
  return sorted;
}

function renderRecentIncidents(crimeData) {
  const BADGE_MAP = {
    'THEFT/OTHER':                { cls: 'b-theft',    short: 'THEFT' },
    'THEFT F/AUTO':               { cls: 'b-theft',    short: 'THEFT AUTO' },
    'MOTOR VEHICLE THEFT':        { cls: 'b-motor',    short: 'VEHICLE' },
    'ASSAULT W/DANGEROUS WEAPON': { cls: 'b-assault',  short: 'ASSAULT' },
    'BURGLARY':                   { cls: 'b-burglary', short: 'BURGLARY' },
    'ROBBERY':                    { cls: 'b-robbery',  short: 'ROBBERY' },
  };
  const recent = crimeData.slice(0, 8);
  let html = '';
  recent.forEach(inc => {
    const type = inc.OFFENSE || 'UNKNOWN';
    const badge = BADGE_MAP[type] || { cls: 'b-other', short: type.slice(0, 10) };
    const loc = (inc.BLOCK || 'Unknown location').slice(0, 34);
    const dt = inc.REPORT_DAT ? new Date(inc.REPORT_DAT) : null;
    const timeStr = dt
      ? dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' · ' +
        dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : '—';
    html += `<div class="incident-row">
      <div class="incident-badge ${badge.cls}">${badge.short}</div>
      <div>
        <div class="incident-loc">${loc}</div>
        <div class="incident-meta">Ward ${inc.WARD || '?'} · ${timeStr}${inc.SHIFT ? ' · ' + inc.SHIFT : ''}</div>
      </div>
    </div>`;
  });
  const el = document.getElementById('recent-list');
  if (el) el.innerHTML = html || '<div class="loading-msg">No recent incidents</div>';
}

function render311(data) {
  const byCat = groupBy(data, 'SERVICECODEDESCRIPTION');
  const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = sorted[0]?.[1] || 1;
  let html = '';
  sorted.forEach(([cat, count]) => {
    const pct = Math.round((count / max) * 100);
    const short = cat && cat.length > 32 ? cat.slice(0, 31) + '…' : (cat || 'Unknown');
    html += `<div class="svc-row">
      <div class="svc-name">${short}</div>
      <div class="svc-bar-wrap"><div class="svc-bar" style="width:${pct}%"></div></div>
      <div class="svc-count">${count}</div>
    </div>`;
  });
  const el = document.getElementById('calls-311');
  if (el) el.innerHTML = html || '<div class="loading-msg">No 311 data available</div>';
}

function renderFunnel() {
  const funnel = [
    { label: 'Incidents reported',  pct: 100, color: '#0f2449' },
    { label: 'Units dispatched',    pct: 84,  color: '#1a3a6e' },
    { label: 'On-scene response',   pct: 73,  color: '#378ADD' },
    { label: 'Case opened',         pct: 57,  color: '#85B7EB' },
    { label: 'Resolved / closed',   pct: 39,  color: '#B5D4F4' },
  ];
  let html = '';
  funnel.forEach(f => {
    html += `<div class="funnel-row">
      <div class="funnel-label">${f.label}</div>
      <div class="funnel-bar-wrap"><div class="funnel-bar" style="width:${f.pct}%;background:${f.color}"></div></div>
      <div class="funnel-pct">${f.pct}%</div>
    </div>`;
  });
  const el = document.getElementById('funnel-bars');
  if (el) el.innerHTML = html;
}

function renderSectorsTable(sectorData, crimeData) {
  const byDistrict = groupBy(crimeData, 'DISTRICT');
  const maxInc = Math.max(...Object.values(byDistrict), 1);

  let html = `<div style="overflow-x:auto;"><table class="sector-table">
    <thead><tr>
      <th>Sector / PSA</th>
      <th>District</th>
      <th>Incident Load</th>
      <th>Risk Level</th>
      <th>Recommended Action</th>
    </tr></thead><tbody>`;

  const districts = [...new Set(sectorData.map(s => s.DISTRICT).filter(Boolean))].sort();
  districts.slice(0, 7).forEach(d => {
    const count = byDistrict[d] || 0;
    const ratio = count / maxInc;
    const risk = ratio > 0.7 ? { l: 'HIGH', c: 'risk-high' } : ratio > 0.4 ? { l: 'MED', c: 'risk-med' } : { l: 'LOW', c: 'risk-low' };
    const action = risk.l === 'HIGH' ? 'Increase patrol density' : risk.l === 'MED' ? 'Standard + monitoring' : 'Standard deployment';
    const sectors = sectorData.filter(s => s.DISTRICT === d).slice(0, 2);
    const psas = sectors.map(s => s.NAME || s.SECTOR || `PSA ${d}0X`).join(', ');
    html += `<tr>
      <td><span style="font-family:'IBM Plex Mono',monospace;font-size:12px;">${psas || `District ${d} PSAs`}</span></td>
      <td>District ${d}</td>
      <td><span style="font-family:'IBM Plex Mono',monospace;">${count} incidents</span></td>
      <td><span class="risk-badge ${risk.c}">${risk.l}</span></td>
      <td style="font-size:12px;color:#4a5568;">${action}</td>
    </tr>`;
  });

  html += '</tbody></table></div>';
  const el = document.getElementById('sectors-table');
  if (el) el.innerHTML = html;
}

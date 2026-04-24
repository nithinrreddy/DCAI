/* ═══════════════════════════════════════════════════════════════
   SENTINEL DC — MAIN APP
   Orchestrates data fetch → render → AI analysis
   ═══════════════════════════════════════════════════════════════ */

/* Global state */
window._sentinelCrimeData = [];
window._sentinel311Data   = [];
window._sentinelSectors   = [];

const PAGE_TITLES = {
  command:    'Command Center',
  map:        'Live Map',
  briefing:   'AI Shift Briefing',
  sectors:    'Police Sectors',
  government: 'Government Dashboard',
  deadletter: 'Dead Letter Integration',
};

/* ── TAB SWITCHING ── */
function switchTab(tab, el) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const panel = document.getElementById(`tab-${tab}`);
  if (panel) panel.classList.add('active');
  if (el) el.classList.add('active');
  const titleEl = document.getElementById('topbar-title');
  if (titleEl) titleEl.textContent = PAGE_TITLES[tab] || tab;

  /* Lazy init map */
  if (tab === 'map' && window._sentinelCrimeData.length > 0) {
    setTimeout(() => {
      initMap(window._sentinelCrimeData);
      addMapLegend();
    }, 100);
  }
}

/* ── METRICS UPDATE ── */
function updateMetrics(crimeData, data311, sectorData, dataYear) {
  const byWard = groupBy(crimeData, 'WARD');
  const byOffense = groupBy(crimeData, 'OFFENSE');
  const topWard = Object.entries(byWard).sort((a, b) => b[1] - a[1])[0];
  const topOffense = Object.entries(byOffense).sort((a, b) => b[1] - a[1])[0];

  setMetric('mc-total',   crimeData.length.toLocaleString(), `from opendata.dc.gov (${dataYear})`);
  setMetric('mc-ward',    `W${topWard?.[0] || '—'}`, `${topWard?.[1] || 0} incidents`);
  setMetric('mc-offense', (topOffense?.[0] || '—').split(' ').slice(0, 2).join(' '), `${topOffense?.[1] || 0} cases`);
  setMetric('mc-311',     data311.length > 0 ? data311.length.toLocaleString() : '—', '311 service requests');
  setMetric('mc-sectors', sectorData.length > 0 ? sectorData.length : '56', 'PSAs across 7 districts');

  /* Topbar badges */
  const ibadge = document.getElementById('incident-badge');
  const wbadge = document.getElementById('ward-badge');
  if (ibadge) ibadge.textContent = `${crimeData.length.toLocaleString()} incidents`;
  if (wbadge) wbadge.textContent = `Ward ${topWard?.[0]} highest`;

  /* Government dashboard metrics */
  setEl('gov-total',          crimeData.length.toLocaleString());
  setEl('gov-sectors-count',  sectorData.length || 56);
  setEl('gov-offense-types',  Object.keys(byOffense).length);
}

function setMetric(id, val, sub) {
  const card = document.getElementById(id);
  if (!card) return;
  card.querySelector('.mc-val').textContent = val;
  card.querySelector('.mc-sub').textContent = sub;
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ── LIVE STATUS ── */
function setStatus(text, alive = true) {
  const dot  = document.getElementById('live-dot');
  const label = document.getElementById('live-label');
  if (dot)   dot.style.background = alive ? '#22c55e' : '#EF9F27';
  if (label) label.textContent = text;
}

/* ── DATE ── */
function updateDate() {
  const el = document.getElementById('topbar-date');
  if (el) {
    el.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }
}

/* ── FULL INIT ── */
async function init() {
  updateDate();
  setInterval(updateDate, 60000);

  setStatus('Connecting to opendata.dc.gov…', false);

  /* Fetch all three data sources in parallel */
  setStatus('Fetching crime data…', false);
  const [crimeResult, data311, sectorData] = await Promise.all([
    fetchCrimeData(),
    fetch311Data(),
    fetchSectorData(),
  ]);

  const { data: crimeData, year: dataYear } = crimeResult;

  /* Store globally */
  window._sentinelCrimeData = crimeData;
  window._sentinel311Data   = data311;
  window._sentinelSectors   = sectorData;

  /* Status */
  const isLive = dataYear !== 'demo';
  setStatus(
    isLive
      ? `Live · ${crimeData.length} incidents · ${dataYear}`
      : `Demo data · ${crimeData.length} incidents`,
    true,
  );

  /* Render all UI */
  updateMetrics(crimeData, data311, sectorData, dataYear);

  /* Command center */
  renderWardBars(crimeData);
  renderRecentIncidents(crimeData);
  renderOffenseChart(crimeData);
  if (data311.length > 0) {
    render311(data311);
  } else {
    const el311 = document.getElementById('calls-311');
    if (el311) el311.innerHTML = `<div class="loading-msg">311 API returned no data (CORS policy).<br>Data available at opendata.dc.gov directly.</div>`;
  }

  /* Government dashboard */
  renderTrendChart(crimeData);
  renderWardPolicyChart(crimeData);
  renderFunnel();

  /* Sectors tab */
  renderSectorsTable(sectorData, crimeData);
  renderSectorRiskChart(sectorData, crimeData);

  /* AI — non-blocking */
  runCommandInsight(crimeData, data311);
  runSectorAnalysis(crimeData, sectorData);
}

/* ── REFRESH ── */
async function refreshData() {
  const btn = document.querySelector('.refresh-btn');
  if (btn) btn.textContent = '↺ Refreshing…';
  setStatus('Refreshing data…', false);
  await init();
  if (btn) btn.textContent = '↺ Refresh';
}

/* ── BOOT ── */
document.addEventListener('DOMContentLoaded', init);

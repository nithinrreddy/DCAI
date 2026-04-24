/* ═══════════════════════════════════════════════════════════════
   SENTINEL DC — MAP MODULE
   Leaflet.js map with DC crime incident plotting
   ═══════════════════════════════════════════════════════════════ */

let _map = null;
let _incidentLayer = null;
let _currentLayer = 'incidents';

const OFFENSE_MAP_COLOR = {
  'THEFT/OTHER':                '#378ADD',
  'THEFT F/AUTO':               '#185FA5',
  'MOTOR VEHICLE THEFT':        '#EF9F27',
  'ASSAULT W/DANGEROUS WEAPON': '#E24B4A',
  'BURGLARY':                   '#1D9E75',
  'ROBBERY':                    '#D4537E',
  'SEX ABUSE':                  '#7F77DD',
  'HOMICIDE':                   '#D85A30',
};

/* DC center coordinates */
const DC_CENTER = [38.9072, -77.0369];

function initMap(crimeData) {
  if (_map) return; /* Already initialized */

  _map = L.map('dc-map', {
    center: DC_CENTER,
    zoom: 12,
    zoomControl: true,
  });

  /* Clean tile layer - CartoDB light */
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '© OpenStreetMap contributors © CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  }).addTo(_map);

  plotIncidents(crimeData);
}

function plotIncidents(crimeData) {
  if (!_map) return;

  /* Clear old layer */
  if (_incidentLayer) {
    _map.removeLayer(_incidentLayer);
    _incidentLayer = null;
  }

  const markers = [];

  crimeData.forEach(inc => {
    let lat = inc.LATITUDE;
    let lng = inc.LONGITUDE;

    /* Skip if no valid coordinates */
    if (!lat || !lng || lat === 0 || lng === 0) return;
    /* Sanity check - DC is roughly 38.8-38.99 N, 76.9-77.12 W */
    if (lat < 38.7 || lat > 39.1 || lng < -77.2 || lng > -76.8) return;

    const color = OFFENSE_MAP_COLOR[inc.OFFENSE] || '#888780';
    const dt = inc.REPORT_DAT ? new Date(inc.REPORT_DAT) : null;
    const timeStr = dt ? dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

    const marker = L.circleMarker([lat, lng], {
      radius: 6,
      fillColor: color,
      color: '#fff',
      weight: 1.5,
      opacity: 1,
      fillOpacity: 0.8,
    }).bindPopup(`
      <div style="font-family:DM Sans,sans-serif;min-width:180px;">
        <div style="font-size:11px;font-weight:600;color:#0f2449;margin-bottom:4px;">${inc.OFFENSE || 'Unknown offense'}</div>
        <div style="font-size:11px;color:#4a5568;">${inc.BLOCK || 'Location unavailable'}</div>
        <div style="font-size:10px;color:#8a9bb0;margin-top:4px;font-family:IBM Plex Mono,monospace;">
          Ward ${inc.WARD || '?'} · District ${inc.DISTRICT || '?'}<br>
          ${timeStr}${inc.SHIFT ? ' · ' + inc.SHIFT + ' shift' : ''}
        </div>
      </div>
    `);

    markers.push(marker);
  });

  if (markers.length > 0) {
    _incidentLayer = L.layerGroup(markers).addTo(_map);
  }

  /* Add DC ward boundary labels */
  addWardLabels();
}

function addWardLabels() {
  if (!_map) return;
  /* Approximate ward centers for DC */
  const wardCenters = [
    { ward: 1, lat: 38.9308, lng: -77.0312 },
    { ward: 2, lat: 38.9040, lng: -77.0469 },
    { ward: 3, lat: 38.9250, lng: -77.0676 },
    { ward: 4, lat: 38.9540, lng: -77.0235 },
    { ward: 5, lat: 38.9283, lng: -76.9858 },
    { ward: 6, lat: 38.8890, lng: -76.9958 },
    { ward: 7, lat: 38.8933, lng: -76.9501 },
    { ward: 8, lat: 38.8408, lng: -76.9978 },
  ];

  wardCenters.forEach(w => {
    L.marker([w.lat, w.lng], {
      icon: L.divIcon({
        className: '',
        html: `<div style="background:rgba(15,36,73,0.75);color:#fff;font-family:IBM Plex Mono,monospace;font-size:10px;font-weight:600;padding:3px 7px;border-radius:4px;white-space:nowrap;">W${w.ward}</div>`,
        iconAnchor: [16, 10],
      }),
    }).addTo(_map);
  });
}

function setMapLayer(layer, btn) {
  _currentLayer = layer;
  document.querySelectorAll('.map-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  /* For this demo all layers use the same incident data
     In production, switch to sector polygons or heatmap library */
  if (window._sentinelCrimeData) {
    plotIncidents(window._sentinelCrimeData);
  }
}

function addMapLegend() {
  if (!_map) return;
  const legend = L.control({ position: 'bottomright' });
  legend.onAdd = () => {
    const div = L.DomUtil.create('div');
    div.style.cssText = 'background:#fff;padding:10px 14px;border-radius:8px;border:1px solid rgba(0,0,0,0.1);font-family:DM Sans,sans-serif;font-size:11px;line-height:1.8;';
    div.innerHTML = '<div style="font-weight:600;margin-bottom:6px;color:#0f2449;">Offense Type</div>' +
      Object.entries(OFFENSE_MAP_COLOR).slice(0, 6).map(([offense, color]) =>
        `<div style="display:flex;align-items:center;gap:6px;">
          <div style="width:10px;height:10px;border-radius:50%;background:${color};flex-shrink:0;"></div>
          <span style="color:#4a5568;">${offense.length > 20 ? offense.slice(0, 19) + '…' : offense}</span>
        </div>`
      ).join('');
    return div;
  };
  legend.addTo(_map);
}

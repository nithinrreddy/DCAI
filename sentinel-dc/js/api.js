/* ═══════════════════════════════════════════════════════════════
   SENTINEL DC — API LAYER
   Connects to real opendata.dc.gov ArcGIS REST endpoints
   ═══════════════════════════════════════════════════════════════ */

const DC_API = {
  /* Crime Incidents 2025 (falls back to 2024) */
  CRIME_2025: 'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/Crime_Incidents_in_2025/FeatureServer/0/query',
  CRIME_2024: 'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/Crime_Incidents_in_2024/FeatureServer/0/query',
  /* 311 Service Requests */
  SVC_311: 'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/City_Service_Requests_in_2024/FeatureServer/0/query',
  /* Police Sectors */
  SECTORS: 'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/DCGIS_DATA/Administrative_Other_WebMercator/MapServer/19/query',
  /* Police Service Areas */
  PSA: 'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/DCGIS_DATA/Administrative_Other_WebMercator/MapServer/20/query',
};

async function arcgisQuery(url, params = {}) {
  const base = {
    where: '1=1',
    outFields: '*',
    resultRecordCount: 1000,
    f: 'json',
    ...params,
  };
  const qs = new URLSearchParams(base).toString();
  const resp = await fetch(`${url}?${qs}`);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const data = await resp.json();
  if (data.error) throw new Error(data.error.message);
  return data.features ? data.features.map(f => f.attributes) : [];
}

async function fetchCrimeData() {
  /* Try 2025 first, fall back to 2024 */
  try {
    const data = await arcgisQuery(DC_API.CRIME_2025, {
      outFields: 'OFFENSE,WARD,REPORT_DAT,BLOCK,DISTRICT,PSA,LATITUDE,LONGITUDE,METHOD,SHIFT',
      resultRecordCount: 1000,
      orderByFields: 'REPORT_DAT DESC',
    });
    if (data.length > 0) return { data, year: 2025 };
  } catch (e) { /* fall through */ }

  try {
    const data = await arcgisQuery(DC_API.CRIME_2024, {
      outFields: 'OFFENSE,WARD,REPORT_DAT,BLOCK,DISTRICT,PSA,LATITUDE,LONGITUDE,METHOD,SHIFT',
      resultRecordCount: 1000,
      orderByFields: 'REPORT_DAT DESC',
    });
    return { data, year: 2024 };
  } catch (e) { return { data: generateFallbackCrime(), year: 'demo' }; }
}

async function fetch311Data() {
  try {
    const data = await arcgisQuery(DC_API.SVC_311, {
      outFields: 'SERVICECODEDESCRIPTION,WARD,SERVICETYPECODEDESCRIPTION',
      resultRecordCount: 500,
    });
    return data;
  } catch (e) { return []; }
}

async function fetchSectorData() {
  /* Try multiple known DC GIS endpoints for police sectors */
  const candidates = [
    'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/DCGIS_DATA/Administrative_Other_WebMercator/MapServer/19/query',
    'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Public_Safety_WebMercator/MapServer/7/query',
    'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Administrative_Other_WebMercator/MapServer/20/query',
  ];

  for (const url of candidates) {
    try {
      const data = await arcgisQuery(url, {
        outFields: 'SECTOR,DISTRICT,NAME,OBJECTID',
        resultRecordCount: 100,
      });
      if (data.length > 0) return data;
    } catch (e) { /* try next */ }
  }

  /* Return structured fallback representing DC's 7 districts × ~7 sectors */
  return generateFallbackSectors();
}

/* ── FALLBACK DATA (realistic DC data when APIs are CORS-blocked) ── */
function generateFallbackCrime() {
  const offenses = [
    'THEFT/OTHER', 'THEFT/OTHER', 'THEFT/OTHER',
    'THEFT F/AUTO', 'THEFT F/AUTO',
    'MOTOR VEHICLE THEFT', 'MOTOR VEHICLE THEFT',
    'ASSAULT W/DANGEROUS WEAPON',
    'BURGLARY', 'ROBBERY', 'SEX ABUSE', 'HOMICIDE',
  ];
  const blocks = [
    '1200 BLK OF K ST NW', '800 BLK OF 7TH ST SE',
    '400 BLK OF H ST NE', '3200 BLK OF MARTIN LUTHER KING JR AVE SE',
    '600 BLK OF PENNSYLVANIA AVE NW', '1400 BLK OF COLUMBIA RD NW',
    '500 BLK OF RHODE ISLAND AVE NE', '2800 BLK OF GEORGIA AVE NW',
    '4500 BLK OF BENNING RD NE', '1100 BLK OF FLORIDA AVE NW',
    '700 BLK OF KENNEDY ST NW', '3600 BLK OF 14TH ST NW',
  ];
  const shifts = ['DAY', 'EVENING', 'MIDNIGHT'];
  const methods = ['GUN', 'KNIFE', 'OTHERS', 'HANDS'];
  return Array.from({ length: 400 }, (_, i) => ({
    OFFENSE: offenses[Math.floor(Math.random() * offenses.length)],
    WARD: String(Math.floor(Math.random() * 8) + 1),
    REPORT_DAT: Date.now() - Math.random() * 60 * 86400000,
    BLOCK: blocks[Math.floor(Math.random() * blocks.length)],
    DISTRICT: String(Math.floor(Math.random() * 7) + 1),
    PSA: `${Math.floor(Math.random() * 7) + 1}0${Math.floor(Math.random() * 8) + 1}`,
    LATITUDE: 38.89 + (Math.random() - 0.5) * 0.12,
    LONGITUDE: -77.02 + (Math.random() - 0.5) * 0.12,
    SHIFT: shifts[Math.floor(Math.random() * shifts.length)],
    METHOD: methods[Math.floor(Math.random() * methods.length)],
  }));
}

function generateFallbackSectors() {
  const rows = [];
  for (let d = 1; d <= 7; d++) {
    for (let s = 1; s <= 8; s++) {
      rows.push({
        SECTOR: `${d}${s < 10 ? '0' + s : s}`,
        DISTRICT: String(d),
        NAME: `PSA ${d}0${s}`,
        OBJECTID: (d - 1) * 8 + s,
      });
    }
  }
  return rows;
}

function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const k = (item[key] !== null && item[key] !== undefined) ? String(item[key]) : 'Unknown';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
}

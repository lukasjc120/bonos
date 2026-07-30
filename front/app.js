// ==========================================================================
// El backend Python (carpeta /backend) expone GET /api/instrumentos con
// precios en vivo (data912.com) combinados con el catálogo de instrumentos.
// Si el backend no está corriendo, la app cae automáticamente a los datos
// de muestra de abajo, para que la demo nunca se rompa.
// ==========================================================================
const API_BASE_URL = 'http://localhost:5000';

// Datos de muestra / respaldo offline (se usan solo si el backend no responde)
// category: 'bono' (Bono Soberano) | 'on' (Obligación Negociable) | 'letra' (Letra del Tesoro) | 'accion'
const mockBondsData = [
  // --- Bonos Soberanos (USD) ---
  { ticker: "AL30D", name: "Bonar 2030 (USD)",         price: 58.40, variation: 1.25,  tir: 12.8, paridad: 61.2, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "GD30D", name: "Global 2030 (USD)",        price: 61.10, variation: -0.45, tir: 11.4, paridad: 64.5, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "AL29D", name: "Bonar 2029 (USD)",         price: 59.80, variation: 2.10,  tir: 13.1, paridad: 62.9, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "GD35D", name: "Global 2035 (USD)",        price: 48.20, variation: 0.00,  tir: 10.9, paridad: 51.3, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "AL41D", name: "Bonar 2041 (USD)",         price: 42.50, variation: 0.85,  tir: 10.2, paridad: 45.8, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "GD38D", name: "Global 2038 (USD)",        price: 45.90, variation: -0.20, tir: 10.5, paridad: 48.6, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "AE38D", name: "Bonar 2038 (USD)",         price: 44.30, variation: 1.10,  tir: 10.7, paridad: 47.1, category: "bono",  tipoLabel: "Bono Soberano", currency: "USD" },

  // --- Obligaciones Negociables (USD) ---
  { ticker: "YMCXD", name: "YPF 2026 ON (USD)",        price: 97.20, variation: 0.15,  tir: 8.9,  paridad: 98.1, category: "on",     tipoLabel: "Obligación Negociable", currency: "USD" },
  { ticker: "PNDCD", name: "Pampa Energía 2027 ON (USD)", price: 95.60, variation: -0.10, tir: 9.4, paridad: 96.8, category: "on",   tipoLabel: "Obligación Negociable", currency: "USD" },
  { ticker: "TLC1D", name: "Telecom Argentina 2028 ON (USD)", price: 92.10, variation: 0.35, tir: 9.8, paridad: 93.5, category: "on", tipoLabel: "Obligación Negociable", currency: "USD" },
  { ticker: "CRESD", name: "Cresud 2027 ON (USD)",     price: 90.30, variation: 0.60,  tir: 10.1, paridad: 91.7, category: "on",    tipoLabel: "Obligación Negociable", currency: "USD" },

  // --- Letras del Tesoro (ARS) ---
  { ticker: "S16E7", name: "Lecap S16E7 (ene 2027)",   price: 92.40, variation: 0.30,  tir: 38.5, paridad: 94.0, category: "letra", tipoLabel: "Letra del Tesoro", currency: "ARS" },
  { ticker: "S30A7", name: "Lecap S30A7 (abr 2027)",   price: 88.10, variation: -0.15, tir: 40.2, paridad: 89.5, category: "letra", tipoLabel: "Letra del Tesoro", currency: "ARS" },
  { ticker: "T15D7", name: "Boncap T15D7 (dic 2027)",  price: 79.50, variation: 0.55,  tir: 42.0, paridad: 81.0, category: "letra", tipoLabel: "Letra del Tesoro", currency: "ARS" },

  // --- Acciones - Panel Líder (Merval, ARS) ---
  { ticker: "GGAL", name: "Grupo Financiero Galicia",  price: 6850.00,  variation: 1.80,  open: 6730.00,  dayHigh: 6910.00,  dayLow: 6700.00,  category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "YPFD", name: "YPF S.A.",                  price: 38200.00, variation: -0.90, open: 38550.00, dayHigh: 38700.00, dayLow: 38050.00, category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "PAMP", name: "Pampa Energía",              price: 4210.00,  variation: 2.30,  open: 4110.00,  dayHigh: 4245.00,  dayLow: 4095.00,  category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "BMA",  name: "Banco Macro",                price: 9750.00,  variation: 0.50,  open: 9700.00,  dayHigh: 9820.00,  dayLow: 9660.00,  category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "ALUA", name: "Aluar",                      price: 980.00,   variation: -0.30, open: 985.00,   dayHigh: 992.00,   dayLow: 972.00,   category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "CEPU", name: "Central Puerto",             price: 2150.00,  variation: 1.10,  open: 2125.00,  dayHigh: 2170.00,  dayLow: 2110.00,  category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "TXAR", name: "Ternium Argentina",          price: 1620.00,  variation: 0.00,  open: 1618.00,  dayHigh: 1635.00,  dayLow: 1605.00,  category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },
  { ticker: "BYMA", name: "Bolsas y Mercados Argentinos", price: 3480.00, variation: 0.70,  open: 3455.00,  dayHigh: 3510.00,  dayLow: 3440.00,  category: "accion", panel: "lider",   tipoLabel: "Acción Líder", currency: "ARS" },

  // --- Acciones - Panel General (Merval, ARS) ---
  { ticker: "CRES", name: "Cresud",                     price: 1890.00,  variation: -0.60, open: 1902.00,  dayHigh: 1915.00,  dayLow: 1880.00,  category: "accion", panel: "general", tipoLabel: "Acción General", currency: "ARS" },
  { ticker: "EDN",  name: "Edenor",                     price: 1340.00,  variation: 1.40,  open: 1322.00,  dayHigh: 1352.00,  dayLow: 1315.00,  category: "accion", panel: "general", tipoLabel: "Acción General", currency: "ARS" },
  { ticker: "LOMA", name: "Loma Negra",                  price: 2870.00,  variation: 0.20,  open: 2865.00,  dayHigh: 2890.00,  dayLow: 2850.00,  category: "accion", panel: "general", tipoLabel: "Acción General", currency: "ARS" },
  { ticker: "SUPV", name: "Grupo Supervielle",           price: 970.00,   variation: -1.20, open: 982.00,   dayHigh: 990.00,   dayLow: 965.00,   category: "accion", panel: "general", tipoLabel: "Acción General", currency: "ARS" },
  { ticker: "TGNO4", name: "Transportadora Gas del Norte", price: 1580.00, variation: 0.90, open: 1565.00,  dayHigh: 1595.00,  dayLow: 1558.00,  category: "accion", panel: "general", tipoLabel: "Acción General", currency: "ARS" },
  { ticker: "MIRG", name: "Mirgor",                      price: 15200.00, variation: 2.60,  open: 14820.00, dayHigh: 15350.00, dayLow: 14800.00, category: "accion", panel: "general", tipoLabel: "Acción General", currency: "ARS" },
];

// Estado de la aplicación: fuente de verdad para los datos, la búsqueda, el orden y el filtro activos
const state = {
  bonds: mockBondsData,
  search: "",
  sort: "ticker",
  typeFilter: "all",
};

/**
 * Aplica el filtro de tipo, la búsqueda y el orden elegido, y vuelve a renderizar
 */
function applyFiltersAndRender() {
  const term = state.search.trim().toLowerCase();

  let filtered = state.bonds.filter(bond => {
    const filterKey = bond.category === "accion" ? `${bond.category}-${bond.panel}` : bond.category;
    const matchesType = state.typeFilter === "all" || state.typeFilter === filterKey;
    const matchesTerm = bond.ticker.toLowerCase().includes(term) ||
                         bond.name.toLowerCase().includes(term);
    return matchesType && matchesTerm;
  });

  filtered = sortBonds(filtered, state.sort);

  renderBonds(filtered);
  toggleEmptyState(filtered.length === 0);
}

/**
 * Ordena una lista de instrumentos según el criterio seleccionado
 * @param {Array} bonds
 * @param {string} criteria
 */
function sortBonds(bonds, criteria) {
  const sorted = [...bonds];

  switch (criteria) {
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "variation-desc":
      return sorted.sort((a, b) => b.variation - a.variation);
    case "variation-asc":
      return sorted.sort((a, b) => a.variation - b.variation);
    case "tir-desc":
      return sorted.sort((a, b) => (b.tir ?? -Infinity) - (a.tir ?? -Infinity));
    case "ticker":
    default:
      return sorted.sort((a, b) => a.ticker.localeCompare(b.ticker));
  }
}

/**
 * Renderiza la lista de instrumentos en el contenedor principal del DOM
 * @param {Array} bonds - Lista de objetos de instrumentos
 */
function renderBonds(bonds) {
  const container = document.getElementById('bonds-container');
  container.innerHTML = '';

  bonds.forEach(bond => {
    const isPositive = bond.variation >= 0;
    const changeClass = isPositive ? 'positive' : 'negative';
    const sign = isPositive ? '+' : '';
    const currencySymbol = bond.currency === 'ARS' ? 'ARS $' : 'USD $';
    const badgeClass = bond.category === 'accion' ? `badge-accion-${bond.panel}` : `badge-${bond.category}`;

    const metricsHtml = bond.tir !== undefined
      ? `
        <span class="metric"><span class="metric-label">TIR</span> ${bond.tir.toFixed(1)}%</span>
        <span class="metric"><span class="metric-label">Paridad</span> ${bond.paridad.toFixed(1)}%</span>
      `
      : `
        <span class="metric"><span class="metric-label">Apertura</span> $${bond.open.toFixed(2)}</span>
        <span class="metric"><span class="metric-label">Máx/Mín</span> $${bond.dayHigh.toFixed(2)} / $${bond.dayLow.toFixed(2)}</span>
      `;

    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
      <div class="card-top">
        <div class="ticker">${bond.ticker}</div>
        <span class="badge ${badgeClass}">${bond.tipoLabel}</span>
      </div>
      <div class="bond-name">${bond.name}</div>
      <div class="price">${currencySymbol}${bond.price.toFixed(2)}</div>
      <div class="change ${changeClass}">
        ${sign}${bond.variation.toFixed(2)}%
      </div>
      <div class="metrics">
        ${metricsHtml}
      </div>
    `;

    container.appendChild(card);
  });

  updateTimestamp();
}

/**
 * Muestra u oculta el mensaje de "sin resultados"
 */
function toggleEmptyState(isEmpty) {
  document.getElementById('empty-state').hidden = !isEmpty;
  document.getElementById('bonds-container').hidden = isEmpty;
}

/**
 * Actualiza la hora de la última consulta realizada
 */
function updateTimestamp() {
  const timestampEl = document.getElementById('timestamp');
  const now = new Date();
  timestampEl.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/**
 * Genera una variación aleatoria leve sobre los datos de muestra, para que la
 * demo offline (sin backend) se sienta viva al apretar "Actualizar".
 */
function randomizedMockData() {
  return mockBondsData.map(bond => {
    const priceDelta = (Math.random() - 0.5) * (bond.price * 0.01);
    const newPrice = Math.max(0, bond.price + priceDelta);
    const newVariation = ((newPrice - bond.price) / bond.price) * 100 + bond.variation * 0.3;

    return {
      ...bond,
      price: newPrice,
      variation: Number(newVariation.toFixed(2)),
      live: false,
    };
  });
}

/**
 * Actualiza el indicador de "Datos en vivo" / "Datos de muestra" junto al timestamp
 */
function updateBackendStatusBanner() {
  const el = document.getElementById('backend-status');
  if (state.usingLiveBackend) {
    el.textContent = '● Datos en vivo (data912.com)';
    el.className = 'backend-status live';
  } else {
    el.textContent = '● Datos de muestra (backend no disponible)';
    el.className = 'backend-status mock';
  }
}

/**
 * Carga los instrumentos desde el backend Python (/api/instrumentos).
 * Si falla la conexión, cae a los datos de muestra (con una pequeña
 * variación aleatoria cuando se llama desde el botón "Actualizar").
 */
async function loadInstruments({ isRefresh = false } = {}) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/instrumentos`);
    if (!res.ok) throw new Error('Respuesta no válida del backend');
    const data = await res.json();
    state.bonds = data;
    state.usingLiveBackend = true;
  } catch (err) {
    console.warn(`No se pudo conectar al backend en ${API_BASE_URL}, usando datos de muestra.`, err);
    state.bonds = isRefresh ? randomizedMockData() : mockBondsData.map(b => ({ ...b, live: false }));
    state.usingLiveBackend = false;
  }

  applyFiltersAndRender();
  updateBackendStatusBanner();
}

/**
 * Handler del botón "Actualizar": vuelve a pedir los datos al backend
 */
function refreshBonds() {
  const btn = document.getElementById('refresh-btn');
  btn.classList.add('spinning');

  loadInstruments({ isRefresh: true }).finally(() => {
    setTimeout(() => btn.classList.remove('spinning'), 400);
  });
}

// ==========================================================================
// Calculadora de interés compuesto
// ==========================================================================

/**
 * Calcula el crecimiento compuesto de una inversión
 * @param {number} principal - Monto inicial
 * @param {number} ratePercent - Tasa anual en porcentaje (ej: 12 para 12%)
 * @param {number} years - Plazo en años (puede ser fraccionario)
 * @returns {{finalAmount: number, totalGain: number, yearlyBreakdown: Array}}
 */
function calculateCompoundInterest(principal, ratePercent, years) {
  const r = ratePercent / 100;
  const finalAmount = principal * Math.pow(1 + r, years);
  const totalGain = finalAmount - principal;

  const wholeYears = Math.floor(years);
  const yearlyBreakdown = [];
  for (let y = 1; y <= wholeYears; y++) {
    const amountAtYear = principal * Math.pow(1 + r, y);
    yearlyBreakdown.push({
      year: y,
      amount: amountAtYear,
      gain: amountAtYear - principal,
    });
  }
  // Si el plazo tiene una fracción de año, agregamos el punto final exacto
  if (years > wholeYears) {
    yearlyBreakdown.push({
      year: Number(years.toFixed(2)),
      amount: finalAmount,
      gain: totalGain,
    });
  }

  return { finalAmount, totalGain, yearlyBreakdown };
}

/**
 * Llena el selector de instrumentos de la calculadora, agrupado por tipo
 */
function populateCalcInstrumentSelect() {
  const select = document.getElementById('calc-instrument');
  const groups = {
    bono: { label: 'Bonos Soberanos', el: null },
    on: { label: 'Obligaciones Negociables', el: null },
    letra: { label: 'Letras del Tesoro', el: null },
  };

  state.bonds.forEach(bond => {
    const group = groups[bond.category];
    if (!group) return; // Las acciones no tienen TIR y no aplican a esta calculadora
    if (!group.el) {
      group.el = document.createElement('optgroup');
      group.el.label = group.label;
      select.appendChild(group.el);
    }
    const option = document.createElement('option');
    option.value = bond.ticker;
    option.textContent = `${bond.ticker} — TIR ${bond.tir.toFixed(1)}%`;
    group.el.appendChild(option);
  });
}

function showCalcError(message) {
  const errorEl = document.getElementById('calc-error');
  errorEl.textContent = message;
  errorEl.hidden = false;
  document.getElementById('calc-result').hidden = true;
}

function hideCalcError() {
  document.getElementById('calc-error').hidden = true;
}

function formatCurrency(amount, currencyLabel) {
  const formatted = amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currencyLabel ? `${currencyLabel} ${formatted}` : `$ ${formatted}`;
}

/**
 * Formatea un número grande de forma compacta para las etiquetas del eje Y (ej: 12.3K, 1.2M)
 */
function formatCompactAmount(amount) {
  if (amount >= 1e9) return (amount / 1e9).toFixed(1) + 'B';
  if (amount >= 1e6) return (amount / 1e6).toFixed(1) + 'M';
  if (amount >= 1e3) return (amount / 1e3).toFixed(1) + 'K';
  return amount.toFixed(0);
}

// Guarda el último cálculo para poder redibujar el gráfico si cambia el tamaño de la ventana
let lastChartData = null;

/**
 * Dibuja el gráfico de evolución del capital invertido en el <canvas>
 * @param {Array} breakdown - Lista de {year, amount, gain} (sin recortar, a diferencia de la tabla)
 * @param {number} principal - Monto inicial invertido
 * @param {string} currencyLabel - 'USD', 'ARS' o vacío
 */
function drawChart(breakdown, principal, currencyLabel) {
  const canvas = document.getElementById('calc-chart');
  const dpr = window.devicePixelRatio || 1;
  const cssWidth = canvas.clientWidth || canvas.parentElement.clientWidth;
  const cssHeight = 240;

  canvas.width = cssWidth * dpr;
  canvas.height = cssHeight * dpr;
  canvas.style.width = cssWidth + 'px';
  canvas.style.height = cssHeight + 'px';

  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  const points = [{ year: 0, amount: principal }, ...breakdown];
  const maxAmount = Math.max(...points.map(p => p.amount));

  const paddingLeft = 56;
  const paddingRight = 12;
  const paddingTop = 14;
  const paddingBottom = 26;
  const chartWidth = cssWidth - paddingLeft - paddingRight;
  const chartHeight = cssHeight - paddingTop - paddingBottom;

  const xForIndex = (i) => paddingLeft + (i / (points.length - 1 || 1)) * chartWidth;
  const yForAmount = (amt) => paddingTop + chartHeight - (amt / (maxAmount || 1)) * chartHeight;

  // Líneas de grilla horizontales + etiquetas del eje Y
  const divisions = 4;
  ctx.font = '11px Consolas, "SF Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let d = 0; d <= divisions; d++) {
    const amt = (maxAmount / divisions) * d;
    const y = yForAmount(amt);

    ctx.strokeStyle = '#334155';
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(cssWidth - paddingRight, y);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(formatCompactAmount(amt), paddingLeft - 8, y);
  }

  // Etiquetas del eje X (año), evitando amontonarlas si hay muchos puntos
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const labelStep = Math.ceil(points.length / 8) || 1;
  points.forEach((p, i) => {
    if (i % labelStep === 0 || i === points.length - 1) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${p.year}`, xForIndex(i), cssHeight - paddingBottom + 6);
    }
  });

  // Área bajo la curva (degradé)
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = xForIndex(i);
    const y = yForAmount(p.amount);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.lineTo(xForIndex(points.length - 1), paddingTop + chartHeight);
  ctx.lineTo(xForIndex(0), paddingTop + chartHeight);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, paddingTop, 0, paddingTop + chartHeight);
  gradient.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  gradient.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = gradient;
  ctx.fill();

  // Línea de evolución del capital
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = xForIndex(i);
    const y = yForAmount(p.amount);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Puntos individuales (se omiten si hay demasiados años para no saturar el gráfico)
  if (points.length <= 30) {
    ctx.fillStyle = '#38bdf8';
    points.forEach((p, i) => {
      const x = xForIndex(i);
      const y = yForAmount(p.amount);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function runCalculator() {
  const amountInput = document.getElementById('calc-amount');
  const rateInput = document.getElementById('calc-rate');
  const yearsInput = document.getElementById('calc-years');
  const instrumentSelect = document.getElementById('calc-instrument');

  const amount = parseFloat(amountInput.value);
  const rate = parseFloat(rateInput.value);
  const years = parseFloat(yearsInput.value);

  if (!amount || amount <= 0) {
    showCalcError('Ingresá un monto a invertir mayor a cero.');
    return;
  }
  if (isNaN(rate)) {
    showCalcError('Ingresá una tasa anual válida.');
    return;
  }
  if (!years || years <= 0) {
    showCalcError('Ingresá un plazo mayor a cero.');
    return;
  }

  hideCalcError();

  const selectedTicker = instrumentSelect.value;
  const selectedBond = state.bonds.find(b => b.ticker === selectedTicker);
  const currencyLabel = selectedBond ? selectedBond.currency : '';

  const { finalAmount, totalGain, yearlyBreakdown } = calculateCompoundInterest(amount, rate, years);

  document.getElementById('result-final').textContent = formatCurrency(finalAmount, currencyLabel);
  document.getElementById('result-gain').textContent = formatCurrency(totalGain, currencyLabel);

  const tableBody = document.getElementById('calc-table-body');
  tableBody.innerHTML = '';

  const MAX_ROWS = 20;
  const rowsToShow = yearlyBreakdown.slice(0, MAX_ROWS);

  rowsToShow.forEach(row => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.year}</td>
      <td>${formatCurrency(row.amount, currencyLabel)}</td>
      <td class="gain">+${formatCurrency(row.gain, currencyLabel)}</td>
    `;
    tableBody.appendChild(tr);
  });

  const noteEl = document.getElementById('calc-table-note');
  if (yearlyBreakdown.length > MAX_ROWS) {
    noteEl.textContent = `Mostrando los primeros ${MAX_ROWS} años de ${Math.ceil(years)}. El resultado final ya contempla el plazo completo.`;
    noteEl.hidden = false;
  } else {
    noteEl.hidden = true;
  }

  document.getElementById('calc-result').hidden = false;

  // El gráfico usa el desglose completo (sin recortar a 20 filas como la tabla)
  lastChartData = { breakdown: yearlyBreakdown, principal: amount, currencyLabel };
  drawChart(yearlyBreakdown, amount, currencyLabel);
}

// Inicialización al cargar el script
document.addEventListener('DOMContentLoaded', async () => {
  await loadInstruments();
  populateCalcInstrumentSelect(); // Se llama una sola vez: el catálogo de tickers no cambia al refrescar precios

  document.getElementById('search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    applyFiltersAndRender();
  });

  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.sort = e.target.value;
    applyFiltersAndRender();
  });

  document.getElementById('refresh-btn').addEventListener('click', refreshBonds);

  document.querySelectorAll('#type-tabs .tab').forEach(tabBtn => {
    tabBtn.addEventListener('click', () => {
      document.querySelectorAll('#type-tabs .tab').forEach(b => b.classList.remove('active'));
      tabBtn.classList.add('active');
      state.typeFilter = tabBtn.dataset.type;
      applyFiltersAndRender();
    });
  });

  document.getElementById('calc-instrument').addEventListener('change', (e) => {
    const bond = state.bonds.find(b => b.ticker === e.target.value);
    if (bond) {
      document.getElementById('calc-rate').value = bond.tir.toFixed(1);
    }
  });

  document.getElementById('calc-btn').addEventListener('click', runCalculator);

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      if (lastChartData) {
        drawChart(lastChartData.breakdown, lastChartData.principal, lastChartData.currencyLabel);
      }
    }, 150);
  });
});

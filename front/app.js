// ==========================================================================
// El backend Python (carpeta /backend) expone GET /api/instrumentos con
// TODOS los bonos, ONs, letras y acciones en vivo (data912.com), y
// GET /api/historial/<ticker> con la evolución del precio para el gráfico.
// Si el backend no está corriendo, la app cae automáticamente a los datos
// de muestra de abajo, para que la demo nunca se rompa.
// ==========================================================================
const API_BASE_URL = 'http://localhost:5000';

// Datos de muestra / respaldo offline (se usan solo si el backend no responde).
// El backend real trae TODOS los instrumentos; esto es solo un puñado para
// que la demo funcione igual sin conexión.
const mockBondsData = [
  { ticker: "AL30D", name: "Bonar 2030 (USD)", price: 58.40, variation: 1.25, bid: 58.20, ask: 58.60, volumen: 125000, category: "bono", tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "GD30D", name: "Global 2030 (USD)", price: 61.10, variation: -0.45, bid: 60.90, ask: 61.30, volumen: 98000, category: "bono", tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "AL29D", name: "Bonar 2029 (USD)", price: 59.80, variation: 2.10, bid: 59.60, ask: 60.00, volumen: 87000, category: "bono", tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "GD35D", name: "Global 2035 (USD)", price: 48.20, variation: 0.00, bid: 48.00, ask: 48.40, volumen: 64000, category: "bono", tipoLabel: "Bono Soberano", currency: "USD" },
  { ticker: "YMCXD", name: "YPF ON", price: 97.20, variation: 0.15, bid: 97.00, ask: 97.40, volumen: 32000, category: "on", tipoLabel: "Obligación Negociable", currency: "USD" },
  { ticker: "PNDCD", name: "Pampa Energía ON", price: 95.60, variation: -0.10, bid: 95.40, ask: 95.80, volumen: 21000, category: "on", tipoLabel: "Obligación Negociable", currency: "USD" },
  { ticker: "S16E7", name: "Lecap S16E7", price: 92.40, variation: 0.30, bid: 92.20, ask: 92.60, volumen: 210000, category: "letra", tipoLabel: "Letra del Tesoro", currency: "ARS" },
  { ticker: "S30A7", name: "Lecap S30A7", price: 88.10, variation: -0.15, bid: 87.90, ask: 88.30, volumen: 178000, category: "letra", tipoLabel: "Letra del Tesoro", currency: "ARS" },
  { ticker: "GGAL", name: "Grupo Financiero Galicia", price: 6850.00, variation: 1.80, bid: 6845.00, ask: 6855.00, volumen: 540000, category: "accion", panel: "lider", tipoLabel: "Acción", currency: "ARS" },
  { ticker: "YPFD", name: "YPF S.A.", price: 38200.00, variation: -0.90, bid: 38150.00, ask: 38250.00, volumen: 310000, category: "accion", panel: "lider", tipoLabel: "Acción", currency: "ARS" },
  { ticker: "PAMP", name: "Pampa Energía", price: 4210.00, variation: 2.30, bid: 4205.00, ask: 4215.00, volumen: 420000, category: "accion", panel: "lider", tipoLabel: "Acción", currency: "ARS" },
  { ticker: "CRES", name: "Cresud", price: 1890.00, variation: -0.60, bid: 1885.00, ask: 1895.00, volumen: 96000, category: "accion", panel: "general", tipoLabel: "Acción", currency: "ARS" },
  { ticker: "EDN", name: "Edenor", price: 1340.00, variation: 1.40, bid: 1335.00, ask: 1345.00, volumen: 88000, category: "accion", panel: "general", tipoLabel: "Acción", currency: "ARS" },
];

// TIR de referencia SOLO para la calculadora de interés compuesto (dato que
// la API pública no provee). Si un ticker no está acá, simplemente no
// aparece en el selector — igual se puede usar una tasa manual.
const TIR_REFERENCIA = {
  AL30D: 12.8, GD30D: 11.4, AL29D: 13.1, GD35D: 10.9, AL41D: 10.2, GD38D: 10.5, AE38D: 10.7,
  YMCXD: 8.9, PNDCD: 9.4, TLC1D: 9.8, CRESD: 10.1,
  S16E7: 38.5, S30A7: 40.2, T15D7: 42.0,
};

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
    case "volumen-desc":
      return sorted.sort((a, b) => (b.volumen ?? 0) - (a.volumen ?? 0));
    case "ticker":
    default:
      return sorted.sort((a, b) => a.ticker.localeCompare(b.ticker));
  }
}

/**
 * Formatea un volumen grande de forma compacta (ej: 1.2M, 340K)
 */
function formatVolumen(v) {
  if (v === undefined || v === null) return '—';
  if (v >= 1e9) return (v / 1e9).toFixed(1) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return String(v);
}

/**
 * Renderiza la lista de instrumentos en el contenedor principal del DOM.
 * Cada tarjeta es clickeable y abre el modal de histórico de precio.
 */
function renderBonds(bonds) {
  const container = document.getElementById('bonds-container');
  container.innerHTML = '';

  bonds.forEach(bond => {
    const isPositive = bond.variation >= 0;
    const changeClass = isPositive ? 'positive' : 'negative';
    const sign = isPositive ? '+' : '';
    const currencySymbol = bond.currency === 'ARS' ? 'ARS $' : 'USD $';
    const badgeClass = bond.category === 'accion' ? `badge-accion-${bond.panel || 'general'}` : `badge-${bond.category}`;
    const badgeLabel = bond.category === 'accion'
      ? (bond.panel === 'lider' ? 'Acción Líder' : 'Acción General')
      : bond.tipoLabel;

    const bidText = bond.bid !== undefined && bond.bid !== null ? bond.bid.toFixed(2) : '—';
    const askText = bond.ask !== undefined && bond.ask !== null ? bond.ask.toFixed(2) : '—';

    const card = document.createElement('div');
    card.className = 'card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Ver histórico de ${bond.ticker}`);

    card.innerHTML = `
      <div class="card-top">
        <div class="ticker">${bond.ticker}</div>
        <span class="badge ${badgeClass}">${badgeLabel}</span>
      </div>
      <div class="bond-name">${bond.name}</div>
      <div class="price">${currencySymbol}${bond.price.toFixed(2)}</div>
      <div class="change ${changeClass}">
        ${sign}${bond.variation.toFixed(2)}%
      </div>
      <div class="metrics">
        <span class="metric"><span class="metric-label">Bid / Ask</span> ${bidText} / ${askText}</span>
        <span class="metric"><span class="metric-label">Volumen</span> ${formatVolumen(bond.volumen)}</span>
      </div>
    `;

    card.addEventListener('click', () => openHistorialModal(bond.ticker, bond.name));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openHistorialModal(bond.ticker, bond.name);
      }
    });

    container.appendChild(card);
  });

  updateTimestamp();
}

function toggleEmptyState(isEmpty) {
  document.getElementById('empty-state').hidden = !isEmpty;
  document.getElementById('bonds-container').hidden = isEmpty;
}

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
 * Si falla la conexión, cae a los datos de muestra.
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

function refreshBonds() {
  const btn = document.getElementById('refresh-btn');
  btn.classList.add('spinning');

  loadInstruments({ isRefresh: true }).finally(() => {
    setTimeout(() => btn.classList.remove('spinning'), 400);
  });
}

// ==========================================================================
// Modal de histórico de precio (se abre al hacer click en una tarjeta)
// ==========================================================================

let historialTickerActual = null;

function openHistorialModal(ticker, name) {
  historialTickerActual = ticker;
  document.getElementById('modal-ticker').textContent = ticker;
  document.getElementById('modal-name').textContent = name;
  document.getElementById('historial-modal').hidden = false;

  document.querySelectorAll('#range-tabs .range-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('#range-tabs .range-btn[data-rango="mes"]').classList.add('active');

  loadHistorial(ticker, 'mes');
}

function closeHistorialModal() {
  document.getElementById('historial-modal').hidden = true;
  historialTickerActual = null;
}

async function loadHistorial(ticker, rango) {
  const errorEl = document.getElementById('historial-error');
  const noteEl = document.getElementById('historial-note');
  errorEl.hidden = true;
  noteEl.hidden = true;

  try {
    const res = await fetch(`${API_BASE_URL}/api/historial/${ticker}?rango=${rango}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'No se pudo obtener el histórico');
    }

    if (!data.puntos || data.puntos.length === 0) {
      drawHistorialChart([]);
      noteEl.textContent = data.limitado
        ? 'Todavía no hay datos acumulados para este rango. El histórico de bonos/ONs/letras se arma solo, con el tiempo, mientras el backend esté corriendo.'
        : 'No hay datos disponibles para este instrumento.';
      noteEl.hidden = false;
      return;
    }

    drawHistorialChart(data.puntos);

    if (data.limitado) {
      noteEl.textContent = `Mostrando los datos disponibles (fuente: ${data.fuente}). Todavía no se acumuló el rango completo pedido.`;
      noteEl.hidden = false;
    }
  } catch (err) {
    console.error(err);
    drawHistorialChart([]);
    errorEl.textContent = 'No se pudo conectar con el backend para traer el histórico.';
    errorEl.hidden = false;
  }
}

function formatHistorialLabel(ts, spanSeconds) {
  const date = new Date(ts * 1000);
  if (spanSeconds > 60 * 60 * 24 * 200) {
    return date.toLocaleDateString('es-AR', { month: 'short', year: '2-digit' });
  }
  if (spanSeconds > 60 * 60 * 24 * 2) {
    return date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
  }
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Dibuja el gráfico de histórico de precio (usado por el modal de cada instrumento)
 */
function drawHistorialChart(points) {
  const canvas = document.getElementById('historial-chart');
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

  if (!points.length) return;

  const prices = points.map(p => p.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const spanSeconds = points[points.length - 1].timestamp - points[0].timestamp;

  const paddingLeft = 62;
  const paddingRight = 12;
  const paddingTop = 14;
  const paddingBottom = 26;
  const chartWidth = cssWidth - paddingLeft - paddingRight;
  const chartHeight = cssHeight - paddingTop - paddingBottom;

  const xForIndex = (i) => paddingLeft + (i / (points.length - 1 || 1)) * chartWidth;
  const yForPrice = (price) => {
    if (maxPrice === minPrice) return paddingTop + chartHeight / 2;
    return paddingTop + chartHeight - ((price - minPrice) / (maxPrice - minPrice)) * chartHeight;
  };

  // Grilla + etiquetas de precio
  const divisions = 4;
  ctx.font = '11px Consolas, "SF Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let d = 0; d <= divisions; d++) {
    const price = minPrice + ((maxPrice - minPrice) / divisions) * d;
    const y = yForPrice(price);

    ctx.strokeStyle = '#334155';
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(cssWidth - paddingRight, y);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(price.toFixed(2), paddingLeft - 8, y);
  }

  // Etiquetas de fecha en el eje X
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const labelStep = Math.ceil(points.length / 6) || 1;
  points.forEach((p, i) => {
    if (i % labelStep === 0 || i === points.length - 1) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(formatHistorialLabel(p.timestamp, spanSeconds), xForIndex(i), cssHeight - paddingBottom + 6);
    }
  });

  // Área bajo la curva
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = xForIndex(i);
    const y = yForPrice(p.price);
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

  // Línea de precio
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = xForIndex(i);
    const y = yForPrice(p.price);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (points.length <= 60) {
    ctx.fillStyle = '#38bdf8';
    points.forEach((p, i) => {
      const x = xForIndex(i);
      const y = yForPrice(p.price);
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

// ==========================================================================
// Calculadora de interés compuesto
// ==========================================================================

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
 * Llena el selector de instrumentos de la calculadora usando TIR_REFERENCIA
 * (independiente de state.bonds, porque la API en vivo no provee TIR)
 */
function populateCalcInstrumentSelect() {
  const select = document.getElementById('calc-instrument');
  Object.entries(TIR_REFERENCIA).forEach(([ticker, tir]) => {
    const option = document.createElement('option');
    option.value = ticker;
    option.textContent = `${ticker} — TIR ${tir.toFixed(1)}%`;
    select.appendChild(option);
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

function formatCompactAmount(amount) {
  if (amount >= 1e9) return (amount / 1e9).toFixed(1) + 'B';
  if (amount >= 1e6) return (amount / 1e6).toFixed(1) + 'M';
  if (amount >= 1e3) return (amount / 1e3).toFixed(1) + 'K';
  return amount.toFixed(0);
}

let lastChartData = null;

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

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const labelStep = Math.ceil(points.length / 8) || 1;
  points.forEach((p, i) => {
    if (i % labelStep === 0 || i === points.length - 1) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${p.year}`, xForIndex(i), cssHeight - paddingBottom + 6);
    }
  });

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

  ctx.beginPath();
  points.forEach((p, i) => {
    const x = xForIndex(i);
    const y = yForAmount(p.amount);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.stroke();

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

  lastChartData = { breakdown: yearlyBreakdown, principal: amount, currencyLabel };
  drawChart(yearlyBreakdown, amount, currencyLabel);
}

// Inicialización al cargar el script
document.addEventListener('DOMContentLoaded', async () => {
  await loadInstruments();
  populateCalcInstrumentSelect();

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
    const tir = TIR_REFERENCIA[e.target.value];
    if (tir !== undefined) {
      document.getElementById('calc-rate').value = tir.toFixed(1);
    }
  });

  document.getElementById('calc-btn').addEventListener('click', runCalculator);

  // Modal de histórico
  document.getElementById('modal-close').addEventListener('click', closeHistorialModal);
  document.getElementById('historial-modal').addEventListener('click', (e) => {
    if (e.target.id === 'historial-modal') closeHistorialModal();
  });
  document.querySelectorAll('#range-tabs .range-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#range-tabs .range-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (historialTickerActual) {
        loadHistorial(historialTickerActual, btn.dataset.rango);
      }
    });
  });

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      if (lastChartData) {
        drawChart(lastChartData.breakdown, lastChartData.principal, lastChartData.currencyLabel);
      }
      if (historialTickerActual && !document.getElementById('historial-modal').hidden) {
        const activeRango = document.querySelector('#range-tabs .range-btn.active').dataset.rango;
        loadHistorial(historialTickerActual, activeRango);
      }
    }, 150);
  });
});

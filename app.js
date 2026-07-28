// ==========================================================================
// Datos de muestra (Sustituir por llamada fetch() a tu API / backend)
// Para conectar una API real, reemplazá loadBonds() por algo como:
//
//   async function loadBonds() {
//     try {
//       const res = await fetch('https://tu-api.com/bonos');
//       if (!res.ok) throw new Error('Respuesta no válida del servidor');
//       state.bonds = await res.json();
//     } catch (err) {
//       showError('No se pudieron cargar las cotizaciones. Intentá de nuevo.');
//       console.error(err);
//       return;
//     }
//     applyFiltersAndRender();
//   }
// ==========================================================================
const mockBondsData = [
  { ticker: "AL30D", name: "Bonar 2030 (USD)",  price: 58.40, variation: 1.25,  tir: 12.8, paridad: 61.2 },
  { ticker: "GD30D", name: "Global 2030 (USD)", price: 61.10, variation: -0.45, tir: 11.4, paridad: 64.5 },
  { ticker: "AL29D", name: "Bonar 2029 (USD)",  price: 59.80, variation: 2.10,  tir: 13.1, paridad: 62.9 },
  { ticker: "GD35D", name: "Global 2035 (USD)", price: 48.20, variation: 0.00,  tir: 10.9, paridad: 51.3 },
];

// Estado de la aplicación: fuente de verdad para los datos, la búsqueda y el orden activos
const state = {
  bonds: mockBondsData,
  search: "",
  sort: "ticker",
};

/**
 * Aplica el filtro de búsqueda y el orden elegido, y vuelve a renderizar
 */
function applyFiltersAndRender() {
  const term = state.search.trim().toLowerCase();

  let filtered = state.bonds.filter(bond =>
    bond.ticker.toLowerCase().includes(term) ||
    bond.name.toLowerCase().includes(term)
  );

  filtered = sortBonds(filtered, state.sort);

  renderBonds(filtered);
  toggleEmptyState(filtered.length === 0);
}

/**
 * Ordena una lista de bonos según el criterio seleccionado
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
    case "ticker":
    default:
      return sorted.sort((a, b) => a.ticker.localeCompare(b.ticker));
  }
}

/**
 * Renderiza la lista de bonos en el contenedor principal del DOM
 * @param {Array} bonds - Lista de objetos de bonos
 */
function renderBonds(bonds) {
  const container = document.getElementById('bonds-container');
  container.innerHTML = '';

  bonds.forEach(bond => {
    const isPositive = bond.variation >= 0;
    const changeClass = isPositive ? 'positive' : 'negative';
    const sign = isPositive ? '+' : '';

    const card = document.createElement('div');
    card.className = 'card';

    card.innerHTML = `
      <div class="ticker">${bond.ticker}</div>
      <div class="bond-name">${bond.name}</div>
      <div class="price">USD $${bond.price.toFixed(2)}</div>
      <div class="change ${changeClass}">
        ${sign}${bond.variation.toFixed(2)}%
      </div>
      <div class="metrics">
        <span class="metric"><span class="metric-label">TIR</span> ${bond.tir.toFixed(1)}%</span>
        <span class="metric"><span class="metric-label">Paridad</span> ${bond.paridad.toFixed(1)}%</span>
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
 * Simula una actualización de precios (reemplazar por fetch real cuando haya backend)
 */
function refreshBonds() {
  const btn = document.getElementById('refresh-btn');
  btn.classList.add('spinning');

  state.bonds = state.bonds.map(bond => {
    const priceDelta = (Math.random() - 0.5) * 0.8;
    const newPrice = Math.max(0, bond.price + priceDelta);
    const newVariation = ((newPrice - bond.price) / bond.price) * 100 + bond.variation * 0.3;

    return {
      ...bond,
      price: newPrice,
      variation: Number(newVariation.toFixed(2)),
    };
  });

  // Pequeño delay para que el ícono de refresco sea perceptible
  setTimeout(() => {
    applyFiltersAndRender();
    btn.classList.remove('spinning');
  }, 400);
}

// Inicialización al cargar el script
document.addEventListener('DOMContentLoaded', () => {
  applyFiltersAndRender();

  document.getElementById('search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    applyFiltersAndRender();
  });

  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.sort = e.target.value;
    applyFiltersAndRender();
  });

  document.getElementById('refresh-btn').addEventListener('click', refreshBonds);
});

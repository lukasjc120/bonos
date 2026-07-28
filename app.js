// Datos de muestra (Sustituir por llamada fetch() a tu API / backend)
const mockBondsData = [
  { ticker: "AL30D", name: "Bonar 2030 (USD)", price: 58.40, variation: 1.25 },
  { ticker: "GD30D", name: "Global 2030 (USD)", price: 61.10, variation: -0.45 },
  { ticker: "AL29D", name: "Bonar 2029 (USD)", price: 59.80, variation: 2.10 },
  { ticker: "GD35D", name: "Global 2035 (USD)", price: 48.20, variation: 0.00 }
];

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
    `;

    container.appendChild(card);
  });

  updateTimestamp();
}

/**
 * Actualiza la hora de la última consulta realizada
 */
function updateTimestamp() {
  const timestampEl = document.getElementById('timestamp');
  const now = new Date();
  timestampEl.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// Inicialización al cargar el script
document.addEventListener('DOMContentLoaded', () => {
  renderBonds(mockBondsData);
});
"""
Backend Flask para Renta Fija y Acciones Argentina
====================================================
Obtiene precios en vivo desde data912.com (API pública con fines educativos)
y los combina con el catálogo de instrumentos (nombre, tipo, moneda, y
valores de referencia como TIR/paridad que la API pública no provee).

Cómo correrlo:
  1. cd backend
  2. pip install -r requirements.txt
  3. python app.py
  4. Quedará escuchando en http://localhost:5000
     El frontend (app.js) ya apunta a esa URL en API_BASE_URL.

Nota importante:
  data912.com se documenta a sí misma como una API "con fines educativos" cuyos
  datos no son necesariamente en tiempo real de mercado. Es perfecta para
  practicar consumo de APIs, pero no debe usarse para decisiones de inversión reales.
"""

import time
import requests
from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Permite que el frontend (otro origen/puerto) consuma esta API

DATA912_BASE = "https://data912.com/live"

# Mapeo de categoría interna -> endpoint de data912
ENDPOINTS = {
    "bono": "arg_bonds",
    "on": "arg_corp",
    "letra": "arg_notes",
    "accion": "arg_stocks",
}

# Catálogo estático: metadatos de cada instrumento + valores de referencia
# (TIR, paridad, apertura, máx/mín) que la API pública no provee.
CATALOG = [
    # --- Bonos Soberanos (USD) ---
    {"ticker": "AL30D", "name": "Bonar 2030 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 12.8, "paridad": 61.2, "fallback_price": 58.40, "fallback_variation": 1.25},
    {"ticker": "GD30D", "name": "Global 2030 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 11.4, "paridad": 64.5, "fallback_price": 61.10, "fallback_variation": -0.45},
    {"ticker": "AL29D", "name": "Bonar 2029 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 13.1, "paridad": 62.9, "fallback_price": 59.80, "fallback_variation": 2.10},
    {"ticker": "GD35D", "name": "Global 2035 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 10.9, "paridad": 51.3, "fallback_price": 48.20, "fallback_variation": 0.00},
    {"ticker": "AL41D", "name": "Bonar 2041 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 10.2, "paridad": 45.8, "fallback_price": 42.50, "fallback_variation": 0.85},
    {"ticker": "GD38D", "name": "Global 2038 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 10.5, "paridad": 48.6, "fallback_price": 45.90, "fallback_variation": -0.20},
    {"ticker": "AE38D", "name": "Bonar 2038 (USD)", "category": "bono", "tipoLabel": "Bono Soberano", "currency": "USD", "tir": 10.7, "paridad": 47.1, "fallback_price": 44.30, "fallback_variation": 1.10},

    # --- Obligaciones Negociables (USD) ---
    {"ticker": "YMCXD", "name": "YPF 2026 ON (USD)", "category": "on", "tipoLabel": "Obligación Negociable", "currency": "USD", "tir": 8.9, "paridad": 98.1, "fallback_price": 97.20, "fallback_variation": 0.15},
    {"ticker": "PNDCD", "name": "Pampa Energía 2027 ON (USD)", "category": "on", "tipoLabel": "Obligación Negociable", "currency": "USD", "tir": 9.4, "paridad": 96.8, "fallback_price": 95.60, "fallback_variation": -0.10},
    {"ticker": "TLC1D", "name": "Telecom Argentina 2028 ON (USD)", "category": "on", "tipoLabel": "Obligación Negociable", "currency": "USD", "tir": 9.8, "paridad": 93.5, "fallback_price": 92.10, "fallback_variation": 0.35},
    {"ticker": "CRESD", "name": "Cresud 2027 ON (USD)", "category": "on", "tipoLabel": "Obligación Negociable", "currency": "USD", "tir": 10.1, "paridad": 91.7, "fallback_price": 90.30, "fallback_variation": 0.60},

    # --- Letras del Tesoro (ARS) ---
    {"ticker": "S16E7", "name": "Lecap S16E7 (ene 2027)", "category": "letra", "tipoLabel": "Letra del Tesoro", "currency": "ARS", "tir": 38.5, "paridad": 94.0, "fallback_price": 92.40, "fallback_variation": 0.30},
    {"ticker": "S30A7", "name": "Lecap S30A7 (abr 2027)", "category": "letra", "tipoLabel": "Letra del Tesoro", "currency": "ARS", "tir": 40.2, "paridad": 89.5, "fallback_price": 88.10, "fallback_variation": -0.15},
    {"ticker": "T15D7", "name": "Boncap T15D7 (dic 2027)", "category": "letra", "tipoLabel": "Letra del Tesoro", "currency": "ARS", "tir": 42.0, "paridad": 81.0, "fallback_price": 79.50, "fallback_variation": 0.55},

    # --- Acciones - Panel Líder ---
    {"ticker": "GGAL", "name": "Grupo Financiero Galicia", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 6730.00, "dayHigh": 6910.00, "dayLow": 6700.00, "fallback_price": 6850.00, "fallback_variation": 1.80},
    {"ticker": "YPFD", "name": "YPF S.A.", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 38550.00, "dayHigh": 38700.00, "dayLow": 38050.00, "fallback_price": 38200.00, "fallback_variation": -0.90},
    {"ticker": "PAMP", "name": "Pampa Energía", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 4110.00, "dayHigh": 4245.00, "dayLow": 4095.00, "fallback_price": 4210.00, "fallback_variation": 2.30},
    {"ticker": "BMA", "name": "Banco Macro", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 9700.00, "dayHigh": 9820.00, "dayLow": 9660.00, "fallback_price": 9750.00, "fallback_variation": 0.50},
    {"ticker": "ALUA", "name": "Aluar", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 985.00, "dayHigh": 992.00, "dayLow": 972.00, "fallback_price": 980.00, "fallback_variation": -0.30},
    {"ticker": "CEPU", "name": "Central Puerto", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 2125.00, "dayHigh": 2170.00, "dayLow": 2110.00, "fallback_price": 2150.00, "fallback_variation": 1.10},
    {"ticker": "TXAR", "name": "Ternium Argentina", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 1618.00, "dayHigh": 1635.00, "dayLow": 1605.00, "fallback_price": 1620.00, "fallback_variation": 0.00},
    {"ticker": "BYMA", "name": "Bolsas y Mercados Argentinos", "category": "accion", "panel": "lider", "tipoLabel": "Acción Líder", "currency": "ARS", "open": 3455.00, "dayHigh": 3510.00, "dayLow": 3440.00, "fallback_price": 3480.00, "fallback_variation": 0.70},

    # --- Acciones - Panel General ---
    {"ticker": "CRES", "name": "Cresud", "category": "accion", "panel": "general", "tipoLabel": "Acción General", "currency": "ARS", "open": 1902.00, "dayHigh": 1915.00, "dayLow": 1880.00, "fallback_price": 1890.00, "fallback_variation": -0.60},
    {"ticker": "EDN", "name": "Edenor", "category": "accion", "panel": "general", "tipoLabel": "Acción General", "currency": "ARS", "open": 1322.00, "dayHigh": 1352.00, "dayLow": 1315.00, "fallback_price": 1340.00, "fallback_variation": 1.40},
    {"ticker": "LOMA", "name": "Loma Negra", "category": "accion", "panel": "general", "tipoLabel": "Acción General", "currency": "ARS", "open": 2865.00, "dayHigh": 2890.00, "dayLow": 2850.00, "fallback_price": 2870.00, "fallback_variation": 0.20},
    {"ticker": "SUPV", "name": "Grupo Supervielle", "category": "accion", "panel": "general", "tipoLabel": "Acción General", "currency": "ARS", "open": 982.00, "dayHigh": 990.00, "dayLow": 965.00, "fallback_price": 970.00, "fallback_variation": -1.20},
    {"ticker": "TGNO4", "name": "Transportadora Gas del Norte", "category": "accion", "panel": "general", "tipoLabel": "Acción General", "currency": "ARS", "open": 1565.00, "dayHigh": 1595.00, "dayLow": 1558.00, "fallback_price": 1580.00, "fallback_variation": 0.90},
    {"ticker": "MIRG", "name": "Mirgor", "category": "accion", "panel": "general", "tipoLabel": "Acción General", "currency": "ARS", "open": 14820.00, "dayHigh": 15350.00, "dayLow": 14800.00, "fallback_price": 15200.00, "fallback_variation": 2.60},
]

# Cache simple en memoria: { endpoint: (timestamp, data) }
_cache = {}
CACHE_TTL_SECONDS = 20


def fetch_live_data(endpoint):
    """Pide a data912.com los precios en vivo de una categoría, con cache corto
    para no golpear la API de más si el frontend refresca seguido."""
    now = time.time()
    if endpoint in _cache:
        cached_at, data = _cache[endpoint]
        if now - cached_at < CACHE_TTL_SECONDS:
            return data

    try:
        resp = requests.get(f"{DATA912_BASE}/{endpoint}", timeout=5)
        resp.raise_for_status()
        data = resp.json()
        _cache[endpoint] = (now, data)
        return data
    except requests.RequestException as exc:
        print(f"[data912] Error consultando {endpoint}: {exc}")
        return None


def build_symbol_lookup(live_data):
    """Convierte la respuesta de data912 (lista de filas) en un diccionario
    symbol -> fila, para poder buscar cada ticker del catálogo en O(1)."""
    if not live_data:
        return {}
    return {row["symbol"].upper(): row for row in live_data if "symbol" in row}


@app.route("/api/instrumentos")
def get_instrumentos():
    # Traemos (con cache) cada endpoint de data912 una sola vez por categoría
    live_by_endpoint = {}
    for endpoint in set(ENDPOINTS.values()):
        live_by_endpoint[endpoint] = build_symbol_lookup(fetch_live_data(endpoint))

    result = []
    for item in CATALOG:
        endpoint = ENDPOINTS[item["category"]]
        live_row = live_by_endpoint[endpoint].get(item["ticker"].upper())

        live_price = live_row.get("c") if live_row else None
        live_variation = live_row.get("pct_change") if live_row else None

        if live_price is not None:
            price = live_price
            variation = live_variation if live_variation is not None else item["fallback_variation"]
            is_live = True
        else:
            price = item["fallback_price"]
            variation = item["fallback_variation"]
            is_live = False

        entry = {
            "ticker": item["ticker"],
            "name": item["name"],
            "category": item["category"],
            "tipoLabel": item["tipoLabel"],
            "currency": item["currency"],
            "price": price,
            "variation": round(variation, 2) if variation is not None else 0,
            "live": is_live,
        }
        if "panel" in item:
            entry["panel"] = item["panel"]
        if "tir" in item:
            entry["tir"] = item["tir"]
            entry["paridad"] = item["paridad"]
        if "open" in item:
            entry["open"] = item["open"]
            entry["dayHigh"] = item["dayHigh"]
            entry["dayLow"] = item["dayLow"]

        result.append(entry)

    return jsonify(result)


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)

"""
Backend Flask para Renta Fija y Acciones Argentina
====================================================
- GET /api/instrumentos       -> TODOS los bonos, ONs, letras y acciones que
                                  expone data912.com en vivo (no una lista fija).
- GET /api/historial/<ticker> -> Evolución del precio para armar un gráfico.
    * Acciones: histórico REAL vía Yahoo Finance (tickers .BA de BYMA).
    * Bonos/ONs/Letras: no existe una API gratuita con histórico para estos
      instrumentos, así que el propio backend va guardando una "foto" del
      precio cada vez que alguien pide /api/instrumentos (tabla SQLite
      historial.db). El histórico se arma solo, con el tiempo. Si todavía no
      hay datos suficientes para el rango pedido, el endpoint lo indica con
      "limitado": true en vez de inventar valores.

Cómo correrlo:
  1. cd backend
  2. pip install -r requirements.txt
  3. python app.py
  4. Dejalo corriendo: cuantas más veces se consulte, más completo va a
     quedar el histórico propio de bonos/ONs/letras.

Nota: data912.com es una API pública con fines educativos; sus datos no son
necesariamente el feed oficial de mercado en tiempo real.
"""

import os
import time
import sqlite3
import requests
from flask import Flask, jsonify, request
from flask_cors import CORS

try:
    import yfinance as yf
except ImportError:
    yf = None  # El resto de la app sigue funcionando sin histórico de acciones

app = Flask(__name__)
CORS(app)

DATA912_BASE = "https://data912.com/live"

ENDPOINTS = {
    "bono": "arg_bonds",
    "on": "arg_corp",
    "letra": "arg_notes",
    "accion": "arg_stocks",
}

TIPO_LABELS = {
    "bono": "Bono Soberano",
    "on": "Obligación Negociable",
    "letra": "Letra del Tesoro",
    "accion": "Acción",
}

# La API pública solo da el ticker, no el nombre de la empresa/instrumento.
# Completamos los más comunes; el resto se muestra con su propio ticker.
NOMBRES_CONOCIDOS = {
    "AL30D": "Bonar 2030 (USD)", "GD30D": "Global 2030 (USD)", "AL29D": "Bonar 2029 (USD)",
    "GD35D": "Global 2035 (USD)", "AL41D": "Bonar 2041 (USD)", "GD38D": "Global 2038 (USD)",
    "AE38D": "Bonar 2038 (USD)",
    "YMCXD": "YPF ON", "PNDCD": "Pampa Energía ON", "TLC1D": "Telecom Argentina ON", "CRESD": "Cresud ON",
    "GGAL": "Grupo Financiero Galicia", "YPFD": "YPF S.A.", "PAMP": "Pampa Energía",
    "BMA": "Banco Macro", "BBAR": "Banco BBVA Argentina", "ALUA": "Aluar",
    "CEPU": "Central Puerto", "TXAR": "Ternium Argentina", "BYMA": "Bolsas y Mercados Argentinos",
    "CRES": "Cresud", "EDN": "Edenor", "LOMA": "Loma Negra", "SUPV": "Grupo Supervielle",
    "TGNO4": "Transportadora Gas del Norte", "TGSU2": "Transportadora Gas del Sur", "MIRG": "Mirgor",
    "COME": "Sociedad Comercial del Plata", "IRSA": "IRSA", "TRAN": "Transener",
    "VALO": "Grupo Financiero Valores", "ECOG": "Ecogas Inversiones", "METR": "Metrogas",
}

# Aproximación del panel líder del S&P Merval. OJO: el índice se rebalancea
# cada 6 meses (marzo/septiembre) según liquidez y volumen operado, así que
# esta lista puede haber quedado desactualizada — verificar en BYMA/S&P si
# necesitás precisión oficial. Todo lo que no esté acá se clasifica "general".
PANEL_LIDER = {
    "GGAL", "YPFD", "PAMP", "BBAR", "BMA", "TXAR", "ALUA", "COME", "TGSU2", "CEPU",
    "CRES", "EDN", "SUPV", "LOMA", "VALO", "BYMA", "MIRG", "IRSA", "TRAN", "ECOG", "METR",
}

# TIR de referencia SOLO para la calculadora de interés compuesto (dato que
# la API pública no provee). Si un ticker no está acá, no aparece en el
# selector de la calculadora, pero se puede seguir usando una tasa manual.
TIR_REFERENCIA = {
    "AL30D": 12.8, "GD30D": 11.4, "AL29D": 13.1, "GD35D": 10.9, "AL41D": 10.2,
    "GD38D": 10.5, "AE38D": 10.7,
    "YMCXD": 8.9, "PNDCD": 9.4, "TLC1D": 9.8, "CRESD": 10.1,
    "S16E7": 38.5, "S30A7": 40.2, "T15D7": 42.0,
}

_cache = {}
CACHE_TTL_SECONDS = 20


def fetch_live_data(endpoint):
    """Pide a data912.com los precios en vivo de una categoría, con cache corto."""
    now = time.time()
    if endpoint in _cache:
        cached_at, data = _cache[endpoint]
        if now - cached_at < CACHE_TTL_SECONDS:
            return data

    try:
        resp = requests.get(f"{DATA912_BASE}/{endpoint}", timeout=8)
        resp.raise_for_status()
        data = resp.json()
        _cache[endpoint] = (now, data)
        return data
    except requests.RequestException as exc:
        print(f"[data912] Error consultando {endpoint}: {exc}")
        return _cache.get(endpoint, (0, None))[1]  # devolvemos el último dato bueno si lo hay


# ---------------------------------------------------------------------------
# Base de datos SQLite: acumulamos precios de bonos/ONs/letras con el tiempo
# ---------------------------------------------------------------------------
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "historial.db")


def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS snapshots (
            ticker TEXT NOT NULL,
            ts INTEGER NOT NULL,
            price REAL NOT NULL
        )
    """)
    conn.execute("CREATE INDEX IF NOT EXISTS idx_ticker_ts ON snapshots (ticker, ts)")
    conn.commit()
    conn.close()


def record_snapshot(ticker, price):
    conn = sqlite3.connect(DB_PATH)
    conn.execute("INSERT INTO snapshots (ticker, ts, price) VALUES (?, ?, ?)", (ticker, int(time.time()), price))
    conn.commit()
    conn.close()


def get_snapshots_since(ticker, since_ts):
    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute(
        "SELECT ts, price FROM snapshots WHERE ticker = ? AND ts >= ? ORDER BY ts ASC",
        (ticker, since_ts),
    ).fetchall()
    conn.close()
    return rows


def get_first_snapshot_ts(ticker):
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute("SELECT MIN(ts) FROM snapshots WHERE ticker = ?", (ticker,)).fetchone()
    conn.close()
    return row[0] if row else None


# ---------------------------------------------------------------------------
# Endpoint principal: todos los instrumentos, en vivo
# ---------------------------------------------------------------------------
@app.route("/api/instrumentos")
def get_instrumentos():
    result = []

    for category, endpoint in ENDPOINTS.items():
        live_data = fetch_live_data(endpoint) or []

        for row in live_data:
            symbol = row.get("symbol")
            price = row.get("c")
            if not symbol or price is None:
                continue  # sin ticker o sin precio no hay nada útil que mostrar

            symbol = symbol.upper()
            variation = row.get("pct_change")

            entry = {
                "ticker": symbol,
                "name": NOMBRES_CONOCIDOS.get(symbol, symbol),
                "category": category,
                "tipoLabel": TIPO_LABELS[category],
                "currency": "ARS" if category == "accion" or not symbol.endswith("D") else "USD",
                "price": price,
                "variation": round(variation, 2) if variation is not None else 0,
                "bid": row.get("px_bid"),
                "ask": row.get("px_ask"),
                "volumen": row.get("v"),
                "live": True,
            }

            if category == "accion":
                entry["panel"] = "lider" if symbol in PANEL_LIDER else "general"
            else:
                # Guardamos la foto para ir armando el histórico propio de renta fija
                record_snapshot(symbol, price)

            result.append(entry)

    return jsonify(result)


# ---------------------------------------------------------------------------
# Endpoint de histórico
# ---------------------------------------------------------------------------
RANGO_A_SEGUNDOS = {
    "dia": 60 * 60 * 24,
    "semana": 60 * 60 * 24 * 7,
    "mes": 60 * 60 * 24 * 30,
    "6meses": 60 * 60 * 24 * 30 * 6,
    "1anio": 60 * 60 * 24 * 365,
    "5anios": 60 * 60 * 24 * 365 * 5,
}

# (period, interval) de yfinance para cada rango
RANGO_A_YFINANCE = {
    "dia": ("1d", "5m"),
    "semana": ("5d", "30m"),
    "mes": ("1mo", "1d"),
    "6meses": ("6mo", "1d"),
    "1anio": ("1y", "1d"),
    "5anios": ("5y", "1wk"),
}


@app.route("/api/historial/<ticker>")
def get_historial(ticker):
    ticker = ticker.upper()
    rango = request.args.get("rango", "mes")
    if rango not in RANGO_A_SEGUNDOS:
        return jsonify({"error": "Rango inválido. Usá: dia, semana, mes, 6meses, 1anio o 5anios"}), 400

    stocks_live = fetch_live_data("arg_stocks") or []
    es_accion = any((row.get("symbol") or "").upper() == ticker for row in stocks_live)

    if es_accion:
        if yf is None:
            return jsonify({
                "error": "Falta instalar 'yfinance' en el backend (pip install yfinance) para ver histórico de acciones."
            }), 500

        period, interval = RANGO_A_YFINANCE[rango]
        try:
            hist = yf.Ticker(f"{ticker}.BA").history(period=period, interval=interval)
        except Exception as exc:
            return jsonify({"error": f"No se pudo obtener el histórico de Yahoo Finance: {exc}"}), 502

        puntos = [
            {"timestamp": int(idx.timestamp()), "price": round(float(fila["Close"]), 2)}
            for idx, fila in hist.iterrows()
        ]
        return jsonify({
            "ticker": ticker,
            "fuente": "Yahoo Finance",
            "limitado": len(puntos) == 0,
            "puntos": puntos,
        })

    # Bonos / ONs / Letras: usamos lo que el propio backend fue acumulando
    since_ts = int(time.time()) - RANGO_A_SEGUNDOS[rango]
    filas = get_snapshots_since(ticker, since_ts)
    puntos = [{"timestamp": ts, "price": price} for ts, price in filas]

    primer_ts = get_first_snapshot_ts(ticker)
    limitado = primer_ts is None or primer_ts > since_ts

    return jsonify({
        "ticker": ticker,
        "fuente": "Histórico propio (acumulado desde que corre el backend)",
        "limitado": limitado,
        "desde": primer_ts,
        "puntos": puntos,
    })


@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "yfinance_disponible": yf is not None})


init_db()

if __name__ == "__main__":
    app.run(debug=True, port=5000)

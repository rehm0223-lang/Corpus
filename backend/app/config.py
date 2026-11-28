"""Configuración central del organismo.

Lee variables desde `backend/.env` (si existe) y del entorno.
"""
from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)


def _cargar_env() -> None:
    env = BASE_DIR / ".env"
    if not env.exists():
        return
    for linea in env.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=" not in linea:
            continue
        clave, valor = linea.split("=", 1)
        os.environ.setdefault(clave.strip(), valor.strip().strip('"').strip("'"))


_cargar_env()

# --- LLM -------------------------------------------------------------------
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
# Modelo rápido y barato para el "razonamiento" de cada órgano.
MODELO_ORGANOS = os.getenv("MODELO_ORGANOS", "claude-haiku-5-5")
# Modelo principal con el que el agente responde al usuario.
MODELO_AGENTE = os.getenv("MODELO_AGENTE", "claude-opus-5-5")
# "auto" usa Claude si hay clave; "local" fuerza el modo sin LLM.
MODO_LLM = os.getenv("MODO_LLM", "auto").lower()

# --- Ritmo de la animación -------------------------------------------------
# Segundos que el backend espera entre órgano y órgano (para que el 3D se vea).
PASO_SEG = float(os.getenv("PASO_SEG", "1.6"))
# Velocidades que se pueden elegir desde la web (segundos por órgano)
VELOCIDADES = {"lenta": 2.4, "normal": 1.6, "rapida": 0.8}

# --- Homeostasis -----------------------------------------------------------
CAPACIDAD_TOKENS = int(os.getenv("CAPACIDAD_TOKENS", "420"))   # "presión" 100%
CAPACIDAD_HIPOCAMPO = int(os.getenv("CAPACIDAD_HIPOCAMPO", "14"))  # "fatiga" 100%
DB_PATH = Path(os.getenv("DB_PATH", str(DATA_DIR / "memoria.db")))

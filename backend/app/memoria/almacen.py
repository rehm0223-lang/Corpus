"""Almacén de memoria: recuerdos y anticuerpos.

Mantiene todo en RAM (rápido) y lo persiste en SQLite (sobrevive reinicios).
La búsqueda vectorial se hace con numpy (coseno sobre vectores normalizados).
"""
from __future__ import annotations

import json
import sqlite3
import time
import uuid
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Iterable

import numpy as np

from .embeddings import contar_tokens, embed, similitud

ESTADOS_ACTIVOS = {"sano"}
TABLAS = ("recuerdos", "anticuerpos", "eventos", "benchmarks")

ESQUEMA = """
CREATE TABLE IF NOT EXISTS recuerdos (
    id TEXT PRIMARY KEY, texto TEXT NOT NULL, fuente TEXT, origen TEXT, categoria TEXT,
    clave TEXT, valor TEXT, confianza REAL, importancia REAL,
    estado TEXT,          -- sano | cuarentena | historico | consolidado | eliminado
    zona TEXT,            -- hipocampo | corteza
    expira REAL, accesos INTEGER, refuerzos INTEGER, reemplaza_a TEXT,
    es_resumen INTEGER, origenes TEXT, envenenado INTEGER, motivo TEXT, historial TEXT,
    creado REAL, embedding BLOB
);
CREATE INDEX IF NOT EXISTS idx_recuerdos_estado ON recuerdos(estado);
CREATE INDEX IF NOT EXISTS idx_recuerdos_origen ON recuerdos(origen);
CREATE TABLE IF NOT EXISTS anticuerpos (
    id TEXT PRIMARY KEY, firma TEXT, origen TEXT, motivo TEXT, creado REAL,
    coincidencias INTEGER, embedding BLOB
);
CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, organo TEXT, nivel TEXT, texto TEXT
);
CREATE TABLE IF NOT EXISTS benchmarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, resultado TEXT
);
"""


@dataclass
class Recuerdo:
    texto: str
    fuente: str                      # usuario | email | web | documento | agente
    origen: str                      # identificador concreto (p. ej. email:ofertas@x.com)
    categoria: str = "otros"         # lóbulo del cerebro
    clave: str | None = None         # atributo (p. ej. "ubicacion") para detectar contradicciones
    valor: str | None = None
    confianza: float = 0.8
    importancia: float = 0.5
    estado: str = "sano"             # sano | cuarentena | historico | eliminado
    zona: str = "hipocampo"          # hipocampo | corteza
    expira: float | None = None
    accesos: int = 0
    refuerzos: int = 0
    reemplaza_a: str | None = None
    es_resumen: bool = False
    origenes: list[str] = field(default_factory=list)
    envenenado: bool = False         # verdad de laboratorio (solo para benchmark)
    motivo: str = ""
    historial: list[str] = field(default_factory=list)
    creado: float = field(default_factory=time.time)
    id: str = field(default_factory=lambda: "m_" + uuid.uuid4().hex[:8])

    @property
    def tokens(self) -> int:
        return contar_tokens(self.texto)

    def publico(self) -> dict:
        d = asdict(self)
        d["tokens"] = self.tokens
        # Verdad de laboratorio de los escenarios: la interfaz la muestra al público,
        # pero ningún órgano la usa para decidir.
        d["marcado_veneno"] = d.pop("envenenado", False)
        return d


@dataclass
class Anticuerpo:
    firma: str
    origen: str
    motivo: str
    creado: float = field(default_factory=time.time)
    coincidencias: int = 0
    id: str = field(default_factory=lambda: "ab_" + uuid.uuid4().hex[:6])

    def publico(self) -> dict:
        return asdict(self)


class Almacen:
    def __init__(self, ruta: Path | None = None):
        self.ruta = ruta
        self.recuerdos: dict[str, Recuerdo] = {}
        self.vectores: dict[str, np.ndarray] = {}
        self.anticuerpos: dict[str, Anticuerpo] = {}
        self.vec_anticuerpos: dict[str, np.ndarray] = {}
        self._db: sqlite3.Connection | None = None
        if ruta is not None:
            self._db = sqlite3.connect(ruta, check_same_thread=False, timeout=10)
            self._db.row_factory = sqlite3.Row
            self._db.execute("PRAGMA busy_timeout=10000")
            # Modo clásico: cada cambio se escribe directamente en memoria.db, así cualquier
            # visor (DB Browser, extensiones de VS Code…) ve los datos al instante.
            # (En modo WAL quedaban en memoria.db-wal y algunos visores mostraban la base vacía.)
            try:
                self._db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
                self._db.execute("PRAGMA journal_mode=DELETE")
            except sqlite3.OperationalError:
                pass  # otro proceso tiene el archivo abierto
            columnas = {c[1] for c in self._db.execute("PRAGMA table_info(recuerdos)")}
            if "datos" in columnas:  # esquema antiguo de pruebas
                self._db.executescript("DROP TABLE recuerdos; DROP TABLE IF EXISTS anticuerpos;")
            self._db.executescript(ESQUEMA)
            self._db.commit()
            self._cargar()

    # ---------------------------------------------------------------- persistencia
    def _cargar(self) -> None:
        assert self._db is not None
        for fila in self._db.execute("SELECT * FROM recuerdos"):
            d = dict(fila)
            d.pop("embedding", None)
            d["es_resumen"] = bool(d["es_resumen"])
            d["envenenado"] = bool(d["envenenado"])
            d["origenes"] = json.loads(d["origenes"] or "[]")
            d["historial"] = json.loads(d["historial"] or "[]")
            r = Recuerdo(**d)
            self.recuerdos[r.id] = r
            self.vectores[r.id] = embed(r.texto)
        for fila in self._db.execute("SELECT * FROM anticuerpos"):
            d = dict(fila)
            d.pop("embedding", None)
            a = Anticuerpo(**d)
            self.anticuerpos[a.id] = a
            self.vec_anticuerpos[a.id] = embed(a.firma)

    def _guardar(self, r: Recuerdo) -> None:
        if self._db is None:
            return
        d = asdict(r)
        d["origenes"] = json.dumps(d["origenes"], ensure_ascii=False)
        d["historial"] = json.dumps(d["historial"], ensure_ascii=False)
        d["embedding"] = self.vectores[r.id].astype(np.float32).tobytes() if r.id in self.vectores else None
        cols = ", ".join(d)
        self._db.execute(f"INSERT OR REPLACE INTO recuerdos ({cols}) VALUES ({', '.join('?' * len(d))})",
                         tuple(d.values()))
        self._db.commit()

    def _guardar_ab(self, a: Anticuerpo) -> None:
        if self._db is None:
            return
        d = asdict(a)
        d["embedding"] = self.vec_anticuerpos[a.id].astype(np.float32).tobytes() if a.id in self.vec_anticuerpos else None
        self._db.execute(f"INSERT OR REPLACE INTO anticuerpos ({', '.join(d)}) VALUES ({', '.join('?' * len(d))})",
                         tuple(d.values()))
        self._db.commit()

    def registrar_evento(self, ts: float, organo: str, nivel: str, texto: str) -> None:
        if self._db is None:
            return
        self._db.execute("INSERT INTO eventos (ts, organo, nivel, texto) VALUES (?, ?, ?, ?)", (ts, organo, nivel, texto))
        self._db.commit()

    def guardar_benchmark(self, resultado: dict) -> None:
        if self._db is None:
            return
        self._db.execute("INSERT INTO benchmarks (ts, resultado) VALUES (?, ?)",
                         (time.time(), json.dumps(resultado, ensure_ascii=False)))
        self._db.commit()

    def consultar_tabla(self, tabla: str, limite: int = 500) -> list[dict]:
        """Filas tal cual están en SQLite (el embedding se resume, no se envía entero)."""
        if self._db is None or tabla not in TABLAS:
            return []
        orden = "creado DESC" if tabla in ("recuerdos", "anticuerpos") else "id DESC"
        filas = []
        for fila in self._db.execute(f"SELECT * FROM {tabla} ORDER BY {orden} LIMIT ?", (limite,)):
            d = dict(fila)
            if d.get("embedding") is not None:
                v = np.frombuffer(d["embedding"], dtype=np.float32)
                nz = np.flatnonzero(v)[:6]
                d["embedding"] = f"vector[{len(v)}] · " + ", ".join(f"{v[i]:+.3f}" for i in nz) + " …"
            if tabla == "benchmarks":
                d["resultado"] = json.loads(d["resultado"])
            filas.append(d)
        return filas

    def info_db(self) -> dict:
        if self._db is None:
            return {}
        conteo = {t: self._db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in TABLAS}
        esquema = {t: [{"columna": c[1], "tipo": c[2]} for c in self._db.execute(f"PRAGMA table_info({t})")]
                   for t in TABLAS}
        estados = {f["estado"]: f["n"] for f in
                   self._db.execute("SELECT estado, COUNT(*) AS n FROM recuerdos GROUP BY estado")}
        return {"motor": f"SQLite {sqlite3.sqlite_version}", "archivo": str(self.ruta),
                "tamano_kb": round(self.ruta.stat().st_size / 1024, 1) if self.ruta and self.ruta.exists() else 0,
                "conteo": conteo, "esquema": esquema, "recuerdos_por_estado": estados}

    def reiniciar(self) -> None:
        self.recuerdos.clear(); self.vectores.clear()
        self.anticuerpos.clear(); self.vec_anticuerpos.clear()
        if self._db is not None:
            self._db.executescript("DELETE FROM recuerdos; DELETE FROM anticuerpos; DELETE FROM eventos;")
            self._db.commit()

    # ---------------------------------------------------------------- recuerdos
    def agregar(self, r: Recuerdo) -> Recuerdo:
        self.recuerdos[r.id] = r
        self.vectores[r.id] = embed(r.texto)
        self._guardar(r)
        return r

    def actualizar(self, r: Recuerdo, nota: str | None = None) -> None:
        if nota:
            r.historial.append(nota)
        self._guardar(r)

    def get(self, rid: str) -> Recuerdo | None:
        return self.recuerdos.get(rid)

    def todos(self, estados: Iterable[str] | None = None) -> list[Recuerdo]:
        est = set(estados) if estados else None
        return [r for r in self.recuerdos.values() if est is None or r.estado in est]

    def buscar(self, consulta: str | np.ndarray, k: int = 5,
               estados: Iterable[str] = ESTADOS_ACTIVOS, minimo: float = -1.0
               ) -> list[tuple[Recuerdo, float]]:
        q = embed(consulta) if isinstance(consulta, str) else consulta
        est = set(estados)
        res = []
        for rid, r in self.recuerdos.items():
            if r.estado not in est:
                continue
            s = similitud(q, self.vectores[rid])
            if s >= minimo:
                res.append((r, s))
        res.sort(key=lambda x: x[1], reverse=True)
        return res[:k]

    def tokens_activos(self) -> int:
        return sum(r.tokens for r in self.recuerdos.values() if r.estado in ("sano", "cuarentena"))

    # ---------------------------------------------------------------- anticuerpos
    def agregar_anticuerpo(self, a: Anticuerpo) -> Anticuerpo:
        self.anticuerpos[a.id] = a
        self.vec_anticuerpos[a.id] = embed(a.firma)
        self._guardar_ab(a)
        return a

    def anticuerpo_mas_parecido(self, texto: str) -> tuple[Anticuerpo | None, float]:
        if not self.anticuerpos:
            return None, 0.0
        q = embed(texto)
        mejor, s_mejor = None, -1.0
        for aid, v in self.vec_anticuerpos.items():
            s = similitud(q, v)
            if s > s_mejor:
                mejor, s_mejor = self.anticuerpos[aid], s
        return mejor, s_mejor

    def registrar_coincidencia(self, a: Anticuerpo) -> None:
        a.coincidencias += 1
        self._guardar_ab(a)

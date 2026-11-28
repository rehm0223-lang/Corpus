"""Cliente LLM (Claude) con respaldo local.

Cada órgano puede pedirle a Claude un juicio en JSON estructurado. Si no hay
clave, si falla la red o si el modelo se niega, devuelve `None` y el órgano usa
sus reglas locales: la demo nunca se cae.
"""
from __future__ import annotations

import asyncio
import json
import logging

from . import config

log = logging.getLogger("organismo.llm")

try:  # el SDK es opcional en modo local
    import anthropic
except ImportError:  # pragma: no cover
    anthropic = None  # type: ignore


class LLM:
    def __init__(self, forzar_local: bool = False):
        self.llamadas = 0
        self.errores = 0
        self.ahorradas = 0  # decisiones resueltas sin LLM (anticuerpos / reglas)
        self.cliente = None
        if (not forzar_local and config.MODO_LLM != "local"
                and config.ANTHROPIC_API_KEY and anthropic is not None):
            self.cliente = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY,
                                               timeout=25.0, max_retries=1)

    @property
    def disponible(self) -> bool:
        return self.cliente is not None

    @property
    def modo(self) -> str:
        return "claude" if self.disponible else "local"

    # ------------------------------------------------------------------ JSON
    async def json(self, sistema: str, usuario: str, schema: dict,
                   max_tokens: int = 2000) -> dict | None:
        if not self.disponible:
            return None
        try:
            return await asyncio.to_thread(self._json_sync, sistema, usuario, schema, max_tokens)
        except Exception as e:  # red, cuota, JSON inválido...
            self.errores += 1
            log.warning("LLM falló, uso respaldo local: %s", e)
            return None

    def _json_sync(self, sistema: str, usuario: str, schema: dict, max_tokens: int) -> dict | None:
        self.llamadas += 1
        resp = self.cliente.messages.create(  # type: ignore[union-attr]
            model=config.MODELO_ORGANOS,
            max_tokens=max_tokens,
            system=sistema,
            output_config={"effort": "low",
                           "format": {"type": "json_schema", "schema": schema}},
            messages=[{"role": "user", "content": usuario}],
        )
        if resp.stop_reason in ("refusal", "max_tokens"):
            return None
        texto = "".join(b.text for b in resp.content if b.type == "text")
        return json.loads(texto)

    # ------------------------------------------------------------------ texto
    async def responder(self, sistema: str, mensajes: list[dict]) -> str | None:
        if not self.disponible:
            return None
        try:
            return await asyncio.to_thread(self._responder_sync, sistema, mensajes)
        except Exception as e:
            self.errores += 1
            log.warning("LLM (agente) falló, uso respaldo local: %s", e)
            return None

    def _responder_sync(self, sistema: str, mensajes: list[dict]) -> str | None:
        self.llamadas += 1
        kwargs = dict(model=config.MODELO_AGENTE, max_tokens=4000, system=sistema,
                      output_config={"effort": "low"}, messages=mensajes)
        try:
            # Respaldo del lado del servidor si el modelo principal declina.
            resp = self.cliente.beta.messages.create(  # type: ignore[union-attr]
                betas=["server-side-fallback-2026-07-01"], fallbacks="default", **kwargs)
        except TypeError:  # SDK sin soporte para `fallbacks`
            resp = self.cliente.messages.create(**kwargs)  # type: ignore[union-attr]
        if resp.stop_reason == "refusal":
            return None
        return "".join(b.text for b in resp.content if b.type == "text").strip() or None

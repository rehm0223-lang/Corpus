"""Prepara las ilustraciones del cuerpo para la web.

Para cada imagen: quita el fondo blanco (lo vuelve transparente), elimina las
líneas finas de las etiquetas y recorta al contenido. Guarda PNG en
frontend/public/cuerpo/.

Uso:
    backend\\.venv\\Scripts\\python herramientas\\preparar_imagenes.py <carpeta_origen>
La carpeta de origen debe tener: cuerpo, cerebro, corazon, higado, estomago,
rinones, pulmones (.png/.jpg/.webp).
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

DESTINO = Path(__file__).resolve().parent.parent / "frontend" / "public" / "cuerpo"
NOMBRES = ["cuerpo", "cerebro", "corazon", "higado", "estomago", "rinones", "pulmones"]


def procesar(origen: Path, destino: Path, recortar: bool = True) -> tuple[int, int]:
    img = Image.open(origen).convert("RGB")
    a = np.asarray(img).astype(np.int16)
    minimo = a.min(axis=2)
    rango = a.max(axis=2) - minimo
    casi_blanco = (minimo > 228) & (rango < 22)

    # Fondo = zona casi blanca conectada con el borde de la imagen.
    etiquetas, _ = ndimage.label(casi_blanco)
    borde = np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))
    fondo = np.isin(etiquetas, borde[borde > 0])
    figura = ~fondo

    # Quita las líneas finas de las etiquetas: apertura morfológica y nos quedamos con las piezas grandes.
    abierta = ndimage.binary_opening(figura, structure=np.ones((3, 3)), iterations=3)
    piezas, n = ndimage.label(abierta)
    if n:
        areas = ndimage.sum(abierta, piezas, range(1, n + 1))
        grandes = [i + 1 for i, ar in enumerate(areas) if ar >= areas.max() * 0.02]
        abierta = np.isin(piezas, grandes)
    figura = figura & ndimage.binary_dilation(abierta, iterations=3)
    # Solo se rellenan huecos pequeños: los grandes son zonas blancas encerradas por
    # los corchetes de las etiquetas y deben quedar transparentes.
    huecos, nh = ndimage.label(ndimage.binary_fill_holes(figura) & ~figura)
    if nh:
        tam = ndimage.sum(np.ones_like(figura), huecos, range(1, nh + 1))
        pequenos = [i + 1 for i, t in enumerate(tam) if t < 600]
        figura = figura | np.isin(huecos, pequenos)
    # Píxeles casi blancos pegados al borde de la figura (restos de corchetes) también fuera.
    claro = (minimo > 205) & (rango < 35)
    for _ in range(3):  # se repite: al quitar una capa clara aparece la siguiente
        borde_fig = figura & ~ndimage.binary_erosion(figura, iterations=10)
        figura = figura & ~(borde_fig & claro)
    abierta2 = ndimage.binary_opening(figura, structure=np.ones((3, 3)), iterations=2)
    piezas, n = ndimage.label(abierta2)
    if n:
        areas = ndimage.sum(abierta2, piezas, range(1, n + 1))
        figura = figura & ndimage.binary_dilation(np.isin(piezas, [i + 1 for i, ar in enumerate(areas) if ar >= areas.max() * 0.02]), iterations=2)

    alfa = Image.fromarray((figura * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    rgba = img.copy()
    rgba.putalpha(alfa)
    if recortar:
        caja = Image.fromarray((figura * 255).astype(np.uint8)).getbbox()
        if caja:
            rgba = rgba.crop(caja)
    destino.parent.mkdir(parents=True, exist_ok=True)
    rgba.save(destino, optimize=True)
    return rgba.size


def main() -> None:
    carpeta = Path(sys.argv[1])
    for nombre in NOMBRES:
        archivo = next((p for p in carpeta.iterdir() if p.stem.lower() == nombre), None)
        if archivo is None:
            print(f"  falta {nombre}")
            continue
        tam = procesar(archivo, DESTINO / f"{nombre}.png", recortar=nombre != "cuerpo")
        print(f"  {nombre}: {tam[0]}x{tam[1]}")


if __name__ == "__main__":
    main()

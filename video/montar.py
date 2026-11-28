"""Monta el vídeo de presentación en el editor de vídeo de Blender y lo exporta a MP4.

Uso: "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b --factory-startup --python video\\montar.py
Entrada: video/escenas/*.png, video/demo_frames/*.png, video/audio/*.wav, video/guion.json
Salida: video/ORGANISMO_presentacion.mp4
"""
import json
import re
import wave
from pathlib import Path

import bpy

VIDEO = Path(__file__).resolve().parent
FPS = 30
CRUCE = 12  # fotogramas de fundido entre escenas
ORDEN = ["portada", "problema", "ataque", "solucion", "innovacion", "funciona", "demo", "resultados", "cierre"]
guion = {e["escena"]: e["texto"] for e in json.loads((VIDEO / "guion.json").read_text(encoding="utf-8"))}

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene
esc.render.resolution_x, esc.render.resolution_y, esc.render.resolution_percentage = 1920, 1080, 100
esc.render.fps = FPS
# Colores tal cual (sin la curva "AgX", que oscurecía y agrisaba las diapositivas)
esc.view_settings.view_transform = "Standard"
esc.view_settings.look = "None"
_fuentes = [p for p in (r"C:\Windows\Fonts\seguisb.ttf", r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf") if Path(p).exists()]
FUENTE = bpy.data.fonts.load(_fuentes[0]) if _fuentes else None
ed = esc.sequence_editor_create()
tiras = ed.strips if hasattr(ed, "strips") else ed.sequences


def duracion(wav):
    with wave.open(str(wav)) as w:
        return w.getnframes() / w.getframerate()


def fundido(tira, inicio, fin, entrada=True, salida=True):
    if entrada:
        tira.blend_alpha = 0.0
        tira.keyframe_insert("blend_alpha", frame=inicio)
        tira.blend_alpha = 1.0
        tira.keyframe_insert("blend_alpha", frame=inicio + CRUCE)
    if salida:
        tira.blend_alpha = 1.0
        tira.keyframe_insert("blend_alpha", frame=fin - CRUCE)
        tira.blend_alpha = 0.0
        tira.keyframe_insert("blend_alpha", frame=fin)


def acercamiento(tira, inicio, fin, desde=1.0, hasta=1.05):
    t = tira.transform
    t.scale_x = t.scale_y = desde
    t.keyframe_insert("scale_x", frame=inicio)
    t.keyframe_insert("scale_y", frame=inicio)
    t.scale_x = t.scale_y = hasta
    t.keyframe_insert("scale_x", frame=fin)
    t.keyframe_insert("scale_y", frame=fin)


def frases(texto):
    partes = [p.strip() for p in re.split(r"(?<=[.:?!])\s+", texto) if p.strip()]
    salida = []
    for p in partes:  # frases largas en dos
        if len(p) > 110:
            corte = p.rfind(",", 0, len(p) // 2 + 20)
            if corte > 30:
                salida += [p[: corte + 1], p[corte + 1:].strip()]
                continue
        salida.append(p)
    return salida


cursor = 1
canal = 2
for nombre in ORDEN:
    wav = VIDEO / "audio" / f"{nombre}.wav"
    seg = duracion(wav)
    inicio = cursor
    largo = int((seg + 1.0) * FPS)
    fin = inicio + largo
    # voz
    sonido = tiras.new_sound(f"voz_{nombre}", str(wav), channel=1, frame_start=inicio + int(0.4 * FPS))
    # imagen(es)
    if nombre == "demo":
        cuadros = sorted((VIDEO / "demo_frames").glob("*.png"))
        paso = largo / len(cuadros)
        for i, c in enumerate(cuadros):
            a = inicio + int(i * paso)
            b = inicio + int((i + 1) * paso) + 6
            t = tiras.new_image(f"demo_{i}", str(c), channel=2 + (i % 2), frame_start=a)
            t.frame_final_end = min(b, fin)
            t.blend_type = "ALPHA_OVER"
            fundido(t, a, t.frame_final_end, entrada=True, salida=(i == len(cuadros) - 1))
    else:
        t = tiras.new_image(f"escena_{nombre}", str(VIDEO / "escenas" / f"{nombre}.png"), channel=canal, frame_start=inicio)
        t.frame_final_end = fin
        t.blend_type = "ALPHA_OVER"
        fundido(t, inicio, fin, entrada=nombre != "portada", salida=nombre != "cierre")
        acercamiento(t, inicio, fin)
        canal = 3 if canal == 2 else 2
    # subtítulos, repartidos según la longitud de cada frase
    lista = frases(guion[nombre])
    total = sum(len(f) for f in lista)
    t_sub = inicio + int(0.4 * FPS)
    for k, f in enumerate(lista):
        d = int(seg * FPS * len(f) / total)
        sub = tiras.new_effect(f"sub_{nombre}_{k}", "TEXT", channel=6, frame_start=t_sub, length=max(1, d))
        sub.text = f
        sub.font_size = 42
        sub.wrap_width = 0.8
        sub.location = (0.5, 0.035)
        if FUENTE:
            sub.font = FUENTE
        sub.alignment_x = "CENTER"
        sub.anchor_x = "CENTER"
        sub.anchor_y = "BOTTOM"
        sub.box_roundness = 0.4
        sub.color = (1, 1, 1, 1)
        sub.use_box = True
        sub.box_color = (0.04, 0.09, 0.22, 0.82)
        if hasattr(sub, "box_margin"):
            sub.box_margin = 0.012
        sub.blend_type = "ALPHA_OVER"
        t_sub += d
    cursor = fin - CRUCE

esc.frame_start = 1
esc.frame_end = cursor + CRUCE
r = esc.render
if hasattr(r.image_settings, "media_type"):  # Blender 5.x: primero se elige "vídeo"
    r.image_settings.media_type = "VIDEO"
r.image_settings.file_format = "FFMPEG"
r.ffmpeg.format = "MPEG4"
r.ffmpeg.codec = "H264"
r.ffmpeg.constant_rate_factor = "HIGH"
r.ffmpeg.ffmpeg_preset = "GOOD"
r.ffmpeg.audio_codec = "AAC"
r.ffmpeg.audio_bitrate = 192
r.filepath = str(VIDEO / "ORGANISMO_presentacion.mp4")
bpy.ops.wm.save_as_mainfile(filepath=str(VIDEO / "montaje.blend"))
print("FOTOGRAMAS", esc.frame_end, "SEGUNDOS", round(esc.frame_end / FPS, 1))
bpy.ops.render.render(animation=True)
print("VIDEO LISTO", r.filepath)

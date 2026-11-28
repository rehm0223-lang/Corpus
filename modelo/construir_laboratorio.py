"""Construye el laboratorio de ORGANISMO en Blender y lo exporta a GLB para la web.

Uso (Blender en segundo plano):
  "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b --factory-startup --python modelo\\construir_laboratorio.py
Genera: modelo/laboratorio.blend y frontend/public/inicio/laboratorio.glb
"""
import math
import os

import bpy

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUERPO = os.path.join(RAIZ, "frontend", "public", "cuerpo")
SALIDA_GLB = os.path.join(RAIZ, "frontend", "public", "inicio", "laboratorio.glb")
SALIDA_BLEND = os.path.join(RAIZ, "modelo", "laboratorio.blend")

bpy.ops.wm.read_factory_settings(use_empty=True)
escena = bpy.context.scene

# ------------------------------------------------------------------ materiales
_mats = {}


def mat(nombre, color, rough=0.5, metal=0.0, emision=None, fuerza=0.0, alpha=1.0, transmision=0.0):
    if nombre in _mats:
        return _mats[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emision:
        b.inputs["Emission Color"].default_value = (*emision, 1)
        b.inputs["Emission Strength"].default_value = fuerza
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
    if transmision:
        b.inputs["Transmission Weight"].default_value = transmision
    _mats[nombre] = m
    return m


def mat_imagen(nombre, ruta, emision=0.0, tinte=None):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(ruta)
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
    if emision:
        if tinte:
            b.inputs["Emission Color"].default_value = (*tinte, 1)
        else:
            nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = emision
    b.inputs["Roughness"].default_value = 0.6
    if hasattr(m, "blend_method"):
        m.blend_method = "BLEND"
    return m


SUELO = mat("suelo", (0.82, 0.84, 0.87), 0.7)
PARED = mat("pared", (0.04, 0.07, 0.2), 0.8)
PARED_BORDE = mat("pared_borde", (0.6, 0.63, 0.68), 0.6)
GRIS = mat("maquina_gris", (0.72, 0.74, 0.78), 0.45, 0.2)
GRIS_OSC = mat("maquina_oscura", (0.18, 0.2, 0.24), 0.5, 0.3)
NEGRO = mat("negro", (0.03, 0.035, 0.05), 0.4)
ROJO = mat("rack_rojo", (0.55, 0.04, 0.05), 0.45, 0.2)
METAL = mat("metal", (0.75, 0.77, 0.8), 0.25, 0.9)
VIDRIO = mat("vidrio", (0.75, 0.9, 1.0), 0.05, 0.0, (0.5, 0.75, 1.0), 0.15, 0.25, 0.9)
PANTALLA = mat("pantalla", (0.02, 0.08, 0.2), 0.3, 0, (0.15, 0.55, 1.0), 2.5)
PANTALLA_V = mat("pantalla_verde", (0.02, 0.12, 0.06), 0.3, 0, (0.2, 1.0, 0.45), 2.0)
PANTALLA_R = mat("pantalla_roja", (0.2, 0.02, 0.02), 0.3, 0, (1.0, 0.15, 0.15), 2.0)
LED_AZUL = mat("led_azul", (0.2, 0.6, 1), 0.3, 0, (0.3, 0.7, 1.0), 6)
LED_VERDE = mat("led_verde", (0.2, 1, 0.4), 0.3, 0, (0.2, 1.0, 0.4), 6)
LED_ROJO = mat("led_rojo", (1, 0.2, 0.2), 0.3, 0, (1.0, 0.2, 0.2), 6)
TUBO_ROJO = mat("tubo_rojo", (0.75, 0.08, 0.08), 0.4)
TUBO_AZUL = mat("tubo_azul", (0.12, 0.3, 0.75), 0.4)
HOLO = mat("holograma", (0.2, 0.6, 1.0), 0.2, 0, (0.25, 0.65, 1.0), 4, 0.55)
LUNA = mat("luna", (1, 0.97, 0.85), 0.3, 0, (1.0, 0.95, 0.8), 8)
ESTRELLA = mat("estrella", (1, 1, 1), 0.3, 0, (1, 1, 1), 10)
CINTA = mat("cinta", (0.08, 0.09, 0.11), 0.6)
LIQ_AMBAR = mat("liquido_ambar", (0.75, 0.42, 0.08), 0.2, 0, (0.6, 0.3, 0.05), 0.6, 0.85)
LIQ_VERDE = mat("liquido_verde", (0.15, 0.7, 0.25), 0.2, 0, (0.1, 0.6, 0.2), 0.8, 0.85)
LIQ_ROJO = mat("liquido_rojo", (0.6, 0.05, 0.05), 0.2, 0, (0.5, 0.05, 0.05), 0.6, 0.85)
LETRERO = mat("letrero", (0.85, 0.88, 0.92), 0.4)
TEXTO = mat("texto", (0.05, 0.08, 0.15), 0.5)
TEXTO_BLANCO = mat("texto_blanco", (1, 1, 1), 0.4, 0, (1, 1, 1), 1.5)
PAPEL = mat("papel", (0.95, 0.93, 0.88), 0.8)
CARPETA = mat("carpeta", (0.85, 0.68, 0.38), 0.7)
CIRCUITO = mat("circuito", (0.55, 0.58, 0.63), 0.6)


def caja(nombre, tam, pos, material, rot=(0, 0, 0), bisel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object
    o.name = nombre
    o.scale = tam
    bpy.ops.object.transform_apply(scale=True)
    if bisel:
        md = o.modifiers.new("bisel", "BEVEL")
        md.width = bisel
        md.segments = 3
    o.data.materials.append(material)
    return o


def cilindro(nombre, r, h, pos, material, verts=32, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=pos, vertices=verts, rotation=rot)
    o = bpy.context.object
    o.name = nombre
    bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return o


def esfera(nombre, r, pos, material, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=pos, segments=24, ring_count=12)
    o = bpy.context.object
    o.name = nombre
    o.scale = escala
    bpy.ops.object.shade_smooth()
    o.data.materials.append(material)
    return o


def plano(nombre, ancho, alto, pos, material, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos, rotation=rot)
    o = bpy.context.object
    o.name = nombre
    o.scale = (ancho, alto, 1)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    return o


def texto(nombre, cuerpo, pos, tam, material, rot=(math.pi / 2, 0, 0), grosor=0.01):
    bpy.ops.object.text_add(location=pos, rotation=rot)
    o = bpy.context.object
    o.name = nombre
    o.data.body = cuerpo
    o.data.size = tam
    o.data.extrude = grosor
    o.data.align_x = "CENTER"
    o.data.align_y = "CENTER"
    o.data.materials.append(material)
    bpy.ops.object.convert(target="MESH")
    return o


def tubo(nombre, puntos, radio, material):
    curva = bpy.data.curves.new(nombre, "CURVE")
    curva.dimensions = "3D"
    curva.bevel_depth = radio
    curva.bevel_resolution = 4
    sp = curva.splines.new("POLY")
    sp.points.add(len(puntos) - 1)
    for p, c in zip(sp.points, puntos):
        p.co = (*c, 1)
    o = bpy.data.objects.new(nombre, curva)
    escena.collection.objects.link(o)
    o.data.materials.append(material)
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects:
        x.select_set(False)
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    return o


# ------------------------------------------------------------------ el cuarto
caja("suelo", (8, 8, 0.25), (0, 0, -0.125), SUELO)
caja("pared_izquierda", (0.2, 8, 4.6), (-4.1, 0, 2.3), PARED)
caja("pared_fondo", (8.4, 0.2, 4.6), (0, 4.1, 2.3), PARED)
caja("borde_izq", (0.24, 8, 0.12), (-4.1, 0, 4.62), PARED_BORDE)
caja("borde_fondo", (8.4, 0.24, 0.12), (0, 4.1, 4.62), PARED_BORDE)
# pistas de circuito en el suelo
for i, (x, y, l, horiz) in enumerate([(-1.5, -2.6, 3.5, True), (1.8, -1.8, 2.8, True), (-2.6, -0.5, 2.5, False),
                                       (2.9, -3.0, 1.8, False), (0.2, -3.4, 2.4, True), (-0.6, 1.4, 2.2, True)]):
    caja(f"circuito_{i}", (l, 0.05, 0.012) if horiz else (0.05, l, 0.012), (x, y, 0.006), CIRCUITO)
    cilindro(f"nodo_circuito_{i}", 0.07, 0.02, (x + (l / 2 if horiz else 0), y + (0 if horiz else l / 2), 0.01), CIRCUITO)

# ------------------------------------------------------------------ consola principal (izquierda)
caja("consola_base", (1.6, 1.1, 1.0), (-3.0, -0.6, 0.5), GRIS, bisel=0.04)
caja("consola_mesa", (1.7, 1.2, 0.12), (-3.0, -0.6, 1.06), GRIS_OSC, bisel=0.02)
caja("consola_teclado", (0.9, 0.35, 0.04), (-2.95, -0.9, 1.14), NEGRO)
caja("consola_monitor", (1.3, 0.12, 0.85), (-3.0, -0.25, 1.65), GRIS, rot=(math.radians(-12), 0, 0), bisel=0.03)
plano("consola_pantalla", 1.15, 0.7, (-3.0, -0.33, 1.66), PANTALLA, rot=(math.radians(78), 0, 0))
esfera("gota_sangre", 0.14, (-3.0, -0.36, 1.66), LED_ROJO, (1, 0.4, 1.3))
# dos módulos con monitor
for i, y in enumerate((0.9, 2.0)):
    caja(f"modulo_{i}", (0.95, 0.9, 1.6), (-3.2, y, 0.8), GRIS, bisel=0.03)
    plano(f"modulo_pantalla_{i}", 0.6, 0.45, (-3.2, y - 0.46, 1.25), PANTALLA_V if i else PANTALLA)
    for k in range(3):
        caja(f"modulo_led_{i}_{k}", (0.08, 0.02, 0.05), (-3.45 + k * 0.15, y - 0.46, 0.5), LED_VERDE)
# pantallas flotantes en la pared izquierda (chat / código)
for i, (y, z, w, h, m) in enumerate([(-1.2, 2.9, 1.1, 0.7, PANTALLA), (0.1, 3.4, 0.9, 0.55, PANTALLA),
                                     (-0.4, 2.3, 0.8, 0.5, PANTALLA_V), (1.4, 3.6, 0.7, 0.45, PANTALLA)]):
    plano(f"pantalla_pared_{i}", w, h, (-3.98, y, z), m, rot=(math.pi / 2, 0, math.pi / 2))
# cables de luz de la consola a las pantallas
for i in range(4):
    tubo(f"cable_luz_{i}", [(-3.0 + i * 0.1 - 0.15, -0.2, 2.1), (-3.3, -0.6 + i * 0.25, 2.6), (-3.9, -1.0 + i * 0.4, 2.9)], 0.02, LED_AZUL)
# tubería azul hacia los servidores
tubo("tuberia_azul", [(-3.2, 2.0, 1.6), (-3.2, 2.0, 3.6), (-1.8, 3.6, 3.6)], 0.14, VIDRIO)

# ------------------------------------------------------------------ servidores SQLite (fondo izquierda)
for i, x in enumerate((-1.9, -1.0)):
    caja(f"rack_{i}", (0.85, 0.8, 2.8), (x, 3.5, 1.4), ROJO, bisel=0.03)
    plano(f"rack_frente_{i}", 0.7, 2.4, (x, 3.09, 1.45), NEGRO)
    for f in range(8):
        caja(f"rack_bahia_{i}_{f}", (0.6, 0.02, 0.18), (x, 3.08, 0.5 + f * 0.28), GRIS_OSC)
        caja(f"rack_led_{i}_{f}", (0.06, 0.02, 0.05), (x + 0.22, 3.07, 0.5 + f * 0.28), LED_VERDE if (f + i) % 3 else LED_ROJO)
caja("letrero_sqlite", (1.7, 0.06, 0.32), (-1.45, 3.1, 3.05), NEGRO)
texto("texto_sqlite", "SQLite BD / MEMORIA", (-1.45, 3.06, 3.05), 0.17, TEXTO_BLANCO)
tubo("tubo_rojo_rack", [(-1.45, 3.6, 2.8), (-1.45, 3.6, 4.2), (-0.6, 3.6, 4.2)], 0.07, TUBO_ROJO)
tubo("tubo_azul_rack", [(-1.2, 3.75, 2.8), (-1.2, 3.75, 4.35), (-0.4, 3.75, 4.35)], 0.07, TUBO_AZUL)

# ------------------------------------------------------------------ tanque del sueño (centro fondo)
cilindro("tanque_base", 0.78, 0.35, (0.4, 3.1, 0.18), METAL)
cilindro("tanque_disco", 0.62, 0.04, (0.4, 3.1, 0.37), LED_AZUL)
cilindro("tanque_vidrio", 0.68, 2.3, (0.4, 3.1, 1.5), VIDRIO, verts=48)
cilindro("tanque_tapa", 0.76, 0.3, (0.4, 3.1, 2.8), METAL)
cilindro("tanque_tapa2", 0.5, 0.25, (0.4, 3.1, 3.05), METAL)
luna = esfera("luna", 0.36, (0.4, 3.1, 1.8), LUNA)
corte = esfera("corte_luna", 0.34, (0.55, 3.0, 1.9), LUNA)
bool_m = luna.modifiers.new("creciente", "BOOLEAN")
bool_m.object = corte
bool_m.operation = "DIFFERENCE"
bpy.context.view_layer.objects.active = luna
bpy.ops.object.modifier_apply(modifier="creciente")
bpy.data.objects.remove(corte)
for i, (dx, dz) in enumerate([(-0.3, 1.2), (0.25, 1.1), (-0.15, 2.3), (0.3, 2.4), (-0.4, 1.8), (0.1, 0.9), (0.35, 1.6)]):
    esfera(f"estrella_{i}", 0.03, (0.4 + dx, 2.85, dz), ESTRELLA)

# ------------------------------------------------------------------ panel de métricas ORGANISMO (pared fondo derecha)
caja("panel_metricas", (2.4, 0.08, 1.4), (2.5, 3.98, 2.75), GRIS_OSC, bisel=0.02)
for i, (x, z, w, h, m) in enumerate([(1.95, 3.1, 1.0, 0.55, PANTALLA_R), (2.95, 3.1, 0.6, 0.55, PANTALLA_V), (3.45, 3.1, 0.3, 0.55, PANTALLA),
                                     (1.95, 2.4, 1.0, 0.6, PANTALLA_V), (3.1, 2.4, 1.0, 0.6, PANTALLA_R)]):
    plano(f"grafica_{i}", w, h, (x, 3.93, z), m)
caja("letrero_organismo", (1.7, 0.06, 0.42), (2.5, 3.97, 3.85), LETRERO, bisel=0.02)
texto("texto_organismo", "ORGANISMO", (2.5, 3.92, 3.85), 0.28, TEXTO)
plano("portapapeles", 0.45, 0.6, (1.0, 3.98, 2.85), PAPEL)

# ------------------------------------------------------------------ cinta transportadora con los órganos
cinta_x0, cinta_x1, cinta_y = 0.7, 3.8, 1.9
caja("cinta_cuerpo", (cinta_x1 - cinta_x0, 0.9, 0.75), ((cinta_x0 + cinta_x1) / 2, cinta_y, 0.6), GRIS, bisel=0.05)
caja("cinta_banda", (cinta_x1 - cinta_x0 + 0.2, 0.75, 0.08), ((cinta_x0 + cinta_x1) / 2, cinta_y, 1.02), CINTA)
cilindro("rodillo_a", 0.42, 0.85, (cinta_x0, cinta_y, 0.62), CINTA, rot=(math.pi / 2, 0, 0))
cilindro("rodillo_b", 0.42, 0.85, (cinta_x1, cinta_y, 0.62), CINTA, rot=(math.pi / 2, 0, 0))
for i in range(9):
    caja(f"cinta_led_{i}", (0.07, 0.02, 0.05), (cinta_x0 + 0.2 + i * 0.36, cinta_y - 0.46, 0.85), LED_AZUL)
organos = [("boca", None), ("estomago", "estomago"), ("higado", "higado"), ("ganglios", None), ("rinones", "rinones"), ("corazon", "corazon")]
nombres = {"boca": "Boca", "estomago": "Estómago", "higado": "Hígado", "ganglios": "Ganglios", "rinones": "Riñones", "corazon": "Corazón"}
for i, (oid, img) in enumerate(organos):
    x = cinta_x0 + 0.25 + i * 0.58
    if img:
        plano(f"organo_{oid}", 0.48, 0.44, (x, cinta_y - 0.05, 1.32), mat_imagen(f"mat_{oid}", os.path.join(CUERPO, f"{img}.png"), 0.25))
    elif oid == "boca":
        esfera("organo_boca", 0.17, (x, cinta_y - 0.05, 1.25), mat("labios", (0.75, 0.15, 0.2), 0.35), (1.3, 0.6, 0.6))
    else:
        for k in range(3):
            esfera(f"ganglio_{k}", 0.08, (x - 0.12 + k * 0.12, cinta_y - 0.05, 1.18 + (k % 2) * 0.1), mat("ganglio", (0.3, 0.65, 0.4), 0.4))
    texto(f"etiqueta_{oid}", nombres[oid], (x, cinta_y - 0.47, 0.58), 0.11, TEXTO_BLANCO)
# cerebro al final, con tubo
plano("organo_cerebro", 1.3, 1.12, (3.4, 3.3, 2.6), mat_imagen("mat_cerebro", os.path.join(CUERPO, "cerebro.png"), 0.35))
tubo("tubo_cerebro", [(3.8, 1.9, 1.1), (3.8, 2.5, 1.6), (3.5, 3.0, 2.0)], 0.1, VIDRIO)
# frascos con tubos junto a la cinta
for i, (x, y, liq) in enumerate([(1.0, 1.1, LIQ_ROJO), (1.45, 1.1, LIQ_ROJO), (3.3, 0.4, LIQ_VERDE), (3.75, 0.4, LIQ_VERDE)]):
    cilindro(f"frasco_cinta_{i}", 0.18, 0.5, (x, y, 0.3), VIDRIO)
    cilindro(f"liquido_cinta_{i}", 0.15, 0.4, (x, y, 0.27), liq)
    tubo(f"tubo_frasco_{i}", [(x, y, 0.55), (x, y, 0.8), (x, y + 0.5, 0.8)], 0.05, GRIS_OSC)

# ------------------------------------------------------------------ plataforma central con holograma
caja("plataforma_base", (2.0, 1.6, 0.35), (0.3, -0.9, 0.2), NEGRO, bisel=0.04)
caja("plataforma_marco", (1.9, 1.5, 0.12), (0.3, -0.9, 0.43), GRIS, bisel=0.03)
plano("plataforma_vidrio", 1.6, 1.2, (0.3, -0.9, 0.5), mat("vidrio_holo", (0.1, 0.3, 0.6), 0.1, 0, (0.15, 0.5, 1.0), 2.5), rot=(0, 0, 0))
caja("plataforma_panel", (0.45, 0.3, 0.2), (1.05, -1.7, 0.55), GRIS_OSC, rot=(math.radians(-20), 0, 0))
plano("plataforma_pantalla", 0.38, 0.22, (1.05, -1.79, 0.62), PANTALLA, rot=(math.radians(70), 0, 0))
plano("holograma_cuerpo", 0.9, 1.8, (0.3, -0.9, 1.45), mat_imagen("mat_holograma", os.path.join(CUERPO, "cuerpo.png"), 1.4, (0.25, 0.6, 1.0)))
plano("holograma_cuerpo_b", 0.9, 1.8, (0.3, -0.9, 1.45), _mats.get("x") or bpy.data.materials["mat_holograma"], rot=(math.pi / 2, 0, math.pi / 2))
# paneles holográficos flotantes
for i, (x, y, z, w, h, rz) in enumerate([(-0.9, -0.2, 1.7, 0.8, 0.55, 0.3), (1.5, -0.2, 1.8, 0.8, 0.55, -0.3), (1.5, -0.4, 1.15, 0.7, 0.25, -0.3), (-0.8, -0.5, 1.05, 0.6, 0.25, 0.3)]):
    plano(f"panel_holo_{i}", w, h, (x, y, z), HOLO, rot=(math.pi / 2, 0, rz))
# escritorios con monitor a los lados
for i, x in enumerate((-1.4, 2.0)):
    caja(f"escritorio_{i}", (0.7, 0.6, 0.9), (x, -0.6, 0.45), GRIS, bisel=0.02)
    caja(f"escritorio_monitor_{i}", (0.6, 0.06, 0.45), (x, -0.45, 1.2), GRIS_OSC, bisel=0.01)
    plano(f"escritorio_pantalla_{i}", 0.52, 0.37, (x, -0.49, 1.2), PANTALLA_R if i else PANTALLA_V)
    caja(f"escritorio_teclado_{i}", (0.45, 0.18, 0.03), (x, -0.75, 0.92), NEGRO)

# ------------------------------------------------------------------ frascos, papeles y tubos del suelo
for i, (x, y, liq, r) in enumerate([(-3.4, -2.2, LIQ_AMBAR, 0.25), (-2.9, -2.5, LIQ_AMBAR, 0.22), (-1.6, -3.1, LIQ_AMBAR, 0.28), (-1.0, -3.3, LIQ_VERDE, 0.28)]):
    cilindro(f"frasco_{i}_base", r + 0.05, 0.1, (x, y, 0.05), GRIS_OSC)
    cilindro(f"frasco_{i}", r, 0.7, (x, y, 0.45), VIDRIO)
    cilindro(f"frasco_{i}_liquido", r - 0.03, 0.55, (x, y, 0.4), liq)
    cilindro(f"frasco_{i}_tapa", r * 0.8, 0.12, (x, y, 0.86), GRIS_OSC)
caja("carpeta", (0.55, 0.42, 0.03), (0.0, -3.0, 0.02), CARPETA, rot=(0, 0, 0.3))
caja("hoja", (0.5, 0.62, 0.02), (0.7, -3.2, 0.02), PAPEL, rot=(0, 0, -0.2))
for i, (m, d) in enumerate([(TUBO_ROJO, 0.0), (TUBO_AZUL, 0.12)]):
    tubo(f"cable_suelo_a_{i}", [(-2.3, -0.6 + d, 0.05), (-0.8, -0.6 + d, 0.05), (-0.8, 1.2 + d, 0.05), (0.4, 2.4 + d, 0.05)], 0.04, m)
    tubo(f"cable_suelo_b_{i}", [(1.4, -1.2 - d, 0.05), (2.6, -1.2 - d, 0.05), (2.6, 1.0 - d, 0.05), (3.2, 1.4 - d, 0.05)], 0.04, m)
    tubo(f"cable_suelo_c_{i}", [(-0.7, -1.4 - d, 0.05), (-0.7, -2.2 - d, 0.05), (-2.2, -2.2 - d, 0.05)], 0.04, m)

# ------------------------------------------------------------------ luces (para el render de comprobación)
bpy.ops.object.light_add(type="SUN", location=(4, -4, 8), rotation=(math.radians(45), 0, math.radians(40)))
bpy.context.object.data.energy = 2.5
bpy.ops.object.light_add(type="AREA", location=(0, -2, 5))
bpy.context.object.data.energy = 600
bpy.context.object.data.size = 6
bpy.ops.object.camera_add(location=(9, -9, 7.5), rotation=(math.radians(60), 0, math.radians(45)))
escena.camera = bpy.context.object
bpy.context.object.data.lens = 38

# aplica modificadores (bisel) para la exportación
for o in list(escena.objects):
    if o.type == "MESH" and o.modifiers:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=md.name)

bpy.ops.wm.save_as_mainfile(filepath=SALIDA_BLEND)
bpy.ops.export_scene.gltf(filepath=SALIDA_GLB, export_format="GLB", use_selection=False, export_cameras=False,
                          export_lights=False, export_apply=True, export_yup=True)
print("LISTO", SALIDA_GLB, os.path.getsize(SALIDA_GLB))

# render de comprobación
escena.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items} else "BLENDER_EEVEE"
escena.render.resolution_x, escena.render.resolution_y = 1200, 900
escena.render.filepath = os.path.join(RAIZ, "modelo", "vista_previa.png")
mundo = bpy.data.worlds.new("mundo")
escena.world = mundo
mundo.use_nodes = True
mundo.node_tree.nodes["Background"].inputs["Color"].default_value = (0.25, 0.27, 0.3, 1)
bpy.ops.render.render(write_still=True)
print("RENDER", escena.render.filepath)

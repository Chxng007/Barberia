"""
JB Barber Shop (Jhanky Barber) — modelo 3D hecho desde cero a partir de referencias/fotos y LECTURA.md.

Uso (desde la raíz del proyecto):
  /Applications/Blender.app/Contents/MacOS/Blender -b -P modelo/barberia.py -- [--rapido] [--vistas]

  --vistas   solo renderiza vistas de comparación (modelo/salida/vista-*.png), sin hornear ni exportar.
  --rapido   menos muestras (pruebas).

Coordenadas en tipo three.js (Y arriba). x: pared del sofá (−) → pared de espejos (+).
z: pared del fondo con la puerta negra (−) → pared de la calle con ventana y puerta de vidrio (+).
"""
import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
FAST = "--rapido" in ARGS
ONLY_VIEWS = "--vistas" in ARGS
ONLY_POSTERS = "--posters" in ARGS
ONLY_DETAIL = "--detalle" in ARGS  # vistas de cerca: reloj, lista de precios y perchero  # rehace pósters, og y reflejos sin volver a hornear
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX = os.path.join(ROOT, "modelo", "texturas")
OUT = os.path.join(ROOT, "modelo", "salida")
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ medidas (LECTURA.md)
W, D, H = 3.3, 4.6, 2.5
X0, X1 = -W / 2, W / 2
Z0, Z1 = -D / 2, D / 2
WT = 0.15  # grosor de muro
SLAB = 0.2  # grosor de la plataforma del diorama

# Paredes visibles en el diorama (las otras no se modelan en la exportación final).
VISIBLE_WALLS = {"back", "station"}  # esquina isométrica como la referencia


def T(x, y, z):
    return Vector((x, -z, y))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ materiales
MATS = {}


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def mat(name, color="#808080", rough=0.5, metal=0.0, tex=None, emit=None, estr=0.0, alpha=False, coat=0.0, opacity=1.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*srgb(color), 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if coat and "Coat Weight" in p.inputs:
        p.inputs["Coat Weight"].default_value = coat
    if opacity < 1.0:
        p.inputs["Alpha"].default_value = opacity
    if tex:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(TEX, tex))
        nt.links.new(n.outputs["Color"], p.inputs["Base Color"])
        if alpha:
            nt.links.new(n.outputs["Alpha"], p.inputs["Alpha"])
    if emit:
        p.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        p.inputs["Emission Strength"].default_value = estr
    MATS[name] = m
    return m


M = {
    "pared": lambda: mat("pared_piedra", tex="pared-piedra.png", rough=0.85),
    "piso": lambda: mat("piso_porcelanato", tex="piso.png", rough=0.18, coat=0.3),
    "canto": lambda: mat("canto_plataforma", "#3d3d40", rough=0.6),
    "muro": lambda: mat("muro_exterior", "#262628", rough=0.8),
    "remate": lambda: mat("remate_muro", "#6a6a6c", rough=0.6),
    "negro_mate": lambda: mat("pintura_negra", "#111111", rough=0.55),
    "negro_brillo": lambda: mat("negro_brillante", "#0a0a0a", rough=0.18, coat=0.6),
    "metal_negro": lambda: mat("metal_negro", "#121214", rough=0.3, metal=0.6),
    "cromo": lambda: mat("cromo", "#d8d8d8", rough=0.08, metal=1.0),
    "dorado": lambda: mat("dorado", "#b8923a", rough=0.3, metal=1.0),
    "capitoneado": lambda: mat("cuero_capitoneado", tex="capitoneado.png", rough=0.4, coat=0.3),
    "cuero": lambda: mat("cuero_negro", "#141414", rough=0.38, coat=0.3),
    "caucho": lambda: mat("caucho_negro", "#0b0b0b", rough=0.9),
    "tela": lambda: mat("terciopelo_negro", "#0f0f10", rough=0.95),
    "cojin": lambda: mat("cojin_hojas", "#c9c6bd", rough=0.9),
    "marmol": lambda: mat("cuero_gris_marmol", tex="asiento-marmol.png", rough=0.45),
    "blanco": lambda: mat("plastico_blanco", "#ecebe6", rough=0.4),
    "aluminio": lambda: mat("aluminio_blanco", "#e9e9e4", rough=0.35, metal=0.2),
    "madera": lambda: mat("madera_clara", "#b48a55", rough=0.6),
    "escoba": lambda: mat("palo_escoba", "#c79a52", rough=0.5),
    "logo": lambda: mat("logo", tex="logo.png", rough=0.35, alpha=True),
    "poste": lambda: mat("poste", tex="poste.png", rough=0.2, coat=0.5),
    "pino": lambda: mat("pino", "#1f4a2a", rough=0.85),
    "rojo": lambda: mat("adorno_rojo", "#a51d24", rough=0.3),
    "caja_navidad": lambda: mat("caja_navidad", tex="caja-navidad.png", rough=0.6),
    "lima": lambda: mat("lima_maquinas", "#c9ce22", rough=0.35),
    "amarillo": lambda: mat("amarillo_kemei", "#e3c51c", rough=0.3, metal=0.3),
    "azul": lambda: mat("azul_producto", "#1f4fb3", rough=0.3),
    "azul_claro": lambda: mat("azul_cera", "#3fa0d8", rough=0.35),
    "morado": lambda: mat("morado_producto", "#6b3fa0", rough=0.3),
    "naranja": lambda: mat("naranja_producto", "#d0602a", rough=0.35),
    "verde": lambda: mat("verde_producto", "#2f8f5b", rough=0.35),
    "capa": lambda: mat("capa_negra", "#0c0c0e", rough=0.75),
    "capa_color": lambda: mat("capa_color", "#5b3fa0", rough=0.7),
    "capa_blanca": lambda: mat("capa_blanca", "#e8e8ea", rough=0.7),
    "tv": lambda: mat("tv_cuerpo", "#0b0b0b", rough=0.25),
    "parlante": lambda: mat("parlante", "#151515", rough=0.6),
    "secador": lambda: mat("caja_secador", "#c7342e", rough=0.5),
    "letrero_servicios": lambda: mat("letrero_servicios", "#1a1a1a", rough=0.4),
    "bronce": lambda: mat("bronce_viejo", "#8f6f36", rough=0.38, metal=1.0),
    "acero": lambda: mat("acero_cepillado", "#b9bdc0", rough=0.32, metal=1.0),
    "madera_negra": lambda: mat("madera_negra", "#151312", rough=0.6),
    "caucho_rojo": lambda: mat("caucho_rojo", "#b0222a", rough=0.5),
    "reloj": lambda: mat("reloj", tex="reloj.jpg", rough=0.35, coat=0.6),
    "lista-precios": lambda: mat("lista-precios", tex="lista-precios.jpg", rough=0.28, coat=0.5),
    "salmo": lambda: mat("salmo-91", tex="salmo-91.jpg", rough=0.5),
    "capa_colores": lambda: mat("capa_colores", tex="capa-colores.jpg", rough=0.8),
    "capa_ribete": lambda: mat("capa_ribete", tex="capa-ribete.png", rough=0.78),
    "dulces_bigben": lambda: mat("dulces_bigben", tex="dulces-bigben.jpg", rough=0.4),
    "dulces_choco": lambda: mat("dulces_choco", tex="dulces-chocobreak.jpg", rough=0.35),
    "vidrio_frasco": lambda: mat("vidrio_frasco", "#e6eef0", rough=0.04, opacity=0.22),
    # Sin hornear
    "espejo": lambda: mat("espejo", "#f2f2f2", rough=0.02, metal=1.0),
    "vidrio": lambda: mat("vidrio_repisa", "#cfd8d6", rough=0.05),
    "pantalla": lambda: mat("tv_pantalla", "#050505", rough=0.06),
    "led": lambda: mat("led_frio", "#ffffff", emit="#eef4ff", estr=10.0),
    "hada": lambda: mat("luz_hada", "#ffffff", emit="#fff3dc", estr=16.0),
    "aro": lambda: mat("aro_luz", "#ffffff", emit="#f2f6ff", estr=4.0),
    "ventana": lambda: mat("vista_calle", tex="vista-ventana.jpg", rough=0.1, emit="#ffd2a0", estr=0.6),
    "vidrio_puerta": lambda: mat("vidrio_esmerilado", "#a6aaa8", rough=0.3, emit="#d8dee2", estr=0.25),
    "ac_display": lambda: mat("ac_display", "#111111", emit="#cfe6ff", estr=2.0),
}
for name in ("afiche-portapapeles", "afiche-cuadro-barber", "afiche-foto-chica", "afiche-placa-verde",
             "afiche-barberia", "afiche-jb-chico", "qr-paga"):
    M[name] = (lambda n: lambda: mat(n, tex=f"{n}.jpg", rough=0.45))(name)


def m(k):
    return M[k]()


# ------------------------------------------------------------------ geometría
PARTS = []  # (objeto, grupo, pared)


def finish(o, material, group, wall):
    o.data.materials.append(material)
    PARTS.append((o, group, wall))
    return o


def _apply(o, rot, bevel, seg=3):
    o.rotation_euler = rot
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel:
        mod = o.modifiers.new("b", "BEVEL")
        mod.width = bevel
        mod.segments = seg
        mod.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))


def three_rot(rx=0.0, ry=0.0, rz=0.0):
    # rotación en ejes three.js → euler de Blender (X, Y=−Zthree, Z=Ythree)
    return (rx, -rz, ry)


def stone_uv(o):
    """UV en metros reales para el papel de piedra (1.7 × 0.31 m), proyectado por cara."""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for loop in f.loops:
            c = o.matrix_world @ loop.vert.co
            a, b = {0: (c.y, c.z), 1: (c.x, c.z), 2: (c.x, c.y)}[ax]
            loop[uv].uv = (a / 1.7, b / 0.31)
    bm.to_mesh(me)
    bm.free()


def box(g, w, size, pos, material, rot=(0, 0, 0), bevel=0.0, seg=3):
    """size = (x, y, z) three.js; pos = centro; rot = (rx, ry, rz) three.js."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=T(*pos))
    o = bpy.context.active_object
    o.scale = (size[0], size[2], size[1])
    _apply(o, three_rot(*rot), bevel, seg)
    if material.name == "pared_piedra":
        stone_uv(o)
    return finish(o, material, g, w)


def cyl(g, w, r, h, pos, material, axis="y", verts=24, r2=None, bevel=0.0, rot=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=T(*pos))
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=T(*pos))
    o = bpy.context.active_object
    base = {"y": (0, 0, 0), "x": (0, math.pi / 2, 0), "z": (math.pi / 2, 0, 0)}[axis]
    _apply(o, rot or base, bevel)
    if not bevel:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return finish(o, material, g, w)


def sphere(g, w, r, pos, material, sub=2, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r, location=T(*pos))
    o = bpy.context.active_object
    o.scale = (scale[0], scale[2], scale[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.shade_smooth()
    return finish(o, material, g, w)


def torus(g, w, R, r, pos, material, axis="y"):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=32, minor_segments=8, location=T(*pos))
    o = bpy.context.active_object
    _apply(o, {"y": (0, 0, 0), "x": (0, math.pi / 2, 0), "z": (math.pi / 2, 0, 0)}[axis], 0)
    bpy.ops.object.shade_smooth()
    return finish(o, material, g, w)


def quad(g, w, name, corners, material, uvs=((0, 0), (1, 0), (1, 1), (0, 1))):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(T(*c)) for c in corners])
    uv = bm.loops.layers.uv.new("UVMap")
    for loop, (u, v) in zip(f.loops, uvs):
        loop[uv].uv = (u, v)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return finish(o, material, g, w)


def tiled(g, w, name, corners, tu, tv, material):
    a, b, _, d = [Vector(c) for c in corners]
    lu, lv = (b - a).length / tu, (d - a).length / tv
    return quad(g, w, name, corners, material, ((0, 0), (lu, 0), (lu, lv), (0, lv)))


def tube(g, w, points, r, material, verts=8):
    """Tubo por una polilínea (barras de reja, brazos, cables)."""
    curve = bpy.data.curves.new("tubo", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = r
    curve.bevel_resolution = 2
    sp = curve.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for p, c in zip(sp.points, points):
        p.co = (*T(*c), 1)
    o = bpy.data.objects.new("tubo", curve)
    scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.active_object
    o.select_set(False)
    return finish(o, material, g, w)


def disc_x(g, w, name, x, cy, cz, r, material, segs=64):
    """Disco plano que mira a −x (pared de espejos), con UV de la textura cuadrada completa."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    center = bm.verts.new(T(x, cy, cz))
    ring = [bm.verts.new(T(x, cy + r * math.sin(a), cz + r * math.cos(a))) for a in (i / segs * math.tau for i in range(segs))]
    uvl = bm.loops.layers.uv.new("UVMap")
    for i in range(segs):
        f = bm.faces.new((center, ring[(i + 1) % segs], ring[i]))
        for loop in f.loops:
            c = loop.vert.co  # Blender: (x, −z, y)
            loop[uvl].uv = (0.5 + (-c.y - cz) / (2 * r), 0.5 + (c.z - cy) / (2 * r))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return finish(o, material, g, w)


def cloth(g, w, name, x, profile, widths, material, nu=14, nv=40, folds=3.0, amp=0.012, phase=0.0, push=0.0):
    """Tela colgante (capas): sigue el perfil (y, z) desde el gancho; ancho variable y pliegues verticales.
    profile: lista de (y, z); widths: lista de (s_normalizado, ancho). UV: u a lo ancho, v = 1 arriba."""
    pts = [Vector((0, a, b)) for a, b in profile]
    seg = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]
    total = sum(seg)

    def at(s):
        for i, l in enumerate(seg):
            if s <= l or i == len(seg) - 1:
                t = min(1.0, s / l) if l else 0
                p = pts[i].lerp(pts[i + 1], t)
                d = (pts[i + 1] - pts[i]).normalized()
                return p, Vector((0, d.z, -d.y))  # normal hacia afuera (+z cuando cuelga, +y cuando se apoya)
            s -= l

    def width(t):
        for (t0, w0), (t1, w1) in zip(widths, widths[1:]):
            if t <= t1:
                return w0 + (w1 - w0) * (t - t0) / ((t1 - t0) or 1)
        return widths[-1][1]

    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    grid = []
    for j in range(nv + 1):
        t = j / nv
        p, n = at(t * total)
        wd = width(t)
        k = min(1.0, t * total / 0.25)
        row = []
        for i in range(nu + 1):
            u = i / nu
            flat = 0.25 + 0.75 * abs(n.z)  # apoyada encima de la columna casi no hace pliegues
            wave = 0.65 * math.sin(u * folds * math.tau + phase + t * 1.7) + 0.35 * math.sin(u * folds * 2.3 * math.tau + phase * 1.7 - t * 2.9)
            off = amp * k * flat * wave + push
            q = p + n * off
            row.append(bm.verts.new(T(x + (u - 0.5) * wd, q.y, q.z)))
        grid.append(row)
    uvl = bm.loops.layers.uv.new("UVMap")
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1], grid[j][i]))
            for loop, (a, b) in zip(f.loops, ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))):
                loop[uvl].uv = (a / nu, 1 - b / nv)
            f.smooth = True
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return finish(o, material, g, w)


def sheet_station(g, name, cz, cy, w_, h_, material, x, curl=0.0, nu=8, nv=12):
    """Hoja colgada en la pared de espejos con la punta de abajo un poco despegada (estandarte)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    grid = []
    for j in range(nv + 1):
        v = j / nv
        row = []
        for i in range(nu + 1):
            u = i / nu
            dx = curl * (1 - v) ** 2 + 0.004 * math.sin(u * math.pi)
            row.append(bm.verts.new(T(x - dx, cy - h_ / 2 + v * h_, cz - w_ / 2 + u * w_)))
        grid.append(row)
    uvl = bm.loops.layers.uv.new("UVMap")
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                loop[uvl].uv = (a / nu, b / nv)
            f.smooth = True
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return finish(o, material, g, "station")


# Planos sobre paredes: ayuda para colgar cosas planas en cada pared.
def on_back(g, name, cx, cy, w_, h_, material, off=0.012):
    z = Z0 + off
    return quad(g, "back", name, [(cx - w_ / 2, cy - h_ / 2, z), (cx + w_ / 2, cy - h_ / 2, z), (cx + w_ / 2, cy + h_ / 2, z), (cx - w_ / 2, cy + h_ / 2, z)], material)


def on_station(g, name, cz, cy, w_, h_, material, off=0.012, x=None):
    x = (X1 - off) if x is None else x
    return quad(g, "station", name, [(x, cy - h_ / 2, cz - w_ / 2), (x, cy - h_ / 2, cz + w_ / 2), (x, cy + h_ / 2, cz + w_ / 2), (x, cy + h_ / 2, cz - w_ / 2)], material)


def on_sofa(g, name, cz, cy, w_, h_, material, off=0.012):
    x = X0 + off
    return quad(g, "sofa", name, [(x, cy - h_ / 2, cz + w_ / 2), (x, cy - h_ / 2, cz - w_ / 2), (x, cy + h_ / 2, cz - w_ / 2), (x, cy + h_ / 2, cz + w_ / 2)], material)


def on_front(g, name, cx, cy, w_, h_, material, off=0.012):
    z = Z1 - off
    return quad(g, "front", name, [(cx + w_ / 2, cy - h_ / 2, z), (cx - w_ / 2, cy - h_ / 2, z), (cx - w_ / 2, cy + h_ / 2, z), (cx + w_ / 2, cy + h_ / 2, z)], material)


# ================================================================== CASCARÓN
WU, WV = 1.7, 0.31  # el papel tapiz de piedra: 1.7 m × 0.31 m por repetición
tiled("Room", None, "piso", [(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)], 1.2, 1.2, m("piso"))
box("Room", None, (W + 2 * WT, SLAB, D + 2 * WT), (0, -SLAB / 2 - 0.002, 0), m("canto"), bevel=0.01)
# pared del fondo
tiled("Shell", "back", "pared_fondo", [(X0, 0, Z0), (X1, 0, Z0), (X1, H, Z0), (X0, H, Z0)], WU, WV, m("pared"))
box("Shell", "back", (W + 2 * WT, H, WT), (0, H / 2, Z0 - WT / 2 - 0.002), m("muro"))
box("Shell", "back", (W + 2 * WT, 0.015, WT), (0, H + 0.008, Z0 - WT / 2), m("remate"))
# pared de espejos
tiled("Shell", "station", "pared_espejos", [(X1, 0, Z0), (X1, 0, Z1), (X1, H, Z1), (X1, H, Z0)], WU, WV, m("pared"))
box("Shell", "station", (WT, H, D + WT), (X1 + WT / 2 + 0.002, H / 2, WT / 2), m("muro"))
box("Shell", "station", (WT, 0.015, D + WT), (X1 + WT / 2, H + 0.008, WT / 2), m("remate"))
# pared del sofá
tiled("Shell", "sofa", "pared_sofa", [(X0, 0, Z1), (X0, 0, Z0), (X0, H, Z0), (X0, H, Z1)], WU, WV, m("pared"))
box("Shell", "sofa", (WT, H, D + WT), (X0 - WT / 2 - 0.002, H / 2, WT / 2), m("muro"))
box("Shell", "sofa", (WT, 0.015, D + WT), (X0 - WT / 2, H + 0.008, WT / 2), m("remate"))
# pared de la calle
tiled("Shell", "front", "pared_calle", [(X1, 0, Z1), (X0, 0, Z1), (X0, H, Z1), (X1, H, Z1)], WU, WV, m("pared"))
box("Shell", "front", (W, H, WT), (0, H / 2, Z1 + WT / 2 + 0.002), m("muro"))

# ================================================================== PARED DEL FONDO (fotos 1, 2, 4)
# Columna negra en la esquina con la pared del sofá (de piso a techo)
box("Room", "back", (0.24, H, 0.2), (X0 + 0.12, H / 2, Z0 + 0.1), m("negro_mate"), bevel=0.005)
# Puerta negra lisa con marco y manija
DX = -0.93
box("Door", "back", (0.86, 2.04, 0.045), (DX, 1.02, Z0 + 0.03), m("negro_mate"), bevel=0.004)
for sx, sy, px, py in ((0.05, 2.1, DX - 0.455, 1.05), (0.05, 2.1, DX + 0.455, 1.05), (0.96, 0.05, DX, 2.085)):
    box("Door", "back", (sx, sy, 0.06), (px, py, Z0 + 0.03), m("negro_mate"))
cyl("Door", "back", 0.02, 0.03, (DX + 0.36, 1.0, Z0 + 0.07), m("cromo"), axis="z", verts=12)
box("Door", "back", (0.12, 0.018, 0.025), (DX + 0.32, 1.0, Z0 + 0.09), m("cromo"), bevel=0.006)
# Escoba apoyada junto a la columna (foto 1)
tube("Room", "back", [(X0 + 0.3, 0.02, Z0 + 0.28), (X0 + 0.27, 1.32, Z0 + 0.08)], 0.012, m("escoba"))
box("Room", "back", (0.26, 0.05, 0.05), (X0 + 0.3, 0.04, Z0 + 0.3), m("negro_mate"))
# Afiches (recortados de la foto 1): portapapeles, cuadro "Barber Shop", foto, placa verde, afiche, letrero JB
on_back("Wall_Gallery", "portapapeles", -0.3, 1.98, 0.2, 0.27, m("afiche-portapapeles"))
box("Wall_Gallery", "back", (0.27, 0.27, 0.025), (0.02, 2.08, Z0 + 0.013), m("negro_mate"))
on_back("Wall_Gallery", "cuadro_barber", 0.02, 2.08, 0.24, 0.24, m("afiche-cuadro-barber"), off=0.027)
on_back("Wall_Gallery", "foto_chica", -0.09, 1.74, 0.15, 0.19, m("afiche-foto-chica"))
on_back("Wall_Gallery", "placa_verde", 0.2, 1.74, 0.22, 0.16, m("afiche-placa-verde"))
on_back("Wall_Gallery", "afiche_barberia", 0.5, 1.93, 0.3, 0.37, m("afiche-barberia"))
on_back("Wall_Gallery", "jb_chico", -0.27, 1.47, 0.17, 0.21, m("afiche-jb-chico"))
# Morral negro colgado (foto 1)
box("Room", "back", (0.3, 0.38, 0.13), (0.42, 1.32, Z0 + 0.075), m("capa"), bevel=0.05)
box("Room", "back", (0.2, 0.12, 0.04), (0.42, 1.2, Z0 + 0.15), m("capa"), bevel=0.015)
tube("Room", "back", [(0.33, 1.5, Z0 + 0.03), (0.42, 1.62, Z0 + 0.02), (0.51, 1.5, Z0 + 0.03)], 0.01, m("capa"))


# Sillas de espera: marco metálico negro, asiento y espaldar de cuero gris marmoleado (fotos 1, 3)
def waiting_chair(g, wall, x, z, face=1, rotate=False):
    """face: +1 mira a +z, −1 mira a −z. rotate=True: gira 90° (mira a ±x)."""
    def P(dx, dy, dz):
        return (x + dz * face, dy, z + dx) if rotate else (x + dx, dy, z + dz * face)

    def S(sx, sy, sz):
        return (sz, sy, sx) if rotate else (sx, sy, sz)

    box(g, wall, S(0.42, 0.05, 0.4), P(0, 0.47, 0.02), m("marmol"), bevel=0.012)
    box(g, wall, S(0.42, 0.26, 0.04), P(0, 0.82, -0.2), m("marmol"), bevel=0.012)
    for dx in (-0.19, 0.19):
        tube(g, wall, [P(dx, 0, 0.19), P(dx, 0.45, 0.19)], 0.011, m("negro_mate"))
        tube(g, wall, [P(dx, 0, -0.2), P(dx, 0.97, -0.22)], 0.011, m("negro_mate"))
    tube(g, wall, [P(-0.19, 0.12, 0.19), P(-0.19, 0.12, -0.2)], 0.008, m("negro_mate"))
    tube(g, wall, [P(0.19, 0.12, 0.19), P(0.19, 0.12, -0.2)], 0.008, m("negro_mate"))


waiting_chair("Room", "back", -0.2, Z0 + 0.32, face=1)
waiting_chair("Room", "back", 0.26, Z0 + 0.32, face=1)
# Caja del secador sobre la segunda silla (foto 1)
box("Room", "back", (0.2, 0.14, 0.12), (0.3, 0.57, Z0 + 0.36), m("secador"), bevel=0.005)
box("Room", "back", (0.12, 0.08, 0.005), (0.3, 0.58, Z0 + 0.42), m("blanco"))
# Columna baja de piedra (foto 1, entre las sillas y la esquina)
box("Room", "back", (0.42, 1.42, 0.26), (0.98, 0.71, Z0 + 0.13), m("pared"), bevel=0.005)
# Perchero (foto perchero-capas.jpg): listón negro con 3 ganchos dobles de bronce; capa de colores a la
# izquierda y dos capas negras con ribete de cuadritos. Cuelgan del gancho, bajan pegadas a la pared y
# caen por encima de la columna baja de piedra.
RX, RY = 0.98, 2.02
box("Room", "back", (0.56, 0.07, 0.022), (RX, RY, Z0 + 0.011), m("madera_negra"), bevel=0.004)
HOOKS = (RX - 0.175, RX, RX + 0.175)  # 3 ganchos, una capa en cada uno, separadas
for hx in HOOKS:
    for dy in (-0.022, 0.022):
        cyl("Room", "back", 0.006, 0.006, (hx, RY + dy, Z0 + 0.025), m("bronce"), axis="z", verts=10)
    box("Room", "back", (0.022, 0.06, 0.004), (hx, RY, Z0 + 0.024), m("bronce"), bevel=0.003)
    tube("Room", "back", [(hx, RY + 0.012, Z0 + 0.026), (hx, RY + 0.016, Z0 + 0.048), (hx, RY + 0.03, Z0 + 0.058), (hx, RY + 0.042, Z0 + 0.056)], 0.0042, m("bronce"))
    tube("Room", "back", [(hx, RY - 0.01, Z0 + 0.026), (hx, RY - 0.03, Z0 + 0.058), (hx, RY - 0.058, Z0 + 0.072), (hx, RY - 0.062, Z0 + 0.088), (hx, RY - 0.045, Z0 + 0.096), (hx, RY - 0.032, Z0 + 0.094)], 0.0048, m("bronce"))
    sphere("Room", "back", 0.007, (hx, RY + 0.042, Z0 + 0.056), m("bronce"))
    sphere("Room", "back", 0.008, (hx, RY - 0.032, Z0 + 0.094), m("bronce"))
CT = 1.42 + 0.012  # encima de la columna baja (alto 1.42, frente en Z0 + 0.26)
LONG = [(RY - 0.058, Z0 + 0.082), (RY - 0.2, Z0 + 0.06), (1.62, Z0 + 0.045), (CT + 0.03, Z0 + 0.04), (CT + 0.004, Z0 + 0.09),
        (CT, Z0 + 0.2), (CT - 0.012, Z0 + 0.268), (CT - 0.07, Z0 + 0.282), (1.1, Z0 + 0.286), (0.86, Z0 + 0.292)]
SHORT = LONG[:7] + [(CT - 0.06, Z0 + 0.279), (1.24, Z0 + 0.283)]
cloth("Room", "back", "capa_colores", HOOKS[0], SHORT, [(0, 0.04), (0.2, 0.15), (1, 0.17)], m("capa_colores"), folds=2.0, amp=0.008)
cloth("Room", "back", "capa_negra_1", HOOKS[1], LONG[:9], [(0, 0.04), (0.2, 0.15), (1, 0.16)], m("capa_ribete"), folds=2.0, amp=0.009, phase=1.1, push=0.004)
cloth("Room", "back", "capa_negra_2", HOOKS[2], LONG, [(0, 0.04), (0.2, 0.16), (1, 0.18)], m("capa_ribete"), folds=2.5, amp=0.01, phase=2.3, push=0.008)
# Letrero de servicios apoyado en el piso (foto 1)
box("Room", "back", (0.36, 0.48, 0.02), (1.3, 0.24, Z0 + 0.12), m("letrero_servicios"), rot=(-0.18, 0, 0), bevel=0.004)

# ================================================================== PARED DE ESPEJOS (fotos 2, 3, 4, 6)
# Esquina del fondo: columna negra y repisas con productos (fotos 1, 2)
box("Room", "station", (0.2, H, 0.2), (X1 - 0.1, H / 2, Z0 + 0.1), m("negro_mate"))
box("Room", "station", (0.36, 0.03, 0.34), (X1 - 0.18, 1.12, Z0 + 0.37), m("negro_mate"))
box("Room", "station", (0.3, 0.32, 0.3), (X1 - 0.17, 1.75, Z0 + 0.36), m("pared"), bevel=0.004)  # nicho de piedra
for i, (k, h) in enumerate((("azul", 0.2), ("blanco", 0.16), ("negro_mate", 0.12), ("verde", 0.1))):
    cyl("Room", "station", 0.032, h, (X1 - 0.16 - (i % 2) * 0.1, 1.135 + h / 2, Z0 + 0.3 + i * 0.07), m(k), verts=12)
cyl("Room", "station", 0.06, 0.2, (X1 - 0.16, 2.01, Z0 + 0.36), m("azul"), verts=16)  # bidón azul (foto 1)

# Caja de herramientas negra rodante con las máquinas (Counter) — foto 6, detallada
CZ, CW = -1.42, 0.76  # centro z y ancho
LD, UD = 0.46, 0.34  # fondo del gabinete inferior y del cofre superior
LX = X1 - LD / 2 - 0.02  # centro x del gabinete inferior
UX = X1 - UD / 2 - 0.02  # el cofre va contra la pared: queda una franja de goma delante
FRONT_L, FRONT_U = LX - LD / 2, UX - UD / 2  # caras frontales (miran a −x)
mn, cr, go = m("metal_negro"), m("cromo"), m("caucho")


def drawer(xf, y0, y1, z0, z1, handle=True):
    """Frente de cajón con bisel y manija cromada larga (como en la foto)."""
    box("Counter", "station", (0.012, y1 - y0 - 0.008, z1 - z0 - 0.01), (xf - 0.006, (y0 + y1) / 2, (z0 + z1) / 2), mn, bevel=0.003)
    if handle:
        box("Counter", "station", (0.018, 0.012, z1 - z0 - 0.07), (xf - 0.016, y1 - 0.022, (z0 + z1) / 2), cr, bevel=0.004)


# Ruedas
for dz in (-CW / 2 + 0.06, CW / 2 - 0.06):
    for dx in (-LD / 2 + 0.06, LD / 2 - 0.06):
        box("Counter", "station", (0.04, 0.03, 0.03), (LX + dx, 0.075, CZ + dz), mn)
        cyl("Counter", "station", 0.032, 0.026, (LX + dx - 0.02, 0.034, CZ + dz), go, axis="z", verts=14)
# Gabinete inferior: 2 cajones y 1 cajón grande abajo; asa lateral; tapa de goma con herramientas
box("Counter", "station", (LD, 0.56, CW), (LX, 0.37, CZ), mn, bevel=0.008)
zL0, zL1 = CZ - CW / 2 + 0.03, CZ + CW / 2 - 0.03
drawer(FRONT_L, 0.53, 0.62, zL0, zL1)
drawer(FRONT_L, 0.44, 0.53, zL0, zL1)
drawer(FRONT_L, 0.1, 0.44, zL0, zL1)
box("Counter", "station", (LD + 0.01, 0.018, CW + 0.01), (LX, 0.657, CZ), go)
tube("Counter", "station", [(LX - 0.1, 0.5, CZ + CW / 2 + 0.005), (LX - 0.1, 0.5, CZ + CW / 2 + 0.05), (LX + 0.1, 0.5, CZ + CW / 2 + 0.05), (LX + 0.1, 0.5, CZ + CW / 2 + 0.005)], 0.008, cr)
# Herramientas sobre la goma (foto 6): navaja, destornillador de mango de madera, estuche negro
box("Counter", "station", (0.03, 0.006, 0.12), (FRONT_L + 0.05, 0.669, CZ - 0.22), cr, rot=(0, 0.4, 0))
box("Counter", "station", (0.025, 0.012, 0.06), (FRONT_L + 0.06, 0.672, CZ - 0.27), m("negro_mate"))
cyl("Counter", "station", 0.014, 0.1, (FRONT_L + 0.06, 0.68, CZ - 0.02), m("madera"), axis="z", verts=10)
cyl("Counter", "station", 0.003, 0.07, (FRONT_L + 0.06, 0.68, CZ - 0.105), cr, axis="z", verts=6)
box("Counter", "station", (0.05, 0.035, 0.17), (FRONT_L + 0.07, 0.685, CZ + 0.14), m("negro_brillo"), bevel=0.015)
# Cofre superior: banda con cerradura, 3 cajones pequeños, 3 cajones anchos
box("Counter", "station", (UD, 0.32, CW - 0.04), (UX, 0.826, CZ), mn, bevel=0.006)
zU0, zU1 = CZ - CW / 2 + 0.04, CZ + CW / 2 - 0.04
third = (zU1 - zU0) / 3
for j in range(3):
    drawer(FRONT_U, 0.93, 0.98, zU0 + third * j, zU0 + third * (j + 1))
drawer(FRONT_U, 0.875, 0.93, zU0, zU1)
drawer(FRONT_U, 0.815, 0.875, zU0, zU1)
drawer(FRONT_U, 0.67, 0.815, zU0, zU1)
box("Counter", "station", (UD + 0.004, 0.075, CW - 0.03), (UX, 1.024, CZ), mn, bevel=0.004)  # banda superior
cyl("Counter", "station", 0.011, 0.012, (FRONT_U - 0.004, 1.03, CZ), cr, axis="x", verts=14)  # cerradura
# Bandeja abierta arriba (paredes finas) y tapa abierta contra la pared con guías de peine
TRAY = 1.062
for sx, sz, px, pz in ((UD, 0.012, UX, CZ - CW / 2 + 0.026), (UD, 0.012, UX, CZ + CW / 2 - 0.026), (0.012, CW - 0.04, FRONT_U + 0.006, CZ)):
    box("Counter", "station", (sx, 0.06, sz), (px, TRAY + 0.03, pz), mn)
box("Counter", "station", (UD - 0.01, 0.006, CW - 0.05), (UX, TRAY + 0.003, CZ), m("negro_mate"))
box("Counter", "station", (0.025, 0.4, CW - 0.03), (X1 - 0.035, TRAY + 0.2, CZ), mn, bevel=0.006)
for k in range(6):  # guías de peine negras sobre el borde de la tapa
    zg = CZ - 0.24 + k * 0.095
    for t in range(5):
        box("Counter", "station", (0.012, 0.05, 0.004), (X1 - 0.035, TRAY + 0.42, zg + t * 0.011), m("negro_mate"))
    box("Counter", "station", (0.016, 0.012, 0.06), (X1 - 0.035, TRAY + 0.398, zg + 0.022), m("negro_mate"))
tube("Counter", "station", [(FRONT_U + 0.02, TRAY + 0.06, CZ + CW / 2 - 0.03), (X1 - 0.05, TRAY + 0.3, CZ + CW / 2 - 0.03)], 0.005, cr)  # brazo de la tapa

# Máquinas de la foto 6, modeladas una por una: base de carga, cuerpo con la cara recortada de la foto
# (solo el cuerpo, sin fondo), cabezal 3D con cuchilla y dientes, o lámina para los shavers.
S6 = 0.000787  # metros por píxel (la bandeja interior mide ≈ 915 px = 0.72 m)
FLOOR6 = TRAY + 0.006  # piso de la bandeja (y = 800 px en la foto)


def zpx(x):
    return CZ - 0.36 + (x - 200) * S6


def ypx(y):
    return FLOOR6 + (800 - y) * S6


def face(name, xf, l, t, w, h):
    """Plano frontal (mira a −x) con la textura recortada [l, t, w, h] de la foto 6."""
    z0, z1, y0, y1 = zpx(l), zpx(l + w), ypx(t + h), ypx(t)
    quad("Counter", "station", name, [(xf, y0, z0), (xf, y0, z1), (xf, y1, z1), (xf, y1, z0)], mat("tex_" + name, tex=name + ".jpg", rough=0.3, coat=0.5))


def dock(xc, l, w, top_px, depth=0.075, label=None):
    """Base de carga negra brillante (de la bandeja hasta top_px)."""
    zc, wz, hy = zpx(l + w / 2), w * S6, FLOOR6 and (800 - top_px) * S6
    box("Counter", "station", (depth, hy, wz), (xc, FLOOR6 + hy / 2, zc), m("negro_brillo"), bevel=0.008)
    cyl("Counter", "station", 0.004, 0.004, (xc - depth / 2 - 0.001, FLOOR6 + hy * 0.5, zc), mat("led_carga", "#ffffff", emit="#ff4040", estr=3), axis="x", verts=8)


def clipper(name, xf, body, blade, body_mat, blade_mat="cromo", depth=0.036, teeth=True):
    """body/blade = [izq, arriba, ancho, alto] en px. Cuerpo redondeado + cara + cuchilla + dientes."""
    l, t, w, h = body
    zc = zpx(l + w / 2)
    box("Counter", "station", (depth, h * S6 + 0.006, w * S6 + 0.004), (xf + depth / 2, (ypx(t) + ypx(t + h)) / 2, zc), m(body_mat), bevel=0.012, seg=4)
    face(name, xf - 0.0005, l, t, w, h)
    bl, bt, bw, bh = blade
    bz, by = zpx(bl + bw / 2), (ypx(bt) + ypx(bt + bh)) / 2
    box("Counter", "station", (depth * 0.6, bh * S6, bw * S6), (xf + depth * 0.45, by, bz), m(blade_mat), bevel=0.002)
    if teeth:
        n = max(8, int(bw / 4))
        for k in range(n):
            box("Counter", "station", (0.004, 0.006, bw * S6 / n * 0.5), (xf + depth * 0.25, ypx(bt) + 0.003, zpx(bl) + (k + 0.5) * bw * S6 / n), m("negro_mate"))


XR_FRONT, XR_MID, XR_ROW, XR_BACK = X1 - 0.33, X1 - 0.27, X1 - 0.21, X1 - 0.16
# Fila de atrás: máquina azul (2) y negra con cuchilla azul (4), en sus bases
dock(XR_BACK + 0.02, 285, 70, 735)
clipper("maq-2-azul", XR_BACK, [290, 563, 50, 172], [286, 545, 58, 14], "azul", blade_mat="azul")
dock(XR_BACK + 0.02, 405, 70, 735)
clipper("maq-4-negra", XR_BACK, [411, 548, 50, 187], [410, 530, 62, 16], "negro_brillo", blade_mat="azul")
# Fila del medio: trimmer y clipper negros con dorado (5, 6), dos lima "Compact" (7, 8) y la Kemei amarilla (9)
for name, body, blade, mt, dl, dw, dtop in (
    ("maq-5-trimmer-oro", [552, 563, 40, 167], [545, 545, 52, 12], "negro_brillo", 535, 70, 735),
    ("maq-6-clipper-oro", [652, 548, 46, 182], [645, 530, 56, 14], "negro_brillo", 630, 80, 735),
    ("maq-7-compact-trimmer", [762, 558, 48, 178], [768, 540, 42, 12], "lima", 745, 75, 735),
    ("maq-8-compact-clipper", [872, 548, 54, 190], [870, 535, 56, 12], "lima", 855, 80, 770),
    ("maq-9-kemei", [940, 563, 64, 156], [945, 530, 54, 30], "amarillo", 930, 75, 760),
):
    dock(XR_ROW + 0.025, dl, dw, dtop)
    clipper(name, XR_ROW, body, blade, mt, blade_mat="dorado" if name == "maq-9-kemei" else "cromo")
# Palanca lateral del clipper 6 y botón verde del Compact 8
box("Counter", "station", (0.012, 0.05, 0.012), (XR_ROW + 0.01, ypx(585), zpx(640)), m("negro_brillo"), bevel=0.004)
box("Counter", "station", (0.014, 0.014, 0.012), (XR_ROW + 0.01, ypx(615), zpx(866)), m("verde"), bevel=0.004)
# Shaver WMARK (3): cuerpo negro, lámina dorada doble arriba, mango hacia la base
clipper("maq-3-wmark-shaver", XR_MID, [379, 618, 72, 98], [368, 590, 94, 28], "negro_brillo", blade_mat="dorado", depth=0.045, teeth=False)
box("Counter", "station", (0.04, (800 - 716) * S6, 0.045), (XR_MID + 0.022, (ypx(716) + FLOOR6) / 2, zpx(415)), m("negro_brillo"), bevel=0.012)
for dz in (-0.017, 0.017):
    cyl("Counter", "station", 0.011, 90 * S6, (XR_MID + 0.022, ypx(604), zpx(415) + dz), m("dorado"), axis="z", verts=14)
# Shaver azul (1), adelante: costados azules, cara con ventana "X", lámina plateada
clipper("maq-1-shaver-azul", XR_FRONT, [228, 674, 90, 126], [232, 650, 82, 24], "azul", blade_mat="cromo", depth=0.05, teeth=False)
for dz in (-0.015, 0.015):
    cyl("Counter", "station", 0.011, 78 * S6, (XR_FRONT + 0.025, ypx(662), zpx(273) + dz), m("cromo"), axis="z", verts=14)
# Accesorios: brocha (mango + cerdas), estuche estampado, cepillo morado, aceite
cyl("Counter", "station", 0.02, 0.09, (XR_FRONT + 0.03, ypx(760), zpx(470)), mat("cerdas", "#7a5a3c", rough=0.95), r2=0.006, verts=14, rot=(0.5, 0, 0))
face("acc-brocha", XR_FRONT - 0.002, 442, 698, 58, 98)
box("Counter", "station", (0.05, 55 * S6, 115 * S6), (XR_FRONT + 0.03, ypx(767), zpx(572)), m("negro_mate"), bevel=0.012)
face("acc-estuche", XR_FRONT + 0.004, 515, 740, 115, 55)
box("Counter", "station", (0.04, 30 * S6, 80 * S6), (XR_FRONT + 0.03, ypx(780), zpx(735)), mat("morado_claro", "#b9a3e0", rough=0.5), bevel=0.01)
face("acc-peine-morado", XR_FRONT + 0.009, 692, 738, 86, 54)
cyl("Counter", "station", 0.022, 0.075, (XR_MID, FLOOR6 + 0.06, zpx(262)), m("blanco"), verts=14)  # aceite
cyl("Counter", "station", 0.023, 0.025, (XR_MID, FLOOR6 + 0.03, zpx(262)), m("azul"), verts=14)
cyl("Counter", "station", 0.008, 0.03, (XR_MID, FLOOR6 + 0.113, zpx(262)), m("blanco"), r2=0.002, verts=8)

# Regleta blanca con enchufes y toalla negra en el costado izquierdo (foto 6); peine en el derecho
box("Room", "station", (0.08, 0.2, 0.04), (X1 - 0.3, 0.86, CZ - CW / 2 - 0.022), m("blanco"), bevel=0.006)
for k in range(3):
    box("Room", "station", (0.03, 0.03, 0.03), (X1 - 0.3, 0.8 + k * 0.06, CZ - CW / 2 - 0.05), m("negro_mate"))
box("Room", "station", (0.3, 0.42, 0.04), (LX - 0.02, 0.4, CZ - CW / 2 - 0.022), m("capa"), rot=(0.08, 0, 0), bevel=0.02)
box("Room", "station", (0.02, 0.18, 0.006), (LX - 0.1, 0.62, CZ + CW / 2 + 0.006), m("negro_mate"))
tube("Room", "station", [(X1 - 0.3, 0.98, CZ - CW / 2 - 0.03), (X1 - 0.15, 1.05, CZ - CW / 2 - 0.02), (X1 - 0.13, TRAY + 0.02, CZ - CW / 2 + 0.05)], 0.004, m("negro_mate"))  # cable del cargador

# Repisa negra de productos sobre la caja (foto 6): Nishman, vasos, sprays, frascos
SHELF_Y = 1.62
box("Room", "station", (0.24, 0.02, 1.1), (X1 - 0.12, SHELF_Y, CZ + 0.02), m("negro_mate"))
for zb in (CZ - 0.45, CZ + 0.45):
    tube("Room", "station", [(X1 - 0.01, SHELF_Y - 0.15, zb), (X1 - 0.2, SHELF_Y - 0.01, zb)], 0.006, m("negro_mate"))
products = [("azul_claro", 0.065, 0.075, "lata"), ("azul", 0.05, 0.02, "tapa"), ("vidrio", 0.035, 0.12, "vaso"),
            ("amarillo", 0.03, 0.2, "s"), ("negro_mate", 0.035, 0.18, "s"), ("blanco", 0.035, 0.22, "s"),
            ("morado", 0.04, 0.2, "s"), ("negro_mate", 0.04, 0.16, "s"), ("blanco", 0.045, 0.24, "s"),
            ("naranja", 0.04, 0.2, "s"), ("azul", 0.035, 0.22, "s")]
z = CZ - 0.5
for k, r, h, kind in products:
    if kind == "tapa":
        cyl("Room", "station", r + 0.017, h, (X1 - 0.12, SHELF_Y + 0.085, z - 0.075), m(k), verts=20)
        continue
    cyl("Room", "station", r, h, (X1 - 0.12, SHELF_Y + 0.01 + h / 2, z + r), m(k), verts=18)
    if kind == "s":
        cyl("Room", "station", r * 0.45, 0.04, (X1 - 0.12, SHELF_Y + 0.01 + h + 0.02, z + r), m("blanco" if k != "blanco" else "negro_mate"), verts=10)
    z += 2 * r + 0.016
# Parlante pequeño en el piso de la esquina del fondo (foto 4)
box("Room", "station", (0.2, 0.3, 0.2), (X1 - 0.45, 0.15, Z0 + 0.4), m("parlante"), bevel=0.012)
cyl("Room", "station", 0.05, 0.006, (X1 - 0.551, 0.13, Z0 + 0.4), m("negro_brillo"), axis="x", verts=16)

# Reloj "The Barber Shop" (foto reloj.jpg): caja negra brillante con bisel redondo y esfera negra con números
# dorados y el emblema vintage. Las agujas son 3D en la web (src/components/room/Clock.tsx) y marcan la hora real.
CLY, CLZ, CLR = 2.12, Z0 + 0.75, 0.16
cyl("Clock", "station", CLR, 0.03, (X1 - 0.015, CLY, CLZ), m("negro_brillo"), axis="x", verts=64, bevel=0.006)
torus("Clock", "station", CLR - 0.004, 0.0075, (X1 - 0.031, CLY, CLZ), m("negro_brillo"), axis="x")
disc_x("Clock", "station", "esfera_reloj", X1 - 0.0305, CLY, CLZ, CLR - 0.008, m("reloj"))
# Espejo largo sin marco (foto 3) + espejo angosto (foto 4)
MIR1 = (-1.02, 0.7, 0.72, 1.85)  # z0, z1, y0, y1
MIR2 = (1.52, 1.98, 0.95, 1.5)  # apaisado, a media altura (foto 4)
for name, (za, zb, ya, yb) in (("espejo_largo", MIR1), ("espejo_angosto", MIR2)):
    box("Room", "station", (0.008, yb - ya + 0.008, zb - za + 0.008), (X1 - 0.006, (ya + yb) / 2, (za + zb) / 2), m("negro_brillo"))
    on_station("Mirror", name, (za + zb) / 2, (ya + yb) / 2, zb - za, yb - ya, m("espejo"), off=0.0115)
AC = (-0.6, 0.35, 2.12, 2.42)  # z0, z1, y0, y1 — split blanco de pared (fotos 2, 3, 4)
ACX, ACD = X1 - 0.115, 0.23
acz, acy, acw, ach = (AC[0] + AC[1]) / 2, (AC[2] + AC[3]) / 2, AC[1] - AC[0], AC[3] - AC[2]
box("Room", "station", (ACD, ach, acw), (ACX, acy, acz), m("blanco"), bevel=0.05, seg=5)  # cuerpo redondeado
box("Room", "station", (0.006, ach * 0.62, acw - 0.06), (ACX - ACD / 2 - 0.001, acy + 0.03, acz), mat("frente_ac", "#f6f6f3", rough=0.25, coat=0.4), bevel=0.003)  # panel frontal brillante
box("Room", "station", (0.004, 0.004, acw - 0.08), (ACX - ACD / 2 - 0.004, acy - 0.045, acz), mat("linea_ac", "#c9c9c4", rough=0.5))
for k in range(16):  # rejilla superior
    box("Room", "station", (ACD - 0.07, 0.006, 0.012), (ACX + 0.01, AC[3] - 0.002, AC[0] + 0.08 + k * (acw - 0.16) / 15), mat("rejilla_ac", "#9b9b97", rough=0.6))
box("Room", "station", (0.05, 0.035, acw - 0.1), (ACX - ACD / 2 + 0.04, AC[2] + 0.02, acz), m("negro_mate"))  # salida de aire
box("Room", "station", (0.08, 0.008, acw - 0.1), (ACX - ACD / 2 - 0.005, AC[2] + 0.005, acz), m("blanco"), rot=(0, 0, 0.35), bevel=0.003)  # aleta
on_station("Room", "ac_display", AC[1] - 0.13, acy + 0.02, 0.07, 0.035, mat("ac_display_tex", tex="ac-display.png", rough=0.3, emit="#7fb6e0", estr=0.6), x=ACX - ACD / 2 - 0.006)
box("Room", "station", (0.003, 0.012, 0.05), (ACX - ACD / 2 - 0.005, acy + 0.07, AC[0] + 0.12), mat("marca_ac", "#a9a9a4", rough=0.5))
tube("Room", "station", [(X1 - 0.03, acy, AC[1] - 0.02), (X1 - 0.02, acy + 0.02, AC[1] + 0.12), (X1 - 0.02, H - 0.05, AC[1] + 0.5), (X1 - 0.02, H - 0.05, Z1 - 0.1)], 0.009, m("negro_mate"))  # cable del aire (foto 4)
# Doble lámpara fluorescente blanca bajo el aire (fotos 2, 3)
for i, y in enumerate((1.97, 2.055)):
    box("Room", "station", (0.075, 0.06, 1.25), (X1 - 0.05 - i * 0.03, y, -0.18), m("blanco"), bevel=0.02)
    cyl("Lights", "station", 0.016, 1.2, (X1 - 0.07 - i * 0.03, y - 0.03, -0.18), m("led"), axis="z", verts=10)
# Columna saliente de piedra con la lista de precios (afiche rígido negro y dorado, foto lista-precios-salmo.jpg),
# a la derecha el estandarte "JB Barber · Salmo 91" colgado de una varilla, debajo la repisa metálica con
# los frascos de dulces y el paquete de vasos, y el QR "Paga aquí" bajo el televisor.
PZ0, PZ1 = 0.78, 1.08
box("Room", "station", (0.2, H, PZ1 - PZ0), (X1 - 0.1, H / 2, (PZ0 + PZ1) / 2), m("pared"), bevel=0.004)
PXF, PC = X1 - 0.2, (PZ0 + PZ1) / 2  # cara de la columna (mira a −x)
PW, PH, PY = 0.27, 0.367, 1.46
box("Wall_Gallery", "station", (0.006, PH, PW), (PXF - 0.003, PY, PC), m("negro_brillo"), bevel=0.0015)
quad("Wall_Gallery", "station", "lista_precios", [(PXF - 0.0062, PY - PH / 2, PC - PW / 2), (PXF - 0.0062, PY - PH / 2, PC + PW / 2), (PXF - 0.0062, PY + PH / 2, PC + PW / 2), (PXF - 0.0062, PY + PH / 2, PC - PW / 2)], m("lista-precios"))
for dz in (-PW / 2 + 0.012, PW / 2 - 0.012):  # tornillos de las esquinas de arriba
    cyl("Wall_Gallery", "station", 0.004, 0.004, (PXF - 0.0075, PY + PH / 2 - 0.012, PC + dz), m("cromo"), axis="x", verts=10)
# Toma doble blanca abajo a la izquierda del afiche
box("Room", "station", (0.012, 0.075, 0.12), (PXF - 0.006, 1.03, PZ0 + 0.08), m("blanco"), bevel=0.003)
for dz in (-0.03, 0.03):
    box("Room", "station", (0.004, 0.026, 0.026), (PXF - 0.013, 1.03, PZ0 + 0.08 + dz), mat("toma", "#d9d8d2", rough=0.5))
    box("Room", "station", (0.002, 0.008, 0.003), (PXF - 0.0155, 1.035, PZ0 + 0.076 + dz), m("negro_mate"))
    box("Room", "station", (0.002, 0.008, 0.003), (PXF - 0.0155, 1.035, PZ0 + 0.084 + dz), m("negro_mate"))
# Estandarte Salmo 91: varilla blanca con tapas azules, cordón azul a un clavo, hoja con la punta despegada
BZ, BW, BH, BTOP = 1.205, 0.22, 0.3, 1.88
sheet_station("Wall_Gallery", "salmo_91", BZ, BTOP - BH / 2, BW, BH, m("salmo"), X1 - 0.014, curl=0.02)
cyl("Wall_Gallery", "station", 0.0065, BW + 0.035, (X1 - 0.016, BTOP + 0.004, BZ), m("blanco"), axis="z", verts=12)
for s_ in (-1, 1):
    cyl("Wall_Gallery", "station", 0.0085, 0.016, (X1 - 0.016, BTOP + 0.004, BZ + s_ * (BW / 2 + 0.024)), m("azul"), axis="z", verts=12)
tube("Wall_Gallery", "station", [(X1 - 0.016, BTOP + 0.01, BZ - BW / 2 - 0.01), (X1 - 0.012, BTOP + 0.075, BZ), (X1 - 0.016, BTOP + 0.01, BZ + BW / 2 + 0.01)], 0.0018, m("azul"))
cyl("Wall_Gallery", "station", 0.003, 0.02, (X1 - 0.01, BTOP + 0.075, BZ), m("cromo"), axis="x", verts=8)
on_station("Wall_Gallery", "qr", 1.52, 1.68, 0.16, 0.16, m("qr-paga"))
# Repisa de acero con soportes en L
SHY, SHZ0, SHZ1, SHD = 1.37, 1.1, 1.48, 0.15
box("Room", "station", (SHD, 0.012, SHZ1 - SHZ0), (X1 - SHD / 2, SHY, (SHZ0 + SHZ1) / 2), m("acero"), bevel=0.002)
box("Room", "station", (0.004, 0.024, SHZ1 - SHZ0), (X1 - SHD + 0.002, SHY - 0.012, (SHZ0 + SHZ1) / 2), m("acero"))
for zb in (SHZ0 + 0.07, SHZ1 - 0.07):
    box("Room", "station", (0.11, 0.01, 0.022), (X1 - 0.055, SHY - 0.012, zb), m("acero"))
    box("Room", "station", (0.008, 0.09, 0.022), (X1 - 0.004, SHY - 0.05, zb), m("acero"))
# Frascos herméticos de vidrio con dulces (Big Ben y Choco Break), empaque rojo y gancho metálico
FY = SHY + 0.006
for zc, candy in ((SHZ0 + 0.075, "dulces_bigben"), (SHZ0 + 0.2, "dulces_choco")):
    fx = X1 - 0.075
    cyl("Room", "station", 0.05, 0.12, (fx, FY + 0.062, zc), m(candy), verts=24)
    cyl("Glass", "station", 0.056, 0.15, (fx, FY + 0.075, zc), m("vidrio_frasco"), verts=32, bevel=0.012)
    cyl("Glass", "station", 0.052, 0.028, (fx, FY + 0.164, zc), m("vidrio_frasco"), verts=32, bevel=0.01)
    torus("Room", "station", 0.051, 0.004, (fx, FY + 0.151, zc), m("caucho_rojo"))
    box("Room", "station", (0.006, 0.05, 0.022), (fx - 0.058, FY + 0.145, zc), m("cromo"), bevel=0.002)
    tube("Room", "station", [(fx - 0.06, FY + 0.17, zc - 0.009), (fx - 0.03, FY + 0.18, zc - 0.009)], 0.0018, m("cromo"))
    tube("Room", "station", [(fx - 0.06, FY + 0.17, zc + 0.009), (fx - 0.03, FY + 0.18, zc + 0.009)], 0.0018, m("cromo"))
# Paquete de vasos plásticos (50 unidades)
cyl("Room", "station", 0.034, 0.2, (X1 - 0.07, FY + 0.1, SHZ1 - 0.05), m("blanco"), r2=0.03, verts=18)
cyl("Glass", "station", 0.04, 0.22, (X1 - 0.07, FY + 0.11, SHZ1 - 0.05), m("vidrio_frasco"), verts=18)
# Televisor plano grande, alto, en la esquina con la calle (fotos 3, 4)
TVZ, TVY, TVW, TVH = 1.8, 2.04, 0.92, 0.53
box("TV", "station", (0.05, TVH + 0.02, TVW + 0.02), (X1 - 0.075, TVY, TVZ), m("tv"), bevel=0.006)
box("TV", "station", (0.05, 0.14, 0.24), (X1 - 0.025, TVY, TVZ), m("negro_mate"))
quad("TV_Screen", "station", "TV_Screen", [(X1 - 0.101, TVY - TVH / 2, TVZ - TVW / 2), (X1 - 0.101, TVY - TVH / 2, TVZ + TVW / 2), (X1 - 0.101, TVY + TVH / 2, TVZ + TVW / 2), (X1 - 0.101, TVY + TVH / 2, TVZ - TVW / 2)], m("pantalla"))
# Mueble negro con botella de agua y parlante alto detrás; papelera de pedal (fotos 3, 4)
box("Room", "station", (0.44, 0.44, 0.44), (X1 - 0.24, 0.22, 1.98), m("negro_mate"), bevel=0.01)
box("Room", "station", (0.28, 0.6, 0.28), (X1 - 0.16, 0.74, 2.1), m("parlante"), bevel=0.02)
cyl("Room", "station", 0.08, 0.01, (X1 - 0.301, 0.66, 2.1), m("negro_brillo"), axis="x", verts=20)
cyl("Room", "station", 0.035, 0.2, (X1 - 0.36, 0.54, 1.9), mat("botella_agua", "#bfd9e6", rough=0.1), verts=16)
cyl("Room", "station", 0.02, 0.025, (X1 - 0.36, 0.653, 1.9), m("verde"), verts=10)
box("Room", "station", (0.3, 0.46, 0.26), (X1 - 0.2, 0.23, 1.45), m("negro_mate"), bevel=0.03)
box("Room", "station", (0.32, 0.04, 0.28), (X1 - 0.2, 0.48, 1.45), m("negro_brillo"), bevel=0.015)
# Banco alto negro junto al mueble (foto 4)
cyl("Room", None, 0.16, 0.08, (X1 - 0.62, 0.72, 1.55), m("negro_brillo"), verts=24, bevel=0.02)
cyl("Room", None, 0.025, 0.66, (X1 - 0.62, 0.36, 1.55), m("cromo"), verts=12)
cyl("Room", None, 0.2, 0.025, (X1 - 0.62, 0.013, 1.55), m("negro_brillo"), verts=24)
torus("Room", None, 0.13, 0.008, (X1 - 0.62, 0.35, 1.55), m("cromo"))
# Taburete de asiento marmoleado (foto 4)
TBX, TBZ = 0.75, 1.35
box("Room", None, (0.34, 0.04, 0.34), (TBX, 0.5, TBZ), m("marmol"), bevel=0.01)
for dx, dz in ((-0.14, -0.14), (0.14, -0.14), (-0.14, 0.14), (0.14, 0.14)):
    tube("Room", None, [(TBX + dx, 0.48, TBZ + dz), (TBX + dx * 1.25, 0, TBZ + dz * 1.25)], 0.011, m("negro_mate"))

# ================================================================== PARED DEL SOFÁ (fotos 1, 2, 3)
# Listón de madera clara a ras de piso (fotos 1, 2)
box("Room", "sofa", (0.025, 0.07, D), (X0 + 0.013, 0.035, 0), m("madera"))
# Sofá modular de dos cuerpos, sin brazos, terciopelo negro y patas cromadas
SX = X0 + 0.43
for zc in (-1.38, -0.24):
    L = 1.12
    box("Room", None, (0.82, 0.24, L), (SX, 0.18, zc), m("tela"), bevel=0.03)
    for dz in (-L / 4, L / 4):  # dos cojines de asiento por cuerpo (foto 4)
        box("Room", None, (0.58, 0.14, L / 2 - 0.02), (SX + 0.1, 0.36, zc + dz), m("tela"), bevel=0.06, seg=4)
    box("Room", None, (0.22, 0.42, L - 0.02), (SX - 0.29, 0.53, zc), m("tela"), rot=(0, 0, -0.08), bevel=0.07, seg=4)
    for dz in (-L / 2 + 0.06, L / 2 - 0.06):
        for dx in (-0.34, 0.34):
            cyl("Room", None, 0.018, 0.06, (SX + dx, 0.03, zc + dz), m("cromo"), verts=12)
# Cojín de hojas gris/blanco en el extremo del fondo y cojín negro en el otro cuerpo (foto 1)
box("Room", None, (0.13, 0.4, 0.42), (SX - 0.12, 0.6, -1.7), m("cojin"), rot=(0, 0.25, -0.2), bevel=0.07, seg=4)
sphere("Room", None, 0.2, (SX - 0.05, 0.55, -0.25), m("tela"), scale=(0.55, 1, 1))  # cojín negro redondo (foto 4)
box("Room", None, (0.18, 0.12, 0.24), (SX - 0.3, 0.8, -1.82), m("tela"), bevel=0.04)  # cabecera suelta
# Letrero circular JB (foto 5) sobre el sofá
SZ, SY, SR = -0.78, 1.66, 0.39
cyl("Room", "sofa", SR + 0.005, 0.022, (X0 + 0.012, SY, SZ), m("negro_mate"), axis="x", verts=64)
quad("Room", "sofa", "letrero_logo", [(X0 + 0.025, SY - SR, SZ + SR), (X0 + 0.025, SY - SR, SZ - SR), (X0 + 0.025, SY + SR, SZ - SR), (X0 + 0.025, SY + SR, SZ + SR)], m("logo"))
# Repisa con caja navideña y arbolito (fotos 1, 2, 3)
box("Room", "sofa", (0.2, 0.025, 0.45), (X0 + 0.1, 1.88, -1.62), m("negro_mate"))
box("Room", "sofa", (0.09, 0.32, 0.2), (X0 + 0.07, 2.05, -1.72), m("caja_navidad"), bevel=0.004)
cyl("Room", "sofa", 0.1, 0.32, (X0 + 0.11, 2.05, -1.5), m("pino"), r2=0.01, verts=12)
for i in range(6):
    a = i * 2.1
    sphere("Room", "sofa", 0.014, (X0 + 0.11 + math.cos(a) * 0.06, 1.95 + i * 0.03, -1.5 + math.sin(a) * 0.06), m("rojo"))

# ================================================================== PARED DE LA CALLE (foto 3)
# Ventana de aluminio blanco con reja negra de volutas y vista nocturna (foto 3)
WX0, WX1, WY0, WY1 = 0.05, 1.27, 0.95, 2.02
on_front("Window", "vista", (WX0 + WX1) / 2, (WY0 + WY1) / 2, WX1 - WX0, WY1 - WY0, m("ventana"), off=0.02)
for sx, sy, px, py in ((WX1 - WX0 + 0.08, 0.06, (WX0 + WX1) / 2, WY0 - 0.01), (WX1 - WX0 + 0.08, 0.06, (WX0 + WX1) / 2, WY1 + 0.01),
                       (0.06, WY1 - WY0, WX0 - 0.01, (WY0 + WY1) / 2), (0.06, WY1 - WY0, WX1 + 0.01, (WY0 + WY1) / 2),
                       (0.05, WY1 - WY0, (WX0 + WX1) / 2, (WY0 + WY1) / 2)):
    box("Room", "front", (sx, sy, 0.08), (px, py, Z1 - 0.04), m("aluminio"), bevel=0.004)
for i in range(11):
    x = WX0 + 0.06 + i * (WX1 - WX0 - 0.12) / 10
    tube("Room", "front", [(x, WY0 + 0.02, Z1 - 0.1), (x, WY1 - 0.02, Z1 - 0.1)], 0.007, m("negro_mate"))
for y in (WY0 + 0.12, WY1 - 0.12):
    tube("Room", "front", [(WX0 + 0.03, y, Z1 - 0.1), (WX1 - 0.03, y, Z1 - 0.1)], 0.007, m("negro_mate"))
for i in range(5):  # volutas de la reja
    cx = WX0 + 0.15 + i * (WX1 - WX0 - 0.3) / 4
    pts = [(cx + 0.06 * math.cos(t / 10 * math.tau) * (1 - t / 14), WY0 + 0.45 + 0.06 * math.sin(t / 10 * math.tau) * (1 - t / 14), Z1 - 0.1) for t in range(14)]
    tube("Room", "front", pts, 0.005, m("negro_mate"))
waiting_chair("Room", "front", 0.68, Z1 - 0.32, face=-1)
# Poste de barbero (foto 3), arriba entre la ventana y la puerta
PX = -0.28
cyl("Room", "front", 0.06, 0.42, (PX, 1.95, Z1 - 0.13), m("poste"), verts=28)
sphere("Room", "front", 0.068, (PX, 2.19, Z1 - 0.13), m("negro_brillo"), scale=(1, 0.7, 1))
cyl("Room", "front", 0.075, 0.05, (PX, 1.72, Z1 - 0.13), m("negro_brillo"), verts=24)
cyl("Room", "front", 0.075, 0.05, (PX, 2.165, Z1 - 0.13), m("negro_brillo"), verts=24)
box("Room", "front", (0.05, 0.05, 0.1), (PX, 1.95, Z1 - 0.05), m("cromo"))
# Puerta de entrada: marco de aluminio blanco, vidrio esmerilado arriba y vidrio oscuro abajo
EX0, EX1, EH = -1.45, -0.6, 2.1
for sx, sy, px, py in ((EX1 - EX0, 0.07, (EX0 + EX1) / 2, EH - 0.035), (0.07, EH, EX0 + 0.035, EH / 2), (0.07, EH, EX1 - 0.035, EH / 2),
                       (EX1 - EX0, 0.1, (EX0 + EX1) / 2, 1.08), (EX1 - EX0, 0.06, (EX0 + EX1) / 2, 0.03)):
    box("Entrance", "front", (sx, sy, 0.07), (px, py, Z1 - 0.035), m("aluminio"), bevel=0.004)
on_front("Entrance", "vidrio_alto", (EX0 + EX1) / 2, 1.585, EX1 - EX0 - 0.12, 0.91, m("vidrio_puerta"), off=0.03)
on_front("Entrance", "vidrio_bajo", (EX0 + EX1) / 2, 0.555, EX1 - EX0 - 0.12, 0.95, m("negro_brillo"), off=0.03)
box("Entrance", "front", (0.025, 0.2, 0.04), (EX1 - 0.13, 1.08, Z1 - 0.1), m("cromo"), bevel=0.008)

# ================================================================== TECHO (luces, se ven en el diorama sin techo)
def hexagon(cx, cz, s, y=H - 0.02):
    pts = [(cx + s * math.cos(math.radians(60 * i)), y, cz + s * math.sin(math.radians(60 * i))) for i in range(7)]
    for a, b in zip(pts, pts[1:]):
        tube("Lights", "ceiling", [a, b], 0.018, m("led"))


HS = 0.4  # panal hexagonal de LED (fotos 1, 4)
for cx, cz in ((-0.55, 0.5), (0.05, 0.85), (0.05, 0.16), (-0.55, 1.19), (0.65, 0.5), (-1.15, 0.85)):
    hexagon(cx, cz, HS)
tube("Lights", "ceiling", [(X0 + 0.2, H - 0.03, 1.95), (X1 - 0.2, H - 0.03, 1.95)], 0.022, m("led"))  # tubo frontal (foto 3)

# Luces de hadas en guirnaldas por lo alto de las paredes
def garland(a, b, sag, n, wall):
    a, b = Vector(a), Vector(b)
    pts = []
    for i in range(n + 1):
        t = i / n
        p = a.lerp(b, t)
        p.y -= sag * 4 * t * (1 - t)
        pts.append(p)
        sphere("FairyLights", wall, 0.011, tuple(p), m("hada"))
    tube("Room", wall, [tuple(p) for p in pts], 0.002, m("negro_mate"))


for z0, z1 in ((-2.2, -1.1), (-1.1, 0.0), (0.0, 1.1), (1.1, 2.2)):
    garland((X1 - 0.03, 2.32, z0), (X1 - 0.03, 2.32, z1), 0.16, 14, "station")
    garland((X0 + 0.03, 2.3, z0), (X0 + 0.03, 2.3, z1), 0.18, 14, "sofa")
for x0, x1 in ((-1.5, -0.5), (-0.5, 0.5), (0.5, 1.5)):
    garland((x0, 2.32, Z0 + 0.03), (x1, 2.32, Z0 + 0.03), 0.18, 14, "back")
garland((-0.45, 2.3, Z0 + 0.03), (-0.45, 1.3, Z0 + 0.03), 0.02, 12, "back")  # hilo que baja junto a la puerta

# ================================================================== SILLA DE BARBERO (Chair) — fotos 1, 2, 3, 4
CHX, CHZ = 0.42, -0.42  # mira hacia el espejo largo (+x)
# Tapete antifatiga en media luna, lado recto hacia la pared de espejos
me = bpy.data.meshes.new("tapete")
bm = bmesh.new()
segs, R = 32, 0.82
top = [bm.verts.new(T(CHX + 0.4 - R * math.sin(i / segs * math.pi), 0.014, CHZ + R * math.cos(i / segs * math.pi))) for i in range(segs + 1)]
bot = [bm.verts.new(T(v.co.x, -0.001, -v.co.y)) for v in top]
for v, b in zip(top, bot):
    b.co = Vector((v.co.x, v.co.y, 0.0))
bm.faces.new(top[::-1])
for i in range(segs):
    bm.faces.new((top[i], top[i + 1], bot[i + 1], bot[i]))
bm.faces.new((top[segs], top[0], bot[0], bot[segs]))
uvl = bm.loops.layers.uv.new("UVMap")
for f in bm.faces:
    for loop in f.loops:
        loop[uvl].uv = (loop.vert.co.x, loop.vert.co.y)
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("tapete", me)
scene.collection.objects.link(o)
finish(o, m("caucho"), "Room", None)

cyl("Chair", None, 0.31, 0.04, (CHX, 0.034, CHZ), m("negro_brillo"), verts=40, bevel=0.012)
cyl("Chair", None, 0.12, 0.08, (CHX, 0.09, CHZ), m("negro_brillo"), r2=0.07, verts=24)
cyl("Chair", None, 0.05, 0.28, (CHX, 0.27, CHZ), m("cromo"), verts=20)
torus("Chair", None, 0.06, 0.008, (CHX, 0.2, CHZ), m("cromo"))
box("Chair", None, (0.48, 0.09, 0.46), (CHX, 0.44, CHZ), m("metal_negro"), bevel=0.01)
box("Chair", None, (0.56, 0.13, 0.56), (CHX + 0.03, 0.55, CHZ), m("capitoneado"), bevel=0.05, seg=4)
box("Chair", None, (0.12, 0.82, 0.56), (CHX - 0.27, 1.0, CHZ), m("capitoneado"), rot=(0, 0, 0.12), bevel=0.05, seg=4)
box("Chair", None, (0.09, 0.07, 0.5), (CHX - 0.25, 0.58, CHZ), m("metal_negro"))
box("Chair", None, (0.1, 0.17, 0.3), (CHX - 0.35, 1.5, CHZ), m("capitoneado"), rot=(0, 0, 0.12), bevel=0.04, seg=4)
for side in (-1, 1):
    zz = CHZ + side * 0.315
    box("Chair", None, (0.46, 0.065, 0.075), (CHX + 0.03, 0.81, zz), m("cuero"), bevel=0.03, seg=4)
    box("Chair", None, (0.085, 0.07, 0.08), (CHX + 0.29, 0.81, zz), m("cromo"), bevel=0.012)
    box("Chair", None, (0.05, 0.22, 0.035), (CHX - 0.12, 0.68, zz), m("metal_negro"), rot=(0, 0, -0.25))
    box("Chair", None, (0.035, 0.18, 0.035), (CHX + 0.17, 0.69, zz), m("metal_negro"))
box("Chair", None, (0.05, 0.34, 0.34), (CHX + 0.33, 0.33, CHZ), m("metal_negro"), rot=(0, 0, -0.35), bevel=0.01)
box("Chair", None, (0.22, 0.02, 0.36), (CHX + 0.47, 0.17, CHZ), m("cromo"), bevel=0.006)  # reposapiés
box("Chair", None, (0.14, 0.006, 0.2), (CHX + 0.47, 0.183, CHZ), m("caucho"))
tube("Chair", None, [(CHX - 0.05, 0.42, CHZ + 0.25), (CHX - 0.05, 0.36, CHZ + 0.38)], 0.009, m("cromo"))  # palanca
sphere("Chair", None, 0.018, (CHX - 0.05, 0.36, CHZ + 0.38), m("negro_brillo"))

# ================================================================== unir por (grupo, pared)
FINAL = {}
keys = {}
for o, g, w in PARTS:
    keys.setdefault((g, w), []).append(o)
NAMED = {"Chair", "Counter", "Mirror", "TV", "TV_Screen", "Door", "Wall_Gallery", "Window", "Entrance", "Clock", "Glass"}
for (g, w), objs in keys.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.active_object
    name = g if g in NAMED else (f"{g}_{w}" if w else g)
    o.name = o.data.name = name
    o["wall"] = w or ""
    FINAL[name] = o

UNBAKED = {"Mirror", "TV_Screen", "Window", "Lights", "FairyLights", "Glass"}
for name, o in FINAL.items():
    base = name.split("_")[0] if name.startswith(("Lights", "FairyLights")) else name
    o["baked"] = 0 if (base in UNBAKED or name in UNBAKED) else 1


def show_walls(walls):
    for o in FINAL.values():
        w = o["wall"]
        o.hide_render = bool(w) and w not in walls


# ================================================================== luces de horneado/render
def area(name, pos, size, power, color=(0.93, 0.96, 1.0), shape="RECTANGLE", sy=None, rot=(0, 0, 0)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape, ld.size, ld.energy, ld.color = shape, size, power, color
    if sy is not None:
        ld.size_y = sy
    lo = bpy.data.objects.new(name, ld)
    lo.location, lo.rotation_euler = T(*pos), rot
    scene.collection.objects.link(lo)


area("L_panal", (-0.25, H - 0.06, 0.7), 1.8, 320, shape="DISK")
area("L_tubo", (0, H - 0.06, 1.95), 3.0, 70, sy=0.06)
area("L_fluor", (X1 - 0.3, 1.94, -0.18), 0.1, 70, sy=1.2)
area("L_relleno", (0, H + 3, 0), 6, 130)
world = bpy.data.worlds.new("Mundo")
scene.world = world
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.04, 0.04, 0.045, 1)

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type != "CPU" for d in prefs.devices):
            for d in prefs.devices:
                d.use = True
            scene.cycles.device = "GPU"
            break
    except TypeError:
        continue
scene.view_settings.view_transform = "AgX"
scene.cycles.use_denoising = True


def make_cam(name, pos, target, fov=None, ortho=None):
    cd = bpy.data.cameras.new(name)
    cd.sensor_fit = "HORIZONTAL" if ortho else "VERTICAL"
    if ortho:
        cd.type, cd.ortho_scale = "ORTHO", ortho
    else:
        cd.angle_y = math.radians(fov)
    cd.clip_start = 0.05
    cd.clip_end = 100
    co = bpy.data.objects.new(name, cd)
    scene.collection.objects.link(co)
    co.location = T(*pos)
    co.rotation_euler = (T(*target) - co.location).to_track_quat("-Z", "Y").to_euler()
    return co


def render(cam, w, h, path, samples, transparent=False):
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.cycles.samples = samples
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def offset(target, direction, dist):
    n = math.sqrt(sum(c * c for c in direction))
    return tuple(target[i] + direction[i] / n * dist for i in range(3))


# Cámara del diorama: isométrica (ortográfica) desde la esquina sofá/calle, como la referencia.
CAM_TARGET = (0.15, 1.45, -0.3)
CAM_DIR = (-1.0, 0.95, 1.05)
CAM_DIST = 14.0
ORTHO_DESKTOP, ORTHO_MOBILE = 9.8, 7.0  # ancho visible en metros (póster 16:9 y 9:16)
SHIFT_DESKTOP = -0.07  # corre el diorama a la derecha para dejar espacio al título
HOTSPOTS = {
    "chair": (CHX, 1.1, CHZ),
    "tv": (X1 - 0.09, TVY, TVZ),
    "gallery": (X1 - 0.02, 1.35, -0.15),
    "counter": (UX - 0.12, 1.2, CZ),
    "door": (DX, 1.2, Z0 + 0.06),
}

if ONLY_DETAIL:
    show_walls({"back", "station", "sofa", "front", "ceiling"})
    S = 32
    c = make_cam("d1", (X1 - 0.75, 2.05, Z0 + 0.75), (X1 - 0.03, 2.12, Z0 + 0.75), 40)
    render(c, 800, 800, os.path.join(OUT, "detalle-reloj.png"), S)
    c = make_cam("d2", (X1 - 1.5, 1.55, 1.25), (X1 - 0.1, 1.5, 1.2), 42)
    render(c, 1000, 900, os.path.join(OUT, "detalle-precios.png"), S)
    c = make_cam("d3", (RX - 0.1, 1.6, Z0 + 1.7), (RX, 1.6, Z0 + 0.1), 50)
    render(c, 800, 1000, os.path.join(OUT, "detalle-perchero.png"), S)
    print("DETALLE LISTO")
    sys.exit(0)

if ONLY_VIEWS:
    S = 24 if FAST else 64
    # 1) Diorama (paredes fondo + espejos + sofá) — perspectiva
    show_walls({"back", "station"})
    c = make_cam("v1", offset(CAM_TARGET, CAM_DIR, CAM_DIST), CAM_TARGET, ortho=ORTHO_DESKTOP)
    render(c, 1600, 900, os.path.join(OUT, "vista-diorama.png"), S, True)
    # 2) Esquina isométrica fondo + espejos (como la referencia)
    show_walls({"back", "station"})
    c = make_cam("v2", offset((0.2, 0.9, -0.3), (-1, 0.95, 1.05), 14), (0.2, 0.9, -0.3), ortho=7.8)
    render(c, 1600, 900, os.path.join(OUT, "vista-iso-espejos.png"), S, True)
    # 3) Esquina isométrica fondo + sofá
    show_walls({"back", "sofa"})
    c = make_cam("v3", offset((-0.2, 0.9, -0.3), (1, 0.95, 1.05), 14), (-0.2, 0.9, -0.3), ortho=7.8)
    render(c, 1600, 900, os.path.join(OUT, "vista-iso-sofa.png"), S, True)
    # 4) Comparación con la foto 3 (desde el fondo hacia la calle), todas las paredes
    show_walls({"back", "station", "sofa", "front", "ceiling"})
    c = make_cam("v4", (-0.9, 2.3, -2.0), (0.6, 1.0, 1.2), 62)
    render(c, 1200, 900, os.path.join(OUT, "vista-foto3.png"), S)
    # 5) Comparación con la foto 2 (desde la puerta hacia el fondo)
    c = make_cam("v5", (-1.2, 2.35, 2.1), (0.3, 0.9, -1.6), 62)
    render(c, 1200, 900, os.path.join(OUT, "vista-foto2.png"), S)
    # 6) De cerca: caja de máquinas (comparar con la foto 6) y 7) aire acondicionado
    c = make_cam("v6", (X1 - 1.25, 1.35, CZ), (X1 - 0.2, 0.92, CZ), 48)
    render(c, 900, 1200, os.path.join(OUT, "vista-caja.png"), S)
    c = make_cam("v7", (X1 - 1.4, 1.9, -0.15), (X1 - 0.1, 2.1, -0.15), 45)
    render(c, 1200, 800, os.path.join(OUT, "vista-aire.png"), S)
    print("VISTAS LISTAS")
    sys.exit(0)

# ================================================================== modelo final: diorama
# Panorama para los reflejos de espejos y cromo: con el cuarto cerrado, para que reflejen la sala.
show_walls({"back", "station", "sofa", "front", "ceiling"})
pano = make_cam("Cam_env", (0.3, 1.45, -0.4), (0.3, 1.45, -1.4), 90)
pano.data.type = "PANO"
pano.data.panorama_type = "EQUIRECTANGULAR"
pano.rotation_euler = (math.pi / 2, 0, 0)
render(pano, 1024, 512, os.path.join(OUT, "env.png"), 24 if FAST else 96)
show_walls(VISIBLE_WALLS)


def render_posters(meta):
    pos = offset(CAM_TARGET, CAM_DIR, CAM_DIST)
    S = 32 if FAST else 192
    meta["camera"] = {"target": CAM_TARGET, "dir": CAM_DIR, "dist": CAM_DIST, "orthoDesktop": ORTHO_DESKTOP, "orthoMobile": ORTHO_MOBILE, "shiftDesktop": SHIFT_DESKTOP}
    meta["hotspots"] = {}
    for key, ortho, w, h, fname in (("desktop", ORTHO_DESKTOP, 1600, 900, "poster.png"), ("mobile", ORTHO_MOBILE, 720, 1280, "poster-movil.png")):
        cam = make_cam("Cam_" + key, pos, CAM_TARGET, ortho=ortho)
        if key == "desktop":
            cam.data.shift_x = SHIFT_DESKTOP
        scene.render.resolution_x, scene.render.resolution_y = w, h
        bpy.context.view_layer.update()
        meta["hotspots"][key] = {}
        for hid, p in HOTSPOTS.items():
            v = world_to_camera_view(scene, cam, T(*p))
            meta["hotspots"][key][hid] = {"left": round(v.x * 100, 2), "top": round((1 - v.y) * 100, 2), "visible": bool(0 <= v.x <= 1 and 0 <= v.y <= 1)}
        render(cam, w, h, os.path.join(OUT, fname), S, True)
    og = make_cam("Cam_og", pos, CAM_TARGET, ortho=10.5)
    og.data.shift_x = -0.16
    render(og, 1200, 630, os.path.join(OUT, "og.png"), S, True)
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)


if ONLY_POSTERS:
    with open(os.path.join(OUT, "meta.json")) as f:
        render_posters(json.load(f))
    print("POSTERS LISTOS")
    sys.exit(0)
for name in list(FINAL):
    o = FINAL[name]
    if o.hide_render:
        bpy.data.objects.remove(o)
        del FINAL[name]

LM = 1024 if FAST else 2048
bake_objs = [o for o in FINAL.values() if o["baked"]]
for o in bake_objs:
    o.data.uv_layers.active = o.data.uv_layers.new(name="Lightmap")
bpy.ops.object.select_all(action="DESELECT")
for o in bake_objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = bake_objs[0]
bpy.ops.uv.lightmap_pack(PREF_CONTEXT="ALL_FACES", PREF_PACK_IN_ONE=True, PREF_NEW_UVLAYER=False, PREF_BOX_DIV=14, PREF_MARGIN_DIV=0.25)
lm = bpy.data.images.new("lightmap", LM, LM, float_buffer=True)
added = []
for o in bake_objs:
    for slot in o.material_slots:
        nt = slot.material.node_tree
        node = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image == lm), None)
        if node is None:
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = lm
            added.append((nt, node))
        nt.nodes.active = node
scene.cycles.samples = 64 if FAST else 512
print("Horneando…")
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True, margin=6)
import array

px = array.array("f", [0.0]) * (LM * LM * 4)
lm.pixels.foreach_get(px)
vals = sorted(max(px[i], px[i + 1], px[i + 2]) for i in range(0, len(px), 28))
scale = float(vals[int(len(vals) * 0.995)] or 1.0)
for i in range(0, len(px), 4):
    for c in range(3):
        v = px[i + c] / scale
        px[i + c] = v ** (1 / 2.2) if v > 0 else 0.0
    px[i + 3] = 1.0
out = bpy.data.images.new("lm_out", LM, LM)
out.pixels.foreach_set(px)
out.filepath_raw = os.path.join(OUT, "lightmap.png")
out.file_format = "PNG"
out.save()
for nt, node in added:
    nt.nodes.remove(node)
for o in bake_objs:
    o.data.uv_layers.active = o.data.uv_layers["UVMap"]
    o.data.uv_layers["UVMap"].active_render = True

render_posters({"lightmapScale": scale, "lightmapSize": LM})
with open(os.path.join(OUT, "meta.json")) as f:
    meta = json.load(f)
for o in list(bpy.data.objects):
    if o.type in ("CAMERA", "LIGHT", "EMPTY"):
        bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "barberia-raw.glb"), export_format="GLB", export_extras=True,
                          export_texcoords=True, export_normals=True, export_apply=True, export_cameras=False,
                          export_lights=False, export_image_format="WEBP")
print("LISTO", json.dumps(meta))

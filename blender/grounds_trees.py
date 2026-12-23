"""
@file grounds_trees.py
@governance ond.ai · Spatial Division · Bellagio Eiffel Context & Botanical Instancing
@purpose Procedural Blender geometry for the Paris half-scale Eiffel Tower (164.6 m)
         and the 4 botanical tree species (Cypress, Italian Stone Pine, Shade, Washingtonia Palm).
@line_budget < 500 LOC (enforced by scripts/validate_governance.py)
"""

import json
import math
import os
import random
import bpy
from mathutils import Vector, noise
import survey as S
from geo import MB, TAU

DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
rnd = random.Random(7)


def eiffel(coll, M):
    """Paris Las Vegas half-scale Eiffel Tower (164.6 m), across the Strip from the lake."""
    e = MB('eiffel', [M['eiffel']])
    c = Vector(S.EIFFEL)
    H = 164.6
    base = 31.0

    def half(z):
        return max(1.2, base * math.exp(-z / 38.0) - 1.6 * (z / H))

    levels = [0, 14, 28, 29.5, 42, 58, 58.5, 80, 100, 115, 116, 135, 150, H]
    for lv in range(len(levels) - 1):
        z0, z1 = levels[lv], levels[lv + 1]
        h0, h1 = half(z0), half(z1)
        for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            p0 = (c.x + sx * h0, c.y + sy * h0, z0)
            p1 = (c.x + sx * h1, c.y + sy * h1, z1)
            e.box_between(p0, p1, 2.0 if z0 < 58 else 1.2, 2.0 if z0 < 58 else 1.2, 0)
        corners0 = [(c.x + sx * h0, c.y + sy * h0, z0) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        corners1 = [(c.x + sx * h1, c.y + sy * h1, z1) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        nsub = 3 if z0 < 58 else 2
        for k in range(4):
            a0, b0, a1, b1 = [Vector(p) for p in (corners0[k], corners0[(k + 1) % 4], corners1[k], corners1[(k + 1) % 4])]
            e.box_between(a1, b1, 0.6, 0.6, 0)
            for s in range(nsub):
                t0, t1 = s / nsub, (s + 1) / nsub
                p00, p10 = a0.lerp(b0, t0), a0.lerp(b0, t1)
                p01, p11 = a1.lerp(b1, t0), a1.lerp(b1, t1)
                e.box_between(p00, p11, 0.28, 0.28, 0)
                e.box_between(p10, p01, 0.28, 0.28, 0)
                e.box_between(p00, p01, 0.22, 0.22, 0)
            if z1 <= 58:
                inner0, inner1 = a0.lerp(Vector((c.x, c.y, z0)), 0.22), a1.lerp(Vector((c.x, c.y, z1)), 0.22)
                e.box_between(inner0, inner1, 0.9, 0.9, 0)
                e.box_between(a0, inner1, 0.22, 0.22, 0)
                e.box_between(inner0, a1, 0.22, 0.22, 0)
    for z, _ in ((28, 1.0), (58, 0.9), (116, 0.6)):
        hw = half(z) + 1.5
        e.box((c.x, c.y, z + 0.8), (hw * 2, hw * 2, 1.6), 0)
    for k in range(4):
        a = k * math.pi / 2
        for i in range(12):
            t0, t1 = i / 12, (i + 1) / 12

            def P(t):
                u = -1 + 2 * t
                hw = half(0) * 0.72
                z = 12 + 12 * math.sqrt(max(0, 1 - u * u))
                x, y = u * hw, hw * 1.05
                return (c.x + x * math.cos(a) - y * math.sin(a), c.y + x * math.sin(a) + y * math.cos(a), z)

            e.box_between(P(t0), P(t1), 0.6, 0.6, 0)
    e.cylinder((c.x, c.y, H - 6), 0.6, 6, n=8, m=0, r_top=0.1)
    return [e.build(coll)]


def tree_positions():
    pts = json.load(open(os.path.join(DATA, 'trees.json')))
    out = []
    for x, y, r in pts:
        if abs(x - S.STRIP_X) < 40 and x > 250:
            kind = 'shade'
        elif x < -20 and -110 < y < -20:
            kind = 'palm'
        elif rnd.random() < 0.28:
            kind = 'cypress'
        elif rnd.random() < 0.5:
            kind = 'pine'
        else:
            kind = 'shade'
        out.append((x, y, r, kind))
    return out


def lumpy_lathe(mb, prof, m, n=10):
    rings = []
    for _, (r, z) in enumerate(prof):
        ring = []
        for j in range(n):
            a = j / n * TAU
            k = 1 + 0.22 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, z * 0.9)))
            ring.append((r * k * math.cos(a), r * k * math.sin(a), z))
        rings.append(ring)
    for i in range(len(prof) - 1):
        for j in range(n):
            k2 = (j + 1) % n
            mb.quad(rings[i][j], rings[i][k2], rings[i + 1][k2], rings[i + 1][j], m)


def lumpy_blob(mb, c, s, m, n1=10, n2=6):
    seed = Vector((c[0] * 3.1, c[1] * 1.7, c[2] * 2.3))
    rings = []
    for i in range(n2 + 1):
        th = math.pi * i / n2
        ring = []
        for j in range(n1):
            ph = TAU * j / n1
            d = Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
            k = 1 + 0.28 * noise.noise(d * 2.2 + seed)
            ring.append((c[0] + d.x * s[0] * k, c[1] + d.y * s[1] * k, c[2] + d.z * s[2] * k))
        rings.append(ring)
    for i in range(n2):
        for j in range(n1):
            k2 = (j + 1) % n1
            mb.quad(rings[i][j], rings[i + 1][j], rings[i + 1][k2], rings[i][k2], m)


def tree_protos(coll, M):
    """One mesh per species; instanced in Blender and in the browser."""
    protos = {}
    m = MB('TREE_cypress', [M['bark'], M['leaf_dark']])
    m.cylinder((0, 0, 0), 0.18, 1.2, n=6, m=0)
    prof = [(0.0, 0.8)] + [(1.0 * math.sin(math.pi * (t / 12) ** 0.8) * (1 - t / 13), 0.8 + 11 * t / 12) for t in range(1, 12)] + [(0, 12.4)]
    lumpy_lathe(m, prof, 1)
    protos['cypress'] = m
    m = MB('TREE_pine', [M['bark'], M['leaf']])
    m.box_between((0, 0, 0), (0.3, 0.2, 7.0), 0.45, 0.45, 0)
    for i in range(7):
        a = i / 7 * TAU
        lumpy_blob(m, (2.2 * math.cos(a), 2.2 * math.sin(a), 8.0), (2.6, 2.6, 1.2), 1)
    lumpy_blob(m, (0, 0, 8.4), (3.0, 3.0, 1.4), 1)
    protos['pine'] = m
    m = MB('TREE_shade', [M['bark'], M['leaf']])
    m.box_between((0, 0, 0), (0, 0, 3.5), 0.38, 0.38, 0)
    for i in range(5):
        a = i / 5 * TAU
        lumpy_blob(m, (1.3 * math.cos(a), 1.3 * math.sin(a), 5.0 + (i % 2) * 0.8), (2.2, 2.2, 1.9), 1)
    lumpy_blob(m, (0, 0, 6.2), (2.6, 2.6, 2.2), 1)
    protos['shade'] = m
    m = MB('TREE_palm', [M['palm_bark'], M['leaf']])
    pts = [(0.25 * (z / 11) ** 2, 0, z) for z in range(0, 12)]
    for p, q in zip(pts, pts[1:]):
        m.box_between(p, q, 0.42, 0.42, 0)
    top = Vector(pts[-1])
    for i in range(14):
        a = i / 14 * TAU
        d = Vector((math.cos(a), math.sin(a), 0))
        droop = 0.35 + 0.3 * (i % 2)
        prev = top
        for k in range(1, 6):
            t = k / 5
            p = top + d * (4.2 * t) + Vector((0, 0, 1.2 * t - droop * 4 * t * t))
            side = d.cross(Vector((0, 0, 1))) * (0.55 * math.sin(math.pi * t) + 0.1)
            m.quad(prev - side * 0.8, p - side, p + side, prev + side * 0.8, 1)
            m.quad(prev + side * 0.8, p + side, p - side, prev - side * 0.8, 1)
            prev = p
    protos['palm'] = m
    return {k: mb.build(coll, smooth=True, sharp=80, props={'nobake': 1, 'proto': k}) for k, mb in protos.items()}


def plant_trees(coll, protos):
    inst = bpy.data.collections.new('TREES')
    coll.children.link(inst)
    placed = []
    for x, y, r, kind in tree_positions():
        src = protos[kind]
        o = bpy.data.objects.new(f'tree_{kind}', src.data)
        s = {'cypress': 0.75 + r * 0.12, 'pine': 0.55 + r * 0.12, 'shade': 0.55 + r * 0.14, 'palm': 0.8 + r * 0.06}[kind]
        o.scale = (s, s, s * (1.0 + rnd.random() * 0.2))
        o.rotation_euler = (0, 0, rnd.random() * TAU)
        o.location = (x, y, 0)
        o['nobake'] = 1
        inst.objects.link(o)
        placed.append({'k': kind, 'x': x, 'y': y, 's': round(s, 3), 'r': round(o.rotation_euler.z, 3)})
    return placed

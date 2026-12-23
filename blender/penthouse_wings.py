"""
@file penthouse_wings.py
@governance ond.ai · Spatial Division · Bellagio Penthouse South/West Wings, Rotunda, Terrace & Lift
@purpose Procedural Blender geometry for the Fiori Gallery & Spa (South Wing), Desert Moon
         Library & Master Suite (West Wing), Core Rotunda & Helical Stair, Roof Terrace,
         and animated Private Lift cab/doors.
@line_budget < 500 LOC (enforced by scripts/validate_governance.py)
"""

import math
import random
from mathutils import Vector
import survey as S
from geo import MB, TAU, circle_pts, sweep_profile, balustrade

rnd = random.Random(36)


def glass_sculpture(mb, c, h, hanging=False):
    n = 7 if not hanging else 3
    for k in range(n):
        a = k / n * TAU + rnd.random()
        tilt = 0.25 + rnd.random() * 0.5
        L = h * (0.5 + rnd.random() * 0.6)
        d = Vector((
            math.cos(a) * math.sin(tilt),
            math.sin(a) * math.sin(tilt),
            -math.cos(tilt) if hanging else math.cos(tilt),
        ))
        base = Vector(c)
        prev = base
        for j in range(1, 7):
            t = j / 6
            p = base + d * (L * t) + Vector((0, 0, (-0.12 if hanging else 0.12) * math.sin(t * 3)))
            r = 0.08 * (1 - t) + 0.015
            mb.box_between(prev, p, r * 2, r * 2, k % 3)
            prev = p


def fiori(R, helpers):
    """South wing: glass gallery, spa with pool, lift foyer."""
    FL, CEIL_MAIN, CEIL_END = helpers['FL'], helpers['CEIL_MAIN'], helpers['CEIL_END']
    floor_ceiling, wall_lining, partition = helpers['floor_ceiling'], helpers['wall_lining'], helpers['partition']
    chandelier, plant, blobl = helpers['chandelier'], helpers['plant'], helpers['blobl']
    Wg = R.w
    s0, s1 = 12.0, 34.0
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN - 3.3, 'white_marble_floor', 'ivory')
    wall_lining(R, s0, s1, FL, CEIL_MAIN - 3.6, 'white_marble')
    for k in range(6):
        sc = s0 + 2.5 + k * 3.4
        for sg in (-1, 1):
            R.box('white_marble', sc, sg * 3.2, FL, 0.8, 0.8, 1.1)
            c = R.p(sc, sg * 3.2, FL + 1.1)
            glass_sculpture(R.mb['glassart'], c, 1.0 + rnd.random() * 0.8)
    for _ in range(40):
        sc = s0 + 2 + rnd.random() * (s1 - s0 - 4)
        c = R.p(sc, rnd.uniform(-1.8, 1.8), CEIL_MAIN - 4.2 - rnd.random() * 1.2)
        glass_sculpture(R.mb['glassart'], c, 0.45, hanging=True)
    partition(R, 34.0, FL, CEIL_MAIN - 3.3, 'white_marble')
    s0, s1 = 34.2, Wg.L1 - 0.3
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN, 'travertine', 'ivory', vault=True, vault_mat='ivory')
    wall_lining(R, s0, s1, FL, CEIL_MAIN - 3.3, 'travertine_wall')
    ps0, ps1, pt = s0 + 4, s1 - 4, 4.4
    for (sa, sb, ta, tb) in (
        (ps0, ps1, pt - 2.8, pt - 2.6),
        (ps0, ps1, pt + 2.6, pt + 2.8),
        (ps0 - 0.2, ps0, pt - 2.8, pt + 2.8),
        (ps1, ps1 + 0.2, pt - 2.8, pt + 2.8),
    ):
        R.box('travertine_wall', (sa + sb) / 2, (ta + tb) / 2, FL, sb - sa, tb - ta, 0.45)
    R.box('pool_tile', (ps0 + ps1) / 2, pt, FL - 1.4, ps1 - ps0, 5.2, 0.02)
    wa, wb, wc, wd = (
        R.p(ps0, pt - 2.6, FL + 0.38),
        R.p(ps1, pt - 2.6, FL + 0.38),
        R.p(ps1, pt + 2.6, FL + 0.38),
        R.p(ps0, pt + 2.6, FL + 0.38),
    )
    R.mb['water'].quad(wa, wb, wc, wd, 0)
    for k in range(int((ps1 - ps0) / 2.2)):
        R.box('warm', ps0 + 1 + k * 2.2, pt - 2.58, FL - 0.9, 0.3, 0.02, 0.12)
    for k in range(5):
        sc = s0 + 3 + k * 4.4
        R.box('teak', sc, -4.2, FL + 0.25, 0.7, 2.0, 0.08)
        R.box('cushion_white', sc, -4.2, FL + 0.33, 0.66, 1.9, 0.08)
        R.box('cushion_white', sc, -3.4, FL + 0.45, 0.66, 0.5, 0.35)
        plant(R, sc + 2.2, -6.8, FL, 1.8)
    for sc in (s0 + 8, s1 - 8):
        chandelier(R, sc, 0, CEIL_MAIN - 0.2, r=1.3, tiers=2, drop=3.4)
    partition(R, Wg.L1, FL, CEIL_END, 'white_marble', door_w=3.0, door_h=3.6)
    s0, s1 = Wg.L1 + 0.2, Wg.L - 0.5
    floor_ceiling(R, s0, s1, FL, CEIL_END, 'checker', 'ivory')
    wall_lining(R, s0, s1, FL, CEIL_END - 0.3, 'white_marble')
    fs = s0 + 17
    R.cyl('walnut', fs, 0, FL, 0.9, 0.78, n=32)
    R.cyl('gold', fs, 0, FL + 0.74, 1.0, 0.04, n=32)
    blobl(R.mb['flowers'], R.p(fs, 0, FL + 1.5), (0.9, 0.9, 0.7))
    chandelier(R, fs, 0, CEIL_END - 0.1, r=1.0, tiers=2, drop=1.6)


def desert_moon(R, helpers):
    """West wing: library, master bedroom, bath, dressing room."""
    FL, CEIL_MAIN, CEIL_END = helpers['FL'], helpers['CEIL_MAIN'], helpers['CEIL_END']
    floor_ceiling, wall_lining, partition = helpers['floor_ceiling'], helpers['wall_lining'], helpers['partition']
    rug, armchair, floor_lamp, sofa = helpers['rug'], helpers['armchair'], helpers['floor_lamp'], helpers['sofa']
    Wg = R.w
    s0, s1 = 12.0, 38.0
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN - 3.3, 'parquet', 'indigo')
    for sg in (-1, 1):
        t = sg * (Wg.w / 2 - 1.0)
        R.box('walnut', (s0 + s1) / 2, t, FL, s1 - s0, 0.5, CEIL_MAIN - 3.3 - FL)
        R.box('books', (s0 + s1) / 2, t - sg * 0.26, FL + 0.4, s1 - s0 - 0.4, 0.02, CEIL_MAIN - 3.3 - FL - 0.8)
        R.mb['brass'].box_between(R.p(s0 + 8, t - sg * 0.9, FL), R.p(s0 + 8, t - sg * 0.35, CEIL_MAIN - 4.0), 0.06, 0.06, 0)
        R.mb['brass'].box_between(R.p(s0 + 8.6, t - sg * 0.9, FL), R.p(s0 + 8.6, t - sg * 0.35, CEIL_MAIN - 4.0), 0.06, 0.06, 0)
    rug(R, 25, 0, FL, 10, 7, 'rug_c', 'rug_b')
    R.box('walnut', 25, 0, FL + 0.74, 3.0, 1.4, 0.06)
    R.box('walnut', 25, 0, FL, 2.8, 1.2, 0.74)
    R.box('green_leather', 25, 0, FL + 0.8, 2.4, 0.9, 0.01)
    armchair(R, 25, -1.6, FL, 1, 'green_leather')
    for sc in (18, 32):
        armchair(R, sc, 1.6, FL, -1, 'green_leather')
        armchair(R, sc, -1.6, FL, 1, 'green_leather')
        R.cyl('walnut', sc, 0, FL, 0.5, 0.55, n=24)
        floor_lamp(R, sc + 1.4, 2.6, FL)
    R.lathe('brass', 25, 3.2, [(0.3, FL), (0.05, FL + 0.1), (0.04, FL + 1.1), (0, FL + 1.1)], 12)
    R.mb['brass'].lathe(R.p(25, 3.2, 0), [(0.0, FL + 1.1), (0.35, FL + 1.3), (0.45, FL + 1.55), (0.35, FL + 1.8), (0, FL + 1.9)], 16, 0)
    partition(R, 38.0, FL, CEIL_MAIN - 3.3, 'indigo')
    s0, s1 = 38.2, 74.0
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN, 'midnight_carpet', 'indigo', vault=True, vault_mat='starvault')
    wall_lining(R, s0, s1, FL, CEIL_MAIN - 3.3, 'indigo')
    bs = 60.0
    R.box('walnut', bs, -7.9, FL, 5.2, 0.4, 4.2)
    for k in range(13):
        a = math.pi * k / 12
        R.mb['gold'].box_between(R.p(bs, -7.66, FL + 2.2), R.p(bs + 2.3 * math.cos(a), -7.66, FL + 2.2 + 1.8 * math.sin(a)), 0.05, 0.04, 0)
    R.box('midnight_velvet', bs, -5.4, FL, 3.2, 4.4, 0.45)
    R.box('linen', bs, -5.3, FL + 0.45, 3.0, 4.1, 0.35)
    R.box('linen_throw', bs, -4.2, FL + 0.8, 3.05, 1.2, 0.05)
    for k in range(4):
        R.box('cushion_white', bs - 1.1 + k * 0.73, -7.2, FL + 0.85, 0.68, 0.22, 0.55)
    for dd in (-2.3, 2.3):
        R.box('black_lacquer', bs + dd, -7.3, FL, 0.8, 0.6, 0.6)
        R.lathe('gold', bs + dd, -7.3, [(0.12, FL + 0.6), (0.05, FL + 0.7), (0.04, FL + 1.1), (0, FL + 1.1)], 12)
        R.cyl('warm', bs + dd, -7.3, FL + 1.1, 0.2, 0.3, n=12, r_top=0.14)
    for ds in (-1.6, 1.6):
        for dt in (-7.5, -3.2):
            R.cyl('gold', bs + ds, dt, FL, 0.05, 3.6, n=8)
    R.box('sheer', bs, -5.35, FL + 3.6, 3.3, 4.4, 0.03)
    R.cyl('moon', bs, 0, CEIL_MAIN - 1.6, 1.4, 0.06, n=48)
    rug(R, bs, -1.0, FL, 7, 5, 'rug_c', 'rug_b')
    sofa(R, bs, 1.8, FL, 2.8, -1, 'midnight_velvet')
    for sc in (44, 50):
        armchair(R, sc, 4.5, FL, -1, 'midnight_velvet')
    R.cyl('black_lacquer', 47, 3.2, FL, 0.55, 0.5, n=24)
    partition(R, 74.0, FL, CEIL_MAIN - 3.3, 'indigo')
    s0, s1 = 74.2, Wg.L1 - 0.3
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN - 3.3, 'white_marble_floor', 'ivory')
    wall_lining(R, s0, s1, FL, CEIL_MAIN - 3.6, 'onyx_wall')
    tb = (s0 + s1) / 2
    R.lathe('white_marble', tb, 7.0, [(0, FL), (0.9, FL), (1.0, FL + 0.25), (0.95, FL + 0.62), (0.85, FL + 0.62), (0.8, FL + 0.15), (0, FL + 0.15)], 32)
    R.mb['water'].poly([R.p(tb + 0.8 * math.cos(a), 7.0 + 0.8 * math.sin(a), FL + 0.5) for a in [i / 24 * TAU for i in range(24)]], 0)
    for sc in (tb - 3, tb + 3):
        R.box('onyx', sc, -7.6, FL, 2.2, 0.6, 0.88)
        R.box('mirror', sc, -7.95, FL + 1.2, 1.8, 0.04, 1.6)
        R.cyl('chrome', sc, -7.5, FL + 0.88, 0.04, 0.3, n=8)
    partition(R, Wg.L1, FL, CEIL_END, 'indigo', door_w=2.6, door_h=3.4)
    s0, s1 = Wg.L1 + 0.2, Wg.L - 0.5
    floor_ceiling(R, s0, s1, FL, CEIL_END, 'parquet', 'ivory')
    for sg in (-1, 1):
        R.box('walnut', (s0 + s1) / 2, sg * (Wg.w / 2 - 1.1), FL, s1 - s0 - 1, 0.6, 3.6)
        for k in range(int((s1 - s0 - 1) / 1.2)):
            R.box('brass', s0 + 1.1 + k * 1.2, sg * (Wg.w / 2 - 1.42), FL + 1.2, 0.03, 0.03, 0.9)
    R.box('walnut', (s0 + s1) / 2, 0, FL, 6, 1.4, 0.95)
    R.box('glass_shelf', (s0 + s1) / 2, 0, FL + 0.95, 6.1, 1.5, 0.02)


def rotunda(mbs, FL, TERRACE):
    """Core atrium: ring of marble columns, helical stair up to the terrace."""
    c = Vector(S.CORE)
    R0 = S.CORE_R - 0.6
    mb = mbs
    mb['white_marble_floor'].poly([(c.x + R0 * math.cos(a), c.y + R0 * math.sin(a), FL) for a in [i / 64 * TAU for i in range(64)]], 0)
    for k in range(16):
        a = k / 16 * TAU
        r = 6.5 if k % 2 == 0 else 4.0
        mb['gold'].poly([
            (c.x, c.y, FL + 0.005),
            (c.x + 0.6 * math.cos(a - 0.2), c.y + 0.6 * math.sin(a - 0.2), FL + 0.005),
            (c.x + r * math.cos(a), c.y + r * math.sin(a), FL + 0.005),
            (c.x + 0.6 * math.cos(a + 0.2), c.y + 0.6 * math.sin(a + 0.2), FL + 0.005),
        ], 0)
    for k in range(12):
        a = k / 12 * TAU + TAU / 24
        x, y = c.x + (R0 - 0.9) * math.cos(a), c.y + (R0 - 0.9) * math.sin(a)
        mb['white_marble'].cylinder((x, y, FL), 0.42, 12.5, n=24, m=0, r_top=0.38)
        mb['gold'].cylinder((x, y, FL + 12.5), 0.4, 0.6, n=16, m=0, r_top=0.6)
    sweep_profile(mb['gold'], circle_pts((c.x, c.y), R0 - 0.9, 64), FL + 13.1, [(-0.7, 0), (0.7, 0), (0.7, 0.6), (-0.7, 0.6)], 0)
    rise = TERRACE - FL
    n = int(rise / 0.19)
    turns = 3.5
    for i in range(n):
        a0, a1 = i / n * turns * TAU, (i + 1) / n * turns * TAU
        z = FL + rise * i / n
        pts = [(c.x + r * math.cos(a), c.y + r * math.sin(a), z + 0.19) for r, a in ((1.2, a0), (4.2, a0), (4.2, a1), (1.2, a1))]
        mb['white_marble'].poly(pts, 0)
        mb['white_marble'].poly([(p[0], p[1], p[2] - 0.06) for p in reversed(pts)], 0)
        mb['white_marble'].quad(pts[1], pts[2], (pts[2][0], pts[2][1], z + 0.13), (pts[1][0], pts[1][1], z + 0.13), 0)
        if i % 2 == 0:
            x, y = c.x + 4.1 * math.cos(a0), c.y + 4.1 * math.sin(a0)
            mb['brass'].cylinder((x, y, z + 0.19), 0.018, 1.0, n=6, m=0)
    rail = [(c.x + 4.1 * math.cos(i / n * turns * TAU), c.y + 4.1 * math.sin(i / n * turns * TAU), FL + rise * i / n + 1.2) for i in range(n + 1)]
    for p, q in zip(rail, rail[1:]):
        mb['brass'].box_between(p, q, 0.07, 0.07, 0)
    mb['white_marble'].cylinder((c.x, c.y, FL), 1.2, rise + 0.2, n=32, m=0)
    for k in range(18):
        zz = FL + 6 + k * 0.9
        rr = 2.8 - abs(k - 9) * 0.2
        for j in range(18):
            a = j / 18 * TAU + k * 0.3
            mb['crystal'].cylinder((c.x + rr * math.cos(a), c.y + rr * math.sin(a), zz), 0.03, 0.4, n=6, m=0, r_top=0.005)


def terrace(mbs, TERRACE, blobl):
    """Deck ring around the drum above the hip ridges: teak, stone balustrade + glass, spa, fire pit."""
    c = Vector(S.CORE)
    r_in, r_out = 9.5, 24.0
    deck = mbs['teak']
    n = 96
    for i in range(n):
        a0, a1 = i / n * TAU, (i + 1) / n * TAU
        deck.quad(
            (c.x + r_in * math.cos(a0), c.y + r_in * math.sin(a0), TERRACE),
            (c.x + r_out * math.cos(a0), c.y + r_out * math.sin(a0), TERRACE),
            (c.x + r_out * math.cos(a1), c.y + r_out * math.sin(a1), TERRACE),
            (c.x + r_in * math.cos(a1), c.y + r_in * math.sin(a1), TERRACE),
            0,
        )
    mbs['stone'].lathe((c.x, c.y, 0), [(r_out + 0.3, TERRACE - 1.4), (r_out + 0.3, TERRACE - 0.03), (r_in, TERRACE - 0.03), (r_in, TERRACE - 0.3)], 96, 0)
    balustrade(mbs['stone'], circle_pts((c.x, c.y), r_out - 0.1, 120), TERRACE, 0, h=1.1, spacing=0.3, closed=True)
    ring = circle_pts((c.x, c.y), r_out - 0.45, 120)
    for p, q in zip(ring, ring[1:] + ring[:1]):
        mbs['glass_rail'].quad((p[0], p[1], TERRACE + 1.1), (q[0], q[1], TERRACE + 1.1), (q[0], q[1], TERRACE + 1.9), (p[0], p[1], TERRACE + 1.9), 0)
    sx, sy = c.x + 16.5, c.y
    mbs['stone'].lathe((sx, sy, 0), [(2.6, TERRACE), (2.6, TERRACE + 0.55), (2.3, TERRACE + 0.55), (2.3, TERRACE + 0.1), (0, TERRACE + 0.1)], 48, 0)
    mbs['water'].poly([(sx + 2.3 * math.cos(a), sy + 2.3 * math.sin(a), TERRACE + 0.45) for a in [i / 48 * TAU for i in range(48)]], 0)
    fx, fy = c.x - 16.5, c.y
    mbs['stone'].cylinder((fx, fy, TERRACE), 1.1, 0.45, n=32, m=0)
    mbs['fire'].cylinder((fx, fy, TERRACE + 0.45), 0.8, 0.05, n=24, m=0)
    for k in range(10):
        a = math.pi * 0.2 + k / 9 * math.pi * 0.6 + math.pi
        mbs['cushion_white'].box((fx + 3.2 * math.cos(a + math.pi), fy + 3.2 * math.sin(a + math.pi), TERRACE + 0.22), (1.0, 0.9, 0.44), 0, rot=a)
    for ang in (math.pi / 2, -math.pi / 2, math.pi / 4, -math.pi / 4, 3 * math.pi / 4, -3 * math.pi / 4):
        for k in (-1, 1):
            a = ang + k * 0.09
            x, y = c.x + 17 * math.cos(a), c.y + 17 * math.sin(a)
            mbs['teak'].box((x, y, TERRACE + 0.3), (2.0, 0.75, 0.1), 0, rot=a)
            mbs['cushion_white'].box((x, y, TERRACE + 0.38), (1.9, 0.7, 0.08), 0, rot=a)
        x, y = c.x + 21.5 * math.cos(ang), c.y + 21.5 * math.sin(ang)
        mbs['stone'].cylinder((x, y, TERRACE), 0.7, 0.8, n=16, m=0)
        blobl(mbs['plant'], (x, y, TERRACE + 3.0), (0.55, 0.55, 2.4))
    for k in range(12):
        a = k / 12 * TAU
        mbs['warm'].box((c.x + 9.55 * math.cos(a), c.y + 9.55 * math.sin(a), TERRACE + 2.4), (0.25, 0.25, 0.45), 0, rot=a)


def lift(X, mbs, coll, LIFT, FL):
    """Private lift: shaft 0..107 m, cab + four landing door leaves as separate (animated) objects."""
    x, y = LIFT
    sh = mbs['shaft']
    w = 3.0
    top = FL + 4
    for (ax, ay), (bx, by) in (((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
        A = (x + ax * w / 2, y + ay * w / 2)
        B = (x + bx * w / 2, y + by * w / 2)
        sh.quad((A[0], A[1], 0), (B[0], B[1], 0), (B[0], B[1], top), (A[0], A[1], top), 0)
    ys = y - w / 2
    dl, dr = x - 0.95, x + 0.95
    sh.quad((x - w / 2, ys, 0), (dl, ys, 0), (dl, ys, top), (x - w / 2, ys, top), 0)
    sh.quad((dr, ys, 0), (x + w / 2, ys, 0), (x + w / 2, ys, top), (dr, ys, top), 0)
    for z0, z1 in ((2.8, FL), (FL + 2.8, top)):
        sh.quad((dl, ys, z0), (dr, ys, z0), (dr, ys, z1), (dl, ys, z1), 0)
    out = []
    cab = MB('DYN_lift_cab', [X['walnut'], X['mirror'], X['brass'], X['crystal'], X['checker'], X['warm_light']])
    cw, cd, chh = 2.4, 2.4, 3.0
    cab.quad((x - cw / 2, y - cd / 2, 0), (x + cw / 2, y - cd / 2, 0), (x + cw / 2, y + cd / 2, 0), (x - cw / 2, y + cd / 2, 0), 4, uv=[(0, 0), (0.6, 0), (0.6, 0.6), (0, 0.6)])
    for (ax, ay), (bx, by), m in ((((1, -1), (1, 1), 0)), (((1, 1), (-1, 1), 1)), (((-1, 1), (-1, -1), 0))):
        A = (x + ax * cw / 2, y + ay * cd / 2)
        B = (x + bx * cw / 2, y + by * cd / 2)
        cab.quad((B[0], B[1], 0), (A[0], A[1], 0), (A[0], A[1], chh), (B[0], B[1], chh), m)
    cab.quad((x - cw / 2, y - cd / 2, chh), (x - cw / 2, y + cd / 2, chh), (x + cw / 2, y + cd / 2, chh), (x + cw / 2, y - cd / 2, chh), 3)
    for side in (-1, 1):
        cab.box_between((x + side * (cw / 2 - 0.06), y - cd / 2 + 0.2, 0.95), (x + side * (cw / 2 - 0.06), y + cd / 2 - 0.2, 0.95), 0.05, 0.05, 2)
    cab.box((x + 0.95, y - cd / 2 + 0.02, 1.35), (0.18, 0.03, 0.5), 5)
    out.append(cab.build(coll, props={'nobake': 1, 'dyn': 'lift_cab'}))
    for lvl, z in (('g', 0.0), ('p', FL)):
        for side in (-1, 1):
            d = MB(f'DYN_lift_door_{lvl}_{"L" if side < 0 else "R"}', [X['brass']])
            d.box((x + side * 0.45, y - w / 2 - 0.06, z + 1.4), (0.9, 0.06, 2.8), 0)
            out.append(d.build(coll, props={'nobake': 1, 'dyn': 'lift_door', 'side': side, 'level': lvl}))
        fr = mbs['gold']
        fr.box((x, y - w / 2 - 0.1, z + 2.95), (2.3, 0.12, 0.3), 0)
        fr.box((x - 1.0, y - w / 2 - 0.1, z + 1.4), (0.2, 0.12, 2.9), 0)
        fr.box((x + 1.0, y - w / 2 - 0.1, z + 1.4), (0.2, 0.12, 2.9), 0)
        mbs['warm'].box((x, y - w / 2 - 0.17, z + 3.3), (0.6, 0.02, 0.15), 0)
    return out

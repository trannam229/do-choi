# ---------- paint ----------
def image(name, px, data=False): h, w = px.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=px.shape[2] == 4); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; q = np.ones((h, w, 4), np.float32); q[..., :px.shape[2]] = clip(px); im.pixels.foreach_set(q.ravel()); im.update(); im.pack(); return im
def mix(px, c, a): return px + (c - px) * a[..., None]
def paint_face(n=1024):
    y, x = np.mgrid[0:n, 0:n]; x = ((x + 0.5) / n - 0.5) * 0.8; y = (y + 0.5) / n * 0.8 - 0.05; ax = np.abs(x); px = np.tile(hexc('#ffc49d'), (n, n, 1))
    px = mix(px, hexc('#f7a67f'), 0.5 * step(0.24, 0.33, ax)); px = mix(px, hexc('#f4706f'), 0.66 * bell(np.hypot((ax - 0.185) / 1.35, y - 0.205 + 0.1 * (ax - 0.185)), 0.04)); px = mix(px, hexc('#f4877c'), 0.2 * bell(ax - 0.17, 0.09) * bell(y - 0.2, 0.05)); px = mix(px, hexc('#f79a88'), 0.28 * bell(np.hypot(x, y - 0.218), 0.02) + 0.14 * bell(np.hypot(x, (y - 0.075)), 0.035))
    u = (ax - EX) / EA; lo, hi = rim(clip(u, -1, 1)); yy = (y - EY) / EB; near = step(1.35, 0.95, np.abs(u)); px = mix(px, hexc('#e88f7c'), 0.3 * near * step(0.62, 0.0, yy - hi) * step(-0.3, 0.05, yy - hi) * (0.6 + 0.4 * clip(u))); px = mix(px, hexc('#a9584a'), 0.55 * step(0.98, 0.7, np.abs(u - 0.05)) * bell(yy - hi - 0.24, 0.035)); px = mix(px, hexc('#e79a86'), 0.3 * near * bell(yy - lo + 0.12, 0.14))
    t = clip(ax / WO); up = 0.0135 * ((1 - t ** 2.1) ** 0.85 + 0.2 * bell(t - 0.24, 0.13) - 0.16 * bell(t, 0.11)); dn = -0.0165 * (1 - t ** 2.4) ** 0.7; yl = y - MY; s = np.minimum(up - yl, yl - dn); m = step(-0.0012, 0.0014, s) * (ax < WO + 0.0008); lip = mix(np.tile(hexc('#e2475a'), (n, n, 1)), hexc('#b32440'), 0.75 * bell(yl, 0.0032) + 0.25 * step(0.6, 1, t)); lip = mix(lip, hexc('#ff9aa2'), 0.5 * bell(np.hypot(x / 2.6, yl + 0.0085), 0.0042)); px = mix(px, lip, m)
    px[y > 0.735] = hexc('#5c0f1f'); return px
def paint_eye(n=512):
    y, x = np.mgrid[0:n, 0:n]; x = ((x + 0.5) / n - 0.5) * 0.2; y = ((y + 0.5) / n - 0.5) * 0.2; r = np.hypot(x, y) / 0.0535; an = np.arctan2(y, x); px = np.tile(hexc('#ffffff'), (n, n, 1)); fib = 0.5 + 0.5 * np.sin(an * 46 + 3 * np.sin(an * 9)) * np.sin(an * 17 + 1.7); e = 0.03
    iris = mix(np.tile(hexc('#3a1a12'), (n, n, 1)), hexc('#a65a2c'), step(0.35, -0.75, y / 0.0535) * 0.9); iris = mix(iris, hexc('#f0b169'), 0.55 * step(0.2, -0.9, y / 0.0535) * step(0.45, 0.72, r) * step(1.0, 0.8, r) * (0.55 + 0.45 * fib)); iris = mix(iris, hexc('#1a0b0a'), step(0.8, 0.97, r) * 0.95); iris = mix(iris, hexc('#0f0608'), step(0.47, 0.4, r)); iris = mix(iris, hexc('#0f0608'), 0.45 * step(-0.1, 0.95, y / 0.0535)); px = mix(px, iris, step(1 + e, 1 - e, r))
    glow = lambda cx, cy, a, b, k: step(1.12, 0.88, np.hypot((x - cx) / a, (y - cy) / b)) * k; w = hexc('#ffffff'); px = mix(px, w, glow(-0.0185, 0.0215, 0.0135, 0.0155, 1.0)); px = mix(px, w, glow(0.0195, -0.021, 0.0062, 0.0062, 0.95)); px = mix(px, w, glow(0.0245, -0.008, 0.0028, 0.0028, 0.8)); return px
def paint_hair(w=256, h=512): # strands run from top to bottom of the picture; it repeats sideways
    x = np.arange(w) / w; q = sum(a * np.sin(2 * PI * (f * x + p)) for f, a, p in ((5, 0.5, 0.1), (11, 0.6, 0.4), (23, 0.7, 0.7), (41, 0.8, 0.2), (67, 0.7, 0.9), (97, 0.5, 0.5))); q = (q - q.min()) / (q.max() - q.min()); v = 1 - (np.arange(h)[:, None] + 0.5) / h; wav = 0.02 * np.sin(2 * PI * 5 * x) + 0.03 * (q - 0.5); px = np.tile(hexc('#221619'), (h, w, 1)); px = mix(px, hexc('#150c0f'), 0.55 * (1 - q)[None] * np.ones((h, 1)) + 0.25 * step(0.12, 0.0, v)); px = mix(px, hexc('#432a28'), 0.7 * step(0.55, 1.0, v) * (0.4 + 0.6 * q)[None]); px = mix(px, hexc('#8a686c'), (0.55 * bell(v - 0.33 - wav, 0.055) + 0.2 * bell(v - 0.45 - wav, 0.03)) * (0.25 + 0.75 * q)[None]); return px, np.tile(q, (h, 1))
def bump(H, k): dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * k; dy = np.gradient(H, axis=0) * 2 * k; n = np.stack([-dx, -dy, np.ones_like(H)], -1); return unit(n) * 0.5 + 0.5
def paint_knit(cx=32, cy=24): # four stitches wide, 64 rows high; the lowest ten rows are ribbing
    red, rib, cream, navy = [hexc(c) for c in ('#d62c40', '#c8223a', '#fff6ea', '#2a3b74')]; pat = [red] * 5 + [cream] + [navy] * 3 + [cream] + [red] * 2; row = lambda r: rib if r < RIBS else pat[(r - RIBS) % 12]; W, Hh = 4 * cx, ROWS * cy; y, x = np.mgrid[0:Hh, 0:W]; col = np.floor(x / cx).astype(int); a = (x + 0.5) / cx - col; a = a * 2 - 1; r0 = np.floor(y / cy).astype(int); b = (y + 0.5) / cy - r0; best = np.full((Hh, W), -1.0); own = r0.copy()
    for k in (-1, 0, 1):
        for s in (-1, 1): dy = b - 0.5 - k; dx = a - s * (0.5 + 0.3 * dy); d = (dx / 0.5) ** 2 + (dy / 0.92) ** 2; h = np.sqrt(np.maximum(1 - d, 0)) - 0.22 * dy; h = np.where(d < 1, h, -1); m = h > best; best = np.where(m, h, best); own = np.where(m, np.clip(r0 + k, 0, ROWS - 1), own)
    h = clip(best * 0.8 + 0.2, 0, 1.2); inrib = y < RIBS * cy; wave = 0.5 + 0.5 * np.cos(2 * PI * (x + 0.5) / (2 * cx)); h = np.where(inrib, 0.62 * wave ** 0.7 + 0.24 * h * wave, h); C = np.array([row(r) for r in range(ROWS)])[own]; C = np.where(inrib[..., None], rib, C); C = C * (0.6 + 0.42 * clip(h))[..., None]; return clip(C), bump(np.where(inrib, h * 1.5, h), 1.5)
def paint_cotton(n=128): y, x = np.mgrid[0:n, 0:n]; k = 16; w = np.where((np.floor(x / n * k) + np.floor(y / n * k)) % 2 == 0, np.abs(np.sin(PI * x / n * k)), np.abs(np.sin(PI * y / n * k))); return np.tile(hexc('#fbf6ec'), (n, n, 1)) * (0.93 + 0.07 * w)[..., None], bump(w, 0.35)
def paint_glass(n=256): y, x = np.mgrid[0:n, 0:n] / n; d = x * 0.8 + y * 0.6; return np.concatenate([np.ones((n, n, 3)), (0.035 + 0.2 * step(0.035, 0.0, np.abs(d - 1.0) - 0.05) + 0.14 * step(0.03, 0.0, np.abs(d - 1.115) - 0.012) + 0.1 * step(0.03, 0.0, np.abs(d - 0.36) - 0.03))[..., None]], -1)
HC, HH = paint_hair(); KC, KN = paint_knit(); CC, CN = paint_cotton()
TEX = dict(hair=lambda: image('hair', HC), knit=lambda: image('knit', KC), cotton=lambda: image('cotton', CC), glass=lambda: image('glass', paint_glass()), skin=lambda: image('face', paint_face()), eye=lambda: image('eye', paint_eye()), teeth=lambda: image('teeth', np.repeat(np.array([[hexc('#fffaf2'), hexc('#ef7f86')]]), 2, 0).repeat(8, 0).repeat(8, 1)))
BUMP = dict(hair=lambda: image('hair_n', bump(HH, 1.5), True), knit=lambda: image('knit_n', KN, True), cotton=lambda: image('cotton_n', CN, True)); COL = dict(skin='#ffffff', eye='#ffffff', teeth='#ffffff', line='#2c191a'); ROUGH = dict(skin=0.52, eye=0.08, teeth=0.2, line=0.6, hair=0.42, knit=0.92, cotton=0.9, gold=0.22, bits=0.25, glass=0.05)

# ---------- into Blender ----------
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; to_b = lambda V: np.stack([V[:, 0], -V[:, 2], V[:, 1]], -1)
def material(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*(hexc(COL.get(n, '#cccccc')) ** 2.2), 1); b.inputs['Roughness'].default_value = ROUGH.get(n, 0.5); b.inputs['Metallic'].default_value = 1.0 if n == 'gold' else 0.0
    T, L = m.node_tree.nodes, m.node_tree.links; vc = T.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mul = T.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1; mul.inputs[6].default_value = (1, 1, 1, 1); L.new(mul.inputs[7], vc.outputs['Color']); L.new(b.inputs['Base Color'], mul.outputs[2])
    if n in TEX:
        t = T.new('ShaderNodeTexImage'); t.image = TEX[n](); L.new(mul.inputs[6], t.outputs['Color'])
        if n == 'glass': L.new(b.inputs['Alpha'], t.outputs['Alpha'])
    if n in BUMP: t = T.new('ShaderNodeTexImage'); t.image = BUMP[n](); q = T.new('ShaderNodeNormalMap'); L.new(q.inputs['Color'], t.outputs['Color']); L.new(b.inputs['Normal'], q.outputs['Normal'])
    return m
# soft shadows in the corners, kept as a colour of every point: what is hidden from the sky gets darker and warmer
def shade(rays=28, far=0.34):
    solid = [p for p in PARTS if p.mat not in ('glass', 'line', 'gold') and p.name not in ('finger', 'nail')]; V, F, o = [], [], 0
    for p in solid: V.append(p.V); F += [tuple(int(i) + o for i in q) for q in p.F]; o += len(p.V)
    tree = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); g = (1 + 5 ** 0.5) / 2; i = np.arange(rays) + 0.5; z = 1 - i / rays; D = np.stack([np.sqrt(1 - z * z) * np.cos(2 * PI * i / g), np.sqrt(1 - z * z) * np.sin(2 * PI * i / g), z], -1)
    for p in PARTS:
        me = bpy.data.meshes.new('n'); me.from_pydata(p.V.tolist(), [], [tuple(int(i) for i in q) for q in p.F]); N = np.empty(len(p.V) * 3, np.float32); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3).astype(float); bpy.data.meshes.remove(me); p.N = N; p.shade = np.ones(len(p.V))
        if not p.ao or p.name in ('finger', 'nail'): continue
        for k in range(len(p.V)):
            n = N[k]; t = unit(np.cross(n, A(0, 1, 0) if abs(n[1]) < 0.9 else A(1, 0, 0))); b = np.cross(n, t); W = D[:, [0]] * t + D[:, [1]] * b + D[:, [2]] * n; s = Vector(p.V[k] + n * 0.004); lit = 0.0
            for d, c in zip(W, D[:, 2]): h = tree.ray_cast(s, Vector(d), far); lit += c * (1 if h[3] is None else (h[3] / far) ** 0.8)
            p.shade[k] = lerp(1, lit / D[:, 2].sum(), p.ao)
        if p.name == 'face': p.shade[ROW < LIP1] = 1; r = np.hypot((np.abs(FACE[:, 0]) - EX) / EA / 1.1, (FACE[:, 1] - EY) / EB / 1.2); p.shade = lerp(np.ones(len(r)), p.shade, np.where(FACE[:, 2] > 0, step(0.95, 1.5, r), 1))
        q = p.shade.copy(); nb, ct = np.zeros(len(q)), np.zeros(len(q))
        for f in p.F:
            for a, b in zip(f, f[1:] + f[:1]): nb[a] += q[b]; nb[b] += q[a]; ct[a] += 1; ct[b] += 1
        p.shade = 0.4 * q + 0.6 * nb / np.maximum(ct, 1)
import time; T0_ = time.time(); shade(); print('SHADE', round(time.time() - T0_, 1), 's')
WARM = dict(skin='#cc6a50', knit='#5a1020', cotton='#9a8a86', hair='#0a0506', eye='#9a8fb8')
def pack(parts, name): # several parts of one material become one
    bones = sorted({b for p in parts for b in (p.bone if isinstance(p.bone, dict) else {p.bone: 1})}); q = Part.__new__(Part); q.name, q.mat, q.morph = name, parts[0].mat, {}; o = 0; q.F = []; q.bone = {b: np.concatenate([np.broadcast_to(np.asarray((p.bone if isinstance(p.bone, dict) else {p.bone: 1.0}).get(b, 0.0), float), len(p.V)) for p in parts]) for b in bones}
    for p in parts: q.F += [tuple(int(i) + o for i in f) for f in p.F]; o += len(p.V)
    q.V, q.col, q.shade = [np.concatenate([getattr(p, k) for p in parts]) for k in ('V', 'col', 'shade')]; q.uv = np.concatenate([p.uv if p.uv is not None else np.zeros((len(p.V), 2)) for p in parts]); return q
LOOSE = ('finger', 'nail'); groups = {}
for p in PARTS: groups.setdefault(p.name if p.morph or p.name in LOOSE else p.mat, []).append(p)
PARTS = [g[0] if len(g) == 1 else pack(g, k) for k, g in groups.items()]
MATS = {}; OBJ = []
for p in PARTS:
    me = bpy.data.meshes.new(p.name); me.from_pydata(to_b(p.V).tolist(), [], [tuple(int(i) for i in q) for q in p.F]); me.update(); o = bpy.data.objects.new(p.name, me); SC.collection.objects.link(o); OBJ.append(o); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.materials.append(MATS.setdefault(p.mat, MATS.get(p.mat) or material(p.mat)))
    if p.uv is not None: l = me.uv_layers.new(name='UVMap'); ix = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', ix); l.data.foreach_set('uv', p.uv[ix].astype(np.float32).ravel())
    k = lerp(hexc(WARM.get(p.mat, '#3a2a2c')), A(1, 1, 1), clip(p.shade * 1.12)[:, None] ** 0.9); c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[(p.col * k) ** 2.2, np.ones(len(k))].astype(np.float32).ravel()); me.color_attributes.active_color = c
    if p.name in ('finger', 'nail'): o.hide_render = True
    if p.morph:
        o.shape_key_add(name='Basis', from_mix=False)
        for k, V in p.morph.items(): q = o.shape_key_add(name=k, from_mix=False); q.data.foreach_set('co', to_b(V).astype(np.float32).ravel()); q.value = 0
# ---------- the skeleton: every joint sits where the game's own joint is ----------
d = A(math.sin(REST), -math.cos(REST), 0); m_ = A(-1, 1, 1); L_ = dict(sh=HIP + SH, el=HIP + SH + d * EL, hand=HIP + SH + d * 0.42, leg=A(0.1, 0.66, 0), foot=A(0.118, 0.05, 0), hair1=HEAD + A(0.325, 0.3, 0.02), hair2=HEAD + A(0.35, 0.06, 0.04), tip=HEAD + A(0.33, -0.2, 0.05))
JOINTS = dict(hip=(HIP, HIP + A(0, 0.15, 0), None), chest=(HIP + A(0, 0.15, 0), HEAD, 'hip'), head=(HEAD, HEAD + A(0, 0.6, 0), 'chest'), hairB1=(HEAD + A(0, 0.3, -0.27), HEAD + A(0, 0.06, -0.335), 'head'), hairB2=(HEAD + A(0, 0.06, -0.335), HEAD + A(0, -0.2, -0.3), 'hairB1'))
for n, f in (('L', A(1, 1, 1)), ('R', m_)): JOINTS.update({'sh' + n: (L_['sh'] * f, L_['el'] * f, 'chest'), 'el' + n: (L_['el'] * f, L_['hand'] * f, 'sh' + n), 'leg' + n: (L_['leg'] * f, L_['foot'] * f, None), f'hair{n}1': (L_['hair1'] * f, L_['hair2'] * f, 'head'), f'hair{n}2': (L_['hair2'] * f, L_['tip'] * f, f'hair{n}1')})
arm_data = bpy.data.armatures.new('dmd'); rig = bpy.data.objects.new('dmd', arm_data); SC.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, (a, b, up) in JOINTS.items(): e = arm_data.edit_bones.new(n); e.head, e.tail = [Vector(to_b(np.array([v]))[0].tolist()) for v in (a, b)]; e.parent = arm_data.edit_bones[up] if up else None
bpy.ops.object.mode_set(mode='OBJECT'); rig['rest'] = REST
for o, p in zip(OBJ, PARTS):
    if p.name in LOOSE: continue
    o.parent = rig; o.modifiers.new('rig', 'ARMATURE').object = rig; W = p.bone if isinstance(p.bone, dict) else {p.bone: 1.0}
    for b, w in W.items():
        w = np.broadcast_to(np.asarray(w, float), len(p.V)); g = o.vertex_groups.new(name=b); q = np.round(np.clip(w, 0, 1), 3)
        for v in np.unique(q[q > 0.004]): g.add(np.nonzero(q == v)[0].tolist(), float(v), 'REPLACE')
print('MADE', {p.name: (len(p.V), len(p.F)) for p in PARTS})

# ---------- pictures ----------
def shoot(folder, looks, size=(640, 760)):
    SC.render.engine = 'BLENDER_EEVEE'; SC.eevee.taa_render_samples = 16; SC.view_settings.view_transform = 'Standard'; SC.render.resolution_x, SC.render.resolution_y = size; w = bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.95, 0.9, 0.82, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.62
    for loc, e, s in (((-2.2, -3, 3.2), 105, 2.0), ((2.6, -2.4, 1.2), 42, 2.5), ((0.4, 3, 2.4), 60, 1.5)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; q = bpy.data.objects.new('l', l); q.location = loc; q.rotation_euler = (Vector((0, 0, 0.3)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); SC.collection.objects.link(q)
    c = bpy.data.cameras.new('c'); c.lens = 85; cam = bpy.data.objects.new('c', c); SC.collection.objects.link(cam); SC.camera = cam
    for name, yaw, dist, aim, keys in looks:
        for o in OBJ:
            if o.data.shape_keys:
                for k in o.data.shape_keys.key_blocks: k.value = keys.get(k.name, 0)
        t = Vector((0, 0, aim)); cam.location = t + Vector((math.sin(yaw) * dist, -math.cos(yaw) * dist, 0.02 * dist)); cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler(); SC.render.filepath = os.path.join(folder, name + '.png'); bpy.ops.render.render(write_still=True)
def export():
    for o in OBJ:
        o.hide_render = False
        for k in o.data.shape_keys.key_blocks if o.data.shape_keys else []: k.value = 0
    os.makedirs(os.path.join(HERE, '..', 'models'), exist_ok=True); out = os.path.join(HERE, '..', 'models', 'dmd.glb'); bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=False, export_skins=True, export_morph=True, export_morph_normal=True, export_animations=False, export_extras=True, export_image_format='WEBP', export_image_quality=90, export_vertex_color='ACTIVE', export_cameras=False, export_lights=False, export_tangents=False, export_rest_position_armature=True); print('GLB', round(os.path.getsize(out) / 1e6, 2), 'MB'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'dmd.blend'), compress=True)
if not ARGS or 'glb' in ARGS: export(); ARGS = [a for a in ARGS if a != 'glb']
if ARGS: shoot(ARGS[0], eval(ARGS[1]) if len(ARGS) > 1 else [('front', 0, 7, 1.0, {}), ('side', 0.7, 7, 1.0, {})])

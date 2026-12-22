#!/usr/bin/env python3
"""Bake character animation clips for the Investor RNG rig.

Reads CC0 motion from two glTF files, retargets it to the 15-joint rig of the
game (same joint names as a Roblox R15 character) and writes src/25-clips.js
plus tools/clips.json (plain numbers, for the Roblox port).

  python3 -I tools/bake_clips.py <KayKit .glb> <RobotExpressive.glb>
"""
import sys, os, json, struct, base64
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------- quaternion helpers, [x, y, z, w] ----------
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz])
def qinv(q): return np.array([-q[0], -q[1], -q[2], q[3]])
def qrot(q, v):
    u = q[:3]; t = 2*np.cross(u, v); return v + q[3]*t + np.cross(u, t)
def axang(ax, a): ax = np.array(ax, float); s = np.sin(a/2); return np.array([*(ax*s), np.cos(a/2)])
def norm(v): n = np.linalg.norm(v); return v/n if n > 1e-9 else v
def between(a, b):
    a, b = norm(a), norm(b); c = np.dot(a, b)
    if c < -.9999: return axang([1, 0, 0], np.pi)
    return norm(np.array([*np.cross(a, b), 1+c]))
def slerp(a, b, t):
    d = np.dot(a, b)
    if d < 0: b, d = -b, -d
    if d > .9995: return norm(a+(b-a)*t)
    th = np.arccos(d); return (np.sin((1-t)*th)*a+np.sin(t*th)*b)/np.sin(th)
def from_axes(x, y, z):
    m = np.stack([x, y, z], 1); t = np.trace(m)
    if t > 0: s = np.sqrt(t+1)*2; q = [(m[2,1]-m[1,2])/s, (m[0,2]-m[2,0])/s, (m[1,0]-m[0,1])/s, s/4]
    elif m[0,0] > m[1,1] and m[0,0] > m[2,2]: s = np.sqrt(1+m[0,0]-m[1,1]-m[2,2])*2; q = [s/4, (m[0,1]+m[1,0])/s, (m[0,2]+m[2,0])/s, (m[2,1]-m[1,2])/s]
    elif m[1,1] > m[2,2]: s = np.sqrt(1+m[1,1]-m[0,0]-m[2,2])*2; q = [(m[0,1]+m[1,0])/s, s/4, (m[1,2]+m[2,1])/s, (m[0,2]-m[2,0])/s]
    else: s = np.sqrt(1+m[2,2]-m[0,0]-m[1,1])*2; q = [(m[0,2]+m[2,0])/s, (m[1,2]+m[2,1])/s, s/4, (m[1,0]-m[0,1])/s]
    return norm(np.array(q))

# ---------- glTF ----------
class Glb:
    def __init__(s, path):
        d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
        s.j = json.loads(d[20:20+n]); s.bin = d[20+n+8:]; s.nodes = s.j['nodes']
        s.parent = {c: i for i, nd in enumerate(s.nodes) for c in nd.get('children', [])}
        s.anims = {a['name']: a for a in s.j['animations']}
        s.order = []
        def walk(i):
            s.order.append(i)
            for c in s.nodes[i].get('children', []): walk(c)
        for r in s.j['scenes'][0]['nodes']: walk(r)
    def acc(s, i):
        a = s.j['accessors'][i]; bv = s.j['bufferViews'][a['bufferView']]
        t = {5126: np.float32, 5122: np.int16, 5120: np.int8, 5121: np.uint8, 5123: np.uint16}[a['componentType']]
        k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; off = bv.get('byteOffset', 0)+a.get('byteOffset', 0)
        x = np.frombuffer(s.bin, t, a['count']*k, off).reshape(-1, k).astype(float)
        if a.get('normalized'): x = np.maximum(x/{5122: 32767, 5120: 127, 5121: 255, 5123: 65535}[a['componentType']], -1)
        return x
    def find(s, name, joint=True):
        c = [i for i, n in enumerate(s.nodes) if n.get('name') == name]
        c.sort(key=lambda i: 'mesh' in s.nodes[i]); return c[0]
    def tracks(s, name):
        a = s.anims[name]; tr = {}; dur = 0
        for c in a['channels']:
            sm = a['samplers'][c['sampler']]; t = s.acc(sm['input'])[:, 0]; v = s.acc(sm['output']); dur = max(dur, t[-1])
            tr[(c['target']['node'], c['target']['path'])] = (t, v)
        return tr, dur
    def pose(s, tr, time):
        W, Ps, Sc = {}, {}, {}
        for i in s.order:
            n = s.nodes[i]
            T = np.array(n.get('translation', [0, 0, 0]), float); R = np.array(n.get('rotation', [0, 0, 0, 1]), float); S = np.array(n.get('scale', [1, 1, 1]), float)
            for path in ('translation', 'rotation'):
                if tr and (i, path) in tr:
                    t, v = tr[(i, path)]; k = int(np.clip(np.searchsorted(t, time, 'right')-1, 0, len(t)-1)); k2 = min(k+1, len(t)-1)
                    f = 0 if k2 == k else np.clip((time-t[k])/(t[k2]-t[k]), 0, 1)
                    if path == 'rotation': R = slerp(norm(v[k]), norm(v[k2]), f)
                    else: T = v[k]+(v[k2]-v[k])*f
            p = s.parent.get(i)
            if p is None: W[i], Ps[i], Sc[i] = R, T, S
            else: W[i] = qmul(W[p], R); Ps[i] = Ps[p]+qrot(W[p], T*Sc[p]); Sc[i] = Sc[p]*S
        return W, Ps

# ---------- target rig ----------
J = ['LowerTorso', 'UpperTorso', 'Head', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand', 'RightUpperArm', 'RightLowerArm', 'RightHand',
     'LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot', 'RightUpperLeg', 'RightLowerLeg', 'RightFoot']
PAR = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13]
REST = np.array([[0, 1.04, 0], [0, 1.26, 0], [0, 2.02, 0], [.745, 1.80, 0], [.745, 1.44, 0], [.745, 1.10, 0], [-.745, 1.80, 0], [-.745, 1.44, 0], [-.745, 1.10, 0],
                 [.255, 1.0, 0], [.255, .56, 0], [.255, .16, 0], [-.255, 1.0, 0], [-.255, .56, 0], [-.255, .16, 0]])
SOLE = [np.array([x, -.16, z]) for x in (-.2, .2) for z in (-.2, .32)]
LEG = 1.0
def fk(world, root):
    P = [None]*15
    for j in range(15):
        p = PAR[j]; P[j] = root+REST[0] if p < 0 else P[p]+qrot(world[p], REST[j]-REST[p])
    return P
def soles(world, P): return [min(((P[f]+qrot(world[f], c))[1], (P[f]+qrot(world[f], c))[2]) for c in SOLE) for f in (11, 14)]

def bake(frames, dur, fps, loop, ground, inplace=True, arms=0):
    """frames: list of (world quats[15], root offset). Returns the local tracks."""
    lo = []
    for w, r in frames: P = fk(w, r); lo.append(min(s[0] for s in soles(w, P)))
    out = []
    for k, (w, r) in enumerate(frames):
        r = r.copy()
        if ground == 'stick': r[1] -= lo[k]
        elif ground == 'min': r[1] -= min(lo)
        if inplace: r[0] = r[2] = 0
        loc = []
        for j in range(15): q = w[j] if PAR[j] < 0 else qmul(qinv(w[PAR[j]]), w[j]); loc.append(q)
        if arms: loc[3] = qmul(axang([0, 0, 1], -arms), loc[3]); loc[6] = qmul(axang([0, 0, 1], arms), loc[6])
        loc = [q if q[3] >= 0 else -q for q in loc]
        out.append((r, loc))
    return out
def stride(frames, dt):
    """Ground speed of the planted foot: the speed the character has to move at."""
    v = []
    for k in range(len(frames)):
        (w, r), (w2, r2) = frames[k], frames[(k+1) % len(frames)]
        P, Q = fk(w, r), fk(w2, r2)
        for f in (11, 14):
            a = (P[f]+qrot(w[f], np.array([0, -.16, .1]))); b = (Q[f]+qrot(w2[f], np.array([0, -.16, .1])))
            other = 14 if f == 11 else 11; oa = (P[other]+qrot(w[other], np.array([0, -.16, .1])))
            if a[1] <= oa[1] and b[2] < a[2]: v.append((a[2]-b[2])/dt)
    return float(np.median(v)) if v else 0

def retarget_a(g, name, fps, loop, ground, t0=0, t1=None, arms=0):
    """Skeleton with a clean T-pose: transfer the world rotation away from the rest pose."""
    b = {'LowerTorso': 'hips', 'UpperTorso': 'chest', 'Head': 'head'}
    for s, S in (('l', 'Left'), ('r', 'Right')):
        b.update({S+'UpperArm': 'upperarm.'+s, S+'LowerArm': 'lowerarm.'+s, S+'Hand': 'hand.'+s, S+'UpperLeg': 'upperleg.'+s, S+'LowerLeg': 'lowerleg.'+s, S+'Foot': 'foot.'+s})
    ids = [g.find(b[j]) for j in J]; W0, P0 = g.pose(None, 0)
    A = []
    for j, nm in enumerate(J):
        if 'Arm' in nm or 'Hand' in nm: A.append(axang([0, 0, 1], np.pi/2 if nm.startswith('Left') else -np.pi/2))
        elif 'Leg' in nm: A.append(between(np.array([0, -1., 0]), P0[ids[j+1]]-P0[ids[j]]))
        else: A.append(np.array([0, 0, 0, 1.]))
    sc = LEG/(P0[g.find('upperleg.l')][1]); tr, dur = g.tracks(name); t1 = dur if t1 is None else t1; dur = t1-t0
    n = max(2, round(dur*fps)); fr = []
    for k in range(n if loop else n+1):
        W, P = g.pose(tr, t0+dur*k/n); w = [norm(qmul(qmul(W[i], qinv(W0[i])), a)) for i, a in zip(ids, A)]
        fr.append((w, (P[ids[0]]-P0[ids[0]])*sc))
    return finish(fr, dur, n, loop, ground, arms)

def retarget_b(g, name, fps, loop, ground, t0=0, t1=None, arms=0):
    """Skeleton without a T-pose: rebuild the limbs from the joint positions."""
    W0, P0 = g.pose(None, 0); f = g.find; tr, dur = g.tracks(name); t1 = dur if t1 is None else t1; dur = t1-t0
    n = max(2, round(dur*fps)); fr = []; hold = {}
    leg0 = P0[f('UpperLeg.L')][1]-P0[f('Foot.L')][1]; sc = LEG/leg0
    def limb(key, a, b, c, side, bend):
        u, v = norm(b-a), norm(c-b); h = np.cross(u, v)
        if np.linalg.norm(h) > .12: x = norm(h)*bend; hold[key] = x
        else: x = hold.get(key, np.array([1., 0, 0]))
        res = []
        for d in (u, v):
            y = -d; xx = norm(x-y*np.dot(x, y)); res.append(from_axes(xx, y, np.cross(xx, y)))
        return res
    for k in range(n if loop else n+1):
        W, P = g.pose(tr, t0+dur*k/n); w = [None]*15; D = lambda nm: norm(qmul(W[f(nm)], qinv(W0[f(nm)])))
        w[0] = D('Hips'); w[1] = D('Torso'); w[2] = D('Head')
        for s, o in (('L', 0), ('R', 3)):
            a = limb('a'+s, P[f('UpperArm.'+s)], P[f('LowerArm.'+s)], P[f('Palm2.'+s)], s, -1); w[3+o], w[4+o] = a; w[5+o] = a[1]
            l = limb('l'+s, P[f('UpperLeg.'+s)], P[f('LowerLeg.'+s)], P[f('LowerLeg.%s_end' % s)], s, 1); w[9+o], w[10+o] = l; w[11+o] = D('Foot.'+s)
        fr.append((w, (P[f('Hips')]-P0[f('Hips')])*sc))
    return finish(fr, dur, n, loop, ground, arms)

def finish(fr, dur, n, loop, ground, arms):
    sp = stride(fr, dur/n) if loop else 0
    return dict(n=len(fr), dur=round(dur, 4), loop=int(loop), speed=round(sp, 3), frames=bake(fr, dur, n, loop, ground, arms=arms))

if __name__ == '__main__':
    A, B = Glb(sys.argv[1]), Glb(sys.argv[2]); C = {}
    a = lambda out, src, fps, loop, ground, **k: C.__setitem__(out, retarget_a(A, src, fps, loop, ground, **k))
    b = lambda out, src, fps, loop, ground, **k: C.__setitem__(out, retarget_b(B, src, fps, loop, ground, **k))
    # arms = how far the arms are pulled towards the body (radians): the source bodies are wider than ours
    a('idle', 'Idle', 15, 1, 'stick', arms=.5)
    a('walk', 'Walking_A', 24, 1, 'stick', arms=.45)
    a('run', 'Running_A', 30, 1, 'min', arms=.5)
    a('jump', 'Jump_Start', 24, 0, None); a('air', 'Jump_Idle', 12, 1, None); a('land', 'Jump_Land', 24, 0, 'stick', arms=.3)
    a('sitFloor', 'Sit_Floor_Idle', 10, 1, None)
    a('cheer', 'Cheer', 20, 0, 'stick'); a('interact', 'Interact', 20, 0, 'stick', arms=.35)
    a('use', 'Use_Item', 20, 0, 'stick', arms=.4); a('throw', 'Throw', 24, 0, 'stick'); a('raise', 'Spellcast_Raise', 18, 0, 'stick')
    b('robot', 'Dance', 20, 1, 'stick'); b('wave', 'Wave', 20, 0, 'stick'); b('thumbs', 'ThumbsUp', 20, 0, 'stick'); b('yes', 'Yes', 15, 0, 'stick'); b('no', 'No', 15, 0, 'stick')
    total = 0; js = []; plain = {}
    for nm, c in C.items():
        buf = []
        for r, loc in c['frames']:
            buf += [int(round(np.clip(v, -3.9, 3.9)*8192)) for v in r]
            for q in loc: buf += [int(round(np.clip(v, -1, 1)*32767)) for v in q[:3]]
        s = base64.b64encode(np.array(buf, '<i2').tobytes()).decode(); total += len(s)
        js.append("%s: [%d, %g, %d, %g, '%s']" % (nm, c['n'], c['dur'], c['loop'], c['speed'], s))
        plain[nm] = dict(length=c['dur'], loop=bool(c['loop']), speed=c['speed'], frames=[dict(root=[round(float(v), 4) for v in r], rot=[[round(float(v), 4) for v in q] for q in loc]) for r, loc in c['frames']])
        print('%-9s %3d frames %.2fs speed %.2f' % (nm, c['n'], c['dur'], c['speed']))
    open(os.path.join(HERE, '..', 'src', '25-clips.js'), 'w').write(
        "/* ================= ANIMATION CLIPS =================\n   Made by tools/bake_clips.py. Motion: KayKit by Kay Lousberg and RobotExpressive by Tomas Laulhe, both CC0.\n   name: [frames, seconds, loop, ground speed, data: per frame root xyz /8192, then 15 joint quaternions xyz /32767] */\nconst CLIPD = {\n  " + ',\n  '.join(js) + '\n};\n')
    json.dump(dict(joints=J, parents=PAR, rest=REST.tolist(), clips=plain), open(os.path.join(HERE, 'clips.json'), 'w'), separators=(',', ':'))
    print('base64 KB', total//1024)

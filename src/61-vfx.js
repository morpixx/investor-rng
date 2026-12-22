/* ================= EFFECT KIT =================
   One set of effects for the reveal, the battle and the city. Rules and Roblox equivalents: docs/vfx.
   All particles of a scene are one draw call: every shape is drawn by the same small shader, light is added, smoke covers.
   A hit has layers: flash (2 to 3 frames), ring, core, sparks, cubes, smoke. */
const FK = { glow: 0, streak: 1, ring: 2, star: 3, smoke: 4, slash: 5, cube: 6, core: 7, plus: 8, bolt: 9, gate: 10, hole: 11, shield: 12, bar: 13 };
const FXN = 420, fxE = { o: u => 1 - Math.pow(1 - u, 3), i: u => u * u, l: u => u, b: u => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) };
let fxMat = null, fxGeo = null;
function fxMaterial() {
  return fxMat || (fxMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 iP;attribute vec4 iD,iS,iC,iE;varying vec2 u;varying vec4 k,e;
void main(){vec2 q=position.xy;u=q;k=iC;e=iE;float c=cos(iS.z),s=sin(iS.z);vec4 m;
if(iD.w<.5){vec2 r=q*iS.xy;m=modelViewMatrix*vec4(iP,1.);m.xy+=vec2(c*r.x-s*r.y,s*r.x+c*r.y);}
else if(iD.w<1.5){m=modelViewMatrix*vec4(iP,1.);vec3 d=(modelViewMatrix*vec4(iD.xyz,0.)).xyz;float l=length(d.xy);vec2 a=l>1e-4?d.xy/l:vec2(0.,1.);m.xyz+=vec3(-a.y,a.x,0.)*q.x*iS.x+normalize(d+vec3(0.,0.,1e-5))*q.y*iS.y;}
else{vec2 r=q*iS.xy;m=modelViewMatrix*vec4(iP+vec3(c*r.x-s*r.y,0.,s*r.x+c*r.y),1.);}
gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 u;varying vec4 k,e;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec2 p=u;float r=length(p),t=e.y,sd=e.w*19.,a=0.,K=e.x+.5;vec3 c=k.rgb,w=vec3(max(max(c.r,c.g),c.b))*.5+.75;
if(K<1.)a=pow(max(0.,1.-r),2.4);
else if(K<2.){float y=1.-abs(p.y);float d=abs(p.x)/max(.04,y);a=smoothstep(1.,.35,d);c=mix(w,c,smoothstep(.15,.7,d));}
else if(K<3.){float th=mix(.2,.035,t),d=abs(r-(.96-th*.5))/(th*.5);a=smoothstep(1.,.6,d);float q=n(p/max(r,.01)*2.6+sd);a*=smoothstep(t*1.7-.75,t*1.7-.55,q);c=mix(w,c,smoothstep(0.,.3,t+d*.5));}
else if(K<4.){float s=.045/(abs(p.x)*abs(p.y)*2.2+.012+r*r*.12);a=clamp(s*pow(max(0.,1.-r),1.6),0.,1.);c=mix(c,w,smoothstep(.35,.9,a));}
else if(K<5.){float q=n(p*1.9+sd)*.65+n(p*4.7+sd)*.35,d=r+(q-.5)*.6;a=smoothstep(.84,.76,d)*smoothstep(t*1.2-.25,t*1.2-.1,q);c*=mix(.62,1.12,smoothstep(-.1,.1,p.y*.8-p.x*.3+(q-.5)*.9));}
else if(K<6.){float g=atan(p.x,p.y)/3.14159,hd=mix(-.72,.72,smoothstep(0.,.42,t)),tl=mix(-.72,.8,smoothstep(.22,1.,t));float in1=length(p-vec2(0.,-.26))/.86,d=clamp((in1-1.)/.36,0.,1.);
 a=smoothstep(1.,.97,r)*smoothstep(1.,1.05,in1)*smoothstep(tl,tl+.3,g+(n(p*7.+sd)-.5)*.35)*smoothstep(hd+.02,hd-.02,g);c=mix(c,w*1.15,smoothstep(.45,.8,d));c=mix(c*.22,c,smoothstep(.02,.2,d));}
else if(K<7.){vec2 q=abs(p);float m=max(q.x,q.y);a=smoothstep(.98,.9,m);c*=mix(.55,1.25,step(0.,p.x+p.y));c=mix(c,w,step(.72,m)*.35);}
else if(K<8.){vec2 d=p/max(r,.01);float R=.42+.56*pow(n(d*3.1+sd),1.3)+.0,g=r/R,ho=smoothstep(.2,1.,t)*1.05;a=smoothstep(1.,.95,g)*smoothstep(ho-.04,ho+.02,g+(n(p*4.+sd)-.5)*.3);c=mix(w*1.25,c,smoothstep(.15,.7,g+t*.7));c=mix(c,c*.3,smoothstep(.84,.9,g));}
else if(K<9.){vec2 q=abs(p);a=max(step(q.x,.3)*step(q.y,.9),step(q.y,.3)*step(q.x,.9));}
else if(K<10.){float f=floor(t*7.),x=(n(vec2(p.y*2.6+sd,f*3.7))-.5)*1.3+(n(vec2(p.y*8.+sd,f*5.1))-.5)*.5;x*=1.-p.y*p.y;float d=abs(p.x-x);a=smoothstep(.13,.03,d)+smoothstep(.55,.0,d)*.28;c=mix(c,w*1.3,smoothstep(.12,.03,d));}
else if(K<11.){a=(exp(-p.x*p.x*7.)*.6+exp(-p.x*p.x*90.))*smoothstep(1.,.45,abs(p.y));c=mix(c,w*1.2,exp(-p.x*p.x*60.));}
else if(K<12.){float g=atan(p.y,p.x);float s=n(vec2(cos(g+r*5.-t*30.),sin(g+r*5.-t*30.))*2.2+r*3.);float d=smoothstep(.98,.4,r)*(.25+.95*s)*smoothstep(.34,.44,r)+exp(-pow((r-.4)*22.,2.))*1.5;c=mix(c,w*1.2,exp(-pow((r-.4)*22.,2.)));a=clamp(d+step(r,.38),0.,1.);c*=smoothstep(.36,.4,r);}
else if(K<13.){float f=smoothstep(.5,.97,r)*step(r,.985);vec2 q=p*5.;q.x+=.5*step(1.,mod(floor(q.y),2.));vec2 g=abs(fract(q)-.5);a=f*.85+step(r,.985)*(.12+smoothstep(.4,.48,max(g.x,g.y))*.22);c=mix(c,w,smoothstep(.9,.96,r));}
else{a=1.;vec2 q=fract(vec2(p.x*2.,p.y*6.));float g=step(.25,q.x)*step(q.x,.75)*step(.3,q.y)*step(q.y,.8);c=mix(c*.18,c,g*step(.45,h(floor(vec2(p.x*2.,p.y*6.))+sd)));}
a*=k.a;if(a<.004)discard;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-e.z));}` }))
}
const fxC = new T.Color(), fxW = new T.Color(1, 1, 1);
class Vfx {
  constructor(scene, order) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.B = {}; [['iP', 3], ['iD', 4], ['iS', 4], ['iC', 4], ['iE', 4]].forEach(([n, s]) => { const a = new T.InstancedBufferAttribute(new Float32Array(FXN * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); this.B[n] = a });
    this.m = new T.Mesh(g, fxMaterial()); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = order || 5; this.m.castShadow = this.m.receiveShadow = false; scene.add(this.m); this.L = []; this.free = []; this.scene = scene
  }
  /* o: k shape, p position, v speed, c colour, c1 end colour, s0 s1 size, h height factor, l life, d delay, a opacity, add 1 light 0 cover,
     g gravity, dr drag, r rotation, vr turn speed, o 1 along its path 2 flat on the ground, e size curve, fi fade in, fo fade out start, to pulled to this point, sw swirl, fl floor height, fn own rule */
  add(o) {
    if (this.L.length >= FXN) return null; const q = this.free.pop() || { p: new T.Vector3(), v: new T.Vector3(), s: new T.Vector3(), c: new T.Color(), c1: new T.Color(), w: new T.Vector3() };
    q.k = o.k || 0; q.p.copy(o.p); q.s.copy(o.p); o.v ? q.v.copy(o.v) : q.v.set(0, 0, 0); q.c.set(o.c === undefined ? 0xffffff : o.c); q.c1.set(o.c1 === undefined ? q.c : o.c1); q.s0 = o.s0 === undefined ? 1 : o.s0; q.s1 = o.s1 === undefined ? q.s0 : o.s1; q.h = o.h || 1; q.l = o.l || .5; q.t = -(o.d || 0); q.a = o.a === undefined ? 1 : o.a;
    q.ad = o.add === undefined ? 1 : o.add; q.g = o.g || 0; q.dr = o.dr || 0; q.r = o.r === undefined ? 0 : o.r; q.vr = o.vr || 0; q.o = o.o || 0; q.e = fxE[o.e || 'o']; q.fi = o.fi || 0; q.fo = o.fo === undefined ? .4 : o.fo; q.to = o.to || null; q.sw = o.sw || 0; q.fl = o.fl === undefined ? null : o.fl; q.fn = o.fn || null; q.sd = Math.random(); q.b = o.b || 1; this.L.push(q); return q
  }
  clear() { while (this.L.length) this.free.push(this.L.pop()); this.m.visible = false }
  update(dt) {
    const L = this.L, { iP, iD, iS, iC, iE } = this.B; let n = 0;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; if (q.t >= q.l) { L[i] = L[L.length - 1]; L.pop(); q.fn = q.to = null; this.free.push(q) } }
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; if (q.t < 0) continue; const x = q.t / q.l;
      if (q.to) { const z = x * x; q.p.lerpVectors(q.s, q.to, z); if (q.sw) { const a = q.sw * z, ox = q.p.x - q.to.x, oy = q.p.y - q.to.y, c = Math.cos(a), s = Math.sin(a); q.p.x = q.to.x + ox * c - oy * s; q.p.y = q.to.y + ox * s + oy * c } q.v.subVectors(q.to, q.p) }
      else { if (q.dr) q.v.multiplyScalar(Math.exp(-q.dr * dt)); q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.fl !== null && q.p.y < q.fl && q.v.y < 0) { q.p.y = q.fl; q.v.y *= -.4; q.v.x *= .6; q.v.z *= .6; q.vr *= .5 } }
      q.r += q.vr * dt; if (q.fn) q.fn(q, x, dt); const sz = q.s0 + (q.s1 - q.s0) * q.e(x), al = q.a * Math.min(1, q.fi ? x / q.fi : 1) * (x > q.fo ? 1 - (x - q.fo) / (1 - q.fo) : 1); if (al <= .004 || sz <= .001) continue; let hh = q.h; if (q.o === 1 && !q.to) hh *= clamp(q.v.length() * .12, .25, 1.6);
      const j = n * 4; iP.array[n * 3] = q.p.x; iP.array[n * 3 + 1] = q.p.y; iP.array[n * 3 + 2] = q.p.z; iD.array[j] = q.v.x; iD.array[j + 1] = q.v.y; iD.array[j + 2] = q.v.z; iD.array[j + 3] = q.o; iS.array[j] = sz; iS.array[j + 1] = sz * hh; iS.array[j + 2] = q.r; iS.array[j + 3] = 0;
      fxC.copy(q.c).lerp(q.c1, x); iC.array[j] = fxC.r * q.b; iC.array[j + 1] = fxC.g * q.b; iC.array[j + 2] = fxC.b * q.b; iC.array[j + 3] = al; iE.array[j] = q.k; iE.array[j + 1] = x; iE.array[j + 2] = q.ad; iE.array[j + 3] = q.sd; n++
    }
    this.m.geometry.instanceCount = n; this.m.visible = n > 0; if (n) [iP, iD, iS, iC, iE].forEach(a => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true })
  }
  /* ---- finished effects. P = power: .5 small, 1 normal, 2 huge ---- */
  sparks(p, c, n, P, o) { P = P || 1; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), y = rnd(-.35, 1), s = rnd(5, 13) * P, q = Math.sqrt(Math.max(0, 1 - y * y)); this.add(Object.assign({ k: FK.streak, o: 1, p, v: fxV.set(Math.cos(a) * q * s, y * s + 1.5 * P, Math.sin(a) * q * s * .6), c: i % 3 ? c : 0xffffff, c1: c, s0: rnd(.035, .07) * Math.sqrt(P), s1: .01, h: rnd(9, 15), l: rnd(.26, .5), dr: 4.5, g: 9, b: 1.5, fo: .5, e: 'i' }, o)) } }
  cubes(p, c, n, P, o) { P = P || 1; for (let i = 0; i < n; i++) this.add(Object.assign({ k: FK.cube, p, v: fxV.set(rnd(-4, 4) * P, rnd(2, 7.5) * P, rnd(-2, 3) * P), c: i % 4 ? c : 0xffffff, s0: rnd(.05, .12) * P, s1: .01, l: rnd(.5, .95), g: 13, dr: .8, r: rnd(0, 3), vr: rnd(-9, 9), add: 0, e: 'i', fo: .9 }, o)) }
  smoke(p, c, n, P, o) { P = P || 1; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.add(Object.assign({ k: FK.smoke, p: fxU.set(p.x + Math.cos(a) * .25 * P, p.y + rnd(-.1, .2) * P, p.z + Math.sin(a) * .2 * P), v: fxV.set(Math.cos(a) * rnd(1, 2.6) * P, rnd(.3, 1.3), Math.sin(a) * rnd(.6, 1.6) * P), c, s0: .22 * P, s1: rnd(.6, 1.05) * P, l: rnd(.5, .9), dr: 3.2, r: rnd(0, 6), vr: rnd(-.8, .8), a: .5, add: 0, fo: .25 }, o)) } }
  ring(p, c, s, o) { this.add(Object.assign({ k: FK.ring, p, c, s0: s * .15, s1: s, l: .42, b: 1.3, r: rnd(0, 6), fo: .55 }, o)) }
  hit(p, c, P, o) {
    P = P || 1; o = o || {}; const lite = RM ? .5 : 1; this.ring(p, c, 2.1 * P); if (o.ground !== undefined) this.ring(fxU.set(p.x, o.ground + .05, p.z), c, 3 * P, { o: 2, l: .5 });
    if (!RM) this.add({ k: FK.star, p, c: 0xffffff, s0: 2.7 * P, s1: 3 * P, l: .075, r: rnd(-.4, .4), b: 1.5, fo: .9 }); this.add({ k: FK.glow, p, c, s0: 2.6 * P, s1: 1.8 * P, l: .2, a: RM ? .4 : .9, fo: .1 }); this.add({ k: FK.core, p, c, s0: .7 * P, s1: 1.5 * P, l: .26, add: 0, b: 1.15, r: rnd(0, 6), fo: .8 });
    this.sparks(p, c, Math.round((8 + 12 * P) * lite), P); this.cubes(p, o.c2 === undefined ? c : o.c2, Math.round((3 + 6 * P) * lite), Math.sqrt(P)); if (o.smoke !== 0) this.smoke(p, o.sc === undefined ? 0x8D93A8 : o.sc, Math.round(2 + 4 * P), P, { d: .03 })
  }
  // light and dust are pulled in: the sign that something is about to happen
  charge(p, c, l, n, R, o) { const to = p.clone(); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = R * rnd(.7, 1.25); this.add(Object.assign({ k: i % 4 ? FK.streak : FK.glow, o: i % 4 ? 1 : 0, p: fxU.set(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + rnd(-.6, .6)), to, sw: 1.1, c: i % 5 ? c : 0xffffff, s0: i % 4 ? .05 : .2, s1: i % 4 ? .03 : .06, h: rnd(6, 11), l: l * rnd(.55, 1), d: l * rnd(0, .35), fi: .25, fo: .95, b: 1.4, e: 'l' }, o)) } }
  slash(p, c, s, r, o) { this.add(Object.assign({ k: FK.slash, p, c, s0: s * .92, s1: s * 1.08, l: .3, r: r || 0, add: 0, b: 1.2, fo: .8 }, o)) }
  bolt(a, b, c, w, o) { fxU.addVectors(a, b).multiplyScalar(.5); fxV.subVectors(b, a); const L = fxV.length() / 2; this.add(Object.assign({ k: FK.bolt, o: 1, p: fxU, v: fxV.normalize().multiplyScalar(.001), c, s0: w || .5, s1: w || .5, h: 1, l: .3, b: 1.6, fo: .5, fn: q => { q.h = L / (w || .5) / .25 } }, o)) }
  rise(p, c, n, R, o) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = R * Math.sqrt(Math.random()); this.add(Object.assign({ k: FK.glow, p: fxU.set(p.x + Math.cos(a) * d, p.y + rnd(0, .5), p.z + Math.sin(a) * d), v: fxV.set(0, rnd(.7, 1.7), 0), c, s0: rnd(.1, .2), s1: .03, l: rnd(.7, 1.3), d: rnd(0, .4), fi: .2, b: 1.4 }, o)) } }
}
const fxU = new T.Vector3(), fxV = new T.Vector3();
/* Camera shake: a trauma value that falls over time. The shake grows with its square, so small hits barely move the
   picture. Smooth noise and mostly rotation, never random jumps from frame to frame. */
const vnoise = (t, s) => { const i = Math.floor(t), f = t - i, h = x => { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 }, k = f * f * (3 - 2 * f); return h(i) * (1 - k) + h(i + 1) * k };
class Shake {
  constructor() { this.tr = 0; this.t = Math.random() * 99 } add(v) { this.tr = Math.min(1, this.tr + v) } atLeast(v) { this.tr = Math.max(this.tr, v) }
  apply(c, dt, amp) { if (this.tr <= 0) return; this.t += dt * 13; if (!RM) { const a = this.tr * this.tr * (amp || 1), t = this.t; c.position.x += vnoise(t, 1) * a * .3; c.position.y += vnoise(t, 2) * a * .22; c.rotateZ(vnoise(t, 3) * a * .085); c.rotateX(vnoise(t, 4) * a * .03); c.rotateY(vnoise(t, 5) * a * .03) } this.tr = Math.max(0, this.tr - dt * 1.35) }
}
let WF = null; const wfx = () => WF || (WF = new Vfx(S, 6)); const WSH = new Shake(); // the city

// Dárková krabice na sněhu, z ní se rozloží model krajiny. Kamera létá mezi místy, stav se nastavuje přes jdi().
import * as T from 'three'
import { UnrealBloomPass } from './lib/UnrealBloomPass.js'
import { FullScreenQuad } from './lib/Pass.js'
import { RoomEnvironment } from './lib/RoomEnvironment.js'
import { krajina, nahoda, vrch, M } from './krajina.js'
import { tabor, zavod, mereni, dum, hladce } from './mista.js'
import { robot } from './robot.js'
const { PI, sin, cos, min, max, exp, tan, abs, floor } = Math, klid = matchMedia('(prefers-reduced-motion: reduce)').matches
// místo: [cíl x, y, z], poloměr záběru, otočení, sklon, noc
const KDE = {
  start: { c: [0, 1.9, 0], R: 9.4, az: .52, el: .3, noc: 0 }, poukaz: { c: [0, 4.4, 0], R: 5.9, az: .3, el: .2, noc: 0 }, mapa: { c: [0, .1, -.1], R: 8.15, az: .5, el: .74, noc: 0 },
  rodina: { c: [2.95, .5, 3.45], R: 2.3, az: .1, el: .5, noc: .7 },
  skaut: { c: [-3.35, .42, 2.45], R: 2.5, az: -.2, el: .56, noc: .84 }, orientak: { c: [-1.95, .55, -1.55], R: 3.55, az: -.34, el: .86, noc: 0 },
  geodezie: { c: [3.0, .6, -1.9], R: 2.75, az: -.74, el: .5, noc: .74 }, dum: { c: [3.05, .42, 2.8], R: 1.72, az: .2, el: .86, noc: .18 },
}
const VNEJSEK = { zlata: '#d6b478', hneda: '#7a4c20', krem: '#fff9ec' }
const VNITREK = { zlata: '#d9ab5c', hneda: '#cd9a47', krem: '#e6c27d' }
function dlazdice(cols, rows, seed, PAPIR = VNEJSEK) {
  const b = 256, h = b / 2, R = nahoda(seed), cv = document.createElement('canvas'); cv.width = cols * b; cv.height = rows * h; const c = cv.getContext('2d'); c.fillStyle = PAPIR.krem; c.fillRect(0, 0, cv.width, cv.height); let pred = ''
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols * 2; i++) { const dol = ((i + j) & 1) === 0, x = i * h, y = j * h, P = dol ? [[x, y], [x + b, y], [x + h, y + h]] : [[x + h, y], [x + b, y + h], [x, y + h]], q = R(); let d = q < .36 ? 'zlata' : q < .54 ? 'hneda' : q < .78 ? 'krem' : 'pruhy'; if (d === pred) d = d === 'krem' ? 'zlata' : 'krem'; pred = d
    c.save(); c.beginPath(); P.forEach(([a, e], n) => n ? c.lineTo(a, e) : c.moveTo(a, e)); c.closePath(); c.clip(); if (d === 'pruhy') { c.strokeStyle = PAPIR.hneda; c.lineWidth = 9; for (let s = -b; s < b * 2; s += 22) { c.beginPath(); c.moveTo(x + s, y); c.lineTo(x + s + h, y + h); c.stroke() } } else { c.fillStyle = PAPIR[d]; c.fillRect(x, y, b, h) } c.restore() }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 12; return t
}
// závěr obrazu: rozostření mimo pás ostrosti (dojem malého modelu), tónování, ztmavené okraje
const ZAVER = { uniforms: { t: { value: null }, px: { value: new T.Vector2() }, ost: { value: new T.Vector4(.5, .5, .3, 1) }, toneMappingExposure: { value: 1 }, noc: { value: 0 } },
  vertexShader: 'precision highp float;attribute vec3 position;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform vec4 ost;uniform float noc;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
void main(){float d=smoothstep(ost.z,ost.z+.55,abs(v.y-ost.y))*ost.w;vec3 c=texture2D(t,v).rgb;
if(d>.02){vec3 s=min(c,vec3(3.));float n=1.;for(int i=1;i<20;i++){float a=float(i)*2.39996,r=sqrt(float(i)/19.)*d;s+=min(texture2D(t,v+vec2(cos(a),sin(a))*r*px).rgb,vec3(3.));n+=1.;}c=s/n;}
vec2 q=(v-ost.xy)*vec2(1.,.9);float w=1.-smoothstep(.4,1.1,length(q))*(.16+.44*noc);c*=w;c=mix(c,c*vec3(.86,.94,1.12),noc*.6);
c=ACESFilmicToneMapping(c);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.14);gl_FragColor=sRGBTransferOETF(vec4(c,1.));}` }

export async function vytvor(platno, dole, klepnuti, tazeni, pohyb) {
  const r = new T.WebGLRenderer({ canvas: platno, antialias: false, powerPreference: 'high-performance' }); let pomer = min(devicePixelRatio, 2); r.setPixelRatio(pomer); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .5, 160); sc.fog = new T.Fog('#ecdcbd', 30, 80)
  const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .32
  const nebe = new T.HemisphereLight('#fff6e6', '#c9a87c', 1), klic = new T.DirectionalLight('#ffe6c2', 3.2), proti = new T.DirectionalLight('#ffd7a8', .6); klic.castShadow = true; klic.shadow.mapSize.set(2048, 2048); klic.shadow.bias = -.0004; klic.shadow.normalBias = .018; klic.shadow.radius = 4; proti.position.set(5, 3, -12); sc.add(nebe, klic, klic.target, proti)
  const ZEM = -.68, zem = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-PI / 2), new T.MeshStandardMaterial({ roughness: .95, envMapIntensity: .4 })); zem.position.y = ZEM; zem.receiveShadow = true; sc.add(zem)

  // krabice
  const A = 13, H = A / 16 * 5, cer = new T.MeshStandardMaterial({ color: '#c0201a', roughness: .42, side: 2 }), papir = t => new T.MeshStandardMaterial({ map: t, roughness: .5, metalness: .1 }), rubM = {}, rub = n => rubM[n] ||= new T.MeshStandardMaterial({ map: dlazdice(8, n, 3 + n, VNITREK), roughness: .8, side: T.BackSide })
  const plo = (w, h, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
  const krab = new T.Group(), viko = new T.Group(), steny = []; krab.position.y = ZEM + .03; sc.add(krab, viko)
  for (let i = 0; i < 4; i++) { const g = new T.Group(), s = new T.Group(); g.rotation.y = i * PI / 2; s.position.z = A / 2; s.add(plo(A, H, papir(dlazdice(8, 5, 11 + i * 7)), 0, H / 2, 0), plo(A, H, rub(5), 0, H / 2, -.02), plo(1.5, H, cer, 0, H / 2, .05)); g.add(s); krab.add(g); steny.push(s) }
  const dno = plo(A, A, new T.MeshStandardMaterial({ map: dlazdice(8, 16, 4, VNITREK), roughness: .8 }), 0, .02, 0); dno.rotation.x = -PI / 2; krab.add(dno)
  const L = A * 1.03, VV = L / 16 * 2; for (let i = 0; i < 4; i++) { const v = new T.Group(); v.rotation.y = i * PI / 2; v.add(plo(L, VV, papir(dlazdice(8, 2, 90 + i)), 0, VV / 2, L / 2), plo(L, VV, rub(2), 0, VV / 2, L / 2 - .02), plo(1.5, VV, cer, 0, VV / 2, L / 2 + .05)); viko.add(v) }
  { const t = plo(L, L, papir(dlazdice(8, 16, 77)), 0, VV, 0), a = plo(1.5, L, cer, 0, VV + .04), b = plo(L, 1.5, cer, 0, VV + .05); const u2 = plo(L, L, rub(16), 0, VV - .03); for (const q of [t, a, b, u2]) q.rotation.x = -PI / 2; viko.add(t, a, b, u2); const mas = new T.Group(); mas.position.y = VV + .05; mas.scale.setScalar(4.6); for (const s of [-1, 1]) for (const [k, ro] of [[1, 0], [.8, .9]]) { const N = 44, g = new T.BufferGeometry(), P = [], I = []; for (let i = 0; i <= N; i++) { const u = i / N, q = (1 - cos(2 * PI * u)) / 2, e = sin(2 * PI * u), w = .055 + .13 * q ** .55; P.push(s * .95 * q * k, .06 + (.34 * q * e + .3 * q ** 1.3) * .95 * k, -w, s * .95 * q * k, .06 + (.34 * q * e + .3 * q ** 1.3) * .95 * k, w); if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, cer); m.castShadow = true; m.rotation.y = ro; mas.add(m) } const u = new T.Mesh(new T.SphereGeometry(.15, 20, 14), cer); u.scale.y = .72; u.position.y = .08; u.castShadow = true; mas.add(u); viko.add(mas) }

  const svet = new T.Group(); sc.add(svet); const kr = krajina(svet), mista = [tabor(svet), zavod(svet), mereni(svet, kr)], dm = dum(svet), rob = await robot(svet, klid)
  // poukaz leží na dně krabice, zvedne se k očím a pak se z něj stane model; útržek jde na konci utrhnout
  const VX = 11, VY = VX * 192 / 279, PERF = 213 / 279, tp = await new T.TextureLoader().loadAsync('img/poukaz.webp'); tp.colorSpace = T.SRGBColorSpace; tp.anisotropy = 16
  const list = new T.Group(), pm2 = new T.MeshStandardMaterial({ map: tp, color: '#d8cdb9', roughness: .95, side: 2, transparent: true, envMapIntensity: .25 }), kus = (a, b) => { const g = new T.PlaneGeometry(VX * (b - a), VY, 24, 12), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setX(i, a + (b - a) * u.getX(i)); g.translate(VX * (b - a) / 2, 0, 0); g.userData.x0 = VX * (a - .5); g.userData.p = p.array.slice(); const m = new T.Mesh(g, pm2); m.position.x = VX * (a - .5); m.castShadow = m.receiveShadow = true; list.add(m); return m }, listH = kus(0, PERF), listU = kus(PERF, 1); list.rotation.order = 'YXZ'; sc.add(list)
  let ohyb0 = 9; const ohni = o => { if (abs(o - ohyb0) < .002) return; ohyb0 = o; for (const m of [listH, listU]) { const g = m.geometry, p = g.attributes.position, z = g.userData.p; for (let i = 0; i < p.count; i++) { const x = (z[i * 3] + g.userData.x0) / VX * 2, y = z[i * 3 + 1] / VY * 2; p.setZ(i, o * (x * x * .8 + x * y * .35 - .3)) } p.needsUpdate = true; g.computeVertexNormals() } }

  // obraz
  let dirty = 90, rt, bloom, W = 1, Hh = 1, volno = null, vCil; const zav = new T.RawShaderMaterial(ZAVER), kvad = new FullScreenQuad(zav)
  function rozmer() {
    W = innerWidth; Hh = innerHeight; r.setPixelRatio(pomer); r.setSize(W, Hh, false); const w = floor(W * pomer), h = floor(Hh * pomer), k = dole()
    vCil = { x: 0, y: 0, w: W, h: max(150, k.offsetTop) }
    if (!rt) { rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }); bloom = new UnrealBloomPass(new T.Vector2(w, h), .3, .55, 1.25) } else { rt.setSize(w, h); bloom.setSize(w, h) }
    cam.aspect = W / Hh; zav.uniforms.px.value.set(9 / 900 * Hh / W, 9 / 900); if (!volno) volno = { ...vCil } }
  function vyrez(dt) { for (const q in vCil) hladce(volno, q, vCil[q], dt, 4); cam.setViewOffset(W, Hh, W / 2 - (volno.x + volno.w / 2), Hh / 2 - (volno.y + volno.h / 2), W, Hh); zav.uniforms.ost.value.set((volno.x + volno.w / 2) / W, 1 - (volno.y + volno.h / 2) / Hh, .5 * volno.h / Hh * .55, 1) }
  addEventListener('resize', () => { volno = null; rozmer(); dirty = 5 }); rozmer()

  // stav
  const S = { kde: 'start', napad: 0, byla: false, utrz: 0 }, P = { g: 0, v: 0, ut: 0, noc: 0, svet: 0, pop: d => { const u = max(0, min(1, (P.g - .66 - d * .45) / .14)); return kr.zpruz(u) || .0001 } }
  const K = { x: 0, y: 1.75, z: 0, R: 8.1, az: .52, el: .2 }; let let0 = null, t = 0, uhel = 0, sklon = 0, tah = null
  const cilK = () => { const k = KDE[S.kde], c = { x: k.c[0], y: k.c[1], z: k.c[2], R: k.R, az: k.az, el: k.el }; if (S.kde === 'poukaz') { const m = min(vCil.h, vCil.w * 1.02); c.R = max(VX * .535 * m / vCil.w, VY * .56 * m / vCil.h) } if (S.kde === 'orientak' && S.napad === 1) Object.assign(c, { x: -2.1, y: 1.5, z: -.66, R: 1.86, az: 0, el: .98 }); if (S.kde === 'orientak' && S.napad === 2) Object.assign(c, { x: -2.2, y: .85, z: -1.6, R: 2.7, az: -.12, el: .86 }); if (S.kde === 'orientak' && S.napad === 0) Object.assign(c, { x: -2.2, z: -1.35, R: 3.1 }); if (S.kde === 'geodezie' && S.napad === 2) Object.assign(c, { x: 3.5, y: .3, z: -.4, R: 2.2, az: -1.02, el: .62 }); if (S.kde === 'skaut' && S.napad < 2) Object.assign(c, { x: -3.62, y: .6, z: 1.15, R: 2.55, el: .56 }); if (S.kde === 'dum' && S.napad === 2) Object.assign(c, { y: .85, R: 2.35, el: .6 }); return c }
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), p3 = new T.Vector3(), s3 = new T.Vector3(), hl = (a, b, u) => { u = max(0, min(1, (u - a) / (b - a))); return u * u * (3 - 2 * u) }
  function krok(dt) {
    t += dt; const otev = S.kde !== 'start', pk = S.kde === 'poukaz', cg = otev ? pk ? DNO : 1 : 0; if (pk || P.v < .06) P.g = cg > P.g ? min(cg, P.g + dt / (P.g < DNO ? 4.6 : 5.6)) : max(cg, P.g - dt / 2); const g = P.g; P.v = max(0, min(1, P.v + (pk && g > .33 && g < DNO + .04 ? dt / 1.7 : -dt / 1.15)))
    // rozbalení: víko, stěny, desky, les
    const v = hl(0, .3, g), c = otev || klid ? 0 : max(0, sin(t * 1.5)) ** 12 * sin(t * 45) * .012; viko.position.set(-30 * v ** 1.4, ZEM + .03 + H - VV + .35 + sin(PI * v) * 9 - (H - VV + .35) * v, -46 * v ** 1.3); viko.rotation.set(-sin(PI * v) * .9, .5 * v, sin(PI * v) * .5 + c); krab.rotation.z = c * .6
    steny.forEach((s, i) => { const u = hl(.16 + i * .035, .42 + i * .035, g), o = u > .96 ? sin((u - .96) * 78) * .03 : 0; s.rotation.x = PI / 2 * u - o; s.position.y = .035 * u * (1 + i % 2) })
    const roz = hl(DNO, .56, g); svet.visible = g > DNO + .01; kr.G.scale.set((VX + (12 - VX) * roz) / 12, max(.04, roz), (VY + (12 - VY) * roz) / 12); kr.G.position.y = (1 - max(.04, roz)) * (ZEM + .06); hladce(P, 'znacky', S.kde === 'orientak' && S.napad === 1 ? 1 : 0, dt, 2.2); hladce(P, 'ridky', S.kde === 'orientak' && S.napad === 2 ? 1 : 0, dt, 2.2); kr.rust(hl(.5, .84, g), hl(.62, 1, g), 1 - max(P.znacky, P.ridky * .78))
    hladce(P, 'svet', hl(.6, 1, g), dt, 3); let noc = KDE[S.kde].noc; if (S.kde === 'skaut' && S.napad === 2) noc = .35; if (S.kde === 'geodezie' && S.napad === 2) noc = .15; if (S.kde === 'dum' && S.napad === 2) noc = .1; if (S.pevna) noc = S.pevna.noc; hladce(P, 'noc', noc, dt, 1.8); mista.forEach(m => m(t, dt, P, S)); dm.krok(t, dt, P, S)
    // světlo: teplé odpolední, v noci modré; u domu obíhá slunce
    const no = P.noc, sl = dm.slunce; const lx = -7, ly = 9.5, lz = 6.5, a = sl ? sl.a : 0; klic.color.set('#ffe4c0').lerp(p3 && barvaNoc, no); klic.intensity = (3.3 * (1 - no) ** 1.5 + .3) * (1 - a) + a * (.9 + 2.3 * min(1, (sl?.y ?? 0) / 7)); if (a > .01) klic.color.lerp(barvaSl.set('#ff9a4a').lerp(barvaDen, min(1, (sl.y - 1.2) / 7)), a)
    nebe.color.set('#fff6e6').lerp(barvaNoc, no); nebe.groundColor.set('#c9a87c').lerp(barvaTma, no); nebe.intensity = 1.05 - .72 * no; proti.intensity = .6 - .4 * no; sc.environmentIntensity = .4 - .32 * no; sc.fog.color.set(POZADI).lerp(barvaTma, no); zem.material.color.set('#f1dfbf').lerp(barvaZem, no); poukaz(g, dt)
    const pol = S.kde === 'start' || S.kde === 'mapa' || pk ? 13 : K.R * 1.7 + 1.2; klic.target.position.set(K.x, 0, K.z); klic.position.set(K.x + lx * (1 - a) + (sl?.x ?? 0) * a, ly * (1 - a) + (sl?.y ?? 0) * a, K.z + lz * (1 - a) + (sl?.z ?? 0) * a).multiplyScalar(1); const sh = klic.shadow.camera; if (abs(sh.right - pol) > .15) { hladce(sh, 'right', pol, dt, 6); sh.left = -sh.right; sh.top = sh.right; sh.bottom = -sh.right; sh.near = .5; sh.far = 45; sh.updateProjectionMatrix() }
    vyrez(dt)
    // kamera: oblouk mezi místy, tažením se dá natočit
    const ck = S.pevna?.cam || cilK(); if (S.pevna) let0 = null; if (let0) { let0.t = min(1, let0.t + dt / let0.d); const u = let0.t, e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; for (const q in ck) K[q] = let0.od[q] + (ck[q] - let0.od[q]) * e; K.R += sin(PI * u) * let0.zdv; if (u >= 1) let0 = null } else Object.assign(K, ck)
    if (!tah && abs(uhel) > .9) uhel *= exp(-dt); const kyv = klid || S.pevna ? 0 : sin(t * .22) * .05, az = K.az + uhel + kyv, el = max(.08, min(1.52, K.el + sklon)), D = K.R / min(volno.h, volno.w * 1.02) * Hh / tan(cam.fov * PI / 360)
    cam.position.set(K.x + sin(az) * cos(el) * D, K.y + sin(el) * D, K.z + cos(az) * cos(el) * D); cam.up.set(el > 1.4 ? -sin(az) : 0, el > 1.4 ? 0 : 1, el > 1.4 ? -cos(az) : 0); cam.lookAt(K.x, K.y, K.z); cam.near = max(.3, D * .2); cam.far = D + 130; cam.updateProjectionMatrix(); sc.fog.near = D + 6; sc.fog.far = D + 46
    rob(t, dt, P, S, cam); zav.uniforms.noc.value = no; zav.uniforms.ost.value.w = S.kde === 'start' || S.pevna ? .3 : (1 - P.znacky * .5) * (1 - P.v); bloom.strength = .16 + no * .4
  }
  // poukaz: v = 0 leží, 1 drží před očima
  function poukaz(g, dt) {
    const e = P.v * P.v * (3 - 2 * P.v), roz = hl(DNO, .56, g), k = KDE.poukaz, dy = klid ? 0 : sin(t * .9) * .07; list.visible = g > .02 && g < .64; pm2.opacity = 1 - hl(.54, .64, g); if (!list.visible) return
    list.position.set(0, ZEM + .09 + (.03 - ZEM) * roz + (k.c[1] + dy - ZEM) * e, 0); list.rotation.set(-PI / 2 * (1 - e) - (k.el - (klid ? 0 : sin(t * .7) * .03)) * e, (k.az + (klid ? 0 : sin(t * .55) * .05)) * e, 0); list.scale.set(1 + (12 / VX - 1) * roz, 1 + (12 / VY - 1) * roz, 1); ohni(sin(PI * e) * 1.1 + e * .16)
    if (S.utrz) P.ut = min(3, P.ut + dt); else P.ut = 0; const u = P.ut, pad = max(0, u - .55); listU.visible = u < 2.6 && !(S.utrz && S.kde !== 'poukaz'); listU.rotation.set(-pad * 1.1, 0, -min(.13, u * .24) - pad * 1.5); listU.position.set(VX * (PERF - .5) + min(.25, u * .45) + pad * 1.3, pad * .9 - pad * pad * 4.6, .02 + pad * 2.2)
  }
  const DNO = .42, POZADI = '#ffeccb', barvaTma = new T.Color('#1d2748'), barvaZem = new T.Color('#55628f'), barvaNoc = new T.Color('#7f9dff'), barvaSl = new T.Color(), barvaDen = new T.Color('#fff0d6')
  function kresli() { r.setRenderTarget(rt); r.setClearColor(sc.fog.color); r.clear(); r.render(sc, cam); bloom.render(r, null, rt, 0, false); zav.uniforms.t.value = rt.texture; zav.uniforms.toneMappingExposure.value = 1.05; r.setRenderTarget(null); kvad.render(r) }
  const bod = (x, y, z) => { p3.set(x, y, z).project(cam); return { x: (p3.x + 1) / 2 * W, y: (1 - p3.y) / 2 * Hh } }
  let pred = performance.now(), pom = 0
  function snimek(n) { requestAnimationFrame(snimek); if (api.stop) return; if (document.hidden) { pred = n; return } let dt = (n - pred) / 1000; pred = n
    if (dt > .042 && t > 2 && !klid) { if (++pom > 50 && pomer > 1) { pomer = max(1, pomer * .8); pom = 0; rozmer() } } else pom = max(0, pom - .5)       // pomalý telefon dostane menší rozlišení
    dt = min(.1, dt); if (klid) { if (dirty <= 0) return; for (let i = 0; i < 12; i++) krok(.05); dirty-- } else while (dt > 0) { const d = min(.034, dt); krok(d); dt -= d } kresli(); pohyb(bod, S, P.g) }
  // ovládání
  platno.addEventListener('pointerdown', e => { tah = { x: e.clientX, y: e.clientY, a: uhel, s: sklon }; platno.setPointerCapture(e.pointerId) })
  platno.addEventListener('pointermove', e => { if (tah) { tazeni(); uhel = max(-1.6, min(1.6, tah.a - (e.clientX - tah.x) * .006)); sklon = max(-.4, min(.6, tah.s + (e.clientY - tah.y) * .004)); dirty = 3 } })
  platno.addEventListener('pointercancel', () => { tah = null })
  platno.addEventListener('pointerup', e => { const z = tah; tah = null; if (!z || Math.hypot(e.clientX - z.x, e.clientY - z.y) >= 8) return; const q = bod(...rob.kde), d = bod(rob.kde[0], .5, rob.kde[2]); P.g > .95 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < max(22, abs(q.y - d.y)) ? rob.vykoukni() : klepnuti() })
  const api = { S, P, K, utrhni() { S.utrz = 1; dirty = 40 }, utrzek() { listU.updateWorldMatrix(true, false); p3.set(0, 0, .1); listU.localToWorld(p3); return [p3.x, p3.y, p3.z] }, krok, kresli, bod, posun(ms) { for (let i = 0; i < ms / 30; i++) krok(.03); kresli(); pohyb(bod, S, P.g) }, info: r.info, get pomer() { return pomer },
    misto() { vCil.h = max(150, dole().offsetTop); dirty = 90 },
    jdi(kde, napad = 0) { if (kde === S.kde && napad === S.napad) return; const bylo = S.kde, a = cilK(); if (kde === 'start') { S.byla = false; S.utrz = 0 } S.kde = kde; S.napad = napad; if (kde === 'rodina') { S.byla = true; P.rt = null }  const b = cilK(), vz = Math.hypot(a.x - b.x, a.z - b.z), beze = bylo === kde; let0 = { od: { ...K }, t: 0, d: bylo === 'start' ? 2.9 : bylo === 'poukaz' || kde === 'poukaz' ? 2.8 : beze ? 1.5 : 2.3, zdv: beze ? 0 : min(2.2, vz * .32) }; if (!beze) uhel = sklon = 0; dirty = 90; rozmer() },
    skoc() { let0 = null; for (let i = 0; i < 70; i++) krok(.15) } }
  r.compile(sc, cam); requestAnimationFrame(snimek); return api
}

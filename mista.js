// Čtyři místa na modelu: skautský tábor, orientační závod, měření a dům s kuchyní. Každé vrací krok(t, dt, P, S).
import * as T from 'three'
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js'
import { M, TH, TRAT, STEZKA, POSTUPY, CESTY, vrch, poloz, nahoda } from './krajina.js'
const { PI, sin, cos, min, max, abs, floor, hypot } = Math
const sklad = new Map(), zeSkladu = (k, f) => sklad.get(k) || sklad.set(k, f()).get(k)      // stejná barva = jeden materiál, ať jde díly slít
const B = (b, o = {}) => zeSkladu(JSON.stringify([b, o]), () => new T.MeshStandardMaterial({ color: b, roughness: .72, ...o }))
const svit = (b, k = 1) => zeSkladu(b + k, () => new T.MeshBasicMaterial({ color: new T.Color(b).multiplyScalar(k) }))
const PRKNO = B('#c99257'), TMA = B('#6b4527'), BILA = B('#f6f1e6'), KOV = B('#c9ccd2', { metalness: .7, roughness: .35 }), CERNA = B('#22252b', { roughness: .4 }), ORANZ = B('#f26a1b'), PLETKA = B('#f0c79c')
const FIAL = new T.MeshStandardMaterial({ color: '#b3199f', emissive: '#b3199f', emissiveIntensity: .55, roughness: .5 })
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const kv = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z)
const ob = (w, h, d, m, x, y, z, r = .012) => mesh(new RoundedBoxGeometry(w, h, d, 2, min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z)
const val = (r, h, m, x, y, z, r2 = r, n = 14) => mesh(new T.CylinderGeometry(r2, r, h, n), m, x, y, z)
const sk = (...o) => { const g = new T.Group(); g.add(...o); return g }
const tyc = (a, b, r, m) => { const A = new T.Vector3(...a), C = new T.Vector3(...b), o = val(r, A.distanceTo(C), m, 0, 0, 0, r, 8); o.position.copy(A).lerp(C, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), C.sub(A).normalize()); return o }
// nehybné díly skupiny slije podle materiálu, ať má telefon míň kreslení
export function slij(g, krome = []) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), D = new Map(), jde = o => { if (krome.includes(o)) return; if (o.isMesh) { const k = o.material.uuid + o.castShadow; D.has(k) || D.set(k, []); D.get(k).push(o) } o.children.forEach(jde) }; g.children.forEach(jde)
  for (const L of D.values()) { if (L.length < 2) continue; const P = [], N = [], U = []; for (const o of L) { let q = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (q.index) q = q.toNonIndexed(); const n = q.attributes.position.count; P.push(q.attributes.position.array); N.push(q.attributes.normal.array); U.push(q.attributes.uv ? q.attributes.uv.array : new Float32Array(n * 2)); o.removeFromParent() }
    const G = new T.BufferGeometry(), sp = (A, k) => { const v = new Float32Array(A.reduce((s, a) => s + a.length, 0)); let i = 0; for (const a of A) { v.set(a, i); i += a.length } return new T.BufferAttribute(v, k) }; G.setAttribute('position', sp(P, 3)); G.setAttribute('normal', sp(N, 3)); G.setAttribute('uv', sp(U, 2)); const m = new T.Mesh(G, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = true; g.add(m) }
  return g
}
const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t }
export const hladce = (o, k, c, dt, v = 3) => { o[k] = (o[k] ?? 0) + (c - (o[k] ?? 0)) * (1 - Math.exp(-dt * v)); return o[k] }
const vydrz = (t, a, b) => { const u = max(0, min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
const vyskok = u => u <= 0 ? .0001 : u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2

const TELO = new T.LatheGeometry([[0, 0], [.088, 0], [.096, .02], [.085, .12], [.058, .235], [.04, .262], [0, .27]].map(p => new T.Vector2(...p)), 22), HLAVA = new T.SphereGeometry(.068, 20, 16)
const OKO = new T.SphereGeometry(.0085, 8, 6)
export function panak(telo, cep, dopl) {                            // soustružená dřevěná figurka
  const t = B(telo, { roughness: .5 }), g = sk(mesh(TELO, t), mesh(HLAVA, PLETKA, 0, .322, 0), mesh(OKO, CERNA, -.023, .328, .063), mesh(OKO, CERNA, .023, .328, .063))
  if (cep) { const c = mesh(new T.SphereGeometry(.073, 18, 10, 0, 7, 0, 1.45), B(cep, { roughness: .9 }), 0, .33, 0); c.rotation.x = -.16; g.add(c, mesh(new T.SphereGeometry(.021, 10, 8), BILA, 0, .41, -.012)) }
  if (dopl === 'satek') { const s = mesh(new T.ConeGeometry(.075, .07, 18, 1, true), B('#c22a22', { side: 2 }), 0, .25, 0), k = mesh(new T.ConeGeometry(.03, .085, 3), B('#c22a22'), 0, .215, .058); k.rotation.x = PI - .2; g.add(s, k) }
  if (dopl === 'vesta') { const s = mesh(new T.CylinderGeometry(.079, .0925, .036, 22, 1, true), B('#f4f2c9', { emissive: '#f4f2c9', emissiveIntensity: .25 }), 0, .11, 0); g.add(s, mesh(new T.SphereGeometry(.078, 18, 10, 0, 7, 0, 1.4), B('#f7f7f2', { roughness: .35 }), 0, .335, 0)) }
  if (dopl === 'celenka') { const s = mesh(new T.TorusGeometry(.067, .011, 8, 24), BILA, 0, .345, 0); s.rotation.x = PI / 2 - .1; g.add(s) }
  g.traverse(o => { if (o.isMesh) o.castShadow = true }); return slij(g)
}
const lucerna = (b = '#ffc36a', k = 5) => { const m = svit(b, k).clone(); return Object.assign(sk(val(.007, .3, TMA, 0, .15, 0), mesh(new T.SphereGeometry(.032, 12, 10), m, 0, .32, 0)), { sviti: m, barva: new T.Color(b), k }) }
const rozsvit = (l, a) => l.sviti.color.copy(l.barva).multiplyScalar(.12 + a * l.k)
const trubka = (P, r, m, zavr = false) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(P, zavr), P.length * 2, r, 6, zavr), o = new T.Mesh(g, m); o.castShadow = true; o.userData.n = g.index.count; return o }
const kresli = (o, a) => { o.visible = a > .002; o.geometry.setDrawRange(0, floor(o.userData.n * min(1, a) / 36) * 36) }

// ---------- skautský tábor ----------
export function tabor(sc) {
  const [cx, cz] = M.tabor, G = new T.Group(); G.position.set(cx, 0, cz); sc.add(G)
  const plachta = B('#f3e6c6', { side: 2, roughness: .95 }), oliv = B('#8a9a5b', { side: 2, roughness: .95 })
  const stan = m => {                                              // podsada: prkenný spodek a plátěné áčko
    const w = .3, h = .36, d = .36, y = .15, g = new T.Group(), s = new T.BufferGeometry(), v = [-w, y, d, 0, y + h, d, 0, y + h, -d, -w, y, d, 0, y + h, -d, -w, y, -d, 0, y + h, d, w, y, d, w, y, -d, 0, y + h, d, w, y, -d, 0, y + h, -d, -w, y, -d, 0, y + h, -d, w, y, -d, -w, y, d, -.07, y, d, 0, y + h, d, .07, y, d, w, y, d, 0, y + h, d]
    s.setAttribute('position', new T.Float32BufferAttribute(v, 3)); s.computeVertexNormals(); g.add(mesh(s, m))
    for (let i = 0; i < 3; i++) { const yy = .03 + i * .047; g.add(kv(.6, .042, .02, PRKNO, 0, yy, -d), kv(.02, .042, .72, PRKNO, -w, yy, 0), kv(.02, .042, .72, PRKNO, w, yy, 0), kv(.2, .042, .02, PRKNO, -.2, yy, d), kv(.2, .042, .02, PRKNO, .2, yy, d)) }
    g.add(kv(.56, .03, .68, TMA, 0, .02, 0), tyc([0, 0, d + .015], [0, y + h + .06, d + .015], .011, TMA), tyc([0, y + h, -d - .06], [0, y + h, d + .08], .01, TMA)); return slij(g) }
  const stany = [[-1.15, -.55, .95], [-.35, -1.15, .3], [.62, -1.12, -.35], [1.28, -.42, -1.1], [-1.35, .42, 1.6], [1.3, .55, -1.75]].map(([x, z, r], i) => { const s = stan(i % 3 === 1 ? oliv : plachta); s.position.set(x, 0, z); s.rotation.y = r; G.add(s); return s })
  // týpí
  const tp = platno(512, 128, (c, w, h) => { c.fillStyle = '#f4ead0'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9261f'; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 16, h - 34); c.lineTo(i * 32 + 32, h); c.fill() } c.fillStyle = '#2d4a7a'; c.fillRect(0, 74, w, 7) })
  const typi = sk(mesh(new T.ConeGeometry(.34, .8, 20, 1, true), new T.MeshStandardMaterial({ map: tp, side: 2, roughness: .95 }), 0, .4, 0)); for (let i = 0; i < 6; i++) { const a = i * 1.05; typi.add(tyc([sin(a) * .3, .06, cos(a) * .3], [-sin(a) * .09, 1, -cos(a) * .09], .009, TMA)) } slij(typi).position.set(-.82, 0, 1.15); G.add(typi)
  // oheň
  const R = nahoda(3), kam = B('#8d8a86', { flatShading: true }), ohen = new T.Group(); for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, s = mesh(new T.DodecahedronGeometry(.045 + R() * .02), kam, sin(a) * .2, .025, cos(a) * .2); s.rotation.set(R() * 6, R() * 6, 0); ohen.add(s) }
  for (let i = 0; i < 5; i++) { const a = i * 1.257; ohen.add(tyc([sin(a) * .14, .01, cos(a) * .14], [-sin(a) * .03, .22, -cos(a) * .03], .018, TMA)) }
  slij(ohen); const plam = [[.11, .46, '#ff5a10', 2.4, 0, 0], [.075, .36, '#ff9a22', 3.4, .05, .03], [.07, .3, '#ff7a18', 2.8, -.055, -.02], [.045, .24, '#ffe08a', 5, 0, .06]].map(([r, h, b, k, x, z]) => { const m = new T.Mesh(new T.ConeGeometry(r, h, 7).translate(0, h / 2, 0), svit(b, k)); m.position.set(x, .04, z); ohen.add(m); return m })
  const zar = new T.PointLight('#ff8433', 3, 6, 1.7); zar.position.y = .62; ohen.add(zar); G.add(ohen)
  const jisk = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.OctahedronGeometry(.009), svit('#ffb14a', 6)); ohen.add(m); return { m, f: R(), a: R() * 6, v: .5 + R() * .5 } })
  for (const a of [.5, 2, 3.6, 5.2]) { const k = val(.05, .42, B('#9a6b3f'), sin(a) * .5, .05, cos(a) * .5, .05, 12); k.rotation.set(PI / 2, 0, a + PI / 2, 'YXZ'); k.rotation.set(0, a, PI / 2); G.add(k) }
  const skauti = [[.95, '#5a7a4a'], [2.55, '#c7a566'], [4.2, '#5a7a4a'], [5.75, '#c7a566']].map(([a, b], i) => { const p = panak(b, null, 'satek'); p.position.set(sin(a) * .62, 0, cos(a) * .62); p.rotation.y = a + PI; p.scale.setScalar(i % 2 ? .82 : 1); G.add(p); return p })
  // stožár s vlajkou
  const vt = platno(192, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, 64); c.fillStyle = '#d7141a'; c.fillRect(0, 64, w, 64); c.fillStyle = '#11457e'; c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 64); c.lineTo(0, h); c.fill() })
  const vg = new T.PlaneGeometry(.36, .24, 12, 1).translate(.18, 0, 0), vl = mesh(vg, new T.MeshStandardMaterial({ map: vt, side: 2, roughness: .9 }), .012, 1.12, 0); const stozar = sk(val(.013, 1.28, BILA, 0, .64, 0, .009), vl); stozar.position.set(.25, 0, 1.25); G.add(stozar)
  // brána
  const brana = sk(tyc([-.34, 0, 0], [-.3, .78, 0], .026, TMA), tyc([.34, 0, 0], [.3, .78, 0], .026, TMA), tyc([-.44, .74, 0], [.44, .74, 0], .022, TMA), ob(.44, .13, .025, PRKNO, 0, .62, .02), tyc([-.3, .75, 0], [0, .95, 0], .014, TMA), tyc([.3, .75, 0], [0, .95, 0], .014, TMA)); slij(brana); brana.position.set(1.05, 0, 1.3); brana.rotation.y = .75; G.add(brana)
  // noční hra: lucerny na kopec, dvojice s baterkami, světlo vysílající morseovku
  const st = poloz(STEZKA, 60, 0), luc = [4, 14, 24, 34, 44, 53].map(i => { const l = lucerna(); l.position.set(st[i].x + (i % 4 ? .12 : -.12), vrch(st[i].x, st[i].z), st[i].z); sc.add(l); return l })
  const kuzel = (d, r, k) => { const g = new T.ConeGeometry(r, d, 24, 1, true).translate(0, -d / 2, 0).rotateX(-PI / 2), n = g.attributes.position, c = []; for (let i = 0; i < n.count; i++) { const a = max(0, 1 - n.getZ(i) / d) ** 2; c.push(a, a, a) } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color('#ffe2a0').multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: 2 })) }
  const dvoj = [0, 1].map(i => { const p = panak(i ? '#3e6fa3' : '#c7a566', null, 'satek'), k = kuzel(.95, .26, .55); k.position.set(.06, .17, .08); k.rotation.x = .2; p.add(k); p.scale.setScalar(.85); sc.add(p); return { p, k } })
  const maj = panak('#5a7a4a', null, 'satek'), mp = STEZKA.at(-1), mk = kuzel(3.4, .5, 1.5), mb = new T.Mesh(new T.SphereGeometry(.045, 14, 12), svit('#fff0c0', 8).clone()), my = vrch(...mp); maj.position.set(mp[0], my, mp[1]); maj.rotation.y = .1; mb.position.set(0, .2, .12); mk.position.copy(mb.position); mk.rotation.x = .3; maj.add(mb, mk); sc.add(maj)
  const morse = [...'.-/..../---/.---//////'].flatMap(z => z === '.' ? [1, 0] : z === '-' ? [1, 1, 1, 0] : [0, 0])      // AHOJ
  const koral = new T.Group(), kor = [], znaky = '.- .... --- .---'; { let x = 0, i0 = 0; for (const z of znaky) { if (z === ' ') { x += .16; i0 += 2; continue } const d = z === '-' ? .2 : 0, m = new T.Mesh(new T.CapsuleGeometry(.045, d, 6, 12).rotateZ(PI / 2), svit('#ffd98a', 5).clone()); m.position.x = x + d / 2; x += d + .19; kor.push({ m, od: i0, do: i0 + (d ? 3 : 1) }); i0 += d ? 4 : 2; koral.add(m) } koral.children.forEach(m => { m.position.x -= x / 2; m.position.y = -(m.position.x ** 2) * .09; m.rotation.z = -m.position.x * .18 }); koral.position.set(-3.1, my + 1.15, -1.5); koral.rotation.set(-.35, -.15, 0); sc.add(koral) }
  return (t, dt, P, S) => {
    const zde = S.kde === 'skaut', noc = P.noc
    plam.forEach((m, i) => { const w = t * (7 + i * 1.7) + i * 2; m.scale.set(1 + sin(w * 1.3) * .12, .9 + sin(w) * .2 + sin(w * 2.3) * .1, 1 + cos(w) * .12); m.rotation.y = t * (i % 2 ? 1 : -1.3) })
    zar.intensity = (1.2 + noc * 3.4) * (.86 + sin(t * 11) * .07 + sin(t * 17.3) * .07) * P.svet
    jisk.forEach(j => { const u = (t * j.v * .55 + j.f) % 1; j.m.position.set(sin(j.a + u * 5) * .06 * (1 + u), .2 + u * .95, cos(j.a + u * 4) * .06 * (1 + u)); j.m.scale.setScalar(1 - u) })
    for (let i = 0; i < vg.attributes.position.count; i++) { const x = vg.attributes.position.getX(i); vg.attributes.position.setZ(i, sin(x * 13 - t * 5) * .035 * x / .36) } vg.attributes.position.needsUpdate = true
    skauti.forEach((p, i) => { p.position.y = max(0, sin(t * 2.2 + i * 1.7)) * .025 })
    const cely = hladce(P, 'cely', zde && S.napad === 2 ? 1 : 0, dt, 2.2); stany.forEach((s, i) => { s.scale.setScalar((i < 3 ? 1 : vyskok(cely * 2.4 - (i - 3) * .4)) * P.pop(.05 + i * .02)) }); brana.scale.setScalar(vyskok(cely * 2.4 - 1.2) * P.pop(.1))
    for (const [o, d] of [[typi, .1], [ohen, .14], [stozar, .12]]) o.scale.setScalar(P.pop(d))
    skauti.forEach((p, i) => p.scale.setScalar((i % 2 ? .82 : 1) * P.pop(.16 + i * .02)))
    const hra = hladce(P, 'hra', zde && S.napad < 2 ? 1 : 0, dt, 1.6); luc.forEach((l, i) => { l.scale.setScalar(vyskok(hra * 2.6 - i * .26) * P.pop(.2)); rozsvit(l, vydrz(hra, i * .11, i * .11 + .3) * noc) })
    dvoj.forEach((d, i) => { const u = ((t * .045 + i * .5) % 1), q = u * 58, k = floor(q), a = st[k], b = st[k + 1] || a, f = q - k; d.p.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f + abs(sin(t * 7 + i)) * .025, a.z + (b.z - a.z) * f); d.p.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + sin(t * 1.6 + i) * .35; d.p.scale.setScalar(.85 * vyskok(hra * 2 - .4) * min(1, u * 12, (1 - u) * 12)); d.k.visible = noc > .3 && hra > .4; d.p.visible = hra > .1 })
    const sif = hladce(P, 'sifra', zde && S.napad === 1 ? 1 : 0, dt, 3), tk = floor((t - (P.st ?? t)) / .19), on = tk >= 0 && morse[tk % morse.length]; if (zde && S.napad === 1) P.st ??= t + 1; else P.st = null; koral.visible = sif > .05; kor.forEach(({ m, od, do: po }) => { const s = tk >= po ? 1 : tk >= od ? 1.25 : .45; m.scale.setScalar(s * sif); m.material.color.set('#ffd98a').multiplyScalar(tk >= od ? 5 : .35) }); maj.scale.setScalar(.95 * vyskok(sif * 1.6)); maj.visible = sif > .02; mk.visible = sif > .5 && !!on; mb.material.color.set('#fff0c0').multiplyScalar(on ? 9 : .3)
  }
}

// ---------- orientační závod ----------
export function zavod(sc) {
  const G = new T.Group(); sc.add(G)
  const lt = platno(128, 128, (c, w) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, w); c.fillStyle = '#ff6a13'; c.beginPath(); c.moveTo(w, 0); c.lineTo(w, w); c.lineTo(0, w); c.fill() }), lm = new T.MeshStandardMaterial({ map: lt, side: 2, roughness: .8, emissive: '#ffffff', emissiveMap: lt, emissiveIntensity: .22 })
  const lampion = () => { const g = new T.Group(), a = .2; for (let i = 0; i < 3; i++) { const p = mesh(new T.PlaneGeometry(a, a), lm), r = i * 2 * PI / 3; p.position.set(sin(r) * a * .289, .36, cos(r) * a * .289); p.rotation.y = r; g.add(p) } g.add(val(.01, .5, KOV, 0, .25, 0), ob(.05, .028, .09, B('#d8322a'), 0, .52, .01)); return slij(g) }
  const kruh = (x, z, r) => { const P = []; for (let i = 0; i < 56; i++) { const a = i / 56 * 2 * PI; P.push(new T.Vector3(x + sin(a) * r, 0, z + cos(a) * r)) } const y = P.map(p => vrch(p.x, p.z)); P.forEach((p, i) => { let m = 0; for (let j = -5; j <= 5; j++) m += max(y[(i + j + 56) % 56], y[(i + j + 57) % 56], y[(i + j + 55) % 56]); p.y = m / 11 + .06 }); return trubka(P, .017, FIAL, true) }
  const znac = TRAT.map(([x, z], i) => { const g = new T.Group(); if (!i) { const ty = max(...[0, 1, 2, 3, 4, 5].map(k => vrch(x + sin(k * 1.047 + 2.7) * .3, z + cos(k * 1.047 + 2.7) * .3))) + .05, t = [0, 1, 2, 0].map(k => new T.Vector3(x + sin(k * 2.094 + 2.7) * .3, ty, z + cos(k * 2.094 + 2.7) * .3)); for (let k = 0; k < 3; k++) g.add(tyc(t[k].toArray(), t[k + 1].toArray(), .017, FIAL)) } else { g.add(kruh(x, z, .3)); if (i === 5) g.add(kruh(x, z, .22)) } G.add(g); return g })
  const cary = TRAT.slice(1).map(([x, z], i) => { const [a, b] = TRAT[i], d = hypot(x - a, z - b), k = .34 / d; const o = trubka(poloz([[a + (x - a) * k, b + (z - b) * k], [x - (x - a) * k, z - (z - b) * k]], 40), .015, FIAL); G.add(o); return o })
  const lamp = TRAT.slice(1).map(([x, z], i) => { const l = lampion(); l.position.set(x, vrch(x, z), z); l.rotation.y = .4 + i; G.add(l); return l })
  // dva postupy mezi 2. a 4. kontrolou
  const nahoru = poloz(POSTUPY[0], 120, .09), kolem = poloz(POSTUPY[1], 160, .09)
  const cest = [[nahoru, '#ff6a13'], [kolem, '#1f8fe0']].map(([P, b]) => { const m = new T.MeshStandardMaterial({ color: b, emissive: b, emissiveIntensity: .8, roughness: .5 }), o = trubka(P, .03, m); G.add(o); const c = [0]; for (let i = 1; i < P.length; i++) { const s = hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z), v = P[i].y - P[i - 1].y; c.push(c[i - 1] + s + max(0, v) * 2.1 - min(0, v) * .2) } const f = panak(b, null, 'celenka'); G.add(f); return { P, o, c, f } }), dele = max(...cest.map(q => q.c.at(-1)))
  // běžci po trati a sloupce ztrát
  const okruh = TRAT.slice(1).flatMap((k, i) => poloz([TRAT[i], k], 50, 0).slice(i ? 1 : 0)), bezci = ['#d8322a', '#f4b71e', '#2b8f57'].map(b => { const p = panak(b, null, 'celenka'); G.add(p); return p })
  // rozbor mezičasů: stopa běžce se kreslí po úsecích, na druhém bloudí v kolech a sloupec ztráty tam roste s časem
  const usT = [.9, 3.3, 1.1, 1.3, .9], usB = ['#2fa35a', '#e8281c', '#2fa35a', '#f5a81c', '#2fa35a'], stopy = TRAT.slice(1).map(([x, z], i) => {
    const [a, b] = TRAT[i], n = i === 1 ? 48 : 12, B2 = Array.from({ length: n + 1 }, (_, j) => { const u = j / n, w = u * 4 * PI, r = i === 1 ? .5 * min(1, u * 6, (1 - u) * 6) : 0; return [a + (x - a) * u + (cos(w) - 1) * r * .5, b + (z - b) * u + sin(w) * r] }), P = poloz(B2, i === 1 ? 220 : 60, .12), m = new T.MeshStandardMaterial({ color: usB[i], emissive: usB[i], emissiveIntensity: .75, roughness: .5 }), o = trubka(P, .042, m); G.add(o)
    const sx = a + (x - a) * .55 + [.3, .55, .1, .4, .38][i], sz = b + (z - b) * .55 + [.15, -.5, .45, .1, 0][i], s = ob(.26, 1, .26, m, 0, .5, 0, .02); s.position.y = .5; const g = sk(s); g.position.set(sx, vrch(sx, sz), sz); G.add(g); return { P, o, g } })
  const blud = panak('#e8281c', null, 'celenka'); G.add(blud)
  // pexeso z mapových značek: kupka, potok s mostem, sráz, kameny, hustník, studánka
  const kresby = [
    c => { c.strokeStyle = '#b5651d'; c.lineWidth = 9; for (const r of [84, 56, 28]) { c.beginPath(); c.ellipse(128, 128, r * 1.05, r * .82, .4, 0, 7); c.stroke() } },
    c => { c.strokeStyle = '#1a9ad6'; c.lineWidth = 15; c.beginPath(); c.moveTo(52, 34); c.bezierCurveTo(150, 80, 80, 160, 196, 222); c.stroke(); c.strokeStyle = '#1c1a22'; c.lineWidth = 11; for (const o of [-15, 15]) { c.beginPath(); c.moveTo(70 + o * .5, 160 + o); c.lineTo(176 + o * .5, 96 + o); c.stroke() } },
    c => { c.strokeStyle = '#1c1a22'; c.lineWidth = 17; c.beginPath(); c.moveTo(40, 104); c.quadraticCurveTo(128, 66, 216, 104); c.stroke(); c.lineWidth = 10; for (const x of [58, 93, 128, 163, 198]) { c.beginPath(); c.moveTo(x, 92); c.lineTo(x, 166); c.stroke() } },
    c => { c.fillStyle = '#1c1a22'; for (const [x, y, r] of [[92, 96, 40], [172, 120, 28], [112, 182, 30]]) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * .75); c.lineTo(x - r, y + r * .75); c.fill() } },
    c => { c.fillStyle = '#3fa64b'; c.beginPath(); c.ellipse(128, 128, 88, 70, -.3, 0, 7); c.fill(); c.strokeStyle = '#d9f0cf'; c.lineWidth = 8; for (const x of [80, 112, 144, 176]) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 216); c.stroke() } },
    c => { c.strokeStyle = '#1a9ad6'; c.lineWidth = 17; c.beginPath(); c.arc(128, 92, 44, 0, PI); c.stroke(); c.beginPath(); c.moveTo(128, 136); c.bezierCurveTo(90, 168, 166, 190, 128, 226); c.stroke() }]
  const licT = kresby.map(k => platno(256, 256, (c, w) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, w); c.lineCap = 'round'; k(c); c.lineWidth = 7; c.strokeStyle = '#b3199f'; c.strokeRect(10, 10, 236, 236) })), rubT = platno(256, 256, (c, w) => { c.fillStyle = '#b3199f'; c.fillRect(0, 0, w, w); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 62, 0, 7); c.stroke(); c.beginPath(); c.arc(128, 128, 40, 0, 7); c.stroke(); c.strokeRect(16, 16, 224, 224) })
  const ROZ = [2, 0, 4, 1, 5, 3, 0, 2, 3, 1, 4, 5], TAHY = [[1, 4], [0, 7], [1, 6], [5, 2], [5, 8], [3, 9], [2, 10], [4, 11]], stul = new T.Group(), a = .62, kg = new T.PlaneGeometry(a - .07, a - .07), kram = new RoundedBoxGeometry(a, a, .045, 3, .02), kbila = B('#b9b3a4', { roughness: .8 }), rubM = new T.MeshStandardMaterial({ map: rubT, color: '#d8d8d8', roughness: .8 }), licM = licT.map(t => new T.MeshStandardMaterial({ map: t, color: '#bdb9b0', roughness: .8 }))
  const karty = ROZ.map((s, i) => { const g = sk(mesh(kram, kbila), mesh(kg, licM[s], 0, 0, .0235)), r = mesh(kg, rubM, 0, 0, -.0235); r.rotation.y = PI; g.add(r); g.position.set((i % 4 - 1.5) * .72, (1 - floor(i / 4)) * .72, 0); g.userData = { x: g.position.x, y: g.position.y, r: PI }; stul.add(g); return g }); stul.position.set(-2.1, 1.75, -.95); stul.rotation.x = -.92; sc.add(stul)
  return (t, dt, P, S) => {
    const px = hladce(P, 'pex', S.kde === 'orientak' && S.napad === 1 ? 1 : 0, dt, 2.6); stul.visible = px > .02; if (stul.visible) { const T1 = P.cn === 1 ? t - P.ct - 1.5 : -1, tah = floor(T1 / 1.12), v = T1 - tah * 1.12, lic = new Set(), par = new Set(); TAHY.forEach(([a, b], i) => { if (i < tah) { if (ROZ[a] === ROZ[b]) [a, b].forEach(q => lic.add(q).add(q)) } else if (i === tah) { lic.add(a); if (v > .35) lic.add(b); if (ROZ[a] === ROZ[b] && v > .6) { par.add(a); par.add(b) } } })
      karty.forEach((g, i) => { const u = g.userData, c = lic.has(i) ? 0 : PI; hladce(u, 'r', c, dt, 9); hladce(u, 'h', par.has(i) ? 1 : 0, dt, 9); const z = vyskok(min(1, max(0, px * 2.1 - i * .09))); g.rotation.y = u.r; g.position.z = sin(u.r) * .3 + u.h * .22 + (1 - z) * -1; g.scale.setScalar(z * (1 + u.h * .1)) }) }
    const zde = S.kde === 'orientak', n = zde ? S.napad : -1, o = hladce(P, 'trat', zde ? 1 : .35, dt, 2), jas = P.pop(.25)
    znac.forEach((g, i) => { g.visible = jas > .5; g.scale.setScalar(1) }); cary.forEach((c, i) => kresli(c, P.g < .9 ? 0 : 1)); lamp.forEach((l, i) => l.scale.setScalar(max(.001, (zde ? 1.25 : 1) * P.pop(.2 + i * .03) * (1 - (P.znacky || 0)))))
    if (n !== P.cn) { P.cn = n; P.ct = t } const pr = hladce(P, 'post', n === 0 ? 1 : 0, dt, 4), u = n === 0 ? min(1.12, (t - P.ct - .7) / 7 % 1.35) : 0
    cest.forEach(({ P: B2, o: tr, c, f }) => { const s = max(0, u) * dele; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const k = min(1, max(0, (s - c[i]) / (c[i + 1] - c[i]))), a = B2[i], b = B2[i + 1], hot = s >= c.at(-1); kresli(tr, pr > .05 ? (i + k) / (B2.length - 1) : 0); f.visible = pr > .05; f.scale.setScalar(max(.001, pr) * 1.15); f.position.lerpVectors(a, b, k); f.position.y += -.07 + (hot ? abs(sin(t * 6)) * .1 : abs(sin(t * 11)) * .045); f.rotation.set(hot ? 0 : .22, Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ') })
    bezci.forEach((p, i) => { const q = ((t * .028 + i * .31) % 1) * (okruh.length - 2), k = floor(q), a = okruh[k], b = okruh[k + 1]; p.position.lerpVectors(a, b, q - k); p.position.y += abs(sin(t * 10 + i * 2)) * .05; p.rotation.set(.2, Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ'); p.scale.setScalar(max(.0001, 1 - pr - (P.znacky || 0) - (P.sloup || 0)) * P.pop(.3)); p.visible = p.scale.x > .02 })
    const sl = hladce(P, 'sloup', n === 2 ? 1 : 0, dt, 4); let T2 = n === 2 ? t - P.ct - 1.1 : -1; blud.visible = sl > .05; blud.scale.setScalar(max(.001, sl) * 1.3)
    stopy.forEach(({ P: B2, o: tr, g }, i) => { const u = n === 2 ? max(0, min(1, T2 / usT[i])) : 0; kresli(tr, u); g.visible = u > .01; g.scale.set(1, max(.01, u * usT[i] * .4), 1); if (T2 >= 0 && (u < 1 || i === 4) || (T2 < 0 && !i)) { const f = u * (B2.length - 1), k = min(B2.length - 2, floor(f)), a = B2[k], b = B2[k + 1]; if (T2 >= 0 || !i) { blud.position.lerpVectors(a, b, f - k); blud.position.y += -.07 + abs(sin(t * 11)) * .05; blud.rotation.set(.2, Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ') } T2 = -9 } T2 -= usT[i] })
  }
}

// ---------- geodézie ----------
export function mereni(sc, kr) {
  const G = new T.Group(); sc.add(G); const [sx, sz] = M.stroj, sy = vrch(sx, sz), zluta = B('#ffc21a', { roughness: .4 })
  const stroj = new T.Group(); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; stroj.add(tyc([sin(a) * .22, 0, cos(a) * .22], [sin(a) * .03, .5, cos(a) * .03], .014, zluta)) } stroj.add(val(.055, .03, CERNA, 0, .51, 0))
  const alid = sk(ob(.13, .035, .1, BILA, 0, .02, 0), ob(.03, .17, .09, BILA, -.055, .1, 0), ob(.03, .17, .09, BILA, .055, .1, 0), ob(.12, .022, .04, zluta, 0, .195, 0)), dal = sk(val(.032, .12, CERNA, 0, 0, 0, .028)); dal.children[0].rotation.x = PI / 2; dal.add(mesh(new T.CylinderGeometry(.024, .024, .012, 16).rotateX(PI / 2), B('#4f7fd0', { roughness: .05, metalness: .6 }), 0, 0, .064)); dal.position.y = .115; alid.add(dal); alid.position.y = .53; slij(stroj); slij(alid, [dal]); stroj.add(alid); stroj.position.set(sx, sy, sz); stroj.scale.setScalar(1.25); G.add(stroj)
  const oko = new T.Vector3(sx, sy + (.53 + .115) * 1.25, sz)
  const pt = platno(16, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : '#d8261e'; c.fillRect(0, i * h / 8, w, h / 8) } }), pm = new T.MeshStandardMaterial({ map: pt, roughness: .5 }), sklo = B('#ffd9a0', { roughness: .1, metalness: .4, emissive: '#ff5a30', emissiveIntensity: 0 })
  const hranol = (x, z) => { const m = sklo.clone(), g = sk(val(.013, .62, pm, 0, .31, 0), mesh(new T.CylinderGeometry(.052, .052, .045, 20).rotateX(PI / 2), m, 0, .62, 0), mesh(new T.TorusGeometry(.056, .012, 8, 22), ORANZ, 0, .62, 0)); g.position.set(x, vrch(x, z), z); g.lookAt(sx, g.position.y, sz); g.m = m; g.oko = new T.Vector3(x, g.position.y + .62, z); G.add(g); return g }
  const terce = [[3.35, -2.95], [5.15, -1.65], [2.1, -3.25], [4.1, -1.9]].map(p => hranol(...p))
  const laser = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6).rotateX(PI / 2).translate(0, 0, .5), new T.MeshBasicMaterial({ color: new T.Color('#ff2a1a').multiplyScalar(5), transparent: true, opacity: .9 })); G.add(laser)
  const lide = [[sx - .1, sz + .42, 0], [3.62, -2.8, 0]].map(([x, z], i) => { const p = panak('#ff7a1a', null, 'vesta'); p.position.set(x, vrch(x, z), z); p.lookAt(i ? sx : 3.4, p.position.y, i ? sz : -3); G.add(p); return p })
  // mračno bodů a svítící vrstevnice
  const R = nahoda(9), N = 3400, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), bod = [], sk1 = ['#2a5cff', '#12b5e8', '#2fe08a', '#ff8a1e', '#ff2f5e'].map(b => new T.Color(b)); while (bod.length < N) { const a = R() * 2 * PI, r = 2.5 * Math.sqrt(R()), x = M.hrbet[0] + sin(a) * r, z = M.hrbet[1] + cos(a) * r * .95; if (abs(x) > 5.8 || abs(z) > 5.8) continue; const y = vrch(x, z), i = bod.length, u = min(.999, y / 1.6) * 4, c = sk1[floor(u)].clone().lerp(sk1[floor(u) + 1], u % 1).multiplyScalar(1.7); col.set([c.r, c.g, c.b], i * 3); bod.push({ x, z, y: y + .03, f: R() * .7 + r * .12, h: 1.6 + R() * 1.6 }) }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('color', new T.BufferAttribute(col, 3)); const kt = platno(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill() }), body = new T.Points(pg, new T.PointsMaterial({ size: .075, vertexColors: true, map: kt, alphaTest: .5 })); body.frustumCulled = false; G.add(body)
  const vrst = []; kr.vrstvy.forEach((L, k) => { if (k) for (const l of L) { const b = l.filter((_, i) => i % 3 === 0).map(([x, y]) => new T.Vector3(x, k * TH - .02, -y)); if (b.length < 6 || !b.every(p => p.x > 1.05)) continue; const o = trubka(b, .017, new T.MeshBasicMaterial({ color: new T.Color(sk1[min(4, floor(k / 11 * 5))]).multiplyScalar(2.2) }), true); o.userData.k = k; G.add(o); vrst.push(o) } })
  // vytyčení stavby
  const roh = [[3.35, -.75], [4.95, -.75], [4.95, .45], [3.35, .45]], koliky = roh.map(([x, z]) => { const y = vrch(x, z), g = sk(val(.018, .26, PRKNO, 0, .13, 0), val(.0185, .05, B('#ff2f6e'), 0, .235, 0)); g.position.set(x, y, z); G.add(g); return g }), prov = roh.map((a, i) => { const b = roh[(i + 1) % 4], o = tyc([a[0], vrch(...a) + .2, a[1]], [b[0], vrch(...b) + .2, b[1]], .009, new T.MeshStandardMaterial({ color: '#fff', emissive: '#ff5f92', emissiveIntensity: .9 })); G.add(o); return o })
  const duch = new T.Mesh(new T.BoxGeometry(1.6, .8, 1.2), new T.MeshBasicMaterial({ color: '#ff9cc0', transparent: true, opacity: .16, depthWrite: false })), hrany = new T.LineSegments(new T.EdgesGeometry(duch.geometry), new T.LineBasicMaterial({ color: new T.Color('#ff7fae').multiplyScalar(1.6), transparent: true })), dg = sk(duch, hrany); dg.position.set(4.15, .42, -.15); G.add(dg)
  const smer = new T.Vector3(1, 0, 0), cil = new T.Vector3(), modra = new T.MeshBasicMaterial({ color: new T.Color('#39c6ff').multiplyScalar(2.4) }), usek = (p, q, r) => { const o = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8).rotateX(PI / 2).translate(0, 0, .5), modra); o.position.copy(p); o.lookAt(q); o.userData = { d: p.distanceTo(q), r }; G.add(o); return o }
  const sit = terce.map(h => usek(oko, h.oko, .011)), okraje = [[0, 1], [1, 3], [3, 0], [0, 2], [2, 3]].map(([a, b]) => usek(terce[a].oko, terce[b].oko, .017)), kresliUsek = (o, u) => { o.visible = u > .01; o.scale.set(o.userData.r, o.userData.r, max(.001, o.userData.d * min(1, u))) }
  return (t, dt, P, S) => {
    const zde = S.kde === 'geodezie', n = zde ? S.napad : -1, p = P.pop(.3); stroj.scale.setScalar(1.25 * p); terce.forEach((h, i) => h.scale.setScalar(P.pop(.32 + i * .02))); lide.forEach((l, i) => l.scale.setScalar(P.pop(.34) * .95))
    if (n !== P.gn) { P.gn = n; P.gt = t } const T0 = t - P.gt
    const dosah = n === 2 ? koliky.map(k => k.position.clone().setY(k.position.y + .24)) : terce.map(h => h.oko), tm = zde ? max(0, T0 - 1.3) / 1.25 : t / 1.7, k = floor(tm) % dosah.length, uv = tm % 1
    cil.copy(dosah[k]).sub(oko).normalize(); smer.lerp(cil, 1 - Math.exp(-dt * 7)).normalize(); alid.rotation.y = Math.atan2(smer.x, smer.z); dal.rotation.x = -Math.asin(smer.y)
    const trefa = zde && uv > .38 && smer.dot(cil) > .999; laser.visible = trefa; if (trefa) { laser.position.copy(oko); laser.lookAt(dosah[k]); laser.scale.set(.0075, .0075, oko.distanceTo(dosah[k])) } terce.forEach((h, i) => { h.m.emissiveIntensity = trefa && n !== 2 && i === k ? 4 : 0 })
    sit.forEach((o, i) => kresliUsek(o, n === 1 && tm > i + .55 ? 1 : 0)); okraje.forEach((o, i) => kresliUsek(o, n === 1 ? vydrz(tm, 4 + i * .35, 4.6 + i * .35) : 0))
    const mr = hladce(P, 'body', n === 0 ? 1 : 0, dt, 5); body.visible = mr > .03; body.material.size = .085 * mr; if (T0 < 2.5) P.lezi = false; if (body.visible && !P.lezi) { P.lezi = T0 >= 2.5; for (let i = 0; i < N; i++) { const b = bod[i], u = max(0, min(1, (T0 - b.f) / .9)), e = 1 - (1 - u) ** 3; pos[i * 3] = b.x; pos[i * 3 + 1] = b.y + b.h * (1 - e) + (u ? 0 : 50); pos[i * 3 + 2] = b.z } pg.attributes.position.needsUpdate = true }
    vrst.forEach(o => kresli(o, n === 0 ? vydrz(T0, 1.5 + o.userData.k * .2, 2.6 + o.userData.k * .2) : 0))
    const vy = hladce(P, 'vytyc', n === 2 ? 1 : 0, dt, 2); koliky.forEach((q, i) => q.scale.setScalar(vyskok(vy * 2.4 - i * .25))); prov.forEach((o, i) => { o.visible = vy > .5 + i * .1 }); dg.visible = vy > .8; const z = vydrz(vy, .8, 1); dg.scale.y = max(.01, z); dg.position.y = .02 + .4 * z
  }
}

// ---------- dům a kuchyň ----------
export const DVIRKA = ['#1f6a6d', '#d0643a', '#efe9da', '#7f9b6e', '#2c3f66']
export function dum(sc) {
  const [cx, cz] = M.dum, G = new T.Group(); G.position.set(cx, .0, cz); sc.add(G)
  const W = 2.8, D = 2, H = .92, s = .07, zed = B('#f4eee0', { roughness: .9 }), zare = platno(128, 128, (c, w) => { const g = c.createRadialGradient(70, 46, 4, 64, 64, 96); g.addColorStop(0, '#fff2cf'); g.addColorStop(.35, '#ffc873'); g.addColorStop(1, '#c9651f'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(120,48,14,.35)'; c.fillRect(0, 0, 16, w); c.fillRect(w - 16, 0, 16, w); c.fillRect(0, 104, w, 24) }), okno = new T.MeshStandardMaterial({ color: '#27304a', roughness: .1, metalness: .35, emissive: '#ffffff', emissiveMap: zare, emissiveIntensity: 0 }), ram = B('#fffdf6')
  const podl = platno(512, 512, (c, w) => { c.fillStyle = '#a5743f'; c.fillRect(0, 0, w, w); for (let j = 0; j < 12; j++) for (let i = -1; i < 4; i++) { const q = (j * 37 + i * 53) % 7; c.fillStyle = `hsl(${30 + q},${46 + q * 2}%,${60 + q * 1.6}%)`; c.fillRect(i * 160 + j % 3 * 53, j * 43, 158, 41) } })
  podl.wrapS = podl.wrapT = T.RepeatWrapping; podl.repeat.set(2, 1.7)
  G.add(ob(W + .16, .1, D + .16, B('#b9b2a4'), 0, .0, 0, .02)); const f = mesh(new T.PlaneGeometry(W, D), new T.MeshStandardMaterial({ map: podl, roughness: .55 }), 0, .056, 0); f.rotation.x = -PI / 2; G.add(f)
  for (let i = 0; i < 9; i++) G.add(kv(1.7, .05, .062, PRKNO, .1, .012, D / 2 + .15 + i * .07))
  // stěna s okny; stit = výška štítu
  const stena = (w, h, diry, stit = 0) => { const q = new T.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, h); if (stit) q.lineTo(0, h + stit); q.lineTo(-w / 2, h); q.closePath(); const g = new T.Group(); for (const [x, y, a, b] of diry) { const p = new T.Path(); p.moveTo(x, y); p.lineTo(x, y + b); p.lineTo(x + a, y + b); p.lineTo(x + a, y); p.closePath(); q.holes.push(p)
      g.add(mesh(new T.PlaneGeometry(a, b), okno, x + a / 2, y + b / 2, s * .5)); const zad = new T.Mesh(new T.PlaneGeometry(a, b), okno); zad.rotation.y = PI; zad.position.set(x + a / 2, y + b / 2, s * .48); g.add(zad); for (const [rx, ry, rw, rh] of [[x + a / 2, y, a + .03, .03], [x + a / 2, y + b, a + .03, .03], [x, y + b / 2, .03, b], [x + a, y + b / 2, .03, b], [x + a / 2, y + b / 2, .018, b]]) g.add(kv(rw, rh, s + .03, ram, rx, ry, s / 2)) }
    g.add(mesh(new T.ExtrudeGeometry(q, { depth: s, bevelEnabled: false }), zed)); return g }
  const STIT = .78, zadni = stena(W, H, [[-.95, .42, .5, .32], [.35, .3, .8, .46]]); zadni.position.set(0, .05, -D / 2); zadni.rotation.y = 0; G.add(zadni)
  const leva = stena(D, H, [[-.1, .4, .62, .36]], STIT); leva.position.set(-W / 2 + s, .05, 0); leva.rotation.y = -PI / 2; const prava = stena(D, H, [[-.62, .1, 1.24, .7]], STIT); prava.position.set(W / 2 - s, .05, 0); prava.rotation.y = PI / 2; G.add(leva, prava)
  const pred = stena(W, H, [[-1.18, .36, .62, .4], [.5, .1, .72, .66]]); pred.position.set(0, .05, D / 2 - s); pred.add(ob(.34, .7, .04, B('#b8261e', { roughness: .45 }), -.1, .35, s + .005, .01), mesh(new T.SphereGeometry(.018, 10, 8), KOV, .02, .34, s + .035), kv(.5, .03, .24, TMA, -.1, .8, s + .1)); G.add(pred)
  // střecha
  const st = new T.Group(), ta = B('#3d4556', { roughness: .85 }), sklon = Math.atan2(STIT, D / 2), del = hypot(STIT, D / 2) + .2; for (const z of [1, -1]) { const g = new T.Group(); g.add(ob(W + .34, .055, del, ta, 0, 0, del / 2 - .01, .01)); for (let i = 0; i <= 12; i++) g.add(kv(.018, .03, del, ta, -(W + .3) / 2 + i * (W + .3) / 12, .035, del / 2)); g.rotation.set(sklon, z > 0 ? 0 : PI, 0, 'YXZ'); st.add(g) } st.position.y = .05 + H + STIT + .03; st.add(ob(.22, .5, .22, B('#b5573a', { roughness: .9 }), .85, -.12, -.36), ob(.27, .05, .27, B('#d9d3c7'), .85, .14, -.36)); slij(st); G.add(st)
  const kour = Array.from({ length: 9 }, (_, i) => { const m = new T.Mesh(new T.IcosahedronGeometry(.07, 1), new T.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .5, depthWrite: false })); m.userData.f = i / 9; G.add(m); return m })
  // kuchyň: devět skříněk, tři uspořádání [x, z, natočení]
  const dv = B(DVIRKA[0], { roughness: .42 }).clone(), deska = B('#e9d9bb', { roughness: .35 }), k = .27, K = new T.Group(); K.position.y = .056; G.add(K)
  const skrin = typ => { const g = new T.Group(), v = typ === 'lednice' ? .78 : .34; g.add(kv(k - .006, v - .03, k - .03, typ === 'lednice' ? KOV : dv, 0, v / 2 + .015, -.012))
    const cel = (h, y) => g.add(ob(k - .018, h, .018, typ === 'lednice' ? B('#dfe2e6', { metalness: .55, roughness: .3 }) : dv, 0, y, k / 2 - .02, .005), ob(.1, .01, .014, CERNA, 0, y + h / 2 - .035, k / 2 - .004, .004))
    if (typ === 'lednice') { cel(.46, .53); cel(.25, .16) } else { typ === 'supl' ? [.075, .17, .265].forEach(y => cel(.085, y)) : typ === 'trouba' ? (g.add(ob(k - .02, .27, .02, CERNA, 0, .17, k / 2 - .02, .005), ob(.17, .1, .006, new T.MeshStandardMaterial({ color: '#30201a', emissive: '#ff7a22', emissiveIntensity: .9 }), 0, .16, k / 2 - .006, .003), ob(.18, .01, .016, KOV, 0, .27, k / 2 + .004, .004))) : cel(.28, .17); g.add(ob(k + .002, .026, k + .015, deska, 0, v + .012, .002, .006)) }
    if (typ === 'trouba') { g.add(ob(.22, .008, .2, CERNA, 0, v + .028, 0, .003)); for (const [x, z] of [[-.05, -.045], [.055, -.045], [-.05, .05], [.055, .05]]) { const r = mesh(new T.TorusGeometry(.027, .003, 6, 20).rotateX(PI / 2), svit('#ff4a22', 1.8), x, v + .034, z); r.castShadow = false; g.add(r) } g.add(val(.036, .05, B('#d0342a', { roughness: .3 }), .055, v + .06, -.045), val(.012, .012, CERNA, .055, v + .09, -.045)) }
    if (typ === 'drez') { g.add(ob(.18, .012, .14, KOV, 0, v + .024, .01, .004), ob(.15, .006, .11, B('#6f757d', { metalness: .6, roughness: .4 }), 0, v + .03, .01, .003), tyc([0, v + .02, -.09], [0, v + .14, -.09], .008, KOV), tyc([0, v + .14, -.09], [0, v + .125, -.02], .007, KOV)) }
    if (typ === 'miska') g.add(mesh(new T.SphereGeometry(.05, 16, 8, 0, 7, 1.6, 1.5), B('#3e7fb5', { side: 2, roughness: .3 }), 0, v + .075, 0), ...[['#d8322a', -.02, .01], ['#7fb23a', .02, .015], ['#f2a51e', 0, -.02]].map(([b, x, z]) => mesh(new T.SphereGeometry(.022, 12, 10), B(b, { roughness: .4 }), x, v + .078, z)))
    if (typ === 'kytka') g.add(val(.03, .05, B('#c8643c'), -.04, v + .05, -.03, .036), ...[0, 1, 2, 3, 4].map(i => mesh(new T.SphereGeometry(.026, 8, 6), B('#4b9650'), -.04 + sin(i * 1.3) * .025, v + .1 + i * .008, -.03 + cos(i * 1.3) * .025)))
    slij(g); K.add(g); return g }
  const sada = ['lednice', 'supl', 'drez', 'kytka', 'trouba', 'supl', 'miska', 'dvirka', 'supl'].map(skrin), X = i => -1.18 + i * k, Z = i => -.79 + i * k
  const USP = [
    [[X(0), Z(0), 0], [X(1), Z(0), 0], [X(2), Z(0), 0], [X(3), Z(0), 0], [X(4), Z(0), 0], [X(0), Z(1), 1], [X(0), Z(2), 1], [X(0), Z(3), 1], [X(5), Z(0), 0]],
    [[X(0), Z(0), 0], [X(1), Z(0), 0], [X(2), Z(0), 0], [X(3), Z(0), 0], [X(2.1), .26, 2], [X(1.1), .26, 2], [X(3.1), .26, 2], [X(4), Z(0), 0], [X(5), Z(0), 0]],
    [[X(0), Z(0), 0], [X(1), Z(0), 0], [X(2), Z(0), 0], [X(3), Z(0), 0], [X(5), Z(1), 3], [X(0), Z(1), 1], [X(0), Z(2), 1], [X(4), Z(0), 0], [X(5), Z(2), 3]],
  ]; sada.forEach((g, i) => { g.userData = { x: USP[0][i][0], z: USP[0][i][1], r: USP[0][i][2] } })
  const police = sk(ob(1.0, .02, .13, PRKNO, 0, 0, 0, .005)); [['#d0643a', -.42], ['#efe9da', -.3], ['#1f6a6d', -.2], ['#f2b632', .1], ['#efe9da', .2], ['#7f9b6e', .33]].forEach(([b, x], i) => police.add(val(.026, .05 + i % 3 * .022, B(b, { roughness: .3 }), x, .035 + i % 3 * .011, 0))); police.position.set(-.42, .8, -.9 + .01); G.add(police)
  // jídelní kout
  const stul = sk(val(.34, .03, PRKNO, 0, .32, 0, .34, 32), val(.03, .3, CERNA, 0, .16, 0), val(.14, .015, CERNA, 0, .01, 0, .13, 24), mesh(new T.SphereGeometry(.05, 14, 10), B('#f4f0e4', { roughness: .3 }), 0, .37, 0)); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .6, z = sk(ob(.17, .025, .17, B('#d9a86a'), 0, .19, 0), ob(.17, .17, .02, B('#d9a86a'), 0, .3, .08)); for (const [x, y] of [[-.07, -.07], [.07, -.07], [-.07, .07], [.07, .07]]) z.add(val(.008, .18, TMA, x, .09, y)); z.position.set(sin(a) * .45, 0, cos(a) * .45); z.rotation.y = a; stul.add(z) }
  const kob = mesh(new T.CylinderGeometry(.62, .62, .012, 48), B('#c9483a', { roughness: 1 }), 0, .008, 0), kob2 = mesh(new T.CylinderGeometry(.54, .54, .013, 48), B('#efe3c9', { roughness: 1 }), 0, .009, 0); stul.add(kob, kob2); stul.position.set(.78, .056, .12); G.add(stul)
  slij(stul); const lus = sk(val(.004, .4, CERNA, 0, .24, 0), mesh(new T.ConeGeometry(.12, .1, 24, 1, true), B('#f2b632', { side: 2 }), 0, 0, 0), mesh(new T.SphereGeometry(.035, 14, 10), svit('#ffd890', 7), 0, -.02, 0)); lus.position.set(.78, .86, .12); G.add(lus)
  const svetlo = new T.PointLight('#ffc27a', 0, 5, 1.6), venku = new T.PointLight('#ffb35c', 0, 4.5, 1.4); svetlo.position.set(.3, .85, .25); venku.position.set(.4, .7, D / 2 + 1.05); G.add(svetlo, venku)
  slij(pred); slij(G, [st, pred, K])
  // slunce na oblouku
  const obl = new T.Group(), oh = []; for (let i = 0; i <= 26; i++) { const a = PI * i / 26, b = new T.Mesh(new T.SphereGeometry(.022, 8, 6), svit('#ffc44a', 2)); b.position.set(-cos(a) * 1.95, .35 + sin(a) * 1.75, .2); obl.add(b); oh.push(b) } const slun = new T.Mesh(new T.SphereGeometry(.15, 24, 18), svit('#ffcf5a', 6)); obl.add(slun); G.add(obl)
  // rodina: jeden doma, pět dalších přijde po cestě
  const domaci = panak('#b8261e', '#f4eee0'); domaci.position.set(-.1, .04, D / 2 + .3); G.add(domaci)
  const ces = poloz(CESTY.prichod, 80, 0), host = ['#1f6a6d', '#f0b429', '#7a4fa3', '#d0643a', '#3c8a4f'].map((b, i) => { const p = panak(b, ['#d0643a', '#1f6a6d', '#f4eee0', '#2c3f66', '#f0b429'][i]), l = lucerna(); l.scale.setScalar(.62); l.position.set(.13, .05, .03); p.add(l); p.scale.setScalar([1, .95, .8, .88, 1.02][i]); sc.add(p); return { p, l, v: p.scale.x, x: cx - .95 + i * .4, z: cz + D / 2 + 1.0 - abs(i - 2) * .11 } })
  const o = { slunce: null }, OBLOHA = new T.Color('#a9cdf0')
  o.krok = (t, dt, P, S) => {
    const zde = S.kde === 'dum', n = zde ? S.napad : -1, r = hladce(P, 'strecha', zde ? 1 : 0, dt, 2.4), lift = vydrz(r, 0, .95)
    const zv = P.pop(.36); G.scale.set(1, max(.001, zv), 1); G.visible = zv > .01
    st.position.set(0, .05 + H + STIT + .03 + lift * 2.6, -lift * 2.4); st.rotation.x = -lift * .5; st.visible = lift < .97; st.traverse(q => { if (q.isMesh) q.castShadow = lift < .12 }); pred.position.y = .05 - vydrz(r, .1, .9) * (H + .1); pred.visible = r < .93; obl.visible = false
    const sv = hladce(P, 'sviti', S.kde === 'start' ? 0 : 1, dt, 2) * P.svet; okno.emissiveIntensity = sv * 1.15 * (1 - lift); okno.color.set('#27304a').lerp(OBLOHA, lift); svetlo.intensity = sv * (1.1 + lift * .8); venku.intensity = sv * P.noc * 3.4 * (1 - lift)
    kour.forEach(m => { const u = (t * .16 + m.userData.f) % 1; m.position.set(.85 + sin(u * 5 + t * .2) * .08 + u * .3, .05 + H + STIT + .2 + u * 1.1, -.36); m.scale.setScalar((.5 + u * 1.6) * (1 - lift)); m.material.opacity = .42 * (1 - u) * sv; m.visible = lift < .5 && zv > .9 })
    const u = n === 1 ? floor((t - (P.kt ?? t)) / 3.2) % 3 : n === 0 ? 0 : 1; if (n !== P.kn) { P.kn = n; P.kt = t }
    sada.forEach((g, i) => { const q = g.userData, c = USP[u][i], pr = abs(q.x - c[0]) + abs(q.z - c[1]); hladce(q, 'x', c[0], dt, 4.5 - i * .15); hladce(q, 'z', c[1], dt, 4.5 - i * .15); let d = (c[2] - q.r + 6) % 4 - 2; q.r += d * (1 - Math.exp(-dt * 4)); g.position.set(q.x, min(.16, pr * .22), q.z); g.rotation.y = q.r * PI / 2 })
    const b = n === 0 ? floor((t - P.kt) / 1.9) % DVIRKA.length : 0; dv.color.lerp(new T.Color(DVIRKA[b]), 1 - Math.exp(-dt * 6))
    const sl = hladce(P, 'slunce', n === 2 ? 1 : 0, dt, 2.5); obl.visible = sl > .05; const a = PI * (.08 + .84 * (.5 - .5 * cos((t - (P.kt ?? 0)) * .55))); slun.position.set(-cos(a) * 1.95, .35 + sin(a) * 1.75, .2); slun.scale.setScalar(max(.01, sl)); oh.forEach(q => q.scale.setScalar(max(.01, sl))); o.slunce = sl > .05 ? { a: sl, x: -cos(a) * 9, y: 1.2 + sin(a) * 9, z: 4.5 } : null
    domaci.scale.setScalar(P.pop(.45) * (S.kde === 'dum' ? .001 : 1)); domaci.position.y = .04 + (S.kde === 'rodina' ? abs(sin(t * 3.2)) * .04 : 0)
    const zve = S.kde === 'rodina' || (S.kde !== 'start' && S.byla); if (S.kde === 'rodina' && P.rt == null) P.rt = t
    host.forEach((h, i) => { const T0 = P.rt == null ? -1 : t - P.rt - .5 - i * .55, q = max(0, min(1, T0 / 2.6)); h.p.visible = T0 > 0 && zve && S.kde !== 'dum'; if (!h.p.visible) return; const e = q * 58, j = floor(e), A = ces[j], C = ces[min(80, j + 1)], f = vydrz(q, .55, 1); h.p.position.set((A.x + (C.x - A.x) * (e - j)) * (1 - f) + h.x * f, (q < 1 ? abs(sin(t * 9 + i)) * .06 : 0), (A.z + (C.z - A.z) * (e - j)) * (1 - f) + h.z * f); h.p.rotation.y = q < 1 ? Math.atan2(C.x - A.x, C.z - A.z) : PI + (2 - i) * -.12 + sin(t * .8 + i) * .1; h.p.scale.setScalar(h.v * min(1, T0 * 3)); rozsvit(h.l, vydrz(T0, 2.9 + i * .1, 3.4 + i * .1)) })
  }
  return o
}

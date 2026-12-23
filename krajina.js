// Model krajiny z vrstev: výšky → vrstevnice → skládané desky, na nich natištěná mapa pro orientační běh a les.
import * as T from 'three'
const { PI, sin, cos, min, max, exp, hypot, round, floor } = Math
export const TH = .14, POL = 6                                        // síla jedné desky, polovina strany modelu
export const nahoda = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const M = { tabor: [-3.35, 2.75], dum: [3.1, 2.75], stroj: [1.55, -.75], hrbet: [3.35, -3.15] }
const hrb = (x, z, a, b, rx, rz) => exp(-(((x - a) / rx) ** 2 + ((z - b) / rz) ** 2))
const vlny = (x, z) => sin(x * 1.7 + sin(z * 1.1) * 1.4) * .5 + sin(z * 2.1 + sin(x * 1.3 + 2) * 1.2) * .5
const jezero = (x, z) => hypot((x + .55) / 1.35, (z - 4.15) / .82) - 1 + .1 * vlny(x * 1.4, z * 1.4)
const okraj = (x, z) => { const r = .55, q = POL - .1 - r, a = Math.abs(x) - q, b = Math.abs(z) - q; return r - (hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0)) }
export function vyska(x, z) {
  const k = 2.35 * hrb(x, z, -2.3, -2.5, 2.25, 1.95) + .55 * hrb(x, z, -4.3, -1.3, 1.1, 1.2) + 1.5 * hrb(x, z, M.hrbet[0], M.hrbet[1], 1.75, 1.35) + .3 * hrb(x, z, .3, -5, 1.6, 1.1)
  return k * (1 + .13 * vlny(x, z)) + .02
}
export const vrch = (x, z) => jezero(x, z) < 0 ? -TH : max(0, round(vyska(x, z) / TH)) * TH
// lomená čára položená na model: nad schody jede plynule
export function poloz(body, n = 160, nad = .05) {
  const k = new T.CatmullRomCurve3(body.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), P = k.getSpacedPoints(n), y = P.map(p => vrch(p.x, p.z))
  P.forEach((p, i) => { let s = 0, w = 0; for (let j = -4; j <= 4; j++) { let m = 0; for (let q = -2; q <= 2; q++) m = max(m, y[max(0, min(n, i + j + q))]); s += m; w++ } p.y = s / w + nad })
  return P
}
// marching squares; f > 0 je uvnitř, smyčky proti směru hodin jsou obrysy, po směru díry (y = -z)
function izo(f, n = 120) {
  const A = POL + .05, d = 2 * A / n, N = n + 1, v = new Float32Array(N * N), sou = i => -A + i * d
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) v[j * N + i] = f(sou(i), -sou(j)) || 1e-6
  const dalsi = new Map(), bod = new Map()
  const hrana = (i, j, svisla) => { const id = 2 * (j * N + i) + svisla; if (!bod.has(id)) { const a = v[j * N + i], b = svisla ? v[(j + 1) * N + i] : v[j * N + i + 1], t = a / (a - b); bod.set(id, svisla ? [sou(i), sou(j) + t * d] : [sou(i) + t * d, sou(j)]) } return id }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = [v[j * N + i] > 0, v[j * N + i + 1] > 0, v[(j + 1) * N + i + 1] > 0, v[(j + 1) * N + i] > 0], s = u[0] + u[1] + u[2] + u[3]; if (!s || s === 4) continue
    const E = [() => hrana(i, j, 0), () => hrana(i + 1, j, 1), () => hrana(i, j + 1, 0), () => hrana(i, j, 1)]
    for (let k = 0; k < 4; k++) if (u[k] && !u[(k + 1) % 4]) { let q = (k + 3) % 4; while (!(!u[q] && u[(q + 1) % 4])) q = (q + 3) % 4; dalsi.set(E[k](), E[q]()) }
  }
  const L = []
  while (dalsi.size) { const a = dalsi.keys().next().value, l = []; let e = a; while (dalsi.has(e)) { const m = dalsi.get(e); dalsi.delete(e); l.push(bod.get(e)); e = m } if (l.length > 8) L.push(l) }
  return L
}
const plocha = l => { let s = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) s += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return s / 2 }
const uvnitr = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c }
function tvary(L) {
  const ven = L.filter(l => plocha(l) > .02), diry = L.filter(l => plocha(l) < -.02)
  return ven.map(l => { const s = new T.Shape(l.map(p => new T.Vector2(...p))); s.holes = diry.filter(d => uvnitr(d[0], l)).map(d => new T.Path(d.map(p => new T.Vector2(...p)))); return s })
}

export const CESTY = {
  prichod: [[.75, 5.9], [1.05, 5.1], [1.9, 4.75], [2.75, 4.6], [3.1, 4.15]],
  tabor: [[1.05, 5.1], [1.15, 3.6], [.6, 2.6], [-.7, 2.45], [-1.9, 2.6]],
  hreben: [[.6, 2.6], [.1, 1.4], [-1.3, .9], [-3.1, .75], [-4.7, .1], [-5.35, -1.5], [-4.9, -3.4], [-3.6, -4.75], [-1.5, -5], [.35, -4.1], [.7, -2.4], [.55, -.6], [.1, 1.4]],
}
export const KOUT = [-5.28, 0, 4.5]                                          // malá krabice s robotem schovaná mezi smrky
export const STEZKA = [[-3.7, 1.35], [-4.45, .55], [-4.75, -.55], [-4.1, -1.15], [-3.35, -1.35]]                     // noční hra z tábora na kopec
export const POSTUPY = [[[-4.35, -2.1], [-3.4, -2.35], [-2.35, -2.6], [-1.2, -2.5], [-.15, -2.35]], [[-4.35, -2.1], [-4.75, -1.2], [-4.1, -.15], [-3, .75], [-1.3, .85], [-.1, .35], [.45, -.9], [.35, -1.8], [-.15, -2.35]]]
export const TRAT = [[-.35, 1.05], [-2.2, -.35], [-4.35, -2.1], [-2.35, -4.1], [-.15, -2.35], [.5, .55]]   // start, kontroly 1–4, cíl
const LOUKY = [[...M.tabor, 2.15], [...M.dum, 2.2], [...M.hrbet, 1.75], [2.6, -.4, 1.95], [.35, 1.1, 1.05], [4.6, .1, 1.3], [-2.4, -2.55, .75]]
const HUSTNIKY = [[-4.4, -3.6, .8], [-.4, -4, .85], [-3.9, -.4, .6], [-.7, -.8, .7], [5.1, -4.9, .7]]
const pole = (K, a) => (x, z) => min(okraj(x, z) + .3, max(...K.map(([p, q, r]) => 1 - hypot(x - p, z - q) / r)) + a * vlny(x * 1.5 + 3, z * 1.5))

function mapa(vrstvy, stromy, cista) {
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), q = S / (2 * POL)
  g.fillStyle = '#d6e5ab'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); g.scale(q, -q); g.lineJoin = g.lineCap = 'round'
  const cesta = L => { g.beginPath(); for (const l of L) { l.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath() } }
  const vypln = (f, b) => { cesta(izo(f, 110)); g.fillStyle = b; g.fill('evenodd') }
  vypln(pole(HUSTNIKY, .16), '#a8d684'); vypln(pole(HUSTNIKY.map(([x, z, r]) => [x, z, r * .6]), .16), '#6fb95c')
  vypln(pole(LOUKY, .13), '#fbdc8c'); vypln(pole(LOUKY.map(([x, z, r]) => [x, z, r * .74]), .13), '#fcc95a')
  g.strokeStyle = 'rgba(40,110,170,.28)'; g.lineWidth = .014; for (let x = -5; x <= 5; x += 1.25) { g.beginPath(); g.moveTo(x, -POL); g.lineTo(x, POL); g.stroke() }
  const krivka = (P, w, b, d = []) => { const k = new T.CatmullRomCurve3(P.map(([x, z]) => new T.Vector3(x, -z, 0)), false, 'centripetal').getSpacedPoints(160); g.beginPath(); k.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.setLineDash(d); g.lineWidth = w; g.strokeStyle = b; g.stroke(); g.setLineDash([]) }
  krivka([[-1.6, -1.5], [-1.2, -.5], [-1.5, .4], [-1.1, 1.6], [-.9, 3.4]], .05, '#3fa9d8')
  krivka(CESTY.hreben, .055, '#33291f', [.2, .1]); krivka(CESTY.tabor, .055, '#33291f', [.2, .1]); krivka(CESTY.prichod, .2, '#33291f'); krivka(CESTY.prichod, .15, '#e2b98d')
  // stín u paty každé desky a pod stromy
  vrstvy.forEach((L, i) => { if (!i) return; cesta(L); g.save(); if (!cista) { g.shadowColor = 'rgba(70,36,10,.55)'; g.shadowBlur = 26 } g.strokeStyle = '#a85a24'; g.lineWidth = .02; g.stroke(); g.restore() })
  cesta(izo((x, z) => min(okraj(x, z), jezero(x, z)))); g.strokeStyle = '#1f6f9c'; g.lineWidth = .05; g.stroke()
  if (!cista) for (const s of stromy) { const r = .27 * s.s, h = g.createRadialGradient(s.x, -s.z, 0, s.x, -s.z, r); h.addColorStop(0, 'rgba(28,48,30,.62)'); h.addColorStop(.5, 'rgba(28,48,30,.3)'); h.addColorStop(1, 'rgba(28,48,30,0)'); g.fillStyle = h; g.beginPath(); g.arc(s.x, -s.z, r, 0, 7); g.fill() }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 12; t.repeat.set(1 / (2 * POL), 1 / (2 * POL)); t.offset.set(.5, .5); return t
}

function rozmistiStromy() {
  const R = nahoda(5), S = [], louka = pole(LOUKY, .13), husti = pole(HUSTNIKY, .16)
  const usek = (x, z, P) => { let m = 9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); m = min(m, hypot(x - a - t * (c - a), z - b - t * (d - b))) } return m }
  for (let i = 0; i < 9000 && S.length < 360; i++) {
    const x = (R() * 2 - 1) * POL, z = (R() * 2 - 1) * POL, h = husti(x, z) > 0; if (okraj(x, z) < .22 || jezero(x, z) < .28 || louka(x, z) > -.06) continue
    if (hypot(x + 1.3, (z - 1.5) / 1.6) < .45) continue                  // volné místo u startu závodu
    if (min(usek(x, z, CESTY.hreben), usek(x, z, CESTY.tabor), usek(x, z, CESTY.prichod), usek(x, z, STEZKA), ...POSTUPY.map(p => usek(x, z, p))) < .17 || TRAT.some(([a, b]) => hypot(x - a, z - b) < .42) || TRAT.some(([a, b], i) => i && hypot(x - (a + TRAT[i - 1][0]) / 2, z - (b + TRAT[i - 1][1]) / 2) < .3)) continue
    if (x > 1.2 && x < 5.3 && z > 3.5 || z > 4.5 && R() < .45) continue
    if (S.some(s => hypot(s.x - x, s.z - z) < (h ? .2 : .29))) continue
    S.push({ x, z, s: h ? .5 + R() * .3 : (z > 4 ? .5 : .72) + R() * (z > 4 ? .35 : .62), r: R() * 6, b: R(), l: !h && R() < .16, d: hypot(x, z) / 8 + R() * .3 })
  }
  for (const [x, z, s] of [[1.35, 1.9, 1], [4.95, 1.25, .9], [5.35, 4.9, .7], [1.35, 3.9, .75], [4.6, 5.5, .5], [5.1, 5.45, .62], [2.2, 5.6, .45], [-5.3, 4.9, 1.2], [-4.7, 5.3, .95], [-5.4, 1.2, 1.1], [-1.5, 5.45, 1], [5.4, -.9, .9]]) S.push({ x, z, s, r: x, b: .5, l: x > 0, d: .8 })
  return S.filter(q => hypot(q.x - KOUT[0], q.z - KOUT[2]) > .22)
}

export function krajina(sc) {
  const G = new T.Group(); sc.add(G)
  const vrstvy = []; for (let k = 0; ; k++) { const L = izo((x, z) => min(okraj(x, z), jezero(x, z) * 1.2, k ? vyska(x, z) - (k - .5) * TH : 9)); if (!L.length) break; vrstvy.push(L) }
  const stromy = rozmistiStromy(), tx = mapa(vrstvy, stromy), cista = mapa(vrstvy, stromy, true)
  const lic = new T.MeshStandardMaterial({ map: tx, roughness: .82 }), bok = new T.MeshStandardMaterial({ color: '#c98a4e', roughness: .85 })
  const desky = vrstvy.map((L, k) => {
    const g = new T.ExtrudeGeometry(tvary(L), { depth: TH - .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .012, bevelOffset: -.012, bevelSegments: 1 }); g.rotateX(-PI / 2)
    const m = new T.Mesh(g, [lic, bok]); m.castShadow = m.receiveShadow = true; m.userData.y = (k - 1) * TH + .01; G.add(m); return m })
  const sokl = new T.Mesh(new T.ExtrudeGeometry(tvary(izo(okraj)), { depth: .42, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: '#8a5a34', roughness: .7 })); sokl.rotation.x = -PI / 2; sokl.position.y = -TH - .48; sokl.castShadow = sokl.receiveShadow = true; G.add(sokl)
  const voda = new T.Mesh(new T.PlaneGeometry(4.4, 3), new T.MeshStandardMaterial({ color: '#2f9fd0', roughness: .08, metalness: .25, envMapIntensity: 1.6 })); voda.rotation.x = -PI / 2; voda.position.set(-.5, -TH + .012, 4.15); voda.receiveShadow = true; G.add(voda)

  // stromy: jehličnany ze tří kuželů, listnáče z koule
  const spoj = casti => { const P = [], Nn = [], C = []; for (const [g, b] of casti) { const u = g.index ? g.toNonIndexed() : g, c = new T.Color(b); u.computeVertexNormals(); P.push(...u.attributes.position.array); Nn.push(...u.attributes.normal.array); for (let i = 0; i < u.attributes.position.count; i++) C.push(c.r, c.g, c.b) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g }
  const kuz = (r, h, y, b, ro = 0) => [new T.ConeGeometry(r, h, 8).rotateY(ro).translate(0, y + h / 2, 0), b]
  const smrk = spoj([[new T.CylinderGeometry(.022, .03, .14, 6).translate(0, .06, 0), '#7a4f2c'], kuz(.2, .26, .1, '#cfd8cf'), kuz(.16, .24, .24, '#e6ece2', .4), kuz(.115, .24, .38, '#ffffff', .8)])
  const buk = spoj([[new T.CylinderGeometry(.018, .026, .24, 6).translate(0, .11, 0), '#7a4f2c'], [new T.IcosahedronGeometry(.17, 1).scale(1, 1.08, 1).translate(0, .37, 0), '#ffffff'], [new T.IcosahedronGeometry(.1, 1).translate(.1, .29, .06), '#e8e8e0']])
  const lm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, flatShading: true }), sady = [smrk, buk].map((g, i) => { const s = stromy.filter(q => +!!q.l === i), m = new T.InstancedMesh(g, lm, s.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.forEach((q, n) => m.setColorAt(n, new T.Color(i ? ['#a9c64a', '#c9bd3e', '#8fb84a'][floor(q.b * 3)] : ['#2f7a4d', '#3c8a4f', '#23664a', '#4b9650'][floor(q.b * 4)]))); G.add(m); return { m, s } })
  const kv = new T.Matrix4(), qt = new T.Quaternion(), os = new T.Vector3(0, 1, 0), p = new T.Vector3(), sk = new T.Vector3()
  const zpruz = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
  let klic = ''
  return {
    G, vrstvy, zpruz,
    // r = růst desek 0–1, l = les 0–1 (0 = holá mapa), kdy = odkud raší
    rust(r, l, les) {
      const k = `${r.toFixed(3)} ${l.toFixed(3)} ${les.toFixed(3)}`; if (k === klic) return; klic = k; lic.map = les < .6 || l < .4 ? cista : tx
      desky.forEach((m, i) => { const t = max(0, min(1, r * 1.9 - i / desky.length * .9)), e = 1 - (1 - t) ** 3; m.position.y = -TH + .01 + i * .012 + (m.userData.y + TH - .01 - i * .012) * e })
      for (const { m, s } of sady) { s.forEach((q, i) => { const v = zpruz((l * 1.8 - q.d * .7) * 1.6) * zpruz((les * 1.8 - q.d * .7) * 1.6) * q.s; kv.compose(p.set(q.x, vrch(q.x, q.z), q.z), qt.setFromAxisAngle(os, q.r), sk.setScalar(max(v, .0001))); m.setMatrixAt(i, kv) }); m.instanceMatrix.needsUpdate = true }
    },
  }
}

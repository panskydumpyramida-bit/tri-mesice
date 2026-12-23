// Robot v čepici Jizerka 2026. Čepice je střih SVEN stočený kolem hlavy: potisk 540 × 205 mm, nahoře se zužuje podle skutečných klínů.
import * as T from 'three'
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js'
import { nahoda, KOUT } from './krajina.js'
import { slij, hladce } from './mista.js'
const { PI, sin, cos, min, max, abs, sign, hypot, atan2 } = Math
const KLIN = [[127, 1], [135, .942], [145, .867], [155, .787], [165, .699], [175, .601], [185, .483], [195, .334], [203, .175], [207, .071], [210, .01]]
const sirka = y => { if (y <= 127) return 1; for (let i = 1; i < KLIN.length; i++) if (y <= KLIN[i][0]) { const [a, f] = KLIN[i - 1], [d, g] = KLIN[i]; return f + (g - f) * (y - a) / (d - a) } return .01 }
const mt = (b, o = {}) => new T.MeshStandardMaterial({ color: b, roughness: .45, ...o }), sv = (b, k) => new T.MeshBasicMaterial({ color: new T.Color(b).multiplyScalar(k) })
const TELO = mt('#eef1f8', { roughness: .3 }), RUCE = mt('#bccae4'), ZLATA = mt('#d6b06a'), NAVY = mt('#16264f', { roughness: .18 }), CERV = mt('#c0201a', { roughness: .85 }), OCI = sv('#ffd98c', 1.7), LICE = sv('#ff8f6b', .75), SRDCE = sv('#ff8560', 1.25)
const m = (g, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const box = (w, h, d, r, mat, x, y, z) => m(new RoundedBoxGeometry(w, h, d, 5, r), mat, x, y, z)
const kul = (r, mat, x, y, z) => m(new T.SphereGeometry(r, 22, 16), mat, x, y, z)
const had = (P, r, mat, n = 24) => m(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), n, r, 10), mat)
const sk = (...o) => { const g = new T.Group(); g.add(...o); return g }

function cepice(tex) {
  const A = .336, B = .29, N = 120, body = [], delka = [0], obrys = (a, n) => { const c = -sin(a), s = -cos(a), q = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return [c * q, s * q] }
  for (let i = 0; i <= 720; i++) { const [x, z] = obrys(i / 720 * 2 * PI, 3.1); body.push([x * A, z * B]); if (i) delka.push(delka[i - 1] + hypot(body[i][0] - body[i - 1][0], body[i][1] - body[i - 1][1])) }
  const K = delka[720] / 540, uhly = []; for (let i = 0, j = 0; i <= N; i++) { while (j < 720 && delka[j] < delka[720] * i / N) j++; uhly.push(j / 720 * 2 * PI) }       // body po obvodu rovnoměrně, ať se nápis nedeformuje
  const P = [], U = [], I = [], Y = []; for (let y = 7; y < 127; y += 8) Y.push(y); for (let y = 127; y <= 210; y += 3) Y.push(y); Y.push(210)
  let vy = 0, py = 7, pr = 1; Y.forEach((y, j) => { const r = sirka(y), dr = (pr - r) * 85.9, dy = y - py; vy += Math.sqrt(max(0, dy * dy - dr * dr)) * K * .94; py = y; pr = r; const u = max(0, (y - 60) / 150), n = 3.1 - 1.1 * min(1, u * 1.4), bok = 1 + .05 * sin(PI * min(1, (y - 7) / 125)) + (y < 60 ? .012 : 0), lem = y < 9 ? .985 : 1
    uhly.forEach((a, i) => { const [x, z] = obrys(a, n), svy = 1 - .05 * u * (.5 + .5 * cos(i / N * 8 * PI)) ** 3 * (y > 100 ? 1 : 0); P.push(x * A * r * bok * lem * svy, vy, z * B * r * bok * lem * svy - .05 * u * u); U.push(i / N, (y - 7) / 205); if (j && i) { const e = j * (N + 1) + i, f = e - N - 1; I.push(f - 1, f, e - 1, f, e, e - 1) } }) })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals()
  const c = m(g, new T.MeshStandardMaterial({ map: tex, roughness: .8, side: 2, envMapIntensity: .7 }))
  // bílá strojová bambule
  const R = nahoda(5), n = 520, vl = new T.InstancedMesh(new T.ConeGeometry(.011, .115, 4).translate(0, .0575, 0), mt('#cfc9bb', { roughness: 1 }), n), M4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), nah = new T.Vector3(0, 1, 0), b = new T.Color()
  for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - z * z); v.set(cos(a) * r, z, sin(a) * r).add(new T.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(.5)).normalize(); q.setFromUnitVectors(nah, v); M4.compose(v.clone().multiplyScalar(.028), q, new T.Vector3(1, .82 + R() * .4, 1)); vl.setMatrixAt(i, M4); vl.setColorAt(i, b.setScalar(.82 + R() * .18)) }
  vl.position.set(0, vy + .055, -.05); vl.castShadow = true; const vnitrek = m(new T.CircleGeometry(.29, 40).rotateX(PI / 2), mt('#0f3a50'), 0, .012, 0); vnitrek.castShadow = false
  return { g: sk(c, vl, vnitrek), krome: [c, vl] }
}

// robot je jen překvapení: odložený v malé lepenkové krabici v rohu lesa, čouhá z ní bambule; klepnutím vykoukne
export async function robot(sc, klid) {
  const tex = await new T.TextureLoader().loadAsync('img/cepice.webp'); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16; tex.wrapS = T.RepeatWrapping
  const C = cepice(tex); C.g.position.set(0, .33, -.005); C.g.rotation.x = -.07
  const oko = x => had([[x - .062, -.012, .262], [x - .04, .026, .264], [x, .042, .265], [x + .04, .026, .264], [x + .062, -.012, .262]], .0135, OCI), usta = had([[-.055, -.075, .264], [-.028, -.094, .265], [0, -.1, .265], [.028, -.094, .265], [.055, -.075, .264]], .011, OCI), lice = x => { const o = m(new T.CircleGeometry(.024, 24), LICE, x, -.075, .2645); o.castShadow = false; return o }
  const tvar = sk(oko(-.112), oko(.112), usta, lice(-.19), lice(.19)); tvar.position.y = .182
  const hlava = slij(sk(box(.62, .45, .5, .13, TELO, 0, .175, 0), box(.5, .285, .04, .018, NAVY, 0, .16, .241), tvar, box(.07, .17, .17, .034, ZLATA, -.325, .16, 0), box(.07, .17, .17, .034, ZLATA, .325, .16, 0), C.g), C.krome); hlava.position.y = .57
  const sr = new T.Shape(); sr.moveTo(0, -.075); sr.bezierCurveTo(-.05, -.035, -.085, -.01, -.075, .025); sr.bezierCurveTo(-.062, .058, -.018, .056, 0, .022); sr.bezierCurveTo(.018, .056, .062, .058, .075, .025); sr.bezierCurveTo(.085, -.01, .05, -.035, 0, -.075)
  const sala = m(new T.TorusGeometry(.19, .058, 14, 40).rotateX(PI / 2), CERV, 0, .545, 0); sala.scale.set(1.12, 1, .98); const cip = box(.1, .25, .035, .015, CERV, .085, .4, .215); cip.rotation.z = .2; const trasne = [-.035, -.012, .012, .035].map(x => { const o = box(.014, .05, .014, .005, ZLATA, .085 + .025 + x, .262, .215); o.rotation.z = .2; return o })
  const telo = slij(sk(box(.5, .46, .36, .1, TELO, 0, .31, 0), box(.25, .19, .03, .012, NAVY, -.02, .3, .172), m(new T.ShapeGeometry(sr, 10), SRDCE, -.02, .305, .189), sala, cip, ...trasne, box(.17, .12, .25, .05, ZLATA, -.125, .06, .025), box(.17, .12, .25, .05, ZLATA, .125, .06, .025)))
  const ruka = s => { const g = slij(sk(had([[0, 0, 0], [s * .11, .0, .01], [s * .19, .09, .02], [s * .205, .21, .03]], .042, RUCE), kul(.062, ZLATA, s * .205, .25, .03), ...[-.32, 0, .32].map(a => { const o = m(new T.CapsuleGeometry(.019, .07, 5, 10), ZLATA, s * .205 + sin(a) * .08, .25 + cos(a) * .08, .03); o.rotation.z = -a; return o }))); g.position.set(s * .23, .43, 0); return g }
  const L = ruka(-1), Pr = ruka(1), G = sk(telo, hlava, L, Pr); G.rotation.order = 'YXZ'
  const L1 = mt('#c79a62', { roughness: .95 }), L2 = mt('#a97c48', { roughness: 1 }), PASKA = mt('#dcc08e', { roughness: .5 }), W = 2.3, H = 1.75, D = 1.9, k = new T.Group(); k.position.set(...KOUT); k.rotation.y = .82; sc.add(k)
  const st = (w, h, x, y, z, ry, mat = L1) => { const o = m(new T.BoxGeometry(w, h, .05), mat, x, y, z); o.rotation.y = ry; return o }, chl = (w, h, x, z, ry, sklon) => { const g = new T.Group(), o = m(new T.BoxGeometry(w, h, .04), L1, 0, h / 2, 0); g.position.set(x, H, z); g.rotation.order = 'YXZ'; g.rotation.set(sklon, ry, 0); g.add(o); return g }
  k.add(st(W, H, 0, H / 2, D / 2, 0), st(W, H, 0, H / 2, -D / 2, 0), st(D, H, W / 2, H / 2, 0, PI / 2), st(D, H, -W / 2, H / 2, 0, PI / 2), chl(W, .85, 0, D / 2, 0, 1.95), chl(W, .85, 0, -D / 2, PI, 1.7), chl(D, .8, W / 2, 0, PI / 2, 2.15), chl(D, .8, -W / 2, 0, -PI / 2, 1.85), st(.34, H * .42, 0, H * .79, D / 2 + .03, 0, PASKA), m(new T.BoxGeometry(W, .05, D), L2, 0, .03, 0), G); G.scale.setScalar(1.55)
  let vyk = -9, y = 0; const krok = (t, dt, P, S, cam) => {
    const u = t - vyk, ven = u < 2.2 ? 1 : 0; krok.t = t; hladce({ get y() { return y }, set y(q) { y = q } }, 'y', ven, dt, ven ? 7 : 4); const kyv = klid ? 0 : max(0, sin(t * .43)) ** 30 * sin(t * 24) * .05
    G.position.set(.12, -.6 + y * 2.5, .05); G.rotation.set(-.05 * (1 - y), -.12 + .25 * y, .12 * (1 - y) + kyv); L.rotation.z = -.15 + y * .1; Pr.rotation.z = -.12 + y * (sin(t * 9) * .24 - .1)
    const cil = Math.atan2(cam.position.x - KOUT[0], cam.position.z - KOUT[2]) - .82; hlava.rotation.set(-.12 * y, max(-.7, min(.7, atan2(sin(cil), cos(cil)))) * y, 0); k.scale.setScalar(.13 * P.pop(.4)); k.visible = P.g > .7
  }
  krok.kde = KOUT; krok.vykoukni = () => { vyk = krok.t }; return krok
}

// Ovládání dárku. Text je jen věnování na začátku, nápady ukazují samy scény: běží dokola, klepnutí přeskočí na další.
const $ = i => document.getElementById(i)
// místo: popis pro čtečku, vteřiny jednotlivých výjevů
const MISTA = [['start', 'Zabalit dárek', [0]], ['poukaz', 'Dárkový poukaz', [5.5]], ['mapa', 'Celý model', [4.5]], ['skaut', 'Skautský tábor', [10, 10, 7.5]], ['orientak', 'Orientační závod', [11, 11.5, 10]], ['geodezie', 'Měření v terénu', [9, 10, 9]], ['dum', 'Dům a kuchyň', [10.5, 10.5, 11]], ['rodina', 'Rodina pohromadě', [12]]]
const KRUHY = [['start', 'Rozbalit dárek', 0, 4.7, 0], ['utrzek', 'Utrhnout útržek'], ['skaut', 'Skautský tábor', -3.35, .5, 2.75], ['orientak', 'Orientační závod', -2.35, 1.9, -2.4], ['geodezie', 'Měření v terénu', 3.35, 1.5, -3.05], ['dum', 'Dům a kuchyň', 3.1, 1.3, 2.75]]
// popisky jsou schované, rozbalí je „i“ nad tratí: [název, věta] pro každý výjev
const POPISY = {
  poukaz: [['Dárkový poukaz', 'Tři měsíce s Gemini, umělou inteligencí od Googlu, pro celou rodinu.']],
  mapa: [['Čtyři místa', 'Tábor, závod, měření a dům. Všude tam se Gemini může hodit.']],
  skaut: [['Noční hra', 'Gemini vymyslí příběh, stanoviště i úkoly podle věku dětí.'], ['Šifry', 'Navrhne šifry i s řešením. Tady bliká morseovkou AHOJ.'], ['Celý tábor', 'Pomůže s programem na každý den, jídelníčkem i seznamem věcí.']],
  orientak: [['Volba postupu', 'Vyfoťte mapu a proberte s Gemini, kudy k další kontrole.'], ['Mapové značky', 'Připraví pexeso nebo kvíz, třeba pro nejmenší závodníky.'], ['Mezičasy', 'Vložte výsledky a najde úsek, kde jste ztratili nejvíc.']],
  geodezie: [['Kopec z bodů', 'Pomůže napsat skript, který ze zaměřených bodů složí vrstevnice.'], ['Měřická síť', 'Vysvětlí vyrovnání sítě a projde s vámi výpočet.'], ['Vytyčení stavby', 'Z rozměrů domu připraví tabulku souřadnic rohů. Čísla si pak ověřte.']],
  dum: [['Barvy kuchyně', 'Vyfoťte kuchyň a Gemini ji ukáže s jinými dvířky.'], ['Uspořádání', 'Porovná linku do L, ostrůvek i U pro vaše rozměry.'], ['Slunce přes den', 'Poradí, kam dát okna, aby bylo světlo, kdy ho chcete.']],
  rodina: [['Pro celou rodinu', 'Jedno předplatné, každý se svým účtem a vlastními konverzacemi.']]
}
const ix = k => MISTA.findIndex(m => m[0] === k), zKotvy = () => { const k = location.hash.slice(1); return ix(k) < 0 ? null : k }
let otevreno = false, delka = 0, stav = { k: zKotvy() || 'start', n: 0 }, scena = null, cas = 0, pauza = 0, pred = 0
const klid = matchMedia('(prefers-reduced-motion: reduce)').matches

const znak = i => i ? `<circle class="n" cx="14" cy="14" r="8.8"/><circle class="vypln" cx="14" cy="14" r="4.5" pathLength="100" transform="rotate(-90 14 14)"/>` + (i === MISTA.length - 1 ? '<circle cx="14" cy="14" r="12.9"/>' : '') : '<path class="n" d="M14 4.5 23 20H5Z"/>'
$('trat').innerHTML = MISTA.map((m, i) => `<button data-k="${m[0]}" aria-label="${m[1]}"><svg viewBox="0 0 28 28" aria-hidden="true">${znak(i)}</svg></button>`).join('')
$('kruhy').innerHTML = KRUHY.map(k => `<button class="kruh" data-k="${k[0]}" aria-label="${k[1]}" hidden></button>`).join('')
const kruhy = [...$('kruhy').children], vypln = [...$('trat').children].map(b => b.querySelector('.vypln'))
function postup() { const i = ix(stav.k), d = MISTA[i][2], u = klid ? 1 : (stav.n + Math.min(1, cas / (delka || 1))) / d.length; vypln.forEach((v, j) => v && (v.style.strokeDasharray = `${j < i ? 0 : j > i ? 0 : Math.max(8, u * 100)} 100`)) }
function jdi(k, n = 0) {
  stav = { k, n }; cas = 0; delka = MISTA[ix(k)][2][n] + (k === 'poukaz' && scena?.S.byla && !scena.S.utrz ? 4 : 0); document.body.dataset.k = k; try { history.replaceState(null, '', k === 'start' ? location.pathname + location.search : '#' + k) } catch {}
  for (const b of $('trat').children) b.dataset.k === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')
  popis(); postup(); scena?.jdi(k, n)
}
function popis() { const [a, b] = POPISY[stav.k]?.[stav.n] || ['', '']; $('nazev').textContent = a; $('veta').textContent = b; $('text').hidden = !otevreno; $('popis').classList.toggle('ven', otevreno); $('info').setAttribute('aria-expanded', otevreno); $('info').setAttribute('aria-label', otevreno ? 'Schovat popis' : 'Zobrazit popis') }
const prepni = o => { otevreno = o; popis(); scena?.misto() }
$('info').onclick = () => prepni(!otevreno)
function dal() { const i = ix(stav.k); stav.n + 1 < MISTA[i][2].length ? jdi(stav.k, stav.n + 1) : jdi(i + 1 < MISTA.length ? MISTA[i + 1][0] : 'poukaz') }
const zpet = () => { const i = ix(stav.k); stav.n ? jdi(stav.k, stav.n - 1) : jdi(MISTA[Math.max(0, i - 1)][0]) }
$('trat').onclick = e => { const b = e.target.closest('[data-k]'); if (b) jdi(b.dataset.k) }
$('kruhy').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'utrzek') { scena.utrhni(); cas = 0; delka = 4.2 } else jdi(b.dataset.k === 'start' ? 'poukaz' : b.dataset.k) }
addEventListener('hashchange', () => { const k = zKotvy(); if (k && k !== stav.k) jdi(k) })
addEventListener('keydown', e => { if (e.key === 'ArrowRight') dal(); if (e.key === 'ArrowLeft') zpet(); if (e.key === 'Escape' && otevreno) prepni(false) })
const hot = window.claude?.hot; hot?.snapshot?.(() => stav)
const spust = d => { if (d?.k && ix(d.k) >= 0) stav = d; jdi(stav.k, stav.n) }
hot?.ready ? hot.ready(spust) : spust(hot?.data)
const drive = () => { ceka = true }; let ceka = false; addEventListener('click', drive)                    // klepnutí, než se 3D načte
import('./scena.js').then(async m => {
  scena = await m.vytvor($('c'), () => $(stav.k === 'start' ? 'venovani' : otevreno ? 'popis' : 'trat'), dal, () => { pauza = 9 }, (bod, S, g) => {
    const t = performance.now(), dt = Math.min(.1, (t - pred) / 1000); pred = t
    kruhy.forEach((el, i) => { const [k, , ...p] = KRUHY[i], vid = k === 'start' ? S.kde === 'start' && g < .02 : k === 'utrzek' ? S.kde === 'poukaz' && S.byla && !S.utrz && scena.P.v > .99 : S.kde === 'mapa' && g > .93; el.hidden = !vid; if (!vid && el.style.transform) return; const q = bod(...(k === 'utrzek' ? scena.utrzek() : p)); el.style.transform = `translate(${q.x - 32}px,${q.y - 32}px)` })
    if (klid || stav.k === 'start' || (stav.k === 'poukaz' ? scena.P.v < 1 : g < 1)) return
    if (otevreno) return                                                     // kdo čte popis, přejde dál sám klepnutím
    if (pauza > 0) { pauza -= dt; return }                                   // kdo si model natáčí, toho obraz nepřeskočí
    cas += dt; if (cas > delka) dal(); else postup()
  }); window.scena = scena; document.body.classList.add('ma3d'); removeEventListener('click', drive); jdi(stav.k, stav.n); if (ceka && stav.k === 'start') setTimeout(() => stav.k === 'start' && jdi('poukaz'), 900)
}).catch(e => { console.warn('3D scéna se nenačetla', e); $('c').remove(); document.body.classList.add('bez3d'); removeEventListener('click', drive); if (ceka) jdi('poukaz'); document.body.onclick = () => jdi({ start: 'poukaz', poukaz: 'mapa' }[stav.k] || 'start') })

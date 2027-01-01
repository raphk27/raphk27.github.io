// Relevé des titres de rallye : lit les flux RSS publics des sites, garde titre, lien et date, écrit titres.json.
// Jamais le texte des articles : le lecteur va les lire sur le site d'origine.
import fs from 'node:fs'
const FLUX = [['dirtfish.com', 'https://dirtfish.com/feed/'], ['fr.motorsport.com', 'https://fr.motorsport.com/rss/wrc/news/'], ['www.autosport.com', 'https://www.autosport.com/rss/wrc/news/'], ['rallysportmag.com', 'https://rallysportmag.com/feed/'], ['franceracing.fr', 'https://franceracing.fr/category/wrc/feed/'], ['franceracing.fr', 'https://franceracing.fr/feed/']]
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', eacute: 'é', egrave: 'è', agrave: 'à' }
const clair = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) || 32) : ENT[e] ?? m).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()
const champ = (x, n) => x.match(new RegExp(`<${n}(?: [^>]*)?>([\\s\\S]*?)</${n}>`))?.[1] ?? ''
export function lit(hote, xml) { const t = Date.now(); return [...xml.matchAll(/<item[ >]([\s\S]*?)<\/item>/g)].flatMap(([, x]) => { try { const u = new URL(clair(champ(x, 'link'))), T = clair(champ(x, 'title')).slice(0, 180), d = Date.parse(clair(champ(x, 'pubDate'))); u.search = u.hash = ''
  // rallye seulement : ni circuit, ni Formule 1, ni classements tous sports
  if (u.protocol !== 'https:' || u.hostname !== hote || T.length < 8 || !(d > t - 45 * 864e5 && d < t + 36e5)) return []; if (/motorsport\.com$|autosport\.com$/.test(hote) && !/^\/(wrc|rally|erc|dakar)\//.test(u.pathname)) return []; if (hote === 'franceracing.fr' && !/^\/wrc\//.test(u.pathname) && (/^\/(f1|gt-world|moto-gp|endurance|wec|circuit)/.test(u.pathname) || !/\brall(y|ye|yes)\b|\bW?ERC\b|\bWRC\b/i.test(T))) return []; if (hote === 'dirtfish.com' && !/^\/rally\//.test(u.pathname)) return []
  return [{ t: T, u: u.href, d }] } catch { return [] } }) }
if (process.argv[1]?.endsWith('titres.mjs')) {
  let avant = []; try { avant = JSON.parse(fs.readFileSync('titres.json', 'utf8')).l } catch { } const L = new Map(); let ok = 0
  await Promise.all(FLUX.map(async ([h, f]) => { try { const r = await fetch(f, { headers: { 'user-agent': 'speciale-actus/1.0', accept: 'application/rss+xml, application/xml' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); const l = lit(h, await r.text()); if (!l.length && f !== 'https://franceracing.fr/feed/') throw new Error('aucun titre'); ok++; for (const x of l) L.set(x.u, x); console.log(h, l.length) } catch (e) { console.log(h, 'indisponible :', e.message) } }))
  // un site en panne garde ses titres précédents ; 45 jours d'historique au plus
  for (const x of avant) if (!L.has(x.u) && x.d > Date.now() - 45 * 864e5) L.set(x.u, x); const l = [...L.values()].sort((a, b) => b.d - a.d || (a.u < b.u ? -1 : 1)).slice(0, 60)
  if (!ok) { console.log('aucun site joignable, rien changé'); process.exit(0) } if (JSON.stringify(l) === JSON.stringify(avant)) { console.log('rien de neuf'); process.exit(0) }
  fs.writeFileSync('titres.json', JSON.stringify({ maj: new Date().toISOString(), l }, null, 1) + '\n'); console.log('écrit :', l.length, 'titres')
}

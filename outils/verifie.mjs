// Vérifie articles.json avant publication. Usage : node outils/verifie.mjs   (code 0 = bon)
import fs from 'node:fs'
const T = ['WRC', 'WRC27', 'France', 'Europe', 'Outre-mer', 'Historique', 'Essais'], E = [], j = JSON.parse(fs.readFileSync('articles.json', 'utf8')), R = JSON.parse(fs.readFileSync('outils/reperes.json', 'utf8')), vus = new Set(), dem = Date.now() + 864e5
if (!Array.isArray(j.l)) E.push('« l » doit être une liste'); if (j.l?.length > 60) E.push('60 articles au plus : retire les plus anciens')
for (const [i, a] of (j.l || []).entries()) { const e = m => E.push(`article ${i} (${a.id}) : ${m}`), M = (a.x || '').split(/\s+/).length
  for (const k of Object.keys(a)) if (!['id', 'd', 't', 'x', 'tag', 'car', 'ral', 'src', 'sur'].includes(k)) e('champ inconnu ' + k)
  if (!/^[a-z0-9-]{3,48}$/.test(a.id || '')) e('id : minuscules, chiffres et tirets'); if (vus.has(a.id)) e('id en double'); vus.add(a.id)
  if (!/^20\d\d-\d\d-\d\d$/.test(a.d || '') || !(Date.parse(a.d) < dem)) e('date AAAA-MM-JJ, pas dans le futur'); if (!(a.t?.length >= 8 && a.t.length <= 90)) e('titre de 8 à 90 caractères'); if (M < 25 || M > 110) e(`texte de 25 à 110 mots (${M})`)
  if (!T.includes(a.tag)) e('tag parmi ' + T.join(', ')); if (!['confirmé', 'à confirmer'].includes(a.sur)) e('sur : confirmé ou à confirmer'); if (a.car && !R.voitures[a.car]) e('car inconnue ' + a.car); if (a.ral && !R.rallyes[a.ral]) e('ral inconnu ' + a.ral)
  if (!Array.isArray(a.src) || !a.src.length || a.src.length > 4) e('1 à 4 sources'); for (const s of a.src || []) { try { const u = new URL(s[1]); if (u.protocol !== 'https:') e('source en https'); if (u.pathname.length < 2) e('source : lien vers la page précise, pas l\'accueil'); if (!s[0] || s[0].length > 40) e('nom de source') } catch { e('source illisible') } }
  if (/<|>|https?:|[\u200b-\u200f\u2028-\u202e]/.test((a.t || '') + (a.x || ''))) e('texte simple, sans balise ni lien'); if (/formule ?1|\bF1\b|\bGT3\b/i.test((a.t || '') + (a.x || ''))) e('rallye seulement') }
if (E.length) { console.log(E.join('\n')); process.exit(1) } console.log(`articles.json est bon : ${j.l.length} article(s)`)

// Déchiffre l'application dans le navigateur. La clé reste sur l'appareil (IndexedDB) et n'est jamais envoyée.
const V = 'spx-1', LOURD = 'spx-spec-1', CLE = 'spx-cle', MAX = 90, S = new URL('./', self.location).pathname
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', txt: 'text/plain; charset=utf-8' }
const CSP = "default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval' https://apis.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://upload.wikimedia.org; connect-src 'self' blob: https://commons.wikimedia.org https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://raw.githubusercontent.com; media-src 'self' blob:; worker-src 'self' blob:; frame-src https://www.youtube-nocookie.com https://*.firebaseapp.com; object-src 'none'; base-uri 'none'"
const PUB = /^(sw\.js|liste\.bin|acces\.bin|sel\.txt|robots\.txt|manifest\.webmanifest|README\.md|icone-[a-z0-9]+\.png|d\/.*)$/
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k !== V && k !== LOURD && k !== CLE).map(k => caches.delete(k)))).then(() => self.clients.claim())))
const base = () => new Promise((ok, ko) => { const r = indexedDB.open('speciale-acces', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) })
// la clé est rangée à deux endroits, en octets : certains Safari ne savent pas relire un objet CryptoKey depuis un service, ou laissent IndexedDB sans réponse
const delai = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('délai')), ms))])
const importe = v => v instanceof CryptoKey ? v : crypto.subtle.importKey('raw', v, 'AES-GCM', false, ['decrypt'])
const lis = async () => { try { const r = await (await caches.open(CLE)).match(S + 'cle'); if (r) return await importe(await r.arrayBuffer()) } catch { } const v = await delai((async () => { const b = await base(); try { return await new Promise((ok, ko) => { const r = b.transaction('k').objectStore('k').get('cle'); r.onsuccess = () => ok(r.result || null); r.onerror = () => ko(r.error) }) } finally { b.close() } })(), 2500); return v && importe(v) }
const oublie = async () => { cle = null; liste = null; await caches.delete(CLE).catch(() => { }); await delai((async () => { const b = await base(); await new Promise(o => { const t = b.transaction('k', 'readwrite'); t.objectStore('k').delete('cle'); t.oncomplete = t.onerror = o }); b.close() })(), 2500).catch(() => { }) }
const ouvre = async (k, b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12))
const gonfle = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
let liste = null, cle = null
async function charge(frais) { // liste des fichiers : réseau d'abord à l'ouverture, copie gardée hors ligne
  const c = await caches.open(V), u = S + 'liste.bin'; let r = null
  if (frais || !(r = await c.match(u))) { const a = new AbortController(), t = setTimeout(() => a.abort(), 6000); try { const n = await fetch(u, { cache: 'no-cache', signal: a.signal }); if (n.ok) { await c.put(u, n.clone()); r = n } } catch { } clearTimeout(t); r ||= await c.match(u) }
  if (!r) throw new Error('réseau'); const neuf = JSON.parse(new TextDecoder().decode(await gonfle(await ouvre(cle, await r.arrayBuffer())))); liste = neuf; return neuf }
async function purge() { const g = new Set(Object.values(liste).map(x => x[0])); for (const n of [V, LOURD]) { const c = await caches.open(n); for (const q of await c.keys()) { const m = q.url.match(/\/d\/([0-9a-f]+)\.bin$/); if (m && !g.has(m[1])) await c.delete(q) } } }
async function fichier(p) { const x = liste[p]; if (!x) return null; const u = S + 'd/' + x[0] + '.bin', n = p.startsWith('stages/') ? LOURD : V, c = await caches.open(n); let r = await c.match(u), b
  if (r) b = await r.arrayBuffer(); else { r = await fetch(u); if (!r.ok) throw new Error('réseau ' + r.status); b = await r.clone().arrayBuffer(); try { await c.put(u, r); if (n === LOURD) { const K = await c.keys(); for (const k of K.slice(0, Math.max(0, K.length - MAX))) await c.delete(k) } } catch { } }
  b = await ouvre(cle, b); return x[1] ? gonfle(b) : b }
async function repond(e, p, nav) {
  cle ||= await lis().catch(() => null)
  if (!cle) return nav ? fetch(e.request) : new Response('', { status: 401 })
  try { if (nav || !liste) { await charge(nav); if (nav) e.waitUntil(purge().catch(() => { })) } } catch (x) { if (x?.name === 'OperationError') { await oublie(); if (nav) return fetch(e.request) } throw x }
  const b = await fichier(p); if (!b) return new Response('Introuvable', { status: 404 })
  const h = { 'content-type': MIME[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' }; if (nav) h['content-security-policy'] = CSP
  const m = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range') || ''); if (m) { const a = +m[1], z = Math.min(m[2] ? +m[2] : b.byteLength - 1, b.byteLength - 1); if (a > z) return new Response('', { status: 416 }); return new Response(b.slice(a, z + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${z}/${b.byteLength}`, 'content-length': String(z - a + 1) } }) }
  h['content-length'] = String(b.byteLength); return new Response(b, { headers: h }) }
// la page confie la clé, le service vérifie qu'il sait ouvrir l'application, puis répond
self.addEventListener('message', e => { const m = e.data; if (!m?.cle) return; e.waitUntil((async () => { let r; try { cle = await importe(m.cle); liste = null; await charge(true); await fichier('index.html'); await (await caches.open(CLE)).put(S + 'cle', new Response(m.cle)); r = { ok: 1 } } catch (x) { cle = null; r = { ok: 0, e: String(x?.name || '') + ' ' + String(x?.message || x) } } e.ports[0]?.postMessage(r) })()) })
self.addEventListener('fetch', e => { const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(S)) return; const nav = q.mode === 'navigate', p = decodeURIComponent(u.pathname.slice(S.length)); if (nav) { if (p === '' || p === 'index.html') e.respondWith(repond(e, 'index.html', true)); return } if (PUB.test(p)) return; if (p === 'icone.svg' && !cle) return; e.respondWith(repond(e, p, false).catch(() => Response.error())) })

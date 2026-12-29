/*
 * Offline copy of the public catalogue (ADR 0007). Allow-list only: hashed build files and a few
 * public pages. Never /admin, /rpc, /api, another origin, or anything that is not a GET.
 */
const CACHE = "zambia-offline-v1"
const PAGE = /^\/(fr|en)(\/(catalogue|produits\/[a-z0-9-]+|suivi|panier|blog(\/[a-z0-9-]+)?))?\/?$/
const MAX_ENTRIES = 150

const OFFLINE_PAGE = `<!doctype html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors ligne — ZAMBIA STORE</title>
<body style="font-family:sans-serif;padding:2rem;color:#090909">
<h1>Hors ligne</h1><p>Cette page n'a pas encore été consultée sur cet appareil.</p>
<p lang="en">Offline. This page has not been viewed on this device yet.</p>
<p><a href="/fr/catalogue">Catalogue</a></p>
<p><a href="/en/catalogue" lang="en">Catalogue (EN)</a></p></body></html>`

function isAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname === "/icon.svg"
}

/** Pages are stored by path: a query only carries a preselected colour or an order number. */
function pageKey(url) {
  return url.origin + url.pathname
}

async function store(key, response) {
  // No cache means consent was withdrawn while this worker was still running: keep nothing.
  if (!response.ok || response.redirected || !(await caches.has(CACHE))) return
  const cache = await caches.open(CACHE)
  await cache.put(key, response)
  const keys = await cache.keys()
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) await cache.delete(old)
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE))
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== self.location.origin) return

  if (isAsset(url)) {
    // Hashed file names: a cached copy never goes stale.
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            event.waitUntil(store(request, response.clone()))
            return response
          }),
      ),
    )
    return
  }

  // Router data requests are left alone: offline, Next falls back to a full page load.
  if (request.mode !== "navigate") return
  const listed = PAGE.test(url.pathname)
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (listed) event.waitUntil(store(pageKey(url), response.clone()))
        return response
      })
      .catch(async () => {
        const cached = listed ? await caches.match(pageKey(url)) : undefined
        return (
          cached ||
          new Response(OFFLINE_PAGE, {
            status: 503,
            headers: { "content-type": "text/html; charset=utf-8" },
          })
        )
      }),
  )
})

self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache") return
  // The page only asks with consent: a worker registered again needs its cache back.
  event.waitUntil(
    caches
      .open(CACHE)
      .then(() =>
        Promise.all(
          event.data.urls.map(async (raw) => {
            if (!URL.canParse(raw)) return
            const url = new URL(raw)
            if (url.origin !== self.location.origin) return
            const page = PAGE.test(url.pathname)
            if (!page && !isAsset(url)) return
            const key = page ? pageKey(url) : url.href
            if (!page && (await caches.match(key))) return
            await store(key, await fetch(key))
          }),
        ),
      )
      .catch(() => {}),
  )
})

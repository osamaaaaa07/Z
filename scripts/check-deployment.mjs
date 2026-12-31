import assert from 'node:assert/strict'

async function checkDeployment(address) {
  const origin = new URL(address).origin
  async function get(path, expectedStatus, type) {
    const url = new URL(path, origin)
    assert.equal(url.origin, origin, 'Ressource hors du domaine du déploiement')
    const response = await fetch(url, { signal: AbortSignal.timeout(60000), redirect: 'error' })
    assert.equal(response.status, expectedStatus, url.pathname + ' — statut HTTP ' + response.status)
    assert.match(response.headers.get('content-type') || '', type, url.pathname)
    return response
  }

  const health = await (await get('/health', 200, /application\/json/)).json()
  assert.equal(health.status, 'ok')
  assert.equal(health.database, 'connected')
  const home = await (await get('/', 200, /text\/html/)).text()
  const script = home.match(/<script\b[^>]*\bsrc="([^"]+\.js)"[^>]*>/i)?.[1]
  const css = home.match(/<link\b[^>]*\bhref="([^"]+\.css)"[^>]*>/i)?.[1]
  assert.ok(script && css, 'Fichiers JavaScript et CSS de Vite introuvables')
  for (const [path, type] of [[script, /javascript/], [css, /text\/css/]]) {
    assert.ok((await (await get(path, 200, type)).text()).trim(), path + ' est vide')
  }
  const callback = await (await get('/spotify/callback', 200, /text\/html/)).text()
  assert.equal(callback, home, 'Le retour Spotify doit servir la même application')
  await get('/api/auth/me', 401, /application\/json/)
  console.log('OK — MongoDB, interface, fichiers compilés, retour Spotify et API protégée')
}

try {
  if (!process.argv[2]) throw new Error('Usage: node scripts/check-deployment.mjs https://<domaine>')
  await checkDeployment(process.argv[2])
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

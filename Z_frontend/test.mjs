import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { url, cleanup } from '../Z_backend/server/test/local.js'

const production = process.env.NODE_ENV === 'production'
const server = production ? null : await createServer({
  server: { host: '127.0.0.1', port: 5180, proxy: {
    '/api': url, '/uploads': url, '/socket.io': { target: url, ws: true }
  } }
})
let browser
const errors = []
try {
  await server?.listen()
  const base = production ? url + '/' : server.resolvedUrls.local[0]
  if (production) {
    assert.equal((await fetch(base + 'health')).status, 200)
    assert.match(await (await fetch(base + 'spotify/callback')).text(), /id="root"/)
    for (const path of ['.env', 'server/.env', 'src/server.js', 'demo.html']) {
      assert.equal((await fetch(base + path)).status, 404)
    }
  }
  browser = await chromium.launch({ channel: 'chrome' })
  async function signup(name) {
    const page = await browser.newPage()
    page.setDefaultTimeout(6000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('dialog', async dialog => {
      errors.push(dialog.message())
      await dialog.dismiss()
    })
    await page.goto(base + '#/inscription')
    await page.fill('[name=name]', name)
    await page.fill('[name=email]', name + '@example.com')
    await page.fill('[name=username]', name)
    await page.fill('[name=password]', 'test-password')
    await page.click('form button')
    await page.waitForSelector('.editor')
    return page
  }
  const alice = await signup('alice')
  const bob = await signup('bob')
  await alice.fill('.editor textarea', 'Salut @bob #Campus')
  await alice.click('.editor .primary')
  await alice.waitForSelector('.post')
  await bob.waitForSelector('.dot')
  await bob.click('.post .like')
  await bob.waitForSelector('.like[aria-pressed=true]')
  await alice.waitForSelector('.like:has-text("1")')
  await bob.click('[href="#/parametres"]')
  await bob.click('[type=checkbox]')
  await bob.waitForSelector('[type=checkbox]:checked')
  await bob.waitForSelector('.dot', { state: 'hidden' })
  await bob.fill('[name=bio]', 'Etudiant')
  await bob.click('form .primary')
  await bob.waitForSelector('.profile:has-text("Etudiant")')
  await bob.reload()
  await bob.waitForSelector('.profile:has-text("Etudiant")')
  await alice.fill('.editor textarea', 'Deuxieme message @bob')
  await alice.click('.editor .primary')
  await alice.waitForSelector('.post:has-text("Deuxieme")')
  await bob.click('[href="#/notifications"]')
  await bob.waitForSelector('.timeline .card .row:nth-of-type(2)')
  assert.equal(await bob.locator('.dot').count(), 0)
  assert.deepEqual(errors, [])
  console.log('OK - deux sessions, publication, notifications, like, vacances et profil persistant')
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  await server?.close()
  await cleanup()
}

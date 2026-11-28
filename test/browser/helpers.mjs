// Aiuti per i test nel browser: server delle demo, Chrome di sistema (playwright-core, channel 'chrome'),
// intercettazione di ogni richiesta esterna (registrata e servita con un tracker finto: i test non escono mai in rete).
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import { startServer, FAKE_TRACKERS } from '../../demo/server.mjs';

export const TRACKER_HOSTS = [
  'www.googletagmanager.com',
  'region1.google-analytics.com',
  'connect.facebook.net',
  'www.facebook.com',
  'static.hotjar.com',
  'www.youtube.com',
  'www.google.com',
];
export const AXE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function setup() {
  const server = await startServer(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: process.env.LEGAL_CONSENT_CHANNEL || 'chrome', headless: true });
  return {
    base,
    browser,
    async close() {
      await browser.close();
      await new Promise((r) => server.close(r));
    },
  };
}

/** Contesto nuovo (niente cookie né storage) con registro delle richieste esterne. */
export async function newPage(env, path = '/demo/', options = {}) {
  const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const external = [];
  const local = new URL(env.base).host;
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host === local) return route.continue();
    external.push(url.href);
    const fake = FAKE_TRACKERS[url.hostname];
    if (!fake) return route.fulfill({ status: 404, body: '' });
    const headers = { 'content-type': fake.type };
    if (fake.cookie) headers['set-cookie'] = fake.cookie;
    return route.fulfill({ status: 200, headers, body: fake.body });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  if (path) await page.goto(env.base + path, { waitUntil: 'load' });
  const hosts = () => [...new Set(external.map((u) => new URL(u).hostname))].sort();
  /** Cookie diversi da quello del consenso (di prima e di terza parte). */
  const otherCookies = async () => (await context.cookies()).filter((c) => c.name !== 'legal_consent').map((c) => `${c.name}@${c.domain}`);
  return { context, page, external, hosts, otherCookies, errors };
}

/** Aspetta che le richieste partite dopo un'azione arrivino (script esterni e iframe). */
export async function settle(page, ms = 400) {
  await page.waitForLoadState('load').catch(() => {});
  await page.waitForTimeout(ms);
}

export async function axe(page, include) {
  await page.addScriptTag({ path: AXE_PATH });
  return page.evaluate(async (sel) => {
    const r = await window.axe.run(sel ? { include: [sel] } : document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' — ' + n.failureSummary) }));
  }, include);
}

export const activeInfo = (page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    return a ? { tag: a.tagName, text: (a.textContent || '').trim().slice(0, 60), action: a.getAttribute('data-legal-action'), label: a.getAttribute('aria-label'), inBanner: !!a.closest('[data-legal="cookie-banner"]'), inPrefs: !!a.closest('[data-legal="cookie-preferences"]') } : null;
  });

/**
 * Opens World of Stone public pages and prints what breaks.
 *   PROBE_BASE_URL=http://127.0.0.1:3000 node .agents/skills/ui-stress-test/scripts/probe.mjs
 *   node .agents/skills/ui-stress-test/scripts/probe.mjs home catalog contact
 */
import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.PROBE_BASE_URL ?? 'http://127.0.0.1:3000';
const OUT = process.env.PROBE_OUT ?? '/tmp/wos-shots';
const LONG_Q = 'Calacatta%20 Borghini%20 extra%20 honed%20 kitchen%20 island%20 with%20 a%20 very%20 long%20 search';

const ALL = {
  home: '/',
  catalog: '/catalog',
  catalogLong: `/catalog?q=${LONG_Q}`,
  projects: '/projects',
  visit: '/visit',
  contact: '/contact',
  support: '/support',
  about: '/about',
  services: '/services',
  blog: '/blog',
  testimonials: '/testimonials',
  privacy: '/privacy',
  login: '/admin/login',
  missing: '/this-slab-is-not-in-the-yard',
};

const requested = process.argv.slice(2);
const CASES = requested.length ? requested.filter((name) => ALL[name]) : Object.keys(ALL);
const CHROME = '/usr/bin/google-chrome';
mkdirSync(OUT, { recursive: true });

function measure() {
  const vw = document.documentElement.clientWidth;
  const scrolls = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
    }
    return false;
  };
  const label = (el) => (el.getAttribute('aria-label') || el.innerText || el.tagName).slice(0, 50).replace(/\n/g, ' ');
  const out = { offscreen: [], textOverlaps: [], brokenImages: [], squashed: [], inputsThatZoom: [], smallTargets: [] };
  const root = document.querySelector('main') ?? document.body;
  for (const el of root.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (!r.width || s.visibility === 'hidden') continue;
    if ((r.right > vw + 1 || r.left < -1) && !scrolls(el)) out.offscreen.push(label(el));
    if (s.overflowX === 'visible' && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && el.innerText)
      out.textOverlaps.push(`${label(el)} (${el.scrollWidth}/${el.clientWidth})`);
    if (el.tagName === 'IMG' && el.complete && !el.naturalWidth) out.brokenImages.push(el.src);
    if (s.borderRadius.includes('50%') && Math.abs(r.width - r.height) > 2) out.squashed.push(label(el));
    if (el.matches('input,textarea,select') && parseFloat(s.fontSize) < 16) out.inputsThatZoom.push(`${label(el)} ${s.fontSize}`);
    if (el.matches('button,a') && (r.height < 36 || r.width < 36) && r.height > 0) out.smallTargets.push(label(el));
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].slice(0, 12);
  return {
    pageWiderThanScreen: document.documentElement.scrollWidth > vw + 1,
    title: document.title,
    h1: document.querySelector('h1')?.innerText?.slice(0, 80) ?? null,
    ...out,
  };
}

async function loadChromium() {
  try {
    return await chromium.launch({
      ...(existsSync(CHROME) ? { executablePath: CHROME } : {}),
      args: ['--no-sandbox', '--no-proxy-server'],
    });
  } catch (err) {
    console.error('Playwright Chromium failed. Install with: npx --yes playwright install chromium');
    throw err;
  }
}

const browser = await loadChromium();
for (const name of CASES) {
  const path = ALL[name];
  for (const width of [320, 390, 1280]) {
    const phone = width < 700;
    const context = await browser.newContext({
      viewport: { width, height: phone ? 844 : 900 },
      isMobile: phone,
      hasTouch: phone,
    });
    const page = await context.newPage();
    await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 90_000 });
    const height = Math.min(await page.evaluate(() => document.documentElement.scrollHeight), 12_000);
    for (let y = 0; y < height; y += 400) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForTimeout(80);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${name}-${width}.png`, fullPage: name !== 'home' });
    console.log(`\n## ${name} ${path} at ${width}px\n${JSON.stringify(await page.evaluate(measure), null, 1)}`);

    if (name === 'home' && phone) {
      const menu = page.getByRole('button', { name: /menu/i });
      if (await menu.count()) {
        await menu.click();
        await page.waitForTimeout(300);
        const expanded = await menu.getAttribute('aria-expanded');
        console.log(`phone menu aria-expanded: ${expanded ?? 'MISSING'}`);
        await page.keyboard.press('Escape');
      }
    }

    if (name === 'catalog' && !phone) {
      const skip = page.locator('a.skip-link');
      if (await skip.count()) {
        await skip.focus();
        await page.keyboard.press('Enter');
        const landed = await page.evaluate(() => document.activeElement?.id === 'main-content');
        console.log(`skip link lands on main: ${landed ? 'yes' : 'NO'}`);
      }
    }
    await context.close();
  }
}
await browser.close();

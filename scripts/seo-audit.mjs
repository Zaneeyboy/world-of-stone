/* eslint-disable no-console */

const BASE_URL = process.env.SEO_AUDIT_URL || 'http://localhost:3000';
const ROUTES = ['/', '/catalog', '/projects', '/blog', '/about', '/contact', '/services', '/testimonials'];
const MACHINE_ENDPOINTS = ['/feed.xml', '/sitemap.xml', '/robots.txt'];

const REQUIRED_BY_ROUTE = {
  '/': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'semanticMain'],
  '/catalog': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd'],
  '/projects': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'breadcrumbJsonLd', 'semanticMain'],
  '/blog': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'breadcrumbJsonLd', 'semanticMain'],
  '/about': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'breadcrumbJsonLd', 'semanticMain'],
  '/contact': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'breadcrumbJsonLd', 'semanticMain'],
  '/services': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'breadcrumbJsonLd', 'semanticMain'],
  '/testimonials': ['title', 'description', 'canonical', 'openGraphTitle', 'openGraphDescription', 'twitterCard', 'jsonLd', 'breadcrumbJsonLd', 'semanticMain'],
};

function check(html, pattern) {
  return pattern.test(html);
}

function summarizeFailures(route, result) {
  const required = REQUIRED_BY_ROUTE[route] || [];
  return Object.entries(result.checks)
    .filter(([name, ok]) => required.includes(name) && !ok)
    .map(([name]) => name);
}

async function auditRoute(route) {
  const url = `${BASE_URL}${route}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'world-of-stone-seo-audit/1.0',
    },
  });

  if (!res.ok) {
    return {
      route,
      ok: false,
      checks: {
        reachable: false,
      },
      status: res.status,
    };
  }

  const html = await res.text();
  const checks = {
    title: check(html, /<title>[^<]+<\/title>/i),
    description: check(html, /<meta\s+name=["']description["'][^>]*content=["'][^"']+["'][^>]*>/i),
    canonical: check(html, /<link\s+rel=["']canonical["'][^>]*href=["'][^"']+["'][^>]*>/i),
    openGraphTitle: check(html, /<meta\s+property=["']og:title["'][^>]*content=["'][^"']+["'][^>]*>/i),
    openGraphDescription: check(html, /<meta\s+property=["']og:description["'][^>]*content=["'][^"']+["'][^>]*>/i),
    twitterCard: check(html, /<meta\s+name=["']twitter:card["'][^>]*content=["'][^"']+["'][^>]*>/i),
    jsonLd: check(html, /<script\s+type=["']application\/ld\+json["'][^>]*>/i),
    breadcrumbJsonLd: check(html, /BreadcrumbList/i),
    semanticMain: check(html, /<main[\s>]|role=["']main["']|<\w+:main[\s>]/i),
  };

  const failedChecks = summarizeFailures(route, { checks });

  return {
    route,
    ok: failedChecks.length === 0,
    checks,
    failedChecks,
    status: res.status,
  };
}

async function main() {
  console.log(`SEO audit target: ${BASE_URL}`);

  const results = [];
  for (const route of ROUTES) {
    // Sequential fetch keeps logs readable and avoids local server spikes.
    results.push(await auditRoute(route));
  }

  let failures = 0;

  for (const result of results) {
    if (result.ok) {
      console.log(`PASS ${result.route}`);
      continue;
    }

    failures += 1;
    if (result.status && result.status !== 200) {
      console.log(`FAIL ${result.route} (HTTP ${result.status})`);
    } else {
      console.log(`FAIL ${result.route} -> ${result.failedChecks.join(', ')}`);
    }
  }

  const total = results.length;
  const passed = total - failures;
  console.log(`\nSummary: ${passed}/${total} routes passed.`);

  let machineFailures = 0;
  for (const endpoint of MACHINE_ENDPOINTS) {
    const url = `${BASE_URL}${endpoint}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'world-of-stone-seo-audit/1.0',
      },
    });

    if (!res.ok) {
      console.log(`FAIL ${endpoint} (HTTP ${res.status})`);
      machineFailures += 1;
      continue;
    }

    const text = await res.text();
    let valid = true;

    if (endpoint === '/feed.xml') {
      valid = /<rss/i.test(text) && /<channel>/i.test(text);
    }

    if (endpoint === '/sitemap.xml') {
      valid = /<urlset/i.test(text) || /<sitemapindex/i.test(text);
    }

    if (endpoint === '/robots.txt') {
      valid = /User-agent:/i.test(text) && /Sitemap:/i.test(text);
    }

    if (!valid) {
      console.log(`FAIL ${endpoint} (invalid content)`);
      machineFailures += 1;
      continue;
    }

    console.log(`PASS ${endpoint}`);
  }

  if (machineFailures > 0) {
    failures += machineFailures;
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('SEO audit failed:', error);
  process.exit(1);
});

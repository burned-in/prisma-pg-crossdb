import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docSlugs, locales, site } from './content.js';
import { allRoutes, outputPathFor, renderPage } from './render.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const appDir = dirname(currentDir);
const outDir = join(appDir, 'dist', 'client');

function writeRoutes() {
  for (const route of allRoutes()) {
    const copy = site[route.locale];
    const relativePath = outputPathFor(route.locale, route.path);
    const absolutePath = join(outDir, relativePath);
    mkdirSync(dirname(absolutePath), { recursive: true });
    if (route.path === '/') {
      writeFileSync(absolutePath, renderPage(copy, { type: 'home' }));
      continue;
    }
    if (route.path === '/docs') {
      writeFileSync(absolutePath, renderPage(copy, { type: 'docs-index' }));
      continue;
    }
    const slug = route.path.replace('/docs/', '');
    const page = copy.docs.find((item) => item.slug === slug);
    if (!page) {
      throw new Error(`Missing doc page for ${route.locale}:${slug}`);
    }
    writeFileSync(absolutePath, renderPage(copy, { type: 'doc', page }));
  }
}

function copyStaticAssets() {
  writeFileSync(join(outDir, 'styles.css'), stylesCss);
  writeFileSync(join(outDir, 'favicon.svg'), faviconSvg);
  writeFileSync(join(outDir, 'og-image.svg'), ogImageSvg);
  writeFileSync(join(outDir, 'site.webmanifest'), siteWebmanifest);
  writeFileSync(join(outDir, 'CNAME'), 'pxdb.bunin.app\n');
  writeFileSync(
    join(outDir, 'robots.txt'),
    'User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n',
  );
}

async function writeSceneBundle() {
  const result = await Bun.build({
    entrypoints: [join(currentDir, 'pxdb-scene.js')],
    outdir: outDir,
    target: 'browser',
    format: 'esm',
    minify: true,
    naming: 'pxdb-scene.js',
  });

  if (!result.success) {
    throw new Error(
      `Failed to build Three.js scene: ${result.logs.map(String).join('\n')}`,
    );
  }
}

function writeSitemap() {
  const urls = allRoutes()
    .map(
      (route) =>
        `  <url><loc>${routePathToUrl(route.locale, route.path)}</loc></url>`,
    )
    .join('\n');
  writeFileSync(
    join(outDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
}

function routePathToUrl(locale: string, path: string): string {
  const prefix = site[locale as keyof typeof site].basePath;
  return `https://pxdb.bunin.app${prefix}${path === '/' ? '' : path}`;
}

function validateContentParity() {
  for (const locale of locales) {
    const actual = site[locale].docs.map((page) => page.slug).join('|');
    const expected = docSlugs.join('|');
    if (actual !== expected) {
      throw new Error(`Locale ${locale} docs do not match expected slugs.`);
    }
  }
}

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#121014"/><path d="M16 19h18c8 0 14 5 14 13s-6 13-14 13H24v-8h10c3 0 5-2 5-5s-2-5-5-5H25v18h-9V19Z" fill="#d946ef"/><circle cx="47" cy="18" r="5" fill="#fb7185"/></svg>`;

const ogImageSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" role="img" aria-label="Prisma PG CrossDB"><defs><linearGradient id="bg" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#121014"/><stop offset="0.55" stop-color="#1d1720"/><stop offset="1" stop-color="#0c0a0d"/></linearGradient><radialGradient id="cyan" cx="24%" cy="12%" r="56%"><stop stop-color="#d946ef" stop-opacity="0.42"/><stop offset="1" stop-color="#d946ef" stop-opacity="0"/></radialGradient><radialGradient id="violet" cx="88%" cy="18%" r="52%"><stop stop-color="#fb7185" stop-opacity="0.34"/><stop offset="1" stop-color="#fb7185" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" rx="54" fill="url(#bg)"/><rect width="1200" height="630" rx="54" fill="url(#cyan)"/><rect width="1200" height="630" rx="54" fill="url(#violet)"/><g fill="none" stroke="#d946ef" stroke-opacity="0.22"><path d="M735 128c178 35 284 121 284 209 0 105-150 190-335 190s-335-85-335-190c0-73 72-136 178-168"/><path d="M790 176c102 73 146 169 98 238-58 82-221 82-365 0S308 199 366 117c38-55 123-74 222-56"/></g><g transform="translate(694 286)"><rect x="-86" y="-86" width="172" height="172" rx="34" fill="rgba(217,70,239,.13)" stroke="#d946ef" stroke-opacity=".55"/><text x="0" y="-6" text-anchor="middle" fill="#fff7fb" font-family="Inter,Arial,sans-serif" font-size="52" font-weight="900">PX</text><text x="0" y="48" text-anchor="middle" fill="#fb7185" font-family="Inter,Arial,sans-serif" font-size="52" font-weight="900">DB</text></g><g font-family="Inter,Arial,sans-serif" font-weight="800"><rect x="138" y="116" width="270" height="86" rx="28" fill="rgba(15,29,54,.82)" stroke="#d946ef" stroke-opacity=".28"/><text x="174" y="151" fill="#d946ef" font-size="20">User schema</text><text x="174" y="181" fill="#fff7fb" font-size="24">never mutated</text><rect x="792" y="118" width="270" height="86" rx="28" fill="rgba(15,29,54,.82)" stroke="#fb7185" stroke-opacity=".35"/><text x="828" y="153" fill="#fb7185" font-size="20">postgres_fdw</text><text x="828" y="183" fill="#fff7fb" font-size="24">only remote DB</text><rect x="110" y="410" width="336" height="96" rx="30" fill="rgba(15,29,54,.82)" stroke="#d946ef" stroke-opacity=".28"/><text x="148" y="448" fill="#d946ef" font-size="20">schema.built.prisma</text><text x="148" y="480" fill="#fff7fb" font-size="24">Prisma generates types</text><rect x="770" y="418" width="320" height="90" rx="30" fill="rgba(15,29,54,.82)" stroke="#fb7185" stroke-opacity=".35"/><text x="806" y="454" fill="#fb7185" font-size="20">CLI binary</text><text x="806" y="485" fill="#fff7fb" font-size="28">pxdb generate</text></g><text x="96" y="302" fill="#fff7fb" font-family="Inter,Arial,sans-serif" font-size="70" font-weight="900" letter-spacing="-4">Prisma PG CrossDB</text><text x="100" y="352" fill="#d9c7d1" font-family="Inter,Arial,sans-serif" font-size="26">PostgreSQL-only CrossDB workflow for Prisma.</text></svg>`;

const siteWebmanifest = JSON.stringify(
  {
    name: 'Prisma PG CrossDB',
    short_name: 'pxdb',
    start_url: '/',
    display: 'standalone',
    background_color: '#121014',
    theme_color: '#d946ef',
    icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
  },
  null,
  2,
);

const stylesCss = `:root {
  color-scheme: dark;
  --bg: #121014;
  --bg-2: #1d1720;
  --surface: rgba(35, 27, 38, 0.78);
  --surface-strong: rgba(43, 32, 48, 0.94);
  --panel-glass: rgba(18, 14, 20, 0.48);
  --line: rgba(244, 114, 182, 0.2);
  --text: #fff7fb;
  --muted: #d9c7d1;
  --soft: #7d91ad;
  --accent: #d946ef;
  --accent-2: #fb7185;
  --accent-3: #facc15;
  --warning: #fbbf24;
  --ink-on-accent: #03111c;
  --shadow: 0 30px 100px rgba(0, 0, 0, 0.42);
  --soft-shadow: 0 18px 60px rgba(0, 0, 0, 0.24);
  --body-bg: radial-gradient(circle at 18% -10%, rgba(217, 70, 239, 0.24), transparent 34rem), radial-gradient(circle at 90% 12%, rgba(251, 113, 133, 0.2), transparent 30rem), radial-gradient(circle at 50% 72%, rgba(250, 204, 21, 0.1), transparent 34rem), linear-gradient(180deg, #121014 0%, #1d1720 48%, #0c0a0d 100%);
  --grid-line: rgba(217, 70, 239, 0.06);
  --grid-line-strong: rgba(217, 70, 239, 0.05);
  --topbar-bg: rgba(7, 17, 31, 0.78);
  --active-bg: rgba(255, 255, 255, 0.055);
  --hero-bg: radial-gradient(circle at 76% 20%, rgba(217,70,239,.18), transparent 24rem), radial-gradient(circle at 92% 78%, rgba(251,113,133,.16), transparent 26rem), linear-gradient(135deg, rgba(15, 29, 54, .92), rgba(12, 21, 40, .78));
  --hero-glow: radial-gradient(circle, rgba(217,70,239,.34), rgba(251,113,133,.18), transparent 68%);
  --stage-bg: linear-gradient(180deg, rgba(18,37,70,.74), rgba(3,10,24,.58));
  --node-bg: rgba(15,29,54,.76);
  --terminal-bg: rgba(3,10,24,.78);
  --code-bg: #030a18;
  --code-fg: #d7f9ff;
  --content-width: 1160px;
  --font-latin: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-ko: "Noto Sans KR", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-ja: "Noto Sans JP", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-zh: "Noto Sans SC", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --font-sans: var(--font-latin);
  --font-mono: "SFMono-Regular", "Cascadia Code", Consolas, monospace;
  font-family: var(--font-sans);
}

:root[data-theme="light"] {
  color-scheme: light;
  --bg: #fff7f2;
  --bg-2: #fdf2f8;
  --surface: rgba(255, 255, 255, 0.8);
  --surface-strong: rgba(255, 255, 255, 0.95);
  --panel-glass: rgba(255, 255, 255, 0.58);
  --line: rgba(157, 23, 77, 0.14);
  --text: #241a21;
  --muted: #675762;
  --soft: #7b6b75;
  --accent: #a21caf;
  --accent-2: #e11d48;
  --accent-3: #b45309;
  --warning: #8a6100;
  --ink-on-accent: #f8fffd;
  --shadow: 0 30px 100px rgba(46, 73, 120, 0.2);
  --soft-shadow: 0 18px 60px rgba(46, 73, 120, 0.12);
  --body-bg: radial-gradient(circle at 18% -10%, rgba(162, 28, 175, 0.18), transparent 34rem), radial-gradient(circle at 90% 12%, rgba(225, 29, 72, 0.12), transparent 30rem), radial-gradient(circle at 50% 72%, rgba(180, 83, 9, 0.08), transparent 34rem), linear-gradient(180deg, #fff7f2 0%, #fdf2f8 48%, #fffaf7 100%);
  --grid-line: rgba(162, 28, 175, 0.08);
  --grid-line-strong: rgba(41, 66, 112, 0.06);
  --topbar-bg: rgba(248, 251, 255, 0.82);
  --active-bg: rgba(16, 23, 40, 0.055);
  --hero-bg: radial-gradient(circle at 76% 20%, rgba(162,28,175,.13), transparent 24rem), radial-gradient(circle at 92% 78%, rgba(225,29,72,.1), transparent 26rem), linear-gradient(135deg, rgba(255,255,255,.96), rgba(239,246,255,.78));
  --hero-glow: radial-gradient(circle, rgba(162,28,175,.22), rgba(225,29,72,.13), transparent 68%);
  --stage-bg: linear-gradient(180deg, rgba(255,255,255,.78), rgba(239,246,255,.62));
  --node-bg: rgba(255,255,255,.78);
  --terminal-bg: rgba(248,251,255,.88);
  --code-bg: #fff1f2;
  --code-fg: #86198f;
}

* { box-sizing: border-box; }
html { min-height: 100%; background: var(--bg); scroll-behavior: smooth; }
body {
  margin: 0;
  min-width: 320px;
  min-height: 100%;
  color: var(--text);
  background: var(--body-bg);
  word-break: keep-all;
  text-wrap: pretty;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
body::before {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  content: "";
  background-image:
    linear-gradient(var(--grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-line-strong) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: linear-gradient(to bottom, rgba(0,0,0,.8), transparent 72%);
}
a { color: inherit; text-decoration: none; }
code, pre { font-family: var(--font-mono); }
:lang(ko) { font-family: var(--font-ko); letter-spacing: -0.012em; }
:lang(ja) { font-family: var(--font-ja); letter-spacing: -0.006em; }
:lang(zh-CN) { font-family: var(--font-zh); letter-spacing: -0.004em; }
h1, h2, h3, p { margin-top: 0; overflow-wrap: anywhere; }
p, li { line-height: 1.76; }
:lang(ko) p, :lang(ko) li, :lang(ja) p, :lang(ja) li, :lang(zh-CN) p, :lang(zh-CN) li { line-height: 1.86; }
::selection { color: var(--ink-on-accent); background: var(--accent); }
.skip-link { position: absolute; left: 1rem; top: -10rem; z-index: 20; padding: .75rem 1rem; border-radius: 999px; background: var(--accent); color: var(--ink-on-accent); font-weight: 900; }
.skip-link:focus { top: 1rem; }
.shell { width: min(var(--content-width), calc(100% - 32px)); margin-inline: auto; }
.topbar { position: sticky; top: 0; z-index: 10; border-bottom: 1px solid var(--line); backdrop-filter: blur(18px); background: var(--topbar-bg); }
.topbar__inner { width: min(1220px, calc(100% - 24px)); margin: 0 auto; min-height: 72px; display: flex; align-items: center; gap: 1rem; justify-content: space-between; }
.topbar__tools { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; justify-content: flex-end; }
.brand { display: inline-flex; align-items: center; gap: .72rem; font-weight: 950; letter-spacing: -.04em; }
.brand__mark { display: grid; place-items: center; width: 2.35rem; height: 2.35rem; border-radius: .85rem; color: var(--ink-on-accent); background: linear-gradient(135deg, var(--accent), var(--accent-2)); box-shadow: 0 0 34px color-mix(in srgb, var(--accent) 30%, transparent); }
.brand__copy { display: grid; gap: .1rem; }
.brand__text { color: var(--text); line-height: 1.1; }
.brand__tagline { color: var(--muted); font-size: .74rem; font-weight: 800; letter-spacing: .02em; line-height: 1.2; }
.topbar__links, .language-switcher { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; }
.nav-link, .language-link, .sidebar-link, .sidebar-home, .theme-toggle { border: 1px solid transparent; border-radius: 999px; padding: .56rem .8rem; color: var(--muted); font-size: .94rem; transition: border-color .18s ease, background .18s ease, color .18s ease, transform .18s ease; }
.nav-link:hover, .language-link:hover, .sidebar-link:hover, .sidebar-home:hover, .theme-toggle:hover, .nav-link.is-active, .language-link.is-active, .sidebar-link.is-active { color: var(--text); border-color: var(--line); background: var(--active-bg); transform: translateY(-1px); }
.theme-toggle { display: inline-flex; align-items: center; gap: .45rem; background: transparent; cursor: pointer; font: inherit; font-weight: 850; }
.theme-toggle__orb { width: .78rem; height: .78rem; border-radius: 999px; background: linear-gradient(135deg, var(--accent), var(--accent-2)); box-shadow: 0 0 18px color-mix(in srgb, var(--accent) 35%, transparent); }
.site-main { padding: 56px 0 88px; }
.hero {
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(320px, .96fr);
  gap: clamp(2rem, 5vw, 5rem);
  align-items: center;
  min-height: 600px;
  padding: clamp(2.2rem, 5.5vw, 5rem);
  border: 1px solid var(--line);
  border-radius: clamp(1.5rem, 4vw, 2.5rem);
  background: var(--hero-bg);
  box-shadow: var(--shadow), inset 0 1px rgba(255,255,255,.08);
  isolation: isolate;
}
.hero__glow { position: absolute; inset: -30% -10% auto auto; width: 620px; height: 620px; border-radius: 999px; background: var(--hero-glow); filter: blur(8px); pointer-events: none; }
.hero__content { position: relative; z-index: 2; }
.eyebrow { margin: 0 0 .9rem; color: var(--accent); font-size: .82rem; font-weight: 950; letter-spacing: .14em; text-transform: uppercase; }
h1 { margin: 0; max-width: 900px; font-size: clamp(1.85rem, 4.4vw, 3.45rem); line-height: 1.1; letter-spacing: -.034em; text-shadow: 0 10px 36px rgba(0,0,0,.2); }
:lang(ko) h1, :lang(ja) h1, :lang(zh-CN) h1 { line-height: 1.12; letter-spacing: -.03em; }
.hero__subtitle, .page-heading p, .doc-heading p { max-width: 780px; color: var(--muted); font-size: clamp(1.05rem, 2vw, 1.28rem); line-height: 1.78; letter-spacing: -0.01em; }
:lang(ko) .hero__subtitle, :lang(ko) .page-heading p, :lang(ko) .doc-heading p, :lang(ja) .hero__subtitle, :lang(ja) .page-heading p, :lang(ja) .doc-heading p, :lang(zh-CN) .hero__subtitle, :lang(zh-CN) .page-heading p, :lang(zh-CN) .doc-heading p { line-height: 1.9; letter-spacing: -0.008em; }
.hero__actions { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 2.4rem; }
.button { display: inline-flex; min-height: 46px; align-items: center; justify-content: center; border-radius: 999px; padding: .78rem 1.05rem; font-weight: 900; border: 1px solid var(--line); transition: transform .18s ease, border-color .18s ease, background .18s ease; }
.button:hover { transform: translateY(-2px); }
.button--primary { color: var(--ink-on-accent); background: linear-gradient(135deg, var(--accent), var(--accent-2)); border-color: transparent; box-shadow: 0 18px 50px rgba(217,70,239,.18); }
.button--ghost { color: var(--text); background: var(--active-bg); }
.artifact-stage { position: relative; z-index: 1; display: grid; place-items: center; min-height: clamp(26rem, 42vw, 34rem); border: 1px solid var(--line); border-radius: clamp(1.4rem, 3vw, 2.1rem); overflow: hidden; background: var(--stage-bg); box-shadow: inset 0 1px rgba(255,255,255,.08), var(--soft-shadow); cursor: grab; touch-action: none; user-select: none; outline: none; }
.artifact-stage.is-dragging { cursor: grabbing; }
.artifact-stage:focus-visible { border-color: color-mix(in srgb, var(--accent) 58%, var(--line)); box-shadow: inset 0 1px rgba(255,255,255,.08), var(--soft-shadow), 0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent); }
.artifact-stage__grid { position: absolute; inset: 10% -16% -18%; transform: rotateX(68deg) rotateZ(-16deg); transform-origin: center; background-image: linear-gradient(rgba(217,70,239,.22) 1px, transparent 1px), linear-gradient(90deg, rgba(217,70,239,.2) 1px, transparent 1px); background-size: 2.7rem 2.7rem; opacity: .48; mask-image: linear-gradient(to top, transparent, #000 22%, #000 72%, transparent); }
.artifact-stage__halo { position: absolute; width: min(74%, 25rem); aspect-ratio: 1; border-radius: 999px; background: radial-gradient(circle, rgba(217,70,239,.28), rgba(251,113,133,.16) 40%, transparent 70%); filter: blur(18px); opacity: .86; }
.three-scene { position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: 0; transition: opacity .28s ease; }
.three-scene canvas { display: block; width: 100%; height: 100%; }
.artifact-stage.is-three-ready .three-scene { opacity: 1; }
.artifact-stage.is-three-ready .pxdb-model { opacity: 0; transform: translateY(-.5rem) scale(.92); pointer-events: none; }
.artifact-orbit { position: absolute; top: 50%; left: 50%; aspect-ratio: 1; border-radius: 999px; transform: translate(-50%, -50%) rotateX(68deg) rotateZ(18deg); box-shadow: 0 0 28px rgba(217,70,239,.1); }
.artifact-orbit--outer { width: 78%; border: 1px solid rgba(217,70,239,.38); animation: orbit-spin 15s linear infinite; }
.artifact-orbit--middle { width: 58%; border: 1px dashed rgba(251,113,133,.5); animation: orbit-spin 18s linear infinite reverse; }
.pxdb-model { position: relative; z-index: 3; display: grid; place-items: center; width: clamp(11rem, 24vw, 15.5rem); aspect-ratio: 1; perspective: 900px; transform: translateY(-.5rem); opacity: 1; transition: opacity .24s ease, transform .24s ease; }
.model-shadow { position: absolute; bottom: 2%; width: 72%; height: 18%; border-radius: 999px; background: radial-gradient(ellipse, color-mix(in srgb, var(--accent) 28%, transparent), transparent 70%); filter: blur(16px); opacity: .72; transform: rotateX(72deg); }
.model-rig { position: relative; width: 68%; aspect-ratio: 1; transform-style: preserve-3d; transform: rotateX(var(--model-rx, -10deg)) rotateY(var(--model-ry, 24deg)); transition: transform .08s linear; animation: model-turn 10s ease-in-out infinite; will-change: transform; }
.model-rig.is-dragging { animation: none; }
.model-cube { position: absolute; inset: 13% 13% 24%; transform-style: preserve-3d; transform: rotateX(-18deg) rotateY(34deg); }
.model-face { position: absolute; inset: 0; display: grid; place-items: center; border: 1px solid color-mix(in srgb, var(--accent) 58%, transparent); border-radius: 1.1rem; color: var(--text); background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 28%, transparent), color-mix(in srgb, var(--accent-2) 18%, transparent)), color-mix(in srgb, var(--surface-strong) 88%, transparent); box-shadow: inset 0 1px rgba(255,255,255,.18), inset 0 -24px 44px color-mix(in srgb, var(--accent) 9%, transparent), 0 0 34px color-mix(in srgb, var(--accent) 18%, transparent); backdrop-filter: blur(14px); backface-visibility: hidden; font-size: clamp(.68rem, 1.65vw, .92rem); font-weight: 950; letter-spacing: .1em; }
.model-face--front { transform: translateZ(calc(clamp(7rem, 15vw, 9.2rem) / 2)); }
.model-face--back { transform: rotateY(180deg) translateZ(calc(clamp(7rem, 15vw, 9.2rem) / 2)); }
.model-face--right { transform: rotateY(90deg) translateZ(calc(clamp(7rem, 15vw, 9.2rem) / 2)); }
.model-face--left { transform: rotateY(-90deg) translateZ(calc(clamp(7rem, 15vw, 9.2rem) / 2)); }
.model-face--top { transform: rotateX(90deg) translateZ(calc(clamp(7rem, 15vw, 9.2rem) / 2)); color: var(--accent-3); }
.model-face--bottom { transform: rotateX(-90deg) translateZ(calc(clamp(7rem, 15vw, 9.2rem) / 2)); color: var(--accent-2); }
.model-stack { position: absolute; left: 50%; bottom: 4%; width: 92%; height: 40%; transform: translateX(-50%) rotateX(66deg) rotateZ(-12deg); transform-style: preserve-3d; }
.model-plate { position: absolute; left: 50%; display: grid; place-items: center; width: 84%; height: 2.35rem; transform: translateX(-50%); border: 1px solid color-mix(in srgb, var(--accent-2) 42%, transparent); border-radius: 999px; color: var(--text); background: linear-gradient(90deg, color-mix(in srgb, var(--accent) 16%, transparent), color-mix(in srgb, var(--accent-2) 20%, transparent)), color-mix(in srgb, var(--surface-strong) 86%, transparent); box-shadow: 0 16px 34px rgba(0,0,0,.18), inset 0 1px rgba(255,255,255,.18); font-size: .68rem; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
.model-plate--one { top: 0; transform: translateX(-50%) translateZ(2.2rem); }
.model-plate--two { top: 1.8rem; transform: translateX(-50%) translateZ(1.1rem); opacity: .9; }
.model-plate--three { top: 3.6rem; transform: translateX(-50%) translateZ(0); color: var(--accent-3); opacity: .82; }
.artifact-core { position: relative; z-index: 3; display: grid; place-items: center; width: clamp(7rem, 16vw, 9.6rem); aspect-ratio: 1; border: 1px solid rgba(217,70,239,.58); border-radius: 2rem; background: linear-gradient(135deg, rgba(217,70,239,.25), rgba(251,113,133,.16)), rgba(18,37,70,.9); box-shadow: inset 0 1px rgba(255,255,255,.18), 0 0 44px rgba(217,70,239,.26); transform: rotate(-7deg); animation: core-float 7s ease-in-out infinite; }
.artifact-core span, .artifact-core strong { display: block; font-size: clamp(2rem, 5vw, 3.2rem); line-height: .88; letter-spacing: -.08em; }
.artifact-core strong { color: var(--accent-2); }
.artifact-node { position: absolute; z-index: 4; display: grid; gap: .22rem; min-width: min(15rem, 44%); padding: .78rem .9rem; border: 1px solid var(--line); border-radius: 1rem; background: var(--node-bg); box-shadow: var(--soft-shadow), inset 0 1px rgba(255,255,255,.08); backdrop-filter: blur(14px); }
.artifact-node span { color: var(--accent); font-size: .75rem; font-weight: 950; letter-spacing: .1em; text-transform: uppercase; }
.artifact-node strong { color: var(--text); font-size: .92rem; line-height: 1.25; }
.artifact-node--schema { top: 7%; left: 6%; }
.artifact-node--anchor { top: 16%; right: 5%; }
.artifact-node--companion { bottom: 28%; left: 4%; }
.artifact-node--built { right: 6%; bottom: 18%; }
.artifact-terminal { position: absolute; left: 50%; bottom: 1rem; z-index: 5; width: min(88%, 24rem); margin: 0; transform: translateX(-50%); overflow: hidden; border: 1px solid rgba(217,70,239,.2); border-radius: 1.05rem; background: var(--terminal-bg); box-shadow: var(--soft-shadow); }
.artifact-terminal figcaption { padding: .62rem .85rem; color: var(--accent); font-size: .72rem; font-weight: 950; letter-spacing: .12em; text-transform: uppercase; border-bottom: 1px solid rgba(217,70,239,.15); }
.artifact-terminal pre { margin: 0; padding: .82rem .85rem; color: var(--code-fg); font-size: .78rem; line-height: 1.45; overflow: hidden; }
.card-grid, .docs-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; margin-top: 1.5rem; }
.card, .doc-card, .wide-section, .doc-section { border: 1px solid var(--line); border-radius: 1.35rem; background: var(--surface); box-shadow: 0 18px 50px rgba(0,0,0,.18), inset 0 1px rgba(255,255,255,.06); }
.card, .doc-card { padding: 1.35rem; transition: transform .18s ease, border-color .18s ease, background .18s ease; }
.card:hover, .doc-card:hover { transform: translateY(-4px); border-color: rgba(217,70,239,.42); background: var(--surface-strong); }
.card h2, .doc-card strong { margin: 0 0 .65rem; display: block; font-size: 1.2rem; letter-spacing: -.03em; }
.card p, .doc-card p, .wide-section p, .doc-section p, .doc-section li { color: var(--muted); line-height: 1.72; }
.doc-card span { color: var(--accent); font-size: .8rem; font-weight: 950; text-transform: uppercase; letter-spacing: .1em; }
.wide-section { display: grid; grid-template-columns: minmax(0, .95fr) minmax(280px, .92fr); gap: clamp(1.15rem, 2.4vw, 1.7rem); padding: clamp(1.45rem, 3vw, 2.1rem); margin-top: 1.35rem; align-items: start; }
.wide-section h2, .doc-section h2 { margin: 0 0 .8rem; font-size: clamp(1.45rem, 3vw, 2.1rem); line-height: 1.2; letter-spacing: -.035em; }
:lang(ko) .wide-section h2, :lang(ko) .doc-section h2, :lang(ja) .wide-section h2, :lang(ja) .doc-section h2, :lang(zh-CN) .wide-section h2, :lang(zh-CN) .doc-section h2 { line-height: 1.32; letter-spacing: -.018em; }
.page-heading { padding: 2.2rem 0 1rem; }
.page-heading h1, .doc-heading h1 { font-size: clamp(1.65rem, 3.5vw, 2.55rem); line-height: 1.16; letter-spacing: -.032em; }
:lang(ko) .page-heading h1, :lang(ko) .doc-heading h1, :lang(ja) .page-heading h1, :lang(ja) .doc-heading h1, :lang(zh-CN) .page-heading h1, :lang(zh-CN) .doc-heading h1 { line-height: 1.18; letter-spacing: -.024em; }
.docs-shell { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: clamp(1.5rem, 3vw, 2.4rem); align-items: start; }
.docs-sidebar { position: sticky; top: 92px; display: grid; gap: .35rem; padding: 1rem; border: 1px solid var(--line); border-radius: 1.3rem; background: var(--node-bg); box-shadow: var(--soft-shadow); }
.sidebar-home { font-weight: 950; color: var(--text); }
.doc-article { min-width: 0; }
.doc-heading { padding: 1rem 0 1.2rem; }
.doc-section { padding: clamp(1.45rem, 3.2vw, 2.35rem); margin: 0 0 1.25rem; }
.doc-section ul { margin: 1rem 0 0; padding-left: 1.25rem; }
.code-block { margin: 0; min-width: 0; align-self: start; border: 1px solid rgba(217,70,239,.18); border-radius: 1rem; overflow: hidden; background: var(--code-bg); box-shadow: inset 0 1px rgba(255,255,255,.05); }
.code-block figcaption { padding: .58rem .78rem; color: var(--accent); font-size: .72rem; font-weight: 950; letter-spacing: .08em; text-transform: uppercase; border-bottom: 1px solid rgba(217,70,239,.16); }
.code-block pre { margin: 0; padding: .72rem .78rem; overflow-x: auto; color: var(--code-fg); font-size: .82rem; line-height: 1.48; }
.footer { width: min(var(--content-width), calc(100% - 32px)); margin: 0 auto; padding: 2rem 0 3rem; color: var(--soft); border-top: 1px solid var(--line); }
.footer a { color: var(--accent); }
:focus-visible { outline: 3px solid rgba(217,70,239,.75); outline-offset: 3px; }
@keyframes core-float { 0%, 100% { transform: rotate(-7deg) translate3d(0,0,0); } 50% { transform: rotate(-2deg) translate3d(0,-12px,0); } }
@keyframes model-turn { 0%, 100% { transform: rotateX(var(--model-rx, -10deg)) rotateY(var(--model-ry, 24deg)) translate3d(0,0,0); } 50% { transform: rotateX(calc(var(--model-rx, -10deg) + 6deg)) rotateY(calc(var(--model-ry, 24deg) + 18deg)) translate3d(0,-8px,0); } }
@keyframes orbit-spin { to { rotate: 360deg; } }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
}
@media (max-width: 980px) {
  .hero { grid-template-columns: 1fr; min-height: auto; }
  .artifact-stage { max-width: 42rem; width: 100%; margin-inline: auto; }
}
@media (max-width: 860px) {
  .topbar__inner { align-items: flex-start; flex-direction: column; padding: .85rem 0; }
  .topbar__tools { justify-content: flex-start; }
  .wide-section, .docs-shell { grid-template-columns: 1fr; }
  .card-grid, .docs-grid { grid-template-columns: 1fr; }
  .docs-sidebar { position: static; }
}
@media (max-width: 560px) {
  .site-main { padding-top: 34px; }
  .hero { padding: 1.25rem; border-radius: 1.35rem; }
  .artifact-stage { min-height: 30rem; }
  .pxdb-model { width: clamp(10rem, 58vw, 13rem); transform: translateY(-.25rem); }
  .model-plate { font-size: .58rem; height: 2rem; }
  .artifact-node { min-width: 0; width: calc(50% - .75rem); padding: .62rem; }
  .artifact-node strong { font-size: .82rem; }
  .artifact-node span { font-size: .64rem; }
  .artifact-terminal { width: calc(100% - 1rem); }
  h1 { font-size: clamp(1.78rem, 8vw, 2.7rem); }
}`;

async function main() {
  validateContentParity();
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  copyStaticAssets();
  await writeSceneBundle();
  writeRoutes();
  writeSitemap();
  console.log(`Built Prisma PG CrossDB docs site: ${outDir}`);
}

await main();

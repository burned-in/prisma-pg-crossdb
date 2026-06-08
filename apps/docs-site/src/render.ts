import type { DocPage, DocSection, Locale, SiteCopy } from './content.js';
import { docSlugs, locales, site } from './content.js';

const repositoryUrl = 'https://github.com/burned-in/prisma-pg-crossdb';
const siteUrl = 'https://pxdb.bunin.app';

const themeBootScript = `(() => {
  const storageKey = 'pxdb-theme';
  const root = document.documentElement;
  const normalizeTheme = (theme) => theme === 'dark' || theme === 'light' ? theme : null;
  const readStoredTheme = () => {
    try {
      return normalizeTheme(localStorage.getItem(storageKey));
    } catch {
      return null;
    }
  };
  const prefersDark = () => {
    try {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    } catch {
      return true;
    }
  };
  const theme = readStoredTheme() || (prefersDark() ? 'dark' : 'light');
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
})();`;

const themeToggleScript = `(() => {
  const storageKey = 'pxdb-theme';
  const root = document.documentElement;
  const toggle = document.querySelector('[data-theme-toggle]');
  const label = document.querySelector('[data-theme-toggle-label]');
  const normalizeTheme = (theme) => theme === 'dark' || theme === 'light' ? theme : null;
  const applyTheme = (theme, options = {}) => {
    const nextTheme = normalizeTheme(theme) || 'dark';
    root.dataset.theme = nextTheme;
    root.style.colorScheme = nextTheme;
    if (options.persist !== false) {
      try {
        localStorage.setItem(storageKey, nextTheme);
      } catch {}
    }
    toggle?.setAttribute('aria-pressed', String(nextTheme === 'light'));
    toggle?.setAttribute('aria-label', 'Switch to ' + (nextTheme === 'light' ? 'dark' : 'light') + ' theme');
    if (label) label.textContent = nextTheme === 'light' ? 'Dark' : 'Light';
  };
  applyTheme(root.dataset.theme, { persist: false });
  toggle?.addEventListener('click', () => {
    applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
  });
})();`;

const modelControlScript = `(() => {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const stages = document.querySelectorAll('[data-pxdb-model]');
  stages.forEach((stage) => {
    const rig = stage.querySelector('[data-model-rig]');
    if (!rig) return;

    let rotation = { x: -10, y: 24 };
    let dragStart = null;

    const applyRotation = () => {
      rig.style.setProperty('--model-rx', rotation.x + 'deg');
      rig.style.setProperty('--model-ry', rotation.y + 'deg');
    };

    const setDragging = (isDragging) => {
      stage.classList.toggle('is-dragging', isDragging);
      rig.classList.toggle('is-dragging', isDragging);
    };

    applyRotation();

    stage.addEventListener('pointerdown', (event) => {
      dragStart = {
        x: event.clientX,
        y: event.clientY,
        rotation: { ...rotation },
      };
      setDragging(true);
      stage.setPointerCapture?.(event.pointerId);
    });

    stage.addEventListener('pointermove', (event) => {
      if (!dragStart) return;
      rotation = {
        x: clamp(dragStart.rotation.x - (event.clientY - dragStart.y) * 0.18, -42, 36),
        y: dragStart.rotation.y + (event.clientX - dragStart.x) * 0.22,
      };
      applyRotation();
    });

    const stopDragging = (event) => {
      if (!dragStart) return;
      dragStart = null;
      setDragging(false);
      if (stage.hasPointerCapture?.(event.pointerId)) {
        stage.releasePointerCapture(event.pointerId);
      }
    };

    stage.addEventListener('pointerup', stopDragging);
    stage.addEventListener('pointercancel', stopDragging);
    stage.addEventListener('dblclick', () => {
      rotation = { x: -10, y: 24 };
      applyRotation();
    });

    stage.addEventListener('keydown', (event) => {
      const step = event.shiftKey ? 12 : 7;
      if (event.key === 'Home') {
        event.preventDefault();
        rotation = { x: -10, y: 24 };
        applyRotation();
        return;
      }
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowUp') rotation = { ...rotation, x: clamp(rotation.x - step, -42, 36) };
      if (event.key === 'ArrowDown') rotation = { ...rotation, x: clamp(rotation.x + step, -42, 36) };
      if (event.key === 'ArrowLeft') rotation = { ...rotation, y: rotation.y - step };
      if (event.key === 'ArrowRight') rotation = { ...rotation, y: rotation.y + step };
      applyRotation();
    });
  });
})();`;

type PageKind =
  | { readonly type: 'home' }
  | { readonly type: 'docs-index' }
  | { readonly type: 'doc'; readonly page: DocPage };

export function routeFor(locale: Locale, path = ''): string {
  const prefix = site[locale].basePath;
  const normalizedPath = path === '/' ? '' : path;
  return `${prefix}${normalizedPath}` || '/';
}

export function outputPathFor(locale: Locale, path = ''): string {
  const route = routeFor(locale, path);
  return route === '/'
    ? 'index.html'
    : `${route.replace(/^\//, '')}/index.html`;
}

export function allRoutes(): Array<{
  readonly locale: Locale;
  readonly path: string;
}> {
  return locales.flatMap((locale) => [
    { locale, path: '/' },
    { locale, path: '/docs' },
    ...docSlugs.map((slug) => ({ locale, path: `/docs/${slug}` })),
  ]);
}

export function renderPage(copy: SiteCopy, pageKind: PageKind): string {
  const title = pageTitle(copy, pageKind);
  const description = pageDescription(copy, pageKind);
  const currentPath =
    pageKind.type === 'home'
      ? '/'
      : pageKind.type === 'docs-index'
        ? '/docs'
        : `/docs/${pageKind.page.slug}`;

  return `<!doctype html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script>${themeBootScript}</script>
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${absoluteUrlFor(copy.locale, currentPath)}" />
  <meta property="og:image" content="${siteUrl}/og-image.svg" />
  <link rel="canonical" href="${absoluteUrlFor(copy.locale, currentPath)}" />
  ${renderAlternateLinks(currentPath)}
  <link rel="icon" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400..900&amp;family=Noto+Sans+JP:wght@400..900&amp;family=Noto+Sans+KR:wght@400..900&amp;family=Noto+Sans+SC:wght@400..900&amp;display=swap" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  ${renderHeader(copy, currentPath)}
  <script>${themeToggleScript}</script>
  <main id="content" class="site-main">
    ${renderMain(copy, pageKind)}
  </main>
  <script>${modelControlScript}</script>
  <script type="module" src="/pxdb-scene.js"></script>
  <footer class="footer">
    <p>${escapeHtml(copy.footer)}</p>
    <p><a href="${repositoryUrl}">@bunin/prisma-pg-crossdb</a> · <code>pxdb</code></p>
  </footer>
</body>
</html>
`;
}

function renderHeader(copy: SiteCopy, currentPath: string): string {
  const docsHref = routeFor(copy.locale, '/docs');
  const overviewHref = routeFor(copy.locale, '/');
  return `<header class="topbar">
  <nav class="topbar__inner" aria-label="Primary">
    <a class="brand" href="${overviewHref}" aria-label="bunin Prisma PG CrossDB home">
      <span class="brand__mark">B</span>
      <span class="brand__copy">
        <span class="brand__text">bunin / pxdb</span>
        <span class="brand__tagline">Prisma PG CrossDB</span>
      </span>
    </a>
    <div class="topbar__tools">
      <div class="topbar__links">
        <a class="nav-link${currentPath === '/' ? ' is-active' : ''}" href="${overviewHref}">${escapeHtml(copy.nav.overview)}</a>
        <a class="nav-link${currentPath.startsWith('/docs') ? ' is-active' : ''}" href="${docsHref}">${escapeHtml(copy.nav.docs)}</a>
        <a class="nav-link" href="${repositoryUrl}">${escapeHtml(copy.nav.github)}</a>
      </div>
      <div class="language-switcher" aria-label="${escapeHtml(copy.nav.language)}">
        ${locales
          .map((locale) => {
            const href = routeFor(locale, currentPath);
            return `<a class="language-link${locale === copy.locale ? ' is-active' : ''}" href="${href}">${escapeHtml(site[locale].label)}</a>`;
          })
          .join('')}
      </div>
      <button class="theme-toggle" type="button" data-theme-toggle aria-pressed="false" aria-label="Toggle light and dark theme">
        <span class="theme-toggle__orb" aria-hidden="true"></span>
        <span data-theme-toggle-label>Light</span>
      </button>
    </div>
  </nav>
</header>`;
}

function renderMain(copy: SiteCopy, pageKind: PageKind): string {
  if (pageKind.type === 'home') {
    return renderHome(copy);
  }
  if (pageKind.type === 'docs-index') {
    return renderDocsIndex(copy);
  }
  return renderDocShell(copy, pageKind.page);
}

function renderHome(copy: SiteCopy): string {
  return `<section class="hero shell">
  <div class="hero__glow"></div>
  <div class="hero__content">
    <p class="eyebrow">${escapeHtml(copy.hero.eyebrow)}</p>
    <h1>${escapeHtml(copy.hero.title)}</h1>
    <p class="hero__subtitle">${escapeHtml(copy.hero.subtitle)}</p>
    <div class="hero__actions">
      <a class="button button--primary" href="${routeFor(copy.locale, '/docs')}">${escapeHtml(copy.hero.primaryCta)}</a>
      <a class="button button--ghost" href="${routeFor(copy.locale, '/docs/safety')}">${escapeHtml(copy.hero.secondaryCta)}</a>
    </div>
  </div>
  <div class="artifact-stage" data-pxdb-model role="img" tabindex="0" aria-label="Interactive CrossDB artifact flow. Drag or use arrow keys to rotate the 3D model.">
    <div class="artifact-stage__grid" aria-hidden="true"></div>
    <div class="artifact-stage__halo" aria-hidden="true"></div>
    <div class="three-scene" data-three-scene aria-hidden="true"></div>
    <div class="artifact-orbit artifact-orbit--outer" aria-hidden="true"></div>
    <div class="artifact-orbit artifact-orbit--middle" aria-hidden="true"></div>
    <div class="pxdb-model" aria-hidden="true">
      <div class="model-shadow"></div>
      <div class="model-rig" data-model-rig>
        <div class="model-cube">
          <span class="model-face model-face--front">PX</span>
          <span class="model-face model-face--back">DB</span>
          <span class="model-face model-face--right">FDW</span>
          <span class="model-face model-face--left">SQL</span>
          <span class="model-face model-face--top">BUILD</span>
          <span class="model-face model-face--bottom">TYPE</span>
        </div>
        <div class="model-stack">
          <span class="model-plate model-plate--one">user.prisma</span>
          <span class="model-plate model-plate--two">generated</span>
          <span class="model-plate model-plate--three">built</span>
        </div>
      </div>
    </div>
    <div class="artifact-node artifact-node--schema">
      <span>User schema</span>
      <strong>never mutated</strong>
    </div>
    <div class="artifact-node artifact-node--anchor">
      <span>// @crossdb.relations</span>
      <strong>anchor patch</strong>
    </div>
    <div class="artifact-node artifact-node--companion">
      <span>companion</span>
      <strong>generated schema</strong>
    </div>
    <div class="artifact-node artifact-node--built">
      <span>built artifact</span>
      <strong>Prisma owns types</strong>
    </div>
    <figure class="artifact-terminal">
      <figcaption>pxdb generate</figcaption>
      <pre><code>postgres_fdw only
_prisma_crossdb control
schema.built.prisma
prisma generate</code></pre>
    </figure>
  </div>
</section>
<section class="card-grid shell">
  ${copy.overviewCards.map((card) => `<article class="card"><h2>${escapeHtml(card.title)}</h2><p>${escapeHtml(card.body)}</p></article>`).join('')}
</section>
${copy.workflow.map(renderWideSection).join('')}`;
}

function renderDocsIndex(copy: SiteCopy): string {
  return `<section class="page-heading shell">
  <p class="eyebrow">${escapeHtml(copy.docsIndex.eyebrow)}</p>
  <h1>${escapeHtml(copy.docsIndex.title)}</h1>
  <p>${escapeHtml(copy.docsIndex.description)}</p>
</section>
<section class="docs-grid shell">
  ${copy.docs.map((page) => `<a class="doc-card" href="${routeFor(copy.locale, `/docs/${page.slug}`)}"><span>${escapeHtml(page.navLabel)}</span><strong>${escapeHtml(page.title)}</strong><p>${escapeHtml(page.description)}</p></a>`).join('')}
</section>`;
}

function renderDocShell(copy: SiteCopy, page: DocPage): string {
  return `<div class="docs-shell shell">
  <aside class="docs-sidebar">
    <a class="sidebar-home" href="${routeFor(copy.locale, '/docs')}">${escapeHtml(copy.nav.docs)}</a>
    ${copy.docs.map((doc) => `<a class="sidebar-link${doc.slug === page.slug ? ' is-active' : ''}" href="${routeFor(copy.locale, `/docs/${doc.slug}`)}">${escapeHtml(doc.navLabel)}</a>`).join('')}
  </aside>
  <article class="doc-article">
    <header class="doc-heading">
      <p class="eyebrow">${escapeHtml(page.navLabel)}</p>
      <h1>${escapeHtml(page.title)}</h1>
      <p>${escapeHtml(page.description)}</p>
    </header>
    ${page.sections.map(renderDocSection).join('')}
  </article>
</div>`;
}

function renderWideSection(section: DocSection): string {
  return `<section class="wide-section shell">
  <div>
    ${section.eyebrow ? `<p class="eyebrow">${escapeHtml(section.eyebrow)}</p>` : ''}
    <h2>${escapeHtml(section.title)}</h2>
    ${section.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
  </div>
  ${section.code ? renderCode(section.code.label, section.code.code) : ''}
</section>`;
}

function renderDocSection(section: DocSection): string {
  return `<section class="doc-section">
  ${section.eyebrow ? `<p class="eyebrow">${escapeHtml(section.eyebrow)}</p>` : ''}
  <h2>${escapeHtml(section.title)}</h2>
  ${section.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
  ${section.bullets ? `<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
  ${section.code ? renderCode(section.code.label, section.code.code) : ''}
</section>`;
}

function renderCode(label: string, code: string): string {
  return `<figure class="code-block">
  <figcaption>${escapeHtml(label)}</figcaption>
  <pre><code>${escapeHtml(code)}</code></pre>
</figure>`;
}

function absoluteUrlFor(locale: Locale, path: string): string {
  return `${siteUrl}${routeFor(locale, path)}`;
}

function renderAlternateLinks(path: string): string {
  const alternates = locales
    .map(
      (locale) =>
        `<link rel="alternate" hreflang="${site[locale].htmlLang}" href="${absoluteUrlFor(locale, path)}" />`,
    )
    .join('\n  ');
  return `${alternates}\n  <link rel="alternate" hreflang="x-default" href="${absoluteUrlFor('en', path)}" />`;
}

function pageTitle(copy: SiteCopy, pageKind: PageKind): string {
  if (pageKind.type === 'home') {
    return `Prisma PG CrossDB · ${copy.hero.eyebrow}`;
  }
  if (pageKind.type === 'docs-index') {
    return `${copy.docsIndex.title} · Prisma PG CrossDB`;
  }
  return `${pageKind.page.title} · Prisma PG CrossDB`;
}

function pageDescription(copy: SiteCopy, pageKind: PageKind): string {
  if (pageKind.type === 'home') {
    return copy.hero.subtitle;
  }
  if (pageKind.type === 'docs-index') {
    return copy.docsIndex.description;
  }
  return pageKind.page.description;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

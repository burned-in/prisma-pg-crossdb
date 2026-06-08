import { describe, expect, test } from 'bun:test';
import { docSlugs, locales, site } from './content.js';
import { allRoutes, outputPathFor } from './render.js';

describe('docs-site content', () => {
  test('every locale has every docs page in the same order', () => {
    for (const locale of locales) {
      expect(site[locale].docs.map((page) => page.slug)).toEqual(docSlugs);
    }
  });

  test('routes include localized home, docs index, and all docs pages', () => {
    expect(allRoutes()).toHaveLength(locales.length * (docSlugs.length + 2));
    expect(outputPathFor('en', '/')).toBe('index.html');
    expect(outputPathFor('ko', '/docs/safety')).toBe(
      'ko/docs/safety/index.html',
    );
  });
});

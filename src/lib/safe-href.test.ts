import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveSafeLink, safePortableHref } from './safe-href.ts';

void test('safePortableHref allows credential-free https, http, mailto, and site-relative paths', () => {
  assert.equal(safePortableHref('https://primusneo.com/guides?ref=1#top'), 'https://primusneo.com/guides?ref=1#top');
  assert.equal(safePortableHref('  http://example.org/docs  '), 'http://example.org/docs');
  assert.equal(safePortableHref('mailto:hello@primusneo.com'), 'mailto:hello@primusneo.com');
  assert.equal(safePortableHref('/guides/idempotent-retries#details'), '/guides/idempotent-retries#details');
});

void test('resolveSafeLink distinguishes internal routes, mailto links, external URLs, and invalid inputs', () => {
  assert.deepEqual(resolveSafeLink('/guides/idempotent-retries'), {
    kind: 'relative',
    href: '/guides/idempotent-retries',
  });
  assert.deepEqual(resolveSafeLink('mailto:hello@primusneo.com'), {
    kind: 'mailto',
    href: 'mailto:hello@primusneo.com',
  });
  assert.deepEqual(resolveSafeLink('https://primusneo.com/news'), {
    kind: 'external',
    href: 'https://primusneo.com/news',
  });
  assert.equal(resolveSafeLink('javascript:alert(1)'), null);
  assert.equal(resolveSafeLink(undefined), null);
});

void test('safePortableHref rejects dangerous schemes, protocol-relative URLs, credentials, control chars, and oversized values', () => {
  assert.equal(safePortableHref('javascript:alert(1)'), undefined);
  assert.equal(safePortableHref('JAVASCRIPT:alert(1)'), undefined);
  assert.equal(safePortableHref('java\tscript:alert(1)'), undefined);
  assert.equal(safePortableHref('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(safePortableHref('vbscript:msgbox(1)'), undefined);
  assert.equal(safePortableHref('//evil.example/phish'), undefined);
  assert.equal(safePortableHref('/\\evil.example/phish'), undefined);
  assert.equal(safePortableHref('/\t/evil.example/phish'), undefined);
  assert.equal(safePortableHref('https://user@primusneo.com/'), undefined);
  assert.equal(safePortableHref('https://user:pass@primusneo.com/'), undefined);
  assert.equal(safePortableHref('https://primusneo.com/\nLocation:evil'), undefined);
  assert.equal(safePortableHref('mailto:'), undefined);
  assert.equal(safePortableHref('mailto://evil.example/x'), undefined);
  assert.equal(safePortableHref(`https://primusneo.com/${'a'.repeat(2040)}`), undefined);
  assert.equal(safePortableHref(null), undefined);
  assert.equal(safePortableHref('   '), undefined);
});

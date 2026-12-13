import test from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText, toParagraphs, excerpt, safeImageUrl, clampRating, formatDate, relativeDate, validateReview } from '../js/format.js';

const LIMITS = { nom: 60, avis: 500, avisMin: 10 };

test('htmlToText retire les balises et scripts', () => {
  assert.equal(htmlToText('<p>Bonjour <b>Léo</b></p>'), 'Bonjour Léo');
  assert.equal(htmlToText('a<script>alert(1)</script>b'), 'ab');
  assert.equal(htmlToText('<img src=x onerror=alert(1)>ok'), 'ok');
  assert.equal(htmlToText(null), '');
});

test('htmlToText décode les entités courantes sans réinterpréter le HTML', () => {
  assert.equal(htmlToText('Jus &amp; yaourt'), 'Jus & yaourt');
  // Une entité encodée ne doit jamais redevenir une balise exploitable par innerHTML (on utilise textContent).
  assert.equal(htmlToText('&lt;b&gt;'), '<b>');
});

test('toParagraphs sépare sur les blocs', () => {
  assert.deepEqual(toParagraphs('<p>Un</p><p>Deux</p>'), ['Un', 'Deux']);
  assert.deepEqual(toParagraphs('Un\n\nDeux\n\n\n\nTrois'), ['Un', 'Deux', 'Trois']);
  assert.deepEqual(toParagraphs(''), []);
});

test('excerpt coupe sur un mot et ajoute …', () => {
  assert.equal(excerpt('court'), 'court');
  const long = 'mot '.repeat(100);
  const e = excerpt(long, 50);
  assert.ok(e.endsWith('…') && e.length <= 51);
  assert.ok(!e.slice(0, -1).endsWith(' '));
});

test('safeImageUrl refuse tout sauf https', () => {
  assert.equal(safeImageUrl('https://exemple.com/a.jpg'), 'https://exemple.com/a.jpg');
  for (const bad of ['javascript:alert(1)', 'http://exemple.com/a.jpg', 'data:image/png;base64,AAAA', '', null, undefined, 'pas une url'])
    assert.equal(safeImageUrl(bad), null, String(bad));
});

test('clampRating', () => {
  assert.equal(clampRating(5), 5);
  assert.equal(clampRating('4'), 4);
  assert.equal(clampRating(99), 5);
  assert.equal(clampRating(-3), 0);
  assert.equal(clampRating('abc'), 0);
  assert.equal(clampRating(undefined), 0);
});

test('dates', () => {
  assert.equal(formatDate('pas une date'), '');
  assert.match(formatDate('2026-03-05T10:00:00Z'), /2026/);
  const now = Date.parse('2026-06-15T12:00:00Z');
  assert.equal(relativeDate('2026-06-15T01:00:00Z', now), "Aujourd'hui");
  assert.equal(relativeDate('2026-06-14T01:00:00Z', now), 'Hier');
  assert.equal(relativeDate('2026-06-11T12:00:00Z', now), 'Il y a 4 jours');
  assert.equal(relativeDate('2026-06-01T12:00:00Z', now), 'Il y a 2 semaines');
  assert.match(relativeDate('2025-01-01T12:00:00Z', now), /2025/);
  assert.equal(relativeDate('nope', now), '');
});

test('validateReview : cas valides et invalides', () => {
  const ok = validateReview({ nom: ' Marie ', avis: 'Très bon jus, je recommande !', note: '5' }, LIMITS);
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.values, { nom: 'Marie', avis: 'Très bon jus, je recommande !', note: 5 });

  const bad = validateReview({ nom: '', avis: 'court', note: '' }, LIMITS);
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['avis', 'nom', 'note']);

  assert.ok(validateReview({ nom: 'x'.repeat(61), avis: 'assez long ici', note: 3 }, LIMITS).errors.nom);
  assert.ok(validateReview({ nom: 'A', avis: 'x'.repeat(501), note: 3 }, LIMITS).errors.avis);
  assert.ok(validateReview({ nom: 'A', avis: 'assez long ici', note: 9 }, LIMITS).ok, 'note > 5 ramenée à 5');
});

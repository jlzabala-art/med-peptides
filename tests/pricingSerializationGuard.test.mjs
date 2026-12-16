import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { serializeFirestoreData } from '../src/lib/serializeFirestore.js';

const ROOT = process.cwd();

class FakeTimestamp {
  constructor(seconds, nanoseconds) {
    this._seconds = seconds;
    this._nanoseconds = nanoseconds;
  }
  toDate() {
    return new Date(this._seconds * 1000 + Math.round(this._nanoseconds / 1e6));
  }
}

test('serializeFirestoreData converts nested variant Timestamp instances to ISO strings', () => {
  const input = {
    id: 'colway-test',
    createdAt: new FakeTimestamp(1776000000, 449000000),
    variants: [
      {
        id: 'var-1',
        price_usd: 29,
        createdAt: new FakeTimestamp(1776000000, 449000000),
        updatedAt: { _seconds: 1776000100, _nanoseconds: 0 },
      },
    ],
    pricing: {
      updatedAt: new FakeTimestamp(1776000200, 0),
    },
  };

  const out = serializeFirestoreData(input);
  assert.equal(typeof out.createdAt, 'string');
  assert.equal(typeof out.variants[0].createdAt, 'string');
  assert.equal(typeof out.variants[0].updatedAt, 'string');
  assert.equal(typeof out.pricing.updatedAt, 'string');
  assert.equal(Object.getPrototypeOf(out.variants[0]), Object.prototype);
});

test('Server Actions & public SSR pages serialize Firestore documents before RSC prop transfer', () => {
  const guardedFiles = [
    'src/actions/pricingActions.js',
    'src/actions/pricesActions.js',
    'src/app/b2b/[id]/page.jsx',
    'src/app/shared/protocol/[id]/page.jsx',
    'src/app/pricing/telstar-freeze-dryers/page.jsx',
    'src/app/proto/page.jsx',
    'src/app/proto/[slug]/page.jsx',
  ];

  for (const relPath of guardedFiles) {
    const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    assert.match(
      src,
      /serializeFirestoreData|serializeDoc/,
      `${relPath} must use serializeFirestoreData or serializeDoc before returning Firestore docs to Client Components`
    );
  }
});

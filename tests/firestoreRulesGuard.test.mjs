import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RULES_PATH = path.join(process.cwd(), 'firestore.rules');

test('firestore.rules enforces rules_version 2 and forbids open global read/write', () => {
  assert.ok(fs.existsSync(RULES_PATH), 'firestore.rules must exist');
  const src = fs.readFileSync(RULES_PATH, 'utf8');

  assert.ok(src.includes("rules_version = '2'"), 'Must use Firestore rules_version = 2');
  assert.equal(
    /allow\s+read\s*,\s*write\s*:\s*if\s+true\s*;/.test(src),
    false,
    'firestore.rules must NEVER allow global read, write: if true'
  );
  assert.equal(
    /allow\s+write\s*:\s*if\s+true\s*;/.test(src),
    false,
    'firestore.rules must NEVER allow unguarded write: if true'
  );
  assert.ok(
    src.includes('request.auth != null'),
    'firestore.rules must enforce authentication checks'
  );
});

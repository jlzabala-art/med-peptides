import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('Legacy Modal.jsx is migrated to @radix-ui/react-dialog without inline <style>', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/ui/Modal.jsx'), 'utf8');
  assert.ok(src.includes('@radix-ui/react-dialog'), 'Modal.jsx must use @radix-ui/react-dialog');
  assert.equal(src.includes('<style>'), false, 'Modal.jsx must not contain inline <style>');
});

test('Legacy Tabs.jsx desktop bar uses @radix-ui/react-tabs while keeping mobile select', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/ui/Tabs.jsx'), 'utf8');
  assert.ok(src.includes('@radix-ui/react-tabs'), 'Tabs.jsx must use @radix-ui/react-tabs');
  assert.ok(src.includes('useMobileSelect'), 'Tabs.jsx must preserve mobile <select> (Rule #23)');
});

test('RawApiDatasheetView integrates PeptideStructureViewer and audit doc exists', () => {
  const rawSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/product/layouts/RawApiDatasheetView.jsx'),
    'utf8'
  );
  assert.ok(rawSrc.includes('PeptideStructureViewer'));
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/LEGACY_REPO_MIGRATION_AUDIT.md')));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('Material 3 / GCP token stylesheet is generated and contains required tokens', () => {
  const tokensPath = path.join(ROOT, 'src/styles/gcp-m3-tokens.css');
  assert.ok(fs.existsSync(tokensPath), 'src/styles/gcp-m3-tokens.css must exist');
  const css = fs.readFileSync(tokensPath, 'utf8');
  for (const token of [
    '--m3-primary:',
    '--m3-on-surface:',
    '--m3-surface-container-low:',
    '--gcp-focus-ring:',
    '--gcp-hairline:',
    '--gcp-elevation-2:',
  ]) {
    assert.ok(css.includes(token), `Missing expected CSS token: ${token}`);
  }
});

test('Owned GCP primitive modules and barrel exports exist', () => {
  const primitivesDir = path.join(ROOT, 'src/components/ui/primitives');
  const expectedFiles = [
    'GcpDialog.jsx',
    'GcpAlertDialog.jsx',
    'GcpDropdownMenu.jsx',
    'GcpPopover.jsx',
    'GcpTooltip.jsx',
    'GcpTabs.jsx',
    'GcpCommandPalette.jsx',
    'index.js',
  ];

  for (const file of expectedFiles) {
    const filePath = path.join(primitivesDir, file);
    assert.ok(fs.existsSync(filePath), `Missing primitive file: ${file}`);
  }

  const barrel = fs.readFileSync(path.join(primitivesDir, 'index.js'), 'utf8');
  for (const symbol of [
    'GcpDialog',
    'GcpCriticalConfirmDialog',
    'GcpDropdownMenu',
    'GcpPopover',
    'GcpTooltip',
    'GcpTabs',
    'GcpCommandPalette',
  ]) {
    assert.ok(barrel.includes(symbol), `Missing barrel export: ${symbol}`);
  }
});

test('GcpSideDrawer uses @radix-ui/react-dialog while preserving canonical .gcp-drawer-* classes', () => {
  const drawerPath = path.join(ROOT, 'src/components/ui/GcpSideDrawer.jsx');
  const src = fs.readFileSync(drawerPath, 'utf8');
  assert.ok(src.includes("@radix-ui/react-dialog"), 'GcpSideDrawer must use @radix-ui/react-dialog');
  assert.ok(src.includes('gcp-drawer-backdrop'), 'GcpSideDrawer must preserve .gcp-drawer-backdrop');
  assert.ok(src.includes('gcp-drawer-panel'), 'GcpSideDrawer must preserve .gcp-drawer-panel');
});

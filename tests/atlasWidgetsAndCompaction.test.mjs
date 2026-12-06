import test from 'node:test';
import assert from 'node:assert/strict';
import { extractAtlasWidgets, computeU100Dose } from '../src/lib/ai/atlasWidgetProtocol.js';
import { sanitizeConversationMemory, buildMemoryInstruction } from '../src/lib/ai/atlasContextCompaction.js';

test('extractAtlasWidgets parses valid dose_calculator and strips block from text', () => {
  const input = `Use 2 mL BAC water.\n\`\`\`atlas-widget
{"type":"dose_calculator","compound":"BPC-157","vialMg":5,"bacWaterMl":2,"doseMcg":250,"device":"syringe"}
\`\`\``;
  const res = extractAtlasWidgets(input);
  assert.equal(res.text, 'Use 2 mL BAC water.');
  assert.equal(res.widgets.length, 1);
  assert.deepEqual(res.widgets[0], {
    type: 'dose_calculator',
    compound: 'BPC-157',
    vialMg: 5,
    bacWaterMl: 2,
    doseMcg: 250,
    device: 'syringe',
  });
});

test('extractAtlasWidgets rejects unsafe hrefs and malformed blocks cleanly', () => {
  const input = `Comparison:\n\`\`\`atlas-widget
{"type":"protocol_compare","title":"Options","options":[{"name":"A","href":"/admin/secret"},{"name":"B","href":"/proto/bpc-157"}]}
\`\`\`
\`\`\`atlas-widget
{not valid json
\`\`\``;
  const res = extractAtlasWidgets(input);
  assert.equal(res.widgets.length, 1);
  assert.equal(res.widgets[0].options[0].href, '');
  assert.equal(res.widgets[0].options[1].href, '/proto/bpc-157');
});

test('computeU100Dose calculates concentration, U-100 units, clicks, and vial yield', () => {
  const r = computeU100Dose({ vialMg: 5, bacWaterMl: 2, doseMcg: 250 });
  assert.equal(r.concentrationMgPerMl, 2.5);
  assert.equal(r.volumeMl, 0.1);
  assert.equal(r.units, 10);
  assert.equal(r.clicks, 10);
  assert.equal(r.dosesPerVial, 20);
});

test('sanitizeConversationMemory and buildMemoryInstruction retain key constraints safely', () => {
  assert.equal(sanitizeConversationMemory({}), null);
  const mem = sanitizeConversationMemory({
    goal: '  Tendon recovery  ',
    contraindications: ['No GH secretagogues', 'Active oncology history'],
    foldedTurns: 6,
  });
  assert.equal(mem.goal, 'Tendon recovery');
  assert.equal(mem.contraindications, 'No GH secretagogues; Active oncology history');
  const instruction = buildMemoryInstruction(mem);
  assert.match(instruction, /CONVERSATION MEMORY — compacted from 6/);
  assert.match(instruction, /No GH secretagogues; Active oncology history/);
});

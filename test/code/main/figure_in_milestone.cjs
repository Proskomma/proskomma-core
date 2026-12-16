const test = require('tape');

const { pkWithDoc } = require('../../lib/load.cjs');

const query = '{ documents { mainSequence { blocks { items { type subType payload } } } } }';

const simplified = block => block.items
  .filter(i => !(i.type === 'token' && i.payload.trim() === ''))
  .filter(i => !i.payload.startsWith('chapter/'))
  .map(i => (i.type === 'scope' ? `${i.subType} ${i.payload}` : i.payload));

// Imports the fixture inside the test so a parser exception fails this test
// with its real message instead of crashing the whole tape run.
const importFixture = (t, fixturePath) => {
  try {
    return pkWithDoc(fixturePath, { lang: 'eng', abbr: 'glo' })[0];
  } catch (err) {
    t.fail(`import of ${fixturePath} threw: ${err.message}`);
    return null;
  }
};

const getBlocks = async (t, pk) => {
  const result = await pk.gqlQuery(query);
  t.equal(result.errors, undefined, 'query returns no errors');
  return result.data.documents[0].mainSequence.blocks.map(simplified);
};

test('Milestone end stays in the block of its start when a figure is inside (Figure in Milestone)', async t => {
  const pk = importFixture(t, '../test_data/usfm/figure_in_milestone.usfm');
  if (!pk) {
    t.end();
    return;
  }
  const blocks = await getBlocks(t, pk);
  const milestoneBlock = blocks.find(b => b.includes('start milestone/zaudioc'));
  t.ok(milestoneBlock, 'milestone start is in a block');
  t.ok(
    milestoneBlock && milestoneBlock.includes('end milestone/zaudioc'),
    'milestone end is in the same block',
  );
  t.end();
});

test('Figure inside a footnote does not break the import (Figure in Footnote)', async t => {
  const pk = importFixture(t, '../test_data/usfm/figure_in_footnote.usfm');
  if (!pk) {
    t.end();
    return;
  }
  const blocks = await getBlocks(t, pk);
  const payloads = blocks.flat();
  // Text after the footnote closes belongs to the main sequence.
  t.ok(payloads.includes('after'), 'text after the footnote is in the main sequence');
  t.ok(payloads.includes('verse'), 'text after the footnote is in the main sequence (2)');
  // Footnote content must not leak into the main sequence.
  t.notOk(payloads.includes('note'), 'footnote text is not in the main sequence');
  t.notOk(payloads.includes('more'), 'text inside the figure-containing footnote is not in the main sequence');
  t.end();
});

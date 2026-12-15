const test = require('tape');

const { pkWithDoc } = require('../../lib/load.cjs');

const testGroup = 'Figure in Milestone';

const pk = pkWithDoc('../test_data/usfm/figure_in_milestone.usfm', {
  lang: 'eng',
  abbr: 'glo',
})[0];

const query = '{ documents { mainSequence { blocks { items { type subType payload } } } } }';

const simplified = block => block.items
  .filter(i => !(i.type === 'token' && i.payload.trim() === ''))
  .filter(i => !i.payload.startsWith('chapter/'))
  .map(i => (i.type === 'scope' ? `${i.subType} ${i.payload}` : i.payload));

const getBlocks = async t => {
  const result = await pk.gqlQuery(query);
  t.equal(result.errors, undefined);
  return result.data.documents[0].mainSequence.blocks.map(simplified);
};

test(
  `Milestone end stays in the block of its start when a figure is inside (${testGroup})`,
  async function (t) {
    try {
      t.plan(3);
      const blocks = await getBlocks(t);
      const milestoneBlock = blocks.find(b => b.includes('start milestone/zaudioc'));
      t.ok(milestoneBlock, 'milestone start is in a block');
      t.ok(milestoneBlock.includes('end milestone/zaudioc'), 'milestone end is in the same block');
    } catch (err) {
      console.log(err);
    }
  },
);

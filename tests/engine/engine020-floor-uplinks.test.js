'use strict';

// NWP-ENGINE-020: one uplink path per floor. On a multi-floor site each floor's first access switch
// (the lead switch) carries the floor's uplinks to the core, and the other switches on the floor
// cascade to the lead over one copper link each. A single floor is unchanged.
// All catalog rows and prices are made up.

const test = require('node:test');
const assert = require('node:assert/strict');
const { createCtx } = require('../../src/types/engine/ctx.js');
const {
  getMinimumCascadedSwitchQuantity,
  selectCoreSwitch,
} = require('../../src/types/engine/devices/switches.js');
const { countUplinkLinks } = require('../../src/types/engine/devices/optics.js');
const { run, switchSku, gateway, accessPoint, itemsOf, flagsOf } = require('./helpers/nwp019-fixtures.js');

// ---------- AC1: floor sizing with cascade ports ----------

const sw = (copper, extra = {}) => switchSku(`SW${copper}`, 9000, 1, copper, extra);
const minimum = (row, fields) => getMinimumCascadedSwitchQuantity({
  switchSku: row,
  requiredPorts: 0,
  requiredPoePorts: 0,
  requiredPoeBudgetW: 0,
  requiredPoeStandard: 'at',
  requiredUplinks: 1,
  ...fields,
});

test('AC1: one unit keeps all its copper ports; each extra unit costs two cascade ports', () => {
  const row = sw(24);
  assert.equal(minimum(row, { requiredPorts: 24 }), 1);
  // 2 units: 23 + 23 = 46.
  assert.equal(minimum(row, { requiredPorts: 46 }), 2);
  // 3 units: 22 + 23 + 23 = 68.
  assert.equal(minimum(row, { requiredPorts: 47 }), 3);
  assert.equal(minimum(row, { requiredPorts: 68 }), 3);
  assert.equal(minimum(row, { requiredPorts: 69 }), 4);
});

test('AC1: PoE capacity per unit is limited by the copper ports left after cascading', () => {
  const row = sw(8, { poe_ports: 8, poe_budget_w: 1000 });
  assert.equal(minimum(row, { requiredPorts: 8, requiredPoePorts: 8 }), 1);
  // 2 units: 7 + 7 = 14 PoE ports, so 15 needs a third unit (6 + 7 + 7 = 20).
  assert.equal(minimum(row, { requiredPorts: 14, requiredPoePorts: 14 }), 2);
  assert.equal(minimum(row, { requiredPorts: 15, requiredPoePorts: 15 }), 3);
});

test('AC1: the PoE budget still adds up across units', () => {
  const row = sw(24, { poe_budget_w: 100 });
  assert.equal(minimum(row, { requiredPoeBudgetW: 250 }), 3);
});

test('AC1: the model must have SFP ports for the floor uplinks, or it does not qualify', () => {
  assert.equal(minimum(sw(24, { sfp_ports: 1 }), { requiredPorts: 10, requiredUplinks: 2 }), null);
  assert.equal(minimum(sw(24, { sfp_ports: 2 }), { requiredPorts: 10, requiredUplinks: 2 }), 1);
  assert.equal(minimum(sw(24, { sfp_ports: 0 }), { requiredPorts: 10, requiredUplinks: 0 }), 1);
});

test('AC1: a floor that would need more than 64 units, or a unit with too few ports to cascade, does not qualify', () => {
  assert.equal(minimum(sw(4), { requiredPorts: 1000 }), null);
  // A one-port switch has no port left once it gives one to the cascade.
  assert.equal(minimum(sw(1), { requiredPorts: 2 }), null);
});

// ---------- AC2: core sized per floor ----------

const core = (copper, sfp) => ({
  sku: `CORE-${copper}-${sfp}`, vendor: 'Test Vendor', category: 'switch', status: 'ACTIVE', price: 10000,
  line_rank: 1, copper_ports: copper, sfp_ports: sfp, port_count: copper + sfp,
});
const pickCore = (row, { floors = [4, 4, 4], uplinks = 1, coreQty = 1, backbone = 'fiber' } = {}) =>
  selectCoreSwitch({
    catalog: [row],
    vendor: 'Test Vendor',
    requirements: { backbone },
    plan: 'CE',
    ctx: createCtx(),
    accessSwitches: floors.map((qty, index) => ({ floor: index + 1, qty })),
    uplinksPerFloor: uplinks,
    coreSwitchQuantity: coreQty,
  });

test('AC2: three floors of four switches need three core SFP ports, not twelve', () => {
  assert.equal(pickCore(core(1, 3)).ok, true);
  const short = pickCore(core(1, 2));
  assert.equal(short.ok, false);
  assert.match(short.unmet.reason, /3 floor uplinks per core switch/);
});

test('AC2: an all-SFP core still needs one spare SFP port for the gateway link', () => {
  assert.equal(pickCore(core(0, 4)).ok, true);
  assert.equal(pickCore(core(0, 3)).ok, false);
});

test('AC2: a copper backbone needs one copper port per floor plus the gateway link', () => {
  assert.equal(pickCore(core(4, 0), { backbone: 'copper' }).ok, true);
  assert.equal(pickCore(core(3, 8), { backbone: 'copper' }).ok, false);
});

test('AC2: a floor with no access switch adds no uplink', () => {
  assert.equal(pickCore(core(1, 2), { floors: [4, 0, 4] }).ok, true);
});

test('AC2: the legacy uplinksPerSwitch argument is still accepted as the per-floor count', () => {
  const result = selectCoreSwitch({
    catalog: [core(1, 3)], vendor: 'Test Vendor', requirements: { backbone: 'fiber' }, plan: 'CE',
    ctx: createCtx(), accessSwitches: [{ qty: 4 }, { qty: 4 }, { qty: 4 }], uplinksPerSwitch: 1,
    coreSwitchQuantity: 1,
  });
  assert.equal(result.ok, true);
});

// ---------- AC3: redundancy ----------

test('AC3: with redundancy, two uplinks per floor are split across the core pair', () => {
  // 3 floors x 2 uplinks / 2 cores = 3 SFP ports per core.
  assert.equal(pickCore(core(1, 3), { uplinks: 2, coreQty: 2 }).ok, true);
  assert.equal(pickCore(core(1, 2), { uplinks: 2, coreQty: 2 }).ok, false);
});

// ---------- AC4: optics per floor ----------

test('AC4: optics count one link per floor uplink, whatever the number of switches on the floor', () => {
  assert.equal(countUplinkLinks({ accessSwitches: [
    { qty: 4, uplinksPerFloor: 1 }, { qty: 2, uplinksPerFloor: 1 },
  ] }), 2);
  assert.equal(countUplinkLinks({ accessSwitches: [
    { qty: 4, uplinksPerFloor: 2 }, { qty: 2, uplinksPerFloor: 2 },
  ] }), 4);
  assert.equal(countUplinkLinks({ accessSwitches: [{ qty: 0, uplinksPerFloor: 1 }] }), null);
  assert.equal(countUplinkLinks({ accessSwitches: [{ qty: 3, uplinksPerFloor: 0 }] }), null);
});

test('AC4: a result from before ENGINE-020 (uplinksPerSwitch only) is still counted per switch', () => {
  assert.equal(countUplinkLinks({ accessSwitches: [{ qty: 3, uplinksPerSwitch: 1 }] }), 3);
});

// ---------- End to end: plan items, optics and topology ----------

const threeFloorsManyPcs = (config) => {
  config.physicalSpace.numberOfFloors = 3;
  config.devices.wiredComputers = 150;
};
const redundant = (config) => {
  threeFloorsManyPcs(config);
  config.internet.downtimeImpact = 'every_minute_matters';
};

const layerOf = (plan) => new Map(plan.topology.nodes.map((node) => [node.id, node.layer]));
const accessIds = (plan) => plan.topology.nodes
  .filter((node) => node.role === 'switch' && node.layer === 'access').map((node) => node.id);
const floorOf = (plan, id) => plan.topology.nodes.find((node) => node.id === id).placements[0].floorLabel;

// Splits the access units into floors, in plan order, using the item quantities.
function floorsOf(plan) {
  const ids = accessIds(plan);
  let offset = 0;
  return itemsOf(plan, 'switch').slice(1).map((item) => {
    const unitIds = ids.slice(offset, offset + item.qty);
    offset += item.qty;
    return { item, lead: unitIds[0], members: unitIds.slice(1) };
  });
}

test('AC1/AC5: access items carry the floor uplinks and the cascade links', () => {
  const { ce, hp } = run(threeFloorsManyPcs);
  for (const plan of [ce, hp]) {
    const floors = itemsOf(plan, 'switch').slice(1);
    assert.equal(floors.length, 3);
    floors.forEach((item) => {
      assert.ok(item.qty > 1, 'fixture should need more than one switch per floor');
      assert.equal(item.uplinksPerFloor, 1);
      assert.equal(item.cascadeLinks, item.qty - 1);
    });
  }
});

test('AC2/AC6: a vendor whose largest switch has 4 SFP ports now completes a three-floor site', () => {
  // 9 access switches would have needed 9 core SFP ports under the per-switch rule; 3 floors need 3.
  const { ce, hp } = run(threeFloorsManyPcs);
  for (const plan of [ce, hp]) {
    assert.equal(plan.complete, true, JSON.stringify(plan.unmet));
    const units = itemsOf(plan, 'switch').slice(1).reduce((total, item) => total + item.qty, 0);
    assert.ok(units > 4, 'fixture should have more access switches than core SFP ports');
    assert.equal(itemsOf(plan, 'switch')[0].sku, 'SW24');
  }
});

test('AC4: plan optics match the floor uplinks and the fiber edges in the topology', () => {
  const { ce } = run(threeFloorsManyPcs);
  assert.equal(ce.optics.links, 3);
  assert.equal(ce.optics.modules, 6);
  const layers = layerOf(ce);
  const fiber = ce.topology.edges.filter((edge) => edge.medium === 'fiber' && layers.get(edge.target) === 'access');
  assert.equal(fiber.length, ce.optics.links);
});

test('AC5: the core links only to each floor lead; other switches cascade to their own lead over copper', () => {
  const { ce } = run(threeFloorsManyPcs);
  const layers = layerOf(ce);
  for (const { lead, members } of floorsOf(ce)) {
    const intoLead = ce.topology.edges.filter((edge) => edge.target === lead);
    assert.deepEqual(intoLead.map((edge) => [layers.get(edge.source), edge.type, edge.medium]),
      [['core', 'uplink', 'fiber']]);
    for (const member of members) {
      const into = ce.topology.edges.filter((edge) => edge.target === member);
      assert.deepEqual(into.map((edge) => [edge.source, edge.type, edge.medium]), [[lead, 'cascade', 'copper']]);
      assert.equal(floorOf(ce, member), floorOf(ce, lead), 'a member cascades to the lead on its own floor');
    }
  }
  const cascades = ce.topology.edges.filter((edge) => edge.type === 'cascade');
  const expected = itemsOf(ce, 'switch').slice(1).reduce((total, item) => total + item.cascadeLinks, 0);
  assert.equal(cascades.length, expected);
});

test('AC5: devices attached to a lead or member stay within the ports left after uplinks and cascades', () => {
  const { ce } = run(threeFloorsManyPcs);
  assert.equal(flagsOf(ce, 'TOPOLOGY_ATTACHMENT_OVERFLOW').length, 0);
  const attached = (id) => ce.topology.edges
    .filter((edge) => edge.source === id && ['poe', 'access'].includes(edge.type))
    .reduce((total, edge) => total + (edge.count ?? 1), 0);
  // SW24: 24 copper + 4 SFP ports. A lead gives 1 uplink and (n - 1) cascade ports; a member gives 1.
  for (const { item, lead, members } of floorsOf(ce)) {
    assert.ok(attached(lead) <= 28 - 1 - (item.qty - 1), `lead ${lead} over capacity`);
    members.forEach((member) => assert.ok(attached(member) <= 28 - 1, `member ${member} over capacity`));
  }
});

test('AC3: with redundancy the lead switch has an uplink to each core; members keep one cascade link', () => {
  const { ce } = run(redundant);
  const cores = ce.topology.nodes.filter((node) => node.role === 'switch' && node.layer === 'core');
  assert.equal(cores.length, 2);
  assert.equal(ce.optics.links, 6);
  for (const { item, lead, members } of floorsOf(ce)) {
    assert.equal(item.uplinksPerFloor, 2);
    const sources = ce.topology.edges.filter((edge) => edge.target === lead && edge.type === 'uplink')
      .map((edge) => edge.source).sort();
    assert.deepEqual(sources, cores.map((node) => node.id).sort());
    members.forEach((member) => {
      const into = ce.topology.edges.filter((edge) => edge.target === member);
      assert.deepEqual(into.map((edge) => edge.type), ['cascade']);
    });
  }
  assert.equal(flagsOf(ce, 'EDGE_DEVICES_SINGLE_HOMED').length, 1);
});

test('AC7: a single floor is unchanged: no core, no cascade, no floor uplinks', () => {
  const { ce, hp } = run((config) => { config.devices.wiredComputers = 60; });
  for (const plan of [ce, hp]) {
    const switches = itemsOf(plan, 'switch');
    assert.equal(switches.length, 1);
    assert.equal(switches[0].uplinksPerFloor, 0);
    assert.equal(switches[0].cascadeLinks, 0);
    assert.equal(plan.topology.edges.filter((edge) => edge.type === 'cascade').length, 0);
    assert.equal(plan.optics, null, 'a single floor on new copper cabling has no fiber uplinks');
  }
});

test('AC7: a single floor keeps one copper port per unit for its gateway link (no cascade sizing)', () => {
  // 24 ports on 24-port units: one port is kept back on each unit, so one unit (23) is not enough.
  // Cascade sizing would have accepted one unit, since a lone unit gives no cascade port.
  const catalog = [gateway('GW1', 5000, 1), accessPoint('AP1', 4000, 1), switchSku('SW24', 9000, 1, 24)];
  const { ce, requirements } = run((config) => {
    config.devices.wiredComputers = 24;
    config.devices.wifiDevices = 0;
  }, catalog);
  assert.equal(requirements.edgePorts, 24);
  const [item] = itemsOf(ce, 'switch');
  assert.equal(item.qty, 2);
  assert.equal(item.cascadeLinks, 0);
});

test('AC5: node and edge ids are stable between runs', () => {
  const ids = () => {
    const { topology } = run(threeFloorsManyPcs).ce;
    return [...topology.nodes, ...topology.edges].map((entry) => entry.id);
  };
  assert.deepEqual(ids(), ids());
});

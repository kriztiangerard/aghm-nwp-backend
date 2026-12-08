'use strict';

// When a gateway has no published routing throughput, its published IDS/IPS throughput is used as a
// minimum for the routing throughput check. The catalog row is not changed, and the plan records it.

const test = require('node:test');
const assert = require('node:assert/strict');

const { selectGateway } = require('../../src/types/engine/devices/gateway.js');
const { createCtx } = require('../../src/types/engine/ctx.js');

function makeGateway(overrides = {}) {
  return {
    sku: 'GW-1',
    vendor: 'TestVendor',
    category: 'gateway',
    line: 'Test',
    line_rank: 1,
    status: 'ACTIVE',
    price: 100,
    currency: 'PHP',
    site_to_site_vpn: true,
    max_vpn_tunnels: 2,
    dual_wan: true,
    ...overrides,
  };
}

function select(catalog, requirements = {}, plan = 'cost_efficient') {
  const ctx = createCtx();
  const result = selectGateway({
    catalog,
    vendor: 'TestVendor',
    requirements: {
      securityTier: 'standard',
      throughputMetric: 'routing_throughput',
      requiredMbps: 500,
      vpnTunnelsNeeded: { CE: 0, HP: 0 },
      ...requirements,
    },
    plan,
    ctx,
  });
  return { result, ctx };
}

const throughputNotes = (ctx) => ctx.ledger.filter((entry) => entry.field === 'gatewayRoutingThroughput');

test('a gateway with only an IDS/IPS throughput that meets the speed qualifies, and the plan says so', () => {
  const catalog = [
    makeGateway({ sku: 'GW-IDPS-ONLY', price: 100, routing_throughput_mbps: null, idps_throughput_mbps: 800 }),
    makeGateway({ sku: 'GW-ROUTING', price: 300, routing_throughput_mbps: 2000 }),
  ];
  const { result, ctx } = select(catalog);

  assert.equal(result.ok, true);
  assert.equal(result.sku.sku, 'GW-IDPS-ONLY');
  const notes = throughputNotes(ctx);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].valueUsed, '800 Mbps (IDS/IPS figure)');
  assert.match(notes[0].reason, /GW-IDPS-ONLY has no published routing throughput/);
  assert.match(notes[0].reason, /800 Mbps/);
  assert.match(notes[0].reason, /required 500 Mbps/);
  assert.equal(ctx.flags.some((flag) => flag.code === 'GATEWAY_THROUGHPUT_UNKNOWN'), false);
});

test('the catalog row is not changed', () => {
  const gateway = makeGateway({ routing_throughput_mbps: null, idps_throughput_mbps: 800 });
  const { result } = select([gateway]);

  assert.equal(result.ok, true);
  assert.equal(gateway.routing_throughput_mbps, null);
  assert.equal(result.sku.routing_throughput_mbps, null);
});

test('a published routing throughput is always used first', () => {
  // Routing 400 fails 500 Mbps, even though the IDS/IPS figure would pass.
  const catalog = [
    makeGateway({ sku: 'GW-SLOW', price: 100, routing_throughput_mbps: 400, idps_throughput_mbps: 900 }),
    makeGateway({ sku: 'GW-FAST', price: 300, routing_throughput_mbps: 1000 }),
  ];
  const { result, ctx } = select(catalog);

  assert.equal(result.sku.sku, 'GW-FAST');
  assert.equal(throughputNotes(ctx).length, 0);
});

test('an IDS/IPS throughput below the required speed does not qualify', () => {
  const catalog = [
    makeGateway({ sku: 'GW-IDPS-LOW', price: 100, routing_throughput_mbps: null, idps_throughput_mbps: 300 }),
    makeGateway({ sku: 'GW-ROUTING', price: 300, routing_throughput_mbps: 600 }),
  ];
  const { result, ctx } = select(catalog);

  assert.equal(result.sku.sku, 'GW-ROUTING');
  assert.equal(throughputNotes(ctx).length, 0);
});

test('with neither figure published, the gateway is still skipped and flagged as unknown', () => {
  const { result, ctx } = select([
    makeGateway({ routing_throughput_mbps: null, idps_throughput_mbps: null }),
  ]);

  assert.equal(result.ok, false);
  assert.ok(ctx.flags.some((flag) => flag.code === 'GATEWAY_THROUGHPUT_UNKNOWN'));
  assert.equal(throughputNotes(ctx).length, 0);
});

test('a zero IDS/IPS throughput is not used as a substitute', () => {
  const { result } = select([makeGateway({ routing_throughput_mbps: null, idps_throughput_mbps: 0 })], {
    requiredMbps: 0,
  });

  // 0 Mbps would pass a 0 Mbps need only with a real figure; a zero IDS/IPS value is not one.
  assert.equal(result.ok, false);
});

test('with no stated speed, nothing is checked and nothing is noted', () => {
  const { result, ctx } = select(
    [makeGateway({ routing_throughput_mbps: null, idps_throughput_mbps: 800 })],
    { requiredMbps: undefined },
  );

  assert.equal(result.ok, true);
  assert.equal(throughputNotes(ctx).length, 0);
});

test('an HA pair judged on IDS/IPS throughput gets one note', () => {
  const { result, ctx } = select(
    [makeGateway({ routing_throughput_mbps: null, idps_throughput_mbps: 800, ha_capability: true })],
    { redundancy: 'required' },
    'high_performance',
  );

  assert.equal(result.ok, true);
  assert.equal(result.qty, 2);
  assert.equal(throughputNotes(ctx).length, 1);
});

test('the IDS/IPS check for advanced security is unchanged', () => {
  // Advanced security checks IDS/IPS throughput itself; routing throughput plays no part.
  const { result, ctx } = select(
    [makeGateway({ routing_throughput_mbps: null, idps_throughput_mbps: 800 })],
    { securityTier: 'advanced', throughputMetric: 'idps_throughput', idpsRequired: true },
  );

  assert.equal(result.ok, true);
  assert.equal(result.securityUnmet, undefined);
  assert.equal(throughputNotes(ctx).length, 0);
});

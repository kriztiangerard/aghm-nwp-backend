'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const routers = require('../../db/catalog/reyee/reyee-routers.json');

const {
  flatRowToCatalogSku
} = require('../../src/types/engine/catalog-mapping.js');

const device = routers.find(
  row => row.sku === 'RG-EG305GH-P-E'
);

test('R3-B: Reyee gateway uses a valid simultaneous dual-WAN allocation', () => {
  assert.ok(device);

  const specs = device.gateway_router_specs;

  assert.equal(specs.wan_ports, 2);
  assert.equal(specs.lan_ports, 3);
  assert.equal(specs.wan_ports + specs.lan_ports, 5);
});

test('R3-B: Reyee mapping preserves LAN capacity and dual WAN capability', () => {
  const mapped = flatRowToCatalogSku({
    sku: device.sku,
    vendor: 'Ruijie',
    category: 'gateway_router',
    ...device.gateway_router_specs
  }).sku;

  assert.equal(mapped.wan_ports, 2);
  assert.equal(mapped.copper_ports, 3);
  assert.equal(mapped.dual_wan, true);
  assert.equal(mapped.routing_throughput_mbps, 1500);
});

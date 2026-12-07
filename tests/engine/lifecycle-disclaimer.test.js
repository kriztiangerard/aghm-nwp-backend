'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { noCurrentModelUnmet } = require('../../src/types/engine/lifecycle.js');

test('R6: Cisco Business missing gateway includes a catalog disclaimer', () => {
  const result = noCurrentModelUnmet('gateway', 'Cisco Business');

  assert.equal(result.ok, false);
  assert.equal(result.unmet.category, 'gateway');
  assert.equal(result.unmet.vendor, 'Cisco Business');
  assert.match(result.unmet.reason, /As of December 2026/);
  assert.match(result.unmet.reason, /RV Series/);
  assert.match(result.unmet.reason, /gateway requirement therefore remains unmet/);
});

for (const category of ['switch', 'access_point']) {
  test(`R6: Cisco Business ${category} retains the generic message`, () => {
    const result = noCurrentModelUnmet(category, 'Cisco Business');
    assert.equal(result.unmet.reason,
      "No current model found in Cisco Business's catalog for this requirement");
  });
}

test('R6: other vendors retain the generic gateway message', () => {
  const result = noCurrentModelUnmet('gateway', 'TP-Link Omada');
  assert.equal(result.unmet.reason,
    "No current model found in TP-Link Omada's catalog for this requirement");
});

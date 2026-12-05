'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getPoeStandard,
  normalizeApSku
} = require('../../src/types/engine/devices/aps.js');

const cases = [
  ['Ordinary PoE', '802.3af PoE', 9, 'af'],
  ['PoE+', '802.3at PoE', 20, 'at'],
  ['PoE++', '802.3bt PoE', 29, 'bt3'],
  ['Dual standard low draw', '802.3af/at PoE', 9, 'af'],
  ['Dual standard exact limit', '802.3af/at PoE', 12.95, 'af'],
  ['Dual standard higher draw', '802.3af/at PoE', 18, 'at'],
  ['Dual standard full notation', '802.3af/802.3at PoE', 17, 'at'],
  ['Dual standard missing draw', '802.3af/at PoE', undefined, 'at'],
  ['EAP787 full functionality', '802.3bt/at PoE, 12V DC', 29, 'bt3'],
  ['Optional passthrough retained', 'PoE+; PoE++ required for PoE output', 21, 'bt3']
];

for (const [name, method, draw, expected] of cases) {
  test(`C3: ${name}`, () => {
    assert.equal(
      getPoeStandard({
        power_method: method,
        max_power_draw_w: draw
      }),
      expected
    );
  });
}

test('C3: Explicit catalog classification takes priority', () => {
  assert.equal(
    getPoeStandard({
      poe_standard: 'af',
      power_method: '802.3af/at PoE',
      max_power_draw_w: 18
    }),
    'af'
  );
});

test('C3: Corrected PoE class is carried into normalized AP data', () => {
  const ap = normalizeApSku({
    sku: 'C3-TEST-AP',
    vendor: 'Test Vendor',
    category: 'access_point',
    status: 'ACTIVE',
    power_method: '802.3af/at PoE',
    max_power_draw_w: 18
  }, 'Test Vendor');

  assert.equal(ap.poe_standard, 'at');
  assert.equal(ap.max_power_draw_w, 18);
});

test('C3: Nested AP specifications support dual-standard classification', () => {
  assert.equal(
    getPoeStandard({
      ap_specs: {
        power_method: '802.3af/at PoE',
        max_power_draw_w: 18
      }
    }),
    'at'
  );
});

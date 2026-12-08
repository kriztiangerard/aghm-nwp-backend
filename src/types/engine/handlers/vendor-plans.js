'use strict';
const { loadVendorCatalog } = require('../catalog-repository');
const { buildVendorPlansAssembled } = require('../orchestration');
const { pack } = require('./transport');

// The plans go back to the state machine compressed (transport.js): one vendor's plans can be 40 KB or more.
exports.handler = async ({ vendor, input, requirements, sharedLedger, now }) => {
  const { catalog } = await loadVendorCatalog({ vendor: vendor.name, now });
  return { plansGz: pack(buildVendorPlansAssembled({ vendor, input, requirements, catalog, sharedLedger })) };
};

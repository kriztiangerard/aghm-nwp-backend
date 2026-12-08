'use strict';
const { finishEngineResult } = require('../orchestration');
const { finalizeEngineResult } = require('../steps/assemble');
const { pack, unpack } = require('./transport');

// Plans arrive compressed from vendor-plans (transport.js); an uncompressed `plans` array is still accepted.
// The EngineResult is returned compressed, and entry.js unpacks it for the API response.
exports.handler = async ({ input, requirements, vendors, ctx, vendorResults }) => {
  const plans = vendorResults.flatMap((result) => (typeof result.plansGz === 'string' ? unpack(result.plansGz) : result.plans));
  const result = finishEngineResult({ input, requirements, vendors, plans, sharedCtx: ctx });
  return { resultGz: pack(finalizeEngineResult(result, new Date().toISOString())) };
};

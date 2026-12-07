
'use strict';

// Deployment & Vendor Constraint Processing (part 1)
// Track B · Algorithm Step 2.1-2.2
// Consumes: NormalizedInput
// Produces: Requirements: g, securityTier, idpsRequired, vlans, qos
// Rules: pure function (no I/O), constants from params.js, assumptions via ctx.

const params = require('../params.js');
const { addLedger } = require('../ctx.js');
const { validateRequirements } = require('../contracts.js');

// Same list as normalize.js and steps/limitations.js.
const POS_APPS = new Set(['live pos', 'pos payment', 'pos/payments']);

function usesPosApp(input) {
  return Array.isArray(input.apps) &&
    input.apps.some((app) => POS_APPS.has(String(app).trim().toLowerCase()));
}

function deriveNetworkRequirements(input, ctx) {
  const growth = input.growth || {};
  let g = 0;

  if (growth.expected) {
    const band = growth.band;
    const mappedGrowth = params.G_BY_BAND[band];

    if (Number.isFinite(mappedGrowth)) {
      g = mappedGrowth;
    } else {
      addLedger(
        ctx,
        'growth.band',
        0,
        'Growth was expected, but its band was unavailable; using 0 as a fallback.'
      );
    }
  }

  const vlans = ['Corporate'];

  if (input.guestWifi) vlans.push('Guest');
  if (input.sensitiveData) vlans.push('Restricted');
  if (input.voipPhones > 0) vlans.push('Voice');
  if (input.cameras > 0) vlans.push('Cameras_IoT');

  // Security tier (manuscript engine FR k: sensitive-data flag and stated regulation).
  // - POS ticked: advanced, and IDS/IPS is required (PCI DSS requirement 11.5.1 for card payments).
  // - Sensitive data "Yes": advanced, and IDS/IPS is recommended; a gateway without it is shown with a notice.
  // - Sensitive data "Not sure" without POS: standard. The Restricted VLAN above still applies.
  const usesPos = usesPosApp(input);
  const advanced = usesPos || (input.sensitiveData === true && input.sensitiveDataUnsure !== true);

  const requirements = {
    g,
    securityTier: advanced ? 'advanced' : 'standard',
    idpsRequired: usesPos,
    vlans,
    qos: input.voipPhones > 0,
  };

  validateRequirements(requirements);

  return requirements;
}

module.exports = { deriveNetworkRequirements };

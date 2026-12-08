'use strict';
// Gateway selection
// Algorithm Step 3.2
// Consumes: Requirements + select()
// Produces: SelectionResult (gateway)
// Rules: pure function (no I/O), constants from params.js, assumptions via ctx.

const { selectSku, filterByLifecycle, unmetResult } = require('../select.js');
const { addFlag, addLedger, createCtx } = require('../ctx.js');

const isPositiveNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;

// Routing throughput is checked against the required speed. When a gateway has no published routing
// throughput but has a published IDS/IPS throughput, the IDS/IPS figure is used instead. It is measured with
// deep inspection on, so the gateway routes at least that fast: a lower bound, never an overstatement.
// The catalog is not changed; the plan records the substitution as an assumption.
function throughputFor(sku, throughputField) {
  if (Number.isFinite(sku[throughputField])) {
    return { mbps: sku[throughputField], fromIdps: false };
  }
  if (throughputField === 'routing_throughput_mbps' && isPositiveNumber(sku.idps_throughput_mbps)) {
    return { mbps: sku.idps_throughput_mbps, fromIdps: true };
  }
  return { mbps: undefined, fromIdps: false };
}

// One selection pass. vpnTunnelsNeeded is 0 when VPN is not being required.
function selectGatewayPass({ catalog, vendor, requirements, plan, cePick, ctx, vpnTunnelsNeeded }) {

  const pool = catalog.filter(
    (sku) => sku.vendor === vendor && sku.category === 'gateway'
  );

  const requiredMbps = requirements.requiredMbps;
  const throughputMetric = requirements.throughputMetric;

  const throughputField = {
    routing_throughput: 'routing_throughput_mbps',
    idps_throughput: 'idps_throughput_mbps',
  }[throughputMetric];

  if (requiredMbps !== undefined && !throughputField) {
    throw new Error(
      `selectGateway: unsupported throughput metric '${throughputMetric}'`
    );
  }

  const hasThroughputRequirement = Number.isFinite(requiredMbps);

  const hasKnownSufficientThroughput =
    !hasThroughputRequirement ||
    pool.some(
      (sku) =>
        ['ACTIVE', 'SUNSETTING'].includes(sku.status) &&
        typeof sku.price === 'number' &&
        Number.isFinite(sku.price) &&
        throughputFor(sku, throughputField).mbps >= requiredMbps
    );

  const hasUnknownThroughput =
    hasThroughputRequirement &&
    !hasKnownSufficientThroughput &&
    pool.some(
      (sku) =>
        ['ACTIVE', 'SUNSETTING'].includes(sku.status) &&
        typeof sku.price === 'number' &&
        Number.isFinite(sku.price) &&
        throughputFor(sku, throughputField).mbps === undefined
    );

  if (hasUnknownThroughput) {
    addFlag(
      ctx,
      'GATEWAY_THROUGHPUT_UNKNOWN',
      `Some ${vendor} gateways have unknown ${throughputField}; unknown throughput is not assumed to satisfy the requirement`
    );
  }

  const predicate = (sku) => {
    // NWP-ENGINE-019 AC13: VPN support is required. The tunnel limit is checked only when it is known.
    if (
      vpnTunnelsNeeded > 0 &&
      (
        sku.site_to_site_vpn !== true ||
        (Number.isFinite(sku.max_vpn_tunnels) && sku.max_vpn_tunnels < vpnTunnelsNeeded)
      )
    ) {
      return false;
    }

    if (
      hasThroughputRequirement &&
      !(throughputFor(sku, throughputField).mbps >= requiredMbps)
    ) {
      return false;
    }

    return true;
  };

  const selectionArgs = {
    predicate,
    plan,
    category: 'gateway',
    vendor,
    ctx,
    cePick
  };

  const redundancy = requirements.redundancy;
  const needsDualWan = ['backupWan', 'required'].includes(redundancy);
  const needsHa = redundancy === 'required';

  const hasQualifyingDualWan = (tierPool) =>
    tierPool.some(
      (sku) =>
        ['ACTIVE', 'SUNSETTING'].includes(sku.status) &&
        sku.dual_wan === true &&
        (!needsHa || sku.ha_capability === true) &&
        predicate(sku) &&
        typeof sku.price === 'number' &&
        Number.isFinite(sku.price)
    );

  const hasUnknownDualWan =
    needsDualWan &&
    !hasQualifyingDualWan(pool) &&
    pool.some(
      (sku) =>
        ['ACTIVE', 'SUNSETTING'].includes(sku.status) &&
        (sku.dual_wan === undefined || sku.dual_wan === null) &&
        predicate(sku) &&
        typeof sku.price === 'number' &&
        Number.isFinite(sku.price)
    );

  if (hasUnknownDualWan) {
    addFlag(
      ctx,
      'GATEWAY_DUAL_WAN_UNKNOWN',
      `Some ${vendor} gateways have unknown dual_wan capability; unknown capability is not assumed to satisfy the redundancy requirement`
    );
  }

  // Records the IDS/IPS substitute for routing throughput when the selected gateway was judged on it.
  const noteThroughputSource = (result) => {
    if (!result.ok || !hasThroughputRequirement) return result;
    const { mbps, fromIdps } = throughputFor(result.sku, throughputField);
    if (fromIdps) {
      addLedger(
        ctx,
        'gatewayRoutingThroughput',
        `${mbps} Mbps (IDS/IPS figure)`,
        `${result.sku.sku} has no published routing throughput; its published IDS/IPS throughput (${mbps} Mbps) ` +
          `was used as a minimum against the required ${requiredMbps} Mbps.`
      );
    }
    return result;
  };

  const selectForTier = (tierPool) => noteThroughputSource(selectForTierPool(tierPool));

  const selectForTierPool = (tierPool) => {
    if (!needsDualWan) {
      return selectSku({ ...selectionArgs, pool: tierPool, qty: 1 });
    }

    const currentGateways = filterByLifecycle(tierPool);

    // Distinguish unavailable models from unmet dual-WAN capability.
    if (
      currentGateways.length > 0 &&
      !currentGateways.some((sku) => sku.dual_wan === true)
    ) {
      const hasUnknownCapability = currentGateways.some(
        (sku) => sku.dual_wan === undefined || sku.dual_wan === null
      );

      return unmetResult(
        ctx,
        'gateway',
        vendor,
        hasUnknownCapability
          ? 'No current gateway has confirmed dual-WAN capability'
          : 'No current gateway supports the required dual-WAN configuration'
      );
    }

    const dualWanPool = tierPool.filter(
      (sku) => sku.dual_wan === true
    );

    if (!needsHa) {
      return selectSku({
        ...selectionArgs,
        pool: dualWanPool,
        qty: 1
      });
    }

    const haPool = dualWanPool.filter(
      (sku) => sku.ha_capability === true
    );

    if (hasQualifyingDualWan(tierPool)) {
      return selectSku({
        ...selectionArgs,
        pool: haPool,
        qty: 2
      });
    }

    const result = selectSku({
      ...selectionArgs,
      pool: dualWanPool,
      qty: 1
    });

    if (!result.ok) {
      return result;
    }

    const code = 'GATEWAY_HA_UNSUPPORTED';
    const message = `HA gateway pairing not supported by ${vendor} at this tier`;

    addFlag(ctx, code, message);

    return {
      ...result,
      flags: [...result.flags, { code, message }]
    };
  };

  if (requirements.securityTier !== 'advanced') {
    return selectForTier(pool);
  }

  const advancedPool = pool.filter(
    (sku) =>
      typeof sku.idps_throughput_mbps === 'number' &&
      Number.isFinite(sku.idps_throughput_mbps) &&
      sku.idps_throughput_mbps > 0
  );

  const hasQualifyingAdvancedGateway = advancedPool.some(
    (sku) =>
      ['ACTIVE', 'SUNSETTING'].includes(sku.status) &&
      predicate(sku) &&
      (!needsDualWan ||
        (sku.dual_wan === true &&
          (!needsHa || sku.ha_capability === true))) &&
      typeof sku.price === 'number' &&
      Number.isFinite(sku.price)
  );

  if (hasQualifyingAdvancedGateway) {
    return selectForTier(advancedPool);
  }

  addFlag(
    ctx,
    'GATEWAY_SECURITY_TIER_FALLBACK',
    `No qualifying advanced-security ${vendor} gateway is available; selection fell back to the base security tier`
  );
  addLedger(
    ctx,
    'securityTier',
    'base',
    'No purchasable gateway with positive IDPS throughput met the other requirements; base security tier was used.'
  );

  return selectForTier(pool);
}

// Keeps what a selection pass recorded, without repeating an entry the plan already has.
function keepRecords(ctx, pass) {
  for (const key of ['ledger', 'flags', 'unmet']) {
    if (pass[key].length > 0) (ctx[key] ??= []).push(...pass[key]);
  }
}

function selectWithVpn(args) {
  const { vendor, requirements, plan, ctx } = args;

  if (plan !== 'cost_efficient' && plan !== 'high_performance') {
    throw new Error(`selectGateway: unknown plan '${plan}'`);
  }

  const planKey = plan === 'cost_efficient' ? 'CE' : 'HP';
  const vpnTunnelsNeeded = requirements.vpnTunnelsNeeded?.[planKey] ?? 0;

  if (vpnTunnelsNeeded <= 0) {
    return selectGatewayPass({ ...args, vpnTunnelsNeeded: 0 });
  }

  const withVpn = createCtx();
  const result = selectGatewayPass({ ...args, ctx: withVpn, vpnTunnelsNeeded });

  if (result.ok) {
    keepRecords(ctx, withVpn);
    if (!Number.isFinite(result.sku.max_vpn_tunnels)) {
      addFlag(
        ctx,
        'GATEWAY_VPN_CAPACITY_UNKNOWN',
        `${result.sku.sku} supports site-to-site VPN, but its tunnel limit is not in the catalog; confirm it supports at least ${vpnTunnelsNeeded} tunnel(s) before purchase.`
      );
    }
    return result;
  }

  // No gateway can meet the VPN need. A gateway is still recommended, and VPN is recorded as unmet.
  const withoutVpn = createCtx();
  const fallback = selectGatewayPass({ ...args, ctx: withoutVpn, vpnTunnelsNeeded: 0 });

  if (!fallback.ok) {
    keepRecords(ctx, withVpn);
    return result;
  }

  keepRecords(ctx, withoutVpn);

  return {
    ...fallback,
    vpnUnmet: {
      category: 'gateway',
      vendor,
      reason:
        `Site-to-site VPN (${vpnTunnelsNeeded} tunnel(s)) is not met: no purchasable ${vendor} gateway with enough VPN support ` +
        `meets the other requirements. ${fallback.sku.sku} is shown without it`,
    },
  };
}

const SECURITY_FALLBACK_CODE = 'GATEWAY_SECURITY_TIER_FALLBACK';
const IDPS_RECOMMENDED_CODE = 'GATEWAY_IDPS_RECOMMENDED';

// Advanced security prefers a gateway with a published IDS/IPS throughput. A vendor without one still gets a
// gateway, chosen on routing throughput, and it is never presented as having IDS/IPS:
// - IDS/IPS required (requirements.idpsRequired, POS ticked): recorded as unmet; the plan is incomplete.
// - IDS/IPS recommended (sensitive data without POS): a GATEWAY_IDPS_RECOMMENDED notice; the plan stays complete.
function selectGateway(args) {
  const { vendor, requirements, ctx } = args;

  if (requirements.securityTier !== 'advanced') {
    return selectWithVpn(args);
  }

  let attempt = createCtx();
  let result = selectWithVpn({ ...args, ctx: attempt });

  if (!result.ok && requirements.throughputMetric === 'idps_throughput') {
    const routing = createCtx();
    const fallback = selectWithVpn({
      ...args,
      ctx: routing,
      requirements: { ...requirements, securityTier: 'standard', throughputMetric: 'routing_throughput' },
    });

    if (fallback.ok) {
      attempt = routing;
      result = fallback;
    } else {
      // Nothing was selected, so no notice may say that a lower tier was used.
      attempt.flags = attempt.flags.filter((flag) => flag.code !== SECURITY_FALLBACK_CODE);
      attempt.ledger = attempt.ledger.filter((entry) => entry.field !== 'securityTier');
    }
  }

  const needed = requirements.requiredMbps;
  const idps = result.ok ? result.sku.idps_throughput_mbps : undefined;
  const idpsConfirmed =
    result.ok && Number.isFinite(idps) && idps > 0 && (!Number.isFinite(needed) || idps >= needed);

  if (!result.ok || idpsConfirmed) {
    keepRecords(ctx, attempt);
    return result;
  }

  if (requirements.idpsRequired !== true) {
    // Recommended only: one notice that says so, instead of the "not met" fallback notice.
    attempt.flags = attempt.flags.filter((flag) => flag.code !== SECURITY_FALLBACK_CODE);
    keepRecords(ctx, attempt);
    addFlag(
      ctx,
      IDPS_RECOMMENDED_CODE,
      `No ${vendor} gateway with confirmed IDS/IPS throughput` +
        `${Number.isFinite(needed) ? ` of at least ${needed} Mbps` : ''} meets the other requirements; ` +
        `${result.sku.sku} is shown without it. IDS/IPS is recommended for sensitive data: confirm the gateway's ` +
        'security features before purchase.'
    );
    if (!ctx.ledger?.some((entry) => entry.field === 'securityTier')) {
      addLedger(
        ctx,
        'securityTier',
        'base',
        'No purchasable gateway has confirmed IDS/IPS throughput that meets the requirement; the gateway was chosen without it (IDS/IPS recommended, not required).'
      );
    }
    return result;
  }

  keepRecords(ctx, attempt);

  if (!ctx.flags?.some((flag) => flag.code === SECURITY_FALLBACK_CODE)) {
    addFlag(
      ctx,
      SECURITY_FALLBACK_CODE,
      `No qualifying advanced-security ${vendor} gateway is available; ${result.sku.sku} was chosen without confirmed IDS/IPS throughput`
    );
    addLedger(
      ctx,
      'securityTier',
      'base',
      'No purchasable gateway has confirmed IDS/IPS throughput that meets the requirement; the gateway was chosen without it.'
    );
  }

  return {
    ...result,
    securityUnmet: {
      category: 'gateway',
      vendor,
      reason:
        `Advanced security is not met: no purchasable ${vendor} gateway has confirmed IDS/IPS throughput` +
        `${Number.isFinite(needed) ? ` of at least ${needed} Mbps` : ''}, which card payments (POS) need. ` +
        `${result.sku.sku} is shown without it`,
    },
  };
}

module.exports = { selectGateway };

'use strict';
// Every tunable number lives here (the specification's parameter register).
// Status tags: SOURCED, PARAM (team must confirm), ESTIMATE (flagged to the user), UNSOURCED (needs a citation).
// Use integer / basis-point arithmetic before ceil() to avoid floating-point drift (see NWP-ENGINE-004).

module.exports = Object.freeze({
  M2_PER_AP: 140,                          // SOURCED (~1,500 sq ft per AP)
  M2_PER_ROOM_FALLBACK: 17.5,              // ESTIMATE
  CEILING: { '5': 25, '6': 40, '6E': 55 }, // users per AP by Wi-Fi standard (6, 6E SOURCED; 5 PARAM, fallback only)
  // Preference order: a vendor that cannot complete a plan on one standard tries the next one down.
  WIFI_FALLBACK_CHAIN: ['6E', '6', '5'],
  RT_LARGE: 0.5,                           // PARAM: large-room trigger, within the sourced 50-60% range
  U_HP: 0.65,                              // PARAM: High-Performance AP utilisation target (midpoint of 60-70%)
  G_BY_BAND: { '0-10': 0.15, '11-30': 0.30, '31+': 0.50 },  // PARAM: band upper bounds; Q25 = No -> 0
  POE_HEADROOM: 1.2,                       // SOURCED: 20% headroom, both plans
    HP_HEADROOM_MAX: 0.30,                   // SOURCED (manuscript): High-Performance upper bound on managed-device headroom; NWP-ENGINE-018 controller pick
  POE_CLASS_W: { af: 15.4, at: 30, bt3: 60 },               // IEEE 802.3 PSE class maxima
  UPS_LOAD_RATIO: 0.8,                     // UNSOURCED: keep load <= 80% of UPS rating
  WALL_CABINET_MAX_U: 9,                   // PARAM: "not sure" housing threshold
  GENERIC_VENDOR_NAME: 'Generic',          // PARAM: name of the placeholder Vendor row that owns the generic racks and enclosures; must match the seeded Vendor.name
  Q17_POE_DEFAULTS: {                      // UNSOURCED: verify against datasheets
    door_controller: true, smart_sensor: true, pos_terminal: false, network_printer: false, other: true,
  },
  BUDGET_BAND_EDGES_PHP: { entryMax: 15000, mainstreamMax: 40000 },
  // PARAM (NWP-ENGINE-019 AC11): relative price tier per vendor, 1 = budget, 2 = mid, 3 = higher. This is a
  // team judgement that only chooses the default vendor; every vendor stays selectable. Names match Vendor.name.
  VENDOR_PRICE_TIERS: Object.freeze({
    'TP-Link Omada': 1,
    Ruijie: 1,
    'Grandstream GWN Cloud': 1,
    'Ubiquiti UniFi': 2,
    'HPE Aruba Instant On': 2,
    'Cisco Business': 3,
  }),
  PREFERRED_TIER_BY_BUDGET_BAND: Object.freeze({ under15k: 1, '15to40k': 2, over40k: 3 }),
  BUDGET_BAND_PLAN_CAP_PHP: null, // PARAM: team must define plan-total caps; null disables budget filtering.
  // Q10 fallback bands: NOT YET DEFINED. Do not invent values (decision D6).
  Q10_FALLBACK_BANDS: null,
});

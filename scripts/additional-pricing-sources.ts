// Additional pricing source candidates.
// Initial research: 2026-12-05.
// Production duplicate checking completed; source eligibility based on QA evidence.

export type AdditionalPricingSource = {
  vendorName: string;
  distributorName: string;
  sourceUrl: string;
  status: "verified" | "hold" | "conditional" | "backup" | "pending_verification";
  notes: string;
};

export const additionalSources: AdditionalPricingSource[] = [
  // ============================================================
  // TP-LINK OMADA
  // ============================================================

  {
    vendorName: "TP-Link Omada",
    distributorName: "IT World Philippines",
    sourceUrl: "https://www.itworldph.com/shop/category/networking-devices-231/page/2",
    status: "hold",
    notes: "Successful extraction but no QA catalog matches; production matching not completed. Deprioritized.",
  },
  {
    vendorName: "TP-Link Omada",
    distributorName: "DynaQuest PC",
    sourceUrl: "https://dynaquestpc.com/collections/switch",
    status: "verified",
    notes: "Five selected records matched production. Verify cash/SRP basis and large price differences before activation.",
  },
  {
    vendorName: "TP-Link Omada",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?category=4b300472-5d30-46f0-ab94-db8e4b81ac9c",
    status: "hold",
    notes: "Ten selected production matches, but EAP610-OUTDOOR was incorrectly extracted as EAP610.",
  },

  // ============================================================
  // UBIQUITI UNIFI
  // ============================================================

  {
    vendorName: "Ubiquiti UniFi",
    distributorName: "DynaQuest PC",
    sourceUrl: "https://dynaquestpc.com/collections/switch",
    status: "hold",
    notes: "No Ubiquiti matches from the tested switch listing.",
  },
  {
    vendorName: "Ubiquiti UniFi",
    distributorName: "NET-BRIDGE",
    sourceUrl: "https://net-bridge.ph/brands/ubiquiti",
    status: "conditional",
    notes: "VAT-exclusive pricing; incompatible with current VAT-inclusive pricing assumption.",
  },
  {
    vendorName: "Ubiquiti UniFi",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?category=cmrf62z8p002im0ua67eoblpg",
    status: "hold",
    notes: "Two selected production matches; truncated U7 Pro XGS SKU and inconsistent N-SW prices.",
  },

  // ============================================================
  // RUIJIE REYEE
  // ============================================================

  {
    vendorName: "Ruijie",
    distributorName: "IT World Philippines",
    sourceUrl: "https://www.itworldph.com/shop/category/networking-devices-231/page/2",
    status: "hold",
    notes: "Successful extraction but no QA catalog matches; production matching not completed. Deprioritized.",
  },
  {
    vendorName: "Ruijie",
    distributorName: "Technoclear",
    sourceUrl: "https://technoclear.ph/collections/networking",
    status: "hold",
    notes: "Successful scraping but no relevant Ruijie products extracted.",
  },
  {
    vendorName: "Ruijie",
    distributorName: "GoodHand Security",
    sourceUrl: "https://shop.goodhand88.com/products.html?cat=network",
    status: "hold",
    notes: "Firecrawl request timed out. Requires a more targeted URL or retest.",
  },

  // ============================================================
  // HPE ARUBA INSTANT ON
  // ============================================================

  {
    vendorName: "HPE Aruba Instant On",
    distributorName: "NET-BRIDGE",
    sourceUrl: "https://net-bridge.ph/brands/hpe",
    status: "conditional",
    notes: "VAT-exclusive pricing and extensive pagination.",
  },
  {
    vendorName: "HPE Aruba Instant On",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?category=cmrf7cj0q000lycuabwbo8co5",
    status: "verified",
    notes: "Three consistent extracted products; JL813A matched production and has no existing price.",
  },

  // ============================================================
  // GRANDSTREAM GWN CLOUD
  // ============================================================

  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?sort=new",
    status: "verified",
    notes: "Two selected production matches after Grandstream prefix fix. General newest-products listing may change over time.",
  },
  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store/cmx5v9lmb010ombkw9scutr0u",
    status: "backup",
    notes: "Individual GWN7801P page successfully scraped; alternative to general listing.",
  },
  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store/cmx5v6gqs010jmbkwjudo2net",
    status: "backup",
    notes: "Individual GWN7802P page successfully scraped; alternative to general listing.",
  },
  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "RedChip IT Solutions",
    sourceUrl: "https://shop.redchipcomputers.com/collections/access-point",
    status: "conditional",
    notes: "Grandstream products present; non-zero selling prices require verification.",
  },

  // ============================================================
  // CISCO BUSINESS
  // ============================================================

  {
    vendorName: "Cisco Business",
    distributorName: "IT Command Center Inc.",
    sourceUrl: "https://www.itccph.com/search?q=cisco+business",
    status: "verified",
    notes: "Two selected production matches: CBW150AX-A-EU and sunsetting CBW240AC-A.",
  },
  {
    vendorName: "Cisco Business",
    distributorName: "NET-BRIDGE",
    sourceUrl: "https://net-bridge.ph/brands/cisco",
    status: "conditional",
    notes: "VAT-exclusive pricing; mixed Cisco product categories.",
  },
];

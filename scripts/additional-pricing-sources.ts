// Additional pricing source candidates.
// Initial research: 2026-12-05.
// Pending production duplicate checking and Firecrawl verification.

export type AdditionalPricingSource = {
  vendorName: string;
  distributorName: string;
  sourceUrl: string;
  status: "pending_verification" | "conditional";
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
    status: "pending_verification",
    notes: "Visible prices; mixed networking brands.",
  },
  {
    vendorName: "TP-Link Omada",
    distributorName: "DynaQuest PC",
    sourceUrl: "https://dynaquestpc.com/collections/switch",
    status: "pending_verification",
    notes: "Visible prices; cash price and SRP may differ.",
  },
  {
    vendorName: "TP-Link Omada",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?category=4b300472-5d30-46f0-ab94-db8e4b81ac9c",
    status: "pending_verification",
    notes: "Vendor-specific product category.",
  },

  // ============================================================
  // UBIQUITI UNIFI
  // ============================================================

  {
    vendorName: "Ubiquiti UniFi",
    distributorName: "DynaQuest PC",
    sourceUrl: "https://dynaquestpc.com/collections/switch",
    status: "pending_verification",
    notes: "Visible prices; mixed networking brands.",
  },
  {
    vendorName: "Ubiquiti UniFi",
    distributorName: "NET-BRIDGE",
    sourceUrl: "https://net-bridge.ph/brands/ubiquiti",
    status: "conditional",
    notes: "VAT-exclusive pricing; requires team approval.",
  },
  {
    vendorName: "Ubiquiti UniFi",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?category=cmrf62z8p002im0ua67eoblpg",
    status: "pending_verification",
    notes: "Vendor-specific product category.",
  },

  // ============================================================
  // RUIJIE REYEE
  // ============================================================

  {
    vendorName: "Ruijie",
    distributorName: "IT World Philippines",
    sourceUrl: "https://www.itworldph.com/shop/category/networking-devices-231/page/2",
    status: "pending_verification",
    notes: "Visible prices; mixed networking brands.",
  },
  {
    vendorName: "Ruijie",
    distributorName: "Technoclear",
    sourceUrl: "https://technoclear.ph/collections/networking",
    status: "pending_verification",
    notes: "Contains Reyee products with visible prices.",
  },
  {
    vendorName: "Ruijie",
    distributorName: "GoodHand Security",
    sourceUrl: "https://shop.goodhand88.com/products.html?cat=network",
    status: "pending_verification",
    notes: "Multiple Reyee models with visible prices.",
  },

  // ============================================================
  // HPE ARUBA INSTANT ON
  // ============================================================

  {
    vendorName: "HPE Aruba Instant On",
    distributorName: "XBS Asia I.T. Solutions",
    sourceUrl: "https://www.xbsasia.ph/product-tag/aruba/",
    status: "pending_verification",
    notes: "Existing Cisco distributor; additional Aruba URL.",
  },
  {
    vendorName: "HPE Aruba Instant On",
    distributorName: "NET-BRIDGE",
    sourceUrl: "https://net-bridge.ph/brands/hpe",
    status: "conditional",
    notes: "VAT-exclusive prices; mixed HPE products and extensive pagination.",
  },
  {
    vendorName: "HPE Aruba Instant On",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?category=cmrf7cj0q000lycuabwbo8co5",
    status: "pending_verification",
    notes: "Vendor-specific product category.",
  },

  // ============================================================
  // GRANDSTREAM GWN CLOUD
  // ============================================================

  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store?sort=new",
    status: "pending_verification",
    notes: "General listing; contains Grandstream networking devices.",
  },
  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store/cmx5v9lmb010ombkw9scutr0u",
    status: "pending_verification",
    notes: "Individual product page: GWN7801P.",
  },
  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "ITROCKSTAR",
    sourceUrl: "https://online.itrockstar.ph/store/cmx5v6gqs010jmbkwjudo2net",
    status: "pending_verification",
    notes: "Individual product page: GWN7802P.",
  },
  {
    vendorName: "Grandstream GWN Cloud",
    distributorName: "RedChip IT Solutions",
    sourceUrl: "https://shop.redchipcomputers.com/collections/access-point",
    status: "conditional",
    notes: "Grandstream products present; verify non-zero prices.",
  },

  // ============================================================
  // CISCO BUSINESS
  // ============================================================

  {
    vendorName: "Cisco Business",
    distributorName: "IT Command Center Inc.",
    sourceUrl: "https://www.itccph.com/search?q=cisco+business",
    status: "pending_verification",
    notes: "Focused Cisco Business search with visible prices.",
  },
  {
    vendorName: "Cisco Business",
    distributorName: "NET-BRIDGE",
    sourceUrl: "https://net-bridge.ph/brands/cisco",
    status: "conditional",
    notes: "VAT-exclusive pricing; mixed Cisco product categories.",
  },
];

// Courier services the admin panel can ship with. Same flow for each.
export const COURIER_SERVICES = [
  { key: "shipway", name: "Shipway", base: "", dashboard: "https://app.shipway.com/", orderNoField: "shipwayOrderId", modeVar: "SHIPWAY_MODE", where: "the Shipway dashboard (New Orders)" },
  { key: "shiprocket", name: "Shiprocket", base: "shiprocket/", dashboard: "https://app.shiprocket.in/seller/orders/new", orderNoField: "shiprocketOrderNo", modeVar: "SHIPROCKET_MODE", where: "the Shiprocket dashboard (Orders → New → Ship Now)" },
];

export const courierLabel = (provider) => COURIER_SERVICES.find((s) => s.key === provider)?.name || "";

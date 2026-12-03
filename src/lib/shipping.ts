export const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export const FREE_LAGOS_THRESHOLD_NGN = 200000;

const SOUTH_WEST_AND_FCT = new Set([
  "Abuja (FCT)",
  "Ogun",
  "Oyo",
  "Osun",
  "Ondo",
  "Ekiti",
]);

export interface ShippingQuote {
  feeNgn: number;
  zoneLabel: string;
  estimatedDelivery: string;
  isComplimentary: boolean;
}

export function calculateShipping(
  state: string,
  subtotalNgn: number
): ShippingQuote {
  if (subtotalNgn <= 0) {
    return {
      feeNgn: 0,
      zoneLabel: "Standard Courier",
      estimatedDelivery: "Calculated once items are added",
      isComplimentary: false,
    };
  }

  if (state === "Lagos") {
    const isComplimentary = subtotalNgn >= FREE_LAGOS_THRESHOLD_NGN;
    return {
      feeNgn: isComplimentary ? 0 : 3500,
      zoneLabel: "Lagos Same / Next-Day Courier",
      estimatedDelivery: "1 business day",
      isComplimentary,
    };
  }

  if (SOUTH_WEST_AND_FCT.has(state)) {
    return {
      feeNgn: 6500,
      zoneLabel: "Abuja & South-West Express",
      estimatedDelivery: "2–3 business days",
      isComplimentary: false,
    };
  }

  return {
    feeNgn: 8000,
    zoneLabel: "Nationwide Air / Priority Courier",
    estimatedDelivery: "3–5 business days",
    isComplimentary: false,
  };
}


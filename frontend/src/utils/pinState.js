// State for an Indian PIN code, from its first three digits (postal circle), so checkout
// can fill the State box as soon as the PIN is typed. Prefixes shared by two states
// (e.g. 160 Chandigarh/Punjab, 247 UP/Uttarakhand) are left out: the shopper picks those.
// Names match INDIAN_STATES in backend/config/store.js.

const RANGES = [
  [110, 110, "Delhi"],
  [121, 136, "Haryana"],
  [140, 159, "Punjab"],
  [171, 177, "Himachal Pradesh"],
  [180, 193, "Jammu and Kashmir"],
  [194, 194, "Ladakh"],
  [201, 243, "Uttar Pradesh"],
  [245, 245, "Uttar Pradesh"],
  [246, 246, "Uttarakhand"],
  [248, 249, "Uttarakhand"],
  [250, 261, "Uttar Pradesh"],
  [263, 263, "Uttarakhand"],
  [264, 285, "Uttar Pradesh"],
  [301, 345, "Rajasthan"],
  [360, 361, "Gujarat"],
  [363, 395, "Gujarat"],
  [400, 402, "Maharashtra"],
  [403, 403, "Goa"],
  [404, 445, "Maharashtra"],
  [450, 488, "Madhya Pradesh"],
  [490, 497, "Chhattisgarh"],
  [500, 509, "Telangana"],
  [510, 532, "Andhra Pradesh"],
  [534, 535, "Andhra Pradesh"],
  [560, 591, "Karnataka"],
  [600, 604, "Tamil Nadu"],
  [606, 608, "Tamil Nadu"],
  [610, 643, "Tamil Nadu"],
  [670, 672, "Kerala"],
  [674, 695, "Kerala"],
  [700, 736, "West Bengal"],
  [737, 737, "Sikkim"],
  [738, 743, "West Bengal"],
  [744, 744, "Andaman and Nicobar Islands"],
  [751, 770, "Odisha"],
  [781, 788, "Assam"],
  [790, 792, "Arunachal Pradesh"],
  [793, 794, "Meghalaya"],
  [795, 795, "Manipur"],
  [796, 796, "Mizoram"],
  [797, 798, "Nagaland"],
  [799, 799, "Tripura"],
  [800, 812, "Bihar"],
  [814, 816, "Jharkhand"],
  [817, 821, "Bihar"],
  [822, 822, "Jharkhand"],
  [823, 824, "Bihar"],
  [825, 829, "Jharkhand"],
  [831, 835, "Jharkhand"],
  [841, 855, "Bihar"],
];

export function stateForPin(pin) {
  const digits = String(pin || "").replace(/\D/g, "");
  if (digits.length !== 6) return "";
  if (digits.startsWith("68255")) return "Lakshadweep";
  const prefix = Number(digits.slice(0, 3));
  const hit = RANGES.find(([from, to]) => prefix >= from && prefix <= to);
  return hit ? hit[2] : "";
}

// Contact details for the shop pages: what is saved in Admin → Settings, else data/business.js.
import useStoreConfig from "./useStoreConfig";
import { BUSINESS } from "../data/business";

const whatsappText = (digits) => (/^91\d{10}$/.test(digits) ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}` : `+${digits}`);

export default function useContact() {
  const support = useStoreConfig()?.support || {};
  const whatsapp = support.whatsapp || BUSINESS.whatsapp;
  return {
    email: support.email || BUSINESS.email,
    whatsapp,
    whatsappText: whatsapp === BUSINESS.whatsapp ? BUSINESS.phone : whatsappText(whatsapp),
  };
}

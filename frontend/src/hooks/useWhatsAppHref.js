import { useLocation } from "react-router-dom";
import useStoreConfig from "./useStoreConfig";

// Link to a WhatsApp chat, or null when no number is set. On a product page the message names it.
export default function useWhatsAppHref() {
  const { pathname } = useLocation();
  const config = useStoreConfig();
  const number = config?.support?.whatsapp;
  if (!number) return null;

  const store = config.storeName || "AutoGadgete";
  const message = pathname.startsWith("/product/")
    ? `Hi ${store}! I have a question about this product: ${window.location.origin}${pathname}`
    : `Hi ${store}! I have a question.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

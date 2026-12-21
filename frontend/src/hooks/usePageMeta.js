// Sets the browser-tab title and description for the page on screen. The server
// already sends these tags for link previews; this keeps them right while the
// shopper moves between pages without a reload.
import { useEffect } from "react";
import { BUSINESS } from "../data/business";

export const DEFAULT_TITLE = `${BUSINESS.brand} | Bike, car & cycle accessories in India`;
export const DEFAULT_DESCRIPTION =
  "Shop bike, car and cycle accessories online in India: LED lights, angry eyes, projector lights and styling add-ons. Genuine products, fast delivery and a 6-month warranty.";

export function setPageMeta(title, description) {
  document.title = title ? `${title} | ${BUSINESS.brand}` : DEFAULT_TITLE;

  let tag = document.querySelector('meta[name="description"]');
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", "description");
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", description || DEFAULT_DESCRIPTION);
}

export default function usePageMeta(title, description) {
  useEffect(() => {
    setPageMeta(title, description);
  }, [title, description]);
}

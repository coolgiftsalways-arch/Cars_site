import { Star } from "lucide-react";

export default function Stars({ value = 0, size = 15, onChange }) {
  return (
    <span className="sf-stars" role={onChange ? "radiogroup" : undefined} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)}>
            <Star size={size} fill={n <= value ? "currentColor" : "none"} />
          </button>
        ) : (
          <Star key={n} size={size} fill={n <= Math.round(value) ? "currentColor" : "none"} />
        ),
      )}
    </span>
  );
}

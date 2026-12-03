// Small pieces the admin pages share.
import { STATUS_LABELS } from "../utils/format";

export function StatusPill({ status }) {
  return <span className={`ad-pill ad-pill-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

export function Pager({ data, page, onPage }) {
  if (!data || data.pages <= 1) return null;
  return (
    <div className="ad-pager">
      <button type="button" className="ad-btn ad-btn-ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {data.pages} · {data.total} total
      </span>
      <button type="button" className="ad-btn ad-btn-ghost" disabled={page >= data.pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </div>
  );
}

export function PageHead({ title, subtitle, children }) {
  return (
    <div className="ad-head">
      <div className="ad-head-title">
        <h1>{title}</h1>
        {subtitle && <p className="ad-muted">{subtitle}</p>}
      </div>
      <div className="ad-head-actions">{children}</div>
    </div>
  );
}

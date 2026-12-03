import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import Stars from "../components/Stars";
import { Pager, PageHead } from "./shared";
import { useApi } from "./useApi";
import { formatDate } from "../utils/format";

export default function Reviews() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const rating = params.get("rating") || "";
  const [error, setError] = useState("");
  const { data, error: loadError, reload } = useApi("/reviews", { page, rating });

  const remove = async (review) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await api(`/reviews/${review.id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHead title="Reviews" subtitle="Reviews from verified buyers.">
        <select className="ad-input" value={rating} onChange={(e) => setParams(e.target.value ? { rating: e.target.value } : {})}>
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star{n > 1 ? "s" : ""}
            </option>
          ))}
        </select>
      </PageHead>
      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}
      <div className="ad-stack">
        {(data?.items || []).map((review) => (
          <article key={review.id} className="ad-card ad-review">
            <div className="ad-review-head">
              <Stars value={review.rating} />
              <strong>{review.product ? <a href={`/product/${review.product.slug}`} target="_blank" rel="noreferrer">{review.product.name}</a> : "Deleted product"}</strong>
              <button type="button" className="ad-link-danger" onClick={() => remove(review)}>
                Delete
              </button>
            </div>
            {review.title && <h3>{review.title}</h3>}
            {review.comment && <p>{review.comment}</p>}
            <small className="ad-muted">
              {review.name} ({review.email}) · {formatDate(review.createdAt, true)}
              {review.verifiedPurchase && " · Verified purchase"}
            </small>
          </article>
        ))}
        {data && !data.items.length && <p className="ad-muted">No reviews yet.</p>}
      </div>
      <Pager data={data} page={page} onPage={(p) => setParams({ ...(rating ? { rating } : {}), page: String(p) })} />
    </>
  );
}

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
  const [busy, setBusy] = useState("");

  const {
    data,
    error: loadError,
    reload,
  } = useApi("/reviews", { page, rating });

  const updateStatus = async (review, action) => {
    const message =
      action === "approve" ? "Approve this review?" : "Reject this review?";

    if (!window.confirm(message)) return;

    setBusy(review.id);
    setError("");

    try {
      await api(`/reviews/${review.id}/${action}`, {
        method: "PATCH",
      });

      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const remove = async (review) => {
    if (!window.confirm("Delete this review permanently?")) return;

    setBusy(review.id);

    try {
      await api(`/reviews/${review.id}`, {
        method: "DELETE",
      });

      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <PageHead
        title="Customer Reviews"
        subtitle="Manage and approve customer reviews."
      >
        <select
          className="ad-input"
          value={rating}
          onChange={(e) =>
            setParams(e.target.value ? { rating: e.target.value } : {})
          }
        >
          <option value="">All ratings</option>

          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} Stars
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

              <strong>
                {review.product ? (
                  <a
                    href={`/product/${review.product.slug}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {review.product.name}
                  </a>
                ) : (
                  "Deleted product"
                )}
              </strong>

              <span className={`ad-status ${review.status}`}>
                {review.status?.toUpperCase()}
              </span>
            </div>

            {review.title && <h3>{review.title}</h3>}

            {review.comment && <p>{review.comment}</p>}

            <small className="ad-muted">
              {review.name} ({review.email}) ·{" "}
              {formatDate(review.createdAt, true)}
              {review.verifiedPurchase && " · Verified purchase"}
            </small>

            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "15px",
                flexWrap: "wrap",
              }}
            >
              {review.status !== "approved" && (
                <button
                  className="ad-btn"
                  disabled={busy === review.id}
                  onClick={() => updateStatus(review, "approve")}
                >
                  ✓ Approve
                </button>
              )}

              {review.status !== "rejected" && (
                <button
                  className="ad-btn"
                  disabled={busy === review.id}
                  onClick={() => updateStatus(review, "reject")}
                >
                  ✕ Reject
                </button>
              )}

              <button
                className="ad-link-danger"
                disabled={busy === review.id}
                onClick={() => remove(review)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}

        {data && !data.items.length && (
          <p className="ad-muted">No reviews found.</p>
        )}
      </div>

      <Pager
        data={data}
        page={page}
        onPage={(p) =>
          setParams({
            ...(rating ? { rating } : {}),
            page: String(p),
          })
        }
      />
    </>
  );
}

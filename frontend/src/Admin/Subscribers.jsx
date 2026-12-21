import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download } from "lucide-react";
import { api, apiDownload } from "../api/client";
import { Pager, PageHead } from "./shared";
import { useApi } from "./useApi";
import { formatDate } from "../utils/format";

// Emails from the "Get offers & new arrivals first" box in the shop footer.
export default function Subscribers() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const search = params.get("search") || "";
  const [query, setQuery] = useState(search);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, error: loadError, reload } = useApi("/newsletter/admin", { page, search });

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      await apiDownload("/newsletter/admin/export", `subscribers-${new Date().toISOString().slice(0, 10)}.csv`, { query: { search } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Remove ${row.email} from the list?`)) return;
    try {
      await api(`/newsletter/admin/${row.id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHead
        title="Subscribers"
        subtitle={data ? `${data.all} ${data.all === 1 ? "person" : "people"} asked for offers and new arrivals.` : "People who asked for offers and new arrivals."}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParams(query.trim() ? { search: query.trim() } : {});
          }}
        >
          <input className="ad-input" placeholder="Search email" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
        <button type="button" className="ad-btn" onClick={download} disabled={busy || !data?.total}>
          <Download size={16} /> {busy ? "Preparing…" : "Download CSV"}
        </button>
      </PageHead>
      <p className="ad-muted ad-note">
        From the signup box at the bottom of every shop page. Download the CSV to import into your email tool. If
        someone asks to be removed, delete them here.
      </p>
      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}
      <div className="ad-card ad-table-wrap">
        <table className="ad-table ad-table-cards">
          <thead>
            <tr>
              <th>Email</th>
              <th>Signed up</th>
              <th>Page</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((row) => (
              <tr key={row.id}>
                <td data-label="Email">
                  <a href={`mailto:${row.email}`}>{row.email}</a>
                </td>
                <td data-label="Signed up">{formatDate(row.createdAt)}</td>
                <td data-label="Page">{row.page || "—"}</td>
                <td data-label="" className="ad-actions">
                  <button type="button" className="ad-link-danger" onClick={() => remove(row)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && (
          <p className="ad-muted ad-pad">{search ? "No subscribers match that search." : "No subscribers yet."}</p>
        )}
      </div>
      <Pager data={data} page={page} onPage={(p) => setParams({ ...(search ? { search } : {}), page: String(p) })} />
    </>
  );
}

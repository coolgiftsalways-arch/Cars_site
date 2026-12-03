import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { Pager, PageHead } from "./shared";
import { useApi } from "./useApi";
import { formatDate } from "../utils/format";

export default function Customers() {
  const { user: me } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const search = params.get("search") || "";
  const [query, setQuery] = useState(search);
  const [error, setError] = useState("");
  const { data, error: loadError, reload } = useApi("/users", { page, search });

  const setRole = async (user, role) => {
    if (!window.confirm(`${role === "admin" ? "Give" : "Remove"} admin access ${role === "admin" ? "to" : "from"} ${user.email}?`)) return;
    try {
      await api(`/users/${user.id}/role`, { method: "PATCH", body: { role } });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHead title="Accounts" subtitle="People who can sign in. Only admins can open this panel.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParams(query.trim() ? { search: query.trim() } : {});
          }}
        >
          <input className="ad-input" placeholder="Name, email or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
      </PageHead>
      <p className="ad-muted ad-note">Customers with an account. Guests who checked out without one appear only in Orders.</p>
      {(error || loadError) && <p className="ad-alert">{error || loadError}</p>}
      <div className="ad-card ad-table-wrap">
        <table className="ad-table ad-table-cards">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Joined</th>
              <th>Role</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((user) => (
              <tr key={user.id}>
                <td data-label="Name">{user.name}</td>
                <td data-label="Email">
                  <a href={`mailto:${user.email}`}>{user.email}</a>
                </td>
                <td data-label="Phone">{user.phone || "—"}</td>
                <td data-label="Joined">{formatDate(user.createdAt)}</td>
                <td data-label="Role">{user.role}</td>
                <td data-label="" className="ad-actions">
                  {user.id !== me.id && (
                    <button type="button" className="ad-link" onClick={() => setRole(user, user.role === "admin" ? "customer" : "admin")}>
                      {user.role === "admin" ? "Remove admin" : "Make admin"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.items.length && <p className="ad-muted ad-pad">No customers found.</p>}
      </div>
      <Pager data={data} page={page} onPage={(p) => setParams({ ...(search ? { search } : {}), page: String(p) })} />
    </>
  );
}

import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";

// Loads data from the API and reloads when the path or query changes. Returns { data, error, loading, reload }.
export function useApi(path, query) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const key = JSON.stringify([path, query]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true }));
    return api(path, { query })
      .then((data) => setState({ data, error: "", loading: false }))
      .catch((error) => setState((current) => ({ ...current, error: error.message, loading: false })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the API
  useEffect(() => void reload(), [reload]);
  return { ...state, reload };
}

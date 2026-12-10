import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

export function useFetch(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(path));

  const reload = useCallback(async () => {
    if (!path) return null;
    setLoading(true);
    try {
      const next = await api(path);
      setData(next);
      setError("");
      return next;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, error, setError, loading, reload };
}

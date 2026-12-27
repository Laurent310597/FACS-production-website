import { useCallback, useEffect, useState } from "react";

/** Tải dữ liệu tổng quan. Khi làm mới, số liệu cũ vẫn hiện cho tới lúc có số mới. `loader` phải là hàm cố định ngoài component. */
export function useOverview(loader) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loader().then(
      (data) => active && setState({ data, error: "", loading: false }),
      (error) => active && setState((current) => ({ ...current, error: error.message, loading: false })),
    );
    return () => { active = false; };
  }, [loader, attempt]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true }));
    setAttempt((value) => value + 1);
  }, []);

  return { ...state, reload };
}

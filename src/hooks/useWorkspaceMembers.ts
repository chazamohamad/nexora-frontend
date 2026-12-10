import { useCallback, useEffect, useRef, useState } from "react";

import type { WorkspaceMember } from "../models/member.model";
import { getMembers, parseApiError } from "../services/member.service";

export function useWorkspaceMembers(workspaceId: string | undefined) {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(workspaceId));
  const [error, setError] = useState("");

  // Counts the requests so an old, slower response can never
  // overwrite the result of a newer one.
  const latestRequest = useRef(0);

  // silent = true refreshes the data without showing the loading skeleton
  const reload = useCallback(
    async (silent = false) => {
      if (!workspaceId) return;

      const requestId = ++latestRequest.current;

      if (!silent) setIsLoading(true);
      setError("");

      try {
        const data = await getMembers(workspaceId);

        if (requestId === latestRequest.current) setMembers(data);
      } catch (err: unknown) {
        if (requestId === latestRequest.current) {
          setError(parseApiError(err).message);
        }
      } finally {
        if (requestId === latestRequest.current) setIsLoading(false);
      }
    },
    [workspaceId],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  return { members, isLoading, error, reload };
}
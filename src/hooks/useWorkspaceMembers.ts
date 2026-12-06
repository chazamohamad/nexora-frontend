import { useCallback, useEffect, useState } from "react";

import type { WorkspaceMember } from "../models/member.model";
import { getMembers, parseApiError } from "../services/member.service";

export function useWorkspaceMembers(workspaceId: string | undefined) {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // silent = true refreshes the data without showing the loading skeleton
  const reload = useCallback(
    async (silent = false) => {
      if (!workspaceId) return;

      if (!silent) setIsLoading(true);
      setError("");

      try {
        setMembers(await getMembers(workspaceId));
      } catch (error: unknown) {
        setError(parseApiError(error).message);
      } finally {
        setIsLoading(false);
      }
    },
    [workspaceId],
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  return { members, isLoading, error, reload };
}
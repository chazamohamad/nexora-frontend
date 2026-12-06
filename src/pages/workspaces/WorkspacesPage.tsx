import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";

import DeleteWorkspaceModal from "../../components/workspaces/DeleteWorkspaceModal";
import WorkspaceCard from "../../components/workspaces/WorkspaceCard";
import WorkspaceFormModal from "../../components/workspaces/WorkspaceFormModal";

import type { Workspace, WorkspaceStats } from "../../models/workspace.model";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaces,
  getWorkspaceStats,
  updateWorkspace,
} from "../../services/workspace.service";
import {
  clearActiveWorkspace,
  selectActiveWorkspaceId,
  setActiveWorkspaceId,
} from "../../redux/store/activeWorkspaceSlice";
import { useAppDispatch, useAppSelector } from "../../redux/store/hooks";
import { getErrorMessage } from "../../utils/api-error";

function WorkspacesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const activeWorkspaceId = useAppSelector(selectActiveWorkspaceId);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [stats, setStats] = useState<Record<string, WorkspaceStats>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Workspace | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Workspace | null>(null);

  const loadStats = useCallback((id: string) => {
    getWorkspaceStats(id).then((result) =>
      setStats((current) => ({ ...current, [id]: result })),
    );
  }, []);

  const loadWorkspaces = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const list = await getWorkspaces();
      setWorkspaces(list);
      list.forEach((w) => loadStats(w.id));

      // Restore a VALID selection after refresh
      const stored = sessionStorage.getItem("nexora_active_workspace_id");
      if (!list.some((w) => w.id === stored)) {
        if (list.length > 0) dispatch(setActiveWorkspaceId(list[0].id));
        else dispatch(clearActiveWorkspace());
      }
    } catch (error: unknown) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [dispatch, loadStats]);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  const term = search.trim().toLowerCase();
  const visibleWorkspaces = workspaces
    .filter(
      (w) =>
        !term ||
        w.name.toLowerCase().includes(term) ||
        (w.description ?? "").toLowerCase().includes(term),
    )
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

  const openWorkspace = (id: string) => {
    dispatch(setActiveWorkspaceId(id));
    navigate(`/workspaces/${id}`);
  };

  const handleCreate = async (values: {
    name: string;
    description: string;
  }) => {
    const created = await createWorkspace({
      name: values.name,
      ...(values.description && { description: values.description }),
    });
    setWorkspaces((current) => [created, ...current]);
    loadStats(created.id);
    dispatch(setActiveWorkspaceId(created.id));
    setIsCreateOpen(false);
  };

  const handleEdit = async (values: { name: string; description: string }) => {
    if (!editTarget) return;

    // PATCH requires at least one field – send only what changed
    const payload: { name?: string; description?: string | null } = {};
    if (values.name !== editTarget.name) payload.name = values.name;
    if (values.description !== (editTarget.description ?? ""))
      payload.description = values.description || null;

    if (Object.keys(payload).length === 0) {
      setEditTarget(null);
      return;
    }

    const updated = await updateWorkspace(editTarget.id, payload);
    setWorkspaces((current) =>
      current.map((w) => (w.id === updated.id ? updated : w)),
    );
    setEditTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    await deleteWorkspace(deleteTarget.id);

    const remaining = workspaces.filter((w) => w.id !== deleteTarget.id);
    setWorkspaces(remaining);

    // If the deleted workspace was active, move the selection
    if (activeWorkspaceId === deleteTarget.id) {
      if (remaining.length > 0) dispatch(setActiveWorkspaceId(remaining[0].id));
      else dispatch(clearActiveWorkspace());
    }
    setDeleteTarget(null);
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-text-primary">
            Workspaces
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {isLoading
              ? "Loading your workspaces..."
              : `${workspaces.length} workspace${workspaces.length === 1 ? "" : "s"} you belong to`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-button-primary px-5 text-sm font-semibold text-white shadow-sm hover:bg-button-hover"
        >
          <span className="text-lg leading-none">+</span> Create Workspace
        </button>
      </div>

      <div className="mt-6">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search workspaces..."
          aria-label="Search workspaces"
          className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-[13px] outline-none focus:border-primary-action focus:ring-2 focus:ring-primary/10"
        />
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-60 animate-pulse rounded-2xl bg-muted-surface"
              />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-error/20 bg-error-bg p-6 text-center"
          >
            <p className="text-sm text-error">{loadError}</p>
            <button
              type="button"
              onClick={loadWorkspaces}
              className="mt-3 rounded-lg bg-button-danger px-4 py-2 text-xs font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : workspaces.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <p className="text-base font-semibold text-text-primary">
              No workspaces yet
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              Create your first workspace to start organizing tasks with your
              team.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 rounded-xl bg-button-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-button-hover"
            >
              Create Workspace
            </button>
          </div>
        ) : visibleWorkspaces.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-text-secondary">
            No workspaces match your search.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleWorkspaces.map((workspace) => (
              <WorkspaceCard
                key={workspace.id}
                workspace={workspace}
                stats={stats[workspace.id]}
                isActive={workspace.id === activeWorkspaceId}
                onOpen={() => openWorkspace(workspace.id)}
                onEdit={() => setEditTarget(workspace)}
                onDelete={() => setDeleteTarget(workspace)}
              />
            ))}
          </div>
        )}
      </div>

      {isCreateOpen && (
        <WorkspaceFormModal
          workspace={null}
          onClose={() => setIsCreateOpen(false)}
          onSubmit={handleCreate}
        />
      )}

      {editTarget && (
        <WorkspaceFormModal
          workspace={editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={handleEdit}
        />
      )}

      {deleteTarget && (
        <DeleteWorkspaceModal
          workspace={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

export default WorkspacesPage;
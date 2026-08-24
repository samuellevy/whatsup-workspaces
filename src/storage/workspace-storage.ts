import { storage } from 'wxt/utils/storage';
import type { Workspace } from '../domain/workspace';

// `local:` keeps this per-browser-install; never `sync:`, since the same
// WhatsApp account can have different workspaces on different machines.
const workspacesItem = storage.defineItem<Workspace[]>('local:workspaces', {
  fallback: [],
});

const activeWorkspaceIdItem = storage.defineItem<string | null>(
  'local:activeWorkspaceId',
  { fallback: null },
);

export interface WorkspaceStorage {
  getWorkspaces(): Promise<Workspace[]>;
  saveWorkspaces(workspaces: Workspace[]): Promise<void>;

  getActiveWorkspaceId(): Promise<string | null>;
  setActiveWorkspaceId(id: string | null): Promise<void>;

  getActiveWorkspace(): Promise<Workspace | null>;

  watchActiveWorkspace(
    callback: (workspace: Workspace | null) => void,
  ): () => void;
}

export const workspaceStorage: WorkspaceStorage = {
  async getWorkspaces() {
    return workspacesItem.getValue();
  },

  async saveWorkspaces(workspaces) {
    await workspacesItem.setValue(workspaces);
  },

  async getActiveWorkspaceId() {
    return activeWorkspaceIdItem.getValue();
  },

  async setActiveWorkspaceId(id) {
    await activeWorkspaceIdItem.setValue(id);
  },

  async getActiveWorkspace() {
    const id = await activeWorkspaceIdItem.getValue();
    if (!id) {
      return null;
    }

    const workspaces = await workspacesItem.getValue();
    return (
      workspaces.find((workspace: Workspace) => workspace.id === id) ?? null
    );
  },

  watchActiveWorkspace(callback) {
    const notify = () => {
      void this.getActiveWorkspace().then(callback);
    };

    const unwatchWorkspaces = workspacesItem.watch(notify);
    const unwatchActiveId = activeWorkspaceIdItem.watch(notify);

    return () => {
      unwatchWorkspaces();
      unwatchActiveId();
    };
  },
};

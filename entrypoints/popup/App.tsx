import { useEffect, useMemo, useState } from 'react';
import type { Workspace } from '@/src/domain/workspace';
import { workspaceStorage } from '@/src/storage/workspace-storage';
import {
  GET_VISIBLE_CHATS_MESSAGE,
  type GetVisibleChatsResponse,
} from '@/src/messaging/messages';
import './App.css';

function createWorkspaceId(): string {
  return crypto.randomUUID();
}

function App() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<
    string | null
  >(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [selectedChats, setSelectedChats] = useState<string[]>([]);
  const [detectedChats, setDetectedChats] = useState<string[]>([]);
  const [manualChatName, setManualChatName] = useState('');
  const [detectError, setDetectError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setWorkspaces(await workspaceStorage.getWorkspaces());
      setActiveWorkspaceIdState(await workspaceStorage.getActiveWorkspaceId());
    })();
  }, []);

  const availableChatNames = useMemo(() => {
    const names = new Set([...detectedChats, ...selectedChats]);
    return Array.from(names);
  }, [detectedChats, selectedChats]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSelectedChats([]);
    setManualChatName('');
  };

  const startEdit = (workspace: Workspace) => {
    setEditingId(workspace.id);
    setName(workspace.name);
    setSelectedChats(workspace.visibleChats);
  };

  const detectOpenChats = async () => {
    setDetectError(null);
    try {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.id) {
        throw new Error('no-active-tab');
      }

      const response = (await browser.tabs.sendMessage(tab.id, {
        type: GET_VISIBLE_CHATS_MESSAGE,
      })) as GetVisibleChatsResponse | undefined;

      setDetectedChats(response?.chatNames ?? []);
    } catch {
      setDetectError(
        'Abra o WhatsApp Web em uma aba para detectar as conversas visíveis.',
      );
    }
  };

  const toggleChat = (chatName: string) => {
    setSelectedChats((current) =>
      current.includes(chatName)
        ? current.filter((name) => name !== chatName)
        : [...current, chatName],
    );
  };

  const addManualChat = () => {
    const trimmed = manualChatName.trim();
    if (!trimmed || selectedChats.includes(trimmed)) {
      return;
    }
    setSelectedChats((current) => [...current, trimmed]);
    setManualChatName('');
  };

  const saveWorkspace = async () => {
    const trimmedName = name.trim();
    if (!trimmedName || selectedChats.length === 0) {
      return;
    }

    const nextWorkspaces = editingId
      ? workspaces.map((workspace) =>
          workspace.id === editingId
            ? { ...workspace, name: trimmedName, visibleChats: selectedChats }
            : workspace,
        )
      : [
          ...workspaces,
          {
            id: createWorkspaceId(),
            name: trimmedName,
            visibleChats: selectedChats,
          },
        ];

    setWorkspaces(nextWorkspaces);
    await workspaceStorage.saveWorkspaces(nextWorkspaces);
    resetForm();
  };

  const deleteWorkspace = async (id: string) => {
    const nextWorkspaces = workspaces.filter(
      (workspace) => workspace.id !== id,
    );
    setWorkspaces(nextWorkspaces);
    await workspaceStorage.saveWorkspaces(nextWorkspaces);

    if (activeWorkspaceId === id) {
      setActiveWorkspaceIdState(null);
      await workspaceStorage.setActiveWorkspaceId(null);
    }
    if (editingId === id) {
      resetForm();
    }
  };

  const setActiveWorkspace = async (id: string | null) => {
    setActiveWorkspaceIdState(id);
    await workspaceStorage.setActiveWorkspaceId(id);
  };

  return (
    <div className="app">
      <h1>WhatsUp Workspaces</h1>

      <section>
        <h2>Workspaces</h2>
        {workspaces.length === 0 && (
          <p className="muted">Nenhum workspace criado ainda.</p>
        )}
        <ul className="workspace-list">
          {workspaces.map((workspace) => (
            <li key={workspace.id} className="workspace-item">
              <label className="workspace-radio">
                <input
                  type="radio"
                  name="active-workspace"
                  checked={activeWorkspaceId === workspace.id}
                  onChange={() => void setActiveWorkspace(workspace.id)}
                />
                <span>
                  <strong>{workspace.name}</strong>
                  <br />
                  <span className="muted">
                    {workspace.visibleChats.length} conversa(s)
                  </span>
                </span>
              </label>
              <div className="workspace-actions">
                <button type="button" onClick={() => startEdit(workspace)}>
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => void deleteWorkspace(workspace.id)}
                >
                  Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>

        {activeWorkspaceId !== null && (
          <button type="button" onClick={() => void setActiveWorkspace(null)}>
            Mostrar todas as conversas
          </button>
        )}
      </section>

      <section>
        <h2>{editingId ? 'Editar workspace' : 'Novo workspace'}</h2>

        <label className="field">
          Nome
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex: Trabalho A"
          />
        </label>

        <div className="field">
          <button type="button" onClick={() => void detectOpenChats()}>
            Detectar conversas abertas no WhatsApp Web
          </button>
          {detectError && <p className="error">{detectError}</p>}
        </div>

        {availableChatNames.length > 0 && (
          <ul className="chat-checklist">
            {availableChatNames.map((chatName) => (
              <li key={chatName}>
                <label>
                  <input
                    type="checkbox"
                    checked={selectedChats.includes(chatName)}
                    onChange={() => toggleChat(chatName)}
                  />
                  {chatName}
                </label>
              </li>
            ))}
          </ul>
        )}

        <div className="field manual-chat">
          <input
            type="text"
            value={manualChatName}
            onChange={(event) => setManualChatName(event.target.value)}
            placeholder="Adicionar conversa pelo nome exato"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addManualChat();
              }
            }}
          />
          <button type="button" onClick={addManualChat}>
            Adicionar
          </button>
        </div>

        <div className="field actions">
          <button type="button" onClick={() => void saveWorkspace()}>
            {editingId ? 'Salvar alterações' : 'Criar workspace'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancelar
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export default App;

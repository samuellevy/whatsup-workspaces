import type { Workspace } from '../src/domain/workspace';
import { workspaceStorage } from '../src/storage/workspace-storage';
import { showAllChats, showOnlyChats } from '../src/whatsapp/chat-filter';
import {
  getVisibleChats,
  waitForVisibleChats,
} from '../src/whatsapp/chat-detector';
import { createWhatsAppObserver } from '../src/whatsapp/whatsapp-observer';
import { GET_VISIBLE_CHATS_MESSAGE } from '../src/messaging/messages';

export default defineContentScript({
  matches: ['https://web.whatsapp.com/*'],

  async main() {
    console.log('[Whatsup Workspaces] Content script loaded');

    browser.runtime.onMessage.addListener((message) => {
      if (message?.type === GET_VISIBLE_CHATS_MESSAGE) {
        const chatNames = getVisibleChats().map((chat) => chat.name);
        return Promise.resolve({ chatNames });
      }
    });

    let activeWorkspace: Workspace | null =
      await workspaceStorage.getActiveWorkspace();
    console.log(
      `[Whatsup Workspaces] Active workspace: ${activeWorkspace?.name ?? 'none'}`,
    );

    const applyFilters = () => {
      if (activeWorkspace) {
        showOnlyChats(activeWorkspace.visibleChats);
      } else {
        showAllChats();
      }
      console.log('[Whatsup Workspaces] Filters applied');
    };

    try {
      const chats = await waitForVisibleChats();
      console.log(`[Whatsup Workspaces] Detected ${chats.length} rendered chats`);
    } catch (error) {
      console.error('[Whatsup Workspaces] Failed to detect chats', error);
    }

    applyFilters();

    createWhatsAppObserver({
      onChange: applyFilters,
    });

    workspaceStorage.watchActiveWorkspace((workspace) => {
      activeWorkspace = workspace;
      console.log(
        `[Whatsup Workspaces] Active workspace: ${workspace?.name ?? 'none'}`,
      );
      applyFilters();
    });
  },
});

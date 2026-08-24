import type { Chat } from '../domain/chat';

/**
 * Waits until WhatsApp has rendered at least one chat, since the list loads
 * asynchronously after the page appears ready.
 */
export function waitForVisibleChats(
  { timeoutMs = 15000, pollIntervalMs = 200 } = {},
): Promise<Chat[]> {
  return new Promise((resolve) => {
    const tryResolve = () => {
      const chats = getVisibleChats();
      if (chats.length > 0) {
        clearInterval(interval);
        clearTimeout(timeout);
        resolve(chats);
      }
    };

    const interval = setInterval(tryResolve, pollIntervalMs);
    const timeout = setTimeout(() => {
      clearInterval(interval);
      resolve(getVisibleChats());
    }, timeoutMs);

    tryResolve();
  });
}

export function getVisibleChats(): Chat[] {
  const result: Chat[] = [];

  // Each row is an absolutely-positioned, virtualized slot keyed by its
  // index in the full (unfiltered) list, e.g. data-testid="list-item-3".
  const rows = document.querySelectorAll<HTMLElement>(
    '[data-testid^="list-item-"]',
  );

  rows.forEach((row) => {
    const titleElement = row.querySelector<HTMLElement>(
      '[data-testid="cell-frame-title"] [title]',
    );

    const name = titleElement?.getAttribute('title');

    if (!name) {
      return;
    }

    result.push({
      name,
      element: row,
    });
  });

  return result;
}
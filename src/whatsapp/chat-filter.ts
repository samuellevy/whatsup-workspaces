import { getVisibleChats } from './chat-detector';

// Marks elements this extension has hidden, so we only ever touch our own changes.
const HIDDEN_DATA_ATTR = 'whatsupWorkspacesHidden';
// Rows are virtualized with a fixed `transform: translateY(Npx)` based on
// their index in the full (unfiltered) list, so hiding a row alone leaves a
// gap. We save the untouched transform here to always compute new offsets
// from the real original position, not from our own previous override.
const ORIGINAL_TRANSFORM_DATA_ATTR = 'whatsupWorkspacesOriginalTransform';

function getOriginalTransform(element: HTMLElement): string {
  return element.dataset[ORIGINAL_TRANSFORM_DATA_ATTR] ?? element.style.transform;
}

function getTranslateY(transform: string): number {
  const match = /translateY\((-?\d+(?:\.\d+)?)px\)/.exec(transform);
  return match ? parseFloat(match[1] ?? '0') : 0;
}

function getRowHeight(element: HTMLElement): number {
  return parseFloat(element.style.height) || element.getBoundingClientRect().height;
}

function hideRow(element: HTMLElement): void {
  element.dataset[HIDDEN_DATA_ATTR] = 'true';
  element.style.display = 'none';
}

function showRow(element: HTMLElement, translateY: number): void {
  delete element.dataset[HIDDEN_DATA_ATTR];
  element.style.removeProperty('display');

  if (element.dataset[ORIGINAL_TRANSFORM_DATA_ATTR] === undefined) {
    element.dataset[ORIGINAL_TRANSFORM_DATA_ATTR] = element.style.transform;
  }
  element.style.transform = `translateY(${translateY}px)`;
}

function restoreRow(element: HTMLElement): void {
  delete element.dataset[HIDDEN_DATA_ATTR];
  element.style.removeProperty('display');

  const originalTransform = element.dataset[ORIGINAL_TRANSFORM_DATA_ATTR];
  if (originalTransform !== undefined) {
    element.style.transform = originalTransform;
    delete element.dataset[ORIGINAL_TRANSFORM_DATA_ATTR];
  }
}

/** Hides rows that should be hidden, compacting the remaining ones so no gap is left behind. */
function applyVisibility(shouldShow: (name: string) => boolean): void {
  const rows = getVisibleChats()
    .map((chat) => {
      const originalTransform = getOriginalTransform(chat.element);
      return {
        ...chat,
        originalTransform,
        translateY: getTranslateY(originalTransform),
      };
    })
    .sort((a, b) => a.translateY - b.translateY);

  // Anchor to the topmost rendered row's original position (hidden or not),
  // otherwise hidden rows at the very top would still leave a gap above.
  let nextTranslateY = rows[0]?.translateY ?? 0;

  rows.forEach((row) => {
    if (!shouldShow(row.name)) {
      hideRow(row.element);
      return;
    }

    showRow(row.element, nextTranslateY);
    nextTranslateY += getRowHeight(row.element);
  });
}

/** Hides chats whose name is in `names`, restoring all others. */
export function hideChats(names: string[]): void {
  applyVisibility((name) => !names.includes(name));
}

/** Shows only chats whose name is in `visibleChatNames`, hiding all others. */
export function showOnlyChats(visibleChatNames: string[]): void {
  applyVisibility((name) => visibleChatNames.includes(name));
}

/** Restores every chat this extension may have hidden or repositioned. */
export function showAllChats(): void {
  const chats = getVisibleChats();

  chats.forEach((chat) => restoreRow(chat.element));
}

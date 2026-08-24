// Message type used between the popup and the WhatsApp Web content script.
export const GET_VISIBLE_CHATS_MESSAGE = 'whatsup-workspaces:get-visible-chats';

export interface GetVisibleChatsResponse {
  chatNames: string[];
}

/**
 * Messaging subsystem has been permanently removed from Carz Iraq.
 * All dealer <-> customer interactions are centered around Reverse Car Requests.
 */
export const useConversation = () => ({});
export const useConversationsList = () => ({ data: [], isLoading: false });
export const useGetOrCreateConversation = () => ({ mutate: () => {}, isPending: false });

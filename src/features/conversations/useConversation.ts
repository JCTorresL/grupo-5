import { FirebaseConfig } from "../Firebase.config";

import { child, get, getDatabase, orderByChild, query, ref, set, type DataSnapshot } from "firebase/database";

import { reserveSequentialId } from "../reserveSequentialId";
import type { ConversationsInterface } from "./conversation.interface";

const db = getDatabase(FirebaseConfig)

const collectionConversations = ref(db, 'conversations')
const conversationCounter = ref(db, 'counters/conversations')

export type FirebaseConversation = ConversationsInterface & { id: string };

const readConversation = (item: DataSnapshot): FirebaseConversation => {
    const { alerts, ...conversation } = item.val() as ConversationsInterface & { alerts?: string[] | string };

    return {
        ...conversation,
        alert: conversation.alert ?? (typeof alerts === 'string' ? [alerts] : alerts ?? []),
        id: item.key as string,
    };
};

const getConversations = async () => {

    const snapshot = await get(query(collectionConversations, orderByChild("startedAt")));

    const conversations: FirebaseConversation[] = [];

    snapshot.forEach((item) => {
        conversations.push(readConversation(item));
    });

    return conversations;

}

const getConversationById = async (id: string) => {

    const snapshot = await get(ref(db, `conversations/${id}`));
    if (!snapshot.exists()) return null;

    return readConversation(snapshot);

}

const colombianTimestamp = () =>
    new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().replace('Z', '-05:00');

const reserveConversationId = () =>
    reserveSequentialId(collectionConversations, conversationCounter, 'demo-');

const createConversation = async (conversation: ConversationsInterface, id?: string) => {

    const conversationId = id ?? await reserveConversationId();
    await set(child(collectionConversations, conversationId), conversation);
    return conversationId;

}

export {
    getConversations,
    getConversationById,
    createConversation,
    reserveConversationId,
    colombianTimestamp,
}

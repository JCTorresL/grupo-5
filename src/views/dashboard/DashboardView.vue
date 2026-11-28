<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';

import BubbleChat from '../../components/inventory/BubbleChat.vue';
import InputSearch from '../../components/UI/InputSearch.vue';
import Recording from '../../components/UI/Recording.vue';
import CreateOrderModal from '../../components/orders/CreateOrderModal.vue';
import { useElevenLabs, type OrderRequest, type OrderResult } from '../../features/chat/useElevenLabs';
import { createConversation } from '../../features/conversations/useConversation';
import type { ConversationMessage, ConversationsInterface } from '../../features/conversations/conversation.interface';

const isText = ref(true);
const draft = ref('');
const chat = ref<ConversationMessage[]>([]);
const messagesPanel = ref<HTMLElement | null>(null);
const saveError = ref('');
const orderRequest = shallowRef<OrderRequest | null>(null);

const openOrder = (request: Omit<OrderRequest, 'complete'>): Promise<OrderResult> => {
    if (orderRequest.value || request.signal.aborted) return Promise.resolve('no_disponible');

    return new Promise((resolve) => {
        const modalRequest: OrderRequest = {
            ...request,
            complete: (result) => {
                if (orderRequest.value === modalRequest) orderRequest.value = null;
                resolve(result);
            },
        };
        orderRequest.value = modalRequest;
    });
};

const saveConversation = async (conversation: ConversationsInterface, id?: Promise<string>) => {
    try {
        await createConversation(conversation, await id);
        saveError.value = '';
        return true;
    } catch {
        saveError.value = 'No se pudo guardar el historial de la conversación.';
        return false;
    }
};

const { status, mode, error, startSession, endSession, sendMessage } = useElevenLabs(chat, saveConversation, openOrder);
const busy = computed(() => status.value === 'connecting' || status.value === 'disconnecting');

watch(() => chat.value.length, () => {
    const panel = messagesPanel.value;
    if (panel) panel.scrollTop = panel.scrollHeight;
}, { flush: 'post' });

const onSend = async () => {
    const text = draft.value.trim();
    if (!text || busy.value) return;

    if (await sendMessage(text)) draft.value = '';
};

const switchMode = async (textMode: boolean) => {
    if (busy.value) return;

    await endSession();
    isText.value = textMode;
};
</script>

<template>
    <section class="relative isolate flex min-h-0 flex-1 flex-col">

        <div ref="messagesPanel" class="h-0 flex-1 space-y-2 overflow-y-auto" role="region" aria-label="Mensajes del chat" tabindex="0">
            <BubbleChat
                v-for="({ role, text }, i) in chat"
                :key="i"
                :is-agent="role === 'agente'"
                class="max-w-full wrap-anywhere"
                :class="{ 'ml-auto': role !== 'agente' }"
            >
                {{ text }}
            </BubbleChat>
        </div>

        <div class="shrink-0 pt-4">
            <p v-if="error" class="mb-2 text-sm text-red-300" role="alert">{{ error }}</p>
            <p v-if="saveError" class="mb-2 text-sm text-red-300" role="alert">{{ saveError }}</p>
            <InputSearch v-if="isText" v-model="draft" :busy="busy" @send="onSend" @voice="switchMode(false)" />

            <div v-else class="flex min-h-18 w-full items-center gap-2 rounded-full border border-white/10 px-3 py-2">
                <Recording :status="status" :mode="mode" @start="startSession(false)" @end="endSession" />
                <button
                    type="button"
                    class="relative z-10 shrink-0 cursor-pointer rounded-full bg-blue-500 p-2 text-white hover:bg-blue-600"
                    aria-label="Volver a escribir"
                    :disabled="busy"
                    @click="switchMode(true)"
                >

                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-message-square-text preview-icon">
                        <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>
                        <path d="M7 11h10"/>
                        <path d="M7 15h6"/>
                        <path d="M7 7h8"/>
                    </svg>
                </button>
            </div>
        </div>
        <CreateOrderModal v-if="orderRequest" v-bind="orderRequest" />
    </section>
</template>

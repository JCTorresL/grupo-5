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
    <section class="flex min-h-0 flex-1 flex-col gap-5">
        <header class="shrink-0">
            <h1 class="workspace-title">Asistente de inventario</h1>
            <p class="mt-1 text-sm text-ink-muted sm:text-base">Consulta existencias y gestiona pedidos desde el chat.</p>
        </header>

        <div class="workspace-card flex min-h-0 flex-1 flex-col">
            <header class="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3 sm:px-6">
                <span class="workspace-assistant-mark size-10 rounded-xl">
                    <svg class="size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 8V4H8m-2 9H4m16 0h-2m-8 0h.01m3.99 0h.01" />
                        <rect x="6" y="8" width="12" height="11" rx="3" />
                    </svg>
                </span>
                <span class="font-semibold">Jarvis</span>
            </header>

            <div ref="messagesPanel" class="workspace-scroll h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-workspace-focus sm:px-6" role="region" aria-label="Mensajes del chat" tabindex="0">
                <div v-if="!chat.length" class="flex min-h-full flex-col items-center justify-center rounded-xl border border-line bg-linear-to-br from-canvas via-sidebar to-primary-soft px-4 py-5 text-center sm:p-8">
                    <span class="workspace-assistant-mark mb-4 size-13 sm:mb-5 sm:size-16">
                        <svg class="size-7 sm:size-8" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                            <path d="m3.3 7 8.7 5 8.7-5m-8.7 15V12m-4.5-7.4 9 5.2" />
                        </svg>
                    </span>
                    <h2 class="text-xl font-bold tracking-ui-heading sm:text-2xl">¿Qué producto buscas?</h2>
                    <p class="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted sm:text-base">
                        Indica el SKU, la talla y la sede para consultar disponibilidad. Puedes escribir o usar el micrófono.
                    </p>
                </div>
                <BubbleChat
                    v-for="({ role, text }, i) in chat"
                    :key="i"
                    :is-agent="role === 'agente'"
                    :class="{ 'ml-auto': role !== 'agente' }"
                >
                    {{ text }}
                </BubbleChat>
            </div>

            <div class="shrink-0 border-t border-line px-4 py-3 sm:px-6 sm:py-4">
                <p v-if="error" class="workspace-error mb-2" role="alert">{{ error }}</p>
                <p v-if="saveError" class="workspace-error mb-2" role="alert">{{ saveError }}</p>
                <InputSearch v-if="isText" v-model="draft" :busy="busy" @send="onSend" @voice="switchMode(false)" />
                <div v-else class="workspace-composer">
                    <Recording :status="status" :mode="mode" @start="startSession(false)" @end="endSession" />
                    <button type="button" class="workspace-button workspace-icon-button rounded-full" aria-label="Volver a escribir" title="Volver a escribir" :disabled="busy" @click="switchMode(true)">
                        <svg class="size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2zM7 11h10M7 15h6M7 7h8" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
        <CreateOrderModal v-if="orderRequest" v-bind="orderRequest" />
    </section>
</template>

<template>
    <section class="space-y-5">
        <header>
            <h1 class="workspace-title">Conversaciones</h1>
            <p class="mt-1 text-sm text-ink-muted sm:text-base">Revisa el historial de consultas por texto y voz.</p>
        </header>

        <dl class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div class="workspace-metric col-span-2 sm:col-span-1">
                <dt>Total de conversaciones</dt><dd>{{ loading || loadError ? '—' : conversations.length }}</dd>
            </div>
            <div class="workspace-metric" data-tone="amber">
                <dt>Por voz</dt><dd>{{ loading || loadError ? '—' : voiceCount }}</dd>
            </div>
            <div class="workspace-metric" data-tone="violet">
                <dt>Por texto</dt><dd>{{ loading || loadError ? '—' : textCount }}</dd>
            </div>
        </dl>

        <div class="workspace-card">
            <div class="grid gap-3 border-b border-line px-4 py-4 sm:grid-cols-2 sm:gap-4 sm:px-5">
                <div>
                    <label for="conversation-start" class="mb-1.5 block text-sm font-semibold">Fecha inicial</label>
                    <input id="conversation-start" v-model="startDate" type="date" class="workspace-field" />
                </div>
                <div>
                    <label for="conversation-end" class="mb-1.5 block text-sm font-semibold">Fecha final</label>
                    <input id="conversation-end" v-model="endDate" type="date" class="workspace-field" />
                </div>
            </div>

            <p v-if="loading" class="workspace-notice" role="status">Cargando conversaciones…</p>
            <p v-else-if="loadError" class="workspace-error m-4" role="alert">{{ loadError }}</p>
            <p v-else-if="!filteredConversations.length" class="workspace-notice" role="status">
                {{ startDate || endDate ? 'No hay conversaciones en el rango de fechas seleccionado.' : 'Aún no hay conversaciones registradas.' }}
            </p>

            <template v-else>
                <div class="workspace-scroll overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-workspace-focus" role="region" aria-label="Tabla de conversaciones" tabindex="0">
                    <table class="workspace-table min-w-160">
                        <thead>
                            <tr>
                                <th scope="col">Fecha</th>
                                <th scope="col">Canal</th>
                                <th scope="col">Estado</th>
                                <th scope="col">Intención</th>
                                <th scope="col">Resultado</th>
                                <th scope="col">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="conversation in visibleConversations" :key="conversation.id">
                                <td class="max-w-40 wrap-anywhere text-ink-muted tabular-nums">{{ conversation.startedAt ?? '—' }}</td>
                                <td><span class="workspace-badge">{{ channelLabels[conversation.channel] ?? conversation.channel }}</span></td>
                                <td><span class="workspace-badge" :data-status="conversation.status">{{ conversation.status }}</span></td>
                                <td class="first-letter:uppercase">{{ conversation.intent?.replaceAll('_', ' ') ?? '—' }}</td>
                                <td>
                                    <span v-if="conversation.result" class="workspace-badge" :data-status="conversation.result">{{ conversation.result.replaceAll('_', ' ') }}</span>
                                    <template v-else>—</template>
                                </td>
                                <td><button type="button" class="workspace-button" :aria-label="'Ver conversación ' + conversation.id" :disabled="detailLoading" @click="openConversation(conversation.id)">Ver</button></td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <nav aria-label="Paginación de conversaciones" class="workspace-pagination">
                    <button type="button" class="workspace-button workspace-icon-button" aria-label="Página anterior" title="Página anterior" :disabled="page === 1" @click="page--">
                        <svg class="lucide lucide-chevron-left size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                    </button>
                    <span class="workspace-page-indicator" aria-live="polite">Página {{ page }} de {{ totalPages }}</span>
                    <button type="button" class="workspace-button workspace-icon-button" aria-label="Página siguiente" title="Página siguiente" :disabled="page === totalPages" @click="page++">
                        <svg class="lucide lucide-chevron-right size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                    </button>
                </nav>
            </template>
        </div>

        <p v-if="detailLoading" class="text-sm text-ink-muted" role="status">Cargando conversación…</p>
        <p v-if="detailError" class="workspace-error" role="alert">{{ detailError }}</p>

        <ConversationModal
            v-if="selectedConversation"
            :conversation="selectedConversation"
            @close="selectedConversation = null"
        />
    </section>
</template>

<script setup lang="ts">
import ConversationModal from '../../components/conversations/ConversationModal.vue';
import { getConversationById, getConversations } from '../../features/conversations/useConversation';

import { computed, onMounted, ref, watch } from 'vue';

const conversations = ref<Awaited<ReturnType<typeof getConversations>>>([]);
const startDate = ref('');
const endDate = ref('');
const page = ref(1);
const pageSize = 5;
const loading = ref(true);
const loadError = ref('');
const selectedConversation = ref<Awaited<ReturnType<typeof getConversationById>>>(null);
const detailLoading = ref(false);
const detailError = ref('');
const channelLabels: Partial<Record<string, string>> = { voice: 'voz', text: 'texto' };

const voiceCount = computed(() =>
    conversations.value.filter((conversation) => ['voice', 'voz'].includes(conversation.channel)).length
);
const textCount = computed(() =>
    conversations.value.filter((conversation) => ['text', 'texto'].includes(conversation.channel)).length
);

const filteredConversations = computed(() => conversations.value.filter((conversation) => {
    if (!startDate.value && !endDate.value) return true;
    if (typeof conversation.startedAt !== 'string') return false;

    const date = conversation.startedAt.slice(0, 10);
    return (!startDate.value || date >= startDate.value) &&
        (!endDate.value || date <= endDate.value);
}));

const totalPages = computed(() => Math.ceil(filteredConversations.value.length / pageSize));
const visibleConversations = computed(() => {
    const start = (page.value - 1) * pageSize;
    return filteredConversations.value.slice(start, start + pageSize);
});

watch([startDate, endDate], () => {
    page.value = 1;
});

const openConversation = async (id: string) => {
    detailLoading.value = true;
    detailError.value = '';

    try {
        selectedConversation.value = await getConversationById(id);
        if (!selectedConversation.value) detailError.value = 'La conversación ya no está disponible.';
    } catch {
        detailError.value = 'No se pudo cargar la conversación.';
    } finally {
        detailLoading.value = false;
    }
};

onMounted(async () => {
    try {
        conversations.value = await getConversations();
    } catch (error) {
        loadError.value = 'No se pudieron cargar las conversaciones.';
        console.error("No se pudieron cargar las conversaciones:", error);
    } finally {
        loading.value = false;
    }
})

</script>

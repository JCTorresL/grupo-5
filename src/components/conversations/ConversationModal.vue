<template>
    <dialog ref="dialog" class="workspace-dialog" aria-labelledby="conversation-detail-title" @close="emit('close')">
        <header class="workspace-dialog-header">
            <h2 id="conversation-detail-title">Detalle de la conversación</h2>
            <form method="dialog">
                <button type="submit" class="workspace-button workspace-button-danger workspace-icon-button rounded-full" aria-label="Cerrar" title="Cerrar" autofocus>
                    <svg class="lucide lucide-x size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 6-12 12" /><path d="m6 6 12 12" /></svg>
                </button>
            </form>
        </header>

        <div class="workspace-dialog-body" role="region" aria-label="Información y mensajes" tabindex="0">
            <dl>
                <dt>Código</dt><dd>{{ conversation.id }}</dd>
                <dt>Canal</dt><dd>{{ formatDisplayLabel(conversation.channel) }}</dd>
                <dt>Estado</dt><dd>{{ formatDisplayLabel(conversation.status) }}</dd>
                <dt>Intención</dt><dd>{{ formatDisplayLabel(conversation.intent) }}</dd>
                <dt>Resultado</dt><dd>{{ formatDisplayLabel(conversation.result) }}</dd>
                <dt>Inicio</dt><dd>{{ formatDisplayDate(conversation.startedAt) }}</dd>
                <dt>Fin</dt><dd>{{ formatDisplayDate(conversation.endedAt) }}</dd>
                <dt>Alertas</dt><dd>{{ alertText }}</dd>
            </dl>

            <section v-if="conversation.query" class="workspace-dialog-block mt-5">
                <h3>Consulta de inventario</h3>
                <dl>
                    <dt>SKU</dt><dd>{{ conversation.query.sku }}</dd>
                    <dt>Sucursal</dt><dd>{{ conversation.query.branch }}</dd>
                    <dt>Unidades disponibles</dt><dd>{{ conversation.query.availableUnits }}</dd>
                    <dt>ID del registro</dt><dd>{{ conversation.query.recordId }}</dd>
                    <dt>Última actualización</dt><dd>{{ formatDisplayDate(conversation.query.lastUpdated) }}</dd>
                </dl>
            </section>

            <h3 id="conversation-messages-title" class="mt-5">Mensajes</h3>
            <ol v-if="messages.length" class="space-y-3 rounded-xl border border-line bg-canvas p-3 text-sm" aria-labelledby="conversation-messages-title">
                <li v-for="(message, index) in messages" :key="index" class="rounded-xl border border-line bg-surface p-3">
                    <strong class="text-workspace-focus">{{ message.role }}</strong>
                    <p class="mt-1 whitespace-pre-wrap">{{ message.text }}</p>
                </li>
            </ol>
            <p v-else class="text-sm text-ink-muted">Sin mensajes.</p>
        </div>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { formatDisplayDate, formatDisplayLabel } from '../UI/formatDisplay';

import type { FirebaseConversation } from '../../features/conversations/useConversation';

const props = defineProps<{ conversation: FirebaseConversation }>();
const emit = defineEmits<{ close: [] }>();

const dialog = ref<HTMLDialogElement | null>(null);
const messages = computed(() => Object.values(props.conversation.messages ?? {}).filter((message) => message != null));
const alertText = computed(() => {
    const value = props.conversation.alert;
    return Array.isArray(value) ? value.map(formatDisplayLabel).join(', ') || 'Sin alertas' : value ? formatDisplayLabel(value) : 'Sin alertas';
});

onMounted(() => dialog.value?.showModal());
</script>

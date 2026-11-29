<script setup lang="ts">
import type { Mode, Status } from '@elevenlabs/client';

defineProps<{ status: Status; mode: Mode }>();
const emit = defineEmits<{ start: []; end: [] }>();
</script>

<template>
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <button
            v-if="status === 'disconnected'"
            type="button"
            class="workspace-button workspace-icon-button rounded-full border-positive/50 bg-positive-soft text-positive enabled:hover:border-positive enabled:hover:bg-positive/25"
            aria-label="Iniciar llamada"
            title="Iniciar llamada"
            @click="emit('start')"
        >
            <svg class="lucide lucide-phone size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
            </svg>
        </button>
        <button
            v-else-if="status === 'connected'"
            type="button"
            class="workspace-button workspace-button-danger workspace-icon-button rounded-full"
            aria-label="Terminar llamada"
            title="Terminar llamada"
            @click="emit('end')"
        >
            <svg class="lucide lucide-phone-off size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272" />
                <path d="M22 2 2 22" />
                <path d="M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473" />
            </svg>
        </button>
        <span class="text-sm text-ink-muted" role="status">
            <template v-if="status === 'connecting'">Conectando…</template>
            <template v-else-if="status === 'disconnecting'">Terminando…</template>
            <template v-else-if="status === 'connected'">{{ mode === 'speaking' ? 'El agente está hablando' : 'Escuchando…' }}</template>
        </span>
    </div>
</template>

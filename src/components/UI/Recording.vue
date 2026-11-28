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
            class="rounded-full bg-blue-500 px-3 py-2 text-white hover:bg-blue-600"
            @click="emit('start')"
        >
            Iniciar llamada
        </button>
        <button
            v-else-if="status === 'connected'"
            type="button"
            class="rounded-full border border-white/20 px-3 py-2 hover:bg-white/10"
            @click="emit('end')"
        >
            Terminar llamada
        </button>
        <span class="text-sm text-white/70" role="status">
            <template v-if="status === 'connecting'">Conectando…</template>
            <template v-else-if="status === 'disconnecting'">Terminando…</template>
            <template v-else-if="status === 'connected'">{{ mode === 'speaking' ? 'El agente está hablando' : 'Escuchando…' }}</template>
        </span>
    </div>
</template>

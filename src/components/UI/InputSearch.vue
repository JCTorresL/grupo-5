<template>
    <form class="workspace-composer" @submit.prevent="emit('send')">
        <input
            v-model="message"
            type="text"
            class="min-h-11 min-w-0 flex-1 rounded-ui-control px-2 text-base text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-workspace-focus disabled:opacity-60"
            aria-label="Mensaje"
            placeholder="Escribe un mensaje…"
            :disabled="busy"
        />
        <button class="workspace-button workspace-icon-button rounded-full" type="button" aria-label="Cambiar a voz" title="Cambiar a voz" :disabled="busy" @click="emit('voice')">
            <svg class="size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 19v3"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <rect x="9" y="2" width="6" height="13" rx="3"/>
            </svg>
        </button>
        <button
            type="submit"
            class="workspace-button workspace-button-primary workspace-icon-button rounded-full"
            aria-label="Enviar mensaje"
            title="Enviar mensaje"
            :disabled="busy || !message.trim()"
        >
            <svg class="lucide lucide-arrow-up size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m5 12 7-7 7 7" /><path d="M12 19V5" />
            </svg>
        </button>
    </form>
</template>

<script setup lang="ts">
defineProps<{ busy: boolean }>();
const message = defineModel<string>({ required: true });
const emit = defineEmits<{ send: []; voice: [] }>();
</script>

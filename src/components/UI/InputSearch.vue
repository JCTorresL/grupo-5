<template>
    <form class="border border-white/10 rounded-full flex gap-2 px-3 py-2" @submit.prevent="emit('send')">
        <input
            v-model="message"
            type="text"
            class="min-w-0 w-full pl-1 focus:outline-none"
            aria-label="Mensaje"
            placeholder="Escribe un mensaje…"
            :disabled="busy"
        />
        <button
            type="submit"
            class="rounded-full bg-blue-500 px-3 py-2 text-white enabled:hover:bg-blue-600 disabled:opacity-50"
            :disabled="busy || !message.trim()"
        >
            Enviar
        </button>
        <button class="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-full cursor-pointer" type="button" aria-label="Cambiar a voz" :disabled="busy" @click="emit('voice')">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-mic preview-icon">
                <path d="M12 19v3"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <rect x="9" y="2" width="6" height="13" rx="3"/>
            </svg>
        </button>
    </form>
</template>

<script setup lang="ts">
defineProps<{ busy: boolean }>();
const message = defineModel<string>({ required: true });
const emit = defineEmits<{ send: []; voice: [] }>();
</script>

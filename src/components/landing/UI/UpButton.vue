<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps<{
    targetId: string;
}>();

const isVisible = ref(false);

function updateVisibility() {
    isVisible.value = window.scrollY >= 400;
}

function scrollToTop() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.getElementById(props.targetId)?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'instant' : 'smooth' });
}

onMounted(() => {
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
});

onBeforeUnmount(() => {
    window.removeEventListener('scroll', updateVisibility);
});
</script>

<template>
    <Transition
        enter-active-class="motion-safe:transition motion-safe:duration-200 motion-safe:ease-out"
        enter-from-class="motion-safe:translate-y-3 motion-safe:scale-95 motion-safe:opacity-0"
        leave-active-class="motion-safe:transition motion-safe:duration-150 motion-safe:ease-in"
        leave-to-class="motion-safe:translate-y-2 motion-safe:opacity-0"
    >
        <button
            v-if="isVisible"
            type="button"
            aria-label="Volver arriba"
            class="workspace-button fixed z-40 grid size-12 place-items-center rounded-2xl border-white/25 bg-sidebar/80 p-0 shadow-lg shadow-black/35 backdrop-blur-sm hover:border-field-edge hover:bg-white/14 sm:size-13 [--up-button-inset:1rem] sm:[--up-button-inset:1.5rem] bottom-[calc(var(--up-button-inset)+env(safe-area-inset-bottom,0px))] right-[calc(var(--up-button-inset)+env(safe-area-inset-right,0px))]"
            @click="scrollToTop"
        >
            <svg aria-hidden="true" class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m18 15-6-6-6 6" />
            </svg>
        </button>
    </Transition>
</template>

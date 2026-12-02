<script setup lang="ts">
import { LogOut } from '../features/auth/useAuth';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, RouterView, useRoute } from 'vue-router';
import router from '../router';

const route = useRoute();

const isSidebarOpen = ref(false);
const menuButton = ref<HTMLButtonElement | null>(null);

const desktopQuery = window.matchMedia('(min-width: 1024px)');
const isDesktop = ref(desktopQuery.matches);

function closeSidebar(restoreFocus = true): void {
    if (!isSidebarOpen.value) {
        return;
    }

    isSidebarOpen.value = false;

    if (restoreFocus && !isDesktop.value) {
        void nextTick(() => menuButton.value?.focus());
    }
}

function toggleSidebar(): void {
    isSidebarOpen.value = !isSidebarOpen.value;
}

async function handleLogout(): Promise<void> {

    closeSidebar(false);
    await LogOut();
    router.push({ name: 'landing' });

}

// Bloquea el scroll del fondo solo cuando el panel móvil está abierto.
watch(isSidebarOpen, (isOpen) => {
    document.body.style.overflow = isOpen && !isDesktop.value ? 'hidden' : '';
});

// Al navegar a otra sección, se cierra el panel en móvil.
watch(() => route.fullPath, () => closeSidebar());

function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
        closeSidebar();
    }
}// Si se agranda la ventana hasta escritorio, se cierra el panel móvil.
function handleDesktopChange(event: MediaQueryListEvent): void {
    isDesktop.value = event.matches;

    if (event.matches) {
        closeSidebar();
    }
}

onMounted(() => {
    window.addEventListener('keydown', handleKeydown);
    desktopQuery.addEventListener('change', handleDesktopChange);
});

onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown);
    desktopQuery.removeEventListener('change', handleDesktopChange);
    document.body.style.overflow = '';
});
</script>

<template>
    <div class="app-theme workspace-shell flex min-h-dvh" :class="{ 'h-dvh': route.name === 'admin' }">
        <Transition
            enter-active-class="transition-opacity duration-200 motion-reduce:transition-none"
            enter-from-class="opacity-0"
            leave-active-class="transition-opacity duration-200 motion-reduce:transition-none"
            leave-to-class="opacity-0"
        >
            <div
                v-if="isSidebarOpen"
                class="fixed inset-0 z-40 bg-black/65 lg:hidden"
                aria-hidden="true"
                @click="closeSidebar()"
            />
        </Transition>

        <aside
            id="app-sidebar"
            class="workspace-sidebar fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] shrink-0 flex-col text-white transition-transform duration-300 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:translate-x-0"
            :class="isSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
            :inert="!isSidebarOpen && !isDesktop ? true : undefined"
        >
            <div class="mx-4 flex items-center justify-between gap-2 border-b border-white/15 px-1 py-5">
                <RouterLink to="/dashboard" class="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" @click="closeSidebar()">
                    <img src="/logo.png" alt="" width="48" height="48" class="size-12 shrink-0 rounded-xl bg-white object-contain" />
                    <span class="text-lg font-bold tracking-tight">IA Stock</span>
                </RouterLink>
                <button
                    type="button"
                    class="grid size-11 cursor-pointer place-items-center rounded-lg text-ink-muted hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:hidden"
                    aria-label="Cerrar menú"
                    @click="closeSidebar()"
                >
                    <svg class="size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <nav aria-label="Navegación principal" class="workspace-scroll flex-1 space-y-1 overflow-y-auto px-4 py-5">
                <RouterLink :to="{ name: 'admin' }" class="workspace-link">
                    <svg xmlns="http://www.w3.org/2000/svg" class="lucide lucide-bot-message-square size-5 shrink-0" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 6V2H8" /><path d="M15 11v2" /><path d="M2 12h2" /><path d="M20 12h2" />
                        <path d="M20 16a2 2 0 0 1-2 2H8.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 4 20.286V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z" />
                        <path d="M9 11v2" />
                    </svg>
                    Asistente
                </RouterLink>
                <RouterLink :to="{ name: 'conversation' }" class="workspace-link">
                    <svg class="size-5 shrink-0" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
                        <path d="M7 11h10M7 15h6M7 7h8" />
                    </svg>
                    Conversaciones
                </RouterLink>
                <RouterLink :to="{ name: 'order' }" class="workspace-link">
                    <svg class="size-5 shrink-0" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                        <circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" />
                    </svg>
                    Pedidos
                </RouterLink>
                <RouterLink :to="{ name: 'reports' }" class="workspace-link" active-class="workspace-link-section-active">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chart-column preview-icon">
                        <path d="M3 3v16a2 2 0 0 0 2 2h16"/>
                        <path d="M18 17V9"/><path d="M13 17V5"/>
                        <path d="M8 17v-3"/>
                    </svg>
                    Reportes
                </RouterLink>
            </nav>

            <div class="mx-4 border-t border-white/15 py-4">
                <button type="button" class="workspace-link workspace-button-danger w-full cursor-pointer border" @click="handleLogout">
                    <svg class="size-5 shrink-0" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 4 5 5-5 5m5-5H9" />
                    </svg>
                    Cerrar sesión
                </button>
            </div>
        </aside>

        <div class="flex min-w-0 flex-1 flex-col">
            <header class="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-canvas/85 px-4 py-2 backdrop-blur-md lg:hidden">
                <button
                    ref="menuButton"
                    type="button"
                    class="workspace-button workspace-icon-button"
                    aria-label="Abrir menú"
                    aria-controls="app-sidebar"
                    :aria-expanded="isSidebarOpen"
                    @click="toggleSidebar"
                >
                    <svg class="size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                <span class="text-base font-bold tracking-tight">IA Stock</span>
            </header>
            <main class="flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-6 sm:py-7 xl:px-10 xl:py-9">
                <div class="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col">
                    <RouterView />
                </div>
            </main>
        </div>
    </div>
</template>

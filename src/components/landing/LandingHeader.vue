<template>
    <header class="absolute inset-x-0 top-0 z-10 border-b border-white/12">
        <nav aria-label="Navegación principal" class="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-ui-gutter py-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:py-4">
            <RouterLink :to="{ name: 'landing' }" class="col-start-1 row-start-1 inline-flex min-h-11 items-center gap-2.5 justify-self-start rounded-ui-control text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-workspace-focus">
                <img src="/logo.png" alt="" width="1254" height="1254" class="size-10 rounded-lg bg-white object-contain" />
                IA Stock
            </RouterLink>

            <div class="col-span-2 col-start-1 row-start-2 flex items-center justify-between gap-x-3 text-sm font-semibold text-ink-muted sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:justify-center sm:gap-x-7">
                <RouterLink :to="{ name: 'landing', hash: '#funciones' }" class="inline-flex min-h-11 items-center rounded hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-workspace-focus">Funciones</RouterLink>
                <RouterLink :to="{ name: 'landing', hash: '#planes' }" class="inline-flex min-h-11 items-center rounded hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-workspace-focus">Planes</RouterLink>
                <RouterLink :to="{ name: 'landing', hash: '#soporte' }" class="inline-flex min-h-11 items-center rounded hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-workspace-focus">Soporte</RouterLink>
            </div>

            <RouterLink :to="{ name: 'login' }" class="workspace-button col-start-2 row-start-1 justify-self-end rounded-full border-white/25 bg-transparent px-4 hover:border-field-edge hover:bg-white/14 sm:col-start-3 sm:px-5">Iniciar sesión</RouterLink>
        </nav>
    </header>
</template>

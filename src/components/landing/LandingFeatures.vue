<script setup lang="ts">
const features = [
    {
        title: 'Consulta por sede',
        description: 'Busca por nombre o SKU y filtra por talla, color o ciudad para ver dónde quedan unidades.',
        icon: 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
    },
    {
        title: 'Confirma antes de ofrecer',
        description: 'Si quedan una o dos unidades, confirma las existencias con la sucursal antes de comprometer la entrega.',
        icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10',
    },
    {
        title: 'Gestiona pedidos',
        description: 'Registra pedidos para domicilio o recogida en sucursal y revisa el historial de conversaciones.',
        icon: 'M12 22l8-4.5a2 2 0 0 0 1-1.7V8.2a2 2 0 0 0-1-1.7L13 2.6a2 2 0 0 0-2 0L4 6.5a2 2 0 0 0-1 1.7v7.6a2 2 0 0 0 1 1.7L12 22Zm0 0V12m0 0 8.7-5M12 12 3.3 7M7.5 4.6l9 5.1',
    },
]
</script>

<template>
    <section id="funciones" aria-labelledby="landing-features" class="mx-auto max-w-6xl scroll-mt-6 px-ui-gutter pt-8 pb-14 sm:pt-12 sm:pb-20 lg:pb-24">
        <div data-landing-reveal class="mx-auto max-w-2xl text-center">
            <h2 id="landing-features" class="text-ui-title font-semibold tracking-ui-heading sm:text-4xl lg:text-5xl">De la consulta al pedido</h2>
            <p class="mx-auto mt-4 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">Responde al cliente con la disponibilidad de tus tiendas y continúa con el pedido si quiere comprar.</p>
        </div>
        <ul class="mt-9 grid gap-9 sm:mt-14 lg:gap-12">
                <li v-for="(feature, index) in features" :key="feature.title" data-landing-reveal class="grid items-center gap-4 sm:grid-cols-2 sm:gap-9 lg:gap-18">
                    <div class="py-1 sm:pl-6 lg:pl-10" :class="{ 'sm:col-start-2 sm:row-start-1': index % 2 === 1 }">
                        <div aria-hidden="true" class="mb-4 h-0.5 w-10 rounded-full bg-accent"></div>
                        <h3 class="text-2xl font-semibold tracking-ui-heading sm:text-3xl">{{ feature.title }}</h3>
                        <p class="mt-3 max-w-sm leading-relaxed text-ink-muted">{{ feature.description }}</p>
                    </div>
                    <div
                        aria-hidden="true"
                        class="grid min-h-32 place-items-center overflow-hidden rounded-ui-panel border border-line bg-surface text-workspace-focus bg-[radial-gradient(color-mix(in_srgb,var(--brand-blue-light)_18%,transparent)_1px,transparent_1px)] bg-size-[1rem_1rem] sm:min-h-42"
                        :class="{ 'sm:col-start-1 sm:row-start-1': index % 2 === 1 }"
                    >
                        <span class="grid size-20 place-items-center rounded-3xl bg-primary-soft shadow-lg shadow-black/25 ring-1 ring-workspace-focus/20 sm:size-24">
                            <svg class="size-10 sm:size-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                                <path :d="feature.icon" />
                            </svg>
                        </span>
                    </div>
                </li>
            </ul>
    </section>
</template>

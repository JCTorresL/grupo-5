<script setup lang="ts">
const questions = [
    {
        title: '¿Cómo busco un producto?',
        answer: 'Escribe o di el nombre del producto o su SKU. Puedes indicar la talla, el color y la ciudad para acotar la búsqueda.',
    },
    {
        title: '¿Puedo registrar un pedido para recogerlo en tienda?',
        answer: 'Sí. Puedes registrar un pedido para recoger en sucursal o solicitar entrega a domicilio.',
    },
    {
        title: '¿IA Stock reemplaza el sistema de caja?',
        answer: 'IA Stock se usa para consultar inventario y gestionar pedidos. Sigue usando tu sistema de caja para facturar.',
    },
]
</script>

<template>
    <section id="soporte" aria-labelledby="landing-support" class="scroll-mt-6">
        <div class="mx-auto max-w-6xl px-ui-gutter py-14 sm:py-20">
            <div>
                <h2 id="landing-support" class="text-center text-ui-title font-semibold tracking-ui-heading sm:text-4xl lg:text-5xl">Preguntas frecuentes</h2>
                <div class="mx-auto mt-7 max-w-3xl divide-y divide-line border-y border-line sm:mt-9">
                    <details v-for="question in questions" :key="question.title" class="group">
                        <summary class="flex min-h-ui-control cursor-pointer list-none items-center justify-between gap-4 rounded py-3 font-medium hover:text-workspace-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-workspace-focus [&::-webkit-details-marker]:hidden">
                            {{ question.title }}
                            <span aria-hidden="true" class="shrink-0 text-xl leading-none text-workspace-focus group-open:hidden">+</span>
                            <span aria-hidden="true" class="hidden shrink-0 text-xl leading-none text-workspace-focus group-open:inline">−</span>
                        </summary>
                        <p class="pb-4 leading-relaxed text-ink-muted">{{ question.answer }}</p>
                    </details>
                </div>
            </div>
        </div>
    </section>
</template>

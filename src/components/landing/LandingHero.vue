<template>
    <section aria-labelledby="landing-title" class="relative isolate">
        <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 opacity-35 bg-size-[3.5rem_3.5rem]"></div>
        <div class="mx-auto grid max-w-7xl items-center gap-4 px-ui-gutter pt-8 pb-16 sm:gap-6 sm:pt-12 sm:pb-22 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:pt-8 lg:pb-24">
            <div>
                <p data-landing-intro class="text-sm font-semibold tracking-[0.14em] text-workspace-focus uppercase">Inventario multisucursal</p>
                <h1 id="landing-title" data-landing-intro class="mt-4 max-w-[14ch] text-[clamp(2.5rem,5.5vw,5rem)] leading-[1.03] font-semibold tracking-ui-heading text-balance">
                    El inventario de tus tiendas, <span class="text-workspace-focus">en un solo lugar.</span>
                </h1>
                <p data-landing-intro class="mt-5 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg">
                    Busca productos por voz o texto, encuentra la sucursal con existencias y registra el pedido desde IA Stock.
                </p>
                <RouterLink :to="{ name: 'login' }" data-landing-intro class="workspace-button workspace-button-primary mt-7 min-h-ui-control rounded-full px-7 hover:bg-white">
                    Ingresar a IA Stock
                </RouterLink>
            </div>

            <img
                data-landing-illustration
                src="/landing-inventario.png"
                alt="Tres tiendas de ropa conectadas a un mismo centro de inventario"
                width="1254"
                height="1254"
                fetchpriority="high"
                class="mx-auto block h-auto w-full max-w-sm sm:max-w-lg lg:max-w-136"
            />
        </div>
        <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-canvas [clip-path:polygon(0_100%,100%_0,100%_100%)] sm:h-20 lg:h-24"></div>
    </section>
</template>

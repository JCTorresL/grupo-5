<script setup lang="ts">
import { reactive } from 'vue';
import router from '../../router/index.ts';

import Input from '../../components/UI/Input.vue';
import Button from '../../components/UI/Button.vue';

import { LogIn } from '../../features/auth/useAuth.ts';

const credentials = reactive({
    username: '',
    password: '',
});

function handleSubmit() {

    if (!credentials.username.trim() || !credentials.password) {
        return alert('Completa todos los campos.')
    }

    LogIn(credentials.username, credentials.password)
        .then(() => {
            router.push({ name: 'admin' });
        })
        .catch((error) => {
            console.error('Login failed:', error);
        });

}
</script>

<template>
    <main class="app-theme login-background grid min-h-dvh w-full place-items-center px-ui-gutter py-8 sm:py-12">
        <section class="login-panel grid w-full max-w-md md:max-w-5xl md:grid-cols-2 lg:min-h-116" aria-labelledby="login-title">
            <div class="flex flex-col justify-between gap-8 p-6 sm:p-8 md:p-ui-panel lg:p-14">
                <img
                    src="/logo.png"
                    alt="IA Stock"
                    width="68"
                    height="68"
                    class="size-15 rounded-ui-control bg-white object-contain md:size-20"
                />
                <div class="hidden md:block">
                    <p class="text-ui-title font-bold tracking-ui-heading lg:text-4xl">Inventario por sede</p>
                    <p class="mt-3 max-w-xs text-sm leading-relaxed text-ink-muted lg:text-base">Consulta existencias por SKU y talla, y gestiona tus pedidos desde IA Stock.</p>
                </div>
            </div>

            <div class="login-form-panel flex flex-col justify-center p-6 sm:p-8 md:p-ui-panel lg:p-14">
                <h1 id="login-title" class="text-ui-title font-bold tracking-ui-heading lg:text-4xl">Iniciar sesión</h1>
                <form class="mt-7 grid gap-5 lg:mt-8 lg:gap-6" @submit.prevent="handleSubmit">
                    <div class="space-y-1">
                        <label for="username" class="block text-ui-label font-medium">Usuario</label>
                        <Input id="username" v-model="credentials.username" class="lg:min-h-13" autocomplete="username" placeholder="Ingresa tu usuario" />
                    </div>

                    <div class="space-y-1">
                        <label for="password" class="block text-ui-label font-medium">Contraseña</label>
                        <Input id="password" v-model="credentials.password" class="lg:min-h-13" type="password" autocomplete="current-password" placeholder="Ingresa tu contraseña" />
                    </div>

                    <Button type="submit" class="mt-2 w-full lg:min-h-13">Iniciar sesión</Button>
                </form>
                <RouterLink
                    :to="{ name: 'landing' }"
                    class="mt-2 inline-flex min-h-11 items-center self-center rounded-lg px-3 text-sm font-medium text-ink-muted underline-offset-4 hover:text-workspace-focus hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-workspace-focus"
                >
                    Volver al inicio
                </RouterLink>
            </div>
        </section>
    </main>
</template>

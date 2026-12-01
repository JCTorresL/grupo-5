<script setup lang="ts">
import LandingHeader from '../../components/landing/LandingHeader.vue'
import LandingHero from '../../components/landing/LandingHero.vue'
import LandingFeatures from '../../components/landing/LandingFeatures.vue'
import LandingPlans from '../../components/landing/LandingPlans.vue'
import LandingSupport from '../../components/landing/LandingSupport.vue'
import LandingFooter from '../../components/landing/LandingFooter.vue'
import LandingPqr from '../../components/landing/LandingPqr.vue'
</script>

<template>
    <div class="app-theme min-h-dvh">
        <LandingHeader />
        <main>
            <div class="login-background relative overflow-hidden pt-32 sm:pt-21">
                <LandingHero />
            </div>
            <div class="bg-canvas">
                <LandingFeatures />
                <LandingPlans />
                <LandingSupport />
            </div>
        </main>
        <div class="login-background">
            <LandingPqr />
            <LandingFooter />
        </div>
    </div>
</template>

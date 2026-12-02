<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { gsap as Gsap } from 'gsap'
import LandingHeader from '../../components/landing/LandingHeader.vue'
import LandingHero from '../../components/landing/LandingHero.vue'
import LandingFeatures from '../../components/landing/LandingFeatures.vue'
import LandingPlans from '../../components/landing/LandingPlans.vue'
import LandingSupport from '../../components/landing/LandingSupport.vue'
import LandingFooter from '../../components/landing/LandingFooter.vue'
import LandingPqr from '../../components/landing/LandingPqr.vue'
import UpButton from '../../components/landing/UI/UpButton.vue'

const landingPage = ref<HTMLElement | null>(null)
let landingMotion: ReturnType<typeof Gsap.matchMedia> | undefined

onMounted(async () => {
    const page = landingPage.value
    if (!page) return

    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
    ])
    if (!page.isConnected) return

    gsap.registerPlugin(ScrollTrigger)
    landingMotion = gsap.matchMedia()
    landingMotion.add('(prefers-reduced-motion: no-preference)', () => {
        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
        intro
            .from(page.querySelectorAll('[data-landing-intro]'), {
                opacity: 0,
                y: 34,
                duration: 0.8,
                stagger: 0.15,
                clearProps: 'opacity,transform',
            })
            .from(page.querySelector('[data-landing-illustration]'), {
                opacity: 0.15,
                scale: 0.88,
                y: 38,
                duration: 1.05,
                clearProps: 'opacity,transform',
            }, 0.18)

        for (const section of page.querySelectorAll('[data-landing-reveal]')) {
            gsap.from(section, {
                opacity: 0.25,
                y: 38,
                duration: 0.75,
                ease: 'power3.out',
                clearProps: 'opacity,transform',
                scrollTrigger: {
                    trigger: section,
                    start: 'top 90%',
                    toggleActions: 'restart none none reset',
                },
            })
        }
    })
})

onBeforeUnmount(() => {
    landingMotion?.revert()
})
</script>

<template>
    <div id="landing-top" ref="landingPage" tabindex="-1" class="app-theme min-h-dvh focus:outline-none">
        <LandingHeader />
        <main>
            <div class="login-background relative overflow-hidden pt-32 sm:pt-21">
                <LandingHero />
            </div>
            <div class="bg-canvas">
                <LandingFeatures />
                <LandingPlans data-landing-reveal />
                <LandingSupport data-landing-reveal />
            </div>
        </main>
        <div class="login-background">
            <LandingPqr data-landing-reveal />
            <LandingFooter />
        </div>
        <UpButton target-id="landing-top" />
    </div>
</template>

<template>
    <div class="w-fit max-w-[min(36rem,90%)] rounded-2xl px-4 py-3 text-ui-body wrap-anywhere whitespace-pre-wrap" :class="props.isAgent ? 'rounded-bl-sm border border-line bg-canvas text-ink' : 'rounded-br-sm bg-primary text-on-primary'">
        <slot />
    </div>
</template>

<script setup lang="ts">

const props = defineProps({
    isAgent: {
        type: Boolean
    }
})

</script>

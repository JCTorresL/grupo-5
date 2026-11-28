<template>
    <div :class="props.isAgent ? 'p-3 bg-red-500 rounded-t-lg rounded-br-lg break-word text-white w-140 overflow-hidden' : 'p-3 bg-blue-500 rounded-t-lg rounded-bl-lg break-word text-white w-140 overflow-hidden'">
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

<style scoped>

</style>
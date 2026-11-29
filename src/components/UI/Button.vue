<script setup lang="ts">
withDefaults(defineProps<{
    type?: 'button' | 'submit' | 'reset';
}>(), {
    type: 'button',
});
</script>

<template>
    <button
        :type="type"
        class="workspace-button workspace-button-primary min-h-ui-control"
    >
        <slot />
    </button>
</template>

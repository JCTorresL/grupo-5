<script setup lang="ts">
withDefaults(defineProps<{
    modelValue?: string | number;
    type?: string;
}>(), {
    type: 'text',
});

defineEmits<{
    'update:modelValue': [value: string];
}>();
</script>

<template>
    <input
        :type="type"
        :value="modelValue"
        class="workspace-field min-h-ui-control"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
</template>

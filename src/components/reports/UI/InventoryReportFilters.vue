<script setup lang="ts">
defineProps<{
    products: string[];
}>();

const selectedProduct = defineModel<string>({ required: true });
</script>

<template>
    <div class="workspace-card p-4 sm:p-5">
        <div class="max-w-sm">
            <label for="inventory-report-product" class="mb-1.5 block text-sm font-semibold">Producto</label>
            <select id="inventory-report-product" v-model="selectedProduct" :disabled="!products.length" class="workspace-field">
                <option value="" disabled>Selecciona un producto</option>
                <option v-for="product in products" :key="product" :value="product">{{ product }}</option>
            </select>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';

import type { OrderRequest } from '../../features/chat/useElevenLabs';
import { colombianTimestamp } from '../../features/conversations/useConversation';
import { StockUnavailableError } from '../../features/inventory/useInventory';
import { fulfillmentMethods, type Customer, type Order } from '../../features/orders/orders.interface';
import { createOrder, getOrderOptions, StockRestoreError } from '../../features/orders/useOrders';

const props = defineProps<OrderRequest>();
const DELIVERY_FEE = 6000;

const dialog = ref<HTMLDialogElement | null>(null);
const customer = ref<Customer>({ name: '', email: '', phone: '', address: '' });
const quantity = ref(1);
const branchName = ref('');
const fulfillmentMethod = ref<Order['fulfillmentMethod']>('entregado');
const options = shallowRef<Awaited<ReturnType<typeof getOrderOptions>> | null>(null);
const working = ref(false);
const stockNeedsReview = ref(false);
const error = ref('');

const branches = computed(() => options.value?.branches.filter(({ product }) =>
    product.availableUnits >= quantity.value
) ?? []);
const selectedBranch = computed(() => branches.value.find(({ product }) => product.branch === branchName.value));
const deliveryFee = computed(() => fulfillmentMethod.value === 'recogida en tienda' ? 0 : DELIVERY_FEE);
const formattedPrice = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' });

const detailsMissing = computed(() => {
    if (!options.value || !selectedBranch.value) return '';
    if (!selectedBranch.value.dispatchBranch) return 'Falta el correo de despacho de esta sucursal.';
    if (options.value.unitPrice == null) return 'El producto no tiene un precio configurado.';
    return '';
});

const cancel = () => {
    if (!working.value) props.complete('cancelado');
};

const loadOptions = async () => {
    try {
        const optionsFound = await getOrderOptions(props.selection.sku, props.selection.size);
        if (props.signal.aborted) return;

        options.value = optionsFound;
        const suggested = optionsFound.branches.find(({ product }) =>
            product.branch.trim().toLowerCase() === props.selection.branch.toLowerCase()
        );

        if (suggested) {
            branchName.value = suggested.product.branch;
        } else if (!props.selection.branch && optionsFound.branches.length === 1) {
            branchName.value = optionsFound.branches[0]?.product.branch ?? '';
        }
    } catch {
        error.value = 'No se pudo consultar la disponibilidad del producto.';
    }
};

const submit = async () => {
    const selected = selectedBranch.value;
    const unitPrice = options.value?.unitPrice;
    const fee = deliveryFee.value;
    if (working.value || stockNeedsReview.value || !selected?.dispatchBranch || unitPrice == null) return;
    if (!Number.isSafeInteger(quantity.value) || quantity.value < 1 || detailsMissing.value) return;

    working.value = true;
    error.value = '';
    const orderQuantity = quantity.value;

    try {
        const latest = await getOrderOptions(props.selection.sku, props.selection.size);
        options.value = latest;

        const branch = latest.branches.find(({ product }) => product.branch === selected.product.branch);
        if (!branch || branch.product.availableUnits < orderQuantity) {
            error.value = 'Ya no hay suficientes unidades en esa sucursal. Elige otra sucursal o cantidad.';
            return;
        }

        const method = fulfillmentMethod.value;
        if (!branch.dispatchBranch || latest.unitPrice == null) return;
        if (latest.unitPrice !== unitPrice) {
            error.value = 'El precio cambió. Revisa el total y confirma de nuevo.';
            return;
        }
        if (props.signal.aborted) return;

        const conversationId = await props.getConversationId();
        if (props.signal.aborted) return;

        const product = branch.product;
        const productsSubtotal = unitPrice * orderQuantity;
        const orderId = await createOrder({
            conversationId,
            fulfillmentMethod: method,
            orderStatus: 'registrado',
            paymentStatus: 'pendiente',
            createdAt: colombianTimestamp(),
            products: [{
                sku: product.sku,
                name: product.product,
                size: product.size,
                color: product.color,
                quantity: orderQuantity,
                unitPrice,
            }],
            currency: 'COP',
            productsSubtotal,
            deliveryFee: fee,
            totalPrice: productsSubtotal + fee,
            customer: { ...customer.value, address: method === 'recogida en tienda' ? '' : customer.value.address },
            dispatchBranch: branch.dispatchBranch,
        }, product.recordId);
        try {
            const response = await fetch('/api/order-email/' + orderId, {
                method: 'POST',
                headers: { 'X-Order-Email': '1' },
            });
            if (response.status !== 204) throw new Error();
        } catch {
            window.alert('El pedido ' + orderId + ' quedó guardado. No se confirmó el envío de ambos correos.');
        }
        props.complete('guardado');
    } catch (cause) {
        if (cause instanceof StockUnavailableError) {
            error.value = 'Ya no hay suficientes unidades en esa sucursal. Elige otra sucursal o cantidad.';
        } else if (cause instanceof StockRestoreError) {
            stockNeedsReview.value = true;
            error.value = 'No se guardó el pedido y no se pudieron devolver las unidades. Revisa el inventario antes de volver a intentarlo.';
        } else {
            error.value = 'No se pudo guardar el pedido. Intenta nuevamente.';
        }
    } finally {
        working.value = false;
        if (props.signal.aborted) cancel();
    }
};

onMounted(() => {
    if (props.signal.aborted) {
        cancel();
        return;
    }

    props.signal.addEventListener('abort', cancel);
    dialog.value?.showModal();
    void loadOptions();
});

onBeforeUnmount(() => {
    props.signal.removeEventListener('abort', cancel);
    cancel();
});
</script>

<template>
    <dialog
        ref="dialog"
        class="m-auto max-h-[90dvh] w-[min(36rem,calc(100%-2rem))] overflow-auto rounded-lg bg-white p-5 text-slate-900 backdrop:bg-black/50"
        aria-labelledby="create-order-title"
        @cancel.prevent="cancel"
    >
        <h2 id="create-order-title" class="mb-3 text-lg font-semibold">Crear pedido</h2>
        <p>SKU: {{ selection.sku }}</p>
        <p v-if="error" class="text-sm text-red-700" role="alert">{{ error }}</p>
        <p v-else-if="!options" role="status">Consultando disponibilidad…</p>
        <p v-else-if="!options.branches.length">El producto no tiene unidades disponibles.</p>

        <form v-if="options?.branches.length" class="mt-3 space-y-3" @submit.prevent="submit">
            <fieldset :disabled="working" class="grid gap-3 sm:grid-cols-2">
                <label>
                    Cantidad
                    <input v-model.number="quantity" type="number" min="1" step="1" required>
                </label>
                <label>
                    Sucursal
                    <select v-model="branchName" required>
                        <option value="" disabled>Elige una sucursal</option>
                        <option v-for="{ product } in branches" :key="product.branch" :value="product.branch">
                            {{ product.branch }} · {{ product.availableUnits }} disponibles
                        </option>
                    </select>
                </label>
                <p v-if="selectedBranch" class="sm:col-span-2">
                    {{ selectedBranch.product.product }} · {{ selectedBranch.product.color }} · talla {{ selectedBranch.product.size }}
                </p>
                <p v-else-if="!branches.length" class="sm:col-span-2">Ninguna sucursal tiene esa cantidad disponible.</p>
                <label class="sm:col-span-2">
                    Método de entrega
                    <select v-model="fulfillmentMethod" required>
                        <option v-for="method in fulfillmentMethods" :key="method" :value="method">
                            {{ method === 'entregado' ? 'Envío a domicilio' : 'Recogida en tienda' }}
                        </option>
                    </select>
                </label>
                <label>Nombre<input v-model.trim="customer.name" autocomplete="name" required></label>
                <label>Correo<input v-model.trim="customer.email" type="email" autocomplete="email" required></label>
                <label>Teléfono<input v-model.trim="customer.phone" type="tel" autocomplete="tel" required></label>
                <label v-if="fulfillmentMethod === 'entregado'">
                    Dirección
                    <input v-model.trim="customer.address" autocomplete="street-address" required>
                </label>
            </fieldset>

            <p v-if="detailsMissing" class="text-sm text-red-700">{{ detailsMissing }}</p>
            <template v-else-if="selectedBranch && options.unitPrice != null">
                <p>Envío: {{ formattedPrice.format(deliveryFee) }}</p>
                <p>Total: {{ formattedPrice.format(options.unitPrice * quantity + deliveryFee) }}</p>
            </template>
            <button type="submit" :disabled="working || stockNeedsReview || !selectedBranch || !!detailsMissing">
                {{ working ? 'Guardando…' : 'Confirmar pedido' }}
            </button>
        </form>

        <button type="button" class="mt-3" :disabled="working" @click="cancel">Cancelar</button>
    </dialog>
</template>

<style scoped>
input, select {
    display: block;
    width: 100%;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    padding: 0.375rem;
}

button {
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    padding: 0.375rem 0.75rem;
}

button:disabled {
    opacity: 0.5;
}
</style>

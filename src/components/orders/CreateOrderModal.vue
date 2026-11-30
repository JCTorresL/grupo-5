<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { getAuth } from 'firebase/auth';

import type { OrderRequest } from '../../features/chat/useElevenLabs';
import { colombianTimestamp } from '../../features/conversations/useConversation';
import { StockUnavailableError } from '../../features/inventory/useInventory';
import { fulfillmentMethods, type Customer, type Order } from '../../features/orders/orders.interface';
import { createOrder, getOrderOptions, StockRestoreError } from '../../features/orders/useOrders';
import { formatFulfillmentMethod } from '../UI/formatDisplay';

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
            const token = await getAuth().currentUser?.getIdToken();
            if (!token) throw new Error('Se requiere una sesión activa.');
            const response = await fetch(import.meta.env.VITE_ORDER_EMAIL_URL + '/' + orderId, {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + token },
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
        class="workspace-dialog"
        aria-labelledby="create-order-title"
        @cancel.prevent="cancel"
    >
        <header class="workspace-dialog-header">
            <div>
                <h2 id="create-order-title">Crear pedido</h2>
                <p class="mt-1 text-sm text-ink-muted">SKU {{ selection.sku }}</p>
            </div>
            <button type="button" class="workspace-button workspace-button-danger workspace-icon-button rounded-full" aria-label="Cerrar" title="Cerrar" :disabled="working" @click="cancel">
                <svg class="lucide lucide-x size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 6-12 12" /><path d="m6 6 12 12" /></svg>
            </button>
        </header>
        <div class="workspace-dialog-body" role="region" aria-label="Datos del nuevo pedido" tabindex="0">
            <p v-if="error" class="workspace-error" role="alert">{{ error }}</p>
            <p v-else-if="!options" class="text-sm text-ink-muted" role="status">Consultando disponibilidad…</p>
            <p v-else-if="!options.branches.length" class="text-sm text-ink-muted">El producto no tiene unidades disponibles.</p>

            <form v-if="options?.branches.length" class="space-y-4" @submit.prevent="submit">
                <fieldset :disabled="working" class="grid gap-4 text-sm font-semibold sm:grid-cols-2 [&_label]:space-y-1.5">
                    <label>
                        <span class="block">Cantidad</span>
                        <input v-model.number="quantity" type="number" min="1" step="1" required>
                    </label>
                    <label>
                        <span class="block">Sucursal</span>
                        <select v-model="branchName" required>
                            <option value="" disabled>Elige una sucursal</option>
                            <option v-for="{ product } in branches" :key="product.branch" :value="product.branch">
                                {{ product.branch }} · {{ product.availableUnits }} disponibles
                            </option>
                        </select>
                    </label>
                    <p v-if="selectedBranch" class="rounded-xl bg-primary-soft px-3 py-2 font-medium text-workspace-focus sm:col-span-2">
                        {{ selectedBranch.product.product }} · {{ selectedBranch.product.color }} · talla {{ selectedBranch.product.size }}
                    </p>
                    <p v-else-if="!branches.length" class="workspace-error sm:col-span-2">Ninguna sucursal tiene esa cantidad disponible.</p>
                    <label class="sm:col-span-2">
                        <span class="block">Método de entrega</span>
                        <select v-model="fulfillmentMethod" required>
                            <option v-for="method in fulfillmentMethods" :key="method" :value="method">
                                {{ formatFulfillmentMethod(method) }}
                            </option>
                        </select>
                    </label>
                    <label><span class="block">Nombre</span><input v-model.trim="customer.name" autocomplete="name" required></label>
                    <label><span class="block">Correo</span><input v-model.trim="customer.email" type="email" autocomplete="email" required></label>
                    <label><span class="block">Teléfono</span><input v-model.trim="customer.phone" type="tel" autocomplete="tel" required></label>
                    <label v-if="fulfillmentMethod === 'entregado'">
                        <span class="block">Dirección</span>
                        <input v-model.trim="customer.address" autocomplete="street-address" required>
                    </label>
                </fieldset>

                <p v-if="detailsMissing" class="workspace-error">{{ detailsMissing }}</p>
                <template v-else-if="selectedBranch && options.unitPrice != null">
                    <dl class="workspace-dialog-block tabular-nums">
                        <dt>Envío</dt><dd class="text-right">{{ formattedPrice.format(deliveryFee) }}</dd>
                        <dt>Total</dt><dd class="text-right font-bold">{{ formattedPrice.format(options.unitPrice * quantity + deliveryFee) }}</dd>
                    </dl>
                </template>
                <div class="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                    <button type="button" class="workspace-button" :disabled="working" @click="cancel">Cancelar</button>
                    <button type="submit" class="workspace-button workspace-button-primary" :disabled="working || stockNeedsReview || !selectedBranch || !!detailsMissing">
                        {{ working ? 'Guardando…' : 'Confirmar pedido' }}
                    </button>
                </div>
            </form>
        </div>
    </dialog>
</template>

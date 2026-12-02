<template>
    <dialog ref="dialog" class="workspace-dialog" aria-labelledby="order-detail-title" @close="emit('close')" @cancel="onCancel">
        <header class="workspace-dialog-header">
            <h2 id="order-detail-title">{{ editable ? 'Actualizar pedido' : 'Detalle del pedido' }}</h2>
            <form method="dialog">
                <button type="submit" class="workspace-button workspace-button-danger workspace-icon-button rounded-full" aria-label="Cerrar" title="Cerrar" :disabled="saving" autofocus>
                    <svg class="lucide lucide-x size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 6-12 12" /><path d="m6 6 12 12" /></svg>
                </button>
            </form>
        </header>

        <form class="workspace-dialog-body space-y-5" aria-label="Información del pedido" tabindex="0" @submit.prevent="saveOrder">
            <dl>
                <dt>Código</dt><dd>{{ order.id }}</dd>
                <dt>Conversación</dt><dd>{{ order.conversationId }}</dd>
                <dt>Fecha</dt><dd>{{ formatDisplayDate(order.createdAt) }}</dd>
                <dt><label for="order-status">Estado del pedido</label></dt>
                <dd>
                    <select v-if="editable" id="order-status" v-model="draft.orderStatus" required>
                        <option v-if="!orderStatuses.includes(order.orderStatus)" :value="order.orderStatus" :disabled="!order.orderStatus">
                            {{ order.orderStatus ? formatDisplayLabel(order.orderStatus) : 'Sin estado registrado' }}
                        </option>
                        <option v-for="status in orderStatuses" :key="status" :value="status">{{ formatDisplayLabel(status) }}</option>
                    </select>
                    <template v-else>{{ formatDisplayLabel(order.orderStatus) }}</template>
                </dd>
                <dt>
                    <label v-if="editable" for="order-payment-status">Estado del pago</label>
                    <template v-else>Estado del pago</template>
                </dt>
                <dd>
                    <select v-if="editable" id="order-payment-status" v-model="draft.paymentStatus" :disabled="saving">
                        <option v-if="!paymentStatuses.includes(order.paymentStatus)" :value="undefined">
                            {{ order.paymentStatus ? formatDisplayLabel(order.paymentStatus) : 'Sin estado registrado' }}
                        </option>
                        <option v-for="status in paymentStatuses" :key="status" :value="status">{{ formatDisplayLabel(status) }}</option>
                    </select>
                    <template v-else>{{ formatDisplayLabel(order.paymentStatus) }}</template>
                </dd>
                <dt>Método de entrega</dt><dd>{{ formatFulfillmentMethod(order.fulfillmentMethod) }}</dd>
                <dt>Moneda</dt><dd>{{ order.currency }}</dd>
                <dt>Subtotal</dt><dd>{{ order.productsSubtotal }}</dd>
                <dt>Costo de envío</dt><dd>{{ order.deliveryFee }}</dd>
                <dt>Total</dt><dd>{{ order.totalPrice }}</dd>
            </dl>

            <section v-if="editable || order.customer" class="workspace-dialog-block">
                <h3>Cliente</h3>
                <dl>
                    <template v-for="field in customerFields" :key="field.key">
                        <dt>
                            <label v-if="editable" :for="'order-customer-' + field.key">{{ field.label }}</label>
                            <template v-else>{{ field.label }}</template>
                        </dt>
                        <dd>
                            <input
                                v-if="editable"
                                :id="'order-customer-' + field.key"
                                v-model.trim="draft.customer[field.key]"
                                :type="field.type"
                            >
                            <template v-else>{{ order.customer?.[field.key] }}</template>
                        </dd>
                    </template>
                </dl>
            </section>

            <section v-if="order.dispatchBranch" class="workspace-dialog-block">
                <h3>Sucursal de despacho</h3>
                <dl>
                    <dt>Nombre</dt><dd>{{ order.dispatchBranch.name }}</dd>
                    <dt>Correo</dt><dd>{{ order.dispatchBranch.email }}</dd>
                </dl>
            </section>

            <section class="workspace-dialog-block">
                <h3 id="order-products-title">Productos</h3>
                <ul v-if="products.length" class="space-y-3" aria-labelledby="order-products-title">
                    <li v-for="(product, index) in products" :key="index" class="rounded-xl border border-line bg-surface p-3">
                        <dl>
                            <dt>SKU</dt><dd>{{ product.sku }}</dd>
                            <dt>Nombre</dt><dd>{{ product.name }}</dd>
                            <dt>Talla</dt><dd>{{ product.size }}</dd>
                            <dt>Color</dt><dd>{{ product.color }}</dd>
                            <dt>Cantidad</dt><dd>{{ product.quantity }}</dd>
                            <dt>Precio unitario</dt><dd>{{ product.unitPrice }}</dd>
                        </dl>
                    </li>
                </ul>
                <p v-else class="text-sm text-ink-muted">Sin productos.</p>
            </section>
            <template v-if="editable">
                <p v-if="saveError" class="workspace-error" role="alert">{{ saveError }}</p>
                <button type="submit" class="workspace-button workspace-button-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar cambios' }}</button>
            </template>
        </form>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { orderStatuses, paymentStatuses, type Order, type OrderUpdate } from '../../features/orders/orders.interface';
import { updateOrder } from '../../features/orders/useOrders';
import { formatDisplayDate, formatDisplayLabel, formatFulfillmentMethod } from '../UI/formatDisplay';

const props = defineProps<{ order: Order & { id: string }; editable?: boolean }>();
const emit = defineEmits<{ close: []; saved: [changes: OrderUpdate] }>();

const dialog = ref<HTMLDialogElement | null>(null);
const products = computed(() => Object.values(props.order.products ?? {}).filter((product) => product != null));

const customerFields = [
    { key: 'name', label: 'Cliente', type: 'text' },
    { key: 'email', label: 'Correo', type: 'email' },
    { key: 'phone', label: 'Teléfono', type: 'tel' },
    { key: 'address', label: 'Dirección', type: 'text' },
] as const;

const draft = ref({
    customer: { ...props.order.customer },
    orderStatus: props.order.orderStatus,
    paymentStatus: paymentStatuses.includes(props.order.paymentStatus) ? props.order.paymentStatus : undefined,
});

const saving = ref(false);
const saveError = ref('');

const onCancel = (event: Event) => {
    if (saving.value) event.preventDefault();
};

const saveOrder = async () => {
    if (!props.editable || saving.value) return;

    const { customer, orderStatus, paymentStatus } = draft.value;
    const changes: OrderUpdate = {};
    if (customerFields.some(({ key }) => (customer[key] ?? '') !== (props.order.customer?.[key] ?? ''))) {
        changes.customer = { ...customer };
    }
    if (orderStatus && orderStatus !== props.order.orderStatus) {
        changes.orderStatus = orderStatus;
    }
    if (paymentStatus !== undefined && paymentStatus !== props.order.paymentStatus) {
        changes.paymentStatus = paymentStatus;
    }
    if (!Object.keys(changes).length) {
        emit('saved', changes);
        return;
    }

    saving.value = true;
    saveError.value = '';

    try {
        await updateOrder(props.order.id, changes);
        emit('saved', changes);
    } catch (error) {
        const permissionDenied = error instanceof Error && 'code' in error && error.code === 'PERMISSION_DENIED';
        saveError.value = permissionDenied
            ? 'Firebase rechazó el guardado. Pide al administrador que revise los permisos y las reglas de validación del pedido.'
            : 'No se pudo actualizar el pedido. Intenta nuevamente.';
    } finally {
        saving.value = false;
    }
};

onMounted(() => dialog.value?.showModal());
</script>

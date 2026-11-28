<template>
    <dialog ref="dialog" class="order-modal" aria-labelledby="order-detail-title" @close="emit('close')" @cancel="onCancel">
        <header>
            <h2 id="order-detail-title">{{ editable ? 'Actualizar pedido' : 'Detalle del pedido' }}</h2>
            <form method="dialog">
                <button type="submit" :disabled="saving" autofocus>Cerrar</button>
            </form>
        </header>

        <form @submit.prevent="saveOrder">
            <dl>
                <dt>ID</dt><dd>{{ order.id }}</dd>
                <dt>Conversación</dt><dd>{{ order.conversationId }}</dd>
                <dt>Fecha</dt><dd>{{ order.createdAt }}</dd>
                <dt><label for="order-status">Estado del pedido</label></dt>
                <dd>
                    <select v-if="editable" id="order-status" v-model="draft.orderStatus" required>
                        <option v-for="status in orderStatuses" :key="status" :value="status">{{ status }}</option>
                    </select>
                    <template v-else>{{ order.orderStatus }}</template>
                </dd>
                <dt>Estado del pago</dt><dd>{{ order.paymentStatus }}</dd>
                <dt><label for="order-fulfillment">Método de entrega</label></dt>
                <dd>
                    <select v-if="editable" id="order-fulfillment" v-model="draft.fulfillmentMethod" required>
                        <option v-for="method in fulfillmentMethods" :key="method" :value="method">{{ method }}</option>
                    </select>
                    <template v-else>{{ order.fulfillmentMethod }}</template>
                </dd>
                <dt>Moneda</dt><dd>{{ order.currency }}</dd>
                <dt>Subtotal</dt><dd>{{ order.productsSubtotal }}</dd>
                <dt>Costo de envío</dt><dd>{{ order.deliveryFee }}</dd>
                <dt>Total</dt><dd>{{ order.totalPrice }}</dd>
            </dl>

            <section v-if="editable || order.customer">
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

            <section v-if="order.dispatchBranch">
                <h3>Sucursal de despacho</h3>
                <dl>
                    <dt>ID</dt><dd>{{ order.dispatchBranch.id }}</dd>
                    <dt>Nombre</dt><dd>{{ order.dispatchBranch.name }}</dd>
                    <dt>Correo</dt><dd>{{ order.dispatchBranch.email }}</dd>
                </dl>
            </section>

            <section>
                <h3 id="order-products-title">Productos</h3>
                <ul v-if="products.length" class="products" aria-labelledby="order-products-title" tabindex="0">
                    <li v-for="(product, index) in products" :key="index">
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
                <p v-else>Sin productos.</p>
            </section>
            <template v-if="editable">
                <p v-if="saveError" role="alert">{{ saveError }}</p>
                <button type="submit" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar cambios' }}</button>
            </template>
        </form>
    </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { fulfillmentMethods, orderStatuses, type Order, type OrderUpdate } from '../../features/orders/orders.interface';
import { updateOrder } from '../../features/orders/useOrders';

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

const draft = ref<OrderUpdate>({
    customer: { ...props.order.customer },
    orderStatus: props.order.orderStatus,
    fulfillmentMethod: props.order.fulfillmentMethod,
});

const saving = ref(false);
const saveError = ref('');

const onCancel = (event: Event) => {
    if (saving.value) event.preventDefault();
};

const saveOrder = async () => {
    if (!props.editable || saving.value) return;

    const changes = { ...draft.value, customer: { ...draft.value.customer } };
    saving.value = true;
    saveError.value = '';

    try {
        await updateOrder(props.order.id, changes);
        emit('saved', changes);
    } catch {
        saveError.value = 'No se pudo actualizar el pedido. Intenta nuevamente.';
    } finally {
        saving.value = false;
    }
};

onMounted(() => dialog.value?.showModal());
</script>

<style scoped>
.order-modal {
    margin: auto;
    width: min(36rem, calc(100% - 2rem));
    max-height: 90dvh;
    overflow: auto;
    overflow-wrap: anywhere;
    padding: 1rem;
    background: white;
    color: #111;
    border: 1px solid #ccc;
}

.order-modal::backdrop {
    background: rgb(0 0 0 / 45%);
}

header {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 0.75rem;
}

button {
    border: 1px solid #ccc;
    padding: 0.25rem 0.5rem;
}

input, select {
    width: 100%;
    border: 1px solid #ccc;
    padding: 0.25rem 0.5rem;
}

dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.25rem 0.75rem;
    margin-bottom: 0.75rem;
}

h2, h3, dt {
    font-weight: 600;
}

.products {
    max-height: min(16rem, 40dvh);
    overflow-y: auto;
}

.products li {
    border-top: 1px solid #ccc;
    padding-top: 0.5rem;
}
</style>

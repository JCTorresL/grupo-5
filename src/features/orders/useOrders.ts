import { child, get, getDatabase, ref, set, update, type DataSnapshot } from "firebase/database";

import { FirebaseConfig } from "../Firebase.config";
import { decreaseAvailableUnits, getProductsByFilter } from "../inventory/useInventory";
import { getPriceBySku } from "../prices/usePrices";
import { reserveSequentialId } from "../reserveSequentialId";
import type { Order, OrderUpdate } from "./orders.interface";

class StockRestoreError extends Error {}

const db = getDatabase(FirebaseConfig)

const collectionOrders = ref(db, 'orders')
const orderCounter = ref(db, 'counters/orders')

const readOrder = (item: DataSnapshot): Order & { id: string } => ({

    ...(item.val() as Order),
    id: item.key as string,

});

const getOrders = async () => {

    const snapshot = await get(collectionOrders);
    const orders: Array<Order & { id: string }> = [];

    snapshot.forEach((item) => {
        orders.push(readOrder(item));
    });

    return orders;

}

const getOrderById = async (id: string) => {

    const snapshot = await get(child(collectionOrders, id));
    if (!snapshot.exists()) return null;

    return readOrder(snapshot);

}

const getOrderOptions = async (sku: string, size?: string) => {
    const [products, snapshot] = await Promise.all([
        getProductsByFilter({ sku, size }),
        get(ref(db, 'orderCatalog/branches')),
    ]);

    const branches = (snapshot.val() ?? {}) as Record<string, { name: string; email: string }>;
    const item = products[0];
    const unitPrice = item ? await getPriceBySku(item.sku) : null;

    return {
        unitPrice,
        branches: products.filter(({ availableUnits }) => Number.isSafeInteger(availableUnits) && availableUnits > 0).map((product) => {
            const entry = Object.entries(branches).find(([, branch]) =>
                branch.name?.trim().toLowerCase() === product.branch.trim().toLowerCase()
            );
            const [id, branch] = entry ?? [];
            return {
                product,
                dispatchBranch: id && branch?.email?.trim() ? { id, name: branch.name, email: branch.email.trim() } : null,
            };
        }),
    };
};

const createOrder = async (order: Order, inventoryRecordId: string) => {

    const [product] = order.products;
    if (order.products.length !== 1 || !product) throw new Error('Expected one product for this order.');

    const orderId = await reserveSequentialId(collectionOrders, orderCounter, 'PED-DEMO-');
    const restoreStock = await decreaseAvailableUnits(inventoryRecordId, product.quantity);

    try {
        await set(child(collectionOrders, orderId), order);
    } catch (error) {
        try {
            await restoreStock();
        } catch (restoreError) {
            throw new StockRestoreError('Could not restore available units.', { cause: restoreError });
        }
        throw error;
    }

    return orderId;

}

const updateOrder = async (id: string, { customer, orderStatus, paymentStatus }: OrderUpdate) => {

    await update(child(collectionOrders, id), {
        ...(customer !== undefined ? { customer } : {}),
        ...(orderStatus !== undefined ? { orderStatus } : {}),
        ...(paymentStatus !== undefined ? { paymentStatus } : {}),
    });

}

export {
    StockRestoreError,
    getOrders,
    getOrderById,
    getOrderOptions,
    createOrder,
    updateOrder,
}

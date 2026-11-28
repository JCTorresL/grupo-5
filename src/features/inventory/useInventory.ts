import { child, get, getDatabase, ref, runTransaction } from "firebase/database";
import { FirebaseConfig } from "../Firebase.config";

import type { ProductInterface } from "./inventory.interface";

type InventoryProduct = ProductInterface & { recordId: string };

class StockUnavailableError extends Error {}

const db = getDatabase(FirebaseConfig)

const collectionInventory = ref(db, 'inventory')

const getProducts = () => {

    return get(collectionInventory);

}

const getProductsByFilter = async (filter: Partial<Pick<ProductInterface, 'sku' | 'product' | 'size' | 'color' | 'branch'>>) => {

    const snapshot = await getProducts();
    const latestProducts = new Map<string, { product: InventoryProduct; updatedAt: number }>();
    const normalize = (value?: string) => value?.trim().toLowerCase() ?? '';

    snapshot.forEach((item) => {
        const product = { ...(item.val() as ProductInterface), recordId: item.key };
        const key = JSON.stringify([normalize(product.sku), normalize(product.branch)]);
        const updatedAt = Date.parse(product.lastUpdated);
        const current = latestProducts.get(key);

        if (!current || (!Number.isNaN(updatedAt) && (Number.isNaN(current.updatedAt) || updatedAt > current.updatedAt))) {
            latestProducts.set(key, { product, updatedAt });
        }
    });

    const sku = normalize(filter.sku);
    const name = normalize(filter.product);
    const size = normalize(filter.size);
    const color = normalize(filter.color);
    const branch = normalize(filter.branch);

    const products = Array.from(latestProducts.values(), ({ product }) => product).filter((product) =>
        (!sku || normalize(product.sku) === sku) &&
        (!size || normalize(product.size) === size) &&
        (!color || normalize(product.color) === color) &&
        (!branch || normalize(product.branch) === branch)
    );

    if (!name) return products;

    const matches = products.filter((product) => normalize(product.product).includes(name));
    if (matches.length) return matches;

    const alternative = name.replace(/\bcamiseta\b/g, 'camisa');
    return alternative === name
        ? matches
        : products.filter((product) => normalize(product.product).includes(alternative));

}



const changeAvailableUnits = async (id: string, change: number) => {
    const unitsRef = child(collectionInventory, id + '/availableUnits');
    const result = await runTransaction(unitsRef, (availableUnits: unknown) => {
        // Firebase can pass null on the first call before the value is cached.
        if (availableUnits === null) return null;

        if (typeof availableUnits !== 'number' || !Number.isSafeInteger(availableUnits)) return;

        const updatedUnits = availableUnits + change;
        if (Number.isSafeInteger(updatedUnits) && updatedUnits >= 0) return updatedUnits;
    });

    if (!result.snapshot.exists()) {
        throw new StockUnavailableError('Available units not found.');
    }

    if (!result.committed) {
        throw new StockUnavailableError('Could not update available units.');
    }
}

const decreaseAvailableUnits = async (id: string, quantity: number) => {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        throw new Error('Quantity must be a positive integer.');
    }

    await changeAvailableUnits(id, -quantity);
    return () => changeAvailableUnits(id, quantity);
}

export {
    StockUnavailableError,
    getProducts,
    getProductsByFilter,
    decreaseAvailableUnits,
}

import { get, getDatabase, ref } from "firebase/database";

import { FirebaseConfig } from "../Firebase.config";

const db = getDatabase(FirebaseConfig)

const getPriceBySku = async (sku: string) => {

    const snapshot = await get(ref(db, `orderCatalog/prices/${sku}`));
    const price: unknown = snapshot.val();

    return typeof price === 'number' && Number.isFinite(price) && price >= 0 ? price : null;

}

export {
    getPriceBySku,
}

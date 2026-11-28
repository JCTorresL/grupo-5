import { get, runTransaction, type DatabaseReference } from "firebase/database";

const reserveSequentialId = async (
    collection: DatabaseReference,
    counterRef: DatabaseReference,
    prefix: string,
) => {
    const counter = await get(counterRef);
    let lastNumber = (counter.val() as number | null) ?? 0;

    if (!counter.exists()) {
        const snapshot = await get(collection);
        snapshot.forEach(({ key }) => {
            if (!key.startsWith(prefix)) return;

            const suffix = key.slice(prefix.length);
            if (/^\d+$/.test(suffix)) lastNumber = Math.max(lastNumber, Number(suffix));
        });
    }

    const reservation = await runTransaction(counterRef, (current: number | null) =>
        Math.max(current ?? 0, lastNumber) + 1
    );

    return prefix + String(reservation.snapshot.val()).padStart(3, '0');
};

export { reserveSequentialId };

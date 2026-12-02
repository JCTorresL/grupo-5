import { getConversations } from "../conversations/useConversation";
import { getProductsByFilter } from "../inventory/useInventory";
import { getOrders } from "../orders/useOrders";
import type {
    ConversationReportFilters,
    InventoryReportFilters,
    OrderReportFilters,
    OrdersByDate,
    ReportDateFilters,
} from "./reports.interface";

const reportDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

const reportDate = (value?: string) => {
    if (!value) return '';
    // Las fechas sin zona horaria ya representan la fecha local.
    if (/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+)?$/.test(value)) return value.slice(0, 10);

    const timestamp = Date.parse(value);
    return Number.isNaN(timestamp) ? '' : reportDateFormatter.format(timestamp);
};

const matchesDateRange = (value: string, { startDate, endDate }: ReportDateFilters) => {
    if (!startDate && !endDate) return true;

    const date = reportDate(value);
    return Boolean(date) && (!startDate || date >= startDate) && (!endDate || date <= endDate);
};

//* Pedidos y ventas
const getFilteredOrders = async (filters: OrderReportFilters) => {
    const orders = await getOrders();

    return orders.filter((order) =>
        (!filters.branchId || order.dispatchBranch?.id === filters.branchId) &&
        matchesDateRange(order.createdAt, filters)
    );
};

const totalOrders = async (filters: OrderReportFilters = {}) =>
    (await getFilteredOrders(filters)).length;

const totalPaidOrders = async (filters: OrderReportFilters = {}) => {
    const orders = await getFilteredOrders(filters);
    return orders.filter((order) => order.paymentStatus === 'pagado').length;
};

const totalCollectedRevenue = async (filters: OrderReportFilters = {}) => {
    const orders = await getFilteredOrders(filters);
    return orders.reduce((total, order) => total + (order.paymentStatus === 'pagado' ? order.totalPrice : 0), 0);
};

const ordersByDateAndFulfillmentMethod = async (filters: OrderReportFilters = {}) => {
    const orders = await getFilteredOrders(filters);
    const ordersByDate = new Map<string, OrdersByDate>();

    for (const order of orders) {
        const date = reportDate(order.createdAt);
        if (!date) continue;

        const method = order.fulfillmentMethod?.replaceAll('_', ' ');
        const totals = ordersByDate.get(date) ?? { date, delivery: 0, pickup: 0 };

        if (method === 'entregado' || method === 'domicilio') {
            totals.delivery++;
        } else if (method === 'recogida en tienda') {
            totals.pickup++;
        } else {
            continue;
        }

        ordersByDate.set(date, totals);
    }

    return [...ordersByDate.values()].sort((first, second) => first.date.localeCompare(second.date));
};

const topOrderedProducts = async (filters: OrderReportFilters = {}) => {
    const orders = await getFilteredOrders(filters);
    const products = new Map<string, { product: string; units: number }>();

    for (const order of orders) {
        for (const item of Object.values(order.products ?? [])) {
            const name = item?.name?.trim() || item?.sku?.trim();
            if (!item || !name || !Number.isFinite(item.quantity)) continue;

            const key = name.toLowerCase();
            const totals = products.get(key) ?? { product: name, units: 0 };
            totals.units += item.quantity;
            products.set(key, totals);
        }
    }

    return [...products.values()].sort((first, second) => second.units - first.units || first.product.localeCompare(second.product)).slice(0, 5);
};

const informationOrders = async () => ({ total_orders: await totalOrders() });

//* Inventario
const inventoryByProduct = async (filters: InventoryReportFilters) => {
    const productName = filters.product.trim().toLowerCase();
    const branches = new Map<string, { branch: string; availableUnits: number }>();
    const variants = new Map<string, { size: string; color: string; availableUnits: number }>();
    const availableSkus = new Map<string, { sku: string; size: string; color: string; availableUnits: number }>();
    const products = productName ? await getProductsByFilter(filters) : [];

    for (const product of products) {
        if (product.product.trim().toLowerCase() !== productName) continue;

        const branch = product.branch.trim();
        const branchKey = branch.toLowerCase();
        const branchStock = branches.get(branchKey) ?? { branch, availableUnits: 0 };
        branchStock.availableUnits += product.availableUnits;
        branches.set(branchKey, branchStock);

        const size = product.size?.trim() ?? '';
        const color = product.color?.trim() ?? '';
        const variantKey = JSON.stringify([size.toLowerCase(), color.toLowerCase()]);
        const variantStock = variants.get(variantKey) ?? { size, color, availableUnits: 0 };
        variantStock.availableUnits += product.availableUnits;
        variants.set(variantKey, variantStock);

        const sku = product.sku?.trim();
        if (!sku || !Number.isSafeInteger(product.availableUnits) || product.availableUnits <= 0) continue;

        const skuKey = sku.toLowerCase();
        const skuStock = availableSkus.get(skuKey) ?? { sku, size, color, availableUnits: 0 };
        skuStock.availableUnits += product.availableUnits;
        availableSkus.set(skuKey, skuStock);
    }

    return {
        branches: [...branches.values()].sort((first, second) => first.branch.localeCompare(second.branch, 'es-CO')),
        variants: [...variants.values()].sort((first, second) =>
            first.size.localeCompare(second.size, 'es-CO', { numeric: true }) ||
            first.color.localeCompare(second.color, 'es-CO')
        ),
        availableSkus: [...availableSkus.values()].sort((first, second) =>
            first.sku.localeCompare(second.sku, 'es-CO', { numeric: true })
        ),
    };
};

const availableUnitsByBranch = async (filters: InventoryReportFilters) =>
    (await inventoryByProduct(filters)).branches;

//* Consultas
const getFilteredConversations = async (filters: ConversationReportFilters) => {
    const conversations = await getConversations();
    const legacyChannel = filters.channel === 'voz' ? 'voice' : 'text';

    return conversations.filter((conversation) =>
        (!filters.channel || conversation.channel === filters.channel || String(conversation.channel) === legacyChannel) &&
        matchesDateRange(conversation.startedAt, filters)
    );
};

const totalConversations = async (filters: ConversationReportFilters = {}) =>
    (await getFilteredConversations(filters)).length;

const totalConversationsWithProductQuery = async (filters: ConversationReportFilters = {}) => {
    const conversations = await getFilteredConversations(filters);
    return conversations.filter((conversation) => conversation.query?.sku?.trim()).length;
};

const conversationsByIntent = async (filters: ConversationReportFilters = {}) => {
    const conversations = await getFilteredConversations(filters);
    if (!conversations.length) return [];

    const totals = new Map<string, number>([
        ['consulta_inventario', 0],
        ['pedido', 0],
        ['conversacion', 0],
        ['alert', 0],
    ]);

    for (const conversation of conversations) {
        const recordedIntent = conversation.intent?.trim().toLowerCase();
        const intent = recordedIntent === 'compra' ? 'pedido' : recordedIntent || 'sin_intencion';
        totals.set(intent, (totals.get(intent) ?? 0) + 1);
    }

    return [...totals].map(([intent, conversations]) => ({ intent, conversations }));
};

const topQueriedProducts = async (filters: ConversationReportFilters = {}) => {
    const conversations = await getFilteredConversations(filters);
    const queriedSkus = conversations.flatMap((conversation) => {
        const sku = conversation.query?.sku?.trim();
        return sku ? [sku] : [];
    });
    if (!queriedSkus.length) return [];

    const catalog = await getProductsByFilter({});
    const productNamesBySku = new Map(catalog.map((product) => [product.sku.trim().toLowerCase(), product.product.trim()]));
    const products = new Map<string, { product: string; conversations: number }>();

    for (const sku of queriedSkus) {
        const name = productNamesBySku.get(sku.toLowerCase()) || sku;
        const key = name.toLowerCase();
        const totals = products.get(key) ?? { product: name, conversations: 0 };
        totals.conversations++;
        products.set(key, totals);
    }

    return [...products.values()].sort((first, second) => second.conversations - first.conversations || first.product.localeCompare(second.product)).slice(0, 5);
};

const informationQueries = async () => {
    const conversations = await getConversations();

    return {
        total_queries: conversations.length,
        total_queries_available: conversations.filter((conversation) => conversation.result === 'disponible').length,
        total_queries_few_units: conversations.filter((conversation) => conversation.result === 'pocas_existencias').length,
        total_queries_exhausted: conversations.filter((conversation) => conversation.result === 'agotado').length,
    };
};

export {
    totalOrders,
    totalPaidOrders,
    totalCollectedRevenue,
    ordersByDateAndFulfillmentMethod,
    topOrderedProducts,
    availableUnitsByBranch,
    inventoryByProduct,
    totalConversations,
    totalConversationsWithProductQuery,
    conversationsByIntent,
    topQueriedProducts,
    informationOrders,
    informationQueries,
};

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
const availableUnitsByBranch = async (filters: InventoryReportFilters) => {
    const productName = filters.product.trim().toLowerCase();
    if (!productName) return [];

    const products = await getProductsByFilter(filters);
    const branches = new Map<string, { branch: string; availableUnits: number }>();

    for (const product of products) {
        if (product.product.trim().toLowerCase() !== productName) continue;

        const branch = product.branch.trim();
        const key = branch.toLowerCase();
        const totals = branches.get(key) ?? { branch, availableUnits: 0 };
        totals.availableUnits += product.availableUnits;
        branches.set(key, totals);
    }

    return [...branches.values()].sort((first, second) => first.branch.localeCompare(second.branch));
};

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
    totalConversations,
    totalConversationsWithProductQuery,
    topQueriedProducts,
    informationOrders,
    informationQueries,
};
import type { ConversationsInterface } from "../conversations/conversation.interface";
import type { ProductInterface } from "../inventory/inventory.interface";
import type { DispatchBranch } from "../orders/orders.interface";

export interface ReportDateFilters {
    startDate?: string;
    endDate?: string;
}

export interface OrderReportFilters extends ReportDateFilters {
    branchId?: DispatchBranch['id'];
}

export type InventoryReportFilters = Pick<ProductInterface, 'product'> &
    Partial<Pick<ProductInterface, 'size' | 'color'>>;

export interface ConversationReportFilters extends ReportDateFilters {
    channel?: ConversationsInterface['channel'];
}

export interface OrdersByDate {
    date: string;
    delivery: number;
    pickup: number;
}

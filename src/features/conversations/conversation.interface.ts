import type { InventoryQuery } from "../inventory/inventory.interface";

export type InventoryStatus = "disponible" | "pocas_existencias" | "agotado";

export interface ConversationMessage {
  role: "usuario" | "agente";
  text: string;
}

export type ConversationIntent = "conversacion" | "consulta_inventario" | "pedido" | "alert";

export interface ConversationsInterface {
  channel: "voz" | "texto";
  status: "activa" | "completado";
  intent: ConversationIntent;
  result?: InventoryStatus;
  alert: string[];
  startedAt: string;
  endedAt: string;
  query?: InventoryQuery;
  messages: ConversationMessage[];
}
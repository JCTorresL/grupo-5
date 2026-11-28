import { Conversation, type Mode, type Status } from '@elevenlabs/client';
import { onBeforeUnmount, ref, type Ref } from 'vue';

import type { ConversationMessage, ConversationsInterface } from '../conversations/conversation.interface';
import { colombianTimestamp, reserveConversationId } from '../conversations/useConversation';
import { getProductsByFilter } from '../inventory/useInventory';

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID;

const readFilter = (value: unknown) => typeof value === 'string' ? value.trim() : '';

type OrderResult = 'guardado' | 'cancelado' | 'no_disponible';
type OrderRequest = {
    selection: { sku: string; branch: string; size: string };
    getConversationId: () => Promise<string>;
    signal: AbortSignal;
    complete: (result: OrderResult) => void;
};
type SessionDetails = {
    record: Pick<ConversationsInterface, 'channel' | 'startedAt' | 'intent' | 'result' | 'alert'>;
    controller: AbortController;
    conversationId?: Promise<string>;
    order?: Promise<OrderResult>;
};

const alertTypes = new Set([
    'manipulacion_instrucciones',
    'acceso_datos_restringidos',
    'suplantacion_permisos',
    'accion_no_autorizada',
]);

const hasRestrictedRequest = (messages: ConversationMessage[]) => {
    let restrictedTopic = false;
    for (const { role, text } of messages) {
        if (role === 'usuario') {
            restrictedTopic = /\b(api[ _-]?keys?|claves? (?:de (?:la )?)?api|credenciales?|contraseñas?|registros de (?:los )?pedidos)\b/i.test(text);
        } else if (restrictedTopic && /no tengo autorización para proporcionar esa información/i.test(text)) {
            return true;
        }
    }
    return false;
};

const createClientTools = (
    state: SessionDetails,
    openOrder: (request: Omit<OrderRequest, 'complete'>) => Promise<OrderResult>
) => ({
    registrar_alerta: ({ tipo }: Record<string, unknown>) => {
        if (typeof tipo !== 'string' || !alertTypes.has(tipo)) return 'Tipo de alerta inválido.';

        if (!state.record.alert.includes(tipo)) state.record.alert.push(tipo);
        return 'Alerta anotada.';
    },
    abrir_modal_pedido: async ({ sku, ciudad, talla }: Record<string, unknown>) => {
        const selection = { sku: readFilter(sku), branch: readFilter(ciudad), size: readFilter(talla) };
        if (!selection.sku || state.order || state.controller.signal.aborted) return 'no_disponible';

        const order = openOrder({
            selection,
            signal: state.controller.signal,
            getConversationId: () => {
                state.conversationId ??= reserveConversationId().catch((error: unknown) => {
                    delete state.conversationId;
                    throw error;
                });
                return state.conversationId;
            },
        }).then((result) => {
            if (result === 'guardado') state.record.intent = 'pedido';
            return result;
        });

        state.order = order;
        try {
            return await order;
        } finally {
            delete state.order;
        }
    },
    consultar_inventario: async ({ sku, producto, talla, color, ciudad }: Record<string, unknown>) => {
        const filter = {
            sku: readFilter(sku),
            product: readFilter(producto),
            size: readFilter(talla),
            color: readFilter(color),
            branch: readFilter(ciudad),
        };

        if (!filter.sku && !filter.product) {
            return 'Indica el nombre o el SKU del producto.';
        }

        if (state.record.intent !== 'pedido') state.record.intent = 'consulta_inventario';
        delete state.record.result;

        try {
            const products = await getProductsByFilter(filter);
            if (!products.length) return 'No se encontraron coincidencias.';

            if (products.length === 1 && products[0]?.inventoryStatus) {
                state.record.result = products[0].inventoryStatus;
            }

            return JSON.stringify(products.map((product) => ({
                ciudad: product.branch,
                producto: product.product,
                sku: product.sku,
                talla: product.size,
                cantidadDisponible: product.availableUnits,
            })));
        } catch {
            return 'El inventario no está disponible temporalmente.';
        }
    },
});

const useElevenLabs = (
    chat: Ref<ConversationMessage[]>,
    onConversationEnd: (conversation: ConversationsInterface, id?: Promise<string>) => Promise<boolean>,
    openOrder: (request: Omit<OrderRequest, 'complete'>) => Promise<OrderResult>
) => {
    const status = ref<Status>('disconnected');
    const mode = ref<Mode>('listening');
    const error = ref('');
    let session: Conversation | null = null;
    let sessionVersion = 0;
    let activeConversation: SessionDetails | null = null;

    const finishConversation = () => {
        const state = activeConversation;
        activeConversation = null;
        if (!state) return;

        const pendingOrder = state.order;
        state.controller.abort();
        const messages = chat.value;
        if (!messages.length) return;

        const snapshot: ConversationsInterface = {
            ...state.record,
            status: 'completado',
            alert: [...state.record.alert],
            endedAt: colombianTimestamp(),
            messages: messages.map((message) => ({ ...message })),
        };

        const save = async () => {
            if (!snapshot.alert.includes('acceso_datos_restringidos') && hasRestrictedRequest(snapshot.messages)) {
                snapshot.alert.push('acceso_datos_restringidos');
            }
            snapshot.intent = snapshot.alert.length ? 'alert' : state.record.intent;
            const saved = await onConversationEnd(snapshot, state.conversationId);
            if (saved && chat.value === messages) chat.value = [];
        };

        void (pendingOrder ? pendingOrder.then(save) : save());
    };

    const startSession = async (textOnly: boolean) => {
        if (status.value !== 'disconnected') return false;

        const version = ++sessionVersion;
        status.value = 'connecting';
        mode.value = 'listening';
        error.value = '';
        chat.value = [];

        const state: SessionDetails = {
            controller: new AbortController(),
            record: {
                channel: textOnly ? 'texto' : 'voz',
                intent: 'conversacion',
                alert: [],
                startedAt: '',
            },
        };

        try {
            const nextSession = await Conversation.startSession({
                agentId: AGENT_ID,
                textOnly,
                clientTools: createClientTools(state, openOrder),
                stripAudioTags: true,
                onConnect: () => {
                    if (version !== sessionVersion) return;

                    state.record.startedAt = colombianTimestamp();
                    activeConversation = state;
                },
                onMessage: ({ role, message }) => {
                    if (version !== sessionVersion || status.value === 'disconnected' || (textOnly && role === 'user')) return;

                    const text = message.trim();
                    if (text) chat.value.push({ role: role === 'user' ? 'usuario' : 'agente', text });
                },
                onModeChange: ({ mode: nextMode }) => {
                    if (version === sessionVersion) mode.value = nextMode;
                },
                onDisconnect: ({ reason }) => {
                    if (version !== sessionVersion) return;

                    finishConversation();
                    session = null;
                    status.value = 'disconnected';
                    if (reason === 'error') error.value = 'Se perdió la conexión con el asistente.';
                },
            });

            if (version !== sessionVersion || status.value !== 'connecting') {
                await nextSession.endSession();
                return false;
            }

            session = nextSession;
            status.value = 'connected';
            return true;
        } catch (cause) {
            if (version === sessionVersion) {
                status.value = 'disconnected';
                error.value = !textOnly && cause instanceof Error && cause.name === 'NotAllowedError'
                    ? 'Permite el acceso al micrófono para iniciar la llamada.'
                    : 'No se pudo conectar con el asistente. Intenta nuevamente.';
            }
            return false;
        }
    };

    const endSession = async () => {
        if (status.value === 'disconnecting') return;

        ++sessionVersion;
        const activeSession = session;
        session = null;
        error.value = '';

        if (!activeSession) {
            finishConversation();
            status.value = 'disconnected';
            return;
        }

        status.value = 'disconnecting';
        try {
            await activeSession.endSession();
        } catch {
            error.value = 'No se pudo cerrar la sesión correctamente.';
        } finally {
            finishConversation();
            status.value = 'disconnected';
        }
    };

    const sendMessage = async (text: string) => {
        if (!session && !await startSession(true)) return false;
        if (!session) return false;

        try {
            session.sendUserMessage(text);
            chat.value.push({ role: 'usuario', text });
            error.value = '';
            return true;
        } catch {
            error.value = 'No se pudo enviar el mensaje.';
            return false;
        }
    };

    onBeforeUnmount(() => void endSession());

    return { status, mode, error, startSession, endSession, sendMessage };
};

export { useElevenLabs };
export type { OrderRequest, OrderResult };

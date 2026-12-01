import { get, getDatabase, query, ref } from "firebase/database"
import { FirebaseConfig } from "../Firebase.config"
import type { ConversationsInterface } from "../conversations/conversation.interface"
import type { Order } from "../orders/orders.interface"


const db = getDatabase(FirebaseConfig)

const collectionConversations = ref(db, 'conversations')
const collectionOrders = ref(db, 'orders')

const informationQueries = async () => {

    const snapshot = await get(query(collectionConversations))
    const info: ConversationsInterface[] = []

    snapshot.forEach((item) => {
        info.push({id: item.key, ...item.val()})
    });

    return {
        total_queries: info.length,
        total_queries_available: info.filter((item) => item.result == 'disponible').length,
        total_queries_few_units: info.filter((item) => item.result == 'pocas_existencias').length,
        total_queries_exhausted: info.filter((item) => item.result == 'agotado').length,
        // info
    }

}

const informationOrders = async () => {

const snapshot = await get(query(collectionOrders))
    const info: Order[] = []

    snapshot.forEach((item) => {
        info.push({id: item.key, ...item.val()})
    });

    return {
        total_orders: info.length,
    }

}




export {
    informationQueries,
    informationOrders,
}
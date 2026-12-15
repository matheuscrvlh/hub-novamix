// Pedidos do Uso e Consumo. Quem responde é a API de lá, que aceita o mesmo token do hub.
// Não usa o client.ts: um 401 do outro sistema não pode deslogar a pessoa do hub.
const API_URL = 'https://uec.lojanovamix.com.br/api'

export type SentOrder = {
    id: string
    sentAt: string | null
    branch: { name: string }
}

async function request(path: string, token: string | null, options: RequestInit = {}) {
    const res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    })
    const body = await res.json().catch(() => null)

    if (!res.ok) {
        throw new Error(body?.error ?? 'Erro ao falar com o Uso e Consumo.')
    }

    return body
}

export async function getSentOrders(token: string | null): Promise<SentOrder[]> {
    return request('/orders?status=ENVIADO', token)
}

/** sem a lista de itens, a API entende que chegou tudo certo */
export async function confirmDelivery(token: string | null, id: string) {
    return request(`/orders/${id}/confirm-delivery`, token, { method: 'PATCH', body: '{}' })
}

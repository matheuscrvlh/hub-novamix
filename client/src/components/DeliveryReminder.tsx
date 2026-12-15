import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth.ts'
import { confirmDelivery, getSentOrders, type SentOrder } from '../api/usoConsumo.ts'
import { formatDateTime } from '../lib/date.ts'
import Alert from './Alert.tsx'
import Button from './Button.tsx'
import { PackageCheck, Truck } from 'lucide-react'

const POLL_INTERVAL = 30_000
const ASK_AGAIN_MS = 60 * 60 * 1000

/** Pergunta no meio da tela se cada pedido enviado do Uso e Consumo já foi entregue, até alguém confirmar. */
export default function DeliveryReminder() {
    const { token, permissions } = useAuth()
    const [orders, setOrders] = useState<SentOrder[]>([])
    const [snoozedIds, setSnoozedIds] = useState<string[]>([])
    const [salvando, setSalvando] = useState(false)
    const [erro, setErro] = useState('')

    // só as filiais confirmam entrega; o admin do módulo é a central, que envia os pedidos
    const isBranch = permissions.some((p) => p.module === 'uso_consumo' && p.access !== 'admin')

    useEffect(() => {
        if (!isBranch) return

        function load() {
            if (document.hidden) return
            getSentOrders(token).then(setOrders).catch(() => {})
        }

        load()
        const interval = window.setInterval(load, POLL_INTERVAL)
        document.addEventListener('visibilitychange', load)

        return () => {
            window.clearInterval(interval)
            document.removeEventListener('visibilitychange', load)
        }
    }, [token, isBranch])

    const order = orders.find((o) => !snoozedIds.includes(o.id))

    if (!order) return null

    function snooze(id: string) {
        setErro('')
        setSnoozedIds((prev) => [...prev, id])
        window.setTimeout(() => setSnoozedIds((prev) => prev.filter((snoozed) => snoozed !== id)), ASK_AGAIN_MS)
    }

    async function handleConfirm(id: string) {
        setSalvando(true)
        setErro('')

        try {
            await confirmDelivery(token, id)
            setOrders((prev) => prev.filter((o) => o.id !== id))
        } catch (error) {
            setErro(error instanceof Error ? error.message : 'Erro ao confirmar a entrega.')
        } finally {
            setSalvando(false)
        }
    }

    return (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4'>
            <div
                role='alertdialog'
                aria-modal='true'
                aria-labelledby='delivery-reminder-title'
                className='w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-dark-surface'
            >
                <span className='mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-base text-white'>
                    <Truck size={32} />
                </span>
                <h2 id='delivery-reminder-title' className='text-xl font-semibold text-gray-text dark:text-dark-text'>
                    Seu pedido foi entregue?
                </h2>
                <p className='mt-2 text-sm text-gray-dark dark:text-dark-text-muted'>
                    O pedido do Uso e Consumo da filial <strong>{order.branch.name}</strong> foi enviado
                    {order.sentAt && ` em ${formatDateTime(order.sentAt)}`}. Se já chegou, confirme para encerrar o pedido.
                </p>

                {erro && (
                    <div className='mt-4'>
                        <Alert>{erro}</Alert>
                    </div>
                )}

                <div className='mt-6 flex flex-col gap-2'>
                    <Button onClick={() => handleConfirm(order.id)} disabled={salvando} className='flex items-center justify-center gap-2 py-3'>
                        <PackageCheck size={18} />
                        {salvando ? 'Confirmando...' : 'Sim, confirmar entrega'}
                    </Button>
                    <Button variant='ghost' onClick={() => snooze(order.id)} disabled={salvando}>
                        Ainda não chegou
                    </Button>
                </div>
            </div>
        </div>
    )
}

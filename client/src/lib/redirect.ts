const NOVAMIX_DOMAIN = 'lojanovamix.com.br'

/** Endereço para voltar depois do login (?redirect=), só se for de um sistema da Novamix. */
export function getRedirectUrl(search: string): string | null {
    const redirect = new URLSearchParams(search).get('redirect')

    if (!redirect) return null

    try {
        const { protocol, hostname, href } = new URL(redirect)
        const isNovamix = hostname === NOVAMIX_DOMAIN || hostname.endsWith(`.${NOVAMIX_DOMAIN}`)

        return protocol === 'https:' && isNovamix ? href : null
    } catch {
        return null
    }
}

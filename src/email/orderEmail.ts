import type { Order } from '../features/orders/orders.interface.ts'
import { clientTemplate } from './templates/client.template.ts'
import { branchTemplate } from './templates/branch.template.ts'

interface Env {
  MAILEROO_API_KEY: string
  MAIL_FROM: string
  VITE_DATABASE_URL: string
  VITE_SECRET_KEY_FIREBASE: string
  APP_ORIGINS: string
  ORDER_EMAIL: {
    idFromName(name: string): unknown
    get(id: unknown): { fetch(request: Request): Promise<Response> }
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const origin = request.headers.get('Origin') ?? ''
    if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) &&
        !env.APP_ORIGINS.split(',').map(value => value.trim()).includes(origin)) return new Response(null, { status: 403 })

    const headers = {
      'Access-Control-Allow-Origin': origin, 'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Authorization',
    }
    const match = /^\/api\/order-email\/(PED-DEMO-\d{3,})$/.exec(new URL(request.url).pathname)
    if (!match) return new Response(null, { status: 404, headers })
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return new Response(null, { status: 405, headers })
    const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1]
    if (!token) return new Response(null, { status: 401, headers })
    try {
      const identity = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(env.VITE_SECRET_KEY_FIREBASE), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
      })
      if (!identity.ok) return new Response(null, { status: 401, headers })
      const result = await env.ORDER_EMAIL.get(env.ORDER_EMAIL.idFromName(match[1]!)).fetch(request)
      return new Response(null, { status: result.status, headers })
    } catch {
      return new Response(null, { status: 503, headers })
    }
  },
}

// Cada pedido conserva el estado de sus dos correos entre solicitudes.
export class OrderEmail {
  constructor(privateState: { storage: { sql: { exec(query: string, ...args: string[]): Iterable<{ status: string }> } } }, env: Env) {
    this.sql = privateState.storage.sql
    this.env = env
    this.sql.exec('CREATE TABLE IF NOT EXISTS copies (recipient TEXT PRIMARY KEY, status TEXT NOT NULL)')
  }
  private readonly sql
  private readonly env: Env

  async fetch(request: Request) {
    const id = new URL(request.url).pathname.split('/').pop()!
    const url = new URL('orders/' + id + '.json', this.env.VITE_DATABASE_URL)
    url.searchParams.set('auth', request.headers.get('Authorization')!.slice(7))
    const response = await fetch(url)
    if (!response.ok) return new Response(null, { status: response.status })
    const order = await response.json() as Order | null
    if (!order) return new Response(null, { status: 404 })

    for (const recipient of ['customer', 'dispatchBranch'] as const) {
      const [copy] = this.sql.exec('SELECT status FROM copies WHERE recipient = ?', recipient)
      if (copy?.status === 'sent') continue
      if (copy) return new Response(null, { status: 409 })
      const template = recipient === 'customer' ? clientTemplate : branchTemplate
      const message = template(order, id)
      this.sql.exec("INSERT INTO copies VALUES (?, 'pending')", recipient)
      const sent = await fetch('https://smtp.maileroo.com/api/v2/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': this.env.MAILEROO_API_KEY },
        body: JSON.stringify({ from: { address: this.env.MAIL_FROM }, to: { address: order[recipient].email }, ...message }),
      })
      const result = await sent.json() as { success: boolean }
      if (!sent.ok || !result.success) {
        if (result.success === false) this.sql.exec('DELETE FROM copies WHERE recipient = ?', recipient)
        return new Response(null, { status: 502 })
      }
      this.sql.exec("UPDATE copies SET status = 'sent' WHERE recipient = ?", recipient)
    }
    return new Response(null, { status: 204 })
  }
}

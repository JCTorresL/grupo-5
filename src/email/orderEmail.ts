import { mkdir, open, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Connect, Plugin } from 'vite'
import type { Order } from '../features/orders/orders.interface.ts'
import { clientTemplate } from './templates/client.template.ts'
import { branchTemplate } from './templates/branch.template.ts'

export function orderEmail(env: Record<string, string>): Plugin {
  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const match = /^\/api\/order-email\/(PED-DEMO-\d{3,})$/.exec(req.url ?? '')
    if (!match) return next()
    if (req.method !== 'POST' || req.headers['x-order-email'] !== '1' ||
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
        req.headers.origin !== 'http://' + req.headers.host) {
      res.writeHead(403).end()
      return
    }
    try {
      const id = match[1]!
      if (!env.MAILEROO_API_KEY || !env.MAIL_FROM) throw new Error('Falta configurar Maileroo.')
      const url = new URL(`orders/${id}.json`, env.VITE_DATABASE_URL)
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error('No se pudo consultar el pedido.')
      const order = await response.json() as Order | null
      if (!order) throw new Error('El pedido no existe.')

      // Una marca por copia evita duplicados, incluso al reiniciar Vite.
      const directory = join('node_modules', '.cache', 'order-email', url.hostname, id)
      await mkdir(directory, { recursive: true })
      for (const recipient of ['customer', 'dispatchBranch'] as const) {
        const template = recipient === 'customer' ? clientTemplate : branchTemplate
        const message = { to: { address: order[recipient].email }, ...template(order, id) }
        const file = join(directory, recipient)
        try {
          await (await open(file, 'wx')).close()
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
          if (await readFile(file, 'utf8') === 'sent') continue
          throw new Error('Envío pendiente de confirmación.')
        }
        const sent = await fetch('https://smtp.maileroo.com/api/v2/emails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Api-Key': env.MAILEROO_API_KEY },
          body: JSON.stringify({ from: { address: env.MAIL_FROM }, ...message }),
          signal: AbortSignal.timeout(10000),
        })
        const result = await sent.json() as { success: boolean }
        if (!sent.ok || !result.success) {
          if (result.success === false) await unlink(file)
          throw new Error('Maileroo no confirmó el envío.')
        }
        await writeFile(file, 'sent')
      }
      res.writeHead(204).end()
    } catch (error) {
      console.warn('[Correo de pedido]', error instanceof Error ? error.message : 'Error de envío')
      res.writeHead(503).end()
    }
  }
  return { name: 'local-order-email', configureServer(server) { server.middlewares.use(handler) },
    configurePreviewServer(server) { server.middlewares.use(handler) } }
}

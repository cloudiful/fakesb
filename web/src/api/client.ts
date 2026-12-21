import { client } from '../generated/openapi/client.gen'
import { normalizeApiBase } from '../utils/api-base'

let configured = false

export function configureApiClient() {
  const baseUrl =
    normalizeApiBase(import.meta.env.VITE_API_BASE) ||
    (typeof window !== 'undefined' ? window.location.origin : '')
  if (configured && client.getConfig().baseUrl === baseUrl) return
  client.setConfig({ baseUrl })
  configured = true
}

configureApiClient()

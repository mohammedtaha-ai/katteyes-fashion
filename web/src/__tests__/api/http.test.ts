import { describe, it, expect, afterEach } from 'vitest'
import type { InternalAxiosRequestConfig } from 'axios'
import { apiClient } from '@/api/client'
import client from '@/api/http'
import { useAuthStore } from '@/stores/auth-store'

const originalAdapter = apiClient.defaults.adapter

function capture() {
  const seen: InternalAxiosRequestConfig[] = []
  apiClient.defaults.adapter = async (config) => {
    seen.push(config)
    return { data: {}, status: 200, statusText: 'OK', headers: {}, config }
  }
  return seen
}

describe('request function for generated API code', () => {
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
    useAuthStore.getState().clear()
  })

  it('goes through apiClient: base URL once and the auth token', async () => {
    const seen = capture()
    useAuthStore.setState({ token: 'tok' })

    await client({ method: 'GET', url: '/admin/dashboard/stats' })

    expect(apiClient.getUri(seen[0])).toBe('http://localhost:8000/api/v1/admin/dashboard/stats')
    expect(seen[0].headers.Authorization).toBe('Bearer tok')
  })

  it('sends FormData as FormData, not as JSON', async () => {
    const seen = capture()
    const form = new FormData()
    form.append('name', 'x')

    await client({ method: 'POST', url: '/admin/products', data: form })

    expect(seen[0].data).toBeInstanceOf(FormData)
  })
})

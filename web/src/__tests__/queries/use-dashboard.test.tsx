import { describe, it, expect } from 'vitest'
import type { ReactNode } from 'react'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAdminDashboardStats } from '@/queries/use-dashboard'
import { sampleDashboardStats } from '../fixtures/dashboard'

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
)

describe('useAdminDashboardStats', () => {
  it('fetches the stats and unwraps the data envelope', async () => {
    const { result } = renderHook(() => useAdminDashboardStats(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(sampleDashboardStats)
  })
})

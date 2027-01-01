import { useGetAdminDashboardStats } from '@/api/generated/hooks/useGetAdminDashboardStats'

/** Generated dashboard query, unwrapped from its `data` envelope. */
export const useAdminDashboardStats = () =>
  useGetAdminDashboardStats({
    query: {
      // Matches the server-side cache lifetime.
      staleTime: 60_000,
      select: (response) => response.data,
    },
  })

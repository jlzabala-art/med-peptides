import { useQuery } from '@tanstack/react-query';
import { fetchRoleNotifications } from '@/repositories/notificationRepository';

export default function useAdminNotifications(roleContext) {
  return useQuery({
    queryKey: ['admin-notifications', roleContext],
    queryFn: () => fetchRoleNotifications(roleContext),
    refetchInterval: 60000,
    staleTime: 30000,
  });
}

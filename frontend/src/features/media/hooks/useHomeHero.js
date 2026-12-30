import { useQuery } from '@tanstack/react-query'

import mediaService from '@/features/media/services/media.service'
import { mediaKeys } from '@/features/media/queries/media.keys'

// Ảnh lớn ở đầu trang chủ do manager chọn. Chưa chọn thì hero = null (dùng ảnh mặc định).
function useHomeHero() {
  const query = useQuery({
    queryKey: mediaKeys.homeHero(),
    queryFn: () => mediaService.getHomeHero(),
    staleTime: 5 * 60_000,
  })

  return {
    hero: query.data ?? null,
    isLoading: query.isLoading,
  }
}

export default useHomeHero
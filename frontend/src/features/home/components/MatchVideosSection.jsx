import { useQueries } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import matchService from '@/features/event/services/match.service'
import { matchKeys } from '@/features/event/queries/match.keys'
import useMediaList from '@/features/media/hooks/useMediaList'
import SectionHeader from '@/shared/components/common/SectionHeader'
import MediaCard from '@/features/media/components/MediaCard'
import { ROUTES } from '@/routes/paths'


const MATCH_LIMIT = 3


function MatchVideosSection() {
  const navigate = useNavigate()  
  const { items } = useMediaList({ mediaType: 'VIDEO', hasMatch: true, size: 30 })

  // Mỗi trận chỉ giữ video mới nhất (danh sách đã xếp mới -> cũ).
  const videos = items
    .filter((item, index) => items.findIndex((other) => other.matchId === item.matchId) === index)
    .slice(0, MATCH_LIMIT)

  const matches = useQueries({
    queries: videos.map((video) => ({
      queryKey: matchKeys.detail(video.matchId),
      queryFn: () => matchService.getById(video.matchId),
    })),
  })

  if (videos.length === 0) return null

  const cards = videos
    .map((video, index) => ({ video, startAt: String(matches[index]?.data?.startAt ?? '') }))
    .sort((a, b) => b.startAt.localeCompare(a.startAt))

  return (
    <section id="match-videos" className="w-full scroll-mt-20 py-space-xl lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          tone="secondary"
          badge="Video Trận Đấu"
          title="Trận Đấu Mới Nhất"
          description="Xem lại những pha bóng đáng nhớ của CLB."
          action={{ label: 'Xem tất cả video', to: `${ROUTES.MEDIA}?type=match`, icon: 'trending_flat' }}
        />

        <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ video }) => (
                <MediaCard
                    key={video.id}
                    item={video}
                    onOpen={(item) => navigate(`${ROUTES.MATCH_VIDEOS(item.matchId)}?v=${item.id}`)}
                />
            ))}
        </div>
      </div>
    </section>
  )
}

export default MatchVideosSection
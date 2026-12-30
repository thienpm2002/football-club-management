import { Menu } from '@base-ui/react/menu'
import { Ban, Edit, EllipsisVertical, Trophy, Video } from 'lucide-react'

import { formatEventDateTime } from '@/features/event/lib/events'
import MatchStatusBadge from '@/features/event/components/MatchStatusBadge'

const ITEM =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none data-highlighted:bg-surface-container-low'

function score(match) {
  return match.score ? `${match.score.teamA} - ${match.score.teamB}` : '—'
}

function Actions({ match, eventStatus, onEdit, onResult, onCancel, onMedia }) {
  const eventOpen = ['upcoming', 'ongoing'].includes(eventStatus)
  const canChange = eventOpen && ['scheduled', 'ongoing'].includes(match.status)
  const canResult = eventStatus !== 'cancelled' && ['ongoing', 'completed'].includes(match.status)
  const canMedia = match.status === 'completed'

  if (!canChange && !canResult && !canMedia) return null

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác với trận ${match.teamAName} và ${match.teamBName}`}
        className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-60">
          <Menu.Popup className="w-52 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none">
            {canMedia && (
              <Menu.Item onClick={() => onMedia(match)} className={ITEM}>
                <Video size={17} className="text-primary" />
                Video trận đấu
              </Menu.Item>
            )}
            {canResult && (
              <Menu.Item onClick={() => onResult(match)} className={ITEM}>
                <Trophy size={17} className="text-primary" />
                {match.status === 'completed' ? 'Sửa tỷ số' : 'Nhập tỷ số'}
              </Menu.Item>
            )}
            {canChange && (
              <>
                <Menu.Item onClick={() => onEdit(match)} className={ITEM}>
                  <Edit size={17} className="text-outline" />
                  Chỉnh sửa
                </Menu.Item>
                <Menu.Item onClick={() => onCancel(match)} className={`${ITEM} text-error`}>
                  <Ban size={17} />
                  Hủy trận
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

function ManagerMatchTable({ items, isFetching, ...actions }) {
  return (
    <div className={`w-full min-w-0 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {items.map((match) => (
          <article key={match.id} className="space-y-3 p-4">
            <div className="flex items-start gap-3">
              <p className="min-w-0 flex-1 wrap-break-word font-semibold text-on-surface">
                {match.teamAName} vs {match.teamBName}
              </p>
              <Actions match={match} {...actions} />
            </div>
            <div className="space-y-2 rounded-lg bg-surface-container-low p-3 text-sm text-on-surface-variant">
              <div className="flex items-center justify-between gap-2">
                <MatchStatusBadge status={match.status} />
                <strong className="text-on-surface">{score(match)}</strong>
              </div>
              <p>{formatEventDateTime(match.startAt)}</p>
              <p className="wrap-break-word">{match.location}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-200 border-collapse text-left text-sm">
          <caption className="sr-only">Danh sách trận đấu của sự kiện</caption>
          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {['Trận đấu', 'Thời gian', 'Địa điểm', 'Tỷ số', 'Trạng thái', ''].map((header, index) => (
                <th key={index} scope="col" className="px-4 py-3 text-label-md font-semibold text-on-surface-variant">
                  {header || <span className="sr-only">Thao tác</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-dim/40">
            {items.map((match) => (
              <tr key={match.id} className="hover:bg-surface-container-low/60">
                <td className="max-w-72 px-4 py-4 font-semibold text-on-surface">
                  {match.teamAName} <span className="font-normal text-outline">vs</span> {match.teamBName}
                </td>
                <td className="px-4 py-4 text-xs text-on-surface-variant">{formatEventDateTime(match.startAt)}</td>
                <td className="max-w-48 px-4 py-4 text-on-surface-variant">{match.location}</td>
                <td className="whitespace-nowrap px-4 py-4 font-bold text-on-surface">{score(match)}</td>
                <td className="px-4 py-4"><MatchStatusBadge status={match.status} /></td>
                <td className="px-4 py-4 text-right"><Actions match={match} {...actions} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManagerMatchTable
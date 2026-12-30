import { cn } from '@/shared/lib/utils'

function MatchScoreline({ match, className }) {
  const { score } = match

  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1.5 text-base font-bold text-on-surface', className)}>
      <span className="min-w-0 wrap-break-word">{match.teamAName}</span>

      {score ? (
        <span className="rounded-md bg-primary px-3 py-1 text-lg leading-none whitespace-nowrap text-on-primary tabular-nums">
          <span className="sr-only">Tỷ số </span>
          {score.teamA}
          <span className="mx-1.5 opacity-60">-</span>
          {score.teamB}
        </span>
      ) : (
        <span className="rounded-md bg-surface-container px-3 py-1 text-sm leading-none text-on-surface-variant">VS</span>
      )}

      <span className="min-w-0 wrap-break-word">{match.teamBName}</span>
    </div>
  )
}

export default MatchScoreline
import { cn } from '@/shared/lib/utils'

const TONES = {
  primary: 'bg-primary/90',
  secondary: 'bg-secondary/90',
}

// photo: { id, image, alt, label, tone, title, description }
function EventPhotoCard({ photo }) {
  return (
    <figure className="group flex flex-col overflow-hidden rounded-xl border border-surface-dim/60 bg-card shadow-sm">
      <div className="relative aspect-4/3 overflow-hidden bg-surface-container">
        <img
          src={photo.image}
          alt={photo.alt}
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {photo.label && (
          <span
            className={cn(
              'absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm',
              TONES[photo.tone] ?? TONES.primary,
            )}
          >
            {photo.label}
          </span>
        )}
      </div>

      <figcaption className="flex-1 p-4">
        <p className="text-body-md font-semibold text-on-surface">{photo.title}</p>
        {photo.description && <p className="mt-1 text-body-sm text-on-surface-variant">{photo.description}</p>}
      </figcaption>
    </figure>
  )
}

export default EventPhotoCard
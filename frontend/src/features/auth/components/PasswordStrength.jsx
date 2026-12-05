import { cn } from '@/shared/lib/utils'

const LABELS = ['Chưa đủ mạnh', 'Yếu', 'Trung bình', 'Khá mạnh', 'Mạnh']
const BAR_COLORS = ['', 'bg-error', 'bg-tertiary-container', 'bg-primary-container', 'bg-primary']

// Chỉ mang tính tham khảo, không ảnh hưởng validate.
function PasswordStrength({ password = '' }) {
  if (password.length === 0) return null

  const score = [
    password.length >= 8,
    password.length >= 12,
    /[A-Z]/.test(password),
    /[0-9!@#$%^&*(),.?":{}|<>]/.test(password),
  ].filter(Boolean).length

  return (
    <div className="mt-3" aria-live="polite">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className={cn('h-1.5 flex-1 rounded-full', score >= item ? BAR_COLORS[score] : 'bg-surface-container')}
          />
        ))}
      </div>
      <p className="mt-1.5 text-right text-xs text-outline">{LABELS[score]}</p>
    </div>
  )
}

export default PasswordStrength
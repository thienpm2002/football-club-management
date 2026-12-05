import { Link } from 'react-router-dom'
import Icon from '@/shared/components/common/Icon'
import { SITE } from '@/shared/lib/constants'
import { PUBLIC_NAV_ITEMS } from '@/routes/navigation'
import { ROUTES } from '@/routes/paths'

const QUICK_LINKS = PUBLIC_NAV_ITEMS.map((item) =>
  item.to === ROUTES.ABOUT ? { ...item, label: 'Điều lệ CLB' } : item,
)

const CONTACTS = [
  { icon: 'call', text: 'Hotline: 09xx xxx xxx (Thông tin minh họa)' },
  { icon: 'mail', text: 'Email: lienhe@clbbongda.example.vn (Minh họa)' },
  { icon: 'chat', text: `Kênh liên lạc: ${SITE.name} (Kênh nội bộ)` },
]

function PublicFooter() {
  return (
    <footer className="mt-20 border-t border-surface-dim/50 bg-white pb-12 pt-16 text-on-surface-variant">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                <Icon name="sports_soccer" className="text-xl" />
              </div>
              <span className="text-base font-bold text-on-surface">{SITE.name}</span>
            </div>
            <p className="mb-6 text-sm leading-relaxed">
              Bóng đá phong trào lành mạnh, minh bạch và gắn kết cộng đồng.
            </p>
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary-fixed-dim/60 bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <Icon name="verified" className="text-base" />
              <span>{SITE.community}</span>
            </div>
          </div>

          <div className="flex flex-col">
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-on-surface">Liên kết nhanh</h4>
            <ul className="space-y-2.5 text-sm">
              {QUICK_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="transition-colors hover:text-primary">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col">
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-on-surface">
              Sân bãi &amp; Sinh hoạt (Tham khảo)
            </h4>
            <div className="flex items-start gap-2 text-sm">
              <Icon name="location_on" className="mt-0.5 text-lg text-primary" />
              <span>Sân cỏ nhân tạo - Khu vực Hà Nội</span>
            </div>
          </div>

          <div className="flex flex-col">
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-on-surface">
              Kênh liên hệ (Minh họa)
            </h4>
            <ul className="space-y-2.5 text-sm">
              {CONTACTS.map((c) => (
                <li key={c.icon} className="flex items-center gap-2">
                  <Icon name={c.icon} className="text-lg text-primary" />
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-surface-dim/50 pt-8 text-[13px] text-outline md:flex-row">
          <p>© {SITE.name}. Bản quyền thuộc cộng đồng thành viên.</p>
          <div className="flex items-center gap-6">
            <Link to={ROUTES.ABOUT} className="transition-colors hover:text-primary">Nội quy đội</Link>
            <span className="inline-block size-1 rounded-full bg-surface-dim" />
            <Link to={ROUTES.ABOUT} className="transition-colors hover:text-primary">Quy chế sinh hoạt</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default PublicFooter
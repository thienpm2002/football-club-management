import { useCallback } from 'react'

import { Activity, CircleCheck, CircleX, CloudCog, Database, LoaderCircle, Mail, RefreshCw, Server, TriangleAlert } from 'lucide-react'

import ManagementPageHeader from '@/shared/components/management/ManagementPageHeader'
import { Button } from '@/shared/components/ui/button'
import useAsyncData from '@/shared/hooks/useAsyncData'
import { SERVICE_STATUS, formatDateTime, getOverallHealth } from '@/features/admin/lib/admin'
import monitoringService from '@/features/admin/services/monitoring.service'
import { cn } from '@/shared/lib/utils'

const SERVICE_ICONS = { api: Server, database: Database, media: CloudCog, email: Mail }

const BANNER = {
  healthy: { icon: CircleCheck, className: 'border-primary-fixed-dim bg-primary-soft text-primary', text: 'Tất cả dịch vụ hoạt động bình thường' },
  degraded: { icon: TriangleAlert, className: 'border-tertiary-container/30 bg-tertiary-container/10 text-tertiary-container', text: 'Một số dịch vụ phản hồi chậm' },
  down: { icon: CircleX, className: 'border-error/30 bg-error-container/50 text-error', text: 'Có dịch vụ đang gián đoạn' },
}

function ServiceRow({ service, dimmed }) {
  const ServiceIcon = SERVICE_ICONS[service.id] ?? Activity
  const status = SERVICE_STATUS[service.status]

  return (
    <li className={cn('flex flex-col gap-3 px-5 py-4 transition-opacity sm:flex-row sm:items-center', dimmed && 'opacity-50')}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary">
          <ServiceIcon size={22} />
        </div>
        <div className="min-w-0">
          <p className="text-body-md font-semibold text-on-surface">{service.name}</p>
          <p className="text-body-sm text-on-surface-variant">{service.description}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4 sm:justify-end">
        <span className="w-20 text-right text-body-sm text-on-surface-variant">{service.latencyMs != null ? `${service.latencyMs} ms` : '—'}</span>
        <span className={cn('inline-flex w-32 items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', status.badgeClass)}>
          <span className={cn('size-1.5 rounded-full', status.dotClass)} />
          {status.label}
        </span>
      </div>
    </li>
  )
}

function MonitoringPage() {
  // Tự kiểm tra khi mở trang; bấm "Kiểm tra lại" để chạy lại.
  const fetchHealth = useCallback(
    () => monitoringService.check(),
    [],
  )

  const { data, isLoading, isFetching, error, reload } = useAsyncData(fetchHealth, 'health')

  const overall = data ? getOverallHealth(data.services) : null
  const banner = error ? BANNER.down : overall ? BANNER[overall] : null
  const BannerIcon = banner?.icon

  return (
    <>
      <ManagementPageHeader
        title="Giám sát hệ thống"
        description="Kiểm tra tình trạng các dịch vụ nền tảng đang vận hành website."
        actions={
          <Button type="button" size="cta" disabled={isFetching} onClick={reload}>
            <RefreshCw className={isFetching ? 'animate-spin' : undefined} />
            Kiểm tra lại
          </Button>
        }
      />

      <div
        role="status"
        className={cn(
          'mb-6 flex items-center gap-4 rounded-xl border p-5 shadow-sm',
          isFetching || !banner ? 'border-surface-dim/60 bg-card text-on-surface' : banner.className,
        )}
      >
        {isFetching ? <LoaderCircle size={28} className="shrink-0 animate-spin text-primary" /> : BannerIcon && <BannerIcon size={28} className="shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-title-md font-bold">
            {isFetching ? 'Đang kiểm tra hệ thống...' : error ? 'Không thể thực hiện kiểm tra' : banner?.text}
          </p>
          {data && (
            <p className="wrap-break-word text-body-sm opacity-80">Lần kiểm tra gần nhất: {formatDateTime(data.checkedAt)}</p>
          )}
          {error && !isFetching && <p className="text-body-sm opacity-80">Vui lòng bấm "Kiểm tra lại" sau ít phút.</p>}
        </div>
      </div>

      <section className="rounded-xl border border-surface-dim/60 bg-card shadow-sm">
        <h2 className="border-b border-surface-dim/50 px-5 py-4 text-title-md font-bold text-on-surface">Các dịch vụ</h2>

        {isLoading ? (
          <div className="space-y-3 p-5" aria-busy="true">
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="h-16 animate-pulse rounded-lg bg-surface-container" />
            ))}
          </div>
        ) : data ? (
          <ul className="divide-y divide-surface-dim/40">
            {data.services.map((service) => (
              <ServiceRow key={service.id} service={service} dimmed={isFetching} />
            ))}
          </ul>
        ) : (
          <p className="p-6 text-center text-body-md text-on-surface-variant">Chưa có dữ liệu kiểm tra.</p>
        )}
      </section>
    </>
  )
}

export default MonitoringPage
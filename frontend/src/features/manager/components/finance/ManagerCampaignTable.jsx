
import { Menu } from '@base-ui/react/menu'
import {
  Ban,
  CheckCircle,
  Edit,
  EllipsisVertical,
  Eye,
  Lock,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import {
  CAMPAIGN_STATUS,
  CAMPAIGN_TYPE,
  formatDate,
  getCampaignPeriod,
} from '@/features/finance/lib/finance'

import { ROUTES } from '@/routes/paths'

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-body-md font-medium text-on-surface outline-none transition-colors data-highlighted:bg-surface-container-low data-highlighted:text-primary'

function CampaignActions({
  campaign,
  onView,
  onEdit,
  onActivate,
  onClose,
  onCancel,
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Thao tác với ${campaign.name}`}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface data-popup-open:bg-surface-container"
      >
        <EllipsisVertical size={20} />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className="z-60"
        >
          <Menu.Popup className="w-52 rounded-xl border border-surface-dim/60 bg-card p-1.5 shadow-xl outline-none">
            <Menu.Item onClick={onView} className={MENU_ITEM_CLASS}>
              <Eye size={17} className="text-outline" />
              Xem chi tiết
            </Menu.Item>

            {campaign.status === 'DRAFT' && (
              <>
                <Menu.Item onClick={onEdit} className={MENU_ITEM_CLASS}>
                  <Edit size={17} className="text-outline" />
                  Chỉnh sửa
                </Menu.Item>

                <Menu.Item onClick={onActivate} className={MENU_ITEM_CLASS}>
                  <CheckCircle size={17} className="text-primary" />
                  Kích hoạt
                </Menu.Item>

                <Menu.Item
                  onClick={onCancel}
                  className={`${MENU_ITEM_CLASS} text-error data-highlighted:text-error`}
                >
                  <Ban size={17} />
                  Hủy đợt
                </Menu.Item>
              </>
            )}

            {campaign.status === 'ACTIVE' && (
              <>
                <Menu.Item onClick={onClose} className={MENU_ITEM_CLASS}>
                  <Lock size={17} className="text-outline" />
                  Đóng đợt
                </Menu.Item>

                <Menu.Item
                  onClick={onCancel}
                  className={`${MENU_ITEM_CLASS} text-error data-highlighted:text-error`}
                >
                  <Ban size={17} />
                  Hủy đợt
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

function CampaignStatusBadge({ status }) {
  const config = CAMPAIGN_STATUS[status]

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        config?.className ?? 'bg-surface-container text-on-surface-variant'
      }`}
    >
      {config?.label ?? 'Không xác định'}
    </span>
  )
}

function CampaignCardSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      <div className="h-5 w-2/3 animate-pulse rounded bg-surface-container" />
      <div className="h-4 w-full animate-pulse rounded bg-surface-container" />
      <div className="h-20 animate-pulse rounded-lg bg-surface-container" />
    </div>
  )
}

function CampaignCard({
  campaign,
  onView,
  onEdit,
  onActivate,
  onClose,
  onCancel,
}) {
  return (
    <article className="min-w-0 space-y-3 p-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-body-md font-semibold text-on-surface">
            {campaign.name}
          </p>

          {campaign.description && (
            <p className="mt-1 line-clamp-2 wrap-break-word text-xs text-on-surface-variant">
              {campaign.description}
            </p>
          )}
        </div>

        <CampaignActions
          campaign={campaign}
          onView={onView}
          onEdit={onEdit}
          onActivate={onActivate}
          onClose={onClose}
          onCancel={onCancel}
        />
      </div>

      <div className="space-y-3 rounded-lg bg-surface-container-low p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-label-sm font-semibold text-on-surface-variant">
              Trạng thái
            </p>
            <div className="mt-1">
              <CampaignStatusBadge status={campaign.status} />
            </div>
          </div>

          <div className="text-right">
            <p className="text-label-sm font-semibold text-on-surface-variant">
              Loại đợt
            </p>
            <p className="mt-1 text-body-sm font-medium text-on-surface">
              {CAMPAIGN_TYPE[campaign.campaignType] ?? 'Khác'}
            </p>
          </div>
        </div>

        {campaign.campaignType === 'MONTHLY' && (
          <div className="flex items-center justify-between gap-2 border-t border-surface-dim/50 pt-3 text-body-sm">
            <span className="text-on-surface-variant">Kỳ đóng góp</span>
            <span className="font-medium text-on-surface">
              {getCampaignPeriod(campaign)}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 border-t border-surface-dim/50 pt-3">
          <div className="min-w-0">
            <p className="text-label-sm font-semibold text-on-surface-variant">
              Bắt đầu
            </p>
            <p className="mt-1 text-body-sm font-medium text-on-surface">
              {formatDate(campaign.startAt)}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-label-sm font-semibold text-on-surface-variant">
              Kết thúc dự kiến
            </p>
            <p className="mt-1 text-body-sm font-medium text-on-surface">
              {formatDate(campaign.endAt)}
            </p>
          </div>
        </div>
      </div>
    </article>
  )
}

function CampaignCardSkeletonList() {
  return (
    <div className="divide-y divide-surface-dim/50">
      <CampaignCardSkeleton />
      <CampaignCardSkeleton />
    </div>
  )
}

function ManagerCampaignTable({
  items,
  isLoading,
  isFetching,
  onEdit,
  onActivate,
  onClose,
  onCancel,
}) {
  const navigate = useNavigate()

  function getActions(campaign) {
    return {
      onView: () =>
        navigate(
          ROUTES.MANAGER_FINANCE_CAMPAIGN_DETAIL(campaign.id),
        ),
      onEdit: () => onEdit(campaign),
      onActivate: () => onActivate(campaign),
      onClose: () => onClose(campaign),
      onCancel: () => onCancel(campaign),
    }
  }

  if (isLoading) {
    return (
      <>
        <div className="xl:hidden">
          <CampaignCardSkeletonList />
        </div>

        <div className="hidden space-y-3 p-5 xl:block">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-16 animate-pulse rounded-lg bg-surface-container-low"
            />
          ))}
        </div>
      </>
    )
  }

  return (
    <div
      className={[
        'w-full min-w-0 transition-opacity',
        isFetching ? 'opacity-60' : '',
      ].join(' ')}
    >
      {/* Mobile và tablet: Card */}
      <div className="divide-y divide-surface-dim/50 xl:hidden">
        {items.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            {...getActions(campaign)}
          />
        ))}
      </div>

      {/* Desktop: Table */}
      <div className="hidden w-full min-w-0 overflow-x-auto overscroll-x-contain xl:block">
        <table className="w-full min-w-212.5 border-collapse text-left text-sm">
          <caption className="sr-only">
            Danh sách các đợt đóng góp của câu lạc bộ
          </caption>

          <thead className="border-b border-surface-dim/50 bg-surface-container-low/60">
            <tr>
              {['Tên đợt', 'Thời gian', 'Loại', 'Trạng thái', ''].map(
                (header, index) => (
                  <th
                    key={index}
                    scope="col"
                    className="px-4 py-3 text-label-md font-semibold tracking-wide text-on-surface-variant"
                  >
                    {header || <span className="sr-only">Thao tác</span>}
                  </th>
                ),
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-surface-dim/40">
            {items.map((campaign) => (
              <tr
                key={campaign.id}
                className="transition-colors hover:bg-surface-container-low/60"
              >
                <td className="max-w-90 px-4 py-4">
                  <p className="font-semibold text-on-surface">
                    {campaign.name}
                  </p>

                  <p className="mt-1 line-clamp-2 text-xs text-on-surface-variant">
                    {campaign.description || 'Không có mô tả'}
                  </p>

                  {campaign.campaignType === 'MONTHLY' && (
                    <span className="mt-2 inline-flex rounded-md bg-secondary-fixed px-2 py-0.5 text-xs font-medium text-secondary">
                      {getCampaignPeriod(campaign)}
                    </span>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-xs text-on-surface-variant">
                  <p>{formatDate(campaign.startAt)}</p>
                  <p className="mt-1">
                    {campaign.endAt
                      ? `Đến ${formatDate(campaign.endAt)}`
                      : 'Không giới hạn'}
                  </p>
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-body-sm text-on-surface-variant">
                  {CAMPAIGN_TYPE[campaign.campaignType] ?? 'Khác'}
                </td>

                <td className="px-4 py-4">
                  <CampaignStatusBadge status={campaign.status} />
                </td>

                <td className="px-4 py-4 text-right">
                  <CampaignActions
                    campaign={campaign}
                    {...getActions(campaign)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManagerCampaignTable

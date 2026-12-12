import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, History, Plus } from 'lucide-react'

import useAuthStore from '@/features/auth/stores/auth.store'
import useMembershipRequests from '@/features/membership/hooks/useMembershipRequests'
import {
  canCreateMembershipRequest,
  MEMBERSHIP_REQUEST_STATUS,
} from '@/features/membership/lib/membership'
import { toast } from '@/shared/stores/toast.store'
import { ROUTES } from '@/routes/paths'

import MembershipRequestList from '@/features/membership/components/MembershipRequestList'
import CreateMembershipRequestDialog from '@/features/membership/components/CreateMembershipRequestDialog'
import CancelMembershipRequestDialog from '@/features/membership/components/CancelMembershipRequestDialog'

import EmptyState from '@/shared/components/common/EmptyState'
import DataLoadError from '@/shared/components/common/DataLoadError'
import Pagination from '@/shared/components/common/Pagination'
import { Button } from '@/shared/components/ui/button'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

function MembershipRequestHistoryPage() {
  const user = useAuthStore((state) => state.user)

  const {
    requests,
    page,
    totalPages,
    totalElements,
    isLoading,
    isFetching,
    error,
    isCreating,
    isCancelling,
    createRequest,
    cancelRequest,
    changePage,
    reload,
  } = useMembershipRequests()

  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  const canCreate = canCreateMembershipRequest(user, requests)
  const hasPendingRequest = requests.some(
    (request) => request.status === MEMBERSHIP_REQUEST_STATUS.PENDING,
  )

  async function handleCreate(message) {
    try {
        await createRequest(message)

        setCreateDialogOpen(false)

        toast.success(
        'Gửi yêu cầu thành công',
        'Yêu cầu tham gia của bạn đang chờ Ban quản lý xét duyệt.',
        )

        return true
    } catch (err) {
        toast.error(
          'Không thể gửi yêu cầu',
          getErrorMessage(err, 'Không thể gửi yêu cầu tham gia lúc này. Vui lòng thử lại.'),
        )

        return false
    }
  }

  async function handleCancel() {
    try {
      await cancelRequest()
      setCancelDialogOpen(false)
      toast.success(
        'Đã hủy yêu cầu tham gia',
        'Yêu cầu đang chờ đã được xóa khỏi lịch sử.',
      )
    } catch (err) {
      toast.error(
        'Không thể hủy yêu cầu',
        getErrorMessage(err, 'Không thể hủy yêu cầu tham gia lúc này. Vui lòng thử lại.'),
      )
    }
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <nav aria-label="Đường dẫn" className="mb-4 flex items-center gap-2 text-body-sm text-on-surface-variant">
        <Link to={ROUTES.HOME} className="transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <ChevronRight size={15} />
        <span aria-current="page" className="font-medium text-on-surface">
          Lịch sử yêu cầu tham gia
        </span>
      </nav>

      <header className="mb-8 flex flex-col justify-between gap-4 border-b border-outline-variant pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-headline-lg">
            Lịch sử yêu cầu tham gia
          </h1>
          <p className="mt-2 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
            Theo dõi trạng thái và xem lại các yêu cầu tham gia {`CLB Bóng Đá Phú Mỹ`} của bạn.
          </p>
          {!isLoading && (
            <p className="mt-2 text-body-sm text-on-surface-variant">
              Tổng số yêu cầu: <strong className="text-on-surface">{totalElements}</strong>
            </p>
          )}
        </div>

        {canCreate && (
          <Button
            type="button"
            size="cta"
            className="shrink-0"
            onClick={() => setCreateDialogOpen(true)}
          >
            <Plus size={18} />
            Gửi yêu cầu tham gia
          </Button>
        )}
      </header>

      {user?.membershipStatus === 'ACTIVE' && (
        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-body-sm text-green-900">
          Bạn đã là thành viên chính thức của câu lạc bộ. Bạn có thể xem lại lịch sử yêu cầu tại đây.
        </div>
      )}

      {hasPendingRequest && (
        <div className="mb-5 rounded-xl border border-orange-200 bg-orange-50 p-4 text-body-sm text-orange-900">
          Bạn đang có một yêu cầu chờ xét duyệt. Vui lòng chờ kết quả trước khi gửi yêu cầu mới.
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4" aria-label="Đang tải lịch sử">
          {[1, 2].map((item) => (
            <div key={item} className="h-52 animate-pulse rounded-xl border border-outline-variant bg-surface-container-low" />
          ))}
        </div>
      ) : error ? (
        <DataLoadError
          onRetry={reload}
          message={getErrorMessage(
            error,
            'Không thể tải lịch sử yêu cầu tham gia.',
          )}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={History}
          title="Bạn chưa có yêu cầu tham gia nào"
          description="Khi gửi yêu cầu tham gia câu lạc bộ, trạng thái xử lý sẽ được hiển thị tại đây."
          action={
            canCreate ? (
              <Button size="cta" onClick={() => setCreateDialogOpen(true)}>
                <Plus size={18} />
                Gửi yêu cầu tham gia
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className={isFetching ? 'opacity-60 transition-opacity' : ''}>
            <MembershipRequestList
              requests={requests}
              onCancel={() => setCancelDialogOpen(true)}
            />
          </div>

          <div className="mt-6">
            <Pagination
                page={page}
                totalPages={totalPages}
                onChange={changePage}
            />
          </div>
        </>
      )}

      <CreateMembershipRequestDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreate}
        isSubmitting={isCreating}
      />

      <CancelMembershipRequestDialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        onConfirm={handleCancel}
        isLoading={isCancelling}
      />
    </section>
  )
}

export default MembershipRequestHistoryPage
import { SearchX, UsersRound } from 'lucide-react'

import MembershipMemberCard from '@/features/membership/components/MembershipMemberCard'
import useMembershipMembers from '@/features/membership/hooks/useMembershipMembers'

import DataLoadError from '@/shared/components/common/DataLoadError'
import DataTablePagination from '@/shared/components/common/DataTablePagination'
import EmptyState from '@/shared/components/common/EmptyState'
import SearchField from '@/shared/components/common/SearchField'
import { Button } from '@/shared/components/ui/button'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const PAGE_SIZES = [12, 24, 48]

function MemberGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-xl border border-surface-dim/60 bg-card p-4"
          aria-hidden="true"
        >
          <div className="size-12 shrink-0 animate-pulse rounded-full bg-surface-container" />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-surface-container" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-surface-container-low" />
          </div>
        </div>
      ))}
    </div>
  )
}

function MembershipMembersPage() {
  const {
    members,
    keyword,
    page,
    size,
    totalElements,
    isLoading,
    isFetching,
    error,
    reload,
    setKeyword,
    changePage,
    changePageSize,
    resetFilters,
  } = useMembershipMembers()

  const hasKeyword = keyword.trim().length > 0

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-headline-lg">
          Danh sách thành viên
        </h1>

        <p className="mt-2 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
          Khám phá những thành viên đang đồng hành cùng CLB Bóng Đá Phú Mỹ.
        </p>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          value={keyword}
          onChange={setKeyword}
          placeholder="Tìm kiếm theo tên thành viên..."
          label="Tìm kiếm thành viên"
          className="w-full sm:max-w-md"
        />

        {!isLoading && !error && (
          <p className="text-body-sm text-on-surface-variant">
            Tổng số thành viên:{' '}
            <strong className="font-semibold text-on-surface">
              {totalElements}
            </strong>
          </p>
        )}
      </div>

      {isLoading ? (
        <MemberGridSkeleton />
      ) : error ? (
        <DataLoadError
          onRetry={reload}
          message={getErrorMessage(error, 'Không thể tải danh sách thành viên.')}
        />
      ) : members.length === 0 ? (
        <EmptyState
          icon={hasKeyword ? SearchX : UsersRound}
          title={
            hasKeyword
              ? 'Không tìm thấy thành viên phù hợp'
              : 'Chưa có thành viên nào'
          }
          description={
            hasKeyword
              ? 'Thử tìm kiếm bằng tên khác.'
              : 'Danh sách thành viên CLB sẽ được hiển thị tại đây.'
          }
          action={
            hasKeyword ? (
              <Button
                type="button"
                variant="soft"
                size="cta"
                onClick={resetFilters}
              >
                Xóa từ khóa tìm kiếm
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className={isFetching ? 'opacity-60 transition-opacity' : undefined}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {members.map((member) => (
                <MembershipMemberCard
                  key={member.userId}
                  member={member}
                />
              ))}
            </div>
          </div>

          <div className="mt-8">
            <DataTablePagination
              page={page}
              pageSize={size}
              total={totalElements}
              pageSizes={PAGE_SIZES}
              noun="thành viên"
              onPageChange={changePage}
              onPageSizeChange={changePageSize}
            />
          </div>
        </>
      )}
    </section>
  )
}

export default MembershipMembersPage
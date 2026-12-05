import { Link, useSearchParams } from 'react-router-dom'
import { Tabs } from '@base-ui/react/tabs'
import { ArrowRight, ImagePlus, KeyRound, ShieldCheck, UserRound } from 'lucide-react'

import AvatarSettings from '@/features/user/components/AvatarSettings'
import PasswordForm from '@/features/user/components/PasswordForm'
import ProfileForm from '@/features/user/components/ProfileForm'
import PageHeader from '@/shared/components/common/PageHeader'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { ACCOUNT_TAB_VALUES, DEFAULT_ACCOUNT_TAB } from '@/features/user/lib/account'
import { SITE } from '@/shared/lib/constants'
import { ROUTES } from '@/routes/paths'
import useAuthStore from '@/features/auth/stores/auth.store'

const TABS = [
  { value: 'profile', label: 'Thông tin cá nhân', icon: UserRound },
  { value: 'avatar', label: 'Ảnh đại diện', icon: ImagePlus },
  { value: 'security', label: 'Bảo mật & Mật khẩu', icon: KeyRound },
]

// Tab nằm trên URL (/account?tab=security) nên menu tài khoản ở header trỏ thẳng được tới từng tab.
function AccountPage() {
  const user = useAuthStore((state) => state.user)
  const [params, setParams] = useSearchParams()

  const rawTab = params.get('tab')
  const tab = ACCOUNT_TAB_VALUES.includes(rawTab) ? rawTab : DEFAULT_ACCOUNT_TAB
  const name = user?.displayName ?? 'Thành viên'

  function handleTabChange(value) {
    setParams(value === DEFAULT_ACCOUNT_TAB ? {} : { tab: value }, { replace: true })
  }

  return (
    <>
      <PageHeader
        icon={UserRound}
        badge="Tài khoản"
        title="Tài khoản của tôi"
        description={`Quản lý thông tin cá nhân và bảo mật tài khoản thành viên ${SITE.name}.`}
        actions={
          <span className="flex items-center gap-2 rounded-lg border border-outline-variant bg-card px-4 py-2 text-label-sm font-semibold text-primary shadow-sm">
            <ShieldCheck size={16} />
            Email đã xác thực
          </span>
        }
      />

      <section className="w-full py-10">
        <Tabs.Root
          value={tab}
          onValueChange={handleTabChange}
          orientation="vertical"
          className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8"
        >
          {/* Cột trái: thẻ người dùng + điều hướng */}
          <aside className="flex flex-col gap-4 lg:col-span-4">
            <div className="flex items-center gap-4 rounded-xl border border-outline-variant bg-card p-5 shadow-sm">
              <UserAvatar name={name} src={user?.avatarUrl ?? user?.avatar} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-title-md font-bold text-on-surface">{name}</p>
                {user?.email && <p className="truncate text-body-sm text-on-surface-variant">{user.email}</p>}
              </div>
            </div>

            <Tabs.List
              aria-label="Mục tài khoản"
              className="flex flex-col gap-1 rounded-xl border border-outline-variant bg-card p-2 shadow-sm"
            >
              {TABS.map(({ value, label, icon: TabIcon }) => (
                <Tabs.Tab
                  key={value}
                  value={value}
                  className="group flex w-full cursor-pointer items-center justify-between rounded-lg px-4 py-3 text-left text-label-md font-medium text-on-surface-variant transition-all outline-none hover:bg-surface-container-low hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary/30 aria-selected:bg-surface-container aria-selected:font-semibold aria-selected:text-primary"
                >
                  <span className="flex items-center gap-3">
                    <TabIcon size={20} />
                    {label}
                  </span>
                  <ArrowRight size={16} className="opacity-50 group-aria-selected:opacity-100" />
                </Tabs.Tab>
              ))}
            </Tabs.List>

            <div className="flex items-start gap-3 rounded-xl border border-outline-variant bg-surface-container-low p-4">
              <ShieldCheck size={20} className="mt-0.5 shrink-0 text-secondary" />
              <div className="text-body-sm text-on-surface-variant">
                <span className="mb-0.5 block font-semibold text-on-surface">Quy chế thành viên CLB</span>
                Thông tin hội viên được bảo vệ nội bộ theo điều lệ sinh hoạt của {SITE.name}.{' '}
                <Link to={ROUTES.ABOUT} className="font-semibold text-secondary hover:underline">
                  Xem điều lệ
                </Link>
              </div>
            </div>
          </aside>

          {/* Cột phải: nội dung từng tab (giữ nguyên dữ liệu đang nhập khi chuyển tab) */}
          <div className="lg:col-span-8">
            <Tabs.Panel value="profile" keepMounted>
              <ProfileForm />
            </Tabs.Panel>
            <Tabs.Panel value="avatar" keepMounted>
              <AvatarSettings />
            </Tabs.Panel>
            <Tabs.Panel value="security" keepMounted>
              <PasswordForm />
            </Tabs.Panel>
          </div>
        </Tabs.Root>
      </section>
    </>
  )
}

export default AccountPage
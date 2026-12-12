import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'

import { RoleBadge } from '@/features/admin/components/UserBadges'
import Alert from '@/shared/components/common/Alert'
import Modal from '@/shared/components/common/Modal'
import RadioCardGroup from '@/shared/components/common/RadioCardGroup'
import UserAvatar from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import { ROLES, ROLE_VALUES } from '@/features/admin/lib/admin'

import { getErrorMessage } from '@/shared/lib/errors/api-error'

const OPTIONS = ROLE_VALUES.map((value) => ({ value, label: ROLES[value].label, description: ROLES[value].description }))

function RoleForm({ user, onSubmit, onClose }) {
  const [role, setRole] = useState(user.role)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (role === user.role || isSaving) return

    setIsSaving(true)
    setError('')

    try {
      await onSubmit(role)
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Không thể đổi vai trò lúc này. Vui lòng thử lại sau.',
        ),
      )
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center gap-3 rounded-lg bg-surface-container-low p-3">
        <UserAvatar name={user.displayName} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body-md font-semibold text-on-surface">{user.displayName}</p>
          <p className="truncate text-xs text-on-surface-variant">{user.email}</p>
        </div>
        <RoleBadge role={user.role} />
      </div>

      <RadioCardGroup legend="Chọn vai trò mới" name="role" options={OPTIONS} value={role} onChange={setRole} disabled={isSaving} />

      {role === 'ADMIN' && user.role !== 'ADMIN' && (
        <Alert tone="warning" title="Cấp quyền Quản trị viên">
          Quản trị viên có toàn quyền với người dùng và hệ thống. Chỉ cấp cho người thật sự tin cậy.
        </Alert>
      )}

      {error && <Alert>{error}</Alert>}

      <div className="flex items-center justify-end gap-3 pt-1">
        <Button type="button" variant="soft" size="cta" disabled={isSaving} onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" size="cta" disabled={role === user.role || isSaving}>
          {isSaving ? (
            <>
              <LoaderCircle className="animate-spin" />
              Đang lưu...
            </>
          ) : (
            'Lưu thay đổi'
          )}
        </Button>
      </div>
    </form>
  )
}

// user = null thì đóng. onSubmit(role) trả Promise (ném lỗi nếu thất bại để hiện trong hộp thoại).
function ChangeRoleDialog({ user, onSubmit, onClose }) {
  return (
    <Modal
      open={Boolean(user)}
      onOpenChange={(open) => !open && onClose()}
      title="Thay đổi vai trò tài khoản"
      description="Vai trò quyết định quyền hạn của tài khoản trên hệ thống"
      className="max-w-lg"
    >
      {user && <RoleForm key={user.id} user={user} onSubmit={onSubmit} onClose={onClose} />}
    </Modal>
  )
}

export default ChangeRoleDialog
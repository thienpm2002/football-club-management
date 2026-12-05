import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import TextField from '@/shared/components/common/TextField'

// TextField + icon khoá + nút ẩn/hiện mật khẩu. Nhận mọi prop của TextField.
function PasswordField({ showLabel = 'Hiện mật khẩu', hideLabel = 'Ẩn mật khẩu', ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField
      icon={LockKeyhole}
      type={visible ? 'text' : 'password'}
      endAdornment={
        <button
          type="button"
          aria-label={visible ? hideLabel : showLabel}
          disabled={props.disabled}
          onClick={() => setVisible((current) => !current)}
          className="cursor-pointer text-outline transition-colors hover:text-on-surface disabled:cursor-not-allowed"
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      }
      {...props}
    />
  )
}

export default PasswordField
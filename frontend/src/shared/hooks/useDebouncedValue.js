import { useEffect, useState } from 'react'

// Trả về `value` sau khi người dùng ngừng thay đổi `delay` ms (dùng cho ô tìm kiếm gọi API).
function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}

export default useDebouncedValue
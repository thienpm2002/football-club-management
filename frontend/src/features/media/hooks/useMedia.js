import { useEffect, useState } from 'react'
import mediaService from '@/features/media/services/media.service'

// Trả về { items, isLoading, error, reload, addComment, upload }.
// addComment / upload cập nhật danh sách tại chỗ nên thẻ và popup tự đổi theo.
function useMedia() {
  const [state, setState] = useState({ items: [], isLoading: true, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    mediaService
      .list()
      .then((items) => {
        if (!cancelled) setState({ items, isLoading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setState({ items: [], isLoading: false, error })
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function reload() {
    setState((current) => ({ ...current, isLoading: true, error: null }))
    setReloadKey((key) => key + 1)
  }

  async function addComment(mediaId, content, authorName) {
    const comment = await mediaService.addComment(mediaId, { content, authorName })

    setState((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === mediaId ? { ...item, comments: [...item.comments, comment] } : item,
      ),
    }))

    return comment
  }

  async function upload(values) {
    const item = await mediaService.upload(values)
    setState((current) => ({ ...current, items: [item, ...current.items] }))
    return item
  }

  return { ...state, reload, addComment, upload }
}

export default useMedia
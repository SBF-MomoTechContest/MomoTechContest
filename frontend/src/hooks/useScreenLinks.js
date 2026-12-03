import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { GLOBAL_LINKS, SCREEN_LINKS } from '../config/links.js'

// Những phần tử có thể trở thành "liên kết" (nút, dòng, thẻ...).
const CANDIDATES = '.btn, .row, .card, .opt, .ptop span, .modal .sm'
// Phần tử tương tác thật (nút, ô nhập...) tự xử lý click, không đi qua bảng điều hướng.
const INTERACTIVE = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL'])

const norm = (el) => el.textContent.replace(/\s+/g, ' ').trim()

function matches(key, text, el) {
  // Khoá dạng biểu thức chính quy (ví dụ dòng có mũi tên ở cuối) chỉ áp dụng cho DÒNG (.row), không áp cho cả thẻ chứa nhiều dòng.
  if (key instanceof RegExp) return el.classList.contains('row') && key.test(text)
  if (key.endsWith('*')) return text.startsWith(key.slice(0, -1))
  return text === key
}

// Tìm đường dẫn cho một phần tử, theo bảng src/config/links.js
function findLink(links, el) {
  const text = norm(el)
  const hit = links.find(([key]) => matches(key, text, el))
  return hit ? hit[1] : null
}

// Gắn điều hướng cho các nút/dòng trong vùng `rootRef` mà không phải sửa file trang.
export default function useScreenLinks(rootRef, app, screenId) {
  const navigate = useNavigate()
  const links = [...(GLOBAL_LINKS[app] || []), ...(SCREEN_LINKS[`${app}:${screenId}`] || [])]

  // Đánh dấu phần tử có liên kết để CSS đổi con trỏ chuột
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.querySelectorAll('[data-link]').forEach((el) => el.removeAttribute('data-link'))
    root.querySelectorAll(CANDIDATES).forEach((el) => {
      if (el.closest('.side') || el.closest('[data-live]') || INTERACTIVE.has(el.tagName)) return
      const to = findLink(links, el)
      if (to) {
        el.setAttribute('data-link', to)
        el.setAttribute('role', 'link')
        el.setAttribute('tabindex', '0')
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, screenId])

  const go = (event) => {
    if (event.target.closest('[data-live]')) return
    if (event.target.closest('a')) return // liên kết thật (thanh bên) tự xử lý
    let el = event.target
    while (el && el !== event.currentTarget) {
      if (INTERACTIVE.has(el.tagName) || el.hasAttribute?.('data-act')) return // nút/ô nhập thật: để trang tự xử lý
      const to = el.getAttribute?.('data-link')
      if (to) {
        navigate(to)
        return
      }
      el = el.parentElement
    }
  }

  return {
    onClick: go,
    onKeyDown: (e) => e.key === 'Enter' && go(e),
  }
}

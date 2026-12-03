import { Fragment } from 'react'

const DEFAULT_LABELS = ['Giới thiệu', 'Kết nối', 'Về bạn', 'Mục tiêu']

// Thanh các bước của luồng "Bắt đầu" (có đường nối giữa các bước).
export default function Steps({ current, labels = DEFAULT_LABELS }) {
  return (
    <div className="steps">
      {labels.map((label, i) => (
        <Fragment key={label}>
          {i > 0 && <span>—</span>}
          <b className={i + 1 === current ? 'on' : ''}>{i + 1}</b> {label}
        </Fragment>
      ))}
    </div>
  )
}

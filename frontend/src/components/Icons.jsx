// Bộ icon đường nét (stroke) dùng chung. Kích thước theo `size`, màu theo `currentColor`.
const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

function Svg({ size = 28, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...base}>
      {children}
    </svg>
  )
}

// Hiểu từng khoản chi: kính lúp trên tờ biên lai
export const IconUnderstand = (p) => (
  <Svg {...p}>
    <path d="M5 3h9l3 3v4" />
    <path d="M5 3v17l2.5-1.5L10 20l2-1.2" />
    <path d="M8 8h5M8 12h2" />
    <circle cx="16" cy="15.5" r="3.5" />
    <path d="m18.7 18.2 2.3 2.3" />
  </Svg>
)

// Thử trước khi quyết định: hai thanh so sánh, một thanh ngắn hơn
export const IconTryFirst = (p) => (
  <Svg {...p}>
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M3 20h18" />
    <path d="m15 6 2 2 4-4" />
  </Svg>
)

// Có mặt khi bạn cần: chuông thông báo
export const IconPresent = (p) => (
  <Svg {...p}>
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" />
    <path d="M10 21a2 2 0 0 0 4 0" />
  </Svg>
)

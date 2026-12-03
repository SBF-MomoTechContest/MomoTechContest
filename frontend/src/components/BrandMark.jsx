import logo from '../assets/sbf/logo.png'

// Logo SBF (chú mèo + chữ) dùng ở thanh đầu các trang không có thanh bên (bắt đầu, đăng nhập...).
export default function BrandMark({ size = 40, text = true }) {
  return (
    <span className="brandmark">
      <img src={logo} alt="SBF" style={{ height: size }} />
      {text && <span className="brand" style={{ fontSize: Math.round(size * 0.75) }}>SBF.</span>}
    </span>
  )
}

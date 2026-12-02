// Dữ liệu giả cho đăng nhập. Định dạng phải GIỐNG dữ liệu BE sẽ trả về (xem authService.js).
export function mockLoginResponse(role) {
  return {
    token: 'mock-token',
    role, // 'user' | 'admin'
    name: role === 'admin' ? 'Admin A' : 'An',
  }
}

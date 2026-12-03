import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { APPS } from './config/apps.js'
import AppShell from './layouts/AppShell.jsx'
import RequireRole from './layouts/RequireRole.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'
import Landing from './pages/public/Landing.jsx'
import LoginAdmin from './pages/public/LoginAdmin.jsx'
import LoginUser from './pages/public/LoginUser.jsx'
import { LIVE_COMPONENTS } from './live/routes.js'
import Register from './pages/public/Register.jsx'

// Cuộn lên đầu trang mỗi khi chuyển màn hình
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// Luồng người dùng:  /  (giới thiệu) -> /dang-ky (người mới) hoặc /dang-nhap (người dùng) hoặc /admin/dang-nhap (quản trị) ->
//   user  -> /user/bat-dau/1 (người mới) hoặc /user (người cũ)       admin -> /admin
// Các route User/Admin được dựng từ danh sách màn hình trong src/pages/<app>/screens.js.
// Thêm trang mới: tạo component trong src/pages/<app>/ rồi thêm một dòng vào screens.js.
export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dang-nhap" element={<LoginUser />} />
        <Route path="/dang-ky" element={<Register />} />
        <Route path="/admin/dang-nhap" element={<LoginAdmin />} />
        {/* /dev: bảng liệt kê mọi màn hình, dành cho nhóm */}
        {import.meta.env.DEV && <Route path="/dev" element={<Home />} />}
        {Object.entries(APPS).flatMap(([app, cfg]) =>
          cfg.screens.filter((screen) => import.meta.env.DEV || LIVE_COMPONENTS[`${app}:${screen.id}`]).map((screen) => (
            <Route
              key={screen.path}
              path={screen.path}
              element={
                <RequireRole role={app}>
                  <AppShell app={app} screen={screen} />
                </RequireRole>
              }
            />
          )),
        )}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

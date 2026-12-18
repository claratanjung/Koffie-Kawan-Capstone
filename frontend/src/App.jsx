import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { DataProvider, useData } from './hooks/DataContext'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Login = lazy(() => import('./pages/Login'))
const Menus = lazy(() => import('./pages/Menus'))
const Orders = lazy(() => import('./pages/Orders'))
const Reports = lazy(() => import('./pages/Reports'))
const Stock = lazy(() => import('./pages/Stock'))
const Assistant = lazy(() => import('./pages/Assistant'))
const Settings = lazy(() => import('./pages/Settings'))
const Users = lazy(() => import('./pages/Users'))

function Protected({ children, ownerOnly = false }) {
  const { user } = useData()
  if (!user) return <Navigate to="/login" replace />
  if (ownerOnly && user.role !== 'owner') return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { user } = useData()
  useEffect(() => {
    document.documentElement.classList.toggle('compact-mode', localStorage.getItem('kk_compact') === 'true')
  }, [])
  return <Suspense fallback={<div className="loading-screen">Memuat halaman...</div>}><Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
    <Route element={<Protected><AppLayout /></Protected>}>
      <Route index element={<Dashboard />} />
      <Route path="orders" element={<Orders />} />
      <Route path="menus" element={<Menus />} />
      <Route path="history" element={user?.role === 'cashier' ? <Reports historyOnly /> : <Navigate to="/" replace />} />
      <Route path="assistant" element={<Protected ownerOnly><Assistant /></Protected>} />
      <Route path="settings" element={<Settings />} />
      <Route path="users" element={<Protected ownerOnly><Users /></Protected>} />
      <Route path="stock" element={<Protected ownerOnly><Stock /></Protected>} />
      <Route path="recipes" element={<Navigate to="/stock?tab=recipes" replace />} />
      <Route path="reports" element={<Protected ownerOnly><Reports /></Protected>} />
    </Route>
    <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
  </Routes></Suspense>
}

export default function App() {
  return <DataProvider><BrowserRouter><AppRoutes /></BrowserRouter></DataProvider>
}

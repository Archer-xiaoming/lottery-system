import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import Home from '@/pages/Home'
import AdminLogin from '@/pages/AdminLogin'
import AdminDashboard from '@/pages/AdminDashboard'
import AdminSessions from '@/pages/AdminSessions'
import AdminPrizes from '@/pages/AdminPrizes'

import LotteryResult from '@/pages/LotteryResult'
import ProtectedRoute from '@/components/ProtectedRoute'

function App() {
  return (
    <Router basename={process.env.NODE_ENV === 'production' ? '/lottery-system' : '/'}>
      <div className="min-h-screen bg-gradient-to-br from-red-400 via-orange-400 to-yellow-400">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/result/:id" element={<LotteryResult />} />
          <Route path="/admin/dashboard" element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/sessions" element={
            <ProtectedRoute>
              <AdminSessions />
            </ProtectedRoute>
          } />

          <Route path="/admin/prizes" element={
            <ProtectedRoute>
              <AdminPrizes />
            </ProtectedRoute>
          } />

        </Routes>
        <Toaster 
          position="top-center"
          toastOptions={{
            style: {
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#333',
            },
          }}
        />
      </div>
    </Router>
  )
}

export default App

import { Navigate } from 'react-router-dom'
import { useStore } from '../store/useStore'

interface ProtectedRouteProps {
  children: React.ReactNode
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const isAdminAuthenticated = useStore((state) => state.isAdminAuthenticated)

  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/login" replace />
  }

  return <>{children}</>
}

export default ProtectedRoute
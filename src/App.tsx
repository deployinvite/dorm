
import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuth } from './hooks/useAuth'
import Layout from './components/Layout'
import LoginPage from './components/LoginPage'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import AccessLogs from './pages/AccessLogs'

function App() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-lg">로딩 중...</div>
      </div>
    )
  }

  return (
    <>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { 
            background: '#374151', 
            color: '#fff',
            borderRadius: '8px'
          },
          success: { 
            style: { background: '#059669' },
            iconTheme: { primary: '#fff', secondary: '#059669' }
          },
          error: { 
            style: { background: '#DC2626' },
            iconTheme: { primary: '#fff', secondary: '#DC2626' }
          }
        }}
      />
      
      <Router>
        {isAuthenticated ? (
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/students" element={<Students />} />
              <Route path="/logs" element={<AccessLogs />} />
              <Route path="/alerts" element={<Navigate to="/logs" />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Layout>
        ) : (
          <Routes>
            <Route path="*" element={<LoginPage />} />
          </Routes>
        )}
      </Router>
    </>
  )
}

export default App

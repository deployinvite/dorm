
import React, { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {Home, Users, FileText, AlertTriangle, LogOut, Shield, Building} from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, signOut } = useAuth()
  const location = useLocation()

  const navigation = [
    { name: '실시간 모니터링', href: '/', icon: Home },
    { name: '학생 관리', href: '/students', icon: Users },
    { name: '출입 로그', href: '/logs', icon: FileText },
    { name: '알림 관리', href: '/alerts', icon: AlertTriangle },
  ]

  const isActive = (path: string) => {
    return location.pathname === path
  }

  return (
    <div className="min-h-screen bg-gray-900 flex">
      {/* 사이드바 */}
      <div className="w-64 bg-gray-800 border-r border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Building className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">출입 관리</h1>
              <p className="text-gray-400 text-sm">관리자 대시보드</p>
            </div>
          </div>
        </div>

        <nav className="mt-6 px-4">
          <ul className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                      isActive(item.href)
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="absolute bottom-0 left-0 right-0 w-64 p-4 border-t border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-600 rounded-full">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-white text-sm font-medium">
                  {user?.userName || '관리자'}
                </p>
                <p className="text-gray-400 text-xs">
                  {user?.userRole || 'ADMIN'}
                </p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              title="로그아웃"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  )
}

export default Layout


import React from 'react'
import { useAuth } from '../hooks/useAuth'
import {Building, Shield, Users, BarChart3} from 'lucide-react'
import toast from 'react-hot-toast'

const LoginPage: React.FC = () => {
  const { signIn } = useAuth()

  const handleLogin = async () => {
    try {
      await signIn()
      toast.success('로그인 성공!')
    } catch (error) {
      toast.error('로그인에 실패했습니다. 다시 시도해주세요.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* 로고 및 제목 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-full mb-6">
            <Building className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            서버리스 출입 관리 시스템
          </h1>
          <p className="text-blue-200">
            기숙사 관리자 전용 대시보드
          </p>
        </div>

        {/* 로그인 카드 */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
          <div className="text-center mb-6">
            <h2 className="text-xl font-semibold text-white mb-2">관리자 로그인</h2>
            <p className="text-gray-300 text-sm">
              JWT 기반 인증을 통해 안전하게 로그인하세요
            </p>
          </div>

          <button
            onClick={handleLogin}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-500/50"
          >
            <div className="flex items-center justify-center space-x-2">
              <Shield className="w-5 h-5" />
              <span>관리자 로그인</span>
            </div>
          </button>

          {/* 기능 소개 */}
          <div className="mt-8 space-y-4">
            <div className="flex items-center space-x-3 text-gray-300">
              <BarChart3 className="w-5 h-5 text-blue-400" />
              <span className="text-sm">실시간 출입 모니터링</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <Users className="w-5 h-5 text-blue-400" />
              <span className="text-sm">학생 정보 관리</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-300">
              <Shield className="w-5 h-5 text-blue-400" />
              <span className="text-sm">보안 알림 시스템</span>
            </div>
          </div>
        </div>

        {/* 기술 스택 정보 */}
        <div className="mt-6 text-center text-xs text-gray-400">
          <p>React.js • API Gateway • Java Lambda • DynamoDB</p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage

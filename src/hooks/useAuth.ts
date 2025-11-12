
import { useState, useEffect } from 'react'
import { lumi } from '../lib/lumi'

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(lumi.auth.isAuthenticated)
  const [user, setUser] = useState(lumi.auth.user)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = lumi.auth.onAuthChange(({ isAuthenticated, user }) => {
      setIsAuthenticated(isAuthenticated)
      setUser(user)
      setLoading(false)
    })

    // 초기 로딩 상태 해제
    setLoading(false)

    return () => unsubscribe()
  }, [])

  const signIn = async () => {
    try {
      await lumi.auth.signIn()
    } catch (error) {
      console.error('로그인 실패:', error)
      throw error
    }
  }

  const signOut = async () => {
    try {
      await lumi.auth.signOut()
    } catch (error) {
      console.error('로그아웃 실패:', error)
      throw error
    }
  }

  return {
    user,
    isAuthenticated,
    loading,
    signIn,
    signOut
  }
}

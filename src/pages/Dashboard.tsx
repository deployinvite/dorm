// src/pages/Dashboard.tsx
import React, { useEffect, useState } from 'react'
import {
  Users,
  Activity,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  Shield,
  Eye,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import toast from 'react-hot-toast'

// ✅ AWS API 레이어 사용
import { getStudents, getAccessLogs, type StudentRow, type AccessLogRow } from '@/lib/api'

const Dashboard: React.FC = () => {
  // 학생/로그/에러/로딩 상태
  const [students, setStudents] = useState<StudentRow[]>([])
  const [recentLogs, setRecentLogs] = useState<AccessLogRow[]>([])
  const [alertCount, setAlertCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    ;(async () => {
      try {
        setLoading(true)

        // 학생 + 최근 로그 동시 로드
        const [stu, lg] = await Promise.all([
          getStudents(),
          getAccessLogs({ limit: 1000 }).then((r) => r.rows),
        ])

        if (!mounted) return
        setStudents(stu)
        setRecentLogs(lg)

        // 오늘 이상 알림 수(현재 백엔드에 알림 타입이 없으므로 0으로 표기)
        setAlertCount(0)
      } catch (e) {
        console.error('대시보드 데이터 불러오기 실패:', e)
        setError('대시보드 데이터를 불러오지 못했습니다.')
        toast.error('데이터를 불러오는 중 오류가 발생했습니다')
      } finally {
        if (mounted) setLoading(false)
      }
    })()

    // 30초마다 폴링
    const t = setInterval(async () => {
      try {
        const [stu, lg] = await Promise.all([
          getStudents(),
          getAccessLogs({ limit: 1000 }).then((r) => r.rows),
        ])
        setStudents(stu)
        setRecentLogs(lg)
      } catch (err) {
        // eslint 규칙 때문에 빈 catch 금지 → 로그만 남김
        console.warn('대시보드 폴링 중 오류:', err)
      }
    }, 30000)

    return () => {
      mounted = false
      clearInterval(t)
    }
  }, [])

  // 재실 인원 계산 (api.getStudents -> presence: '재실' | '외출')
  const presentStudents = students.filter((s) => s.presence === '재실')
  const totalStudents = students.length
  const occupancyRate = totalStudents > 0 ? Math.round((presentStudents.length / totalStudents) * 100) : 0

  // 시간대별 출입 데이터 (샘플)
  const hourlyData = [
    { hour: '06:00', entries: 2, exits: 0 },
    { hour: '08:00', entries: 15, exits: 3 },
    { hour: '10:00', entries: 8, exits: 12 },
    { hour: '12:00', entries: 20, exits: 18 },
    { hour: '14:00', entries: 12, exits: 8 },
    { hour: '16:00', entries: 18, exits: 22 },
    { hour: '18:00', entries: 25, exits: 15 },
    { hour: '20:00', entries: 10, exits: 8 },
    { hour: '22:00', entries: 5, exits: 12 },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-lg">데이터를 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-gray-900 min-h-screen">
      {/* 헤더 */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">실시간 모니터링 대시보드</h1>
        <p className="text-gray-400">마지막 업데이트: {new Date().toLocaleString('ko-KR')}</p>
        {error && <p className="text-red-400 mt-2">{error}</p>}
      </div>

      {/* 핵심 위젯 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* 현재 재실 인원 */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">현재 재실 인원</h3>
            <Users className="w-8 h-8 opacity-80" />
          </div>
          <div className="space-y-2">
            <div className="text-3xl font-bold">{presentStudents.length}명</div>
            <div className="text-blue-200">전체 {totalStudents}명 중 ({occupancyRate}%)</div>
            <div className="w-full bg-blue-700 rounded-full h-2">
              <div
                className="bg-white rounded-full h-2 transition-all duration-500"
                style={{ width: `${occupancyRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* 최근 5분 출입 (현재는 최근 목록 개수로 표시) */}
        <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">최근 출입</h3>
            <Activity className="w-8 h-8 opacity-80" />
          </div>
          <div className="space-y-3">
            <div className="text-3xl font-bold">{recentLogs.length}건</div>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {recentLogs.slice(0, 3).map((log) => (
                <div key={log.logId} className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    {log.action === 'EXIT' ? (
                      <ArrowDownLeft className="w-4 h-4 text-green-200" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 text-green-200" />
                    )}
                    <span>{log.name ?? '-'}</span>
                  </div>
                  <span className="text-green-200">
                    {log.tsIso
                      ? new Date(log.tsIso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
                      : '-'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 이상 알림 카운터(임시 0) */}
        <div className="bg-gradient-to-br from-red-600 to-red-800 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">오늘 이상 알림</h3>
            <AlertTriangle className="w-8 h-8 opacity-80" />
          </div>
          <div className="space-y-2">
            <div className="text-3xl font-bold">{alertCount}건</div>
            <div className="text-red-200">{alertCount > 0 ? '확인이 필요합니다' : '모든 시스템 정상'}</div>
            {alertCount > 0 && (
              <div className="flex items-center space-x-1 text-sm">
                <Shield className="w-4 h-4" />
                <span>AWS SNS 연동 활성</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 상세 섹션 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 현재 재실 학생 */}
        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">현재 재실 학생</h3>
            <Eye className="w-6 h-6 text-gray-400" />
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {presentStudents.length > 0 ? (
              presentStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                  <div>
                    <div className="text-white font-medium">{s.name}</div>
                    <div className="text-gray-400 text-sm">
                      {s.studentNo} • {s.room || '-'}호
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-green-400 text-sm font-medium">재실</div>
                    <div className="text-gray-400 text-xs">
                      {s.lastSeenIso
                        ? new Date(s.lastSeenIso).toLocaleTimeString('ko-KR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '-'}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-400 py-8">현재 재실 중인 학생이 없습니다</div>
            )}
          </div>
        </div>

        {/* 시간대별 출입 그래프 */}
        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">시간대별 출입 현황</h3>
            <Clock className="w-6 h-6 text-gray-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="hour" stroke="#9CA3AF" fontSize={12} />
                <YAxis stroke="#9CA3AF" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                  }}
                />
                <Bar dataKey="entries" fill="#3B82F6" name="입실" radius={[2, 2, 0, 0]} />
                <Bar dataKey="exits" fill="#EF4444" name="퇴실" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 최근 출입 로그 타임라인 */}
      <div className="mt-6 bg-gray-800 rounded-xl p-6">
        <h3 className="text-xl font-semibold text-white mb-6">최근 출입 로그</h3>
        <div className="space-y-4">
          {recentLogs.map((log) => (
            <div key={log.logId} className="flex items-center space-x-4 p-4 bg-gray-700 rounded-lg">
              <div
                className={`p-2 rounded-full ${
                  log.action === 'EXIT' ? 'bg-red-600' : 'bg-green-600'
                }`}
              >
                {log.action === 'EXIT' ? (
                  <ArrowDownLeft className="w-4 h-4 text-white" />
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-white" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-white font-medium">{log.name ?? '-'}</span>
                    <span className="text-gray-400 ml-2">{log.studentNo ? `(${log.studentNo})` : ''}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-gray-300 text-sm">
                      {log.tsIso ? new Date(log.tsIso).toLocaleString('ko-KR') : '-'}
                    </div>
                    <div className="text-gray-400 text-xs">{log.room ?? '-'}</div>
                  </div>
                </div>
                {/* 백엔드 알림 타입이 아직 없으므로 알림 표시 생략 */}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Dashboard

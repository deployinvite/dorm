// src/pages/AccessLogs.tsx
import React, { useState, useEffect, useCallback } from 'react'
import { FileText, Search, Filter, Download, ArrowUpRight, ArrowDownLeft, AlertTriangle, CheckCircle } from 'lucide-react'
import { format, startOfDay, endOfDay } from 'date-fns'
import toast from 'react-hot-toast'

// ✅ AWS API 레이어
import { getAccessLogs, type AccessLogRow } from '@/lib/api'

/** 화면 렌더링용 로컬 타입 (기존 UI 유지) */
interface AccessLog {
  _id: string
  student_id: string
  student_name: string
  card_uid: string
  access_type: 'IN' | 'OUT'
  timestamp: string
  location: string
  is_authorized: boolean
  alert_type: 'NONE' | 'UNREGISTERED_CARD' | 'AFTER_HOURS' | 'DUPLICATE_ENTRY'
}

const AccessLogs: React.FC = () => {
  const [logs, setLogs] = useState<AccessLog[]>([])
  const [filteredLogs, setFilteredLogs] = useState<AccessLog[]>([])
  const [loading, setLoading] = useState(true)

  // 필터 상태
  const [searchTerm, setSearchTerm] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [accessTypeFilter, setAccessTypeFilter] = useState<string>('ALL')
  const [alertFilter, setAlertFilter] = useState<string>('ALL')
  const [currentPage, setCurrentPage] = useState(1)
  const [logsPerPage] = useState(20)

  // ✅ AWS에서 출입 로그 조회
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true)
      const { rows } = await getAccessLogs({ limit: 1000 }) // 최근 1000건

      // AWS → 화면 모델 매핑
      const mapped: AccessLog[] = rows.map((r: AccessLogRow) => ({
        _id: r.logId,
        student_id: r.studentNo ?? '',
        student_name: r.name ?? '',
        card_uid: r.cardUid,
        access_type: r.action === 'EXIT' ? 'OUT' : 'IN', // REGISTER도 IN으로 표기
        timestamp: (r.isoTimestamp ?? '') || '',
        // 위치는 백엔드 스키마에 없으므로 호실(room) 표시 또는 '-'
        location: r.room ?? '-',
        // 인증/알림은 현재 스키마에 없으므로 기본값
        is_authorized: true,
        alert_type: 'NONE',
      }))

      setLogs(mapped)
    } catch (error) {
      console.error('출입 로그 조회 실패:', error)
      toast.error('출입 로그를 불러오는 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }, [])

  // 필터링 적용
  useEffect(() => {
    let filtered = logs

    // 검색어 필터
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      filtered = filtered.filter((log) =>
        (log.student_name || '').toLowerCase().includes(q) ||
        (log.student_id || '').toLowerCase().includes(q) ||
        (log.card_uid || '').toLowerCase().includes(q)
      )
    }

    // 날짜 필터
    if (dateFrom) {
      const fromDate = startOfDay(new Date(dateFrom))
      filtered = filtered.filter((log) => log.timestamp && new Date(log.timestamp) >= fromDate)
    }
    if (dateTo) {
      const toDate = endOfDay(new Date(dateTo))
      filtered = filtered.filter((log) => log.timestamp && new Date(log.timestamp) <= toDate)
    }

    // 출입 유형 필터
    if (accessTypeFilter !== 'ALL') {
      filtered = filtered.filter((log) => log.access_type === accessTypeFilter)
    }

    // 알림 유형 필터(현재는 기본 NONE만 존재)
    if (alertFilter !== 'ALL') {
      if (alertFilter === 'NORMAL') {
        filtered = filtered.filter((log) => log.alert_type === 'NONE')
      } else {
        filtered = filtered.filter((log) => log.alert_type === alertFilter)
      }
    }

    setFilteredLogs(filtered)
    setCurrentPage(1)
  }, [logs, searchTerm, dateFrom, dateTo, accessTypeFilter, alertFilter])

  // 페이지네이션
  const indexOfLastLog = currentPage * logsPerPage
  const indexOfFirstLog = indexOfLastLog - logsPerPage
  const currentLogs = filteredLogs.slice(indexOfFirstLog, indexOfLastLog)
  const totalPages = Math.ceil(filteredLogs.length / logsPerPage)

  // 필터 초기화
  const resetFilters = () => {
    setSearchTerm('')
    setDateFrom('')
    setDateTo('')
    setAccessTypeFilter('ALL')
    setAlertFilter('ALL')
  }

  // CSV 내보내기
  const exportToCSV = () => {
    const headers = ['시간', '학번', '학생명', '카드UID', '출입유형', '위치', '인증여부', '알림유형']
    const csvData = filteredLogs.map((log) => [
      log.timestamp ? new Date(log.timestamp).toLocaleString('ko-KR') : '',
      log.student_id,
      log.student_name,
      log.card_uid,
      log.access_type === 'IN' ? '입실' : '퇴실',
      log.location,
      log.is_authorized ? '인증' : '미인증',
      log.alert_type === 'NONE' ? '정상' : log.alert_type,
    ])

    const csvContent = [headers, ...csvData]
      .map((row) => row.map((field) => `"${field ?? ''}"`).join(','))
      .join('\n')

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `출입로그_${format(new Date(), 'yyyy-MM-dd')}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-lg">출입 로그를 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-gray-900 min-h-screen">
      {/* 헤더 */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">출입 로그</h1>
            <p className="text-gray-400">총 {filteredLogs.length}건의 출입 기록 (전체 {logs.length}건)</p>
          </div>
          <button
            onClick={exportToCSV}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Download className="w-5 h-5" />
            <span>CSV 내보내기</span>
          </button>
        </div>
      </div>

      {/* 필터 섹션 */}
      <div className="bg-gray-800 rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            필터 및 검색
          </h3>
          <button onClick={resetFilters} className="text-blue-400 hover:text-blue-300 text-sm transition-colors">
            필터 초기화
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* 검색 */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">검색 (학번, 이름, 카드UID)</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="검색어 입력..."
              />
            </div>
          </div>

          {/* 시작/종료 날짜 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">시작 날짜</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">종료 날짜</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 출입 유형 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">출입 유형</label>
            <select
              value={accessTypeFilter}
              onChange={(e) => setAccessTypeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">전체</option>
              <option value="IN">입실</option>
              <option value="OUT">퇴실</option>
            </select>
          </div>

          {/* 알림 유형(현재 기본 NONE) */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">알림 유형</label>
            <select
              value={alertFilter}
              onChange={(e) => setAlertFilter(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">전체</option>
              <option value="NORMAL">정상</option>
              <option value="UNREGISTERED_CARD">미등록 카드</option>
              <option value="AFTER_HOURS">시간 외 출입</option>
              <option value="DUPLICATE_ENTRY">중복 출입</option>
            </select>
          </div>
        </div>
      </div>

      {/* 테이블 */}
      <div className="bg-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">시간</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">학생 정보</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">카드 UID</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">출입 유형</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">위치</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {currentLogs.map((log) => (
                <tr key={log._id} className="hover:bg-gray-700 transition-colors">
                  <td className="px-6 py-4">
                    <div className="text-white font-medium">
                      {log.timestamp ? format(new Date(log.timestamp), 'MM/dd HH:mm:ss') : '-'}
                    </div>
                    <div className="text-gray-400 text-sm">
                      {log.timestamp ? format(new Date(log.timestamp), 'yyyy년 MM월 dd일') : ''}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="text-white font-medium">{log.student_name || '-'}</div>
                    <div className="text-gray-400 text-sm">{log.student_id || ''}</div>
                  </td>

                  <td className="px-6 py-4">
                    <code className="text-blue-400 bg-gray-900 px-2 py-1 rounded text-sm">{log.card_uid}</code>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {log.access_type === 'IN' ? (
                        <>
                          <ArrowUpRight className="w-5 h-5 text-green-400" />
                          <span className="text-green-400 font-medium">입실</span>
                        </>
                      ) : (
                        <>
                          <ArrowDownLeft className="w-5 h-5 text-red-400" />
                          <span className="text-red-400 font-medium">퇴실</span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className="text-gray-300">{log.location || '-'}</span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {log.is_authorized ? (
                        <CheckCircle className="w-5 h-5 text-green-400" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                      )}
                      <div className={`text-sm font-medium ${log.is_authorized ? 'text-green-400' : 'text-red-400'}`}>
                        {log.is_authorized ? '정상' : '비정상'}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 빈 상태 */}
        {currentLogs.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">
              {filteredLogs.length === 0 ? '조건에 맞는 출입 로그가 없습니다' : '표시할 로그가 없습니다'}
            </p>
          </div>
        )}

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="bg-gray-700 px-6 py-4 flex items-center justify-between">
            <div className="text-sm text-gray-300">
              {indexOfFirstLog + 1}-{Math.min(indexOfLastLog, filteredLogs.length)} / {filteredLogs.length}건
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 bg-gray-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-500 transition-colors"
              >
                이전
              </button>
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = Math.max(1, Math.min(currentPage - 2 + i, totalPages - 4 + i))
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-1 rounded transition-colors ${
                        currentPage === pageNum ? 'bg-blue-600 text-white' : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 bg-gray-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-500 transition-colors"
              >
                다음
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AccessLogs

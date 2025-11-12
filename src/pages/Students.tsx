// src/pages/Students.tsx
import React, { useEffect, useState, useCallback } from 'react'
import { getStudents, type StudentRow } from '@/lib/api'   // ✅ 조회: AWS API
import { lumi } from '../lib/lumi'                         // ✳️ 생성/수정/삭제는 기존 로직 유지
import { Users, Plus, Search, Edit, Trash2, Save, X, UserCheck, UserX, Phone, Mail } from 'lucide-react'
import toast from 'react-hot-toast'

/* ========= 타입 & 유틸 ========= */

// 상태 옵션(타입 세이프)
const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'GRADUATED'] as const
type Status = typeof STATUS_OPTIONS[number]
type InOut = 'IN' | 'OUT'

function toStatus(v: string): Status {
  return (STATUS_OPTIONS as readonly string[]).includes(v) ? (v as Status) : 'ACTIVE'
}

// 화면 렌더에 사용하는 학생 타입 (네 기존 필드명 그대로)
interface Student {
  _id: string
  student_id: string
  student_name: string
  card_uid: string
  room_number: string
  phone?: string
  email?: string
  status: Status                  // 'ACTIVE' | 'INACTIVE' | 'GRADUATED'
  current_status: InOut           // 'IN' | 'OUT'
  last_access?: string            // ISO-8601
}

// AWS → 화면 모델 매핑
function mapEnrollStatus(s?: StudentRow['enrollStatus']): Status {
  switch (s) {
    case '재학': return 'ACTIVE'
    case '휴학': return 'INACTIVE'
    case '자퇴': return 'GRADUATED'
    default: return 'ACTIVE'
  }
}
function mapPresence(p?: StudentRow['presence']): InOut {
  switch (p) {
    case '재실': return 'IN'
    case '외출': return 'OUT'
    default: return 'OUT'
  }
}
function normalizeRoom(room?: string | null) {
  if (!room) return ''
  return room.replace(/호$/, '') // "232호" → "232" (렌더에서 '호'를 붙이므로)
}

/* ========= 컴포넌트 ========= */

const Students: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([])
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState<Partial<Student>>({})

  // ✅ 목록 조회: AWS에서 받아서 화면 모델로 매핑
  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true)
      const rows = await getStudents() // AWS API 호출
      const mapped: Student[] = rows.map((r) => ({
        _id: r.id || r.cardUid || '',
        student_id: r.studentNo || '',
        student_name: r.name || '',
        card_uid: r.cardUid || '',
        room_number: normalizeRoom(r.room),
        phone: r.phone || undefined,
        email: r.email || undefined,
        status: mapEnrollStatus(r.enrollStatus),
        current_status: mapPresence(r.presence),
        last_access: r.lastSeenIso || undefined,
      }))
      setStudents(mapped)
    } catch (error) {
      console.error('학생 목록 조회 실패(AWS):', error)
      toast.error('학생 목록을 불러오는 중 오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }, [])

  // 필터링
  useEffect(() => {
    let filtered = students

    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      filtered = filtered.filter(student =>
        (student.student_name || '').toLowerCase().includes(q) ||
        (student.student_id || '').toLowerCase().includes(q) ||
        (student.room_number || '').includes(searchTerm)
      )
    }

    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(student => student.status === statusFilter)
    }

    setFilteredStudents(filtered)
  }, [students, searchTerm, statusFilter])

  // ✳️ 생성/수정(기존 lumi 유지)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const studentData = {
        ...formData,
        updatedAt: new Date().toISOString(),
        ...(editingStudent ? {} : {
          createdAt: new Date().toISOString(),
          creator: 'admin',
          current_status: 'OUT' as const
        })
      }

      if (editingStudent) {
        await lumi.entities.students.update(editingStudent._id, studentData)
        toast.success('학생 정보가 수정되었습니다')
      } else {
        await lumi.entities.students.create(studentData)
        toast.success('새 학생이 등록되었습니다')
      }

      setShowForm(false)
      setEditingStudent(null)
      setFormData({})
      await fetchStudents()
    } catch (error) {
      console.error('학생 정보 저장 실패:', error)
      toast.error('학생 정보 저장 중 오류가 발생했습니다')
    }
  }

  // ✳️ 삭제(기존 lumi 유지)
  const handleDelete = async (student: Student) => {
    if (!confirm(`${student.student_name} 학생을 삭제하시겠습니까?`)) return
    try {
      await lumi.entities.students.delete(student._id)
      toast.success('학생이 삭제되었습니다')
      await fetchStudents()
    } catch (error) {
      console.error('학생 삭제 실패:', error)
      toast.error('학생 삭제 중 오류가 발생했습니다')
    }
  }

  // 편집 시작
  const startEdit = (student: Student) => {
    setEditingStudent(student)
    setFormData({
      student_id: student.student_id,
      student_name: student.student_name,
      card_uid: student.card_uid,
      room_number: student.room_number,
      phone: student.phone || '',
      email: student.email || '',
      status: student.status
    })
    setShowForm(true)
  }

  // 새 학생 추가
  const startAdd = () => {
    setEditingStudent(null)
    setFormData({ status: 'ACTIVE' })
    setShowForm(true)
  }

  useEffect(() => {
    fetchStudents()
  }, [fetchStudents])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-lg">학생 목록을 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-gray-900 min-h-screen">
      {/* 헤더 */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">학생 관리</h1>
            <p className="text-gray-400">총 {students.length}명의 학생이 등록되어 있습니다</p>
          </div>
          <button
            onClick={startAdd}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>새 학생 등록</span>
          </button>
        </div>
      </div>

      {/* 검색 및 필터 */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="학생명, 학번, 호실로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(e.target.value)}
          className="px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">전체 상태</option>
          <option value="ACTIVE">재학</option>
          <option value="INACTIVE">휴학</option>
          <option value="GRADUATED">졸업</option>
        </select>
      </div>

      {/* 학생 목록 */}
      <div className="bg-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">학생 정보</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">카드 UID</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">연락처</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">상태</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">현재 위치</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredStudents.map((student) => (
                <tr key={student._id} className="hover:bg-gray-700 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-white font-medium">{student.student_name}</div>
                      <div className="text-gray-400 text-sm">
                        {student.student_id} • {student.room_number}호
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-blue-400 bg-gray-900 px-2 py-1 rounded text-sm">
                      {student.card_uid}
                    </code>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      {student.phone && (
                        <div className="flex items-center space-x-1 text-gray-300 text-sm">
                          <Phone className="w-4 h-4" />
                          <span>{student.phone}</span>
                        </div>
                      )}
                      {student.email && (
                        <div className="flex items-center space-x-1 text-gray-300 text-sm">
                          <Mail className="w-4 h-4" />
                          <span>{student.email}</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      student.status === 'ACTIVE' 
                        ? 'bg-green-100 text-green-800'
                        : student.status === 'INACTIVE'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {student.status === 'ACTIVE' && '재학'}
                      {student.status === 'INACTIVE' && '휴학'}
                      {student.status === 'GRADUATED' && '졸업'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {student.current_status === 'IN' ? (
                        <UserCheck className="w-5 h-5 text-green-400" />
                      ) : (
                        <UserX className="w-5 h-5 text-gray-400" />
                      )}
                      <span className={`text-sm ${
                        student.current_status === 'IN' ? 'text-green-400' : 'text-gray-400'
                      }`}>
                        {student.current_status === 'IN' ? '재실' : '외출'}
                      </span>
                    </div>
                    {student.last_access && (
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(student.last_access).toLocaleString('ko-KR')}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => startEdit(student)}
                        className="p-2 text-blue-400 hover:text-blue-300 transition-colors"
                        title="편집"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(student)}
                        className="p-2 text-red-400 hover:text-red-300 transition-colors"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">
              {searchTerm || statusFilter !== 'ALL' 
                ? '검색 조건에 맞는 학생이 없습니다' 
                : '등록된 학생이 없습니다'
              }
            </p>
          </div>
        )}
      </div>

      {/* 학생 등록/편집 폼 모달 */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">
                {editingStudent ? '학생 정보 수정' : '새 학생 등록'}
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">학번 *</label>
                <input
                  type="text"
                  required
                  value={formData.student_id || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, student_id: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: 2024001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">학생명 *</label>
                <input
                  type="text"
                  required
                  value={formData.student_name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, student_name: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: 김민수"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">카드 UID *</label>
                <input
                  type="text"
                  required
                  value={formData.card_uid || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, card_uid: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: 04A1B2C3D4E5F6"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">호실 번호 *</label>
                <input
                  type="text"
                  required
                  value={formData.room_number || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, room_number: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: 301"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">연락처</label>
                <input
                  type="tel"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: 010-1234-5678"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">이메일</label>
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="예: student@university.ac.kr"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">재학 상태 *</label>
                <select
                  required
                  value={formData.status || 'ACTIVE'}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setFormData(prev => ({ ...prev, status: toStatus(e.target.value) }))
                  }
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ACTIVE">재학</option>
                  <option value="INACTIVE">휴학</option>
                  <option value="GRADUATED">졸업</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingStudent ? '수정' : '등록'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Students

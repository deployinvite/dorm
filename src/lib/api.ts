// src/lib/api.ts
// 공용 API 레이어: 학생 목록 + 출입 로그

export type PresenceStatus = '재실' | '외출';
export type EnrollStatus = '재학' | '휴학' | '자퇴';

export interface StudentRow {
  id: string;              // 내부 PK (studentId)
  name: string;            // 이름
  studentNo: string;       // 학번
  room: string;            // 호실
  cardUid?: string | null;
  phone?: string | null;
  email?: string | null;
  enrollStatus: EnrollStatus;
  presence: PresenceStatus;
  lastSeenIso?: string | null;
  lastSeenText?: string | null;
}

// ---- BASE URL 정규화 ----
// 예) 'https://.../prod/'  -> 'https://.../prod'
const RAW_BASE = import.meta.env.VITE_API_BASE ?? '';
const API_BASE = RAW_BASE.replace(/\/+$/, '');

// ---- AWS 원본 타입(학생) ----
type AwsStudentItem = {
  studentId: string;
  name: string;
  studentNo: string;
  room?: string | null;
  cardUid?: string | null;
  phone?: string | null;
  email?: string | null;
  enrollStatus?: 'ENROLLED' | 'LEAVE' | 'DROPPED' | string | null;
  presence?: 'ENTERED' | 'EXITED' | string | null;
  lastSeenIso?: string | null;
};

type AwsStudentsResponse = {
  items: AwsStudentItem[];
  count: number;
};

// ---- 유틸 ----
function toLocaleText(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(d);
  } catch {
    return d.toString();
  }
}

function mapEnrollStatus(src?: string | null): EnrollStatus {
  switch (src) {
    case 'ENROLLED': return '재학';
    case 'LEAVE':    return '휴학';
    case 'DROPPED':  return '자퇴';
    default:         return '재학';
  }
}

function mapPresence(src?: string | null): PresenceStatus {
  switch (src) {
    case 'ENTERED': return '재실';
    case 'EXITED':  return '외출';
    default:        return '외출';
  }
}

// ---- 공통 fetch 래퍼 ----
async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const safePath = path.startsWith('/') ? path : `/${path}`;
  const url = API_BASE ? `${API_BASE}${safePath}` : safePath;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      credentials: 'omit',
    });

    const textBody = res.ok ? null : await res.text().catch(() => null);
    if (!res.ok) {
      throw new Error(
        `HTTP ${res.status} ${res.statusText} @ ${url}` +
        (textBody ? `\n${textBody}` : '')
      );
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

// ===== Students =====
export async function getStudents(): Promise<StudentRow[]> {
  const data = await apiFetch<AwsStudentsResponse>('/students');
  const items = Array.isArray(data?.items) ? data.items : [];

  return items.map((s) => {
    const lastSeenText = toLocaleText(s.lastSeenIso);
    return {
      id: s.studentId,
      name: s.name,
      studentNo: s.studentNo,
      room: s.room ?? '',
      cardUid: s.cardUid ?? null,
      phone: s.phone ?? null,
      email: s.email ?? null,
      enrollStatus: mapEnrollStatus(s.enrollStatus),
      presence: mapPresence(s.presence),
      lastSeenIso: s.lastSeenIso ?? null,
      lastSeenText,
    } as StudentRow;
  });
}

// ===== Access Logs =====
export type AccessAction = 'ENTER' | 'EXIT' | 'REGISTER';

export interface AccessLogRow {
  logId: string;
  cardUid: string;
  action: AccessAction;     // 'ENTER' | 'EXIT' | 'REGISTER'
  isoTimestamp?: string | null; // 원본 ISO
  timestamp?: number | null;    // (있으면 사용)
  // 선택적 Enrich 필드(백엔드에서 붙여줄 수도 있음)
  name?: string | null;
  studentNo?: string | null;
  room?: string | null;
}

type AwsLogItem = {
  logId: string;
  cardUid: string;
  action?: string | null;
  isoTimestamp?: string | null;
  timestamp?: number | null;
  name?: string | null;
  studentNo?: string | null;
  room?: string | null;
};

type AwsLogsResponse = {
  items: AwsLogItem[];
  count: number;
  nextToken?: string;
};

export async function getAccessLogs(params?: {
  limit?: number;
  since?: string;  // ISO
  until?: string;  // ISO
  nextToken?: string;
}): Promise<{ rows: AccessLogRow[]; nextToken?: string }> {
  const qs = new URLSearchParams();
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.since) qs.set('since', params.since);
  if (params?.until) qs.set('until', params.until);
  if (params?.nextToken) qs.set('nextToken', params.nextToken);

  const data = await apiFetch<AwsLogsResponse>(`/logs${qs.toString() ? `?${qs}` : ''}`);

  // 최신순 정렬 보정
  const items = (data.items || []).slice().sort((a, b) => {
    const ta = a.timestamp ?? (a.isoTimestamp ? Date.parse(a.isoTimestamp) : 0);
    const tb = b.timestamp ?? (b.isoTimestamp ? Date.parse(b.isoTimestamp) : 0);
    return tb - ta;
  });

  const rows: AccessLogRow[] = items.map((it) => ({
    logId: it.logId,
    cardUid: it.cardUid,
    action: (it.action as AccessAction) || 'ENTER',
    isoTimestamp: it.isoTimestamp ?? null,
    timestamp: it.timestamp ?? (it.isoTimestamp ? Date.parse(it.isoTimestamp) : null),
    name: it.name ?? null,
    studentNo: it.studentNo ?? null,
    room: it.room ?? null,
  }));

  return { rows, nextToken: data.nextToken };
}

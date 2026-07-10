/**
 * Centralized API client for the tuition CRM frontend.
 * All backend requests should go through these helpers.
 */

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3005';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BACKEND_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  // --- Users (Students/Teachers/Parents) ---
  getStudents: () => request<any>('/api/users?role=student'),
  getTeachers: () => request<any>('/api/users?role=teacher'),
  getParents:  () => request<any>('/api/users?role=parent'),
  createUser:  (data: any) => request<any>('/api/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser:  (id: string, data: any) => request<any>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser:  (id: string) => request<any>(`/api/users/${id}`, { method: 'DELETE' }),

  // --- Batches ---
  getBatches:  () => request<any>('/api/batches'),
  createBatch: (data: any) => request<any>('/api/batches', { method: 'POST', body: JSON.stringify(data) }),
  updateBatch: (id: string, data: any) => request<any>(`/api/batches/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // --- Attendance ---
  getAttendance: (params?: string) => request<any>(`/api/attendance${params ? '?' + params : ''}`),
  markAttendance: (data: any) => request<any>('/api/attendance', { method: 'POST', body: JSON.stringify(data) }),
  editAttendance: (data: { id: string; status: string; reason: string }) =>
    request<any>('/api/attendance', { method: 'PUT', body: JSON.stringify(data) }),

  // --- Fees ---
  getFees: (studentId?: string) => request<any>(`/api/fees${studentId ? '?student_id=' + studentId : ''}`),
  getFeeStats: () => request<any>('/api/fees/stats'),
  collectFee: (data: any) => request<any>('/api/fees', { method: 'POST', body: JSON.stringify(data) }),

  // --- Expenses ---
  getExpenses: () => request<any>('/api/expenses'),
  createExpense: (data: any) => request<any>('/api/expenses', { method: 'POST', body: JSON.stringify(data) }),

  // --- Salary ---
  getSalary: () => request<any>('/api/salary'),

  // --- Announcements ---
  getAnnouncements: () => request<any>('/api/announcements'),
  createAnnouncement: (data: any) => request<any>('/api/announcements', { method: 'POST', body: JSON.stringify(data) }),

  // --- Subjects ---
  getSubjects: () => request<any>('/api/subjects'),

  // --- Holidays ---
  getHolidays: () => request<any>('/api/holidays'),

  // --- Homework ---
  getHomework:    () => request<any>('/api/homework'),
  createHomework: (data: any) => request<any>('/api/homework', { method: 'POST', body: JSON.stringify(data) }),
  submitHomework: (data: any) => request<any>('/api/homework/submit', { method: 'POST', body: JSON.stringify(data) }),

  // --- Notes ---
  getNotes:    () => request<any>('/api/notes'),
  createNote:  (data: any) => request<any>('/api/notes', { method: 'POST', body: JSON.stringify(data) }),
  deleteNote:  (id: string) => request<any>(`/api/notes?id=${id}`, { method: 'DELETE' }),

  // --- Exams ---
  getExams:    () => request<any>('/api/exams'),
  createExam:  (data: any) => request<any>('/api/exams', { method: 'POST', body: JSON.stringify(data) }),

  // --- Settings ---
  getSettings:    () => request<any>('/api/settings'),
  updateSettings: (data: any) => request<any>('/api/settings', { method: 'POST', body: JSON.stringify(data) }),

  // --- Reports ---
  getReports: () => request<any>('/api/reports'),

  // --- Monthly Finance Reports ---
  getMonthlyReports: () => request<any>('/api/finance/monthly'),
  getProfitLoss: () => request<any>('/api/finance/profit-loss'),
};

import api from './api'

// ── Auth ─────────────────────────────────────────────────
export const authService = {
  register:         (data) => api.post('/auth/register', data),
  login:            (data) => api.post('/auth/login', data),
  logout:           (data) => api.post('/auth/logout', data),
  refreshToken:     (data) => api.post('/auth/refresh-token', data),
  me:               ()     => api.get('/auth/me'),
  updateProfile:    (data) => api.patch('/auth/me', data),
  forgotPassword:   (data) => api.post('/auth/forgot-password', data),
  resetPassword:    (data) => api.post('/auth/reset-password', data),
  joinFamily:       (code, data) => api.post(`/auth/join/${code}`, data),
  joinByFamilyName: (data) => api.post('/auth/join-by-name', data),
  updateFcmToken:   (data) => api.post('/auth/me/fcm-token', data),
}

// ── Family ────────────────────────────────────────────────
export const familyService = {
  get:           () => api.get('/family'),
  update:        (data) => api.patch('/family', data),
  getInviteCode: () => api.get('/family/invite-code'),
  refreshCode:   () => api.post('/family/invite-code/refresh'),
  addMember:     (data) => api.post('/family/members', data),
}

// ── Users ─────────────────────────────────────────────────
export const userService = {
  getAll:   () => api.get('/users'),
  getOne:   (id) => api.get(`/users/${id}`),
  remove:   (id) => api.delete(`/users/${id}`),
}

// ── Tasks ─────────────────────────────────────────────────
export const taskService = {
  getAll:       (params) => api.get('/tasks', { params }),
  getOne:       (id) => api.get(`/tasks/${id}`),
  create:       (data) => api.post('/tasks', data),
  update:       (id, data) => api.patch(`/tasks/${id}`, data),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }),
  remove:       (id) => api.delete(`/tasks/${id}`),
}

// ── Chores ────────────────────────────────────────────────
export const choreService = {
  getAll:            () => api.get('/chores'),
  create:            (data) => api.post('/chores', data),
  update:            (id, data) => api.patch(`/chores/${id}`, data),
  remove:            (id) => api.delete(`/chores/${id}`),
  markDone:          (assignmentId) => api.patch(`/chores/assignments/${assignmentId}/done`),
  leaderboard:       () => api.get('/chores/leaderboard'),
  earningsSummary:   () => api.get('/chores/earnings-summary'),
  assign:            (data) => api.post('/chores/assignments', data),
  removeAssignment:  (id) => api.delete(`/chores/assignments/${id}`),
}


// ── Grocery ───────────────────────────────────────────────
export const groceryService = {
  getAll:      (params) => api.get('/grocery', { params }),
  create:      (data) => api.post('/grocery', data),
  update:      (id, data) => api.patch(`/grocery/${id}`, data),
  remove:      (id) => api.delete(`/grocery/${id}`),
  markPurchased: (id) => api.patch(`/grocery/${id}/purchased`),
}

// ── Budget ────────────────────────────────────────────────
export const budgetService = {
  getOverview:      (params) => api.get('/budget/overview', { params }),
  getBills:         (params) => api.get('/budget/bills', { params }),
  createBill:       (data) => api.post('/budget/bills', data),
  updateBill:       (id, data) => api.patch(`/budget/bills/${id}`, data),
  markPaid:         (id) => api.patch(`/budget/bills/${id}/mark-paid`),
  deleteBill:       (id) => api.delete(`/budget/bills/${id}`),
  getTransactions:  (params) => api.get('/budget/transactions', { params }),
  createTransaction:(data) => api.post('/budget/transactions', data),
}

// ── Deposits ──────────────────────────────────────────────
export const depositService = {
  getAll:      (params) => api.get('/deposits', { params }),
  getMember:   (uid, params) => api.get(`/deposits/member/${uid}`, { params }),
  create:      (data) => api.post('/deposits', data),
}

// ── Investments ───────────────────────────────────────────
export const investmentService = {
  getAll:   () => api.get('/investments'),
  create:   (data) => api.post('/investments', data),
  update:   (id, data) => api.patch(`/investments/${id}`, data),
}

// ── Goals ─────────────────────────────────────────────────
export const goalService = {
  getAll:  () => api.get('/goals'),
  create:  (data) => api.post('/goals', data),
  update:  (id, data) => api.patch(`/goals/${id}`, data),
  addFunds:(id, amount) => api.patch(`/goals/${id}/add`, { amount }),
  remove:  (id) => api.delete(`/goals/${id}`),
}

// ── Events ────────────────────────────────────────────────
export const eventService = {
  getAll:         () => api.get('/events'),
  create:         (data) => api.post('/events', data),
  update:         (id, data) => api.patch(`/events/${id}`, data),
  remove:         (id) => api.delete(`/events/${id}`),
  addPotluckItem: (eventId, data) => api.post(`/events/${eventId}/potluck`, data),
  updateChecklist:(itemId, data) => api.patch(`/events/checklist/${itemId}`, data),
}

// ── Meals ─────────────────────────────────────────────────
export const mealService = {
  getWeek:      (params) => api.get('/meals', { params }),
  updateDay:    (day, data) => api.put(`/meals/${day}`, data),
  voteDay:      (day) => api.post(`/meals/${day}/vote`),
  getRecipes:   () => api.get('/meals/recipes'),
  createRecipe: (data) => api.post('/meals/recipes', data),
}

// ── Chat ──────────────────────────────────────────────────
export const chatService = {
  getRooms:    () => api.get('/chat/rooms'),
  createRoom:  (data) => api.post('/chat/rooms', data),
  getMessages: (roomId, params) => api.get(`/chat/rooms/${roomId}/messages`, { params }),
}

// ── Gallery ───────────────────────────────────────────────
export const galleryService = {
  getAlbums:     () => api.get('/gallery/albums'),
  createAlbum:   (data) => api.post('/gallery/albums', data),
  getPhotos:     (params) => api.get('/gallery/photos', { params }),
  uploadPhoto:   (formData) => api.post('/gallery/photos', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  likePhoto:     (id) => api.post(`/gallery/photos/${id}/like`),
  addComment:    (id, data) => api.post(`/gallery/photos/${id}/comments`, data),
}

// ── Health ────────────────────────────────────────────────
export const healthService = {
  getAll:  (params) => api.get('/health-logs', { params }),
  create:  (data) => api.post('/health-logs', data),
  remove:  (id) => api.delete(`/health-logs/${id}`),
}

// ── Documents (Vault) ─────────────────────────────────────
export const vaultService = {
  getAll:   () => api.get('/documents'),
  upload:   (formData) => api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  remove:   (id) => api.delete(`/documents/${id}`),
}

// ── Contacts ──────────────────────────────────────────────
export const contactService = {
  getAll:  (params) => api.get('/contacts', { params }),
  create:  (data) => api.post('/contacts', data),
  update:  (id, data) => api.patch(`/contacts/${id}`, data),
  remove:  (id) => api.delete(`/contacts/${id}`),
}

// ── Notifications ─────────────────────────────────────────
export const notificationService = {
  getAll:      () => api.get('/notifications'),
  markRead:    (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/mark-all-read'),
  getRules:    () => api.get('/notifications/rules'),
  updateRule:  (type, data) => api.put(`/notifications/rules/${type}`, data),
}

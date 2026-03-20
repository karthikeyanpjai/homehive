import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  taskService, choreService, groceryService, budgetService,
  depositService, investmentService, goalService, eventService,
  mealService, chatService, galleryService, healthService,
  vaultService, contactService, notificationService, familyService,
  userService, authService,
} from '@/services/apiServices'
import { getApiError } from '@/utils/helpers'

// ── Keys ──────────────────────────────────────────────────
export const KEYS = {
  me:            ['me'],
  family:        ['family'],
  users:         ['users'],
  tasks:         (f) => ['tasks', f],
  chores:        ['chores'],
  choreEarnings: ['choreEarnings'],
  grocery:       (w) => ['grocery', w],
  budgetOverview:(m) => ['budget', 'overview', m],
  bills:         (m) => ['bills', m],
  transactions:  ['transactions'],
  deposits:      (p) => ['deposits', p],
  memberDeposits:(id,p) => ['deposits', 'member', id, p],
  investments:   ['investments'],
  goals:         ['goals'],
  events:        ['events'],
  meals:         (w) => ['meals', w],
  recipes:       ['recipes'],
  chatRooms:     ['chatRooms'],
  messages:      (id) => ['messages', id],
  albums:        ['albums'],
  photos:        (a) => ['photos', a],
  health:        ['health'],
  vault:         ['vault'],
  contacts:      (q) => ['contacts', q],
  notifications: ['notifications'],
  notifRules:    ['notifRules'],
}

// ── Auth ──────────────────────────────────────────────────
export function useMe() {
  return useQuery({ queryKey: KEYS.me, queryFn: () => authService.me().then(r => r.data) })
}

// ── Family & Users ────────────────────────────────────────
export function useFamily() {
  return useQuery({ queryKey: KEYS.family, queryFn: () => familyService.get().then(r => r.data) })
}
export function useUsers() {
  return useQuery({ queryKey: KEYS.users, queryFn: () => userService.getAll().then(r => r.data) })
}

// ── Tasks ─────────────────────────────────────────────────
export function useTasks(filters = {}) {
  return useQuery({
    queryKey: KEYS.tasks(filters),
    queryFn: () => taskService.getAll(filters).then(r => r.data),
  })
}
export function useCreateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: taskService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task created') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useUpdateTaskStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }) => taskService.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }) => taskService.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task updated') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: taskService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Task deleted') },
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Chores ────────────────────────────────────────────────
export function useChores() {
  return useQuery({ queryKey: KEYS.chores, queryFn: () => choreService.getAll().then(r => r.data) })
}
export function useCreateChore() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: choreService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.chores }); toast.success('Chore added!') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useUpdateChore() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }) => choreService.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.chores }); toast.success('Chore updated') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useDeleteChore() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: choreService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.chores }); toast.success('Chore removed') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useMarkChoreDone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: choreService.markDone,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.chores })
      qc.invalidateQueries({ queryKey: ['choreLeaderboard'] })
      qc.invalidateQueries({ queryKey: KEYS.choreEarnings })
    },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useChoreLeaderboard() {
  return useQuery({
    queryKey: ['choreLeaderboard'],
    queryFn: () => choreService.leaderboard().then(r => r.data),
  })
}
export function useChoreEarnings() {
  return useQuery({
    queryKey: KEYS.choreEarnings,
    queryFn: () => choreService.earningsSummary().then(r => r.data),
  })
}
export function useAssignChore() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: choreService.assign,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: KEYS.chores })
      qc.invalidateQueries({ queryKey: ['choreLeaderboard'] })
      toast.success(`${data.count} assignment${data.count !== 1 ? 's' : ''} saved!`)
    },
    onError: (e) => toast.error(getApiError(e)),
  })
}


// ── Grocery ───────────────────────────────────────────────
export function useGrocery(weekOf) {
  return useQuery({
    queryKey: KEYS.grocery(weekOf),
    queryFn: () => groceryService.getAll({ weekOf }).then(r => r.data),
  })
}
export function useCreateGroceryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: groceryService.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['grocery'] }),
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useUpdateGroceryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }) => groceryService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['grocery'] }),
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useDeleteGroceryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: groceryService.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['grocery'] }),
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useMarkGroceryPurchased() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: groceryService.markPurchased,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['grocery'] }),
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Budget ────────────────────────────────────────────────
export function useBudgetOverview(month) {
  return useQuery({
    queryKey: KEYS.budgetOverview(month),
    queryFn: () => budgetService.getOverview({ month }).then(r => r.data),
  })
}
export function useBills(month) {
  return useQuery({
    queryKey: KEYS.bills(month),
    queryFn: () => budgetService.getBills({ month }).then(r => r.data),
  })
}
export function useCreateBill() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: budgetService.createBill,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Bill added') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useMarkBillPaid() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: budgetService.markPaid,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bills'] }); toast.success('Marked as paid') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useTransactions() {
  return useQuery({ queryKey: KEYS.transactions, queryFn: () => budgetService.getTransactions().then(r => r.data) })
}

// ── Deposits & Investments ────────────────────────────────
export function useDeposits(params) {
  return useQuery({
    queryKey: KEYS.deposits(params),
    queryFn: () => depositService.getAll(params).then(r => r.data),
  })
}
export function useMemberDeposits(uid, params) {
  return useQuery({
    queryKey: KEYS.memberDeposits(uid, params),
    queryFn: () => depositService.getMember(uid, params).then(r => r.data),
    enabled: !!uid,
  })
}
export function useCreateDeposit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: depositService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deposits'] }); toast.success('Deposit recorded') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useInvestments() {
  return useQuery({ queryKey: KEYS.investments, queryFn: () => investmentService.getAll().then(r => r.data) })
}

// ── Goals ─────────────────────────────────────────────────
export function useGoals() {
  return useQuery({ queryKey: KEYS.goals, queryFn: () => goalService.getAll().then(r => r.data) })
}
export function useCreateGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: goalService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.goals }); toast.success('Goal added!') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useUpdateGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }) => goalService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.goals }),
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useAddGoalFunds() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, amount }) => goalService.addFunds(id, amount),
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.goals }); toast.success('Funds added!') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useDeleteGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: goalService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.goals }); toast.success('Goal removed') },
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Events ────────────────────────────────────────────────
export function useEvents() {
  return useQuery({ queryKey: KEYS.events, queryFn: () => eventService.getAll().then(r => r.data) })
}
export function useCreateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: eventService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.events }); toast.success('Event created!') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useUpdateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }) => eventService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.events }),
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useDeleteEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: eventService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.events }); toast.success('Event deleted') },
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Meals ─────────────────────────────────────────────────
export function useMeals(weekOf) {
  return useQuery({
    queryKey: KEYS.meals(weekOf),
    queryFn: () => mealService.getWeek({ weekOf }).then(r => r.data),
  })
}
export function useRecipes() {
  return useQuery({ queryKey: KEYS.recipes, queryFn: () => mealService.getRecipes().then(r => r.data) })
}
export function useUpdateMealDay() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ day, ...data }) => mealService.updateDay(day, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meals'] }),
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Chat ──────────────────────────────────────────────────
export function useChatRooms() {
  return useQuery({ queryKey: KEYS.chatRooms, queryFn: () => chatService.getRooms().then(r => r.data) })
}
export function useMessages(roomId) {
  return useQuery({
    queryKey: KEYS.messages(roomId),
    queryFn: () => chatService.getMessages(roomId).then(r => r.data),
    enabled: !!roomId,
    refetchInterval: false,
  })
}

// ── Gallery ───────────────────────────────────────────────
export function useAlbums() {
  return useQuery({ queryKey: KEYS.albums, queryFn: () => galleryService.getAlbums().then(r => r.data) })
}
export function usePhotos(albumId) {
  return useQuery({
    queryKey: KEYS.photos(albumId),
    queryFn: () => galleryService.getPhotos({ albumId }).then(r => r.data),
  })
}

// ── Health ────────────────────────────────────────────────
export function useHealth(userId) {
  return useQuery({
    queryKey: [...KEYS.health, userId],
    queryFn: () => healthService.getAll({ userId }).then(r => r.data),
  })
}
export function useCreateHealthLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: healthService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.health }); toast.success('Health log saved') },
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Vault ─────────────────────────────────────────────────
export function useVaultDocs() {
  return useQuery({ queryKey: KEYS.vault, queryFn: () => vaultService.getAll().then(r => r.data) })
}

// ── Contacts ──────────────────────────────────────────────
export function useContacts(search) {
  return useQuery({
    queryKey: KEYS.contacts(search),
    queryFn: () => contactService.getAll({ q: search }).then(r => r.data),
  })
}
export function useCreateContact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: contactService.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); toast.success('Contact added') },
    onError: (e) => toast.error(getApiError(e)),
  })
}
export function useDeleteContact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: contactService.remove,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); toast.success('Contact removed') },
    onError: (e) => toast.error(getApiError(e)),
  })
}

// ── Notifications ─────────────────────────────────────────
export function useNotifications() {
  return useQuery({ queryKey: KEYS.notifications, queryFn: () => notificationService.getAll().then(r => r.data) })
}
export function useMarkNotifRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: notificationService.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.notifications }),
  })
}
export function useMarkAllNotifsRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.notifications }),
  })
}

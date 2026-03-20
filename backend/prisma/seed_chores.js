/**
 * Seed chore assignments for the current week + mark several as DONE
 * to populate the leaderboard with realistic data.
 * Safe to run multiple times (uses upsert / skipDuplicates).
 */
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// ── helpers ──────────────────────────────────────────────────
function getMondayOfWeek() {
  const d = new Date()
  const day = d.getDay()             // 0=Sun
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  d.setHours(0, 0, 0, 0)
  return d
}

// Returns a Date for Monday + N days (N=0→Mon, 1→Tue … 6→Sun)
function weekday(monday, offset) {
  const d = new Date(monday)
  d.setDate(d.getDate() + offset)
  return d
}

async function main() {
  console.log('🐝 Seeding chore assignments …')

  // ── resolve real IDs from DB ─────────────────────────────
  const family = await prisma.family.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!family) throw new Error('No family found — run the main seed first')

  const users = await prisma.user.findMany({ where: { familyId: family.id } })
  const chores = await prisma.chore.findMany({ where: { familyId: family.id } })

  if (users.length < 2) throw new Error('Need at least 2 family members')
  if (chores.length === 0) throw new Error('No chores found — run the main seed first')

  // convenience aliases (fall back gracefully if fewer users exist)
  const [dad, mom, emma = null, jake = null] = users
  const allUsers = users

  console.log(`  Family : ${family.name}`)
  console.log(`  Members: ${users.map(u => u.firstName).join(', ')}`)
  console.log(`  Chores : ${chores.map(c => c.name).join(', ')}`)

  const monday = getMondayOfWeek()
  console.log(`  Week   : ${monday.toDateString()} → ${weekday(monday, 6).toDateString()}`)

  // ── build assignment matrix ─────────────────────────────────
  // Each entry: { choreIndex, dayOffset (0=Mon…6=Sun), userIndex[] }
  // userIndex[] lists which users from allUsers[] get assigned
  const matrix = [
    // Dishes — daily, rotate members
    { ci: 0, di: 0, ui: [0, 1] },   // Mon : Dad + Mom
    { ci: 0, di: 1, ui: [2 % allUsers.length] },        // Tue : Emma (or fallback)
    { ci: 0, di: 2, ui: [3 % allUsers.length] },        // Wed : Jake (or fallback)
    { ci: 0, di: 3, ui: [0] },       // Thu : Dad
    { ci: 0, di: 4, ui: [1] },       // Fri : Mom
    { ci: 0, di: 5, ui: [2 % allUsers.length, 3 % allUsers.length] }, // Sat : Emma+Jake together
    { ci: 0, di: 6, ui: [1] },       // Sun : Mom

    // Take out trash — weekly (Mon + Thu)
    { ci: 1, di: 0, ui: [0] },       // Mon : Dad
    { ci: 1, di: 3, ui: [2 % allUsers.length] },        // Thu : Emma

    // Lawn mowing — weekly (Sat)
    { ci: 2, di: 5, ui: [0, 2 % allUsers.length] },     // Sat : Dad + Emma

    // Dog walk — daily morning (Mon–Fri rotate)
    { ci: 3, di: 0, ui: [3 % allUsers.length] },        // Mon : Jake
    { ci: 3, di: 1, ui: [3 % allUsers.length] },        // Tue : Jake
    { ci: 3, di: 2, ui: [2 % allUsers.length] },        // Wed : Emma
    { ci: 3, di: 3, ui: [3 % allUsers.length] },        // Thu : Jake
    { ci: 3, di: 4, ui: [2 % allUsers.length] },        // Fri : Emma
    { ci: 3, di: 5, ui: [0, 1] },    // Sat : Dad + Mom
    { ci: 3, di: 6, ui: [1] },       // Sun : Mom

    // Sweep floors — Tue + Fri
    { ci: 4, di: 1, ui: [1] },       // Tue : Mom
    { ci: 4, di: 4, ui: [2 % allUsers.length] },        // Fri : Emma

    // Laundry — Wed + Sun
    { ci: 5, di: 2, ui: [1] },       // Wed : Mom
    { ci: 5, di: 6, ui: [0, 1] },    // Sun : Dad + Mom together
  ]

  // ── upsert all assignments ──────────────────────────────────
  let created = 0
  const assignmentRecords = [] // [{id, userId, choreId, dayOffset, status}]

  for (const row of matrix) {
    const chore = chores[row.ci % chores.length]
    const day   = weekday(monday, row.di)

    for (const ui of row.ui) {
      const user = allUsers[ui % allUsers.length]
      try {
        const a = await prisma.choreAssignment.upsert({
          where: { choreId_userId_weekOf: { choreId: chore.id, userId: user.id, weekOf: day } },
          update: {},
          create: { choreId: chore.id, userId: user.id, weekOf: day, status: 'PENDING' },
        })
        assignmentRecords.push({ id: a.id, userId: user.id, choreId: chore.id, dayOffset: row.di, status: a.status })
        created++
      } catch (e) {
        // skip exact duplicates
        if (!e.message.includes('Unique')) throw e
      }
    }
  }
  console.log(`  ✓ Upserted ${created} assignments`)

  // ── Mark several past days (Mon–today) as DONE ─────────────
  const todayOffset = (() => { const d = new Date().getDay(); return d === 0 ? 6 : d - 1 })()
  const doneIds = assignmentRecords
    .filter(a => a.dayOffset <= todayOffset && a.dayOffset <= 4) // up to today, not future
    .filter((_, i) => i % 3 !== 2)   // skip every 3rd to leave some PENDING for realism
    .map(a => a.id)

  if (doneIds.length > 0) {
    const completedAt = new Date()
    completedAt.setHours(10, 30, 0, 0)  // pretend they were done at 10:30am

    await prisma.choreAssignment.updateMany({
      where: { id: { in: doneIds } },
      data:  { status: 'DONE', completedAt },
    })
    console.log(`  ✓ Marked ${doneIds.length} assignments as DONE`)
  }

  // ── summary ────────────────────────────────────────────────
  const final = await prisma.choreAssignment.findMany({
    where: {
      chore: { familyId: family.id },
      weekOf: { gte: monday, lte: weekday(monday, 6) },
    },
    include: {
      chore: { select: { name: true } },
      user:  { select: { firstName: true } },
    },
  })

  const done    = final.filter(a => a.status === 'DONE').length
  const pending = final.filter(a => a.status === 'PENDING').length
  console.log(`\n  Week totals: ${final.length} assignments — ${done} done, ${pending} pending`)
  console.log('\n✅ Chore assignment seed complete!')
}

main()
  .catch(e => { console.error('❌ Seed failed:', e.message); process.exit(1) })
  .finally(() => prisma.$disconnect())

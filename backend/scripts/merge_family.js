/**
 * One-time script: merge vijayakarth@gmail.com and karthikeyanpj82@gmail.com
 * into karthikeyanpjai@gmail.com's "Vijaya Karth" family.
 */
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const p = new PrismaClient()

const CANONICAL = 'bb945495-79e9-41de-bbd2-8f79c446426f' // Karthikeyan's family
const MERGE     = ['vijayakarth@gmail.com', 'karthikeyanpj82@gmail.com']

async function main() {
  for (const email of MERGE) {
    const user = await p.user.findUnique({ where: { email } })
    if (!user) { console.log('NOT FOUND:', email); continue }
    if (user.familyId === CANONICAL) { console.log('Already merged:', email); continue }

    const oldFamilyId = user.familyId
    await p.user.update({ where: { email }, data: { familyId: CANONICAL, role: 'MEMBER' } })
    console.log('✓ Moved', email, 'into Vijaya Karth family')

    // Clean up the now-empty orphan family
    const remaining = await p.user.count({ where: { familyId: oldFamilyId } })
    if (remaining === 0) {
      await p.family.delete({ where: { id: oldFamilyId } })
      console.log('  ✓ Deleted orphan family', oldFamilyId)
    }
  }

  const fam = await p.family.findUnique({
    where: { id: CANONICAL },
    include: { members: { select: { email: true, firstName: true, role: true } } },
  })
  console.log('\nFinal "Vijaya Karth" members:')
  fam.members.forEach(m => console.log(' -', m.email, '|', m.firstName, '|', m.role))
}

main()
  .catch(e => { console.error('Error:', e.message); process.exit(1) })
  .finally(() => p.$disconnect())

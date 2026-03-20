require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const { v4: uuid } = require('uuid')

const prisma = new PrismaClient()

async function main() {
  console.log('🐝 Seeding HomeHive...')

  const family = await prisma.family.upsert({
    where:  { inviteCode: 'HIVE-JOHNSON' },
    update: {},
    create: { id: 'fam-001', name: 'Johnson Family', inviteCode: 'HIVE-JOHNSON', timezone: 'America/Los_Angeles' },
  })

  const pw = await bcrypt.hash('homehive123', 12)
  const [dad, mom, emma, jake] = await Promise.all([
    prisma.user.upsert({ where:{email:'dad@johnson.com'}, update:{}, create:{id:'usr-dad',familyId:family.id,email:'dad@johnson.com',passwordHash:pw,firstName:'John',lastName:'Johnson',role:'ADMIN',memberType:'PARENT'} }),
    prisma.user.upsert({ where:{email:'mom@johnson.com'}, update:{}, create:{id:'usr-mom',familyId:family.id,email:'mom@johnson.com',passwordHash:pw,firstName:'Sarah',lastName:'Johnson',role:'PARENT',memberType:'PARENT'} }),
    prisma.user.upsert({ where:{email:'emma@johnson.com'},update:{}, create:{id:'usr-emma',familyId:family.id,email:'emma@johnson.com',passwordHash:pw,firstName:'Emma',lastName:'Johnson',role:'MEMBER',memberType:'TEEN'} }),
    prisma.user.upsert({ where:{email:'jake@johnson.com'}, update:{}, create:{id:'usr-jake',familyId:family.id,email:'jake@johnson.com',passwordHash:pw,firstName:'Jake',lastName:'Johnson',role:'MEMBER',memberType:'CHILD'} }),
  ])
  console.log('  ✓ Users')

  const now   = new Date()
  const today = new Date(now); today.setHours(17,0,0,0)
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate()+1)

  await prisma.task.createMany({ skipDuplicates: true, data: [
    { id:'tsk-001',familyId:family.id,creatorId:dad.id,assigneeId:dad.id, title:'Pay electric bill',  status:'COMPLETED',priority:'HIGH',  dueDate:today,    earnAmount:0,  completedAt:now },
    { id:'tsk-002',familyId:family.id,creatorId:mom.id,assigneeId:dad.id, title:'Car service',         status:'IN_PROGRESS',priority:'MEDIUM',dueDate:today },
    { id:'tsk-003',familyId:family.id,creatorId:mom.id,assigneeId:mom.id, title:"Emma's tuition payment",status:'IN_PROGRESS',priority:'HIGH',dueDate:tomorrow },
    { id:'tsk-004',familyId:family.id,creatorId:mom.id,assigneeId:mom.id, title:'Weekly grocery run',  status:'STARTED',   priority:'HIGH',  dueDate:today },
    { id:'tsk-005',familyId:family.id,creatorId:mom.id,assigneeId:emma.id,title:'Science project',      status:'IN_PROGRESS',priority:'HIGH',dueDate:tomorrow, earnAmount:5.00 },
    { id:'tsk-006',familyId:family.id,creatorId:mom.id,assigneeId:emma.id,title:'Soccer practice',      status:'STARTED',   priority:'MEDIUM',dueDate:today,    earnAmount:2.50 },
    { id:'tsk-007',familyId:family.id,creatorId:dad.id,assigneeId:jake.id,title:'Math extra class',     status:'COMPLETED', priority:'MEDIUM',dueDate:today,    earnAmount:3.00, completedAt:now },
    { id:'tsk-008',familyId:family.id,creatorId:mom.id,assigneeId:jake.id,title:'Clean bedroom',        status:'PLANNED',   priority:'LOW',   dueDate:tomorrow, earnAmount:2.00 },
  ]})
  console.log('  ✓ Tasks')

  await prisma.chore.createMany({ skipDuplicates:true, data:[
    {id:'chr-001',familyId:family.id,name:'Dishes',       icon:'🍽️',points:10,earnAmount:1.00,recurrence:'daily'},
    {id:'chr-002',familyId:family.id,name:'Take out trash',icon:'🗑️',points:15,earnAmount:1.50,recurrence:'weekly'},
    {id:'chr-003',familyId:family.id,name:'Lawn mowing',  icon:'🌿',points:30,earnAmount:5.00,recurrence:'weekly'},
    {id:'chr-004',familyId:family.id,name:'Dog walk',     icon:'🐕',points:10,earnAmount:1.50,recurrence:'daily'},
    {id:'chr-005',familyId:family.id,name:'Sweep floors', icon:'🧹',points:10,earnAmount:1.00,recurrence:'weekly'},
    {id:'chr-006',familyId:family.id,name:'Laundry',      icon:'🧺',points:20,earnAmount:2.00,recurrence:'weekly'},
  ]})
  console.log('  ✓ Chores')

  function getMonday(){ const d=new Date();const day=d.getDay();d.setDate(d.getDate()-day+(day===0?-6:1));d.setHours(0,0,0,0);return d; }
  const weekStart = getMonday()
  await prisma.groceryItem.createMany({ skipDuplicates:true, data:[
    {id:'grc-001',familyId:family.id,name:'Apples (6)',    category:'Produce',quantity:1,estimatedCost:4.50,weekOf:weekStart},
    {id:'grc-002',familyId:family.id,name:'Milk (gallon)', category:'Dairy',  quantity:1,estimatedCost:5.00,weekOf:weekStart},
    {id:'grc-003',familyId:family.id,name:'Chicken breast',category:'Meat',   quantity:2,estimatedCost:14.00,weekOf:weekStart,purchased:true},
    {id:'grc-004',familyId:family.id,name:'Pasta',         category:'Pantry', quantity:2,estimatedCost:3.50,weekOf:weekStart},
    {id:'grc-005',familyId:family.id,name:'Broccoli',      category:'Produce',quantity:1,estimatedCost:2.50,weekOf:weekStart,purchased:true},
    {id:'grc-006',familyId:family.id,name:'Greek yogurt',  category:'Dairy',  quantity:2,estimatedCost:6.00,weekOf:weekStart},
    {id:'grc-007',familyId:family.id,name:'Avocado',       category:'Produce',quantity:3,estimatedCost:3.00,weekOf:weekStart},
    {id:'grc-008',familyId:family.id,name:'Granola bars',  category:'Snacks', quantity:1,estimatedCost:7.00,weekOf:weekStart},
  ]})
  console.log('  ✓ Grocery')

  const month = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  await prisma.budgetEntry.createMany({ skipDuplicates:true, data:[
    {id:'bgt-001',familyId:family.id,category:'Housing',    label:'Mortgage',          amount:2100,type:'BILL',      dueDay:1, status:'PAID',     recurring:true,month},
    {id:'bgt-002',familyId:family.id,category:'Education',  label:"Emma's tuition",    amount:450, type:'BILL',      dueDay:18,status:'DUE_SOON', recurring:true,month},
    {id:'bgt-003',familyId:family.id,category:'Education',  label:"Jake's class",      amount:180, type:'BILL',      dueDay:22,status:'DUE_SOON', recurring:true,month},
    {id:'bgt-004',familyId:family.id,category:'Utilities',  label:'Electric bill',     amount:145, type:'BILL',      dueDay:5, status:'PAID',     recurring:true,month},
    {id:'bgt-005',familyId:family.id,category:'Utilities',  label:'Gas',               amount:90,  type:'BILL',      dueDay:12,status:'PAID',     recurring:true,month},
    {id:'bgt-006',familyId:family.id,category:'Insurance',  label:'Health insurance',  amount:620, type:'BILL',      dueDay:1, status:'PAID',     recurring:true,month},
    {id:'bgt-007',familyId:family.id,category:'Insurance',  label:'Auto insurance',    amount:185, type:'BILL',      dueDay:8, status:'PAID',     recurring:true,month},
    {id:'bgt-008',familyId:family.id,category:'Debt',       label:'Car loan',          amount:380, type:'BILL',      dueDay:15,status:'PAID',     recurring:true,month},
    {id:'bgt-009',familyId:family.id,category:'Debt',       label:'Credit card',       amount:320, type:'BILL',      dueDay:15,status:'OVERDUE',  recurring:true,month},
    {id:'bgt-010',familyId:family.id,category:'Investments',label:'Auto stock invest', amount:400, type:'INVESTMENT',dueDay:1, status:'PAID',     recurring:true,month},
    {id:'bgt-011',familyId:family.id,category:'Income',     label:"Dad's salary",      amount:5200,type:'INCOME',              status:'PAID',     month},
    {id:'bgt-012',familyId:family.id,category:'Income',     label:"Mom's part-time",   amount:2400,type:'INCOME',              status:'PAID',     month},
  ]})
  console.log('  ✓ Budget')

  await prisma.loan.createMany({ skipDuplicates:true, data:[
    {id:'lon-001',familyId:family.id,name:'Home mortgage',icon:'🏠',totalAmount:248000,remaining:163200,monthlyPayment:2100,interestRate:3.8,loanType:'fixed',payoffDate:'March 2048'},
    {id:'lon-002',familyId:family.id,name:'Car loan',    icon:'🚗',totalAmount:28000, remaining:12400, monthlyPayment:380, interestRate:4.9,loanType:'fixed',payoffDate:'March 2029'},
    {id:'lon-003',familyId:family.id,name:'Credit card', icon:'💳',totalAmount:5000,  remaining:2180,  monthlyPayment:320, interestRate:21.9,loanType:'revolving',payoffDate:'Jan 2026'},
  ]})
  console.log('  ✓ Loans')

  await prisma.investment.createMany({ skipDuplicates:true, data:[
    {id:'inv-001',familyId:family.id,ownerId:dad.id, name:"Dad's 401k",        type:'401k',       currentValue:18400,monthlyContribution:250,ytdReturn:6.8},
    {id:'inv-002',familyId:family.id,ownerId:mom.id, name:"Mom's IRA",         type:'IRA',        currentValue:6200, monthlyContribution:180,ytdReturn:5.2},
    {id:'inv-003',familyId:family.id,               name:'High-yield savings', type:'HYSA',       currentValue:12400,monthlyContribution:320,ytdReturn:4.8},
    {id:'inv-004',familyId:family.id,               name:'Stock portfolio',    type:'stocks',     currentValue:4840, monthlyContribution:200,ytdReturn:9.1},
    {id:'inv-005',familyId:family.id,ownerId:emma.id,name:"Emma's custodial",  type:'custodial',  currentValue:840,  monthlyContribution:52, ytdReturn:12.4,ticker:'VTI'},
    {id:'inv-006',familyId:family.id,ownerId:emma.id,name:"Emma's college 529",type:'college_529',currentValue:2400, monthlyContribution:31, ytdReturn:4.2},
    {id:'inv-007',familyId:family.id,ownerId:jake.id,name:"Jake's custodial",  type:'custodial',  currentValue:640,  monthlyContribution:41, ytdReturn:12.4,ticker:'VTI'},
    {id:'inv-008',familyId:family.id,ownerId:jake.id,name:"Jake's college 529",type:'college_529',currentValue:2400, monthlyContribution:20, ytdReturn:4.2},
  ]})
  console.log('  ✓ Investments')

  await prisma.savingsGoal.createMany({ skipDuplicates:true, data:[
    {id:'gol-001',familyId:family.id,icon:'🏰',title:'Disney World trip',   targetAmount:5000,savedAmount:1800},
    {id:'gol-002',familyId:family.id,icon:'💻',title:"Emma's laptop",       targetAmount:800, savedAmount:490,ownerId:emma.id},
    {id:'gol-003',familyId:family.id,icon:'🛋️',title:'New living room sofa',targetAmount:1200,savedAmount:600},
    {id:'gol-004',familyId:family.id,icon:'🏖️',title:'Hawaii trip 2027',   targetAmount:6000,savedAmount:700},
    {id:'gol-005',familyId:family.id,icon:'🚲',title:"Jake's new bike",     targetAmount:350, savedAmount:350,ownerId:jake.id},
  ]})
  console.log('  ✓ Goals')

  const mar22 = new Date(now.getFullYear(), now.getMonth(), 22)
  const apr5  = new Date(now.getFullYear(), now.getMonth()+1, 5)
  const jul4  = new Date(now.getFullYear(), 6, 4)
  const potluck = await prisma.event.upsert({ where:{id:'evt-001'}, update:{}, create:{
    id:'evt-001',familyId:family.id,title:'Johnson Family Potluck',type:'POTLUCK',date:mar22,time:'4:00 PM',
    location:'142 Maple Dr, Tulare CA',notes:'Bring your favorite dish!',pinnedMsg:'Potluck Mar 22 at 4pm',
    guests:{createMany:{data:[{name:'Uncle Bob',rsvp:'YES'},{name:'Aunt Sarah',rsvp:'YES'},{name:'Grandma Rose',rsvp:'YES'},{name:'The Millers',rsvp:'MAYBE'}]}},
    potluckItems:{createMany:{data:[{dish:'Lasagna',category:'Main',broughtBy:'Aunt Sarah'},{dish:'Caesar salad',category:'Side',broughtBy:'Mom'},{dish:'Brownies',category:'Dessert',broughtBy:'Grandma'},{dish:'Lemonade',category:'Drinks',broughtBy:'Emma'}]}},
    checklist:{createMany:{data:[{text:'Send invitations',done:true},{text:'Confirm dishes',done:false},{text:'Set up tables',done:false}]}},
  }})
  await prisma.event.createMany({ skipDuplicates:true, data:[
    {id:'evt-002',familyId:family.id,title:"Emma's 13th Birthday",type:'BIRTHDAY',date:apr5,time:'2:00 PM',location:'Roller Rink',notes:'Surprise party!'},
    {id:'evt-003',familyId:family.id,title:'Beach Vacation',type:'VACATION',date:jul4,time:'6:00 AM',location:'Myrtle Beach, SC',pinnedMsg:'July 4–11 · Myrtle Beach'},
  ]})
  console.log('  ✓ Events')

  await prisma.mealPlan.createMany({ skipDuplicates:true, data:[
    {familyId:family.id,dayOfWeek:'Monday',   weekOf:weekStart,breakfast:'Oatmeal',    lunch:'Sandwiches',dinner:'Spaghetti Bolognese',votes:2},
    {familyId:family.id,dayOfWeek:'Tuesday',  weekOf:weekStart,breakfast:'Eggs & toast',lunch:'Leftovers', dinner:'Chicken Tacos',      votes:3},
    {familyId:family.id,dayOfWeek:'Thursday', weekOf:weekStart,breakfast:'Pancakes',   lunch:'Salad',     dinner:'Homemade Pizza',     votes:4},
    {familyId:family.id,dayOfWeek:'Friday',   weekOf:weekStart,breakfast:'Cereal',     lunch:'Soup',      dinner:'Takeout night 🎉',   votes:5},
  ]})
  console.log('  ✓ Meals')

  // Chat rooms
  const rooms = await Promise.all([
    prisma.chatRoom.upsert({where:{id:'rm-potluck'},update:{},create:{id:'rm-potluck',familyId:family.id,name:'Potluck planning',type:'COMMON',icon:'PL',iconBg:'#E1F5EE',iconColor:'#085041',pinnedMsg:'Potluck Mar 22 at 4pm · 142 Maple Dr'}}),
    prisma.chatRoom.upsert({where:{id:'rm-general'},update:{},create:{id:'rm-general',familyId:family.id,name:'Family general',  type:'COMMON',icon:'FJ',iconBg:'#FAEEDA',iconColor:'#633806'}}),
    prisma.chatRoom.upsert({where:{id:'rm-grocery'},update:{},create:{id:'rm-grocery',familyId:family.id,name:'Grocery list',    type:'COMMON',icon:'GR',iconBg:'#EAF3DE',iconColor:'#27500A'}}),
    prisma.chatRoom.upsert({where:{id:'rm-priv-mom'},update:{},create:{id:'rm-priv-mom',familyId:family.id,name:'Dad & Mom',    type:'PRIVATE',icon:'MO',iconBg:'#E1F5EE',iconColor:'#085041'}}),
  ])
  for (const room of rooms) {
    const ids = room.type==='PRIVATE' ? [dad.id,mom.id] : [dad.id,mom.id,emma.id,jake.id]
    for (const userId of ids) {
      await prisma.chatRoomMember.upsert({ where:{roomId_userId:{roomId:room.id,userId}}, update:{}, create:{roomId:room.id,userId} })
    }
  }
  await prisma.message.createMany({ skipDuplicates:true, data:[
    {id:'msg-001',roomId:'rm-potluck',familyId:family.id,senderId:mom.id, text:'Hey everyone! Potluck planning time 🎉 Who is bringing what?',readBy:[mom.id]},
    {id:'msg-002',roomId:'rm-potluck',familyId:family.id,senderId:dad.id, text:'I can handle drinks and garlic bread from the bakery.',readBy:[dad.id]},
    {id:'msg-003',roomId:'rm-general',familyId:family.id,senderId:emma.id,text:'Anyone want to watch a movie tonight?',readBy:[emma.id]},
    {id:'msg-004',roomId:'rm-general',familyId:family.id,senderId:jake.id,text:'YES please 🎬 I vote for action',readBy:[jake.id]},
    {id:'msg-005',roomId:'rm-priv-mom',familyId:family.id,senderId:mom.id,text:"Don't forget Emma has soccer at 5:30 today.",readBy:[mom.id]},
  ]})
  console.log('  ✓ Chat rooms & messages')

  await prisma.healthLog.createMany({ skipDuplicates:true, data:[
    {familyId:family.id,userId:emma.id,type:'allergy',content:'Peanuts',  date:new Date('2024-01-01')},
    {familyId:family.id,userId:emma.id,type:'allergy',content:'Shellfish',date:new Date('2024-01-01')},
    {familyId:family.id,userId:jake.id,type:'allergy',content:'Dust mites',date:new Date('2024-01-01')},
    {familyId:family.id,userId:jake.id,type:'symptom',content:'Jake has a mild fever today (99.2°F) — monitoring.',date:now},
  ]})
  console.log('  ✓ Health logs')

  await prisma.familyContact.createMany({ skipDuplicates:true, data:[
    {familyId:family.id,name:'Grandma Rose',role:'Grandmother',    phone:'(559) 555-0142',address:'14 Oak Lane, Tulare CA'},
    {familyId:family.id,name:'Uncle Bob',   role:'Uncle',          phone:'(559) 555-0198',address:'88 Pine St, Fresno CA'},
    {familyId:family.id,name:'Aunt Sarah',  role:'Aunt',           phone:'(559) 555-0167',address:'22 Maple Ave, Visalia CA'},
    {familyId:family.id,name:'Dr. Patel',   role:'Family doctor',  phone:'(559) 555-0110',address:'Tulare Medical'},
    {familyId:family.id,name:'Maria D.',    role:'Babysitter',     phone:'(559) 555-0177',address:'Next door neighbor'},
  ]})
  console.log('  ✓ Contacts')

  await prisma.deposit.createMany({ skipDuplicates:true, data:[
    {familyId:family.id,userId:dad.id, amount:250,  destination:'401k',     source:'salary',       weekOf:weekStart},
    {familyId:family.id,userId:dad.id, amount:200,  destination:'stocks',   source:'salary',       weekOf:weekStart},
    {familyId:family.id,userId:dad.id, amount:130,  destination:'hysa',     source:'salary',       weekOf:weekStart},
    {familyId:family.id,userId:mom.id, amount:135,  destination:'ira',      source:'salary',       weekOf:weekStart},
    {familyId:family.id,userId:mom.id, amount:110,  destination:'hysa',     source:'salary',       weekOf:weekStart},
    {familyId:family.id,userId:emma.id,amount:7.25, destination:'custodial',source:'task_earnings',weekOf:weekStart},
    {familyId:family.id,userId:emma.id,amount:4.35, destination:'college',  source:'task_earnings',weekOf:weekStart},
    {familyId:family.id,userId:jake.id,amount:5.25, destination:'custodial',source:'task_earnings',weekOf:weekStart},
    {familyId:family.id,userId:jake.id,amount:2.62, destination:'college',  source:'task_earnings',weekOf:weekStart},
  ]})
  console.log('  ✓ Deposits')

  await prisma.notificationRule.createMany({ skipDuplicates:true, data:[
    {familyId:family.id,type:'event',   enabled:true, channels:['PUSH','EMAIL','IN_APP'],leadTimes:['7d','1d','0d'],       quietHours:true},
    {familyId:family.id,type:'task',    enabled:true, channels:['PUSH','IN_APP'],        leadTimes:['morning','1h'],        quietHours:false},
    {familyId:family.id,type:'budget',  enabled:true, channels:['PUSH','EMAIL','IN_APP'],leadTimes:['3d','0d','overdue'],   quietHours:false},
    {familyId:family.id,type:'grocery', enabled:true, channels:['PUSH','IN_APP'],        leadTimes:['sunday'],              quietHours:false},
    {familyId:family.id,type:'birthday',enabled:true, channels:['PUSH','EMAIL','IN_APP'],leadTimes:['7d','1d'],             quietHours:true},
  ]})
  console.log('  ✓ Notification rules')

  console.log('\n✅ Seed complete!')
  console.log('\n📋 Login credentials:')
  console.log('   dad@johnson.com  / homehive123  (Admin)')
  console.log('   mom@johnson.com  / homehive123  (Parent)')
  console.log('   emma@johnson.com / homehive123  (Teen)')
  console.log('   jake@johnson.com / homehive123  (Child)')
  console.log('\n🔑 Invite code: HIVE-JOHNSON')
}

main()
  .catch(e => { console.error('❌ Seed failed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())

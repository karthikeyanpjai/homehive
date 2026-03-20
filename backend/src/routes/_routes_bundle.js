// This file is the source for all route modules.
// Each module is written below and exported.
// server.js requires each individual route file (auth.routes.js, task.routes.js, etc.)

const express    = require('express')
const { body }   = require('express-validator')
const prisma     = require('../config/database').client
const { authenticate, requireFamily, requireRole } = require('../middleware/auth.middleware')
const validate   = require('../middleware/validate.middleware')
const authCtrl   = require('../controllers/auth.controller')

// ════════════════════════════════════════
// auth.routes.js
// ════════════════════════════════════════
const authRouter = express.Router()
authRouter.post('/register',
  [body('firstName').notEmpty(), body('lastName').notEmpty(), body('email').isEmail(), body('password').isLength({min:8}), body('memberType').notEmpty()],
  validate, authCtrl.register)
authRouter.post('/login',
  [body('email').isEmail(), body('password').notEmpty()], validate, authCtrl.login)
authRouter.post('/refresh-token', body('refreshToken').notEmpty(), validate, authCtrl.refreshToken)
authRouter.post('/forgot-password', body('email').isEmail(), validate, authCtrl.forgotPassword)
authRouter.post('/reset-password',  [body('token').notEmpty(), body('newPassword').isLength({min:8})], validate, authCtrl.resetPassword)
authRouter.post('/join/:inviteCode',
  [body('firstName').notEmpty(), body('lastName').notEmpty(), body('email').isEmail(), body('password').isLength({min:8}), body('memberType').notEmpty()],
  validate, authCtrl.joinFamily)
authRouter.post('/logout',         authenticate, authCtrl.logout)
authRouter.get('/me',              authenticate, authCtrl.me)
authRouter.patch('/me',            authenticate, authCtrl.updateProfile)
authRouter.post('/me/fcm-token',   authenticate, authCtrl.updateFcmToken)
module.exports = { authRouter }

// ════════════════════════════════════════
// Shared guard helper
// ════════════════════════════════════════
const guard = [authenticate, requireFamily]
function mkRouter(fn) { const r = express.Router(); r.use(...guard); fn(r); return r }
function getThisMonday() {
  const d = new Date(); const day = d.getDay()
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1)); d.setHours(0,0,0,0); return d
}

// ════════════════════════════════════════
// family.routes.js
// ════════════════════════════════════════
const familyRouter = mkRouter(r => {
  r.get('/', async(req,res,next) => { try { res.json(await prisma.family.findUnique({ where:{id:req.user.familyId}, include:{members:{select:{id:1,firstName:1,lastName:1,avatarUrl:1,memberType:1,role:1,isOnline:1,lastSeen:1}}} })); } catch(e){next(e)} })
  r.patch('/', async(req,res,next) => { try { res.json(await prisma.family.update({where:{id:req.user.familyId},data:req.body})); } catch(e){next(e)} })
  r.get('/invite-code', async(req,res,next) => { try { const f=await prisma.family.findUnique({where:{id:req.user.familyId},select:{inviteCode:true}}); res.json(f); } catch(e){next(e)} })
  r.post('/invite-code/refresh', async(req,res,next) => { try { const {v4:uuid}=require('uuid'); const code=`HIVE-${uuid().slice(0,8).toUpperCase()}`; const f=await prisma.family.update({where:{id:req.user.familyId},data:{inviteCode:code}}); res.json({inviteCode:f.inviteCode}); } catch(e){next(e)} })
})
module.exports.familyRouter = familyRouter

// ════════════════════════════════════════
// user.routes.js
// ════════════════════════════════════════
const userRouter = mkRouter(r => {
  r.get('/', async(req,res,next)=>{ try { res.json(await prisma.user.findMany({where:{familyId:req.user.familyId},select:{id:1,firstName:1,lastName:1,email:1,memberType:1,role:1,avatarUrl:1,isOnline:1,lastSeen:1}})); } catch(e){next(e)} })
  r.get('/:id', async(req,res,next)=>{ try { const u=await prisma.user.findFirst({where:{id:req.params.id,familyId:req.user.familyId},select:{id:1,firstName:1,lastName:1,email:1,memberType:1,role:1,avatarUrl:1,isOnline:1}}); if(!u)return res.status(404).json({error:'Not found'}); res.json(u); } catch(e){next(e)} })
  r.delete('/:id', async(req,res,next)=>{ try { await prisma.user.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
})
module.exports.userRouter = userRouter

// ════════════════════════════════════════
// task.routes.js
// ════════════════════════════════════════
const NotifService = require('../services/notification.service')
const DepositSvc   = require('../services/deposit.service')
const taskRouter   = mkRouter(r => {
  r.get('/', async(req,res,next)=>{ try { const {memberId,status,from,to}=req.query; const where={familyId:req.user.familyId}; if(memberId)where.assigneeId=memberId; if(status)where.status=status; if(from||to)where.dueDate={...(from&&{gte:new Date(from)}),(to&&{lte:new Date(to)})}; res.json(await prisma.task.findMany({where,include:{assignee:{select:{id:1,firstName:1,lastName:1,avatarUrl:1}},creator:{select:{id:1,firstName:1}}},orderBy:[{dueDate:'asc'},{createdAt:'desc'}]})); } catch(e){next(e)} })
  r.get('/:id', async(req,res,next)=>{ try { const t=await prisma.task.findFirst({where:{id:req.params.id,familyId:req.user.familyId},include:{assignee:1,creator:1,earnings:1}}); if(!t)return res.status(404).json({error:'Not found'}); res.json(t); } catch(e){next(e)} })
  r.post('/', async(req,res,next)=>{ try { const {title,description,assigneeId,dueDate,dueTime,priority,earnAmount,earnPoints,recurrence}=req.body; const task=await prisma.task.create({data:{title,description,assigneeId,dueDate:dueDate?new Date(dueDate):null,dueTime,priority:priority||'MEDIUM',earnAmount:earnAmount||0,earnPoints:earnPoints||0,recurrence,familyId:req.user.familyId,creatorId:req.user.id},include:{assignee:{select:{id:1,firstName:1,fcmToken:1}}}}); req.app.get('io')?.to(`family:${req.user.familyId}`).emit('task:created',task); res.status(201).json(task); } catch(e){next(e)} })
  r.patch('/:id', async(req,res,next)=>{ try { const allowed=['title','description','dueDate','dueTime','priority','earnAmount','assigneeId']; const data=Object.fromEntries(Object.entries(req.body).filter(([k])=>allowed.includes(k))); if(data.dueDate)data.dueDate=new Date(data.dueDate); const t=await prisma.task.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data}); res.json(t); } catch(e){next(e)} })
  r.patch('/:id/status', async(req,res,next)=>{ try {
    const {status}=req.body; const task=await prisma.task.findFirst({where:{id:req.params.id,familyId:req.user.familyId},include:{assignee:1}});
    if(!task)return res.status(404).json({error:'Not found'});
    const data={status}; if(status==='COMPLETED')data.completedAt=new Date();
    await prisma.task.update({where:{id:task.id},data});
    if(status==='COMPLETED'&&task.earnAmount>0){
      await prisma.taskEarning.create({data:{taskId:task.id,userId:task.assigneeId,amount:task.earnAmount}});
      const assignee=await prisma.user.findUnique({where:{id:task.assigneeId}});
      if(['CHILD','TEEN'].includes(assignee?.memberType)){
        await DepositSvc.autoDepositKidEarnings(task.assigneeId,req.user.familyId,task.earnAmount);
      }
    }
    req.app.get('io')?.to(`family:${req.user.familyId}`).emit('task:statusChanged',{id:task.id,status});
    res.json({id:task.id,status});
  } catch(e){next(e)} })
  r.delete('/:id', async(req,res,next)=>{ try { await prisma.task.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); req.app.get('io')?.to(`family:${req.user.familyId}`).emit('task:deleted',{id:req.params.id}); res.json({deleted:true}); } catch(e){next(e)} })
})
module.exports.taskRouter = taskRouter

// ════════════════════════════════════════
// chore.routes.js
// ════════════════════════════════════════
const choreRouter = mkRouter(r => {
  r.get('/', async(req,res,next)=>{ try { res.json(await prisma.chore.findMany({where:{familyId:req.user.familyId},include:{assignments:{where:{weekOf:{gte:getThisMonday()}},include:{user:{select:{id:1,firstName:1}}}}}})); } catch(e){next(e)} })
  r.post('/', async(req,res,next)=>{ try { res.status(201).json(await prisma.chore.create({data:{...req.body,familyId:req.user.familyId}})); } catch(e){next(e)} })
  r.patch('/assignments/:id/done', async(req,res,next)=>{ try { const a=await prisma.choreAssignment.update({where:{id:req.params.id},data:{status:'DONE',completedAt:new Date()}}); res.json(a); } catch(e){next(e)} })
})
module.exports.choreRouter = choreRouter

// ════════════════════════════════════════
// grocery.routes.js
// ════════════════════════════════════════
const groceryRouter = mkRouter(r => {
  r.get('/', async(req,res,next)=>{ try { const w=req.query.weekOf?new Date(req.query.weekOf):getThisMonday(); res.json(await prisma.groceryItem.findMany({where:{familyId:req.user.familyId,weekOf:w},orderBy:{category:'asc'}})); } catch(e){next(e)} })
  r.post('/', async(req,res,next)=>{ try { const weekOf=req.body.weekOf?new Date(req.body.weekOf):getThisMonday(); res.status(201).json(await prisma.groceryItem.create({data:{...req.body,weekOf,familyId:req.user.familyId,estimatedCost:req.body.estimatedCost?parseFloat(req.body.estimatedCost):0}})); } catch(e){next(e)} })
  r.patch('/:id', async(req,res,next)=>{ try { res.json(await prisma.groceryItem.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
  r.patch('/:id/purchased', async(req,res,next)=>{ try { res.json(await prisma.groceryItem.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:{purchased:true}})); } catch(e){next(e)} })
  r.delete('/:id', async(req,res,next)=>{ try { await prisma.groceryItem.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
})
module.exports.groceryRouter = groceryRouter

// ════════════════════════════════════════
// budget.routes.js
// ════════════════════════════════════════
const budgetRouter = mkRouter(r => {
  r.get('/overview', async(req,res,next)=>{ try { const m=req.query.month||`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`; const [bills,transactions,loans]=await Promise.all([prisma.budgetEntry.findMany({where:{familyId:req.user.familyId,month:m},orderBy:{category:'asc'}}),prisma.transaction.findMany({where:{familyId:req.user.familyId},orderBy:{date:'desc'},take:50}),prisma.loan.findMany({where:{familyId:req.user.familyId}})]); const totalBills=bills.filter(b=>b.type!=='INCOME').reduce((s,b)=>s+b.amount,0); const totalIncome=bills.filter(b=>b.type==='INCOME').reduce((s,b)=>s+b.amount,0); res.json({bills,transactions,loans,summary:{totalBills,totalIncome,overdue:bills.filter(b=>b.status==='OVERDUE')}}); } catch(e){next(e)} })
  r.get('/bills', async(req,res,next)=>{ try { const {month,category}=req.query; const m=month||`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`; const where={familyId:req.user.familyId,month:m}; if(category)where.category=category; res.json(await prisma.budgetEntry.findMany({where,orderBy:{category:'asc'}})); } catch(e){next(e)} })
  r.post('/bills', async(req,res,next)=>{ try { const m=req.body.month||`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`; res.status(201).json(await prisma.budgetEntry.create({data:{...req.body,month:m,familyId:req.user.familyId}})); } catch(e){next(e)} })
  r.patch('/bills/:id', async(req,res,next)=>{ try { res.json(await prisma.budgetEntry.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
  r.patch('/bills/:id/mark-paid', async(req,res,next)=>{ try { res.json(await prisma.budgetEntry.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:{status:'PAID',paidAt:new Date()}})); } catch(e){next(e)} })
  r.delete('/bills/:id', async(req,res,next)=>{ try { await prisma.budgetEntry.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
  r.get('/transactions', async(req,res,next)=>{ try { res.json(await prisma.transaction.findMany({where:{familyId:req.user.familyId},orderBy:{date:'desc'},take:100})); } catch(e){next(e)} })
  r.post('/transactions', async(req,res,next)=>{ try { res.status(201).json(await prisma.transaction.create({data:{...req.body,familyId:req.user.familyId,date:req.body.date?new Date(req.body.date):new Date()}})); } catch(e){next(e)} })
})
module.exports.budgetRouter = budgetRouter

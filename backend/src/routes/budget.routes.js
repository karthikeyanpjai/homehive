const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
const getMonth = (q) => q || `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`
router.get('/overview', async(req,res,next)=>{ try { const m=getMonth(req.query.month); const [bills,transactions,loans]=await Promise.all([prisma.budgetEntry.findMany({where:{familyId:req.user.familyId,month:m},orderBy:{category:'asc'}}),prisma.transaction.findMany({where:{familyId:req.user.familyId},orderBy:{date:'desc'},take:50}),prisma.loan.findMany({where:{familyId:req.user.familyId}})]); const totalBills=bills.filter(b=>b.type!=='INCOME').reduce((s,b)=>s+b.amount,0); const totalIncome=bills.filter(b=>b.type==='INCOME').reduce((s,b)=>s+b.amount,0); res.json({bills,transactions,loans,summary:{totalBills,totalIncome,overdue:bills.filter(b=>b.status==='OVERDUE')}}); } catch(e){next(e)} })
router.get('/bills', async(req,res,next)=>{ try { const m=getMonth(req.query.month); const where={familyId:req.user.familyId,month:m}; if(req.query.category)where.category=req.query.category; res.json(await prisma.budgetEntry.findMany({where,orderBy:{category:'asc'}})); } catch(e){next(e)} })
router.post('/bills', async(req,res,next)=>{ try { const m=getMonth(req.body.month); const {category,label,type,status,recurring} = req.body; const amount = parseFloat(req.body.amount); const dueDay = req.body.dueDay !== undefined && req.body.dueDay !== '' ? parseInt(req.body.dueDay, 10) : null; res.status(201).json(await prisma.budgetEntry.create({data:{category,label,type,status,recurring:!!recurring,amount,dueDay,month:m,familyId:req.user.familyId}})); } catch(e){next(e)} })
router.patch('/bills/:id', async(req,res,next)=>{ try { res.json(await prisma.budgetEntry.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
router.patch('/bills/:id/mark-paid', async(req,res,next)=>{ try { res.json(await prisma.budgetEntry.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:{status:'PAID',paidAt:new Date()}})); } catch(e){next(e)} })
router.delete('/bills/:id', async(req,res,next)=>{ try { await prisma.budgetEntry.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
router.get('/transactions', async(req,res,next)=>{ try { res.json(await prisma.transaction.findMany({where:{familyId:req.user.familyId},orderBy:{date:'desc'},take:100})); } catch(e){next(e)} })
router.post('/transactions', async(req,res,next)=>{ try { res.status(201).json(await prisma.transaction.create({data:{...req.body,amount:parseFloat(req.body.amount),date:req.body.date?new Date(req.body.date):new Date(),familyId:req.user.familyId}})); } catch(e){next(e)} })
module.exports = router

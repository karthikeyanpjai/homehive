const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const DepositSvc = require('../services/deposit.service')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { const weeks=parseInt(req.query.weeks)||8; const since=new Date(); since.setDate(since.getDate()-weeks*7); const deps=await prisma.deposit.findMany({where:{familyId:req.user.familyId,weekOf:{gte:since}},include:{user:{select:{id:true,firstName:true,lastName:true,memberType:true}}},orderBy:{weekOf:'desc'}}); res.json(deps); } catch(e){next(e)} })
router.get('/member/:uid', async(req,res,next)=>{ try { const data=await DepositSvc.getMemberEarnings(req.params.uid,req.user.familyId,req.query.period||'month'); res.json(data); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { const dep=await DepositSvc.manualDeposit(req.user.id,req.user.familyId,req.body); res.status(201).json(dep); } catch(e){next(e)} })
module.exports = router

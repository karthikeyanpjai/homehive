const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { const where={familyId:req.user.familyId}; if(req.query.userId)where.userId=req.query.userId; res.json(await prisma.healthLog.findMany({where,include:{user:{select:{id:true,firstName:true,avatarUrl:true}}},orderBy:{date:'desc'}})); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { res.status(201).json(await prisma.healthLog.create({data:{...req.body,familyId:req.user.familyId,date:req.body.date?new Date(req.body.date):new Date()}})); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { await prisma.healthLog.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
module.exports = router

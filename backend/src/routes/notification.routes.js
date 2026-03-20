const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.notification.findMany({where:{userId:req.user.id},orderBy:{sentAt:'desc'},take:50})); } catch(e){next(e)} })
router.patch('/:id/read', async(req,res,next)=>{ try { await prisma.notification.updateMany({where:{id:req.params.id,userId:req.user.id},data:{read:true}}); res.json({read:true}); } catch(e){next(e)} })
router.post('/mark-all-read', async(req,res,next)=>{ try { await prisma.notification.updateMany({where:{userId:req.user.id,read:false},data:{read:true}}); res.json({updated:true}); } catch(e){next(e)} })
router.get('/rules', async(req,res,next)=>{ try { res.json(await prisma.notificationRule.findMany({where:{familyId:req.user.familyId}})); } catch(e){next(e)} })
router.put('/rules/:type', async(req,res,next)=>{ try { const rule=await prisma.notificationRule.upsert({where:{familyId_type:{familyId:req.user.familyId,type:req.params.type}},update:req.body,create:{...req.body,familyId:req.user.familyId,type:req.params.type}}); res.json(rule); } catch(e){next(e)} })
module.exports = router

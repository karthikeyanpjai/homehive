const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.user.findMany({where:{familyId:req.user.familyId},select:{id:true,firstName:true,lastName:true,email:true,memberType:true,role:true,avatarUrl:true,isOnline:true,lastSeen:true}})); } catch(e){next(e)} })
router.get('/:id', async(req,res,next)=>{ try { const u=await prisma.user.findFirst({where:{id:req.params.id,familyId:req.user.familyId},select:{id:true,firstName:true,lastName:true,email:true,memberType:true,role:true,avatarUrl:true,isOnline:true}}); if(!u)return res.status(404).json({error:'Not found'}); res.json(u); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { if(req.params.id===req.user.id)return res.status(400).json({error:'Cannot remove yourself'}); await prisma.user.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
module.exports = router

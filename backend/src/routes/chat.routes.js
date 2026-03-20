const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/rooms', async(req,res,next)=>{ try { res.json(await prisma.chatRoom.findMany({where:{familyId:req.user.familyId},include:{members:true,messages:{orderBy:{createdAt:'desc'},take:1,include:{sender:{select:{id:true,firstName:true}}}}}})); } catch(e){next(e)} })
router.post('/rooms', async(req,res,next)=>{ try { const {name,type,memberIds=[],icon,iconBg,iconColor}=req.body; const allIds=[...new Set([req.user.id,...memberIds])]; const room=await prisma.chatRoom.create({data:{name,type,icon,iconBg,iconColor,familyId:req.user.familyId,members:{createMany:{data:allIds.map(id=>({userId:id}))}}}}); res.status(201).json(room); } catch(e){next(e)} })
router.get('/rooms/:id/messages', async(req,res,next)=>{ try { const limit=parseInt(req.query.limit)||50; const msgs=await prisma.message.findMany({where:{roomId:req.params.id},include:{sender:{select:{id:true,firstName:true,lastName:true,avatarUrl:true}},reactions:true,replyTo:true},orderBy:{createdAt:'desc'},take:limit}); res.json({messages:msgs.reverse()}); } catch(e){next(e)} })
module.exports = router

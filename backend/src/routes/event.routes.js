const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.event.findMany({where:{familyId:req.user.familyId},include:{guests:true,potluckItems:true,checklist:true},orderBy:{date:'asc'}})); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { const {title,type,date,time,location,notes,guests=[],potluckItems=[]}=req.body; const evt=await prisma.event.create({data:{title,type,date:new Date(date),time,location,notes,familyId:req.user.familyId,guests:{createMany:{data:guests.map(g=>({name:g.name||g,rsvp:'PENDING'}))}},potluckItems:{createMany:{data:potluckItems}}}}); res.status(201).json(evt); } catch(e){next(e)} })
router.patch('/:id', async(req,res,next)=>{ try { const {title,time,location,notes,pinnedMsg}=req.body; res.json(await prisma.event.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:{title,time,location,notes,pinnedMsg}})); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { await prisma.event.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
router.post('/:id/potluck', async(req,res,next)=>{ try { res.status(201).json(await prisma.potluckItem.create({data:{...req.body,eventId:req.params.id}})); } catch(e){next(e)} })
router.patch('/checklist/:itemId', async(req,res,next)=>{ try { res.json(await prisma.eventChecklistItem.update({where:{id:req.params.itemId},data:req.body})); } catch(e){next(e)} })
module.exports = router

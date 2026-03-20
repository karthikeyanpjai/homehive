const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
function getMonday(){const d=new Date();const day=d.getDay();d.setDate(d.getDate()-day+(day===0?-6:1));d.setHours(0,0,0,0);return d;}
router.get('/', async(req,res,next)=>{ try { const w=req.query.weekOf?new Date(req.query.weekOf):getMonday(); res.json(await prisma.groceryItem.findMany({where:{familyId:req.user.familyId,weekOf:w},orderBy:{category:'asc'}})); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { const weekOf=req.body.weekOf?new Date(req.body.weekOf):getMonday(); const {name,category,quantity,unit,estimatedCost}=req.body; res.status(201).json(await prisma.groceryItem.create({data:{name,category,quantity:parseFloat(quantity)||1,unit,estimatedCost:parseFloat(estimatedCost)||0,weekOf,familyId:req.user.familyId}})); } catch(e){next(e)} })
router.patch('/:id', async(req,res,next)=>{ try { res.json(await prisma.groceryItem.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
router.patch('/:id/purchased', async(req,res,next)=>{ try { res.json(await prisma.groceryItem.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:{purchased:true}})); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { await prisma.groceryItem.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
module.exports = router

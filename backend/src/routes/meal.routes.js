const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
function getMonday(){const d=new Date();const day=d.getDay();d.setDate(d.getDate()-day+(day===0?-6:1));d.setHours(0,0,0,0);return d;}
router.get('/', async(req,res,next)=>{ try { const w=req.query.weekOf?new Date(req.query.weekOf):getMonday(); res.json(await prisma.mealPlan.findMany({where:{familyId:req.user.familyId,weekOf:w}})); } catch(e){next(e)} })
router.put('/:day', async(req,res,next)=>{ try { const weekOf=req.body.weekOf?new Date(req.body.weekOf):getMonday(); const {breakfast,lunch,dinner}=req.body; const plan=await prisma.mealPlan.upsert({where:{familyId_dayOfWeek_weekOf:{familyId:req.user.familyId,dayOfWeek:req.params.day,weekOf}},update:{breakfast,lunch,dinner},create:{familyId:req.user.familyId,dayOfWeek:req.params.day,weekOf,breakfast,lunch,dinner}}); res.json(plan); } catch(e){next(e)} })
router.post('/:day/vote', async(req,res,next)=>{ try { const weekOf=getMonday(); res.json(await prisma.mealPlan.updateMany({where:{familyId:req.user.familyId,dayOfWeek:req.params.day,weekOf},data:{votes:{increment:1}}})); } catch(e){next(e)} })
router.get('/recipes', async(req,res,next)=>{ try { res.json(await prisma.recipe.findMany({where:{familyId:req.user.familyId}})); } catch(e){next(e)} })
router.post('/recipes', async(req,res,next)=>{ try { res.status(201).json(await prisma.recipe.create({data:{...req.body,familyId:req.user.familyId}})); } catch(e){next(e)} })
module.exports = router

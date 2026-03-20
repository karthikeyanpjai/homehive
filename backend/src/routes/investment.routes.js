const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.investment.findMany({where:{familyId:req.user.familyId},orderBy:{type:'asc'}})); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { res.status(201).json(await prisma.investment.create({data:{...req.body,currentValue:parseFloat(req.body.currentValue)||0,monthlyContribution:parseFloat(req.body.monthlyContribution)||0,familyId:req.user.familyId}})); } catch(e){next(e)} })
router.patch('/:id', async(req,res,next)=>{ try { res.json(await prisma.investment.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
module.exports = router

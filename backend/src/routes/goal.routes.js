const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.savingsGoal.findMany({where:{familyId:req.user.familyId}})); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { res.status(201).json(await prisma.savingsGoal.create({data:{...req.body,targetAmount:parseFloat(req.body.targetAmount),savedAmount:0,familyId:req.user.familyId}})); } catch(e){next(e)} })
router.patch('/:id', async(req,res,next)=>{ try { res.json(await prisma.savingsGoal.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
router.patch('/:id/add', async(req,res,next)=>{ try { const {amount}=req.body; res.json(await prisma.savingsGoal.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:{savedAmount:{increment:parseFloat(amount)}}})); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { await prisma.savingsGoal.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
module.exports = router

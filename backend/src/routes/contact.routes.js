const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { const {q}=req.query; const where={familyId:req.user.familyId}; if(q)where.OR=[{name:{contains:q,mode:'insensitive'}},{role:{contains:q,mode:'insensitive'}}]; res.json(await prisma.familyContact.findMany({where,orderBy:{name:'asc'}})); } catch(e){next(e)} })
router.post('/', async(req,res,next)=>{ try { res.status(201).json(await prisma.familyContact.create({data:{...req.body,familyId:req.user.familyId}})); } catch(e){next(e)} })
router.patch('/:id', async(req,res,next)=>{ try { res.json(await prisma.familyContact.updateMany({where:{id:req.params.id,familyId:req.user.familyId},data:req.body})); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { await prisma.familyContact.deleteMany({where:{id:req.params.id,familyId:req.user.familyId}}); res.json({deleted:true}); } catch(e){next(e)} })
module.exports = router

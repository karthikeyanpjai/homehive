const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const bcrypt = require('bcryptjs')
const { v4: uuid } = require('uuid')
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.family.findUnique({ where:{id:req.user.familyId}, include:{members:{select:{id:true,firstName:true,lastName:true,avatarUrl:true,memberType:true,role:true,isOnline:true,lastSeen:true}}} })); } catch(e){next(e)} })
router.patch('/', async(req,res,next)=>{ try { const {name,timezone}=req.body; res.json(await prisma.family.update({where:{id:req.user.familyId},data:{name,timezone}})); } catch(e){next(e)} })
router.get('/invite-code', async(req,res,next)=>{ try { const f=await prisma.family.findUnique({where:{id:req.user.familyId},select:{inviteCode:true}}); res.json(f); } catch(e){next(e)} })
router.post('/invite-code/refresh', async(req,res,next)=>{ try { const code=`HIVE-${uuid().slice(0,8).toUpperCase()}`; const f=await prisma.family.update({where:{id:req.user.familyId},data:{inviteCode:code}}); res.json({inviteCode:f.inviteCode}); } catch(e){next(e)} })

// POST /family/members — admin/parent adds a member directly (no registration needed)
router.post('/members', async (req, res, next) => {
  try {
    // Only ADMIN or PARENT can add members
    if (!['ADMIN', 'PARENT'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Only parents or admins can add family members' })
    }
    const { firstName, lastName, email, password, memberType } = req.body
    if (!firstName || !lastName || !email || !password || !memberType) {
      return res.status(400).json({ error: 'firstName, lastName, email, password, and memberType are required' })
    }
    if (await prisma.user.findUnique({ where: { email } })) {
      return res.status(409).json({ error: 'That email is already registered' })
    }
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: { firstName, lastName, email, passwordHash, memberType, familyId: req.user.familyId, role: 'MEMBER' },
      select: { id: true, firstName: true, lastName: true, email: true, memberType: true, role: true },
    })
    res.status(201).json(user)
  } catch (e) { next(e) }
})

module.exports = router

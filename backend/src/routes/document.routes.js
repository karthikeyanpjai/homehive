const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily, requireRole } = require('../middleware/auth.middleware')
const multer = require('multer')
const cloudinary = require('../config/cloudinary')
const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:20*1024*1024}})
const router = express.Router()
router.use(authenticate, requireFamily)
router.get('/', async(req,res,next)=>{ try { res.json(await prisma.document.findMany({where:{familyId:req.user.familyId},orderBy:{category:'asc'}})); } catch(e){next(e)} })
router.post('/', upload.single('file'), async(req,res,next)=>{ try { const {name,category,ownerId,expiresAt}=req.body; let fileUrl='',cloudinaryId=''; if(req.file){const result=await new Promise((ok,fail)=>{cloudinary.uploader.upload_stream({folder:`homehive/${req.user.familyId}/vault`,resource_type:'auto'},(err,r)=>err?fail(err):ok(r)).end(req.file.buffer)}); fileUrl=result.secure_url; cloudinaryId=result.public_id;} const doc=await prisma.document.create({data:{name,category,ownerId:ownerId||null,expiresAt:expiresAt?new Date(expiresAt):null,fileUrl,cloudinaryId,familyId:req.user.familyId}}); res.status(201).json(doc); } catch(e){next(e)} })
router.delete('/:id', async(req,res,next)=>{ try { const doc=await prisma.document.findFirst({where:{id:req.params.id,familyId:req.user.familyId}}); if(!doc)return res.status(404).json({error:'Not found'}); if(doc.cloudinaryId)try{await cloudinary.uploader.destroy(doc.cloudinaryId)}catch{}; await prisma.document.delete({where:{id:doc.id}}); res.json({deleted:true}); } catch(e){next(e)} })
module.exports = router

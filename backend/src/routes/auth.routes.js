// auth.routes.js
const express = require('express')
const { body } = require('express-validator')
const validate = require('../middleware/validate.middleware')
const authCtrl = require('../controllers/auth.controller')
const { authenticate } = require('../middleware/auth.middleware')

const router = express.Router()
router.post('/register',
  [body('firstName').notEmpty(), body('lastName').notEmpty(), body('email').isEmail().normalizeEmail(), body('password').isLength({min:8}), body('memberType').notEmpty()],
  validate, authCtrl.register)
router.post('/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()], validate, authCtrl.login)
router.post('/refresh-token', body('refreshToken').notEmpty(), validate, authCtrl.refreshToken)
router.post('/forgot-password', body('email').isEmail(), validate, authCtrl.forgotPassword)
router.post('/reset-password', [body('token').notEmpty(), body('newPassword').isLength({min:8})], validate, authCtrl.resetPassword)
router.post('/join/:inviteCode',
  [body('firstName').notEmpty(), body('lastName').notEmpty(), body('email').isEmail(), body('password').isLength({min:8}), body('memberType').notEmpty()],
  validate, authCtrl.joinFamily)
router.post('/join-by-name',
  [body('familyName').notEmpty().withMessage('Family name is required'), body('firstName').notEmpty(), body('lastName').notEmpty(), body('email').isEmail(), body('password').isLength({min:8}), body('memberType').notEmpty()],
  validate, authCtrl.joinByFamilyName)
router.post('/logout', authenticate, authCtrl.logout)
router.get('/me', authenticate, authCtrl.me)
router.patch('/me', authenticate, authCtrl.updateProfile)
router.post('/me/fcm-token', authenticate, authCtrl.updateFcmToken)
module.exports = router

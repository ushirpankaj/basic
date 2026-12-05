const { Router } = require('express')
const authController = require('../controllers/auth.controller')
const authRouter = Router()

authRouter.post('/register', authController.register)
authRouter.post('/login', authController.login)
authRouter.get('/logout', authController.logout)
authRouter.get('/logout-all', authController.logoutAll)

module.exports = authRouter

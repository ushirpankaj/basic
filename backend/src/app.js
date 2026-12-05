const express = require('express')
const morgan = require('morgan')
const app = express()
const cookieParser = require('cookie-parser')
const authRouter = require('./routes/auth.routes')

app.use(express.json())
app.use(cookieParser())
app.use(morgan('dev'))

app.use('/api/auth', authRouter)

module.exports = app

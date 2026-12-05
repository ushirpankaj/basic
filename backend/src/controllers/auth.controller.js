const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const config = require('../config/config')
const userModel = require('../models/user.model')
const sessionModel = require('../models/session.model')

async function register(req, res) {
    const { name, email, password, phone } = req.body

    const isAlreadyRegistered = await userModel.findOne({
        email,
    })

    if (isAlreadyRegistered) {
        return res.status(409).json({ message: 'Email already exists' })
    }

    const hashedPassword = crypto
        .createHash('sha256')
        .update(password)
        .digest('hex')

    const user = await userModel.create({
        name,
        email,
        password: hashedPassword,
        phone,
    })

    return res.status(201).json({
        message: 'User Registered Successfully',
        user: { name: user.name, email: user.email, phone: user.phone },
    })
}

async function login(req, res) {
    const { email, password } = req.body
    const user = await userModel.findOne({ email })

    if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' })
    }

    const hashedPassword = crypto
        .createHash('sha256')
        .update(password)
        .digest('hex')

    const isPasswordValid = user.password === hashedPassword

    if (!isPasswordValid) {
        return res.status(401).json({ message: 'Wrong Password' })
    }

    const refreshToken = jwt.sign(
        {
            id: user._id,
        },
        config.JWT_SECRET,
        { expiresIn: '7d' },
    )

    const refreshTokenHash = crypto
        .createHash('sha256')
        .update(refreshToken)
        .digest('hex')

    const session = await sessionModel.create({
        user: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
    })

    const accessToken = jwt.sign(
        {
            id: user._id,
            sessionId: session._id,
        },
        config.JWT_SECRET,
        { expiresIn: '15m' },
    )

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, //7days
    })

    res.status(200).json({
        message: 'Logged In Successfully',
        accessToken,
    })
}

async function logout(req, res) {
    const refreshToken = req.cookies.refreshToken

    if (!refreshToken) {
        return res.status(400).json({
            message: 'Refresh token not found',
        })
    }

    const refreshTokenHash = crypto
        .createHash('sha256')
        .update(refreshToken)
        .digest('hex')

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false,
    })

    if (!session) {
        return res.status(400).json({
            message: 'Invalid refresh token',
        })
    }

    session.revoked = true
    await session.save()
    res.clearCookie('refreshToken')

    res.status(200).json({
        message: 'Logged out successfully',
    })
}

async function logoutAll(req, res) {
    const refreshToken = req.cookies.refreshToken

    if (!refreshToken) {
        return res.status(400).json({
            message: 'Refresh token not found',
        })
    }
    const decoded = jwt.verify(refreshToken, config.JWT_SECRET)
    await sessionModel.updateMany(
        {
            user: decoded.id,
            revoked: false,
        },
        {
            revoked: true,
        },
    )

    res.clearCookie('refreshToken')

    return res.status(200).json({ message: 'Logout from all devices' })
}

module.exports = { register, login, logout, logoutAll }

const { validationResult } = require("express-validator");
require('../config/env');
const bcrypt = require('bcrypt')
const User = require('../models/user.models');
const jwt = require('jsonwebtoken');

exports.signup = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const error = new Error("user validation failed");
        error.statusCode = 422;
        error.data = errors.array();
        throw error;
    }
    const email = req.body.email;
    const name = req.body.name;
    const password = req.body.password;

    bcrypt.hash(password, 12)
        .then((password) => {
            const user = new User({
                email: email,
                password: password,
                name: name,
                posts: []
            });
            return user.save();
        })
        .then((result) => {
            res.status(201).json({
                message: "user created successfully",
                userId: result._id
            })
        })
        .catch((err) => {
            if (!err.statusCode) {
                err.statusCode = 500;
            }
            next(err);
        })
}

exports.login = (req, res, next) => {
    const email = req.body.email;
    const password = req.body.password;
    User.findOne({ email: email }).then(user => {
        if (!user) {
            const error = new Error("No user exists with that email");
            error.statusCode = 400;
            throw error;
        }
        return bcrypt.compare(password, user.password).then(isEqual => {
            if (!isEqual) {
                const error = new Error("Wrong Password Entered")
                error.statusCode = 401;
                throw error;
            }
            const token = jwt.sign({
                email: user.email,
                userId: user._id.toString()
            },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
            );
            res.status(200).json({
                token: token,
                userId: user._id.toString()
            });
        })
    }).catch(err => {
        if (!err.statusCode) {
            err.statusCode = 500;
        }
        next(err);
    })
}


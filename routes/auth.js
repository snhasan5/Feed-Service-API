const express = require('express');
const { body } = require("express-validator");
const User = require('../models/user.models');
const router = express.Router();
const authController = require("../controllers/auth");
const isAuth = require('../middleware/is-auth')

router.put('/signup',[
    body('email', 'Enter a valid email')
    .isEmail()
    .custom(async(value,{req})=>{
        const user = await User.findOne({email : value});
        if(user) throw new Error("This user already exists");
        else return true;
    })
    .normalizeEmail(),
     body('password','The password must have atleast 5 characters').trim().isLength({min : 5}),
     body('name' ,'Name is required').not().isEmpty()
],authController.signup);

router.post('/login',[
    body('email', 'Enter a valid email')
    .isEmail()
    .normalizeEmail(),
     body('password','The password must have atleast 5 characters').trim().isLength({min : 5})
], authController.login)

module.exports = router;

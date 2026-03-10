const express=require('express');
const router=express.Router();
const {register,loginUser,verifyOTP}=require('../controllers/authController');

router.post('/register',register);
router.post('/login',loginUser);
router.post('/verify-otp',verifyOTP);

module.exports =  router;

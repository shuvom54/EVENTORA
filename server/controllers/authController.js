const User=require('../models/User');
const OTP=require('../models/OTP');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const { sendOTPEmail } = require('../utils/email');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

//generate JWT token
const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

//Register user 
// exports.registerUser=async(req,res)=>{
//     const {name,email,password}=req.body;
//     let userExists = await User.findOne({ email });
//     if (userExists) return res.status(400).json({ message: 'User already exists' });
//     const salt=await bcrypt.genSalt(10);
//     const hashedPassword=await bcrypt.hash(password,salt);


//     try {
//         const user=await User.create({name,email,password:hashedPassword,role:'user',isVerified:false});

//         const otp = Math.floor(100000 + Math.random() * 900000).toString();
//         console.log(`OTP for ${email}: ${otp}`);
//         await OTP.create({email,otp,action:'account_verification'});
//         await sendOTPEmail(email,otp,'account_verification');
//         res.status(201).json({message:'User registered successfully. Please verify your email with the OTP sent.',
//             email: user.email
//         });
//     } catch (error) {
//         res.status(400).json({
//             success:false,
//             message:'Error registering user',
//             error:error.message
//         });
//     }
// };
exports.register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ message: 'User already exists' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: 'user', // Hardcoded to prevent frontend passing role
            isVerified: false
        });

        const otp = generateOTP();
        await OTP.create({ email, otp, action: 'account_verification' });
        await sendOTPEmail(email, otp, 'account_verification');

        res.status(201).json({
            message: 'OTP sent to email. Please verify.',
            email: user.email
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};


//Login user
exports.loginUser=async(req,res)=>{
    const {email,password}=req.body;
    try {
        const user=await User.findOne({email});
        if(!user) return res.status(400).json({message:'Invalid credentials ! Please signup first'});
        
        const isMatch=await bcrypt.compare(password,user.password);
        if(!isMatch) return res.status(400).json({message:'Invalid credentials'});
         if (!user.isVerified && user.role !== 'admin') {
            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            await OTP.deleteMany({ email: user.email, action: 'account_verification' });
            await OTP.create({ email: user.email, otp, action: 'account_verification' });
            await sendOTPEmail(user.email, otp, 'account_verification');
            return res.status(403).json({ message: 'Account not verified . A new otp send  to your Email' });
        }
         res.json({
            message:'Login successful',
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user.id, user.role)
        });


    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

//Verify OTP
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const validOTP = await OTP.findOne({ email, otp, action: 'account_verification' });

        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        const user = await User.findOneAndUpdate({ email }, { isVerified: true }, { new: true });
        await OTP.deleteMany({ _id: validOTP._id }); // Delete OTP after usage

        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user.id, user.role)
        });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};
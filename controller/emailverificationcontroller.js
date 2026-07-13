require('dotenv').config();
const User=require('../model/user');
const jwt=require('jsonwebtoken');

const verifyEmail = async (req,res)=>{
    const {token}=req.params;

    try{
        const decoded = jwt.verify(
            token,
            process.env.EMAIL_VERIFICATION_SECRET
        );

        const foundUser = await User.findById(decoded.id);

        if(!foundUser){
            return res.status(404).json({
                message:'User not found'
            });
        }

        foundUser.isVerified = true;

        await foundUser.save();

        res.status(200).json({
            message:'Email verified successfully'
        });

    }catch(err){
        res.status(400).json({
            message:'Invalid or expired token'
        });
    }
};
module.exports={verifyEmail};
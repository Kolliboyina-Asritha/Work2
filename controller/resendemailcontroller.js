const jwt=require('jsonwebtoken');
const User=require('../model/user');
const sgMail=require('../utils/sendgrid');

const resendverification=async (req,res)=>{
    const {email}=req.body;
    if(!email){
        return res.status(400).json({
            message:'Email required'
        });
    }
    const founduser=await User.findOne({email});
      if(founduser.isVerified){
        return res.status(400).json({
            message:'Email already verified'
        });
    }
    const token=jwt.sign(
        {id:founduser._id},
        process.env.EMAIL_VERIFICATION_SECRET,
        {expiresIn:'1d'}
    );
    const verifyLink=`${process.env.CLIENT_URL2}/verify-email/${token}`;
    await sgMail.send({
        to:email,
        from:process.env.EMAIL_USER,
        subject:'Verify your email',
        html:`
        <p>hello ${founduser.fullname}</p>
        <p>Click below to verify your account:</p>
          <a href="${verifyLink}">
            Verify Email
          </a>`
    });
      return res.status(200).json({
        message:'Verification email sent'
    });
}
module.exports={resendverification};
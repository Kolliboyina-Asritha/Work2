const allowedOrigins=require('../config/allowedorigins');
const credentials=(req,res,next)=>{
    const origin=req.headers.origin;
    if(allowedOrigins.includes(origin)){
        res.header('Access-Control-Allow-Credentials',true); 
    }
    res.header('Access-Control-Allow-Credentials',true);
    next();
}
module.exports=credentials;
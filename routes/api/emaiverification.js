const express=require('express');
const path=require('path');
const router=express.Router();
const emailController=require('../../controller/emailverificationcontroller');
router.get('/:token',emailController.verifyEmail);
module.exports=router;

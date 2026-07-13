const express=require('express');
const router=express.Router();
const resendcontoller=require('../../controller/resendemailcontroller');
router.post('/',resendcontoller.resendverification);
module.exports=router;

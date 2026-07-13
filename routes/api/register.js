const express=require('express');
const router=express.Router();
const registerController=require('../../controller/registercontroller');
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.post('/',verifyJWT,verifyRoles(5120,1984),registerController.handlenewuser);
module.exports=router;
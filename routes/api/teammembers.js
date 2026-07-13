const express=require("express");
const router=express.Router();
const teammembercontroller= require('../../controller/teammemberscontroller');
const verifyJWT = require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.get('/',teammembercontroller.getTeamMembers);
module.exports=router;
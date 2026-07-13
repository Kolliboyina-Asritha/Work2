const express=require("express");
const router=express.Router();
const taskController = require('../../controller/taskcontroller');
const verifyJWT = require('../../middleware/verifyJWT');
const userController=require('../../controller/teamleadcontroller');
router.get("/", verifyJWT, userController.getAllTeamLeads);
module.exports=router;
const express=require('express');
const router=express.Router();
const chatController = require("../../controller/messagecontroller");

const verifyJWT = require("../../middleware/verifyJWT");

router.get("/global", verifyJWT, chatController.getGlobalMessages);
router.get("/team", verifyJWT, chatController.getTeamMessages);
module.exports = router;
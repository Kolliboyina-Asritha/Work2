const express = require("express");
const router = express.Router();

const verifyJWT = require("../../middleware/verifyJWT");
const { createConversation,getMyConversations,getConversationMessages,getChatUsers} = require("../../controller/conversationcontroller");

router.post("/", verifyJWT, createConversation);
router.get("/",verifyJWT,getMyConversations);
router.get("/:conversationId/messages",verifyJWT,getConversationMessages);
router.get("/emp/chat-users",verifyJWT,getChatUsers);
module.exports = router;
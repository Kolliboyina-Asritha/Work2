const Conversation = require("../model/conversation");
const Message = require("../model/message");
const mongoose = require("mongoose");

const createConversation = async (req, res) => {

    try {

        const currentUser = req.id;
        const { userId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        if (currentUser === userId) {
            return res.status(400).json({
                message: "Cannot create conversation with yourself"
            });
        }

        let conversation = await Conversation.findOne({

            participants: {
                $all: [currentUser, userId]
            }

        });

        if (conversation) {

            return res.status(200).json(conversation);

        }

        conversation = await Conversation.create({

            participants: [currentUser, userId]

        });

        res.status(201).json(conversation);

    }
    catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

};


const getMyConversations = async (req, res) => {

    try {

        const currentUser = req.id;

        const conversations = await Conversation.find({

            participants: currentUser,

            isActive: true

        })
        .populate("participants", "fullname email profilePicture designation")
        .populate("lastSender", "fullname email")
        .sort({ updatedAt: -1 });

        res.status(200).json(conversations);

    }
    catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

};


const getConversationMessages = async (req, res) => {

    try {

        const { conversationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {

            return res.status(400).json({
                message: "Invalid Conversation ID"
            });

        }

        const messages = await Message.find({

            conversation: conversationId

        })
        .populate("sender", "fullname email profilePicture")
        .sort({ createdAt: 1 });

        res.status(200).json(messages);

    }
    catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

};
const getChatUsers = async (req, res) => {

    try {

        const users = await User.find({
            _id: { $ne: req.id }
        })
        .select("fullname email designation profilePicture");

        res.json(users);

    }
    catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

};
module.exports = {
    createConversation,
    getMyConversations,
    getConversationMessages,
    getChatUsers
};

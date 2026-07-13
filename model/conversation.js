const mongoose = require("mongoose");
const Schema=mongoose.Schema;
const conversationSchema = new mongoose.Schema({

    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }],

    lastMessage: {
        type: String,
        default: ""
    },

    lastSender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("conversation", conversationSchema);
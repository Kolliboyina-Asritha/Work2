const mongoose=require("mongoose");
const Schema=mongoose.Schema;
const messageSchema=new mongoose.Schema({

    sender:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    conversation:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Conversation",
        default:null
    },

    task:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Task",
        default:null
    },

    message:{
        type:String,
        required:true
    },
    teamLead: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    chatType:{
        type:String,
        enum:["GLOBAL","PRIVATE","TEAM"],
        required:true
    }

},{
    timestamps:true
});

module.exports=mongoose.model("message",messageSchema);
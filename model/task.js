const mongoose = require("mongoose");
const Schema=mongoose.Schema;
const taskSchema = new mongoose.Schema({
    milestone:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Milestone",
        required:true
    },
    assignedTo:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    assignedBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    title:{
        type:String,
        required:true
    },
    description:String,
    priority:{
        type:String,
        enum:["Low","Medium","High","Critical"],
        default:"Medium"
    },
    status:{
        type:String,
        enum:[
            "Pending",
            "In Progress",
            "Submitted",
            "Changes Requested",
            "Approved"
        ],
        default:"Pending"
    },
    reviewComment:{
        type:String,
        default:""
    },
    deadline:{
    type:Date,
    required:true
    },
    deliverableUrl:String,
    submittedAt:{
        type:Date,
        default:null
    },
    approvedAt:{
    type:Date,
    default:null
    }

},{
    timestamps:true
});

module.exports = mongoose.model("Task",taskSchema);
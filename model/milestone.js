const mongoose = require("mongoose");
const Schema=mongoose.Schema;
const milestoneSchema = new mongoose.Schema({
    project:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Project",
        required:true
    },
    title:{
        type:String,
        required:true
    },
    description:String,
    deadline:Date,
    status:{
        type:String,
        enum:[
            "Pending",
            "In Progress",
            "Completed"
        ],
        default:"Pending"
    }
},{
    timestamps:true
});

module.exports = mongoose.model("Milestone",milestoneSchema);
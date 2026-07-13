const mongoose = require("mongoose");
const Schema=mongoose.Schema;
const projectSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },

    description:{
        type:String
    },

    teamLead:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    status:{
        type:String,
        enum:[
            "Planning",
            "In Progress",
            "Under HR Review",
            "Completed"
        ],
        default:"Planning"
    },
    projectDocumentUrl: {
    type: String,
    default: null
   },
    finalDeliverableUrl:{
        type:String,
        default:null
    },

    reviewComment:{
        type:String,
        default:""
    },
    startDate:Date,
    endDate:Date,
    createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
   }

},{
    timestamps:true
});

module.exports = mongoose.model("Project",projectSchema);
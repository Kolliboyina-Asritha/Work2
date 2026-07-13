const mongoose=require('mongoose');
const Schema=mongoose.Schema;
const leaveschema=new Schema({
    employee:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User'
    },
    fromDate:Date,
    toDate:Date,
    reason:String,
    status:{
        type:String,
        enum:["Pending","Approved","Rejected"],
        default:"Pending"
    },
    leaveType: {
    type: String,
    enum: ["CL", "SL", "PL"],
    required: true
    },
    balanceDeducted: { type: Boolean, default: false }
},{
    timestamps:true
})
module.exports=mongoose.model('Leave',leaveschema);
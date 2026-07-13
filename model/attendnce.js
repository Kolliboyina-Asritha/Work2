const mongoose=require('mongoose');
const Schema=mongoose.Schema;
const AttendenceSchema=new Schema({
    employee:{
        type:Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    employeeId:{
        type:String,
        required:true
    },
    date:{
        type:Date,
        required:true
    },
    checkIn:{
        type:Date,
        default:null
    },
    checkOut:{
        type:Date,
        default:null
    },
    totalHours:{
        type:Number,
        default:0
    },
    status:{
        type:String,
        enum:['Present','Absent','Leave','Late'],
        default:'Present'
    }
},
{
   timestamps:true

});
module.exports=mongoose.model('Attendance',AttendenceSchema);
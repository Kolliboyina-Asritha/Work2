const mongoose = require("mongoose");
const Schema=mongoose.Schema;
const UserSchema = new mongoose.Schema(
{
    fullname: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },

    password: {
        type: String,
        required: true
    },
    isVerified:{
        type:Boolean,
        default:false
    },
    roles: {
        SuperAdmin: Number,
        HR: Number,
        TeamLead: Number,
        Employee: Number,
        Intern: Number
    },

    department: {
        type: String,
        default: "General"
    },

    designation: {
        type: String,
        default: "Employee"
    },

    employeeId: {
        type: String,
        unique: true,
        
    },

    phoneNumber: {
        type: String,
        required:true
    },

    profilePicture: {
        type: String,
        default: ""
    },
    joiningDate: {
    type: Date,
    default: Date.now
    },
    reportingManager: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },

    isActive: {
        type: Boolean,
        default: true
    },
    leaveBalance: {
    CL: { type: Number, default: 12 }, // Casual Leave
    SL: { type: Number, default: 10 }, // Sick Leave
    PL: { type: Number, default: 15 }   // Paid Leave
    },

    refreshToken:[String]

},
{
    timestamps: true
});

module.exports = mongoose.model("User", UserSchema);
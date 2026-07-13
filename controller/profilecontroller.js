const User = require("../model/user");
const Task = require("../model/task");
const Attendance = require("../model/attendnce");
const Performance = require("../model/performance");
const ROLES_LIST = require("../config/roles_list");
const Leave=require('../model/leave');
const Milestone=require('../model/milestone');
const Project=require('../model/project');
// ===============================
// MAIN PROFILE CONTROLLER
// ===============================


const getLeaveDays = (leaves, monthStart, monthEnd) => {

    let totalLeaveDays = 0;

    leaves.forEach(leave => {

        let start = new Date(leave.fromDate);
        let end = new Date(leave.toDate);


        // restrict leave range to current month

        if(start < monthStart){
            start = new Date(monthStart);
        }


        if(end > monthEnd){
            end = new Date(monthEnd);
        }


        while(start <= end){

            // exclude Sunday
            if(start.getDay() !== 0){
                totalLeaveDays++;
            }

            start.setDate(
                start.getDate() + 1
            );

        }

    });


    return totalLeaveDays;

};
const getProfile = async (req, res) => {
    try {

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const roles = Object.values(user.roles);

        if (roles.includes(ROLES_LIST.SuperAdmin)) {
            return getSuperAdminProfile(req, res);
        }

        if (roles.includes(ROLES_LIST.HR)) {
            return getHRProfile(req, res);
        }

        if (roles.includes(ROLES_LIST.TeamLead)) {
            return getTeamLeadProfile(req, res);
        }

        return getEmployeeProfile(req, res);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};

// ===============================
// EMPLOYEE / INTERN PROFILE
// ===============================
const getEmployeeProfile = async (req, res) => {

    try {

        const employeeId = req.id;

        const today = new Date();

        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();

        const monthStart = new Date(currentYear, currentMonth, 1);

        const monthEnd = new Date(currentYear, currentMonth + 1, 0);
        monthEnd.setHours(23, 59, 59, 999);

        const [
            user,
            presentDays,
            absentDays,
            approvedLeaves,
            totalTasks,
            completedTasks,
            pendingTasks,
            performance,
            allPerformances,
            tasks
        ] = await Promise.all([

            User.findById(employeeId)
                .select("-password -refreshToken")
                .populate("reportingManager", "fullname email"),

            Attendance.countDocuments({
                employee: employeeId,
                status: {
                    $in: ["Present", "Late"]
                },
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            }),

            Attendance.countDocuments({
                employee: employeeId,
                status: "Absent",
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            }),

            Leave.find({

                employee: employeeId,

                status: "Approved",

                fromDate: {
                    $lte: monthEnd
                },

                toDate: {
                    $gte: monthStart
                }

            }),

            Task.countDocuments({
                assignedTo: employeeId
            }),

            Task.countDocuments({
                assignedTo: employeeId,
                status: "Approved"
            }),

            Task.countDocuments({
                assignedTo: employeeId,
                status: {
                    $in: [
                        "Pending",
                        "In Progress",
                        "Submitted",
                        "Changes Requested"
                    ]
                }
            }),

            Performance.findOne({
                employee: employeeId,
                month: currentMonth + 1,
                year: currentYear
            }),

            Performance.find({
                employee: employeeId
            }).sort({
                year: 1,
                month: 1
            }),

            Task.find({
                assignedTo: employeeId
            })
                .populate("assignedBy", "fullname")
                .populate({
                    path: "milestone",
                    select: "title project",
                    populate: {
                        path: "project",
                        select: "name"
                    }
                })
                .sort({
                    deadline: 1
                })

        ]);

        // ===========================
        // SAME LOGIC AS ATTENDANCE DASHBOARD
        // ===========================

        const leaveDays = getLeaveDays(
            approvedLeaves,
            monthStart,
            monthEnd
        );

        const totalDays =
            presentDays +
            absentDays +
            leaveDays;

        const attendancePercentage =
            totalDays
                ? Math.round((presentDays / totalDays) * 100)
                : 0;

        const performanceScore =
            performance
                ? Number(performance.overallScore.toFixed(2))
                : 0;

        // ===============================
        // ACHIEVEMENTS
        // ===============================

        const achievements = [];

        for (const record of allPerformances) {

            const leaderboard = await Performance.find({
                month: record.month,
                year: record.year
            }).sort({
                overallScore: -1
            });

            const rank =
                leaderboard.findIndex(
                    p => p.employee.toString() === employeeId
                ) + 1;

            let title = "Keep Improving";
            let badge = "⭐";

            if (rank === 1) {
                title = "Top Performer";
                badge = "🏆";
            }
            else if (rank === 2) {
                title = "Second Rank";
                badge = "🥈";
            }
            else if (rank === 3) {
                title = "Third Rank";
                badge = "🥉";
            }
            else if (rank <= 10 && rank > 0) {
                title = "Top 10 Performer";
                badge = "🌟";
            }

            achievements.push({

                month: record.month,

                year: record.year,

                overallScore: record.overallScore,

                rank,

                badge,

                title

            });

        }

        res.status(200).json({

            personalDetails: {

                fullname: user.fullname,
                employeeId: user.employeeId,
                email: user.email,
                phoneNumber: user.phoneNumber,
                department: user.department,
                designation: user.designation,
                joiningDate: user.joiningDate,
                profilePicture: user.profilePicture,
                reportingManager: user.reportingManager,
                leaveBalance: user.leaveBalance

            },

            statistics: {

                attendancePercentage,

                performanceScore,

                totalTasks,

                completedTasks,

                pendingTasks

            },

            tasks,

            achievements

        });

    }

    catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }

};
const getTeamLeadProfile = async (req, res) => {

    try {

        const teamLeadId = req.id;

        const today = new Date();

        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();

        const monthStart = new Date(currentYear, currentMonth - 1, 1);

        const monthEnd = new Date(currentYear, currentMonth, 0);
        monthEnd.setHours(23, 59, 59, 999);

        // ===============================
        // PERSONAL DETAILS
        // ===============================

        const user = await User.findById(teamLeadId)
            .select("-password -refreshToken")
            .populate("reportingManager", "fullname email");

        // ===============================
        // TEAM MEMBERS
        // ===============================

        const teamMembers = await User.find({
            reportingManager: teamLeadId,
            isActive: true
        }).select(
            "fullname employeeId designation department profilePicture email"
        );

        const teamIds = teamMembers.map(member => member._id);

        // ===============================
        // PROJECTS
        // ===============================

        const projects = await Project.find({
            teamLead: teamLeadId
        }).select("name status startDate endDate");

        const [
            assignedProjects,
            completedProjects,
            pendingTasks,
            completedTasks,
            presentDays,
            absentDays,
            performance
        ] = await Promise.all([

            Project.countDocuments({
                teamLead: teamLeadId
            }),

            Project.countDocuments({
                teamLead: teamLeadId,
                status: "Completed"
            }),

            Task.countDocuments({
                assignedTo: {
                    $in: teamIds
                },
                status: {
                    $in: [
                        "Pending",
                        "In Progress",
                        "Submitted",
                        "Changes Requested"
                    ]
                }
            }),

            Task.countDocuments({
                assignedTo: {
                    $in: teamIds
                },
                status: "Approved"
            }),

            Attendance.countDocuments({
                employee: {
                    $in: teamIds
                },
                status: {
                    $in: ["Present", "Late"]
                },
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            }),

            Attendance.countDocuments({
                employee: {
                    $in: teamIds
                },
                status: "Absent",
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            }),

            Performance.aggregate([
                {
                    $match: {
                        employee: {
                            $in: teamIds
                        },
                        month: currentMonth,
                        year: currentYear
                    }
                },
                {
                    $group: {
                        _id: null,
                        averagePerformance: {
                            $avg: "$overallScore"
                        }
                    }
                }
            ])

        ]);

        // ===============================
        // TEAM ATTENDANCE %
        // ===============================

        const totalAttendance =
            presentDays + absentDays;

        const teamAttendancePercentage =
            totalAttendance
                ? Math.round(
                    (presentDays / totalAttendance) * 100
                )
                : 0;

        // ===============================
        // TEAM PERFORMANCE
        // ===============================

        const teamPerformance =
            performance.length
                ? Number(
                    performance[0].averagePerformance.toFixed(2)
                )
                : 0;

        // ===============================
        // RESPONSE
        // ===============================

        res.status(200).json({

            personalDetails: {

                fullname: user.fullname,

                employeeId: user.employeeId,

                email: user.email,

                phoneNumber: user.phoneNumber,

                department: user.department,

                designation: user.designation,

                joiningDate: user.joiningDate,

                profilePicture: user.profilePicture,

                reportingManager: user.reportingManager

            },

            statistics: {

                totalTeamMembers: teamMembers.length,

                assignedProjects,

                completedProjects,

                pendingTasks,

                completedTasks,

                teamAttendancePercentage,

                teamPerformance

            },

            managedProjects: projects,

            teamMembers

        });

    }

    catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }

};
const getHRProfile = async (req, res) => {
    try {

        const today = new Date();
        today.setHours(0,0,0,0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate()+1);

        const user = await User.findById(req.id)
            .select("-password -refreshToken")
            .populate("reportingManager","fullname email");

        const [
            totalEmployees,
            presentToday,
            pendingLeaveRequests,
            employeesOnLeaveToday,
            performance
        ] = await Promise.all([

            User.countDocuments({
                isActive:true
            }),

            Attendance.countDocuments({
                date:{
                    $gte:today,
                    $lt:tomorrow
                },
                status:{
                    $in:["Present","Late"]
                }
            }),

            Leave.countDocuments({
                status:"Pending"
            }),

            Leave.countDocuments({
                status:"Approved",
                fromDate:{
                    $lte:today
                },
                toDate:{
                    $gte:today
                }
            }),

            Performance.aggregate([
                {
                    $group:{
                        _id:null,
                        averagePerformance:{
                            $avg:"$overallScore"
                        }
                    }
                }
            ])

        ]);

        const averagePerformance =
            performance.length
            ? Number(performance[0].averagePerformance.toFixed(2))
            :0;

        res.status(200).json({

            personalDetails:{

                fullname:user.fullname,
                employeeId:user.employeeId,
                email:user.email,
                phoneNumber:user.phoneNumber,
                department:user.department,
                designation:user.designation,
                joiningDate:user.joiningDate,
                profilePicture:user.profilePicture

            },

            statistics:{

                totalEmployees,

                presentToday,

                pendingLeaveRequests,

                employeesOnLeaveToday,

                averagePerformance

            }

        });

    } catch(err){

        console.error(err);

        res.status(500).json({
            message:"Server Error"
        });

    }
};
const getSuperAdminProfile = async (req,res)=>{

    try{

        const today=new Date();
        today.setHours(0,0,0,0);

        const tomorrow=new Date(today);
        tomorrow.setDate(today.getDate()+1);

        const user=await User.findById(req.id)
            .select("-password -refreshToken");

        const [

            totalEmployees,

            activeProjects,

            completedProjects,

            totalPresent,

            performance

        ]=await Promise.all([

            User.countDocuments({
                isActive:true
            }),

            Project.countDocuments({
                status:{
                    $in:[
                        "Planning",
                        "In Progress",
                        "Under HR Review"
                    ]
                }
            }),

            Project.countDocuments({
                status:"Completed"
            }),

            Attendance.countDocuments({

                date:{
                    $gte:today,
                    $lt:tomorrow
                },

                status:{
                    $in:[
                        "Present",
                        "Late"
                    ]
                }

            }),

            Performance.aggregate([
                {
                    $group:{
                        _id:null,
                        averagePerformance:{
                            $avg:"$overallScore"
                        }
                    }
                }
            ])

        ]);

        const averagePerformance=
            performance.length
            ?Number(performance[0].averagePerformance.toFixed(2))
            :0;

        const attendancePercentage=
            totalEmployees
            ?Number(((totalPresent/totalEmployees)*100).toFixed(2))
            :0;

        res.status(200).json({

            personalDetails:{

                fullname:user.fullname,
                employeeId:user.employeeId,
                email:user.email,
                phoneNumber:user.phoneNumber,
                department:user.department,
                designation:user.designation,
                joiningDate:user.joiningDate,
                profilePicture:user.profilePicture

            },

            statistics:{

                totalEmployees,

                activeProjects,

                completedProjects,

                attendancePercentage,

                averagePerformance

            }

        });

    }catch(err){

        console.error(err);

        res.status(500).json({
            message:"Server Error"
        });

    }

};
const updateProfile = async (req, res) => {

    try {

        const allowedFields = [

            "fullname",

            "phoneNumber",

            "profilePicture",

            "gender",

            "dateOfBirth",

            "address",

            "emergencyContactName",

            "emergencyContactNumber"

        ];

        const updates = {};

        allowedFields.forEach(field => {

            if (req.body[field] !== undefined) {

                updates[field] = req.body[field];

            }

        });

        // ===========================
        // Validations
        // ===========================

        if (
            updates.fullname !== undefined &&
            !updates.fullname.trim()
        ) {

            return res.status(400).json({
                message: "Full name cannot be empty."
            });

        }

        if (updates.fullname) {

            updates.fullname = updates.fullname.trim();

        }

        if (
            updates.phoneNumber &&
            !/^[6-9]\d{9}$/.test(updates.phoneNumber)
        ) {

            return res.status(400).json({
                message: "Enter a valid 10-digit phone number."
            });

        }

        if (
            updates.gender &&
            !["Male", "Female", "Other"].includes(updates.gender)
        ) {

            return res.status(400).json({
                message: "Invalid gender."
            });

        }

        if (updates.dateOfBirth) {

            const dob = new Date(updates.dateOfBirth);

            if (isNaN(dob.getTime())) {

                return res.status(400).json({
                    message: "Invalid date of birth."
                });

            }

            if (dob > new Date()) {

                return res.status(400).json({
                    message: "Date of birth cannot be in the future."
                });

            }

        }

        if (updates.address) {

            updates.address = updates.address.trim();

        }

        if (updates.emergencyContactName) {

            updates.emergencyContactName =
                updates.emergencyContactName.trim();

        }

        if (
            updates.emergencyContactNumber &&
            !/^[6-9]\d{9}$/.test(updates.emergencyContactNumber)
        ) {

            return res.status(400).json({
                message: "Invalid emergency contact number."
            });

        }

        const user = await User.findByIdAndUpdate(

            req.id,

            {
                $set: updates
            },

            {
                new: true,
                runValidators: true
            }

        ).select("-password -refreshToken");

        if (!user) {

            return res.status(404).json({
                message: "User not found."
            });

        }

        return res.status(200).json({

            message: "Profile updated successfully.",

            user

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({

            message: "Server Error"

        });

    }

};
const getNavbarData = async (req, res) => {
    try {

        const user = await User.findById(req.id)
            .select("fullname designation profilePicture");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            fullname: user.fullname,
            designation: user.designation,
            profilePicture: user.profilePicture
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
module.exports={
    getProfile,
    getEmployeeProfile,
    getTeamLeadProfile,
    getHRProfile,
    getSuperAdminProfile,
    updateProfile,
    getNavbarData
}
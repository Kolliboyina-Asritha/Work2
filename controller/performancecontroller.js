const Performance = require('../model/performance');
const Attendance = require('../model/attendnce');
const Task = require('../model/task');
const User = require('../model/user');
const mongoose = require('mongoose');
const ROLES_LIST=require('../config/roles_list');
const calculateEmployeePerformance = require("../utils/calculatePerformance");
const calculatePerformance = async (req, res) => {
    try {

        const { employeeId } = req.params;

        let { month, year } = req.body;

        if (!month || !year) {
            const today = new Date();
            month = today.getMonth() + 1;
            year = today.getFullYear();
        }

        const performance =
            await calculateEmployeePerformance(
                employeeId,
                Number(month),
                Number(year)
            );

        return res.status(200).json({
            message: "Performance calculated successfully",
            performance
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: err.message
        });

    }
};
const getPerformance = async (req, res) => {
    try {

        const { employeeId } = req.params;

        let { month, year } = req.query;

        if (!month || !year) {
            const today = new Date();
            month = today.getMonth() + 1;
            year = today.getFullYear();
        }

        month = Number(month);
        year = Number(year);

        if (
            !mongoose.Types.ObjectId.isValid(employeeId)
        ) {
            return res.status(400).json({
                message: "Invalid Employee ID"
            });
        }

        let performance = await Performance.findOne({
            employee: employeeId,
            month,
            year
        }).populate(
            "employee",
            "fullname employeeId email"
        );

        // Automatically calculate if missing
        if (!performance) {

            await calculateEmployeePerformance(
                employeeId,
                month,
                year
            );

            performance = await Performance.findOne({
                employee: employeeId,
                month,
                year
            }).populate(
                "employee",
                "fullname employeeId email"
            );

        }

        res.status(200).json(performance);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: err.message
        });

    }
};
const getAllPerformance = async (req, res) => {
    try {

        // Current User
        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Only HR & Super Admin
        const roles = Object.values(user.roles);

        if (
            !roles.includes(ROLES_LIST.SuperAdmin) &&
            !roles.includes(ROLES_LIST.HR)
        ) {
            return res.status(403).json({
                message: "Unauthorized"
            });
        }

        // Month & Year
        let { month, year } = req.query;

        if (!month || !year) {
            const today = new Date();
            month = today.getMonth() + 1;
            year = today.getFullYear();
        }

        month = Number(month);
        year = Number(year);

        if (
            month < 1 ||
            month > 12 ||
            year < 2000
        ) {
            return res.status(400).json({
                message: "Invalid month or year"
            });
        }

        // Calculate latest performance for Employees, Interns & Team Leads
        const employees = await User.find({
            isActive: true,
            $or: [
                {
                    "roles.Employee": {
                        $exists: true
                    }
                },
                {
                    "roles.Intern": {
                        $exists: true
                    }
                },
                {
                    "roles.TeamLead": {
                        $exists: true
                    }
                }
            ]
        }).select("_id");

        await Promise.all(

            employees.map(employee =>
                calculateEmployeePerformance(
                    employee._id,
                    month,
                    year
                )
            )

        );

        // Fetch Updated Performance
        const performances = await Performance.find({
            month,
            year
        })
            .populate(
                "employee",
                "fullname employeeId designation department"
            )
            .sort({
                overallScore: -1
            });

        // Average Score
        const averagePerformance =
            performances.length
                ? Number(
                    (
                        performances.reduce(
                            (sum, performance) =>
                                sum + performance.overallScore,
                            0
                        ) / performances.length
                    ).toFixed(2)
                )
                : 0;

        res.status(200).json({

            month,

            year,

            totalEmployees: performances.length,

            averagePerformance,

            performances

        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getTeamPerformance = async (req, res) => {
    try {

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const roles = Object.values(user.roles);

        if (!roles.includes(ROLES_LIST.TeamLead)) {
            return res.status(403).json({
                message: "Unauthorized"
            });
        }

        let { month, year } = req.query;

        if (!month || !year) {
            const today = new Date();
            month = today.getMonth() + 1;
            year = today.getFullYear();
        }

        month = Number(month);
        year = Number(year);

        if (
            month < 1 ||
            month > 12 ||
            year < 2000
        ) {
            return res.status(400).json({
                message: "Invalid month or year"
            });
        }

        // Find Team Members
        const members = await User.find({
            reportingManager: req.id,
            isActive: true
        }).select("_id");

        if (members.length === 0) {
            return res.status(200).json({
                month,
                year,
                totalMembers: 0,
                teamAveragePerformance: 0,
                teamLeadPerformance: 0,
                performances: []
            });
        }

        // Calculate Team Members' Performance
        await Promise.all(

            members.map(member =>
                calculateEmployeePerformance(
                    member._id,
                    month,
                    year
                )
            )

        );

        // Calculate Team Lead Performance (average of members)
        await calculateEmployeePerformance(
            req.id,
            month,
            year
        );

        const memberIds = members.map(member => member._id);

        // Team Members' Performance
        const performances = await Performance.find({
            employee: {
                $in: memberIds
            },
            month,
            year
        })
            .populate(
                "employee",
                "fullname employeeId designation department"
            )
            .sort({
                overallScore: -1
            });

        // Team Lead Performance
        const teamLeadPerformance = await Performance.findOne({
            employee: req.id,
            month,
            year
        });

        // Team Average
        const teamAveragePerformance =
            performances.length
                ? Number(
                    (
                        performances.reduce(
                            (sum, performance) =>
                                sum + performance.overallScore,
                            0
                        ) / performances.length
                    ).toFixed(2)
                )
                : 0;

        res.status(200).json({

            month,

            year,

            totalMembers: performances.length,

            teamAveragePerformance,

            teamLeadPerformance:
                teamLeadPerformance?.overallScore || 0,

            performances

        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getMyPerformance = async (req, res) => {
    try {

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        let { month, year } = req.query;

        if (!month || !year) {
            const today = new Date();
            month = today.getMonth() + 1;
            year = today.getFullYear();
        }

        month = Number(month);
        year = Number(year);

        if (
            month < 1 ||
            month > 12 ||
            year < 2000
        ) {
            return res.status(400).json({
                message: "Invalid month or year"
            });
        }

        // Always calculate latest performance
        await calculateEmployeePerformance(
            req.id,
            month,
            year
        );

        const performance = await Performance.findOne({

            employee: req.id,

            month,

            year

        }).populate(

            "employee",

            "fullname employeeId designation department"

        );

        if (!performance) {

            return res.status(404).json({
                message: "Performance not found"
            });

        }

        // Overall statistics
        const history = await Performance.find({
            employee: req.id
        });

        const overallAverage =
            history.length
                ? Number(
                    (
                        history.reduce(
                            (sum, p) => sum + p.overallScore,
                            0
                        ) / history.length
                    ).toFixed(2)
                )
                : 0;

        const highestScore =
            history.length
                ? Math.max(
                    ...history.map(p => p.overallScore)
                )
                : 0;

        const lowestScore =
            history.length
                ? Math.min(
                    ...history.map(p => p.overallScore)
                )
                : 0;

        res.status(200).json({

            month,

            year,

            performance,

            statistics: {

                overallAverage,

                highestScore,

                lowestScore,

                totalMonths: history.length

            }

        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getPerformanceHistory = async (req, res) => {
    try {

        const { employeeId } = req.params;

        // Validate Employee ID
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                message: "Invalid Employee ID"
            });
        }

        const performances = await Performance.find({
            employee: employeeId
        })
            .sort({
                year: -1,
                month: -1
            })
            .populate(
                "employee",
                "fullname employeeId"
            );

        if (performances.length === 0) {
            return res.status(404).json({
                message: "No performance history found"
            });
        }

        res.status(200).json(performances);

    } catch (err) {
        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });
    }
};
const getOverallPerformance = async (req, res) => {
    try {

        const { employeeId } = req.params;
        console.log(req.params);
            console.log(employeeId);

        // Validate Employee ID
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                message: "Invalid Employee ID"
            });
        }

        const performances = await Performance.find({
            employee: employeeId
        });

        if (performances.length === 0) {
            return res.status(404).json({
                message: "No performance records found"
            });
        }

        const totalScore = performances.reduce(
            (sum, performance) => sum + performance.overallScore,
            0
        );

        const averageScore = Number(
            (totalScore / performances.length).toFixed(2)
        );

       res.status(200).json({

    employee: {
        fullname: employee.fullname,
        employeeId: employee.employeeId,
        designation: employee.designation
    },

    totalMonths: performances.length,

    overallAverageScore: averageScore,

    highestScore: Math.max(
        ...performances.map(p => p.overallScore)
    ),

    lowestScore: Math.min(
        ...performances.map(p => p.overallScore)
    )

});

    } catch (err) {
        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });
    }
};
const getMonthlyLeaderboard = async (req, res) => {
    try {

        let { month, year } = req.query;

        if (!month || !year) {
            const today = new Date();
            month = today.getMonth() + 1;
            year = today.getFullYear();
        }

        month = Number(month);
        year = Number(year);

        if (
            month < 1 ||
            month > 12 ||
            year < 2000
        ) {
            return res.status(400).json({
                message: "Invalid month or year"
            });
        }

        // ===========================
        // Calculate latest performance
        // ===========================

        const employees = await User.find({
            isActive: true,
            $or: [
                { "roles.Employee": { $exists: true } },
                { "roles.Intern": { $exists: true } },
                { "roles.TeamLead": { $exists: true } }
            ]
        }).select("_id");

        await Promise.all(
            employees.map(employee =>
                calculateEmployeePerformance(
                    employee._id,
                    month,
                    year
                )
            )
        );

        // ===========================
        // Fetch leaderboard
        // ===========================

        const performances = await Performance.find({
            month,
            year
        })
            .populate(
                "employee",
                "fullname employeeId designation department"
            )
            .sort({
                overallScore: -1,
                taskScore: -1,
                deadlineScore: -1,
                attendanceScore: -1,
                contributionScore: -1
            });

        const leaderboard = performances.map((record, index) => ({

            rank: index + 1,

            employee: record.employee,

            attendanceScore: record.attendanceScore,

            taskScore: record.taskScore,

            deadlineScore: record.deadlineScore,

            contributionScore: record.contributionScore,

            overallScore: record.overallScore

        }));

        res.status(200).json({

            month,

            year,

            totalEmployees: leaderboard.length,

            leaderboard

        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getAllTimeLeaderboard = async (req, res) => {

    try {

        const leaderboard = await Performance.aggregate([
            {
                $group: {
                    _id: "$employee",

                    averageScore: {
                        $avg: "$overallScore"
                    },

                    totalMonths: {
                        $sum: 1
                    }
                }
            },
            {
                $sort: {
                    averageScore: -1,
                    totalMonths: -1
                }
            }
        ]);

        await User.populate(leaderboard, {
            path: "_id",
            select: "fullname employeeId email designation"
        });

        if (leaderboard.length === 0) {
            return res.status(404).json({
                message: "No leaderboard data found"
            });
        }

        const formattedLeaderboard = leaderboard.map((employee, index) => ({

            rank: index + 1,

            employee: employee._id,

            averageScore: Number(employee.averageScore.toFixed(2)),

            totalMonths: employee.totalMonths

        }));

        res.status(200).json({

            totalEmployees: formattedLeaderboard.length,

            leaderboard: formattedLeaderboard

        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }

};
const getTaskLeaderboard = async (req, res) => {
    try {

        const leaderboard = await Task.aggregate([
            {
                $match: {
                    status: "Approved",
                    approvedAt: { $ne: null }
                }
            },
            {
                $group: {
                    _id: "$assignedTo",

                    completedTasks: {
                        $sum: 1
                    },

                    averageCompletionTime: {
                        $avg: {
                            $subtract: ["$approvedAt", "$createdAt"]
                        }
                    }
                }
            },
            {
                $sort: {
                    completedTasks: -1,
                    averageCompletionTime: 1
                }
            }
        ]);

        await User.populate(leaderboard, {
            path: "_id",
            select: "fullname employeeId email"
        });

        if (leaderboard.length === 0) {
            return res.status(404).json({
                message: "No task records found"
            });
        }

        const formattedLeaderboard = leaderboard.map((emp, index) => ({

            rank: index + 1,

            employee: emp._id,

            completedTasks: emp.completedTasks,

            averageCompletionHours: Number(
                (emp.averageCompletionTime / (1000 * 60 * 60)).toFixed(2)
            )

        }));

        res.status(200).json(formattedLeaderboard);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getAttendanceLeaderboard = async (req, res) => {

    try {

        const leaderboard = await Attendance.aggregate([

            {
                $group: {
                    _id: "$employee",

                    totalDays: {
                        $sum: 1
                    },

                    presentDays: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        [
                                            "Present",
                                            "Leave"
                                        ]
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },

            {
                $project: {

                    totalDays: 1,

                    presentDays: 1,

                    attendancePercentage: {
                        $multiply: [
                            {
                                $divide: [
                                    "$presentDays",
                                    "$totalDays"
                                ]
                            },
                            100
                        ]
                    }

                }
            },

            {
                $sort: {
                    attendancePercentage: -1,
                    _id: 1
                }
            }

        ]);

        await User.populate(leaderboard, {
            path: "_id",
            select: "fullname employeeId email"
        });

        if (leaderboard.length === 0) {
            return res.status(404).json({
                message: "No attendance records found"
            });
        }

        let previousScore = null;
        let rank = 0;

        const formattedLeaderboard = leaderboard.map((emp, index) => {

            const percentage = Number(emp.attendancePercentage.toFixed(2));

            if (percentage !== previousScore) {
                rank = index + 1;
                previousScore = percentage;
            }

            return {
                rank,
                employee: emp._id,
                attendancePercentage: percentage,
                presentDays: emp.presentDays,
                totalDays: emp.totalDays
            };

        });

        res.status(200).json(formattedLeaderboard);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }

};
module.exports={
    calculatePerformance,
    getPerformance,
    getAllPerformance,
    getTeamPerformance,
    getMyPerformance,
    getPerformanceHistory,
    getOverallPerformance,
    getMonthlyLeaderboard,
    getAllTimeLeaderboard,
    getTaskLeaderboard,
    getAttendanceLeaderboard
}
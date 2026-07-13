const mongoose = require("mongoose");

const Attendance = require("../model/attendnce");
const Task = require("../model/task");
const Performance = require("../model/performance");
const User = require("../model/user");

const ROLES_LIST = require("../config/roles_list");

const calculateEmployeePerformance = async (
    employeeId,
    month,
    year
) => {

    // ==========================
    // Validate Employee ID
    // ==========================

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
        throw new Error("Invalid Employee ID");
    }

    month = Number(month);
    year = Number(year);

    if (
        month < 1 ||
        month > 12 ||
        year < 2000
    ) {
        throw new Error("Invalid month or year");
    }

    // ==========================
    // Check Employee
    // ==========================

    const employee = await User.findById(employeeId);

    if (!employee) {
        throw new Error("Employee not found");
    }

    const roles = Object.values(employee.roles);

    const isEmployee = roles.includes(ROLES_LIST.Employee);
    const isIntern = roles.includes(ROLES_LIST.Intern);
    const isTeamLead = roles.includes(ROLES_LIST.TeamLead);

   if (!isEmployee && !isIntern && !isTeamLead) {
    return null;
}

    // ==========================
    // TEAM LEAD PERFORMANCE
    // ==========================

    if (isTeamLead) {

        const teamMembers = await User.find({
    reportingManager: employeeId,
    isActive: true
}).select("_id");

if (teamMembers.length === 0) {

    return await Performance.findOneAndUpdate(

        {
            employee: employeeId,
            month,
            year
        },

        {
            attendanceScore: 0,
            taskScore: 0,
            deadlineScore: 0,
            contributionScore: 0,
            overallScore: 0
        },

        {
            new: true,
            upsert: true
        }

    );

}

        const teamIds = teamMembers.map(member => member._id);

        const averagePerformance = await Performance.aggregate([

            {
                $match: {
                    employee: { $in: teamIds },
                    month,
                    year
                }
            },

            {
                $group: {
                    _id: null,

                    attendanceScore: {
                        $avg: "$attendanceScore"
                    },

                    taskScore: {
                        $avg: "$taskScore"
                    },

                    deadlineScore: {
                        $avg: "$deadlineScore"
                    },

                    contributionScore: {
                        $avg: "$contributionScore"
                    },

                    overallScore: {
                        $avg: "$overallScore"
                    }
                }
            }

        ]);

       if (averagePerformance.length === 0) {

    return await Performance.findOneAndUpdate(

        {
            employee: employeeId,
            month,
            year
        },

        {
            attendanceScore: 0,
            taskScore: 0,
            deadlineScore: 0,
            contributionScore: 0,
            overallScore: 0
        },

        {
            new: true,
            upsert: true
        }

    );

}

        const avg = averagePerformance[0];

        const performance = await Performance.findOneAndUpdate(

            {
                employee: employeeId,
                month,
                year
            },

            {

                attendanceScore: Number(avg.attendanceScore.toFixed(2)),

                taskScore: Number(avg.taskScore.toFixed(2)),

                deadlineScore: Number(avg.deadlineScore.toFixed(2)),

                contributionScore: Number(avg.contributionScore.toFixed(2)),

                overallScore: Number(avg.overallScore.toFixed(2))

            },

            {
                new: true,
                upsert: true
            }

        );

        return performance;

    }

    // ==========================
    // DATE RANGE
    // ==========================

    const startDate = new Date(year, month - 1, 1);

    const endDate = new Date(year, month, 0);

    endDate.setHours(23, 59, 59, 999);

    // ==========================
    // FETCH DATA
    // ==========================

    const [

        totalAttendanceDays,

        productiveDays,

        assignedTasks,

        approvedTasks,

        completedTasks,

        totalApprovedTasks

    ] = await Promise.all([

        Attendance.countDocuments({

            employee: employeeId,

            date: {
                $gte: startDate,
                $lte: endDate
            }

        }),

        Attendance.countDocuments({

            employee: employeeId,

            status: {
                $in: [
                    "Present",
                    "Late",
                    "Leave"
                ]
            },

            date: {
                $gte: startDate,
                $lte: endDate
            }

        }),

        Task.countDocuments({

            assignedTo: employeeId,

            createdAt: {
                $gte: startDate,
                $lte: endDate
            }

        }),

        Task.countDocuments({

            assignedTo: employeeId,

            status: "Approved",

            approvedAt: {
                $gte: startDate,
                $lte: endDate
            }

        }),

        Task.find({

            assignedTo: employeeId,

            status: "Approved",

            approvedAt: {
                $gte: startDate,
                $lte: endDate
            }

        }),

        Task.countDocuments({

            status: "Approved",

            approvedAt: {
                $gte: startDate,
                $lte: endDate
            }

        })

    ]);

    // ==========================
    // ATTENDANCE SCORE (30)
    // ==========================

    let attendanceScore =
        totalAttendanceDays > 0
            ? (productiveDays / totalAttendanceDays) * 30
            : 0;

    // ==========================
    // TASK SCORE (40)
    // ==========================

    let taskScore =
        assignedTasks > 0
            ? (approvedTasks / assignedTasks) * 40
            : 0;

    // ==========================
    // DEADLINE SCORE (20)
    // ==========================

    const onTimeTasks = completedTasks.filter(task =>
        task.approvedAt &&
        task.deadline &&
        task.approvedAt <= task.deadline
    ).length;

    let deadlineScore =
        completedTasks.length > 0
            ? (onTimeTasks / completedTasks.length) * 20
            : 0;

    // ==========================
    // CONTRIBUTION SCORE (10)
    // ==========================

    let contributionScore =
        totalApprovedTasks > 0
            ? (approvedTasks / totalApprovedTasks) * 10
            : 0;

    attendanceScore = Number(attendanceScore.toFixed(2));
    taskScore = Number(taskScore.toFixed(2));
    deadlineScore = Number(deadlineScore.toFixed(2));
    contributionScore = Number(contributionScore.toFixed(2));

    const overallScore = Number(

        (
            attendanceScore +
            taskScore +
            deadlineScore +
            contributionScore
        ).toFixed(2)

    );

    // ==========================
    // SAVE
    // ==========================

    const performance = await Performance.findOneAndUpdate(

        {
            employee: employeeId,
            month,
            year
        },

        {
            attendanceScore,
            taskScore,
            deadlineScore,
            contributionScore,
            overallScore
        },

        {
            new: true,
            upsert: true,
            runValidators: true
        }

    );

    return performance;

};

module.exports = calculateEmployeePerformance;
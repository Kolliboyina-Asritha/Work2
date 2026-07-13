const User = require('../model/user');
const Attendance = require('../model/attendnce');
const Task = require('../model/task');
const Project = require('../model/project');
const Leave = require('../model/leave');
const Performance = require('../model/performance');
const ROLES_LIST=require('../config/roles_list');
const Milestone=require('../model/milestone');
const mongoose=require('mongoose');
const calculateEmployeePerformance=require('../utils/calculatePerformance');
const getDashboard = async (req, res) => {
    try {
        const user = await User.findById(req.id);
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        const roles = Object.values(user.roles);
        if (roles.includes(ROLES_LIST.SuperAdmin)) {
            return getSuperAdminDashboard(req, res);
        }
        if (roles.includes(ROLES_LIST.HR)) {
            return getHRDashboard(req, res);
        }
        if (roles.includes(ROLES_LIST.TeamLead)) {
            return getTeamLeadDashboard(req, res);
        }
        if (roles.includes(ROLES_LIST.Employee)) {
            return getEmployeeDashboard(req, res);
        }
        if (roles.includes(ROLES_LIST.Intern)) {
            return getEmployeeDashboard(req, res);
        }
        return res.status(403).json({
            message: "Unauthorized"
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server Error"
        });
    }
};
const getSuperAdminDashboard = async (req, res) => {
    try {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(today.getDate() - 6);
         const employees = await User.find({
                isActive: true
            }).select("_id");
            const currentMonth = today.getMonth() + 1;
const currentYear = today.getFullYear();
            await Promise.all(

                employees.map(emp =>
                    calculateEmployeePerformance(
                        emp._id,
                        currentMonth,
                        currentYear
                    )
                )

            );

        const [
            totalActiveEmployees,
            activeProjects,
            completedProjects,
            performance,
            totalPresent,
            completedToday,
            assignedToday,

            // Overall Task Status
            completedTasks,
            pendingTasks,
            inProgressTasks,
            underReviewTasks,

            attendanceTrend,
            performanceTrend

        ] = await Promise.all([

            // Total Active Employees
            User.countDocuments({
                isActive: true
            }),

            // Active Projects
            Project.countDocuments({
                status: { $in: ["Active", "In Progress"] }
            }),

            // Completed Projects
            Project.countDocuments({
                status: "Completed"
            }),

            // Average Performance
            Performance.aggregate([
                {
                    $group: {
                        _id: null,
                        average: {
                            $avg: "$overallScore"
                        }
                    }
                }
            ]),

            // Today's Present Employees
           // Today's Present Employees
Attendance.countDocuments({
    date: {
        $gte: today,
        $lt: tomorrow
    },
    status: {
        $in: ["Present", "Late"]
    }
}),
            // Tasks Completed Today
            Task.countDocuments({
                status: "Approved",
                approvedAt: {
                    $gte: today,
                    $lt: tomorrow
                }
            }),

            // Total Tasks
Task.countDocuments({
    status: {
        $in: [
            "Pending",
            "In Progress",
            "Submitted",
            "Changes Requested",
            "Approved"
        ]
    }
}),

            // Overall Completed Tasks
            Task.countDocuments({
                status: "Approved"
            }),

            // Overall Pending Tasks
            Task.countDocuments({
                status: "Pending"
            }),

            // Overall In Progress Tasks
            Task.countDocuments({
                status: "In Progress"
            }),

            // Overall Under Review Tasks
            Task.countDocuments({
                status: "Under Review"
            }),

            // Attendance Trend
          Attendance.aggregate([
    {
        $match: {
            date: {
                $gte: sevenDaysAgo
            }
        }
    },
    {
        $group: {
            _id: {
                $dateToString: {
                    format: "%Y-%m-%d",
                    date: "$date"
                }
            },

            // Treat Late as Present
            present: {
                $sum: {
                    $cond: [
                        {
                            $in: [
                                "$status",
                                ["Present", "Late"]
                            ]
                        },
                        1,
                        0
                    ]
                }
            },

            // Keep Late as separate metric if you display it
            late: {
                $sum: {
                    $cond: [
                        {
                            $eq: [
                                "$status",
                                "Late"
                            ]
                        },
                        1,
                        0
                    ]
                }
            },

            absent: {
                $sum: {
                    $cond: [
                        {
                            $eq: [
                                "$status",
                                "Absent"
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
        $sort: {
            _id: 1
        }
    }
]),

            // Performance Trend
            Performance.aggregate([
                {
                    $group: {
                        _id: {
                            year: "$year",
                            month: "$month"
                        },
                        averagePerformance: {
                            $avg: "$overallScore"
                        }
                    }
                },
                {
                    $sort: {
                        "_id.year": 1,
                        "_id.month": 1
                    }
                }
            ])

        ]);
        console.log("completedToday:", completedToday);
        console.log("assignedToday:", assignedToday);
        console.log("today:", today);
        console.log("tomorrow:", tomorrow);


        const averagePerformance =
            performance.length
                ? Number(performance[0].average.toFixed(2))
                : 0;

        const todayAttendancePercentage =
            totalActiveEmployees
                ? Number(((totalPresent / totalActiveEmployees) * 100).toFixed(2))
                : 0;

        const todayTaskCompletionPercentage =
            assignedToday
                ? Number(((completedToday / assignedToday) * 100).toFixed(2))
                : 0;

        const taskStatus = [
            {
                name: "Completed",
                value: completedTasks
            },
            {
                name: "Pending",
                value: pendingTasks
            },
            {
                name: "In Progress",
                value: inProgressTasks
            },
            {
                name: "Under Review",
                value: underReviewTasks
            }
        ];

        res.status(200).json({

            cards: {

                totalActiveEmployees,

                activeProjects,

                completedProjects,

                averagePerformance,

                todayAttendancePercentage,

                todayTaskCompletionPercentage

            },

            charts: {

                attendanceTrend,

                taskStatus,

                performanceTrend

            }

        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getHRDashboard = async (req, res) => {

    try {

        const today = new Date();
        today.setHours(0,0,0,0);


        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate()+1);


        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(today.getDate()-6);


        const currentMonth = today.getMonth()+1;
        const currentYear = today.getFullYear();



        const employees = await User.find({

            isActive:true

        }).select("_id");



        await Promise.all(

            employees.map(emp =>

                calculateEmployeePerformance(

                    emp._id,

                    currentMonth,

                    currentYear

                )

            )

        );



        const [

            totalActiveEmployees,

            totalPresent,

            pendingLeaveRequests,

            employeesOnLeaveToday,

            performance,

            completedToday,
              totalAssignedTasks,

            approvedLeaves,

            rejectedLeaves,

            attendanceTrend,

            performanceTrend


        ] = await Promise.all([



            // Total Employees

            User.countDocuments({

                isActive:true

            }),



            // Today's Attendance
            // Present + Late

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



            // Pending Leaves

            Leave.countDocuments({

                status:"Pending"

            }),




            // Employees on Leave Today

            Leave.countDocuments({

                status:"Approved",

                fromDate:{

                    $lte:today

                },

                toDate:{

                    $gte:today

                }

            }),




            // Average Performance

            Performance.aggregate([

                {

                    $group:{

                        _id:null,

                        averagePerformance:{

                            $avg:"$overallScore"

                        }

                    }

                }

            ]),




            // Completed Tasks Today

            Task.countDocuments({

                status:"Approved",

                approvedAt:{

                    $gte:today,

                    $lt:tomorrow

                }

            }),




            // Tasks Due Today

            // Total Assigned Tasks

Task.countDocuments(),



            // Approved Leaves

            Leave.countDocuments({

                status:"Approved"

            }),




            // Rejected Leaves

            Leave.countDocuments({

                status:"Rejected"

            }),




            // Attendance Trend

            Attendance.aggregate([

                {

                    $match:{

                        date:{

                            $gte:sevenDaysAgo

                        }

                    }

                },


                {

                    $group:{

                        _id:{

                            $dateToString:{

                                format:"%Y-%m-%d",

                                date:"$date"

                            }

                        },


                        present:{

                            $sum:{

                                $cond:[

                                    {

                                        $in:[

                                            "$status",

                                            [

                                                "Present",

                                                "Late"

                                            ]

                                        ]

                                    },

                                    1,

                                    0

                                ]

                            }

                        },


                        late:{

                            $sum:{

                                $cond:[

                                    {

                                        $eq:[

                                            "$status",

                                            "Late"

                                        ]

                                    },

                                    1,

                                    0

                                ]

                            }

                        },


                        absent:{

                            $sum:{

                                $cond:[

                                    {

                                        $eq:[

                                            "$status",

                                            "Absent"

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

                    $sort:{

                        _id:1

                    }

                }

            ]),





            // Performance Trend

            Performance.aggregate([

                {

                    $group:{

                        _id:{

                            year:"$year",

                            month:"$month"

                        },

                        averagePerformance:{

                            $avg:"$overallScore"

                        }

                    }

                },


                {

                    $sort:{

                        "_id.year":1,

                        "_id.month":1

                    }

                }

            ])


        ]);





        const averagePerformance =

            performance.length

            ?

            Number(

                performance[0]
                .averagePerformance
                .toFixed(2)

            )

            :

            0;




        const todayAttendancePercentage =

            totalActiveEmployees

            ?

            Number(

                (

                    (totalPresent /
                    totalActiveEmployees)

                    *100

                ).toFixed(2)

            )

            :

            0;




        const todayTaskCompletionPercentage =

    totalAssignedTasks

    ?

    Number(

        (

            (completedToday /
            totalAssignedTasks)

            *100

        ).toFixed(2)

    )

    :

    0;




        const leaveStatus = [

            {

                name:"Pending",

                value:pendingLeaveRequests

            },


            {

                name:"Approved",

                value:approvedLeaves

            },


            {

                name:"Rejected",

                value:rejectedLeaves

            }

        ];





        res.status(200).json({



            cards:{


                totalActiveEmployees,


                todayAttendancePercentage,


                pendingLeaveRequests,


                employeesOnLeaveToday,


                averagePerformance,


                todayTaskCompletionPercentage


            },



            charts:{


                attendanceTrend,


                leaveStatus,


                performanceTrend


            }



        });


    }


    catch(err){


        console.error(err);


        res.status(500).json({

            message:"Server Error"

        });


    }


};
const getTeamLeadDashboard = async (req, res) => {

    try {

        const teamLeadId = req.id;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();


        // Team Members

        const teamMembers = await User.find({

            reportingManager: teamLeadId,

            isActive: true

        }).select("_id");


        const teamIds = teamMembers.map(
            member => member._id
        );


        // Projects

        const projects = await Project.find({

            teamLead: teamLeadId

        }).select("_id");


        const projectIds = projects.map(
            project => project._id
        );



        if (teamIds.length === 0) {

            return res.status(200).json({

                cards: {

                    totalTeamMembers: 0,

                    assignedProjects: 0,

                    completedProjects: 0,

                    pendingTasks: 0,

                    completedTasks: 0,

                    teamAttendancePercentage: 0,

                    teamPerformance: 0

                },


                charts: {

                    milestoneJourney: []

                }

            });

        }



        await Promise.all(

            teamIds.map(id =>

                calculateEmployeePerformance(

                    id,

                    currentMonth,

                    currentYear

                )

            )

        );



        const [

            assignedProjects,

            completedProjects,

            pendingTasks,

            completedTasks,

            attendedToday,

            performance,

            milestoneAggregation


        ] = await Promise.all([



            // Assigned Projects

            Project.countDocuments({

                teamLead: teamLeadId

            }),



            // Completed Projects

            Project.countDocuments({

                teamLead: teamLeadId,

                status:"Completed"

            }),



            // Pending Tasks

            Task.countDocuments({

                assignedTo:{
                    $in:teamIds
                },

                status:{
                    $in:[
                        "Pending",
                        "In Progress",
                        "Under Review"
                    ]
                }

            }),



            // Completed Tasks

            Task.countDocuments({

                assignedTo:{
                    $in:teamIds
                },

                status:"Approved"

            }),




            // Today's Attendance
            // Present + Late

            Attendance.countDocuments({

                employee:{
                    $in:teamIds
                },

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




            // Team Performance

            Performance.aggregate([

                {

                    $match:{

                        employee:{
                            $in:teamIds
                        },

                        month:currentMonth,

                        year:currentYear

                    }

                },


                {

                    $group:{

                        _id:null,

                        averagePerformance:{
                            $avg:"$overallScore"
                        }

                    }

                }

            ]),




            // Milestone Chart

            Milestone.aggregate([


                {

                    $match:{

                        project:{
                            $in:projectIds
                        }

                    }

                },


                {

                    $lookup:{

                        from:"projects",

                        localField:"project",

                        foreignField:"_id",

                        as:"project"

                    }

                },


                {

                    $unwind:"$project"

                },


                {

                    $group:{

                        _id:{

                            projectId:"$project._id",

                            projectName:"$project.name",

                            status:"$status"

                        },


                        count:{
                            $sum:1
                        }

                    }

                },


                {

                    $sort:{

                        "_id.projectName":1

                    }

                }


            ])


        ]);




        const teamAttendancePercentage =

            teamIds.length

                ? Number(
                    (
                        (attendedToday / teamIds.length)
                        * 100
                    ).toFixed(2)
                )

                : 0;



        const teamPerformance =

            performance.length

                ? Number(
                    performance[0]
                    .averagePerformance
                    .toFixed(2)
                )

                : 0;




        const projectCharts = {};



        milestoneAggregation.forEach(item=>{


            const projectName =
                item._id.projectName;



            if(!projectCharts[projectName]){


                projectCharts[projectName]={

                    projectName,


                    data:[

                        {
                            name:"Completed",
                            value:0
                        },

                        {
                            name:"In Progress",
                            value:0
                        },

                        {
                            name:"Pending",
                            value:0
                        },

                        {
                            name:"Under Review",
                            value:0
                        }

                    ]

                };

            }



            const status =
                projectCharts[projectName]
                .data
                .find(
                    s=>s.name === item._id.status
                );



            if(status){

                status.value=item.count;

            }


        });





        res.status(200).json({


            cards:{


                totalTeamMembers:teamIds.length,


                assignedProjects,


                completedProjects,


                pendingTasks,


                completedTasks,


                teamAttendancePercentage,


                teamPerformance


            },



            charts:{


                milestoneJourney:
                    Object.values(projectCharts)


            }


        });



    }

    catch(err){


        console.error(err);


        res.status(500).json({

            message:"Server Error"

        });


    }

};



const getEmployeeDashboard = async (req, res) => {
    try {

        const employeeObjectId = new mongoose.Types.ObjectId(req.id);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(today.getDate() - 6);

        const currentMonth = today.getMonth() + 1;
        const currentYear = today.getFullYear();


        await calculateEmployeePerformance(
            employeeObjectId,
            currentMonth,
            currentYear
        );


        const [

            totalTasks,

            completedTasks,

            pendingTasks,

            todayAttendance,

            attendanceRecords,

            performance,

            leavesTaken


        ] = await Promise.all([


            Task.countDocuments({
                assignedTo: employeeObjectId
            }),


            Task.countDocuments({
                assignedTo: employeeObjectId,
                status:"Approved"
            }),


            Task.countDocuments({
                assignedTo: employeeObjectId,
                status:{
                    $in:[
                        "Pending",
                        "In Progress",
                        "Under Review"
                    ]
                }
            }),


            Attendance.findOne({

                employee: employeeObjectId,

                date:{
                    $gte:today,
                    $lt:tomorrow
                }

            }),


            Attendance.countDocuments({

                employee: employeeObjectId,

                date:{
                    $gte:sevenDaysAgo
                }

            }),


            Performance.findOne({

                employee: employeeObjectId,

                month:currentMonth,

                year:currentYear

            }),


            Leave.countDocuments({

                employee:employeeObjectId,

                status:"Approved"

            })


        ]);



        let attendanceStatus = "Absent";


        if(todayAttendance){

            attendanceStatus = todayAttendance.status;

        }
        else{

            const leave = await Leave.findOne({

                employee:employeeObjectId,

                status:"Approved",

                fromDate:{
                    $lte:today
                },

                toDate:{
                    $gte:today
                }

            });


            if(leave){

                attendanceStatus = "Leave";

            }

        }



        const statuses = [
            "Pending",
            "In Progress",
            "Under Review",
            "Approved"
        ];


        const rawStatus = await Task.aggregate([

            {
                $match:{
                    assignedTo:employeeObjectId
                }
            },

            {
                $group:{
                    _id:"$status",
                    value:{
                        $sum:1
                    }
                }
            }

        ]);


        const map={};


        rawStatus.forEach(item=>{

            map[item._id]=item.value;

        });



        const taskStatus = statuses.map(status=>({

            name:status,

            value:map[status] || 0

        }));




        const weeklyTasks = await Task.aggregate([

            {
                $match:{

                    assignedTo:employeeObjectId,

                    createdAt:{
                        $gte:new Date(
                            Date.now() -
                            7*24*60*60*1000
                        )
                    }

                }
            },


            {
                $group:{

                    _id:{
                        $dateToString:{
                            format:"%Y-%m-%d",
                            date:"$createdAt"
                        }
                    },

                    tasks:{
                        $sum:1
                    }

                }
            },


            {
                $sort:{
                    _id:1
                }
            }

        ]);



        res.status(200).json({

            cards:{

                totalTasks,

                completedTasks,

                pendingTasks,


                attendanceToday: attendanceStatus,


                attendanceRecords,


                performance:
                    performance?.overallScore || 0,


                leavesTaken

            },


            charts:{

                taskStatus,

                weeklyTasks

            }

        });


    }
    catch(err){

        console.error(err);

        res.status(500).json({

            message:"Server Error"

        });

    }
};

module.exports={
    getDashboard,
    getSuperAdminDashboard,
    getHRDashboard,
    getTeamLeadDashboard,
    getEmployeeDashboard
}

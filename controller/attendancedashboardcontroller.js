const Attendance = require("../model/attendnce");
const User = require("../model/user");

const Leave = require("../model/leave");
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
const getEmployeeAttendanceDashboard = async (req, res) => {
    try {

        const employeeId = req.id;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const month = today.getMonth();
        const year = today.getFullYear();

        const monthStart = new Date(year, month, 1);

        const monthEnd = new Date(year, month + 1, 0);
        monthEnd.setHours(23, 59, 59, 999);

        // ===========================
        // Monthly Attendance (for table)
        // ===========================

        const attendance = await Attendance.find({
            employee: employeeId,
            date: {
                $gte: monthStart,
                $lte: monthEnd
            }
        }).sort({ date: -1 });

        // ===========================
        // Today's Attendance
        // ===========================

        const todayAttendance = await Attendance.findOne({
            employee: employeeId,
            date: {
                $gte: today,
                $lt: tomorrow
            }
        });

        // ===========================
        // Dashboard Counts
        // ===========================

        const presentDays = await Attendance.countDocuments({
            employee: employeeId,
            status: { $in: ["Present", "Late"] },
            date: {
                $gte: monthStart,
                $lte: monthEnd
            }
        });

        const lateDays = await Attendance.countDocuments({
            employee: employeeId,
            status: "Late",
            date: {
                $gte: monthStart,
                $lte: monthEnd
            }
        });

      const approvedLeaves = await Leave.find({

    employee: employeeId,

    status:"Approved",

    fromDate:{
        $lte:monthEnd
    },

    toDate:{
        $gte:monthStart
    }

});


const leaveDays = getLeaveDays(
    approvedLeaves,
    monthStart,
    monthEnd
);
        const absentDays = await Attendance.countDocuments({
            employee: employeeId,
            status: "Absent",
            date: {
                $gte: monthStart,
                $lte: monthEnd
            }
        });

        // ===========================
        // Average Working Hours
        // ===========================

        const workedAttendance = attendance.filter(
            record => record.totalHours > 0
        );

        const totalHours = workedAttendance.reduce(
            (sum, record) => sum + record.totalHours,
            0
        );

        const averageWorkingHours = workedAttendance.length
            ? Number((totalHours / workedAttendance.length).toFixed(2))
            : 0;

        // ===========================
        // Attendance Percentage
        // ===========================

        const totalDays =
            presentDays +
            leaveDays +
            absentDays;

        const attendancePercentage =
            totalDays
                ? Math.round((presentDays / totalDays) * 100)
                : 0;

        return res.json({

            cards: {

                attendancePercentage,

                presentDays,

                lateDays,

                absentDays,

                leaveDays,

                averageWorkingHours,

                todayStatus:
                    todayAttendance?.status || "Absent"

            },

            buttons: {

                checkedIn: !!todayAttendance?.checkIn,

                checkedOut: !!todayAttendance?.checkOut

            },

            table: attendance.map(record => ({

                _id: record._id,

                date: record.date,

                checkIn: record.checkIn,

                checkOut: record.checkOut,

                totalHours: Number(
                    (record.totalHours || 0).toFixed(2)
                ),

                status: record.status

            }))

        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }
};
const getTeamLeadAttendanceDashboard = async (req, res) => {

    try {

        const teamLeadId = req.id;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const monthStart = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        const monthEnd = new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0
        );

        monthEnd.setHours(23, 59, 59, 999);

        // ============================================
        // MY ATTENDANCE
        // ============================================

        const attendance = await Attendance.find({
            employee: teamLeadId,
            date: {
                $gte: monthStart,
                $lte: monthEnd
            }
        }).sort({ date: -1 });

        const todayAttendance = await Attendance.findOne({
            employee: teamLeadId,
            date: {
                $gte: today,
                $lt: tomorrow
            }
        });

        const presentDays = attendance.filter(
            item =>
                item.status === "Present" ||
                item.status === "Late"
        ).length;

        const lateDays = attendance.filter(
            item => item.status === "Late"
        ).length;

        const leaveDays = attendance.filter(
            item => item.status === "Leave"
        ).length;

        const absentDays = attendance.filter(
            item => item.status === "Absent"
        ).length;

        const workedAttendance = attendance.filter(
            item => item.totalHours > 0
        );

        const totalHours = workedAttendance.reduce(
            (sum, item) => sum + item.totalHours,
            0
        );

        const averageWorkingHours =
            workedAttendance.length
                ? Number(
                    (
                        totalHours /
                        workedAttendance.length
                    ).toFixed(2)
                )
                : 0;

        const totalDays =
            presentDays +
            leaveDays +
            absentDays;

        const attendancePercentage =
            totalDays
                ? Math.round(
                    (presentDays / totalDays) * 100
                )
                : 0;

        // ============================================
        // TEAM MEMBERS
        // ============================================

        const members = await User.find({
            reportingManager: teamLeadId,
            isActive: true
        });

        const teamAttendance = [];

        for (const emp of members) {

            const records = await Attendance.find({
                employee: emp._id,
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            });

            const todayRecord = await Attendance.findOne({
                employee: emp._id,
                date: {
                    $gte: today,
                    $lt: tomorrow
                }
            });

            const presentDays = records.filter(
                item =>
                    item.status === "Present" ||
                    item.status === "Late"
            ).length;

            const lateDays = records.filter(
                item => item.status === "Late"
            ).length;

         const approvedLeaves = await Leave.find({

    employee: teamLeadId,

    status:"Approved",

    fromDate:{
        $lte:monthEnd
    },

    toDate:{
        $gte:monthStart
    }

});


const leaveDays = getLeaveDays(
    approvedLeaves,
    monthStart,
    monthEnd
);

            const absentDays = records.filter(
                item => item.status === "Absent"
            ).length;

            const workedAttendance = records.filter(
                item => item.totalHours > 0
            );

            const totalHours = workedAttendance.reduce(
                (sum, item) => sum + item.totalHours,
                0
            );

            const averageWorkingHours =
                workedAttendance.length
                    ? Number(
                        (
                            totalHours /
                            workedAttendance.length
                        ).toFixed(2)
                    )
                    : 0;

            teamAttendance.push({

                employeeId: emp.employeeId,

                fullname: emp.fullname,

                designation: emp.designation,

                department: emp.department,

                presentDays,

                lateDays,

                absentDays,

                leaveDays,

                averageWorkingHours,

                todayStatus:
                    todayRecord?.status || "Absent"

            });

        }

        return res.json({

            cards: {

                attendancePercentage,

                presentDays,

                lateDays,

                absentDays,

                leaveDays,

                averageWorkingHours,

                todayStatus:
                    todayAttendance?.status || "Absent"

            },

            buttons: {

                checkedIn: !!todayAttendance?.checkIn,

                checkedOut: !!todayAttendance?.checkOut

            },

            teamAttendance

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }

};
const getHRAttendanceDashboard = async (req, res) => {

    try {

        const hrId = req.id;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const monthStart = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        const monthEnd = new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0
        );

        monthEnd.setHours(23, 59, 59, 999);

        // ============================================
        // HR ATTENDANCE
        // ============================================

        const myAttendance = await Attendance.find({
            employee: hrId,
            date: {
                $gte: monthStart,
                $lte: monthEnd
            }
        }).sort({ date: -1 });

        const todayAttendance = await Attendance.findOne({
            employee: hrId,
            date: {
                $gte: today,
                $lt: tomorrow
            }
        });

        const presentDays = myAttendance.filter(
            item =>
                item.status === "Present" ||
                item.status === "Late"
        ).length;

        const lateDays = myAttendance.filter(
            item => item.status === "Late"
        ).length;

       const approvedLeaves = await Leave.find({

    employee: hrId,

    status:"Approved",

    fromDate:{
        $lte: monthEnd
    },

    toDate:{
        $gte: monthStart
    }

});

const leaveDays = getLeaveDays(
    approvedLeaves,
    monthStart,
    monthEnd
);
        const absentDays = myAttendance.filter(
            item => item.status === "Absent"
        ).length;

        const workedAttendance = myAttendance.filter(
            item => item.totalHours > 0
        );

        const totalHours = workedAttendance.reduce(
            (sum, item) => sum + item.totalHours,
            0
        );

        const averageWorkingHours =
            workedAttendance.length
                ? Number(
                    (
                        totalHours /
                        workedAttendance.length
                    ).toFixed(2)
                )
                : 0;

        const totalDays =
            presentDays +
            leaveDays +
            absentDays;

        const attendancePercentage =
            totalDays
                ? Math.round(
                    (presentDays / totalDays) * 100
                )
                : 0;

        // ============================================
        // COMPANY EMPLOYEES
        // ============================================

        const employees = await User.find({
            isActive: true,
            $or: [
                { "roles.Employee": { $exists: true } },
                { "roles.Intern": { $exists: true } },
                { "roles.TeamLead": { $exists: true } }
            ]
        });

        const employeeAttendance = [];

        for (const emp of employees) {

            const records = await Attendance.find({
                employee: emp._id,
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            });

            const todayRecord = await Attendance.findOne({
                employee: emp._id,
                date: {
                    $gte: today,
                    $lt: tomorrow
                }
            });

            const presentDays = records.filter(
                item =>
                    item.status === "Present" ||
                    item.status === "Late"
            ).length;

            const lateDays = records.filter(
                item => item.status === "Late"
            ).length;

       const approvedLeaves = await Leave.find({

    employee: emp._id,

    status:"Approved",

    fromDate:{
        $lte: monthEnd
    },

    toDate:{
        $gte: monthStart
    }

});

const leaveDays = getLeaveDays(
    approvedLeaves,
    monthStart,
    monthEnd
);

            const absentDays = records.filter(
                item => item.status === "Absent"
            ).length;

            const workedAttendance = records.filter(
                item => item.totalHours > 0
            );

            const totalHours = workedAttendance.reduce(
                (sum, item) => sum + item.totalHours,
                0
            );

            const averageWorkingHours =
                workedAttendance.length
                    ? Number(
                        (
                            totalHours /
                            workedAttendance.length
                        ).toFixed(2)
                    )
                    : 0;

            employeeAttendance.push({

                employeeId: emp.employeeId,

                fullname: emp.fullname,

                designation: emp.designation,

                department: emp.department,

                presentDays,

                lateDays,

                absentDays,

                leaveDays,

                averageWorkingHours,

                todayStatus:
                    todayRecord?.status || "Absent"

            });

        }

        return res.json({

            cards: {

                attendancePercentage,

                presentDays,

                lateDays,

                absentDays,

                leaveDays,

                averageWorkingHours,

                todayStatus:
                    todayAttendance?.status || "Absent"

            },

            buttons: {

                checkedIn: !!todayAttendance?.checkIn,

                checkedOut: !!todayAttendance?.checkOut

            },

            employeeAttendance

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }

};
const getSuperAdminAttendanceDashboard = async (req, res) => {

    try {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const monthStart = new Date(
            today.getFullYear(),
            today.getMonth(),
            1
        );

        const monthEnd = new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0
        );

        monthEnd.setHours(23, 59, 59, 999);

        // ============================================
        // ALL ACTIVE USERS
        // ============================================

        const employees = await User.find({
            isActive: true,
            $or: [
                { "roles.Employee": { $exists: true } },
                { "roles.Intern": { $exists: true } },
                { "roles.TeamLead": { $exists: true } },
                { "roles.HR": { $exists: true } }
            ]
        });

        let presentToday = 0;
        let lateToday = 0;
        let leaveToday = 0;
        let absentToday = 0;

        const employeeTable = [];

        for (const emp of employees) {

            const monthAttendance = await Attendance.find({
                employee: emp._id,
                date: {
                    $gte: monthStart,
                    $lte: monthEnd
                }
            }).sort({ date: -1 });

            const todayAttendance = await Attendance.findOne({
                employee: emp._id,
                date: {
                    $gte: today,
                    $lt: tomorrow
                }
            });

            // ============================================
            // Monthly Counts
            // ============================================

            const presentDays = monthAttendance.filter(
                item =>
                    item.status === "Present" ||
                    item.status === "Late"
            ).length;

            const lateDays = monthAttendance.filter(
                item => item.status === "Late"
            ).length;

const approvedLeaves = await Leave.find({

    employee: emp._id,

    status:"Approved",

    fromDate:{
        $lte: monthEnd
    },

    toDate:{
        $gte: monthStart
    }

});


const leaveDays = getLeaveDays(
    approvedLeaves,
    monthStart,
    monthEnd
);
            const absentDays = monthAttendance.filter(
                item => item.status === "Absent"
            ).length;

            // ============================================
            // Average Working Hours
            // ============================================

            const workedAttendance = monthAttendance.filter(
                item => item.totalHours > 0
            );

            const totalHours = workedAttendance.reduce(
                (sum, item) => sum + item.totalHours,
                0
            );

            const averageWorkingHours =
                workedAttendance.length
                    ? Number(
                        (
                            totalHours /
                            workedAttendance.length
                        ).toFixed(2)
                    )
                    : 0;

            // ============================================
            // Today's Summary
            // ============================================

            const todayStatus =
                todayAttendance?.status || "Absent";

            if (todayStatus === "Present") {

                presentToday++;

            }
            else if (todayStatus === "Late") {
                presentToday++;
                lateToday++;

            }
            else if (todayStatus === "Leave") {

                leaveToday++;

            }
            else {

                absentToday++;

            }

            employeeTable.push({

                employeeId: emp.employeeId,

                fullname: emp.fullname,

                designation: emp.designation,

                department: emp.department,

                presentDays,

                lateDays,

                absentDays,

                leaveDays,

                averageWorkingHours,

                todayStatus

            });

        }

        return res.json({

            cards: {

                totalEmployees: employees.length,

                presentToday,

                lateToday,

                leaveToday,

                absentToday

            },

            employeeTable

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }

};
module.exports={
    getEmployeeAttendanceDashboard,
    getTeamLeadAttendanceDashboard,
    getHRAttendanceDashboard,
    getSuperAdminAttendanceDashboard
    
}
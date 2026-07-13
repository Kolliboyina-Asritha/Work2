const Attendance = require("../model/attendnce");

const calculateAttendanceStats = async (employeeId) => {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const records = await Attendance.find({
        employee: employeeId,
        date: {
            $gte: startOfMonth,
            $lte: today
        }
    });

    let presentDays = 0;
    let lateDays = 0;
    let leaveDays = 0;
    let totalHours = 0;

    records.forEach(record => {

        if (record.status === "Present")
            presentDays++;

        if (record.status === "Late")
            lateDays++;

        if (record.status === "Leave")
            leaveDays++;

        totalHours += record.totalHours || 0;

    });

    let workingDays = 0;

    for (
        let d = new Date(startOfMonth);
        d <= today;
        d.setDate(d.getDate() + 1)
    ) {

        if (d.getDay() !== 0 && d.getDay() !== 6)
            workingDays++;

    }

    const absentDays = Math.max(
        workingDays - (presentDays + lateDays + leaveDays),
        0
    );

    const attendancePercentage =
        workingDays === 0
            ? 0
            : Number(
                (
                    ((presentDays + lateDays + leaveDays) /
                        workingDays) *
                    100
                ).toFixed(1)
            );

    const averageWorkingHours =
        (presentDays + lateDays) === 0
            ? 0
            : Number(
                (
                    totalHours /
                    (presentDays + lateDays)
                ).toFixed(2)
            );

    const todayAttendance = await Attendance.findOne({
        employee: employeeId,
        date: {
            $gte: today,
            $lt: tomorrow
        }
    });

    return {

        attendancePercentage,

        presentDays,

        absentDays,

        leaveDays,

        averageWorkingHours,

        todayStatus: todayAttendance?.status || "Absent"

    };

};

module.exports = calculateAttendanceStats;
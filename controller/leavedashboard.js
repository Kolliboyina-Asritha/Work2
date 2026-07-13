const Leave = require("../model/leave");
const User = require("../model/user");
const getEmployeeLeaveDashboard = async (req, res) => {

    try {

        const employeeId = req.id;

        const employee = await User.findById(employeeId)
            .select("leaveBalance");

        if (!employee) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        const leaves = await Leave.find({
            employee: employeeId
        }).sort({
            createdAt: -1
        });

        const pending = leaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const approved = leaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const rejected = leaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        let used = 0;

        const table = leaves.map(leave => {

            const days =
                Math.floor(
                    (
                        new Date(leave.toDate) -
                        new Date(leave.fromDate)
                    ) /
                    (1000 * 60 * 60 * 24)
                ) + 1;

            if (leave.status === "Approved") {

                used += days;

            }

            return {

                _id: leave._id,

                leaveType: leave.leaveType,

                fromDate: leave.fromDate,

                toDate: leave.toDate,

                days,

                reason: leave.reason,

                status: leave.status

            };

        });

        const CL = employee.leaveBalance?.CL || 0;
        const SL = employee.leaveBalance?.SL || 0;
        const PL = employee.leaveBalance?.PL || 0;

        const totalBalance = CL + SL + PL;

        // Since leaveBalance already stores remaining leaves,
        // remaining equals total available balance.
        const remaining = totalBalance;

        return res.json({

            cards: {

                CL,

                SL,

                PL,

                totalBalance,

                remaining,

                pending,

                approved,

                rejected,

                used

            },

            table

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({

            message: "Server Error"

        });

    }

};
const getTeamLeadLeaveDashboard = async (req, res) => {

    try {

        const teamLeadId = req.id;

        // ==========================
        // TEAM LEAD DETAILS
        // ==========================

        const teamLead = await User.findById(teamLeadId)
            .select("leaveBalance");

        if (!teamLead) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        // ==========================
        // MY LEAVES
        // ==========================

        const myLeaves = await Leave.find({
            employee: teamLeadId
        }).sort({
            createdAt: -1
        });

        const pending = myLeaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const approved = myLeaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const rejected = myLeaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        let used = 0;

        const myTable = myLeaves.map(leave => {

            const days =
                Math.floor(
                    (
                        new Date(leave.toDate) -
                        new Date(leave.fromDate)
                    ) /
                    (1000 * 60 * 60 * 24)
                ) + 1;

            if (leave.status === "Approved") {

                used += days;

            }

            return {

                _id: leave._id,

                leaveType: leave.leaveType,

                fromDate: leave.fromDate,

                toDate: leave.toDate,

                days,

                reason: leave.reason,

                status: leave.status

            };

        });

        // ==========================
        // TEAM MEMBERS
        // ==========================

        const members = await User.find({

            reportingManager: teamLeadId,
            isActive: true

        });

        const memberIds = members.map(member => member._id);

        const teamLeaves = await Leave.find({

            employee: {
                $in: memberIds
            }

        })
        .populate(
            "employee",
            "employeeId fullname designation department"
        )
        .sort({
            createdAt: -1
        });

        const teamPending = teamLeaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const teamApproved = teamLeaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const teamRejected = teamLeaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        const teamTable = teamLeaves.map(leave => {

            const days =
                Math.floor(
                    (
                        new Date(leave.toDate) -
                        new Date(leave.fromDate)
                    ) /
                    (1000 * 60 * 60 * 24)
                ) + 1;

            return {

                _id: leave._id,

                employeeId: leave.employee.employeeId,

                fullname: leave.employee.fullname,

                designation: leave.employee.designation,

                department: leave.employee.department,

                leaveType: leave.leaveType,

                fromDate: leave.fromDate,

                toDate: leave.toDate,

                days,

                reason: leave.reason,

                status: leave.status,

                createdAt: leave.createdAt

            };

        });

        const CL = teamLead.leaveBalance?.CL || 0;
        const SL = teamLead.leaveBalance?.SL || 0;
        const PL = teamLead.leaveBalance?.PL || 0;

        const totalBalance = CL + SL + PL;

        return res.json({

            cards: {

                CL,

                SL,

                PL,

                totalBalance,

                pending,

                approved,

                rejected,

                used,

                totalTeamRequests: teamLeaves.length,

                teamPending,

                teamApproved,

                teamRejected

            },

            myTable,

            teamTable

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({

            message: "Server Error"

        });

    }

};

const getHRLeaveDashboard = async (req, res) => {

    try {

        const hrId = req.id;

        // =====================================
        // HR DETAILS
        // =====================================

        const hr = await User.findById(hrId)
            .select("leaveBalance");

        if (!hr) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        // =====================================
        // MY LEAVES
        // =====================================

        const myLeaves = await Leave.find({
            employee: hrId
        }).sort({
            createdAt: -1
        });

        const myPending = myLeaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const myApproved = myLeaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const myRejected = myLeaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        let used = 0;

        myLeaves.forEach(leave => {

            if (leave.status === "Approved") {

                used +=
                    Math.floor(
                        (
                            new Date(leave.toDate) -
                            new Date(leave.fromDate)
                        ) /
                        (1000 * 60 * 60 * 24)
                    ) + 1;

            }

        });

        // =====================================
        // ALL LEAVE REQUESTS
        // =====================================

        const allLeaves = await Leave.find()

            .populate(
                "employee",
                "fullname employeeId designation department leaveBalance"
            )

            .sort({
                createdAt: -1
            });

        const pendingRequests = allLeaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const approvedRequests = allLeaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const rejectedRequests = allLeaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        const employeeTable = allLeaves.map(leave => {

            const days =
                Math.floor(
                    (
                        new Date(leave.toDate) -
                        new Date(leave.fromDate)
                    ) /
                    (1000 * 60 * 60 * 24)
                ) + 1;

            return {

                id: leave._id,

                employeeId: leave.employee.employeeId,

                fullname: leave.employee.fullname,

                designation: leave.employee.designation,

                department: leave.employee.department,

                leaveType: leave.leaveType,

                fromDate: leave.fromDate,

                toDate: leave.toDate,

                days,

                reason: leave.reason,

                status: leave.status,

                createdAt: leave.createdAt,

                leaveBalance: leave.employee.leaveBalance

            };

        });

        return res.json({

            cards: {

                CL: hr.leaveBalance.CL,

                SL: hr.leaveBalance.SL,

                PL: hr.leaveBalance.PL,

                used,

                myPending,

                myApproved,

                myRejected,

                totalRequests: allLeaves.length,

                pendingRequests,

                approvedRequests,

                rejectedRequests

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

const getSuperAdminLeaveDashboard = async (req, res) => {

    try {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // =====================================
        // ALL LEAVE REQUESTS
        // =====================================

        const allLeaves = await Leave.find()

            .populate(
                "employee",
                "fullname employeeId designation department leaveBalance"
            )

            .sort({
                createdAt: -1
            });

        // =====================================
        // TODAY'S APPROVED LEAVES
        // =====================================

        const todayLeaves = await Leave.find({

            status: "Approved",

            fromDate: {
                $lte: today
            },

            toDate: {
                $gte: today
            }

        }).populate(
            "employee",
            "fullname employeeId designation department"
        );

        // =====================================
        // COMPANY STATS
        // =====================================

        const totalEmployees = await User.countDocuments({
            isActive: true
        });

        const pendingRequests = allLeaves.filter(
            leave => leave.status === "Pending"
        ).length;

        const approvedRequests = allLeaves.filter(
            leave => leave.status === "Approved"
        ).length;

        const rejectedRequests = allLeaves.filter(
            leave => leave.status === "Rejected"
        ).length;

        // =====================================
        // TABLE
        // =====================================

        const employeeTable = allLeaves.map(leave => {

            const days =
                Math.floor(
                    (
                        new Date(leave.toDate) -
                        new Date(leave.fromDate)
                    ) /
                    (1000 * 60 * 60 * 24)
                ) + 1;

            return {

                id: leave._id,

                employeeId: leave.employee.employeeId,

                fullname: leave.employee.fullname,

                designation: leave.employee.designation,

                department: leave.employee.department,

                leaveType: leave.leaveType,

                fromDate: leave.fromDate,

                toDate: leave.toDate,

                days,

                reason: leave.reason,

                status: leave.status,

                createdAt: leave.createdAt,

                leaveBalance: leave.employee.leaveBalance

            };

        });

        return res.json({

            cards: {

                totalEmployees,

                employeesOnLeaveToday: todayLeaves.length,

                totalRequests: allLeaves.length,

                pendingRequests,

                approvedRequests,

                rejectedRequests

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
module.exports = {

    getEmployeeLeaveDashboard,
    getTeamLeadLeaveDashboard,
    getHRLeaveDashboard,
    getSuperAdminLeaveDashboard

};

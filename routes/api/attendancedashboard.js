
const express=require('express');
const router=express.Router();
const attendanceDashboardController = require("../../controller/attendancedashboardcontroller");
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.get(
    "/employee-dashboard",
    verifyJWT,
    attendanceDashboardController.getEmployeeAttendanceDashboard
);
router.get(
    "/teamlead-dashboard",
    verifyJWT,
    attendanceDashboardController.getTeamLeadAttendanceDashboard
);
router.get(
    "/hr-dashboard",
    verifyJWT,
    attendanceDashboardController.getHRAttendanceDashboard
);
router.get(
    "/superadmin-dashboard",
    verifyJWT,
    attendanceDashboardController.getSuperAdminAttendanceDashboard
);
module.exports=router;
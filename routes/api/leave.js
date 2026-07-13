const express = require('express');
const router = express.Router();

const leaveController = require('../../controller/leavecontrolle');
const verifyJWT = require('../../middleware/verifyJWT');
const verifyRoles = require('../../middleware/verifyRoles');
const { verify } = require('jsonwebtoken');

/* Employee Routes */

// Apply Leave
router.post(
    '/',
    verifyJWT,
    leaveController.checkconflict,
    leaveController.applyLeave
);

// My Leave History
router.get(
    '/my-leaves',
    verifyJWT,
    leaveController.getMyLeaves
);

// Leave Calendar View
router.get(
    '/calendar',
    verifyJWT,
    leaveController.getCalendarLeaves
);

/* HR/Admin Routes */

// All Leave Requests
router.get(
    '/',
    verifyJWT,
    verifyRoles(5120, 1984),
    leaveController.getAllLeaves
);
router.get('/balance',verifyJWT,leaveController.getMyLeaveBalance);
// Approve / Reject Leave
router.put(
    '/:id/status',
    verifyJWT,
    verifyRoles(5120, 1984),
    leaveController.updateLeaveStatus
);

module.exports = router;
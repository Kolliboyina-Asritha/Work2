const express = require('express');
const router = express.Router();

const taskController = require('../../controller/taskcontroller');
const verifyJWT = require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');

router.use(verifyJWT);

// Create Task
router.post(
    '/',verifyRoles(2001),
    taskController.createTask
);

// Get Logged-in Employee Tasks
router.get(
    '/my-tasks',
    taskController.getMyTasks
);

// Get Tasks By Milestone
router.get(
    '/milestone/:milestoneId',
    taskController.getTasksByMilestone
);

// Get Task By ID
router.get(
    '/:id',verifyRoles(2001),
    taskController.getTaskById
);

// Update Task
router.patch(
    '/:id',verifyRoles(2001),
    taskController.updateTask
);

// Delete Task
router.delete(
    '/:id',verifyRoles(2001),
    taskController.deleteTask
);

// Employee Starts Task
router.patch(
    '/:id/start',verifyRoles(3001,4001),
    taskController.startTask
);

// Employee Submits Task
router.patch(
    '/:id/submit',verifyRoles(3001,4001),
    taskController.submitTask
);

// Team Lead Approves Task
router.patch(
    '/:id/approve',verifyRoles(2001),
    taskController.approveTask
);

// Team Lead Requests Changes
router.patch(
    '/:id/request-changes',verifyRoles(2001),
    taskController.requestChanges
);

module.exports = router;
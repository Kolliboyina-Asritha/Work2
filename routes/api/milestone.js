const express = require('express');
const router = express.Router();
const milestoneController = require('../../controller/milstonecontroller');
const verifyJWT = require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');

router.use(verifyJWT);

// Create Milestone for a Project
router.post(
    '/project/:projectId',verifyRoles(2001),
    milestoneController.createMilestone
);

// Get All Milestones of a Project
router.get(
    '/project/:projectId',
    milestoneController.getProjectMilestones
);

// Get Single Milestone
router.get(
    '/:id',
    milestoneController.getMilestoneById
);

// Update Milestone
router.patch(
    '/:id',verifyRoles(2001),
    milestoneController.updateMilestone
);

// Delete Milestone
router.delete(
    '/:id',verifyRoles(2001),
    milestoneController.deleteMilestone
);

module.exports = router;
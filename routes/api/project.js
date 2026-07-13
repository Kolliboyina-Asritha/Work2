const express=require('express');
const router=express.Router();
const projectController=require('../../controller/projectcontroller');
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.use(verifyJWT);

// Create Project (HR/Admin)
router.post(
    '/',verifyRoles(5120,1984),
    projectController.createProject
);

// Get All Projects
router.get(
    '/',
    projectController.getAllProjects
);

// Get Single Project
router.get(
    '/:id',
    projectController.getProjectById
);

// Update Project Status
router.patch(
    '/:id/status',verifyRoles(5120,1984,2001),
    projectController.updateProjectStatus
);

// Team Lead sends project for HR review
router.patch(
    '/:id/review',verifyRoles(5120,1984,2001),
    projectController.sendProjectForReview
);

// HR approves project
router.patch(
    '/:id/approve',verifyRoles(5120,1984),
    projectController.approveProject
);
router.patch('/:id/request-changes',verifyRoles(5120,1984),projectController.requestProjectChanges);

module.exports = router;
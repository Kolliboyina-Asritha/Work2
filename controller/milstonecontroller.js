const Milestone = require('../model/milestone');
const Project = require('../model/project');
const mongoose = require('mongoose');
const createMilestone = async (req, res) => {
    try {

        const { title, description, deadline } = req.body;
        const { projectId } = req.params;

        // Validate Project ID
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        // Validate Title
        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Title is required"
            });
        }

        // Validate Deadline (allow today)
        if (deadline) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const selectedDate = new Date(deadline);
            selectedDate.setHours(0, 0, 0, 0);

            if (selectedDate < today) {
                return res.status(400).json({
                    message: "Deadline cannot be in the past"
                });
            }
        }

        // Check Project Exists
        const project = await Project.findById(projectId).exec();

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        // Only Assigned Team Lead Can Create Milestones
        if (project.teamLead.toString() !== req.id) {
            return res.status(403).json({
                message: "Only the assigned Team Lead can create milestones for this project."
            });
        }

        // Check Duplicate Milestone
        const existingMilestone = await Milestone.findOne({
            project: projectId,
            title: {
                $regex: `^${title.trim()}$`,
                $options: "i"
            }
        }).exec();

        if (existingMilestone) {
            return res.status(409).json({
                message: "Milestone already exists in this project."
            });
        }

        // Create Milestone
        const milestone = await Milestone.create({
            project: projectId,
            title: title.trim(),
            description,
            deadline
        });

        return res.status(201).json({
            message: "Milestone created successfully.",
            milestone
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }
};
const getProjectMilestones = async (req, res) => {
    try {

        const { projectId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        const project = await Project.findById(projectId).exec();

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const milestones = await Milestone.find({
            project: projectId
        })
        .populate("project", "name teamLead")
        .sort({ createdAt: 1 })
        .exec();

        return res.status(200).json(milestones);

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }
};
const getMilestoneById = async (req,res)=>{
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:'Invalid Milestone ID'
            });
        }
        const milestone = await Milestone.findById(req.params.id)
        .populate(
            'project',
            'name status'
        )
        .exec();
        if(!milestone){
            return res.status(404).json({
                message:'Milestone not found'
            });
        }
        res.json(milestone);
    }
    catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
}
const updateMilestone = async (req, res) => {
    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid Milestone ID"
            });
        }

        const milestone = await Milestone.findById(req.params.id).exec();

        if (!milestone) {
            return res.status(404).json({
                message: "Milestone not found"
            });
        }

        // Check Project Ownership
        const project = await Project.findById(milestone.project).exec();

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (project.teamLead.toString() !== req.id) {
            return res.status(403).json({
                message: "Only the assigned Team Lead can update milestones."
            });
        }

        const {
            title,
            description,
            deadline,
            status
        } = req.body;

        if (title && title.trim()) {
            milestone.title = title.trim();
        }

        if (description !== undefined) {
            milestone.description = description;
        }

        if (deadline) {

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const selectedDate = new Date(deadline);
            selectedDate.setHours(0, 0, 0, 0);

            if (selectedDate < today) {
                return res.status(400).json({
                    message: "Deadline cannot be in the past"
                });
            }

            milestone.deadline = deadline;
        }

        if (status) {

            const allowedStatuses = [
                "Pending",
                "In Progress",
                "Completed"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid Status"
                });
            }

            milestone.status = status;
        }

        await milestone.save();

        return res.json({
            message: "Milestone updated successfully.",
            milestone
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }
};
const deleteMilestone = async (req, res) => {
    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid Milestone ID"
            });
        }

        const milestone = await Milestone.findById(req.params.id).exec();

        if (!milestone) {
            return res.status(404).json({
                message: "Milestone not found"
            });
        }

        // Check Project Ownership
        const project = await Project.findById(milestone.project).exec();

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (project.teamLead.toString() !== req.id) {
            return res.status(403).json({
                message: "Only the assigned Team Lead can delete milestones."
            });
        }

        await milestone.deleteOne();

        return res.json({
            message: "Milestone deleted successfully."
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }
};
module.exports={
    createMilestone,
    getProjectMilestones,
    getMilestoneById,
    updateMilestone,
    deleteMilestone
}
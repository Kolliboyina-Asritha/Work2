const Project = require('../model/project');
const User = require('../model/user');
const mongoose = require('mongoose');
const Milestone = require('../model/milestone');
const createProject = async (req, res) => {
    try {

        const {
            name,
            description,
            teamLead,
            projectDocumentUrl,
            startDate,
            endDate
        } = req.body;

        // Required Fields
        if (!name || !teamLead) {
            return res.status(400).json({
                message: "Project Name and Team Lead are required"
            });
        }

        // Validate Team Lead ID
        if (!mongoose.Types.ObjectId.isValid(teamLead)) {
            return res.status(400).json({
                message: "Invalid Team Lead ID"
            });
        }

        // Validate Dates
        if (startDate && endDate) {

            const start = new Date(startDate);
            const end = new Date(endDate);

            if (start > end) {
                return res.status(400).json({
                    message: "End Date cannot be earlier than Start Date"
                });
            }
        }

        // Check Duplicate Project Name
        const existingProject = await Project.findOne({
            name: {
                $regex: `^${name}$`,
                $options: "i"
            }
        }).exec();

        if (existingProject) {
            return res.status(400).json({
                message: "Project already exists"
            });
        }

        // Check Team Lead Exists
        const foundLead = await User.findById(teamLead).exec();

        if (!foundLead) {
            return res.status(404).json({
                message: "Team Lead not found"
            });
        }

        // Verify Role
        if (!foundLead.roles?.TeamLead) {
            return res.status(400).json({
                message: "Selected user is not a Team Lead"
            });
        }

        // Create Project
        const project = await Project.create({
            name,
            description,
            teamLead,
            projectDocumentUrl,
            startDate,
            endDate,
            createdBy: req.id
        });

        // Populate Team Lead before sending response
        await project.populate(
            "teamLead",
            "fullname email employeeId designation"
        );

        res.status(201).json({
            message: "Project created successfully",
            project
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const getAllProjects = async (req, res) => {
    try {
        const projects = await Project.find()
            .populate(
                "teamLead",
                "fullname email employeeId designation profilePicture"
            )
            .populate(
                "createdBy",
                "fullname email employeeId"
            )
            .sort({ createdAt: -1 });
        const projectsWithProgress = await Promise.all(
            projects.map(async (project) => {
                const milestones = await Milestone.find({
                    project: project._id
                });
                const totalMilestones = milestones.length;
                const completedMilestones = milestones.filter(
                    milestone => milestone.status === "Completed"
                ).length;
                const progress =
                    totalMilestones === 0
                        ? 0
                        : Math.round(
                            (completedMilestones / totalMilestones) * 100
                        );
                return {
                    ...project.toObject(),
                    totalMilestones,
                    completedMilestones,
                    progress
                };
            })
        );
        res.json(projectsWithProgress);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server Error"
        });
    }
};

const getProjectById = async (req, res) => {
    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        const project = await Project.findById(req.params.id)
            .populate(
                "teamLead",
                "fullname email employeeId designation"
            )
            .populate(
                "createdBy",
                "fullname email employeeId"
            )
            .exec();

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        // Fetch milestones for this project
        const milestones = await Milestone.find({
            project: project._id
        }).sort({ createdAt: 1 });

        // Return project along with milestones
        res.json({
            ...project.toObject(),
            milestones
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
const updateProjectStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const allowedStatuses = [
            "Planning",
            "In Progress"
        ];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }
        const project = await Project.findById(req.params.id).exec();
        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }
        if(project.status === "Under HR Review"){
            return res.status(400).json({
                message:"Project already under review"
            });
        }
        project.status = status;
        await project.save();
        res.json({
            message: "Project status updated",
            project
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Server Error"
        });
    }
};
const sendProjectForReview = async (req,res)=>{
    try{
        const { finalDeliverableUrl } = req.body;

        if(!finalDeliverableUrl){
            return res.status(400).json({
                message:"Final deliverable URL is required"
            });
        }
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:"Invalid Project ID"
            });
        }
        const project = await Project.findById(req.params.id).exec();
        if(!project){
            return res.status(404).json({
                message:"Project not found"
            });
        }
        if(project.status === "Completed"){
            return res.status(400).json({
                message:"Project already completed"
            });
        }
        if(project.status === "Under HR Review"){
            return res.status(400).json({
                message:"Project is  under review"
            });
        }
        const milestones = await Milestone.find({
            project:req.params.id
        }).exec();

        if(milestones.length === 0){
            return res.status(400).json({
                message:"Project has no milestones"
            });
        }
        const allCompleted = milestones.every(
            m => m.status === "Completed"
        );
        
        if(!allCompleted){
            return res.status(400).json({
                message:"All milestones must be completed"
            });
        }
        project.finalDeliverableUrl = finalDeliverableUrl;
        project.reviewComment = "";
        project.status = "Under HR Review";
        await project.save();
        res.json({
            message:"Project sent for HR review",
            project
        })
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:"Server Error"
        });
    }
};
const approveProject = async (req,res)=>{
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:"Invalid Project ID"
            });
        }
        const project = await Project.findById(req.params.id).exec();
        if(!project){
            return res.status(404).json({
                message:"Project not found"
            });
        }
        if(project.status !== "Under HR Review"){
            return res.status(400).json({
                message:"Project is not under HR review"
            });
        }
        
        project.status = "Completed";
        project.reviewComment = "";
         
        await project.save();
        res.json({
            message:"Project approved successfully",
            project
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:"Server Error"
        });
    }
};
const requestProjectChanges = async (req,res)=>{
    try{

        const { reviewComment } = req.body;
        if(!reviewComment){
            return res.status(400).json({
                message:"Review comment is required"
            });
        }
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:"Invalid Project ID"
            });
        }
        const project = await Project.findById(req.params.id).exec();
        if(!project){
            return res.status(404).json({
                message:"Project not found"
            });
        }
        if(project.status !== "Under HR Review"){
            return res.status(400).json({
                message:"Project is not under review"
            });
        }
        project.status = "In Progress";
        project.reviewComment = reviewComment;
        await project.save();
        res.json({
            message:"Changes requested successfully",
            project
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:"Server Error"
        });
    }
};
module.exports={
    createProject,
    getAllProjects,
    getProjectById,
    updateProjectStatus,
    sendProjectForReview,
    approveProject,
    requestProjectChanges
}
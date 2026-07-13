const Task = require('../model/task');
const Milestone = require('../model/milestone');
const User = require('../model/user');
const mongoose = require('mongoose');

const createTask = async (req,res)=>{
    try{
        const {
            milestone,
            assignedTo,
            title,
            description,
            priority,
            deadline
        } = req.body;
        if(!milestone || !assignedTo || !title || !deadline){
            return res.status(400).json({
                message:'Required fields missing'
            });
        }
        if(
            !mongoose.Types.ObjectId.isValid(milestone) ||
            !mongoose.Types.ObjectId.isValid(assignedTo)
        ){
            return res.status(400).json({
                message:'Invalid ID'
            });
        }
        const foundMilestone = await Milestone.findById(milestone)
    .populate("project", "teamLead")
    .exec();

if (!foundMilestone) {
    return res.status(404).json({
        message: "Milestone not found"
    });
}

// Only the assigned Team Lead can create tasks
if (foundMilestone.project.teamLead.toString() !== req.id) {
    return res.status(403).json({
        message: "You are not assigned to this project"
    });
}
       
        const foundUser = await User.findById(assignedTo).exec();
        if(!foundUser){
            return res.status(404).json({
                message:'Assigned user not found'
            });
        }
        if(new Date(deadline) < new Date()){
            return res.status(400).json({
                message:'Deadline cannot be in the past'
            });
        }
        const allowedPriorities = [
            "Low",
            "Medium",
            "High",
            "Critical"
        ];
        if(priority && !allowedPriorities.includes(priority)){
            return res.status(400).json({
                message:'Invalid Priority'
            });
        }
        const existingTask = await Task.findOne({
            milestone,
            title: { $regex: `^${title}$`, $options: "i" }
        }).exec();

        if(existingTask){
            return res.status(400).json({
                message:"Task already exists in this milestone"
            });
        }
        if(foundMilestone.status === "Completed"){
            return res.status(400).json({
                message:"Cannot add tasks to completed milestone"
            });
        }
        const task = await Task.create({
            milestone,
            assignedTo,
            assignedBy:req.id,
            title,
            description,
            priority,
            deadline
        });
        res.status(201).json(task);
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
};
const getTaskById = async (req,res)=>{
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:'Invalid Task ID'
            });
        }
        const task = await Task.findById(req.params.id)
        .populate(
            'assignedTo',
            'fullname employeeId designation'
        )
        .populate(
            'assignedBy',
            'fullname employeeId'
        )
        .populate(
            'milestone',
            'title status'
        )
        .exec();
        if(!task){
            return res.status(404).json({
                message:'Task not found'
            });
        }
        res.json(task);
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
};
const getTasksByMilestone = async (req,res)=>{
    try{
        const { milestoneId } = req.params;
        if(!mongoose.Types.ObjectId.isValid(milestoneId)){
            return res.status(400).json({
                message:'Invalid Milestone ID'
            });
        }
        const milestone = await Milestone.findById(milestoneId).exec();
        if(!milestone){
            return res.status(404).json({
                message:'Milestone not found'
            });
        }
        const tasks = await Task.find({
            milestone: milestoneId
        })
        .populate(
            'assignedTo',
            'fullname employeeId'
        )
        .sort({createdAt:-1})
        .exec();
        res.json(tasks);
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
};
const getMyTasks = async (req,res)=>{
    try{
        const tasks = await Task.find({
            assignedTo:req.id
        })
        .populate({
            path:'milestone',
            select:'title status',
            populate:{
                path:'project',
                select:'name'
            }
        })
        .sort({createdAt:-1})
        .exec();
        res.json(tasks);
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
};
const updateTask = async (req,res)=>{
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:'Invalid Task ID'
            });
        }
        const task = await Task.findById(req.params.id)
    .populate({
        path: "milestone",
        populate: {
            path: "project",
            select: "teamLead"
        }
    })
    .exec();

if (!task) {
    return res.status(404).json({
        message: "Task not found"
    });
}

// Only assigned Team Lead
if (task.milestone.project.teamLead.toString() !== req.id) {
    return res.status(403).json({
        message: "You are not assigned to this project"
    });
}
        
        const {
            title,
            description,
            priority,
            deadline,
            assignedTo
        } = req.body;
        if(title){
            const existingTask = await Task.findOne({
                _id: { $ne: task._id },
                milestone: task.milestone,
                title: { $regex: `^${title}$`, $options: "i" }
            }).exec();
            if(existingTask){
                return res.status(400).json({
                    message:"Task title already exists in this milestone"
                });
            }
            task.title = title;
        }
        if(description) task.description = description;
        const allowedPriorities = [
            "Low",
            "Medium",
            "High",
            "Critical"
        ];
        if(priority){
            if(!allowedPriorities.includes(priority)){
                return res.status(400).json({
                    message:'Invalid Priority'
                });
            }
            task.priority = priority;
        }
        if(deadline){
            if(new Date(deadline) < new Date()){
                return res.status(400).json({
                    message:'Deadline cannot be in the past'
                });
            }
            task.deadline = deadline;
        }
        if(assignedTo){
            if(!mongoose.Types.ObjectId.isValid(assignedTo)){
                return res.status(400).json({
                    message:'Invalid User ID'
                });
            }
            const foundUser = await User.findById(assignedTo).exec();
            if(!foundUser){
                return res.status(404).json({
                    message:'Assigned user not found'
                });
            }
            task.assignedTo = assignedTo;
        }
        await task.save();
        res.json({
            message:'Task updated successfully',
            task
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
};
const deleteTask = async (req,res)=>{
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:'Invalid Task ID'
            });
        }
      const task = await Task.findById(req.params.id)
    .populate({
        path: "milestone",
        populate: {
            path: "project",
            select: "teamLead"
        }
    })
    .exec();

if (!task) {
    return res.status(404).json({
        message: "Task not found"
    });
}

if (task.milestone.project.teamLead.toString() !== req.id) {
    return res.status(403).json({
        message: "You are not assigned to this project"
    });
}
        await task.deleteOne();
        res.json({
            message:'Task deleted successfully'
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:'Server Error'
        });
    }
};
const submitTask = async (req,res)=>{
    try{
        const { deliverableUrl } = req.body;
        if(!deliverableUrl){
            return res.json({"message":"delivarable url required"});
        }
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:"Invalid Task ID"
            });
        }
        const task = await Task.findById(req.params.id).exec();
        if(!task){
            return res.status(404).json({
                message:"Task not found"
            });
        }
        if(task.assignedTo.toString() !== req.id){
            return res.status(403).json({
                message:"Not authorized"
            });
        }
        if (
            task.status !== "In Progress" &&
            task.status !== "Changes Requested"
        ) {
            return res.status(400).json({
                message: "Employee/Intern must start the task before submitting."
            });
        }
        task.deliverableUrl = deliverableUrl;
        task.status = "Submitted";
        task.submittedAt = new Date();
        await task.save();
        res.json({
            message:"Task submitted successfully",
            task
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:"Server Error"
        });
    }
};
const approveTask = async (req,res)=>{
    try{
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:"Invalid Task ID"
            });
        }
        const task = await Task.findById(req.params.id)
    .populate({
        path: "milestone",
        populate: {
            path: "project",
            select: "teamLead"
        }
    })
    .exec();

if (!task) {
    return res.status(404).json({
        message: "Task not found"
    });
}

if (task.milestone.project.teamLead.toString() !== req.id) {
    return res.status(403).json({
        message: "You are not assigned to this project"
    });
}
        task.status = "Approved";
        task.approvedAt = new Date();
        task.reviewComment = "";
        await task.save();
            const tasks = await Task.find({
            milestone: task.milestone
        }).exec();
        const allApproved = tasks.every(
            t => t.status === "Approved"
        );
        if(allApproved){
            await Milestone.findByIdAndUpdate(
                task.milestone,
                {
                    status:"Completed"
                }
            );
        }
        res.json({
            message:"Task approved successfully",
            task
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:"Server Error"
        });
    }
};
const requestChanges = async (req,res)=>{
    try{
        const { reviewComment } = req.body;
        if(!reviewComment){
            return res.json({"message":"comment required"})
        }
        if(!mongoose.Types.ObjectId.isValid(req.params.id)){
            return res.status(400).json({
                message:"Invalid Task ID"
            });
        }
        const task = await Task.findById(req.params.id)
    .populate({
        path: "milestone",
        populate: {
            path: "project",
            select: "teamLead"
        }
    })
    .exec();

if (!task) {
    return res.status(404).json({
        message: "Task not found"
    });
}

if (task.milestone.project.teamLead.toString() !== req.id) {
    return res.status(403).json({
        message: "You are not assigned to this project"
    });
}
        task.status = "Changes Requested";
        task.reviewComment = reviewComment;
        await task.save();
        res.json({
            message:"Changes requested successfully",
            task
        });
    }catch(err){
        console.error(err);
        res.status(500).json({
            message:"Server Error"
        });
    }
};
const startTask = async (req,res)=>{
    try{
        const task = await Task.findById(req.params.id);
        if(!task){
            return res.status(404).json({
                message:"Task not found"
            });
        }
        if(task.assignedTo.toString() !== req.id){
            return res.status(403).json({
                message:"Not authorized"
            });
        }
        task.status = "In Progress";
        await task.save();
        res.json({
            message:"Task started",
            task
        });
    }catch(err){
        res.status(500).json({
            message:"Server Error"
        });
    }
}
module.exports = {
    createTask,
    getTaskById,
    getTasksByMilestone,
    getMyTasks,
    updateTask,
    deleteTask,
    submitTask,
    approveTask,
    requestChanges,
    startTask
};
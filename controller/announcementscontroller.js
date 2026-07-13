const Announcement = require("../model/announcement");
const ROLES_LIST = require("../config/roles_list");

const mongoose=require('mongoose');
const createAnnouncement = async (req, res) => {
    try {

        let {
            title,
            description,
            image,
            priority,
            isPinned,
            targetRoles,
            expiresAt
        } = req.body;

        // ==========================
        // Validation
        // ==========================

        if (!title?.trim() || !description?.trim()) {
            return res.status(400).json({
                message: "Title and description are required."
            });
        }

        title = title.trim();
        description = description.trim();

        const allowedPriorities = [
            "Low",
            "Medium",
            "High",
            "Urgent"
        ];

        if (
            priority &&
            !allowedPriorities.includes(priority)
        ) {
            return res.status(400).json({
                message: "Invalid priority."
            });
        }

        if (!Array.isArray(targetRoles) || targetRoles.length === 0) {
            return res.status(400).json({
                message: "Please select at least one target role."
            });
        }

        const validRoles = Object.values(ROLES_LIST);

        const invalidRoles = targetRoles.filter(
            role => !validRoles.includes(role)
        );

        if (invalidRoles.length > 0) {
            return res.status(400).json({
                message: "One or more selected roles are invalid."
            });
        }

        if (expiresAt) {

            const expiry = new Date(expiresAt);

            if (isNaN(expiry.getTime())) {
                return res.status(400).json({
                    message: "Invalid expiry date."
                });
            }

            if (expiry <= new Date()) {
                return res.status(400).json({
                    message: "Expiry date must be in the future."
                });
            }
        }

        // ==========================
        // Create Announcement
        // ==========================

        const announcement = await Announcement.create({

            title,

            description,

            image: image || "",

            priority: priority || "Medium",

            isPinned: isPinned || false,

            targetRoles,

            expiresAt: expiresAt || null,

            createdBy: req.id

        });

        const populatedAnnouncement = await Announcement.findById(
            announcement._id
        ).populate(
            "createdBy",
            "fullname email designation profilePicture"
        );

        const io = req.app.get("io");

        populatedAnnouncement.targetRoles.forEach(role => {

            io.to(`role:${role}`).emit(
                "newAnnouncement",
                populatedAnnouncement
            );

        });

        return res.status(201).json({

            message: "Announcement created successfully",

            announcement: populatedAnnouncement

        });

    }

    catch (err) {

        console.log(err);

        return res.status(500).json({
            message: err.message
        });

    }
};
const getAllAnnouncements = async (req, res) => {
    try {
        const today = new Date();
        const announcements = await Announcement.find({
    isActive: true,
    $and: [
        {
            $or: [
                { expiresAt: null },
                { expiresAt: { $gte: today } }
            ]
        },
        {
            $or: [
                {
                    targetRoles: {
                        $in: req.roles
                    }
                },
                {
                    createdBy: req.id
                }
            ]
        }
    ]
})
.populate(
    "createdBy",
    "fullname email designation profilePicture"
)
.sort({
    isPinned: -1,
    createdAt: -1
});
        
        return res.status(200).json(announcements);
    }
    catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
};
const getAnnouncementById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid announcement ID."
            });
        }
        const announcement = await Announcement.findById(id)
            .populate(
                "createdBy",
                "fullname email designation profilePicture"
            );
        if (!announcement) {
            return res.status(404).json({
                message: "Announcement not found."
            });
        }
        return res.status(200).json(announcement);
    }
    catch (err) {
        console.log(err);
        return res.status(500).json({
            message: err.message
        });
    }
};
const updateAnnouncement = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Announcement ID"
            });
        }

        const announcement = await Announcement.findById(id);

        if (!announcement) {
            return res.status(404).json({
                message: "Announcement not found"
            });
        }

        let {
            title,
            description,
            image,
            priority,
            isPinned,
            targetRoles,
            expiresAt,
            isActive
        } = req.body;

        // ==========================
        // Validation
        // ==========================

        const allowedPriorities = [
            "Low",
            "Medium",
            "High",
            "Urgent"
        ];

        if (
            priority !== undefined &&
            !allowedPriorities.includes(priority)
        ) {
            return res.status(400).json({
                message: "Invalid priority."
            });
        }

        if (title !== undefined) {

            title = title.trim();

            if (!title) {
                return res.status(400).json({
                    message: "Title cannot be empty."
                });
            }

        }

        if (description !== undefined) {

            description = description.trim();

            if (!description) {
                return res.status(400).json({
                    message: "Description cannot be empty."
                });
            }

        }

        if (targetRoles !== undefined) {

            if (!Array.isArray(targetRoles) || targetRoles.length === 0) {
                return res.status(400).json({
                    message: "Please select at least one target role."
                });
            }

            const validRoles = Object.values(ROLES_LIST);

            const invalidRoles = targetRoles.filter(
                role => !validRoles.includes(role)
            );

            if (invalidRoles.length > 0) {
                return res.status(400).json({
                    message: "One or more selected roles are invalid."
                });
            }

        }

        if (expiresAt !== undefined && expiresAt !== null) {

            const expiry = new Date(expiresAt);

            if (isNaN(expiry.getTime())) {
                return res.status(400).json({
                    message: "Invalid expiry date."
                });
            }

            if (expiry <= new Date()) {
                return res.status(400).json({
                    message: "Expiry date must be in the future."
                });
            }

        }

        // ==========================
        // Update
        // ==========================

        if (title !== undefined)
            announcement.title = title;

        if (description !== undefined)
            announcement.description = description;

        if (image !== undefined)
            announcement.image = image;

        if (priority !== undefined)
            announcement.priority = priority;

        if (isPinned !== undefined)
            announcement.isPinned = isPinned;

        if (targetRoles !== undefined)
            announcement.targetRoles = targetRoles;

        if (expiresAt !== undefined)
            announcement.expiresAt = expiresAt;

        if (isActive !== undefined)
            announcement.isActive = isActive;

        await announcement.save();

        const updated = await Announcement.findById(id)
            .populate(
                "createdBy",
                "fullname email designation profilePicture"
            );

        // ==========================
        // Socket Event
        // ==========================

        const io = req.app.get("io");

        updated.targetRoles.forEach(role => {

            io.to(`role:${role}`).emit(
                "announcementUpdated",
                updated
            );

        });

        return res.status(200).json({

            message: "Announcement updated successfully",

            announcement: updated

        });

    }

    catch (err) {

        console.log(err);

        return res.status(500).json({
            message: err.message
        });

    }
};

const deleteAnnouncement = async (req, res) => {

    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid Announcement ID"
            });
        }

        const announcement = await Announcement.findById(id);

        if (!announcement) {
            return res.status(404).json({
                message: "Announcement not found"
            });
        }

        announcement.isActive = false;

        await announcement.save();

        // ==========================
        // Socket Event
        // ==========================

        const io = req.app.get("io");

        announcement.targetRoles.forEach(role => {

            io.to(`role:${role}`).emit(
                "announcementDeleted",
                announcement._id
            );

        });

        return res.status(200).json({
            message: "Announcement deleted successfully"
        });

    }

    catch (err) {

        console.log(err);

        return res.status(500).json({
            message: err.message
        });

    }

};
module.exports = {
    createAnnouncement,
    getAllAnnouncements,
    getAnnouncementById,
    updateAnnouncement,
    deleteAnnouncement
};
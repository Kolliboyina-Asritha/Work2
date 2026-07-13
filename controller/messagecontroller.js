const Message = require("../model/message");
const User = require("../model/user");
const ROLES_LIST=require('../config/roles_list');
const getGlobalMessages = async (req, res) => {

    try {
        const messages = await Message.find({
            chatType: "GLOBAL"
        })
        .populate("sender", "fullname email")
        .sort({ createdAt: 1 });

        res.json(messages);

    } catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

};
const getTeamMessages = async (req, res) => {

    try {

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const roles = Object.values(user.roles);

        let teamLeadId;

        // If current user is Team Lead
        if (roles.includes(ROLES_LIST.TeamLead)) {

            teamLeadId = user._id.toString();

        }

        // Employee / Intern
        else {

            if (!user.reportingManager) {
                return res.status(400).json({
                    message: "Reporting Manager not assigned"
                });
            }

            teamLeadId = user.reportingManager.toString();

        }

        const messages = await Message.find({

            chatType: "TEAM",

            teamLead: teamLeadId

        })
            .populate("sender", "fullname email")
            .sort({ createdAt: 1 });

        res.status(200).json(messages);

    }
    catch (err) {

    console.error("Team Chat Error:", err);

    res.status(500).json({
        message: err.message
    });

}
};
module.exports = { getGlobalMessages,
    getTeamMessages
};
const Message = require("../model/message");
const User = require("../model/user");

const getTeamMessages = async (req, res) => {

    try {

        const user = await User.findById(req.user.UserInfo.id);

        let teamLeadId;

        if (req.user.UserInfo.roles.TeamLead) {

            teamLeadId = req.user.UserInfo.id;

        } else {

            teamLeadId = user.reportingManager;

        }

        const messages = await Message.find({

            chatType: "TEAM",

            teamLead: teamLeadId

        })
        .populate("sender", "fullname email")
        .sort({ createdAt: 1 });

        res.json(messages);

    }
    catch (err) {

        res.status(500).json({
            message: err.message
        });

    }

};

module.exports = { getTeamMessages };
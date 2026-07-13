const User = require("../model/user");
const ROLES_LIST = require("../config/roles_list");

const getAllTeamLeads = async (req, res) => {
    try {

        const teamLeads = await User.find({
            "roles.TeamLead": ROLES_LIST.TeamLead
        })
        .select("fullname employeeId designation email")
        .sort({ fullname: 1 });

        res.json(teamLeads);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });
    }
};

module.exports = {
    getAllTeamLeads
};
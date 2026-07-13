const User = require("../model/user");

const getTeamMembers = async (req, res) => {
    try {

        const members = await User.find({
            $or: [
                { designation: "Employee" },
                { designation: "Intern" }
            ]
        })
        .select("fullname employeeId designation")
        .sort({ fullname: 1 });

        res.json(members);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};
module.exports={
    getTeamMembers
}
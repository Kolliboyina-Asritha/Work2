const user = require("../model/user");
const bcrypt = require("bcrypt");
const sgMail = require("../utils/sendgrid");
const jwt = require("jsonwebtoken");
const ROLES_LIST = require("../config/roles_list");

require("dotenv").config();

const handlenewuser = async (req, res) => {

    const {
        fullname,
        email,
        password,
        phoneNumber,
        employeeId,
        department,
        designation,
        reportingManager,
        role
    } = req.body;

    if (!fullname || !email || !password || !phoneNumber || !employeeId) {
        return res.status(400).json({
            message: "Full Name, Email, Password, Phone Number and Employee ID are required"
        });
    }

    try {

        const duplicateEmail = await user.findOne({ email }).exec();

        if (duplicateEmail) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        const duplicateEmployeeId = await user.findOne({ employeeId }).exec();

        if (duplicateEmployeeId) {
            return res.status(409).json({
                message: "Employee ID already exists"
            });
        }

        const hashedpwd = await bcrypt.hash(password, 10);

        let roles = {};

        switch (role) {

            case "HR":
                roles = {
                    HR: ROLES_LIST.HR
                };
                break;

            case "TeamLead":
                roles = {
                    TeamLead: ROLES_LIST.TeamLead
                };
                break;

            case "Intern":
                roles = {
                    Intern: ROLES_LIST.Intern
                };
                break;

            default:
                roles = {
                    Employee: ROLES_LIST.Employee
                };
        }

        const result = await user.create({

            fullname,

            email,

            password: hashedpwd,

            roles,

            phoneNumber,

            employeeId,

            department: department || "General",

            designation: designation || "Employee",

            reportingManager: reportingManager || null

        });

        console.log(result);

        /*
        const token = jwt.sign(
            { id: result._id },
            process.env.EMAIL_VERIFICATION_SECRET,
            { expiresIn: "1d" }
        );

        const verifyLink = `${process.env.CLIENT_URL2}/verify-email/${token}`;

        await sgMail.send({
            to: email,
            from: process.env.EMAIL_USER,
            subject: "Verify your Email",
            html: `
                <p>Hello ${fullname},</p>
                <p>Click the link below to verify your account:</p>
                <a href="${verifyLink}">Verify Email</a>
            `
        });
        */

        return res.status(201).json({
            success: `New user ${fullname} created successfully`
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: err.message
        });

    }

};

module.exports = {
    handlenewuser
};
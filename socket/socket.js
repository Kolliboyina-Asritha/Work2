const jwt = require("jsonwebtoken");
const Message = require("../model/message");
const User = require("../model/user");
const ROLES_LIST = require("../config/roles_list");
const Conversation = require("../model/conversation");
module.exports = (io) => {

    // ==========================
    // Socket Authentication
    // ==========================
    io.use((socket, next) => {

        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("Authentication Failed"));
        }

        jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {

            if (err) {
                return next(new Error("Invalid Token"));
            }

            socket.user = decoded.UserInfo;

            next();

        });

    });

    // ==========================
    // Connection
    // ==========================
    io.on("connection", async (socket) => {

        console.log(`${socket.user.email} Connected`);

        socket.join("company");
        socket.join(`user:${socket.user.id}`);

        const user = await User.findById(socket.user.id);

        if (!user) {
            return;
        }
        // -----------------------
        // ROLE ROOM JOIN
        // -----------------------

        const roles = Object.values(user.roles);

        roles.forEach(role => {

            const room = `role:${role}`;

            socket.join(room);

            console.log(`${socket.user.email} joined ${room}`);

        });
        // -----------------------
        // TEAM ROOM JOIN
        // -----------------------

        // Team Lead joins own room
        if (user.roles.TeamLead) {

            const room = `team:${user._id.toString()}`;

            socket.join(room);

            console.log("Team Lead joined:", room);

        }

        // Employee / Intern joins Team Lead room
        if (user.reportingManager) {

            const room = `team:${user.reportingManager.toString()}`;

            socket.join(room);

            console.log("Employee joined:", room);

        }

        console.log(`${socket.user.email} joined company room`);

        // ==========================================
        // GLOBAL CHAT
        // ==========================================

        socket.on("globalMessage", async ({ message }) => {

            try {

                if (!message?.trim()) return;

                const newMessage = await Message.create({

                    sender: socket.user.id,

                    message,

                    chatType: "GLOBAL"

                });

                const populated = await Message.findById(newMessage._id)
                    .populate("sender", "fullname email");

                io.to("company").emit(
                    "receiveGlobalMessage",
                    populated
                );

            } catch (err) {

                console.log(err);

            }

        });

        // ==========================================
        // PRIVATE CHAT
        // ==========================================

          socket.on("privateMessage", async ({ conversationId, message }) => {

    try {

        if (!conversationId || !message?.trim()) {
            return;
        }

        // Find Conversation
        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return socket.emit("error", {
                message: "Conversation not found"
            });
        }

        // Save Message
        const newMessage = await Message.create({

            sender: socket.user.id,

            conversation: conversationId,

            message,

            chatType: "PRIVATE"

        });

        // Update Conversation
        conversation.lastMessage = message;
        conversation.lastSender = socket.user.id;

        await conversation.save();

        const populated = await Message.findById(newMessage._id)
            .populate("sender", "fullname email");

        // Send to all participants
        for (const participant of conversation.participants) {

            io.to(`user:${participant.toString()}`)
                .emit("receivePrivateMessage", populated);

        }

    }
    catch (err) {

        console.log(err);

    }

});

        // ==========================================
        // TEAM CHAT
        // ==========================================

        socket.on("teamMessage", async ({ message }) => {

            try {

                if (!message?.trim()) return;

                const dbUser = await User.findById(socket.user.id);

                let teamLeadId;

                // If sender is Team Lead
                if (dbUser.roles.TeamLead) {

                    teamLeadId = dbUser._id.toString();

                }

                // Employee / Intern
                else {

                    if (!dbUser.reportingManager) {

                        return socket.emit("error", {
                            message: "Reporting Manager not assigned"
                        });

                    }

                    teamLeadId = dbUser.reportingManager.toString();

                }

                const newMessage = await Message.create({

                    sender: socket.user.id,

                    teamLead: teamLeadId,

                    message,

                    chatType: "TEAM"

                });

                const populated = await Message.findById(newMessage._id)
                    .populate("sender", "fullname email");

                console.log("Sending to:", `team:${teamLeadId}`);

                io.to(`team:${teamLeadId}`).emit(
                    "receiveTeamMessage",
                    populated
                );

            } catch (err) {

                console.log(err);

            }

        });

        // ==========================================
        // Disconnect
        // ==========================================

        socket.on("disconnect", () => {

            console.log(`${socket.user.email} Disconnected`);

        });

    });

};
const cron = require('node-cron');
const User = require('../model/user');
const Attendance = require('../model/attendnce');
const Leave = require('../model/leave');
const roles=require('../config/roles_list');

cron.schedule('59 23 * * *', async () => {
    try {

        console.log('Running Absent Cron...');

        const today = new Date();
        today.setHours(0,0,0,0);

        const users = await User.find({
            $or: [
                {"roles.Intern":4001},
                { "roles.Employee": 3001 },
                { "roles.TeamLead": 2001 }
            ]
        });

        for(const user of users){

            const attendance = await Attendance.findOne({
                employee: user._id,
             
                date: today
            });

            if(attendance) continue;

            const leave = await Leave.findOne({
                employee: user._id,
                
                status: 'Approved',
                fromDate: { $lte: today },
                toDate: { $gte: today }
            });

            if(leave) continue;

            await Attendance.create({
                employee: user._id,
                employeeId: user.employeeId,
                date: today,
                status: 'Absent'
            });
        }

        console.log('Absent Cron Completed');

    } catch(err){
        console.error(err);
    }
});
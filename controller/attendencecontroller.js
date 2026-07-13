const user=require('../model/user');
const attendence=require('../model/attendnce');
const Leave=require('../model/leave');
const checkin = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 🔥 OFFICE START TIME (9:30 AM)
    const officeStart = new Date();
    officeStart.setHours(9, 30, 0, 0);

    const leave = await Leave.findOne({
      employee: req.id,
      status: "Approved",
      fromDate: { $lte: today },
      toDate: { $gte: today }
    });

    if (leave) {
      return res.status(400).json({
        message: "Cannot check-in on leave day"
      });
    }

    const alreadyCheckedIn = await attendence.findOne({
      employee: req.id,
      date: today
    }).exec();

    if (alreadyCheckedIn) {
      return res.status(400).json({
        message: "Already checked today"
      });
    }

    const founduser = await user.findById(req.id).exec();
    if (!founduser) {
      return res.status(404).json({ message: "user not found" });
    }

    // 🔥 determine status
    const now = new Date();
    const status = now > officeStart ? "Late" : "Present";

    const attendencee = await attendence.create({
      employee: req.id,
      employeeId: founduser.employeeId,
      date: today,
      checkIn: now,
      status: status
    });

    return res.status(201).json(attendencee);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "server error" });
  }
};
const checkout=async (req,res)=>{
    try{
        const today=new Date();
        today.setHours(0,0,0,0);
        const attendance=await attendence.findOne({
            employee:req.id,
            date:today
        }).exec()
        if(!attendance){
            return res.status(404).json({"message":"check in not found"});
        }
        if(attendance.checkOut){
            return res.status(400).json({
                "message":"already checked"
            });
        }
        attendance.checkOut=new Date();
        const totalHours=(attendance.checkOut-attendance.checkIn)/(1000*60*60);
        attendance.totalHours=totalHours;
        
        await attendance.save();
        res.json(attendance);
    }
    catch(err){
        console.log(err);
        return res.status(500).json({
        message:'Server Error'
    });
    }
}
const getMyAttendance=async (req,res)=>{
    try{
        const records=await attendence.find({
            employee:req.id
        }).sort({date:-1}).exec();
        res.json(records);
    }
    catch(err){
        console.error(err);
        return res.status(500).json({
        message:'Server Error'
    });
    }
}
const getemployeeattendance=async (req,res)=>{
    try{
        const records=await attendence.find({
            employee:req.params.id
        }).sort({date:-1}).exec();
        if(records.length === 0){
        return res.status(404).json({
        message:'No attendance records found today'
        });
       }
        res.json(records);
    }
    catch(err){
        console.error(err);
        res.status(500).json({"message":"server err"});
    }
}
const gettodayattendance=async (req,res)=>{
    try{
        const today=new Date();
        today.setHours(0,0,0,0);
        const records=await attendence.find({
            date:today
        }).populate('employee','fullname employeeId designation').exec();
        res.json(records);
    }
    catch(err){
        console.error(err);
        return res.status(500).json({
        message:'Server Error'
    });
    }
}
const getempyearlyattendance=async (req,res)=>{
    try{
     const year=parseInt(req.query.year);
     const startDate=new Date(year,0,1);
     const endDate=new Date(year,11,31);
     endDate.setHours(23,59,59,999);
     const records=await attendence.find({
        employee:req.params.id,
        date:{
            $gte:startDate,
            $lte:endDate
        }
     }).exec();
     if(records.length === 0){
    return res.json({
        message:'No records found',
        presentDays:0,
        halfDays:0,
        totalHours:0
    });
     }
     let presentDays=0;
     let halfDays=0;
     let totalHours=0;
     records.forEach(record=>{
        if(record.status=='Present'){
            presentDays++;
        }
        if(record.status=='Half-Day'){
            halfDays++;
        }
        totalHours+=record.totalHours;
     });
     res.json({
        year,
        presentDays,
        halfDays,
        totalHours
     });
    }
    catch(err){
        console.error(err);
        return res.status(500).json({"message":"server error"});
    }
}
const getempmonthlyattendance = async (req, res) => {

    try {

        const month = parseInt(req.query.month);
        const year = parseInt(req.query.year);

        if (!month || !year) {

            return res.status(400).json({
                message: "Month and year are required"
            });

        }

        const startDate = new Date(year, month - 1, 1);

        const endDate = new Date(year, month, 0);
        endDate.setHours(23, 59, 59, 999);

        const records = await attendence.find({

            employee: req.params.id,

            date: {
                $gte: startDate,
                $lte: endDate
            }

        }).exec();

        if (records.length === 0) {

            return res.json({

                message: "No records found",

                presentDays: 0,

                lateDays: 0,

                leaveDays: 0,

                absentDays: 0,

                totalHours: 0

            });

        }

        let presentDays = 0;
        let lateDays = 0;
        let leaveDays = 0;
        let totalHours = 0;

        records.forEach(record => {

            if (record.status === "Present") {

                presentDays++;

            } else if (record.status === "Late") {

                lateDays++;

            } else if (record.status === "Leave") {

                leaveDays++;

            }

            totalHours += record.totalHours || 0;

        });

        const daysInMonth = new Date(year, month, 0).getDate();

        const absentDays = Math.max(
            daysInMonth - (presentDays + lateDays + leaveDays),
            0
        );

        return res.json({

            month,

            year,

            presentDays,

            lateDays,

            leaveDays,

            absentDays,

            totalHours: Number(totalHours.toFixed(2))

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server Error"
        });

    }

};
const getAttendanceStatus = async (req, res) => {

    try {

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        // Check attendance
        const attendance = await attendence.findOne({

            employee: req.id,

            date: {
                $gte: today,
                $lt: tomorrow
            }

        });

        if (attendance) {

            return res.json({

                checkedIn: !!attendance.checkIn,

                checkedOut: !!attendance.checkOut,

                status: attendance.status

            });

        }

        // Check approved leave
        const leave = await Leave.findOne({

            employee: req.id,

            status: "Approved",

            fromDate: { $lte: today },

            toDate: { $gte: today }

        });

        if (leave) {

            return res.json({

                checkedIn: false,

                checkedOut: false,

                status: "Leave"

            });

        }

        return res.json({

            checkedIn: false,

            checkedOut: false,

            status: "Absent"

        });

    }

    catch (err) {

        console.error(err);

        return res.status(500).json({

            message: "Server Error"

        });

    }

};
module.exports={
    checkin,
    checkout,
    getMyAttendance,
    getemployeeattendance,
    gettodayattendance,
    getempyearlyattendance,
    getempmonthlyattendance,
    getAttendanceStatus
    
}
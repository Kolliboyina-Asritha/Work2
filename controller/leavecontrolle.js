const mongoose = require("mongoose");
const Leave = require("../model/leave");
const User = require("../model/user");
const Attendance = require("../model/attendnce");

/* -------------------------------
   CHECK LEAVE CONFLICT MIDDLEWARE
--------------------------------*/
const checkconflict = async (req, res, next) => {
  try {
     console.log("BODY:", req.body);

    const from = new Date(req.body.fromDate);
    const to = new Date(req.body.toDate);

    console.log("FROM:", from);
    console.log("TO:", to);

   

    const isConflict = await Leave.findOne({
      employee: req.id,
      status: { $in: ["Pending", "Approved"] },
      $or: [
        {
          fromDate: { $lte: to },
          toDate: { $gte: from }
        }
      ]
    });

    if (isConflict) {
      return res.status(400).json({
        message: "Leave already exists in this date range"
      });
    }

    next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* -------------------------------
        APPLY LEAVE
--------------------------------*/
const applyLeave = async (req, res) => {
  try {

    const { fromDate, toDate, reason, leaveType } = req.body;


    if (!fromDate || !toDate || !leaveType) {

      return res.status(400).json({
        message: "Missing fields"
      });

    }


    const from = new Date(fromDate);
    const to = new Date(toDate);


    from.setHours(0, 0, 0, 0);
    to.setHours(23, 59, 59, 999);



    const today = new Date();

    today.setHours(0, 0, 0, 0);



    if (from < today) {

      return res.status(400).json({
        message: "Cannot apply leave for past dates"
      });

    }



    if (from > to) {

      return res.status(400).json({
        message: "Invalid date range"
      });

    }



    // Check attendance conflict
    const attendanceExists = await Attendance.findOne({

      employee: req.id,

      date: {
        $gte: from,
        $lte: to
      }

    });



    if (attendanceExists) {

      return res.status(400).json({
        message: "Attendance already exists for one or more selected dates"
      });

    }



    const user = await User.findById(req.id);



    if (!user) {

      return res.status(404).json({
        message: "User not found"
      });

    }



    // Total leave days
    const days =
      Math.floor(
        (to - from) /
        (1000 * 60 * 60 * 24)
      ) + 1;



    // Check leave balance
    const availableBalance =
      user.leaveBalance?.[leaveType] || 0;



    if (availableBalance < days) {

      return res.status(400).json({

        message: "Insufficient leave balance"

      });

    }



    // Every leave starts as Pending
    const status = "Pending";



    const leave = await Leave.create({

      employee: req.id,

      fromDate: from,

      toDate: to,

      reason,

      leaveType,

      status,

      balanceDeducted: false

    });



    return res.status(201).json({

      message: "Leave applied successfully",

      leave

    });



  } catch (err) {

    console.error(err);

    return res.status(500).json({

      message: "Server error"

    });

  }
};

/* -------------------------------
        GET MY LEAVES
--------------------------------*/
const getMyLeaves = async (req, res) => {
  try {
    const leaves = await Leave.find({ employee: req.id })
      .sort({ createdAt: -1 });

    res.json(leaves);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/* -------------------------------
        GET ALL LEAVES
--------------------------------*/
const getAllLeaves = async (req, res) => {

  try {

    const leaves = await Leave.find()

      .populate(
        "employee",
        "fullname email employeeId designation department leaveBalance"
      )

      .sort({
        createdAt: -1
      });

    return res.json(leaves);

  }

  catch (err) {

    console.error(err);

    return res.status(500).json({
      message: "Server error"
    });

  }

};
const getMyLeaveBalance = async (req, res) => {

    try {

        const user = await User.findById(req.id)
            .select("leaveBalance");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.json({
            CL: user.leaveBalance?.CL ?? 0,
            SL: user.leaveBalance?.SL ?? 0,
            PL: user.leaveBalance?.PL ?? 0
        });

    } catch (err) {

        console.error(err);

        return res.status(500).json({
            message: "Server error"
        });

    }

};

/* -------------------------------
     UPDATE LEAVE STATUS (SAFE + ATOMIC)
--------------------------------*/


/* ---------------- UTILITY ---------------- */
const getDatesBetween = (start, end) => {
  const dates = [];
  let current = new Date(start);

  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
};

/* ---------------- APPROVAL LOGIC ---------------- */
const updateLeaveStatus = async (req, res) => {

  const session = await mongoose.startSession();

  session.startTransaction();

  try {

    const { status } = req.body;


    if (!["Approved", "Rejected", "Pending"].includes(status)) {

      await session.abortTransaction();
      session.endSession();

      return res.status(400).json({
        message: "Invalid status"
      });

    }



    const leave = await Leave.findById(req.params.id)
      .session(session);



    if (!leave) {

      await session.abortTransaction();
      session.endSession();

      return res.status(404).json({
        message:"Leave not found"
      });

    }



    if (leave.status === status) {

      await session.abortTransaction();
      session.endSession();

      return res.status(400).json({
        message:`Leave already ${status}`
      });

    }



    const user = await User.findById(
      leave.employee
    ).session(session);



    if (!user) {

      await session.abortTransaction();
      session.endSession();

      return res.status(404).json({
        message:"User not found"
      });

    }



    const days =
      Math.floor(
        (leave.toDate - leave.fromDate) /
        (1000 * 60 * 60 * 24)
      ) + 1;



    const leaveType = leave.leaveType;



    const currentBalance =
      user.leaveBalance?.[leaveType] || 0;



    /*
    ======================================
          APPROVE LEAVE
    ======================================
    */


    if (
      status === "Approved" &&
      !leave.balanceDeducted
    ) {


      const attendanceExists =
        await Attendance.findOne({

          employee: leave.employee,

          date:{
            $gte:leave.fromDate,
            $lte:leave.toDate
          },

          status:{
            $ne:"Leave"
          }

        }).session(session);



      if(attendanceExists){

        await session.abortTransaction();
        session.endSession();


        return res.status(400).json({

          message:
          "Cannot approve leave because attendance already exists."

        });

      }



      if(currentBalance < days){


        await session.abortTransaction();
        session.endSession();


        return res.status(400).json({

          message:"Insufficient leave balance"

        });


      }




      await User.updateOne(

        {
          _id:user._id
        },

        {
          $inc:{
            [`leaveBalance.${leaveType}`]:
            -days
          }
        },

        {
          session
        }

      );



      leave.balanceDeducted = true;



      const dates=[];

      let current=new Date(
        leave.fromDate
      );


      while(current <= leave.toDate){

        dates.push(new Date(current));

        current.setDate(
          current.getDate()+1
        );

      }




      const attendanceOps =
      dates.map(date=>{


        const attendanceDate =
        new Date(date);


        attendanceDate.setHours(
          0,0,0,0
        );



        return {

          updateOne:{

            filter:{
              employee:leave.employee,
              date:attendanceDate
            },


            update:{

              $set:{
                status:"Leave"
              },


              $setOnInsert:{

                employee:leave.employee,

                employeeId:user.employeeId,

                date:attendanceDate,

                checkIn:null,

                checkOut:null,

                totalHours:0

              }

            },


            upsert:true

          }

        };


      });



      await Attendance.bulkWrite(
        attendanceOps,
        {
          session
        }
      );


    }





    /*
    ======================================
       APPROVED -> REJECTED/PENDING
       RESTORE BALANCE
    ======================================
    */


    if(
      leave.balanceDeducted &&
      (status==="Rejected" ||
       status==="Pending")
    ){



      await User.updateOne(

        {
          _id:user._id
        },

        {
          $inc:{
            [`leaveBalance.${leaveType}`]:
            days
          }
        },

        {
          session
        }

      );



      leave.balanceDeducted=false;



      const dates=[];

      let current=new Date(
        leave.fromDate
      );


      while(current <= leave.toDate){

        dates.push(new Date(current));

        current.setDate(
          current.getDate()+1
        );

      }



      const attendanceOps =
      dates.map(date=>{


        const attendanceDate =
        new Date(date);


        attendanceDate.setHours(
          0,0,0,0
        );



        return {

          deleteOne:{

            filter:{

              employee:leave.employee,

              date:attendanceDate,

              status:"Leave"

            }

          }

        };


      });



      await Attendance.bulkWrite(
        attendanceOps,
        {
          session
        }
      );


    }





    /*
    ======================================
          UPDATE STATUS
    ======================================
    */


    leave.status=status;


    await leave.save({
      session
    });



    await session.commitTransaction();

    session.endSession();



    return res.status(200).json({

      message:
      `Leave ${status.toLowerCase()} successfully`,

      leave

    });



  }
  catch(err){


    await session.abortTransaction();

    session.endSession();


    console.error(err);


    return res.status(500).json({

      message:"Server error"

    });


  }

};
/* -------------------------------
     CALENDAR VIEW
--------------------------------*/
const getCalendarLeaves = async (req, res) => {
  try {
    const { month, year } = req.query;

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    end.setHours(23, 59, 59, 999);

    const leaves = await Leave.find({
      status: "Approved",
      fromDate: { $lte: end },
      toDate: { $gte: start }
    }).populate("employee", "fullname employeeId");

    res.json(leaves);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  checkconflict,
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  getMyLeaveBalance,
  updateLeaveStatus,
  getCalendarLeaves
};
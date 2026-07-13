const express=require('express');
const router=express.Router();
const attendencecontroller=require('../../controller/attendencecontroller');
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.post('/checkin',verifyJWT,attendencecontroller.checkin);
router.put('/checkout',verifyJWT,attendencecontroller.checkout);
router.get('/my-attendance',verifyJWT,attendencecontroller.getMyAttendance);
router.get(
    "/status",
    verifyJWT,
    attendencecontroller.getAttendanceStatus
);
router.get('/employee/:id',verifyJWT,verifyRoles(5120,1984),attendencecontroller.getemployeeattendance);
router.get('/today',
    verifyJWT,verifyRoles(5120,1984),
    attendencecontroller.gettodayattendance
);

router.get('/employee/:id/monthly',
    verifyJWT,verifyRoles(5120,1984),
    attendencecontroller.getempmonthlyattendance
);

router.get('/employee/:id/yearly',
    verifyJWT,verifyRoles(5120,1984),
    attendencecontroller.getempyearlyattendance
);

module.exports=router;

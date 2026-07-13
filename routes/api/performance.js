const express=require('express');
const router=express.Router();
const performancecontoller=require('../../controller/performancecontroller');
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.use(verifyJWT);
router.post('/calculate/:employeeId',verifyRoles(5120,1984,2001),performancecontoller.calculatePerformance);
router.get('/',performancecontoller.getAllPerformance);
router.get('/team',verifyJWT,performancecontoller.getTeamPerformance);
router.get('/me',performancecontoller.getMyPerformance);
router.get('/history/:employeeId',verifyRoles(5120,1984),performancecontoller.getPerformanceHistory);
router.get('/overall/:employeeId',verifyRoles(5120,1984),performancecontoller.getOverallPerformance);
router.get('/leaderboard/monthly',performancecontoller.getMonthlyLeaderboard);
router.get('/leaderboard/all-time',verifyRoles(5120,1984),performancecontoller.getAllTimeLeaderboard);
router.get('/leaderboard/attendance',verifyRoles(5120,1984),performancecontoller.getAttendanceLeaderboard);
router.get('/leaderboard/tasks',verifyRoles(5120,1984),performancecontoller.getTaskLeaderboard);
router.get('/:employeeId',verifyRoles(5120,1984),performancecontoller.getPerformance);

module.exports=router;
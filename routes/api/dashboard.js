const express = require("express");
const router = express.Router();
const dashboardController = require("../../controller/dashboardcontroller");
const verifyJWT = require("../../middleware/verifyJWT");
const verifyRoles=require('../../middleware/verifyRoles');
router.use(verifyJWT);

router.get("/", dashboardController.getDashboard);


module.exports = router;
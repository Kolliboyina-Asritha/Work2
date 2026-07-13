const express=require("express");
const router=express.Router();

const profileController=require("../../controller/profilecontroller");
const verifyJWT=require("../../middleware/verifyJWT");

router.use(verifyJWT);

router.get("/",profileController.getProfile);

router.put("/",profileController.updateProfile);
router.get(
    "/navbar",
    verifyJWT,
    profileController.getNavbarData
);

module.exports=router;
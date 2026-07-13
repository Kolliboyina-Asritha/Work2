const express=require('express');
const router=express.Router();

const refreshTokenController=require('../../controller/refreshcontroller');
router.get('/',refreshTokenController.handlerefreshtoken);
router.post('/',refreshTokenController.handlerefreshtoken);


module.exports=router;
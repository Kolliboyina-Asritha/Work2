const express=require('express');
const router=express.Router();
const empcontroller=require('../../controller/employeecontroller');
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.get('/profile',empcontroller.getmyprofile);
router.patch('/profile',empcontroller.updatemyprofile);
router.get('/my-manager',empcontroller.getmymanager);
router.get('/',verifyRoles(5120,1984),empcontroller.getallemployees);
router.get('/:employeeId',verifyRoles(5120,1984,2001),empcontroller.getempbyempid);
router.get('/:id',verifyRoles(5120,1984,2001),empcontroller.getemployid);
router.patch('/:id/manager',verifyRoles(5120, 1984),empcontroller.assignteamlead);
router.patch('/:id/deactive',verifyRoles(5120),empcontroller.deactivateemp);
router.put("/:id",verifyRoles(5120, 1984),empcontroller.updateEmployee);

module.exports=router;
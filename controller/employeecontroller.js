
const user=require('../model/user');
const getmyprofile=async (req,res)=>{
    try{
       const founduser=await user.findById(req.id).select('-password,-refreshToken').exec();

       if(!founduser){
          return res.status(404).json({"message":"no user found"});
       }
       res.json(founduser);
    }
    catch(err){
        console.error(err);
    }
}
const updatemyprofile=async (req,res)=>{
    try{
        const {phoneNumber, profilePicture}=req.body;
      const founduser=await user.findById(req.id).exec();
      if(!founduser){
        return res.status(404).json({"message":"no user found"});
      }
    
      if(phoneNumber){
        founduser.phoneNumber = phoneNumber;
      }
      if(profilePicture){
        founduser.profilePicture=profilePicture;
      }
      await founduser.save();
      res.json({
            message: 'Profile updated successfully'
       });
    }
     catch(err){
        console.error(err);
    }
}
const getallemployees=async (req,res)=>{
    try{
        const employees=await user.find().select('-password,-refreshToken').populate('reportingManager', 'fullname email employeeId').exec();
        res.json(employees);
    }
     catch(err){
        console.error(err);
    }
}
const getemployid=async (req,res)=>{
    try{
        const founduser=await user.findById(req.params.id).select('-password,-refreshToken').exec();
        if(!founduser){
         return res.status(404).json({"message":"no user found"});
        }
        res.json(founduser);
    }
     catch(err){
        console.error(err);
    }
}
const assignteamlead=async (req,res)=>{
    try{
       const {managerId}=req.body;
       const employee=await user.findById(req.params.id).exec();
       if(!employee){
        return res.status(404).json({"message":"no user found"});
       }
       const manager=await user.findById(managerId).exec();
       if(!manager){
        return res.status(404).json({"message":"no manager found"});
       }
       if(employee._id.toString() === managerId){
    return res.status(400).json({
        message: 'Employee cannot be their own manager'
    });
     }
       const isteamlead=manager.roles?.TeamLead;
       if(!isteamlead){
        return res.status(400).json({"message":"selected user is not a manager"});
       }
       employee.reportingManager=managerId;
       await employee.save();
        res.json({
            message: 'Reporting manager assigned successfully'
        });
        }
    catch(err){
        console.error(err);
    }
}
const deactivateemp=async (req,res)=>{
    try{
        const founduser=await user.findById(req.params.id).exec();
        if(!founduser){
        return res.status(404).json({"message":"no user found"});
       }
       if(!founduser.isActive){
    return res.status(400).json({
        message: 'Employee already inactive'
    });
      }
       founduser.isActive=false;
       await founduser.save();
       res.json({"message":"deactivated emp"});
    }
     catch(err){
        console.error(err);
    }

}
const getmymanager=async (req,res)=>{
    try{
    const founduser = await user.findById(req.id)
            .populate(
                'reportingManager','fullname email employeeId designation'
            )
            .select('reportingManager')
            .exec();
    if(!founduser){
        return res.status(404).json({"message":"no user found"});
    }
    if(!founduser.reportingManager){
    return res.status(404).json({
        message: 'No manager assigned'
    });
    }
    res.json(founduser.reportingManager);
   }
   catch(err){
        console.error(err);
    }
}
const getempbyempid=async (req,res)=>{
    const foundUser=await user.findOne({
        employeeId:req.params.employeeId
    });
    if(!foundUser){
        return res.status(404).json({"message":"employee not found"});
    }
    res.json(foundUser);
}
const updateEmployee = async (req, res) => {
    try {
        console.log("Params:", req.params.id);
        console.log("Body:", req.body);
        const employee = await user.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }
        const {
            fullname,
            phoneNumber,
            department,
            designation,
            employeeId,
            reportingManager,
            isActive,
            roles
        } = req.body;
        if (fullname !== undefined)
            employee.fullname = fullname;
        if (phoneNumber !== undefined)
            employee.phoneNumber = phoneNumber;
        if (department !== undefined)
            employee.department = department;
        if (designation !== undefined)
            employee.designation = designation;
        if (employeeId !== undefined)
            employee.employeeId = employeeId;
        if (reportingManager !== undefined)
            employee.reportingManager = reportingManager;
        if (isActive !== undefined)
            employee.isActive = isActive;
        if (roles !== undefined)
            employee.roles = roles;

        console.log("Before save:", employee);
        await employee.save();
        res.json({
            message: "Employee updated successfully",
            employee
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({
            message: err.message
        });
    }
}
module.exports={
    getmyprofile,
    updatemyprofile,
    getallemployees,
    getemployid,
    assignteamlead,
    deactivateemp,
    getmymanager,
    getempbyempid,
    updateEmployee
}
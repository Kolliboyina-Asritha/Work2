const express=require('express');
const router=express.Router();
const announcementcontroller=require('../../controller/announcementscontroller');
const verifyJWT=require('../../middleware/verifyJWT');
const verifyRoles=require('../../middleware/verifyRoles');
router.post('/',verifyJWT,verifyRoles(5120,1984),announcementcontroller.createAnnouncement);
router.get('/',verifyJWT,announcementcontroller.getAllAnnouncements);
router.get('/:id',verifyJWT,announcementcontroller.getAnnouncementById);
router.put('/:id',verifyJWT,verifyRoles(5120,1984),announcementcontroller.updateAnnouncement);
router.delete('/:id',verifyJWT,verifyRoles(5120,1984),announcementcontroller.deleteAnnouncement);

module.exports=router;
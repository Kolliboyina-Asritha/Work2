require('dotenv').config(); 
const express=require('express');
const corsOptions=require('./config/corsOptions');
const app=express();
const http = require("http");
const { Server } = require("socket.io");
const path=require('path');
const verifyJWT=require('./middleware/verifyJWT');

const mongoose=require('mongoose');
const cors=require('cors');
const connectDB=require('./config/dbconn');

const cookieParser=require('cookie-parser');
const PORT=process.env.PORT||6006;
connectDB();

app.use(cors(corsOptions));

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin:[ "http://localhost:5173","https://workpulsehrms.netlify.app"
            ],
             credentials: true
    }
});
app.set("io", io);
require("./socket/socket")(io);
app.use(express.urlencoded({ extended:false }));


app.use(express.json());
app.use(cookieParser());
app.use('/',express.static(path.join(__dirname,'public')));
app.use('/',require('./routes/root'));
require('./cron/absentcron');

app.use('/register',require('./routes/api/register'));
app.use('/auth',require('./routes/api/auth'));
app.use('/refresh',require('./routes/api/refresh'));
app.use('/logout',require('./routes/api/logout'));
app.use('/',require('./routes/api/password'));
app.use('/verify-email',require('./routes/api/emaiverification'));
app.use('/resend-verification',require('./routes/api/resendemail'));
app.use('/emp',verifyJWT,require('./routes/api/employee'));
app.use('/attendance',require('./routes/api/attendence'));
app.use('/leave',require('./routes/api/leave'));
app.use('/projects',require('./routes/api/project'));
app.use('/milestones',require('./routes/api/milestone'));
app.use('/task',require('./routes/api/task'));
app.use('/performance',require('./routes/api/performance'));
app.use('/dashboard',require('./routes/api/dashboard'));
app.use('/profile',require('./routes/api/proile'));
app.use("/chat", require("./routes/api/message"));
app.use("/conversation", require("./routes/api/conversation"));
app.use("/announcements",require('./routes/api/announcement'));
app.use("/api/test", require("./routes/testroutes"));
app.use("/attendance",require('./routes/api/attendancedashboard'));
app.use("/teamleads",require('./routes/api/teamlead'));
app.use("/teammembers",require('./routes/api/teammembers'));
app.use("/leave-dashboard",require('./routes/api/leavedashboard'));
mongoose.connection.once('open',()=>{
    console.log('connected to mongodb');
    server.listen(PORT,()=>console.log(`server running on ${PORT}`));
})

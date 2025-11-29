const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();

app.use(express.json());
app.use(cors());

// 1. CONNECTION
mongoose.connect('mongodb://127.0.0.1:27017/careerConnect')
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB Connection Error:", err));

// 2. SCHEMAS
const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    role: { type: String, required: true }, // 'student' or 'admin'
    otp: { type: String } // NEW: Stores the 4-digit OTP temporarily
});

const ResourceSchema = new mongoose.Schema({
    title: String,
    category: String,
    content: String
});

const CounselorSchema = new mongoose.Schema({
    name: String,
    expertise: String,
    availableTime: String
});

const BookingSchema = new mongoose.Schema({
    studentId: String,
    studentName: String,
    counselorName: String,
    date: String,
    status: { type: String, default: 'Confirmed' }
});

const MessageSchema = new mongoose.Schema({
    senderId: String,
    senderName: String,
    receiverId: String,
    content: String,
    timestamp: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Resource = mongoose.model('Resource', ResourceSchema);
const Counselor = mongoose.model('Counselor', CounselorSchema);
const Booking = mongoose.model('Booking', BookingSchema);
const Message = mongoose.model('Message', MessageSchema);

// 3. ROUTES

// --- AUTH (SIGNUP) ---
app.post('/api/signup', async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
        if (!role) return res.status(400).json({ message: "Role is required" });
        const newUser = new User({ name, email, password, role });
        await newUser.save();
        res.json({ message: "User registered successfully!" });
    } catch (err) {
        res.status(400).json({ message: "Email likely already exists." });
    }
});

// --- AUTH (NORMAL LOGIN - For Students) ---
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email, password });
        if (user) {
            // Prevent Admin from using this route (they must use OTP)
            if (user.role === 'admin') {
                return res.status(400).json({ message: "Admins must use the Admin Login flow (OTP)." });
            }
            res.json({ 
                message: "Login successful", 
                user: { id: user._id, name: user.name, role: user.role } 
            });
        } else {
            res.status(400).json({ message: "Invalid Credentials" });
        }
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});

// --- AUTH (ADMIN OTP STEP 1: GENERATE) ---
app.post('/api/admin-login-init', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email, password });
        
        if (!user || user.role !== 'admin') {
            return res.status(400).json({ message: "Invalid Admin Credentials" });
        }

        // Generate 4-digit OTP
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        user.otp = otp;
        await user.save();

        // SIMULATE EMAIL SENDING (Logs to VS Code Terminal)
        console.log("========================================");
        console.log(`📧 EMAIL SIMULATION TO: ${email}`);
        console.log(`🔐 YOUR ADMIN OTP IS: ${otp}`);
        console.log("========================================");

        res.json({ message: "OTP Sent to Email", email: email });
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});

// --- AUTH (ADMIN OTP STEP 2: VERIFY) ---
app.post('/api/admin-login-verify', async (req, res) => {
    const { email, otp } = req.body;
    try {
        const user = await User.findOne({ email });
        
        if (!user || user.otp !== otp) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        // Clear OTP after success
        user.otp = null;
        await user.save();

        res.json({ 
            message: "Login successful", 
            user: { id: user._id, name: user.name, role: user.role } 
        });
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});

// --- ADMIN FEATURES ---
app.get('/api/students', async (req, res) => {
    try {
        const students = await User.find({ role: 'student' });
        res.json(students);
    } catch (err) {
        res.status(500).json({ message: "Error fetching students" });
    }
});

// --- CHAT HELPERS ---
// New Route: Find an Admin for the student to chat with
app.get('/api/get-admin', async (req, res) => {
    try {
        const admin = await User.findOne({ role: 'admin' });
        if (admin) {
            res.json(admin);
        } else {
            res.status(404).json({ message: "No admin found" });
        }
    } catch (err) {
        res.status(500).json({ message: "Error" });
    }
});

app.post('/api/messages', async (req, res) => {
    const msg = new Message(req.body);
    await msg.save();
    res.json(msg);
});

app.get('/api/messages', async (req, res) => {
    const { user1, user2 } = req.query;
    const messages = await Message.find({
        $or: [
            { senderId: user1, receiverId: user2 },
            { senderId: user2, receiverId: user1 }
        ]
    }).sort({ timestamp: 1 });
    res.json(messages);
});

// --- RESOURCES & BOOKINGS ---
app.get('/api/resources', async (req, res) => {
    const resources = await Resource.find();
    res.json(resources);
});
app.post('/api/resources', async (req, res) => {
    const newResource = new Resource(req.body);
    await newResource.save();
    res.json(newResource);
});
app.get('/api/counselors', async (req, res) => {
    let counselors = await Counselor.find();
    if (counselors.length === 0) {
        await Counselor.insertMany([
            { name: "Dr. Anjali Verma", expertise: "Psychology", availableTime: "10:00 AM" },
            { name: "Mr. Raj Sharma", expertise: "Engineering", availableTime: "2:00 PM" }
        ]);
        counselors = await Counselor.find();
    }
    res.json(counselors);
});
app.post('/api/book', async (req, res) => {
    try {
        const newBooking = new Booking(req.body);
        await newBooking.save();
        res.json({ message: "Booking Confirmed" });
    } catch (err) {
        res.status(500).json({ message: "Booking Failed" });
    }
});
app.get('/api/bookings', async (req, res) => {
    const bookings = await Booking.find();
    res.json(bookings);
});

app.listen(5000, () => console.log("🚀 Server running on port 5000"));
const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer'); 
const path = require('path');

const upload = multer();
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'templates'))); // Templates folder link karne ke liye

// --- MySQL Connection ---
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: '12345678',      
    database: 'medical_db' 
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL Database ✅');
});

// --- API Routes ---

// 1. User Registration
app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
        db.query(sql, [username, email, hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ message: "Email already exists!" });
                }
                return res.status(500).json({ message: "Database error" });
            }
            res.status(201).json({ message: "Registration Successful! Now Login." });
        });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

// 2. User Login
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const sql = "SELECT * FROM users WHERE email = ?";
    db.query(sql, [email], async (err, results) => {
        if (err) return res.status(500).json({ message: "Database error" });
        if (results.length === 0) return res.status(404).json({ message: "User not found!" });

        const user = results[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (isMatch) {
            res.json({
                message: "Login Successful!",
                user: {
                    username: user.username,
                    email: user.email
                }
            });
        } else {
            res.status(401).json({ message: "Invalid Password!" });
        }
    });
});

// 3. Save Prediction Result (FIXED: age replaced with patient_name)
app.post('/predict', (req, res) => {
    const { username, patient_name, radius_mean, texture_mean, perimeter_mean, area_mean, smoothness_mean } = req.body;

    // Logic: Agar radius_mean 15 se zyada hai toh Malignant
    const predictionResult = parseFloat(radius_mean) > 15 ? "Malignant" : "Benign";

    // SQL update kiya gaya hai age ki jagha patient_name insert karne ke liye
    const sql = "INSERT INTO predictions (username, patient_name, radius_mean, texture_mean, perimeter_mean, area_mean, smoothness_mean, result) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
    
    db.query(sql, [username, patient_name, radius_mean, texture_mean, perimeter_mean, area_mean, smoothness_mean, predictionResult], (err, result) => {
        if (err) {
            console.error("SQL Error Details:", err); // Debugging ke liye full error console me print hoga
            return res.status(500).json({ message: "Database error during prediction saving" });
        }
        res.status(201).json({ 
            status: predictionResult, // Yahan key ko 'status' rakha taaki HTML code match kare
            message: "Result saved!", 
            id: result.insertId 
        });
    });
});

// 4. Get User Prediction History (FIXED FOR PROFILE TABLE)
app.get('/history/:username', (req, res) => {
    const username = req.params.username;
    const sql = "SELECT * FROM predictions WHERE username = ? ORDER BY created_at DESC";

    db.query(sql, [username], (err, results) => {
        if (err) return res.status(500).json({ message: "Database error" });
        res.json(results);
    });
});

// 5. Get User Profile
app.get('/profile/:username', (req, res) => {
    const username = req.params.username;
    const sql = "SELECT username, email FROM users WHERE username = ?";
    db.query(sql, [username], (err, result) => {
        if (err) return res.status(500).json({ message: "Database error" });
        if (result.length === 0) return res.status(404).json({ message: "User not found" });
        res.json(result[0]);
    });
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT} 🚀`);
});
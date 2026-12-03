const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '5mb' }));

// Connect to MongoDB.
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unitrade';

mongoose.connect(mongoUri)
  .then(() => console.log(`Connected to MongoDB: ${mongoose.connection.name}`))
  .catch((err) => console.error('MongoDB connection error:', err));

// Student account schema.
const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  faculty: { type: String, default: 'Faculty of Science' },
  password: { type: String, required: true },
  role: { type: String, default: 'student' }
});

const User = mongoose.model('User', userSchema);

// Account and password reset routes.

// Register a new account.
app.post('/api/register', async (req, res) => {
  try {
    const { fullName, email, studentId, faculty, password } = req.body;
    if (!fullName || !email || !studentId || !password) {
      return res.status(400).json({ success: false, message: 'Complete all required fields.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'This email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      fullName,
      email,
      studentId,
      faculty: faculty || 'Faculty of Science',
      password: hashedPassword
    });

    await newUser.save();
    res.status(201).json({ success: true, message: 'Account created successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'An error occurred while registering.' });    git add README.md backend/server.js backend/package.json backend/.env.example my-app/.env.example my-app/src/api.js my-app/src/Login.jsx my-app/src/Marketplace.jsx my-app/src/Profile.jsx my-app/src/Register.jsx
    git commit -m "Prepare app for production deployment"
    git push origin main
  }
});

// Sign in.
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        studentId: user.studentId,
        faculty: user.faculty,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'A server error occurred.' });
  }
});

// Reset a password using the registered email and student ID.
app.post('/api/reset-password', async (req, res) => {
  try {
    const { email, studentId, newPassword } = req.body;
    if (!email || !studentId || !newPassword) {
      return res.status(400).json({ success: false, message: 'Complete all required fields.' });
    }

    const user = await User.findOne({ email, studentId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'The university email and student ID do not match.'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated. You can now sign in.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'A server error occurred.' });
  }
});

// Marketplace listing schema.
const itemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, default: 1 },
  category: { type: String, default: 'Textbooks' },
  condition: { type: String, default: 'Good' },
  description: { type: String },
  image: { type: String, default: '' },
  sellerEmail: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  requests: [
    {
      buyerEmail: String,
      sellerReply: { type: String, default: '' },
      status: { type: String, enum: ['pending', 'completed'], default: 'pending' }
    }
  ],
  reviews: [
    {
      reviewerEmail: { type: String, required: true },
      reviewerName: { type: String, default: 'Student' },
      rating: { type: Number, min: 1, max: 5, required: true },
      comment: { type: String, default: '' },
      createdAt: { type: Date, default: Date.now }
    }
  ]
});

const Item = mongoose.model('Item', itemSchema);

// Marketplace listing routes.

// List marketplace items.
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load marketplace items.' });
  }
});

// Create a marketplace item.
app.post('/api/items', async (req, res) => {
  try {
    const newItem = new Item(req.body);
    await newItem.save();
    res.status(201).json({ success: true, item: newItem });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Unable to create marketplace item.' });
  }
});

// Update a marketplace item, request, or reply.
app.put('/api/items/:id', async (req, res) => {
  try {
    const updatedItem = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, item: updatedItem });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Unable to update marketplace item.' });
  }
});

// Delete a marketplace item.
app.delete('/api/items/:id', async (req, res) => {
  try {
    await Item.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Marketplace item deleted.' });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Unable to delete marketplace item.' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));


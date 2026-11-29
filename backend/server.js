const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// الاتصال بقاعدة البيانات المحلية MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/unitrade')
  .then(() => console.log('Connected to MongoDB (unitrade)'))
  .catch((err) => console.error('MongoDB connection error:', err));

// 1. شكل بيانات الطالب (User Schema)
const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  faculty: { type: String, default: 'Faculty of Science' },
  password: { type: String, required: true },
  role: { type: String, default: 'student' }
});

const User = mongoose.model('User', userSchema);

// 2. مسارات الحسابات (Authentication & Reset Password)

// إنشاء حساب جديد
app.post('/api/register', async (req, res) => {
  try {
    const { fullName, email, studentId, faculty, password } = req.body;
    if (!fullName || !email || !studentId || !password) {
      return res.status(400).json({ success: false, message: 'املأ جميع الحقول المطلوبة!' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'هذا الإيميل مسجل بالفعل!' });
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
    res.status(201).json({ success: true, message: 'تم إنشاء الحساب بنجاح!' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'حدث خطأ أثناء التسجيل' });
  }
});

// تسجيل الدخول
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'الإيميل أو كلمة المرور غير صحيحة' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'الإيميل أو كلمة المرور غير صحيحة' });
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
    res.status(500).json({ success: false, message: 'حدث خطأ في السيرفر' });
  }
});

// إعادة تعيين كلمة المرور باستخدام الإيميل والرقم الجامعي
app.post('/api/reset-password', async (req, res) => {
  try {
    const { email, studentId, newPassword } = req.body;
    if (!email || !studentId || !newPassword) {
      return res.status(400).json({ success: false, message: 'املأ جميع الحقول المطلوبة!' });
    }

    const user = await User.findOne({ email, studentId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'الإيميل الجامعي أو الرقم الجامعي (Student ID) غير متطابق!'
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح! سجل دخولك الآن.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'حدث خطأ في السيرفر' });
  }
});

// 3. شكل بيانات المنتج المعروض للبيع (Item Schema)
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
      sellerReply: { type: String, default: '' }
    }
  ]
});

const Item = mongoose.model('Item', itemSchema);

// 4. مسارات المنتجات (Marketplace CRUD)

// عرض كل المنتجات (Read)
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'خطأ في جلب المنتجات' });
  }
});

// إضافة منتج جديد (Create)
app.post('/api/items', async (req, res) => {
  try {
    const newItem = new Item(req.body);
    await newItem.save();
    res.status(201).json({ success: true, item: newItem });
  } catch (error) {
    res.status(400).json({ success: false, message: 'خطأ في إضافة المنتج' });
  }
});

// تعديل منتج أو تحديث الحجز والرد (Update)
app.put('/api/items/:id', async (req, res) => {
  try {
    const updatedItem = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, item: updatedItem });
  } catch (error) {
    res.status(400).json({ success: false, message: 'خطأ في تعديل المنتج' });
  }
});

// حذف منتج (Delete)
app.delete('/api/items/:id', async (req, res) => {
  try {
    await Item.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'تم حذف المنتج' });
  } catch (error) {
    res.status(400).json({ success: false, message: 'خطأ في حذف المنتج' });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));


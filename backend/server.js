const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '5mb' }));

// Connect to MongoDB.
const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unitrade';
let mongoConnectionPromise;

const connectToDatabase = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();

  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
      .then(() => {
        console.log(`Connected to MongoDB: ${mongoose.connection.name}`);
      })
      .catch((error) => {
        mongoConnectionPromise = null;
        throw error;
      });
  }

  return mongoConnectionPromise;
};

app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error('MongoDB connection failed; API request was not handled.', error.name);
    res.status(503).json({ success: false, message: 'The database is temporarily unavailable.' });
  }
});

// Student account schema.
const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  faculty: { type: String, default: 'Faculty of Science' },
  password: { type: String, required: true },
  role: { type: String, default: 'student' },
  whatsappNumber: { type: String, trim: true, default: '' }
});

const User = mongoose.model('User', userSchema);
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET must be set to a secret of at least 32 bytes. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
}

const normalizeWhatsAppNumber = (value) => {
  if (!value || !String(value).trim()) return '';

  const cleaned = String(value).trim().replace(/[\s()-]/g, '');
  if (/^01[0125]\d{8}$/.test(cleaned)) return `+20${cleaned.slice(1)}`;

  const digits = cleaned.replace(/^\+/, '');
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
};

const authenticateUser = async (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return res.status(401).json({ success: false, message: 'Sign in to continue.' });
  }

  let tokenPayload;
  try {
    tokenPayload = jwt.verify(tokenMatch[1], jwtSecret);
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Your session is invalid or has expired. Sign in again.' });
  }

  if (!tokenPayload.sub) {
    return res.status(401).json({ success: false, message: 'Your session is invalid. Sign in again.' });
  }

  const user = await User.findById(tokenPayload.sub);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Your account could not be found. Sign in again.' });
  }

  req.user = user;
  next();
};

// Account and password reset routes.

// Register a new account.
app.post('/api/register', async (req, res) => {
  try {
    const { fullName, email, studentId, faculty, password, whatsappNumber } = req.body;
    if (!fullName || !email || !studentId || !password) {
      return res.status(400).json({ success: false, message: 'Complete all required fields.' });
    }

    const normalizedWhatsAppNumber = normalizeWhatsAppNumber(whatsappNumber);
    if (normalizedWhatsAppNumber === null) {
      return res.status(400).json({ success: false, message: 'Enter a valid WhatsApp number with country code.' });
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
      password: hashedPassword,
      whatsappNumber: normalizedWhatsAppNumber
    });

    await newUser.save();
    res.status(201).json({ success: true, message: 'Account created successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'An error occurred while registering.' });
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
        role: user.role,
        whatsappNumber: user.whatsappNumber || '',
        token: jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '7d' })
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'A server error occurred.' });
  }
});

app.put('/api/profile', authenticateUser, async (req, res) => {
  try {
    const normalizedWhatsAppNumber = normalizeWhatsAppNumber(req.body.whatsappNumber);
    if (normalizedWhatsAppNumber === null) {
      return res.status(400).json({ success: false, message: 'Enter a valid WhatsApp number with country code.' });
    }

    req.user.whatsappNumber = normalizedWhatsAppNumber;
    await req.user.save();
    res.json({
      success: true,
      user: { whatsappNumber: req.user.whatsappNumber }
    });
  } catch (error) {
    console.error('Unable to update WhatsApp number:', error);
    res.status(500).json({ success: false, message: 'Unable to update your WhatsApp number.' });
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

const orderSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  itemTitle: { type: String, required: true },
  itemPrice: { type: Number, required: true },
  buyerName: { type: String, required: true },
  buyerEmail: { type: String, required: true },
  sellerName: { type: String, required: true },
  sellerEmail: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled', 'declined'],
    default: 'pending'
  },
  createdAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', orderSchema);

// Marketplace listing routes.

app.get('/api/orders/mine', authenticateUser, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [
        { buyerEmail: req.user.email },
        { sellerEmail: req.user.email }
      ]
    })
      .select('itemId itemTitle itemPrice buyerName buyerEmail sellerName sellerEmail status createdAt')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, orders });
  } catch (error) {
    console.error('Unable to load order history:', error);
    res.status(500).json({ success: false, message: 'Unable to load your order history.' });
  }
});

// List marketplace items.
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json({ success: true, items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Unable to load marketplace items.' });
  }
});

app.get('/api/items/:id/contacts', authenticateUser, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Marketplace item not found.' });
    }

    if (req.user.email === item.sellerEmail) {
      const buyerEmails = [...new Set(
        item.requests
          .filter((request) => ['pending', 'completed'].includes(request.status))
          .map((request) => request.buyerEmail)
      )];
      const buyers = await User.find({ email: { $in: buyerEmails } })
        .select('email fullName whatsappNumber');
      return res.json({
        success: true,
        seller: null,
        buyers: buyers.map((buyer) => ({
          email: buyer.email,
          fullName: buyer.fullName,
          whatsappNumber: buyer.whatsappNumber || ''
        }))
      });
    }

    const seller = await User.findOne({ email: item.sellerEmail })
      .select('email fullName whatsappNumber');
    if (!seller) {
      return res.status(404).json({ success: false, message: 'Seller account could not be found.' });
    }

    res.json({
      success: true,
      seller: {
        email: seller.email,
        fullName: seller.fullName,
        whatsappNumber: seller.whatsappNumber || ''
      },
      buyers: []
    });
  } catch (error) {
    console.error('Unable to load item contact details:', error);
    res.status(500).json({ success: false, message: 'Unable to load WhatsApp contact details.' });
  }
});

// Create a marketplace item.
app.post('/api/items', authenticateUser, async (req, res) => {
  try {
    const newItem = new Item({ ...req.body, sellerEmail: req.user.email });
    await newItem.save();
    res.status(201).json({ success: true, item: newItem });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Unable to create marketplace item.' });
  }
});

// Reserve an item and save the buyer/seller details in the orders collection.
app.post('/api/orders/reserve', authenticateUser, async (req, res) => {
  const { itemId } = req.body;
  const buyer = req.user;
  const buyerEmail = buyer.email;
  if (!itemId || !mongoose.Types.ObjectId.isValid(itemId)) {
    return res.status(400).json({ success: false, message: 'A valid item is required.' });
  }

  try {
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'This item is no longer available.' });
    }

    if (item.sellerEmail === buyerEmail) {
      return res.status(400).json({ success: false, message: 'You cannot reserve your own listing.' });
    }

    const seller = await User.findOne({ email: item.sellerEmail });
    if (!seller) {
      return res.status(404).json({ success: false, message: 'Seller account could not be found.' });
    }

    const updatedItem = await Item.findOneAndUpdate(
      {
        _id: itemId,
        quantity: { $gt: 0 },
        'requests.buyerEmail': { $ne: buyerEmail }
      },
      {
        $inc: { quantity: -1 },
        $push: { requests: { buyerEmail, sellerReply: '', status: 'pending' } }
      },
      { new: true }
    );
    if (!updatedItem) {
      return res.status(409).json({
        success: false,
        message: 'This item is out of stock or you already reserved it.'
      });
    }

    try {
      const order = await Order.create({
        itemId: item._id,
        itemTitle: item.title,
        itemPrice: item.price,
        buyerName: buyer.fullName,
        buyerEmail: buyer.email,
        sellerName: seller.fullName,
        sellerEmail: seller.email
      });
      return res.status(201).json({ success: true, order, item: updatedItem });
    } catch (error) {
      await Item.updateOne(
        { _id: itemId, 'requests.buyerEmail': buyerEmail },
        {
          $inc: { quantity: 1 },
          $pull: { requests: { buyerEmail } }
        }
      );
      throw error;
    }
  } catch (error) {
    console.error('Unable to create reservation order:', error);
    res.status(500).json({ success: false, message: 'Unable to save this reservation.' });
  }
});

// Cancel a reservation and mark its saved order as cancelled.
app.post('/api/orders/cancel', authenticateUser, async (req, res) => {
  const { itemId } = req.body;
  const buyerEmail = req.user.email;
  if (!itemId || !mongoose.Types.ObjectId.isValid(itemId)) {
    return res.status(400).json({ success: false, message: 'A valid item is required.' });
  }

  let order;
  try {
    order = await Order.findOneAndUpdate(
      { itemId, buyerEmail, status: 'pending' },
      { status: 'cancelled' },
      { new: true }
    );

    const item = await Item.findOneAndUpdate(
      { _id: itemId, 'requests.buyerEmail': buyerEmail },
      {
        $inc: { quantity: 1 },
        $pull: { requests: { buyerEmail } }
      },
      { new: true }
    );
    if (!item) {
      if (order) await Order.updateOne({ _id: order._id }, { status: 'pending' });
      return res.status(409).json({ success: false, message: 'This reservation could not be found.' });
    }

    res.json({ success: true, item });
  } catch (error) {
    if (order) await Order.updateOne({ _id: order._id }, { status: 'pending' });
    console.error('Unable to cancel reservation:', error);
    res.status(500).json({ success: false, message: 'Unable to cancel this reservation.' });
  }
});

// Update a marketplace item, request, reply, or review.
app.put('/api/items/:id', authenticateUser, async (req, res) => {
  try {
    const previousItem = await Item.findById(req.params.id);
    if (!previousItem) {
      return res.status(404).json({ success: false, message: 'Marketplace item not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = previousItem.sellerEmail === req.user.email;
    const isReviewUpdate = Object.keys(req.body).length === 1 && Array.isArray(req.body.reviews);
    if (!isAdmin && !isOwner && !isReviewUpdate) {
      return res.status(403).json({ success: false, message: 'You do not have permission to edit this listing.' });
    }
    if (isReviewUpdate && previousItem.sellerEmail === req.user.email) {
      return res.status(403).json({ success: false, message: 'You cannot review your own listing.' });
    }

    let update = req.body;
    if (isReviewUpdate && !isAdmin && !isOwner) {
      const submittedReview = req.body.reviews.find((review) => review.reviewerEmail === req.user.email);
      if (!submittedReview) {
        return res.status(400).json({ success: false, message: 'Your review could not be found.' });
      }

      update = {
        reviews: [
          ...previousItem.reviews.filter((review) => review.reviewerEmail !== req.user.email),
          {
            reviewerEmail: req.user.email,
            reviewerName: req.user.fullName,
            rating: submittedReview.rating,
            comment: submittedReview.comment || ''
          }
        ]
      };
    }

    const updatedItem = await Item.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });

    if (Array.isArray(req.body.requests) && updatedItem) {
      await Promise.all(previousItem.requests.map((request) => {
        const updatedRequest = req.body.requests.find((entry) => entry.buyerEmail === request.buyerEmail);
        if (!updatedRequest) {
          return Order.updateOne(
            { itemId: previousItem._id, buyerEmail: request.buyerEmail, status: 'pending' },
            { status: 'declined' }
          );
        }
        if (updatedRequest.status === 'completed') {
          return Order.updateOne(
            { itemId: previousItem._id, buyerEmail: request.buyerEmail, status: 'pending' },
            { status: 'completed' }
          );
        }
        return Promise.resolve();
      }));
    }

    res.json({ success: true, item: updatedItem });
  } catch (error) {
    console.error('Unable to update marketplace item:', error);
    res.status(400).json({ success: false, message: 'Unable to update marketplace item.' });
  }
});

// Delete a marketplace item.
app.delete('/api/items/:id', authenticateUser, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Marketplace item not found.' });
    }
    if (req.user.role !== 'admin' && item.sellerEmail !== req.user.email) {
      return res.status(403).json({ success: false, message: 'You do not have permission to delete this listing.' });
    }
    await item.deleteOne();
    res.json({ success: true, message: 'Marketplace item deleted.' });
  } catch (error) {
    console.error('Unable to delete marketplace item:', error);
    res.status(400).json({ success: false, message: 'Unable to delete marketplace item.' });
  }
});

const PORT = process.env.PORT || 5000;
module.exports = app;

if (require.main === module) {
  connectToDatabase()
    .then(() => {
      app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    })
    .catch((error) => {
      const serverErrors = error.reason && error.reason.servers
        ? Array.from(error.reason.servers.values())
          .map((server) => server.error && (server.error.cause || server.error))
          .filter(Boolean)
          .map((serverError) => serverError.code || serverError.name)
        : [];
      const details = Array.from(new Set(serverErrors));
      console.error('MongoDB connection failed; API was not started.', error.name, ...details);
      process.exitCode = 1;
    });
}


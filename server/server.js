const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Product, Order, Voucher } = require('./models');

const app = express();
app.use(express.json());

const run = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ message: e.message }));
const auth = role => (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').split(' ')[1], process.env.JWT_SECRET);
  } catch { return res.status(401).json({ message: 'Please log in' }); }
  if (role && req.user.role !== role) return res.status(403).json({ message: 'Not allowed' });
  next();
};

app.post('/api/register', run(async (req, res) => {
  const { username, email, password, phone, address } = req.body;
  if (!password || password.length < 6) throw new Error('Password must be at least 6 characters');
  await User.create({ username, email, phone, address, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ message: 'Registered' });
}));

app.post('/api/login', run(async (req, res) => {
  const user = await User.findOne({ username: String(req.body.username) });
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password)))
    return res.status(401).json({ message: 'Wrong username or password' });
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, role: user.role });
}));

app.get('/api/products', run(async (req, res) => res.json(await Product.find())));
app.post('/api/products', auth('Admin'), run(async (req, res) => res.status(201).json(await Product.create(req.body))));
app.put('/api/products/:id', auth('Admin'), run(async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }))));
app.delete('/api/products/:id', auth('Admin'), run(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
}));

// Prices come from the database, never from the browser
// Prices come from the database, never from the browser
async function buildLines(rawItems) {
  const lines = [];
  for (const i of rawItems || []) {
    const product = await Product.findById(i.productId);
    const price = product?.prices.get(i.size);
    const quantity = Number(i.quantity);
    if (price === undefined || !Number.isInteger(quantity) || quantity < 1) throw new Error('Invalid item');
    lines.push({ name: product.name, size: i.size, type: i.type, price, quantity, category: product.category });
  }
  if (!lines.length) throw new Error('Cart is empty');
  return lines;
}

async function discountFor(code, userId, lines) {
  if (!code) return { discount: 0 };
  const voucher = await Voucher.findOne({ code: String(code).trim().toUpperCase() });
  if (!voucher) throw new Error('Invalid voucher code');
  if (voucher.expiry < new Date()) throw new Error('This voucher has expired');
  if (voucher.usedBy.some(u => String(u.user) === userId)) throw new Error('You have already used this voucher');
  const base = lines.filter(l => (!voucher.category || l.category === voucher.category) && (!voucher.size || l.size === voucher.size))
    .reduce((sum, l) => sum + l.price * l.quantity, 0);
  if (!base) throw new Error('This voucher does not apply to the items in your cart');
  const amount = voucher.type === 'percent' ? base * voucher.value / 100 : voucher.value;
  return { voucher, discount: Math.round(Math.min(base, amount) * 100) / 100 };
}

app.post('/api/vouchers/preview', auth(), run(async (req, res) => {
  const { discount } = await discountFor(req.body.voucher, req.user.id, await buildLines(req.body.items));
  res.json({ discount });
}));

app.get('/api/vouchers', auth(), run(async (req, res) => {
  const list = await Voucher.find().sort('expiry');
  res.json(list.map(v => {
    const used = v.usedBy.find(u => String(u.user) === req.user.id);
    return { code: v.code, description: v.description, expiry: v.expiry, usedDate: used?.date,
      discount: v.type === 'percent' ? `${v.value}% OFF` : `₱${v.value} OFF`,
      status: used ? 'Used' : v.expiry < new Date() ? 'Expired' : 'Active' };
  }));
}));

app.post('/api/orders', auth(), run(async (req, res) => {
  const lines = await buildLines(req.body.items);
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const { voucher, discount } = await discountFor(req.body.voucher, req.user.id, lines);
  const order = await Order.create({ user: req.user.id, items: lines, voucher: voucher?.code, discount, total: subtotal - discount });
  if (voucher) await Voucher.updateOne({ _id: voucher._id }, { $push: { usedBy: { user: req.user.id, date: new Date() } } });
  res.status(201).json(order);
}));

app.get('/api/notifications', auth(), run(async (req, res) => {
  const ready = await Order.find({ user: req.user.id, status: 'Ready for Pickup' }).sort('-updatedAt').limit(10);
  res.json(ready.map(o => ({ id: o.id, title: 'Order Ready for Pickup!', time: o.updatedAt,
    message: `Your order #${o.id.slice(-6).toUpperCase()} is ready for pickup. Please collect it at your earliest convenience.` })));
}));
app.post('/api/notifications/clear', auth(), run(async (req, res) => {
  await Order.updateMany({ user: req.user.id, status: 'Ready for Pickup' }, { status: 'Completed' });
  res.json({ message: 'Notifications cleared successfully' });
}));

app.get('/api/orders', auth(), run(async (req, res) => {
  const filter = req.user.role === 'Admin' ? {} : { user: req.user.id };
  res.json(await Order.find(filter).populate('user', 'username phone').sort('-createdAt'));
}));
app.put('/api/orders/:id', auth('Admin'), run(async (req, res) =>
  res.json(await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true }))));

app.put('/api/orders/:id/cancel', auth(), run(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
  if (!order || !['Pending', 'Ready for Pickup'].includes(order.status)) throw new Error('This order cannot be cancelled');
  order.status = 'Cancelled';
  if (order.voucher) await Voucher.updateOne({ code: order.voucher }, { $pull: { usedBy: { user: req.user.id } } });
  res.json(await order.save());
}));

app.get('/api/me', auth(), run(async (req, res) => res.json(await User.findById(req.user.id).select('-password'))));
app.put('/api/me', auth(), run(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!(await bcrypt.compare(String(req.body.currentPassword), user.password))) throw new Error('Current password is incorrect');
  const { email, phone, address, newPassword } = req.body;
  Object.assign(user, { email, phone, address });
  if (newPassword) {
    if (newPassword.length < 6) throw new Error('New password must be at least 6 characters');
    user.password = await bcrypt.hash(newPassword, 10);
  }
  await user.save();
  res.json({ message: 'Profile updated' });
}));

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    if (!(await Voucher.countDocuments())) await Voucher.insertMany([
      { code: 'WELCOME10', description: 'Welcome discount for first order', type: 'percent', value: 10, expiry: new Date('2027-12-31') },
      { code: 'COFFEE20', description: 'Discount on any coffee drink', type: 'amount', value: 20, expiry: new Date('2027-03-31'), category: 'Coffee' },
      { code: 'CAKE50', description: 'Discount on whole cakes', type: 'amount', value: 50, expiry: new Date('2027-02-28'), category: 'Cakes', size: 'whole' }
    ]);
  })
  .then(() => app.listen(5000, () => console.log('API on http://localhost:5000')))
  .catch(e => console.error(e.message));

const { Schema, model } = require('mongoose');
const text = { type: String, required: true, trim: true };

exports.User = model('User', new Schema({
  username: { ...text, unique: true }, email: { ...text, unique: true },
  password: text, phone: { ...text, match: /^\d{11}$/ }, address: text,
  role: { type: String, enum: ['Admin', 'User'], default: 'User' }
}, { timestamps: true }));

exports.Product = model('Product', new Schema({
  name: text, category: text, image: String,
  prices: { type: Map, of: { type: Number, min: 0 }, required: true }
}));

exports.Order = model('Order', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{ name: String, size: String, type: { type: String }, price: Number,
            quantity: { type: Number, min: 1 } }],
  voucher: String, discount: { type: Number, default: 0 },
  total: Number,
  status: { type: String, default: 'Pending', enum: ['Pending', 'Ready for Pickup', 'Completed', 'Cancelled'] }
}, { timestamps: true }));

exports.Voucher = model('Voucher', new Schema({
  code: { ...text, unique: true, uppercase: true },
  description: text,
  type: { type: String, enum: ['percent', 'amount'], required: true },
  value: { type: Number, min: 0, required: true },
  expiry: { type: Date, required: true },
  category: String, size: String,
  usedBy: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, date: Date }]
}));

const fs = require('fs');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Product } = require('./models');
const menu = require('./menu.json');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Product.deleteMany({});
  await Product.insertMany(menu);
  await User.deleteOne({ username: 'admin' });
  await User.create({ username: 'admin', email: 'admin@example.com', phone: '09000000000',
    address: 'Shop', role: 'Admin', password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) });
  console.log(`Added ${menu.length} products and the admin account`);
  await mongoose.disconnect();
})();

# 828 Coffee (MERN)
Needs Node.js 20.6+ and MongoDB Community Server (running).

Terminal 1:
    cd server
    copy .env.example .env      (Mac/Linux: cp) then edit .env
    npm install
    npm run seed                (replaces all products)
    npm start

Terminal 2:
    cd client
    npm install
    npm run dev

Open http://localhost:5173. Admin username: admin, password: your ADMIN_PASSWORD.

Test: register, log in, order, then as admin add, edit and delete an item and change an order status.

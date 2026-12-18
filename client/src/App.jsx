import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Css, Header, Footer, Login, Register } from './Site.jsx';
import home from './home.html?raw';
import about from './about.html?raw';
import contact from './contact.html?raw';
import reviews from './reviews.html?raw';
import Shop from './Shop.jsx';
import UserDashboard from './UserDashboard.jsx';
import AdminDashboard from './AdminDashboard.jsx';

async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.getItem('token') } });
  const data = await res.json().catch(() => ({ message: 'Server is not reachable' }));
  if (!res.ok) throw new Error(data.message);
  return data;
}
const fail = e => alert(e.message);
const imageUrl = p => `/images/${p.category === 'Cakes' ? 'Cakes' : 'Drinks'}/${p.image}`;

function AdminMenu({ products, edit, remove }) {
  const list = (title, cake) => <section className="product-collection"><h1>{title}</h1><div className="product-list">
    {products.filter(p => (p.category === 'Cakes') === cake).map(p => <div className="product-card" key={p._id}>
      <div className="img-box"><img src={imageUrl(p)} alt={p.name} /></div>
      <h2 className="title">{p.name}</h2>
      <span className="price">{Object.entries(p.prices).map(([size, price]) => `${size} ₱${price}`).join(' / ')}</span>
      <div className="actions"><button className="btn" onClick={() => edit(p)}>Edit</button><button className="btn" onClick={() => remove(p)}>Delete</button></div>
    </div>)}
  </div></section>;
  return <>
    <div className="page-banner"><h1>Manage Products</h1><button className="btn" onClick={() => edit({})}>Add item</button></div>
    {list('Drinks', false)}{list('Cakes', true)}
  </>;
}

function ProductForm({ product, done }) {
  const submit = async e => {
    e.preventDefault();
    const { first, second, ...data } = Object.fromEntries(new FormData(e.target));
    const [a, b] = data.category === 'Cakes' ? ['slice', 'whole'] : ['12oz', '16oz'];
    data.prices = { [a]: Number(first), [b]: Number(second) };
    try { await api('products' + (product._id ? '/' + product._id : ''), product._id ? 'PUT' : 'POST', data); done(); }
    catch (err) { fail(err); }
  };
  const [first, second] = Object.values(product.prices || {});
  return <form className="panel item-form" onSubmit={submit}>
    <h2>{product._id ? 'Edit item' : 'Add item'}</h2>
    <input name="name" placeholder="Name" defaultValue={product.name} required />
    <select name="category" defaultValue={product.category}>
      {['Coffee', 'Non-Coffee Drinks', 'Cakes', ...(product.category ? [product.category] : [])]
        .filter((c, i, all) => all.indexOf(c) === i).map(c => <option key={c}>{c}</option>)}
    </select>
    <input name="image" placeholder="Image file name" defaultValue={product.image} />
    <input name="first" type="number" min="0" placeholder="Price: 12oz or slice" defaultValue={first} required />
    <input name="second" type="number" min="0" placeholder="Price: 16oz or whole" defaultValue={second} required />
    <div className="actions"><button className="btn">Save</button><button className="btn" type="button" onClick={done}>Cancel</button></div>
  </form>;
}

function Orders({ admin }) {
  const [orders, setOrders] = useState([]);
  const load = () => api('orders').then(setOrders).catch(fail);
  useEffect(() => { load(); }, []);
  useEffect(() => { const t = setTimeout(() => products.slice(0, 8).forEach(p => { new Image().src = `/images/${p.category === 'Cakes' ? 'Cakes' : 'Drinks'}/${p.image}`.replace(/\.\w+$/, '.webp'); }), 600); return () => clearTimeout(t); }, [products]);
  const done = orders.filter(o => o.status === 'Completed');
  return <div className="wrap">
    {admin && <div className="stats">
      {[['Orders', orders.length], ['Completed', done.length], ['Earnings', '₱' + done.reduce((s, o) => s + o.total, 0)]]
        .map(([label, value]) => <div className="panel" key={label}><h4>{label}</h4><p>{value}</p></div>)}
    </div>}
    {!orders.length && <div className="panel"><p>No orders yet. {!admin && <a href="#menu">Browse the products</a>}</p></div>}
    {orders.map(o => <div className="panel" key={o._id}>
      <div className="line"><h4>{admin ? `${o.user?.username} (${o.user?.phone})` : new Date(o.createdAt).toLocaleString()}</h4><b>₱{o.total}</b></div>
      <p>{o.items.map(i => `${i.quantity}× ${i.name} (${i.size}, ${i.type})`).join(', ')}</p>
      {admin ? <select value={o.status} onChange={e => api('orders/' + o._id, 'PUT', { status: e.target.value }).then(load).catch(fail)}>
        {['Pending', 'Ready for Pickup', 'Completed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}</select> : <span className="status">{o.status}</span>}
    </div>)}
  </div>;
}

function Reviews() {
  const box = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [steps, setSteps] = useState(1);
  const list = () => box.current.querySelector('.review-list');
  const cardWidth = () => list().firstElementChild.offsetWidth;
  useEffect(() => {
    const measure = () => setSteps(list().children.length - Math.round(list().clientWidth / cardWidth()) + 1);
    measure(); addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);
  useEffect(() => { list().scrollTo({ left: index * cardWidth(), behavior: 'smooth' }); }, [index, steps]);
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % steps), 4000);
    return () => clearInterval(timer);
  }, [paused, steps, index]);
  return <div className="carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
    <div ref={box} dangerouslySetInnerHTML={{ __html: reviews }} />
    <div className="dots">{Array.from({ length: steps }, (_, n) =>
      <button key={n} aria-label={'Show review ' + (n + 1)} className={n === index % steps ? 'active' : ''} onClick={() => setIndex(n)} />)}</div>
  </div>;
}

function App() {
  const [role, setRole] = useState(sessionStorage.getItem('role'));
  const [page, setPage] = useState(location.hash.slice(1) || 'home');
  useEffect(() => {
    let last = location.hash.slice(1) || 'home';
    const go = () => {
      const next = location.hash.slice(1) || 'home';
      if (next !== last) { document.body.classList.add('page-loading'); setTimeout(() => document.body.classList.remove('page-loading'), 1500); }
      last = next; setPage(next);
    };
    addEventListener('hashchange', go); return () => removeEventListener('hashchange', go);
  }, []);
  const show = p => { location.hash = p; };
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [editing, setEditing] = useState(null);
  const admin = role === 'Admin';
  const load = () => api('products').then(setProducts).catch(fail);
  useEffect(() => { load(); }, []);
  const login = d => { sessionStorage.setItem('token', d.token); sessionStorage.setItem('role', d.role); setRole(d.role); show('menu'); };
  const logout = () => { sessionStorage.clear(); setRole(null); setCart([]); show('home'); };
  const remove = p => confirm(`Delete ${p.name}?`) && api('products/' + p._id, 'DELETE').then(load).catch(fail);
  const order = voucher => api('orders', 'POST', { items: cart, voucher }).then(() => { setCart([]); show('orders'); }).catch(fail);

  const header = <Header role={role} count={cart.length} />;
  if (page === 'login') return <Login onLogin={login} />;
  if (page === 'register') return <Register />;
  const pages = { home: [home, 'index'], about: [about, 'about'], contact: [contact, 'contact'], reviews: [reviews, 'reviews'] };
  if (pages[page]) return <><Css files={['navbar', pages[page][1], 'footer']} page={page} />{header}
    {page === 'reviews' ? <Reviews /> : <div dangerouslySetInnerHTML={{ __html: pages[page][0] }} />}<Footer /></>;

  if (!admin && (page === 'menu' || page === 'cart')) return <Shop page={page} role={role} products={products} cart={cart} setCart={setCart} order={role ? order : () => show('login')} />;

  if (admin && (page === 'orders' || page === 'menu')) return <AdminDashboard logout={logout} />;
  if (role && !admin && page === 'orders') return <UserDashboard logout={logout} />;

  return <><Css files={['navbar', 'shop', 'app', 'footer']} page={page} />{header}
    <main>
      {!role ? <div className="page-banner"><h1>Please log in</h1><a className="btn" href="#login">Log in</a></div>
        : page === 'orders' ? <>
            <div className="page-banner"><h1>{admin ? 'Admin Account' : 'My Account'}</h1>
              <p>{admin ? 'All customer orders' : 'Your orders'}</p>
              <div className="actions">{admin && <a className="btn" href="#menu">Manage products</a>}<button className="btn" onClick={logout}>Log out</button></div></div>
            <Orders admin={admin} /></>
        : editing ? <div className="wrap"><ProductForm product={editing} done={() => { setEditing(null); load(); }} /></div>
        : <AdminMenu products={products} edit={p => { setEditing(p); scrollTo(0, 0); }} remove={remove} />}
    </main><Footer />
  </>;
}
createRoot(document.getElementById('root')).render(<App />);

import { useEffect, useState } from 'react';
import { Css } from './Site.jsx';
import { api } from './UserDashboard.jsx';

const TITLES = { dashboard: 'Dashboard', orders: 'Orders', menu: 'Menu', sales: 'Sales', settings: 'Settings' };
const CATEGORIES = ['Coffee', 'Blended Drinks', 'Non-Coffee Drinks', 'Cakes'];
const STATUSES = ['Pending', 'Ready for Pickup', 'Completed', 'Cancelled'];
const peso = n => '₱' + n.toFixed(2);
const when = d => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const no = o => '#' + o._id.slice(-6).toUpperCase();
const badge = s => <span className={'status-badge status-' + s.toLowerCase().replace(/\s+/g, '-')}>{s}</span>;
const Table = ({ head, rows, empty }) => <div className="table-wrap"><table className="table">
  <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
  <tbody>{rows.length ? rows : <tr><td colSpan={head.length} style={{ textAlign: 'center' }}>{empty}</td></tr>}</tbody></table></div>;
const Stats = ({ items, wide }) => <div className="stats-grid">{items.map(([l, v]) =>
  <div className={'stat-card' + (wide ? ' stat-card--wide' : '')} key={l}><span className="stat-label">{l}</span><span className="stat-value">{v}</span></div>)}</div>;

function MenuModal({ item, close }) {
  const edit = !!item._id;
  const [category, setCategory] = useState(item.category || '');
  const [a, b] = category === 'Cakes' ? ['slice', 'whole'] : ['12oz', '16oz'];
  const old = item.prices || {};
  const save = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const body = { name: f.name, category: f.category, image: f.image, prices: { [a]: Number(f.p1), [b]: Number(f.p2) } };
    api('products' + (edit ? '/' + item._id : ''), edit ? 'PUT' : 'POST', body).then(() => close(true)).catch(x => alert(x.message));
  };
  return <div className="modal is-open"><div className="modal-content">
    <div className="modal-header"><h2>{edit ? 'Edit Menu Item' : 'Add New Menu Item'}</h2><button type="button" className="modal-close" onClick={() => close()}>&times;</button></div>
    <form className="settings-form" onSubmit={save}>
      <div className="form-group"><label>Item Name *</label><input name="name" maxLength="100" required defaultValue={item.name} placeholder="e.g., Café Latte" /></div>
      <div className="form-group"><label>Category *</label>
        <select name="category" required value={category} onChange={e => setCategory(e.target.value)}><option value="">Select Category</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
      <div className="form-group"><label>Image Filename *</label><input name="image" maxLength="255" required defaultValue={item.image} placeholder="e.g., cafe_latte.jpg" />
        <small style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>Enter the filename (must exist in the images folder)</small></div>
      <div className="form-group"><label>Price: {a} (₱) *</label><input name="p1" type="number" min="0" required defaultValue={old[a]} /></div>
      <div className="form-group"><label>Price: {b} (₱) *</label><input name="p2" type="number" min="0" required defaultValue={old[b]} /></div>
      <div className="form-buttons"><button type="submit" className="btn btn-primary">{edit ? 'Save Changes' : 'Add Item'}</button>
        <button type="button" className="btn btn-secondary" onClick={() => close()}>Cancel</button></div>
    </form></div></div>;
}

export default function AdminDashboard({ logout }) {
  const [section, setSection] = useState('dashboard');
  const [open, setOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [me, setMe] = useState(null);
  const [orderFilter, setOrderFilter] = useState('all');
  const [category, setCategory] = useState('all');
  const [modal, setModal] = useState(null);
  const fail = e => alert(e.message);
  const loadOrders = () => api('orders').then(setOrders).catch(fail);
  const loadProducts = () => api('products').then(setProducts).catch(fail);
  useEffect(() => { loadOrders(); loadProducts(); api('me').then(setMe).catch(fail); }, []);

  const day = d => new Date(d).toDateString();
  const done = orders.filter(o => o.status === 'Completed');
  const sum = list => list.reduce((s, o) => s + o.total, 0);
  const now = new Date(), weekAgo = now - 7 * 864e5;
  const today = orders.filter(o => day(o.createdAt) === now.toDateString());
  const items = o => o.items.map(i => i.name).join(', ');
  const setStatus = (o, status) => api('orders/' + o._id, 'PUT', { status }).then(loadOrders).catch(fail);
  const remove = p => confirm(`Delete "${p.name}"?`) && api('products/' + p._id, 'DELETE').then(loadProducts).catch(fail);
  const go = s => { setSection(s); setOpen(false); };

  const saveSettings = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (f.newPassword && f.newPassword !== f.confirmPassword) return alert('New passwords do not match');
    if (!f.currentPassword) return alert('Enter your current password to save changes');
    api('me', 'PUT', f).then(r => { alert(r.message); e.target.reset(); }).catch(fail);
  };

  return <><Css files={['admin_dashboard']} />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap" />
    <div className="app">
      <aside className={'sidebar' + (open ? ' is-open' : '')}>
        <div className="sidebar-header"><span className="logo">828 Coffee</span>
          <button type="button" className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">&times;</button></div>
        <nav className="sidebar-nav">{Object.keys(TITLES).map(s =>
          <a key={s} href="#menu" className={'nav-item' + (section === s ? ' active' : '')} onClick={e => { e.preventDefault(); go(s); }}><span>{TITLES[s]}</span></a>)}</nav>
        <div className="sidebar-footer"><span className="user-label">Admin</span><span className="user-email">{me?.email}</span></div>
      </aside>
      <div className={'overlay' + (open ? ' is-open' : '')} onClick={() => setOpen(false)} />

      <main className="main">
        <header className="header">
          <button type="button" className="menu-toggle" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
          <h1 className="page-title">{TITLES[section]}</h1>
          <div className="header-actions"><a href="#home" className="btn-home"><span>Home</span></a>
            <span className="header-date">{now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
        </header>
        <div className="content">
          <section className={'section' + (section === 'dashboard' ? ' active' : '')}>
            <Stats items={[["Today's Revenue", '₱' + sum(done.filter(o => day(o.updatedAt) === now.toDateString())).toFixed(0)], ['Orders Today', today.length],
              ['Active Orders', orders.filter(o => ['Pending', 'Ready for Pickup'].includes(o.status)).length], ['Total Orders', orders.length]]} />
            <div className="card"><h2 className="card-title">Recent Orders</h2>
              <Table head={['Order #', 'Customer', 'Items', 'Total', 'Status']} empty="No orders yet"
                rows={orders.slice(0, 5).map(o => <tr key={o._id}><td>{no(o)}</td><td>{o.user?.username}</td><td>{items(o)}</td><td>{peso(o.total)}</td><td>{badge(o.status)}</td></tr>)} /></div>
          </section>

          <section className={'section' + (section === 'orders' ? ' active' : '')}>
            <div className="card"><div className="card-header-row"><h2 className="card-title">All Orders</h2>
              <select className="filter-select" value={orderFilter} onChange={e => setOrderFilter(e.target.value)}>
                <option value="all">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>
              <Table head={['Order #', 'Customer', 'Items', 'Size', 'Type', 'Quantity', 'Total', 'Status', 'Date', 'Actions']} empty="No orders found"
                rows={orders.filter(o => orderFilter === 'all' || o.status === orderFilter).map(o => <tr key={o._id}>
                  <td>{no(o)}</td><td>{o.user?.username}</td><td>{items(o)}</td><td>{o.items.map(i => i.size).join(', ')}</td>
                  <td>{o.items.map(i => i.type).join(', ')}</td><td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td><td>{peso(o.total)}</td>
                  <td>{badge(o.status)}</td><td>{when(o.createdAt)}</td>
                  <td><select className="status-update-select" value={o.status} onChange={e => setStatus(o, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></td></tr>)} /></div>
          </section>

          <section className={'section' + (section === 'menu' ? ' active' : '')}>
            <div className="card"><div className="card-header-row"><h2 className="card-title">Menu Items</h2>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <select className="filter-select" value={category} onChange={e => setCategory(e.target.value)}>
                  <option value="all">All Categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
                <button type="button" className="btn btn-primary" onClick={() => setModal({})}>Add Item</button></div></div>
              <Table head={['Item', 'Category', 'Image', 'Actions']} empty="No menu items"
                rows={products.filter(p => category === 'all' || p.category === category).map(p => <tr key={p._id}>
                  <td>{p.name}</td><td>{p.category}</td><td>{p.image}</td>
                  <td><button className="btn-edit-menu" onClick={() => setModal(p)}>Edit</button> <button className="btn-delete-menu" onClick={() => remove(p)}>Delete</button></td></tr>)} /></div>
            {modal && <MenuModal key={modal._id || 'new'} item={modal} close={reload => { setModal(null); if (reload) loadProducts(); }} />}
          </section>

          <section className={'section' + (section === 'sales' ? ' active' : '')}>
            <Stats wide items={[['This Week', peso(sum(done.filter(o => new Date(o.updatedAt) > weekAgo)))],
              ['This Month', peso(sum(done.filter(o => new Date(o.updatedAt).getMonth() === now.getMonth() && new Date(o.updatedAt).getFullYear() === now.getFullYear())))],
              ['All Time Revenue', peso(sum(done))], ['Total Transactions', done.length]]} />
            <div className="card"><h2 className="card-title">All Earnings</h2>
              <Table head={['Earning ID', 'Order #', 'Customer', 'Amount', 'Payment Method', 'Date']} empty="No earnings yet"
                rows={done.map((o, n) => <tr key={o._id}><td>{done.length - n}</td><td>{no(o)}</td><td>{o.user?.username}</td><td>{peso(o.total)}</td><td>Cash</td><td>{when(o.updatedAt)}</td></tr>)} /></div>
          </section>

          <section className={'section' + (section === 'settings' ? ' active' : '')}>
            <div className="card"><h2 className="card-title">Admin Profile Settings</h2>
              {me && <form className="settings-form" onSubmit={saveSettings} key={me._id}>
                <div className="form-group"><label>Email Address</label><input name="email" type="email" defaultValue={me.email} maxLength="100" required /></div>
                <div className="form-group"><label>Phone Number</label><input name="phone" defaultValue={me.phone} pattern="[0-9]{11}" maxLength="11" placeholder="09XXXXXXXXX" required /></div>
                <div className="form-group"><label>Address</label><textarea name="address" rows="3" maxLength="255" defaultValue={me.address} required /></div>
                <div className="form-group"><label>Current Password (required to update)</label><input name="currentPassword" type="password" /></div>
                <div className="form-group"><label>New Password (optional)</label><input name="newPassword" type="password" minLength="6" /></div>
                <div className="form-group"><label>Confirm New Password</label><input name="confirmPassword" type="password" minLength="6" /></div>
                <div className="form-buttons"><button type="submit" className="btn btn-primary">Save Settings</button>
                  <a href="#home" className="btn btn-logout" onClick={logout}>Logout</a></div>
              </form>}
            </div>
          </section>
        </div>
      </main>
    </div>
  </>;
}

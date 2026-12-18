import { useEffect, useState } from 'react';
import { Css } from './Site.jsx';

export async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.getItem('token') } });
  const data = await res.json().catch(() => ({ message: res.ok ? 'Server is not reachable' : `Server error (${res.status}). Restart the server and try again.` }));
  if (!res.ok) throw new Error(data.message);
  return data;
}
const icons = {
  orders: <><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 01-8 0" /></>,
  vouchers: <><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M22 12h-6" /><path d="M8 12H2" /></>,
  notifications: <><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" /></>,
  profile: <><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></>
};
const TITLES = { orders: 'My Orders', vouchers: 'Vouchers', notifications: 'Notifications', profile: 'Profile' };
const PRESENT = ['Pending', 'Ready for Pickup'];

export default function UserDashboard({ logout }) {
  const [section, setSection] = useState('orders');
  const [open, setOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('present');
  const [me, setMe] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [notes, setNotes] = useState([]);
  const load = () => api('orders').then(setOrders).catch(e => alert(e.message));
  const loadExtras = () => { api('vouchers').then(setVouchers).catch(() => {}); api('notifications').then(setNotes).catch(() => {}); };
  useEffect(() => { load(); loadExtras(); api('me').then(setMe).catch(e => alert(e.message)); }, []);

  const done = orders.filter(o => o.status === 'Completed');
  const shown = orders.filter(o => filter === 'all' || (filter === 'present') === PRESENT.includes(o.status));
  const go = s => { setSection(s); setOpen(false); load(); loadExtras(); };
  const clearNotes = () => confirm('Clear all notifications? This will mark your Ready for Pickup orders as Completed.') &&
    api('notifications/clear', 'POST').then(() => { alert('Notifications cleared successfully!'); load(); loadExtras(); }).catch(e => alert(e.message));
  const day = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const cancel = o => confirm('Cancel this order?') && api(`orders/${o._id}/cancel`, 'PUT').then(load).catch(e => alert(e.message));

  const saveProfile = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (f.newPassword && f.newPassword !== f.confirmPassword) return alert('New passwords do not match');
    if (!f.currentPassword) return alert('Enter your current password to save changes');
    api('me', 'PUT', f).then(r => { alert(r.message); e.target.reset(); }).catch(x => alert(x.message));
  };

  return <><Css files={['user_dashboard']} />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap" />
    <div className="app">
      <aside className={'sidebar' + (open ? ' is-open' : '')}>
        <div className="sidebar-header"><span className="logo">828 Coffee</span>
          <button type="button" className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg></button></div>
        <nav className="sidebar-nav">{Object.keys(TITLES).map(s =>
          <a key={s} href="#orders" className={'nav-item' + (section === s ? ' active' : '')} onClick={e => { e.preventDefault(); go(s); }}>
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">{icons[s]}</svg>
            <span>{s === 'orders' ? 'My Orders' : TITLES[s]}</span></a>)}</nav>
        <div className="sidebar-footer"><span className="user-label">Welcome</span><span className="user-email">{me?.username}</span></div>
      </aside>
      <div className={'overlay' + (open ? ' is-open' : '')} onClick={() => setOpen(false)} />

      <main className="main">
        <header className="header">
          <button type="button" className="menu-toggle" onClick={() => setOpen(true)} aria-label="Open menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18" /></svg></button>
          <h1 className="page-title">{TITLES[section]}</h1>
          <div className="header-actions"><a href="#home" className="btn-home"><span>Home</span></a>
            <span className="header-date">{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
        </header>
        <div className="content">
          <section className={'section' + (section === 'orders' ? ' active' : '')}>
            <div className="stats-grid">
              {[['Present Orders', orders.filter(o => PRESENT.includes(o.status)).length], ['Completed Orders', done.length],
                ['Total Spent', '₱' + done.reduce((s, o) => s + o.total, 0).toFixed(2)]].map(([l, v]) =>
                <div className="stat-card" key={l}><span className="stat-label">{l}</span><span className="stat-value">{v}</span></div>)}
            </div>
            <div className="card">
              <div className="card-header-row"><h2 className="card-title">My Orders</h2>
                <select className="filter-select" value={filter} onChange={e => setFilter(e.target.value)}>
                  <option value="present">Present Orders</option><option value="past">Past Orders</option><option value="all">All Orders</option></select></div>
              <div className="table-wrap"><table className="table">
                <thead><tr>{['Order #', 'Items', 'Size', 'Quantity', 'Total', 'Status', 'Date', 'Actions'].map(h => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{!shown.length ? <tr><td colSpan="8" style={{ textAlign: 'center' }}>No orders found</td></tr>
                  : shown.map(o => <tr key={o._id}>
                    <td>#{o._id.slice(-6).toUpperCase()}</td>
                    <td>{o.items.map(i => i.name).join(', ')}</td>
                    <td>{o.items.map(i => i.size).join(', ')}</td>
                    <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td>₱{o.total.toFixed(2)}</td>
                    <td><span className={'status-badge status-' + o.status.toLowerCase().replace(/\s+/g, '-')}>{o.status}</span></td>
                    <td>{new Date(o.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{PRESENT.includes(o.status) ? <button className="btn-cancel-order" onClick={() => cancel(o)}>Cancel</button> : '—'}</td></tr>)}</tbody>
              </table></div>
            </div>
          </section>

          <section className={'section' + (section === 'vouchers' ? ' active' : '')}>
            <div className="card"><h2 className="card-title">My Vouchers</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Enter a code in your cart at checkout. Each voucher can be used once.</p>
              <div className="voucher-grid">{!vouchers.length ? <div className="voucher-empty">No vouchers available</div>
                : vouchers.map(v => <div key={v.code} className={'voucher-card' + (v.status === 'Used' ? ' used' : '')}>
                  <div className="voucher-header"><span className="voucher-code">{v.code}</span><span className={'voucher-badge ' + v.status.toLowerCase()}>{v.status}</span></div>
                  <div className="voucher-discount">{v.discount}</div><div className="voucher-description">{v.description}</div>
                  <div className="voucher-expiry">{v.status === 'Active' ? 'Expires: ' + day(v.expiry) : v.status === 'Used' ? 'Used on: ' + day(v.usedDate) : 'Expired on: ' + day(v.expiry)}</div></div>)}</div></div></section>
          <section className={'section' + (section === 'notifications' ? ' active' : '')}>
            <div className="card"><div className="card-header-row"><h2 className="card-title">Notifications</h2>
              <button type="button" className="btn btn-secondary" onClick={clearNotes}>Clear Notifications</button></div>
              <div className="notifications-list">{!notes.length ? <div className="notification-empty">No notifications</div>
                : notes.map(n => <div key={n.id} className="notification-item unread">
                  <div className="notification-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" /></svg></div>
                  <div className="notification-content"><div className="notification-title">{n.title}</div><div className="notification-message">{n.message}</div>
                    <div className="notification-time">{day(n.time)}</div></div></div>)}</div></div></section>

          <section className={'section' + (section === 'profile' ? ' active' : '')}>
            <div className="card"><h2 className="card-title">My Profile</h2>
              {me && <form className="settings-form" onSubmit={saveProfile} key={me._id}>
                <div className="form-group"><label>Username</label>
                  <input value={me.username} readOnly style={{ background: 'var(--border)', cursor: 'not-allowed' }} />
                  <small style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>Username cannot be changed</small></div>
                <div className="form-group"><label>Email Address</label><input name="email" type="email" defaultValue={me.email} maxLength="100" required /></div>
                <div className="form-group"><label>Phone Number</label><input name="phone" defaultValue={me.phone} pattern="[0-9]{11}" maxLength="11" placeholder="09XXXXXXXXX" required /></div>
                <div className="form-group"><label>Address</label><textarea name="address" rows="3" maxLength="255" defaultValue={me.address} required /></div>
                <div className="form-group"><label>Current Password (required to update)</label><input name="currentPassword" type="password" /></div>
                <div className="form-group"><label>New Password (optional)</label><input name="newPassword" type="password" minLength="6" /></div>
                <div className="form-group"><label>Confirm New Password</label><input name="confirmPassword" type="password" minLength="6" /></div>
                <div className="form-buttons"><button type="submit" className="btn btn-primary">Save Changes</button>
                  <a href="#home" className="btn btn-logout" onClick={logout}>Logout</a></div>
              </form>}
            </div>
          </section>
        </div>
      </main>
    </div>
  </>;
}

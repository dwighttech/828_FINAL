import { useLayoutEffect } from 'react';
// Waits for the page's stylesheets, then fades the page in (no flash of unstyled content)
export function Css({ files, page }) {
  const key = files.join();
  useLayoutEffect(() => {
    const body = document.body;
    body.classList.add('page-loading');
    const pending = [...document.querySelectorAll('link[data-page-css]')].filter(l => !l.sheet);
    let left = pending.length, finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => body.classList.remove('page-loading'));
    };
    pending.forEach(l => { const done = () => --left <= 0 && finish(); l.addEventListener('load', done); l.addEventListener('error', done); });
    if (!left) finish();
    const timer = setTimeout(finish, 1500);
    return () => clearTimeout(timer);
  }, [key, page]);
  return files.map(f => <link key={f} rel="stylesheet" href={`/${f}.css`} data-page-css="" />);
}
export const Footer = () => <footer className="site-footer"><p>© 2026 828 Cafe. All Rights Reserved.</p></footer>;

export function Header({ role, count }) {
  return <header>
    <input type="checkbox" id="toggler" /><label htmlFor="toggler" className="fas fa-bars" />
    <a href="#home" className="logo">828 Cafe</a>
    <nav className="navbar">
      {[['home', 'Home'], ['about', 'About'], ['menu', 'Products'], ['reviews', 'Reviews'], ['contact', 'Contact']]
        .map(([to, label]) => <a key={to} href={'#' + to}>{label}</a>)}
    </nav>
    <div className="icons">
      <a href={role === 'Admin' ? '#menu' : '#cart'} className="fas fa-shopping-cart" title="Cart">
        {count > 0 && <span className="cart-count">{count}</span>}</a>
      <a href={role ? '#orders' : '#login'} className="fas fa-user" title="Account" />
    </div>
  </header>;
}

async function send(path, data) {
  const res = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const out = await res.json().catch(() => ({ message: 'Server is not reachable' }));
  if (!res.ok) throw new Error(out.message);
  return out;
}

const Field = ({ icon, label, ...props }) => <div className="input-box">
  <span className="icon">{icon}</span><input required {...props} /><label>{label}</label>
</div>;
const ion = name => <ion-icon name={name}></ion-icon>;
const bx = name => <i className={'bx bxs-' + name}></i>;

export function Login({ onLogin }) {
  const submit = e => { e.preventDefault(); send('login', Object.fromEntries(new FormData(e.target))).then(onLogin).catch(x => alert(x.message)); };
  return <><Css files={['login', 'footer']} />
    <div className="bg-img"><section><div className="login-box">
      <form className="form" onSubmit={submit}>
        <h2>Login</h2>
        <Field icon={ion('person')} label="Username" name="username" />
        <Field icon={ion('lock-closed')} label="Password" name="password" type="password" />
        <div className="remember-forget"><label><input type="checkbox" />Remember Me</label><a href="#login">Forget Password</a></div>
        <button type="submit">Login</button>
        <div className="register-link"><p>Don't have an account? <a href="#register">Register</a><br /><a href="#home">Back to Home Page</a></p></div>
      </form>
    </div></section></div><Footer /></>;
}

export function Register() {
  const submit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.password !== data.confirm_password) return alert('Passwords do not match');
    send('register', data).then(() => { alert('Registration successful! You can now login.'); location.hash = 'login'; }).catch(x => alert(x.message));
  };
  return <><Css files={['login', 'register', 'footer']} />
    <div className="bg-img"><section><div className="login-box">
      <form onSubmit={submit}>
        <h2>Register</h2>
        <Field icon={bx('user')} label="Username" name="username" minLength="3" />
        <Field icon={bx('envelope')} label="Email" name="email" type="email" />
        <Field icon={bx('phone')} label="Phone Number" name="phone" pattern="[0-9]{11}" maxLength="11" />
        <Field icon={bx('map')} label="Address" name="address" />
        <Field icon={bx('lock-alt')} label="Password" name="password" type="password" minLength="6" />
        <Field icon={bx('lock-alt')} label="Confirm Password" name="confirm_password" type="password" minLength="6" />
        <button type="submit">Register</button>
        <div className="register-link"><p>Already have an account? <a href="#login">Login</a></p><p><a href="#home">Back to Home Page</a></p></div>
      </form>
    </div></section></div><Footer /></>;
}

import { useState } from 'react';
import { Css, Header, Footer } from './Site.jsx';
import { api } from './UserDashboard.jsx';

const original = p => `/images/${p.category === 'Cakes' ? 'Cakes' : 'Drinks'}/${p.image}`;
const image = p => original(p).replace(/\.\w+$/, '.webp');

// small WebP first, original file as the fallback; fades in when loaded
const fade = e => e.currentTarget.classList.add('loaded');
function Pic({ product }) {
  return <img src={image(product)} alt={product.name} decoding="async"
    ref={el => { if (el?.complete && el.naturalWidth) el.classList.add('loaded'); }} onLoad={fade}
    onError={e => { const t = e.currentTarget; if (!t.dataset.fb) { t.dataset.fb = '1'; t.src = original(product); } else fade(e); }} />;
}

function Detail({ product, back, add }) {
  const sizes = Object.keys(product.prices);
  const cake = product.category === 'Cakes';
  const [size, setSize] = useState(sizes[0]);
  const [type, setType] = useState(cake ? sizes[0] : 'hot');
  const options = (list, value, set) => list.map(o => <button key={o} className={o === value ? 'selected' : ''} onClick={() => set(o)}>{o}</button>);
  return <div className="product-detail">
    <div className="product-img"><div className="main-img"><Pic product={product} /></div></div>
    <div className="product-info">
      <button className="btn" onClick={back}>Back</button>
      <h2 className="title">{product.name}</h2>
      <span className="price">₱{product.prices[size]}</span>
      <p className="description">{cake ? 'Delicious homemade cake.' : product.category}</p>
      <div className="size-selection"><p>Select Size</p><div className="size-options">{options(sizes, size, s => { setSize(s); if (cake) setType(s); })}</div></div>
      {!cake && <div className="type-selection"><p>Select Type</p><div className="type-options">{options(['hot', 'cold'], type, setType)}</div></div>}
      <button className="btn" id="add-cart-btn" onClick={() => add({ productId: product._id, name: product.name, image: image(product), fallback: original(product), size, type, price: product.prices[size], quantity: 1 })}>Add to Cart</button>
      <div className="product-policy"><p>Premium Coffee, Brewed Fresh On-Site</p><p>Available Only in Our Shop — No Delivery</p></div>
    </div>
  </div>;
}

export default function Shop({ page, products, cart, setCart, order, role }) {
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState({ code: '', discount: 0 });
  const [note, setNote] = useState(null);
  const applyVoucher = () => api('vouchers/preview', 'POST', { items: cart, voucher: code.trim() })
    .then(r => { setApplied({ code: code.trim(), discount: r.discount }); setNote({ kind: 'ok', text: `Voucher applied: you save ₱${r.discount.toFixed(2)}` }); })
    .catch(e => { setApplied({ code: '', discount: 0 }); setNote({ kind: 'bad', text: e.message }); });
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const add = item => {
    const same = c => c.productId === item.productId && c.size === item.size && c.type === item.type;
    setCart(cart.some(same) ? cart.map(c => same(c) ? { ...c, quantity: c.quantity + 1 } : c) : [...cart, item]);
    alert('Added to cart');
  };
  const update = (n, q) => setCart(cart.map((c, x) => x === n ? { ...c, quantity: Math.max(1, Math.floor(q)) } : c));
  const list = (title, cake) => <section className="product-collection"><h1>{title}</h1><div className="product-list">
    {products.filter(p => (p.category === 'Cakes') === cake && p.name.toLowerCase().includes(search.toLowerCase())).map(p =>
      <div className="product-card" key={p._id}>
        <div className="img-box" onClick={() => setSelected(p)}><Pic product={p} /></div>
        <h2 className="title">{p.name}</h2><span className="price">₱{Object.values(p.prices)[0]}</span>
      </div>)}
  </div></section>;

  return <><Css files={['navbar', 'shop', 'footer']} page={page} />
    <Header role={role} count={cart.length} />
    {page !== 'cart' && !selected && <div className="shop-search"><div className="search-bar">
      <input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} />
      <button><i className="ri-search-line" /></button>
    </div></div>}
    {page === 'cart' ? <div className="cart">
        <a href="#menu"><button className="btn">Back</button></a>
        <div className="cart-items">{cart.map((i, n) => <div className="cart-item" key={n}>
          <div className="product"><img src={i.image} alt={i.name} onError={e => { if (i.fallback && e.currentTarget.src !== new URL(i.fallback, location.href).href) e.currentTarget.src = i.fallback; }} /><div className="item-detail"><p>{i.name}</p>
            <div className="size-color-box"><span className="size">{i.size}</span><span className="type">{i.type}</span></div></div></div>
          <span className="price">₱{i.price}</span>
          <div className="quantity"><input type="number" min="1" value={i.quantity} onChange={e => update(n, e.target.value)} /></div>
          <span className="total-price">₱{(i.price * i.quantity).toFixed(2)}</span>
          <button className="remove" onClick={() => setCart(cart.filter((_, x) => x !== n))}><i className="ri-close-line" /></button>
        </div>)}</div>
        <div className="cart-total"><p>Subtotal <span>₱{total.toFixed(2)}</span></p>
          <div className="voucher-box">
            <label htmlFor="voucher">Voucher code</label>
            <div className="voucher-row">
              <input id="voucher" placeholder="Enter code" value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setApplied({ code: '', discount: 0 }); setNote(null); }} />
              <button type="button" className="btn" disabled={!code.trim() || !cart.length} onClick={applyVoucher}>Apply</button>
            </div>
            {note && <small className={'voucher-note ' + note.kind}>{note.text}</small>}
          </div>
          {applied.discount > 0 && <p>Discount ({applied.code}) <span>-₱{applied.discount.toFixed(2)}</span></p>}
          <p>Grand Total <span>₱{(total - applied.discount).toFixed(2)}</span></p>
          <button className="btn" disabled={!cart.length} onClick={() => order(applied.code)}>Proceed to Checkout</button></div>
      </div>
      : selected ? <Detail key={selected._id} product={selected} back={() => setSelected(null)} add={add} />
      : <>{list('Drinks', false)}{list('Cakes', true)}</>}
    <Footer />
  </>;
}

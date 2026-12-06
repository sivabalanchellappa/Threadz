import { starterProducts } from './data.ts';
import { connectFirebase, firebaseConfigured } from './firebase.js';

const appRoot = document.querySelector('#app');
const STORE_KEY = 'threadz-demo-store-v1';
const SESSION_KEY = 'threadz-demo-session-v1';
const CART_KEY = 'threadz-cart-v1';
const WISHLIST_KEY = 'threadz-wishlist-v1';

const state = {
  services: null,
  currentUser: null,
  profile: null,
  products: [...starterProducts],
  orders: [],
  cart: readJSON(CART_KEY, []),
  wishlist: readJSON(WISHLIST_KEY, []),
  category: 'All',
  search: '',
  quickProduct: null,
  drawer: '',
  notice: '',
  noticeKind: 'success',
  authError: '',
  authBusy: false,
  authMethod: 'email',
  authEmailExpanded: false,
  authEmailValue: '',
  phoneOtpSent: false,
  phoneConfirmation: null,
  phoneNumberPending: '',
  phoneDisplayName: '',
  recaptchaVerifier: null,
  returnToCheckout: false,
  lastOrder: null,
  adminFormOpen: false,
  isLoading: true,
};

const previewMemoryStorage = new Map();
function storageGetItem(key) {
  try { return window.localStorage.getItem(key); }
  catch { return previewMemoryStorage.has(key) ? previewMemoryStorage.get(key) : null; }
}
function storageSetItem(key, value) {
  try { window.localStorage.setItem(key, value); }
  catch { previewMemoryStorage.set(key, String(value)); }
}
function storageRemoveItem(key) {
  try { window.localStorage.removeItem(key); }
  catch { previewMemoryStorage.delete(key); }
}
function readJSON(key, fallback) {
  try { return JSON.parse(storageGetItem(key)) ?? fallback; } catch { return fallback; }
}
function writeJSON(key, value) { storageSetItem(key, JSON.stringify(value)); }
function money(value) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0)); }
function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function icon(name, size = 20) {
  const paths = {
    search: '<circle cx="11" cy="11" r="7.5"/><path d="m16.5 16.5 5 5"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    heart: '<path d="M20.8 8.8c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.8 4.8 0 0 1 12 6.3a4.8 4.8 0 0 1 8.8 2.5Z"/>',
    bag: '<path d="M4 8h16l-1 13H5L4 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    arrow: '<path d="M4 12h16M13 5l7 7-7 7"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3"/>',
    chevron: '<path d="m7 10 5 5 5-5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
    truck: '<path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="17.5" cy="19" r="1.5"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    plusCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    sparkle: '<path d="m12 3 1.6 6.4L20 11l-6.4 1.6L12 19l-1.6-6.4L4 11l6.4-1.6L12 3Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.sparkle}</svg>`;
}
function getRoute() { return (location.hash.replace(/^#\/?/, '').split('?')[0] || 'home').toLowerCase(); }
function isLocalPreview() {
  return location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:' || !location.host;
}
function isAdmin() {
  if (firebaseConfigured) return Boolean(state.currentUser && state.profile?.role === 'admin');
  return isLocalPreview() && storageGetItem('threadz-preview-admin') === 'enabled';
}
function getProduct(id) { return state.products.find((p) => p.id === id); }
function totalCount() { return state.cart.reduce((sum, item) => sum + item.qty, 0); }
function subtotal() { return state.cart.reduce((sum, item) => sum + (Number(getProduct(item.id)?.price || item.price || 0) * item.qty), 0); }
function shippingCost() { return subtotal() === 0 || subtotal() >= 999 ? 0 : 49; }
function cartTotal() { return subtotal() + shippingCost(); }
function setNotice(message, kind = 'success') { state.notice = message; state.noticeKind = kind; }
function categories() { return ['All', 'New In', 'Men', 'Women', 'Kids', 'Dresses', 'Tops', 'Bottoms', 'Sets']; }
function productLink(product) { return `#product/${encodeURIComponent(product.id)}`; }

async function start() {
  // Load the local preview session first. Production auth state replaces it below.
  if (!firebaseConfigured) {
    const saved = readJSON(SESSION_KEY, null);
    if (saved) state.currentUser = saved;
    const demoProducts = readJSON('threadz-demo-products-v1', []);
    if (demoProducts.length) state.products = [...demoProducts, ...starterProducts];
    state.orders = readJSON('threadz-demo-orders-v1', []);
    render();
    state.isLoading = false;
    return;
  }

  try {
    state.services = await connectFirebase();
    const { authSdk, auth, db } = state.services;
    authSdk.onAuthStateChanged(auth, async (user) => {
      state.currentUser = user;
      state.profile = null;
      if (user) {
        try { await loadProfile(user); }
        catch (profileError) {
          console.error('Threadz profile could not be loaded:', { code: profileError?.code, message: profileError?.message });
          state.profile = null;
          setNotice('Your account is signed in, but Firestore is not reachable. Check your connection and retry.', 'error');
        }
      } else { state.orders = []; }
      await loadProducts();
      await loadOrders();
      state.isLoading = false;
      if (getRoute() === 'admin' && !isAdmin()) location.hash = '#home';
      render();
    });
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    setNotice('Firebase could not connect. Check the web app configuration and allowed domains.', 'error');
    state.isLoading = false;
    render();
  }
}

async function loadProfile(user) {
  const cacheKey = 'threadz-profile-' + user.uid;
  const fallback = {
    displayName: user.displayName || user.email?.split('@')[0] || user.phoneNumber || 'Threadz shopper',
    email: user.email || '',
    phoneNumber: user.phoneNumber || '',
    role: 'user',
  };
  try {
    const { db, dbSdk } = state.services;
    const profileRef = dbSdk.doc(db, 'users', user.uid);
    const snap = await dbSdk.getDoc(profileRef);
    if (!snap.exists()) {
      const profile = { ...fallback, createdAt: new Date().toISOString() };
      await dbSdk.setDoc(profileRef, profile);
      state.profile = profile;
    } else {
      state.profile = { ...fallback, ...snap.data() };
    }
    storageSetItem(cacheKey, JSON.stringify(state.profile));
    return state.profile;
  } catch (error) {
    // Do not block sign-in when Firestore is temporarily offline.
    const cached = readJSON(cacheKey, null);
    state.profile = cached ? { ...fallback, ...cached } : fallback;
    console.warn('Threadz profile sync deferred; using local fallback:', { code: error?.code, message: error?.message });
    setNotice('You are signed in. Your account details will sync when your connection is restored.', 'error');
    return state.profile;
  }
}

async function loadOrders() {
  if (!firebaseConfigured || !state.services || !state.currentUser) {
    state.orders = readJSON('threadz-demo-orders-v1', []);
    return;
  }
  try {
    const { db, dbSdk } = state.services;
    const collectionRef = dbSdk.collection(db, 'orders');
    const queryRef = isAdmin()
      ? collectionRef
      : dbSdk.query(collectionRef, dbSdk.where('userId', '==', state.currentUser.uid));
    const snapshot = await dbSdk.getDocs(queryRef);
    state.orders = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .slice(0, isAdmin() ? 30 : 20);
  } catch (error) {
    console.warn('Orders could not be loaded:', error);
    state.orders = [];
  }
}

async function loadProducts() {
  if (!firebaseConfigured || !state.services) {
    const localProducts = readJSON('threadz-demo-products-v1', []);
    state.products = [...localProducts, ...starterProducts];
    return;
  }
  try {
    const { db, dbSdk } = state.services;
    const snapshot = await dbSdk.getDocs(dbSdk.collection(db, 'products'));
    let fetched = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    // Seed the demo catalogue once after an authorised admin enters an empty store.
    // The server-side checkout endpoint uses these Firestore records to verify prices.
    if (!fetched.length && isAdmin()) {
      await Promise.all(starterProducts.map((product) =>
        dbSdk.setDoc(dbSdk.doc(db, 'products', product.id), { ...product, createdAt: new Date().toISOString() })
      ));
      const seeded = await dbSdk.getDocs(dbSdk.collection(db, 'products'));
      fetched = seeded.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    }
    state.products = fetched.length ? fetched : [...starterProducts];
  } catch (error) {
    console.warn('Products could not be loaded:', error);
    state.products = [...starterProducts];
  }
}

function header() {
  return `
    <header class="site-header">
      <div class="header-main wrap">
        <a class="brand" href="#home" aria-label="Threadz & Looms home"><img src="./threadz-mark.png" alt=""/><span>Threadz <small class="brand-amp">&amp; Looms</small></span></a>
        <nav class="desktop-nav" aria-label="Main navigation">
          <a href="#shop?category=New%20In">New in</a><a href="#shop?category=Dresses">Clothing</a><a href="#shop?category=Tops">Tops</a><a href="#shop?category=Bottoms">Bottoms</a><a href="#shop?category=Sets">Co-ords</a>
        </nav>
        <form class="header-search" id="search-form"><button aria-label="Search" type="submit">${icon('search', 18)}</button><input id="header-search-input" type="search" placeholder="Search your next favourite" value="${esc(state.search)}" aria-label="Search products"/></form>
        <div class="header-actions"><a class="icon-link account-link" href="${state.currentUser ? '#account' : '#login'}" aria-label="Account">${icon('user', 21)}</a><button class="icon-link wishlist-link" data-action="wishlist-page" aria-label="Wishlist">${icon('heart', 21)}<span class="count-dot">${state.wishlist.length}</span></button><button class="icon-link bag-link" data-action="open-cart" aria-label="Open shopping bag">${icon('bag', 21)}<span class="count-dot">${totalCount()}</span></button><button class="mobile-menu" data-action="mobile-menu" aria-label="Open menu">${icon('menu', 22)}</button></div>
      </div>
      <nav class="mobile-nav" id="mobile-nav"><a href="#shop?category=New%20In">New in</a><a href="#shop?category=Dresses">Dresses</a><a href="#shop?category=Tops">Tops</a><a href="#shop?category=Bottoms">Bottoms</a><a href="#shop?category=Sets">Co-ords</a></nav>
    </header>`;
}

function footer() {
  return `<footer class="site-footer">
    <div class="wrap footer-top"><div class="footer-brand"><a class="brand brand-light" href="#home"><img src="./threadz-mark.png" alt=""/><span>Threadz <small class="brand-amp">&amp; Looms</small></span></a><p>Good clothes. Good days.<br/>A little more you, in every thread.</p><div class="social-row" aria-label="Social media">
        <a class="social-link social-instagram" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
          <svg viewBox="0 0 24 24" role="img" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.7" cy="6.4" r="1.25" fill="currentColor"/></svg>
        </a>
        <a class="social-link social-facebook" href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
          <svg viewBox="0 0 24 24" role="img" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8.1h2.8l.42-3.15H13.5V7.72c0-.92.26-1.55 1.6-1.55h1.7V3.35A22 22 0 0 0 14.3 3c-2.9 0-4.9 1.77-4.9 5v1.75H6.7v3.15h2.7V21z"/></svg>
        </a>
        <a class="social-link social-twitter" href="https://twitter.com/" target="_blank" rel="noopener noreferrer" aria-label="Twitter" title="Twitter">
          <svg viewBox="0 0 24 24" role="img" aria-hidden="true"><path fill="currentColor" d="M22 5.9a8.2 8.2 0 0 1-2.36.65 4.12 4.12 0 0 0 1.8-2.27 8.23 8.23 0 0 1-2.61 1 4.1 4.1 0 0 0-7 3.74 11.64 11.64 0 0 1-8.45-4.28 4.1 4.1 0 0 0 1.27 5.48 4.08 4.08 0 0 1-1.86-.51v.05a4.1 4.1 0 0 0 3.29 4.02 4.1 4.1 0 0 1-1.85.07 4.11 4.11 0 0 0 3.83 2.85A8.24 8.24 0 0 1 2 18.42a11.62 11.62 0 0 0 6.29 1.84c7.55 0 11.68-6.25 11.68-11.68l-.01-.53A8.34 8.34 0 0 0 22 5.92"/></svg>
        </a>
      </div></div>
      <div class="footer-col"><h4>Explore</h4><a href="#shop?category=New%20In">New in</a><a href="#shop?category=Dresses">Dresses</a><a href="#shop?category=Tops">Tops</a><a href="#shop?category=Bottoms">Bottoms</a></div>
      <div class="footer-col"><h4>Help desk</h4><a href="#account">My account</a><a href="#account">Track an order</a><a href="mailto:hello@threadz.store">Contact us</a><a href="#home">Shipping & returns</a></div>
      <div class="footer-note"><span class="eyebrow">A note from us</span><h3>Wear what<br/><em>feels like you.</em></h3><p>New favourites, thoughtful details and little reasons to get dressed.</p><a href="#shop" class="text-link">Shop the Threadz &amp; Looms ${icon('arrow', 15)}</a></div>
    </div><div class="wrap footer-bottom"><span>© ${new Date().getFullYear()} Threadz &amp; Looms. Made for your everyday.</span><span>Privacy · Terms · Made with care</span></div>
  </footer>`;
}

function productCard(p, index = 0) {
  const saved = state.wishlist.includes(p.id);
  return `<article class="product-card" style="--card-delay:${index * 55}ms">
    <div class="product-media"><a href="${productLink(p)}" aria-label="View ${esc(p.name)}"><img src="${esc(p.image || './product-dress.svg')}" alt="${esc(p.name)}" loading="lazy"/></a>
      ${p.badge ? `<span class="product-badge">${esc(p.badge)}</span>` : ''}
      <button class="wish-button ${saved ? 'is-saved' : ''}" data-action="toggle-wishlist" data-id="${esc(p.id)}" aria-label="${saved ? 'Remove from' : 'Add to'} wishlist">${icon('heart', 18)}</button>
      <button class="quick-add" data-action="quick-view" data-id="${esc(p.id)}">Quick view <span>+</span></button>
    </div>
    <div class="product-info"><div><a href="${productLink(p)}" class="product-name">${esc(p.name)}</a><span class="product-category">${esc(p.category)}</span></div><div class="product-price"><strong>${money(p.price)}</strong>${p.oldPrice ? `<del>${money(p.oldPrice)}</del>` : ''}</div></div>
  </article>`;
}

function homePage() {
  const featured = state.products.filter((p) => p.featured !== false).slice(0, 4);
  return `<main>
    <section class="hero wrap"><div class="hero-copy"><span class="eyebrow"><span class="eyebrow-line"></span> THE NEW SEASON IS HERE</span><h1>Find your<br/><em>everyday</em><br/>favourite.</h1><p>Pieces that feel like you. Considered silhouettes, beautiful little details, and the confidence to wear it your way.</p><div class="hero-cta"><a class="button button-dark" href="#shop">Shop the collection ${icon('arrow', 17)}</a><a class="under-link" href="#shop?category=New%20In">Discover new in</a></div><div class="hero-review"><div class="review-avatars"><span>R</span><span>A</span><span>M</span></div><div><div class="review-stars">★★★★★</div><small>Loved by 2,000+ happy wardrobes</small></div></div></div>
      <div class="hero-art"><img src="https://images.unsplash.com/photo-1772714601004-23b94ae3913d?auto=format&amp;fit=crop&amp;w=1600&amp;q=85" alt="Threadz editorial fashion campaign featuring a neutral tailored outfit" fetchpriority="high"/><div class="hero-stamp"><span>STYLE</span><b>is</b><span>PERSONAL</span></div><div class="hero-caption"><span>01 / 03</span><span>THE SOFT STRUCTURE EDIT</span></div><div class="hero-side-note">DRESS FOR<br/>YOURSELF.</div></div>
      <div class="hero-vertical">THREADZ · MADE TO BE WORN</div>
    </section>
    <section class="benefit-strip"><div class="wrap benefit-inner"><div>${icon('truck', 22)}<span><b>Free shipping</b><small>On orders above ₹999</small></span></div><div>${icon('shield', 22)}<span><b>Easy 7-day returns</b><small>Because fit should feel right</small></span></div><div>${icon('card', 22)}<span><b>Secure checkout</b><small>Safe & simple payments</small></span></div><div>${icon('sparkle', 22)}<span><b>Made to be loved</b><small>Details worth noticing</small></span></div></div></section>
    <section class="category-section wrap"><div class="section-heading"><div><span class="eyebrow">A GOOD PLACE TO START</span><h2>Shop by <em>mood.</em></h2></div><a class="text-link" href="#shop">View everything ${icon('arrow', 15)}</a></div><div class="category-grid category-grid-audience">
      <a class="category-tile category-tile-tall" href="#shop?category=Men"><div class="category-art category-photo"><img src="https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1200&q=85" alt="Men's casual fashion collection" loading="lazy"/></div><div class="category-label"><span>01 / EVERYDAY STYLE</span><h3>Men <b>↗</b></h3></div></a>
      <a class="category-tile" href="#shop?category=Women"><div class="category-art category-photo"><img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=85" alt="Women's kurta and ethnic wear collection" loading="lazy"/></div><div class="category-label"><span>02 / FEEL-GOOD FAVOURITES</span><h3>Women <b>↗</b></h3></div></a>
      <a class="category-tile" href="#shop?category=Kids"><div class="category-art category-photo"><img src="https://images.unsplash.com/photo-1503919005314-30d93d07d823?auto=format&fit=crop&w=1200&q=85" alt="Kids' colourful everyday clothing collection" loading="lazy"/></div><div class="category-label"><span>03 / LITTLE BIG MOMENTS</span><h3>Kids <b>↗</b></h3></div></a>
    </div></section>
    <section class="featured-section"><div class="wrap"><div class="section-heading"><div><span class="eyebrow">THE PIECES EVERYONE'S TALKING ABOUT</span><h2>Good things, <em>in rotation.</em></h2></div><a class="text-link" href="#shop">Shop bestsellers ${icon('arrow', 15)}</a></div><div class="product-grid">${featured.map(productCard).join('')}</div></div></section>
    <section class="editorial-banner wrap"><div class="editorial-visual"><div class="editorial-orbit"></div><div class="editorial-quote">“</div><span class="editorial-word">FEEL<br/>GOOD<br/>IN YOU.</span></div><div class="editorial-copy"><span class="eyebrow">A LITTLE THREADZ PHILOSOPHY</span><h2>Style isn't<br/>a rulebook.<br/><em>It's your story.</em></h2><p>We believe the best outfit is the one that makes you feel most like yourself. That's why we keep the details thoughtful, the fits effortless, and the possibilities wide open.</p><a class="button button-outline" href="#shop">Find your fit ${icon('arrow', 16)}</a></div></section>
    <section class="newsletter-section"><div class="wrap newsletter-inner"><div><span class="eyebrow">LET'S KEEP IN TOUCH</span><h2>A little note<br/>from <em>Threadz.</em></h2><p>First looks, fresh arrivals and 10% off your first order. No noise, just the good stuff.</p></div><form class="newsletter-form" id="newsletter-form"><label for="newsletter-email">Your email address</label><div><input id="newsletter-email" name="email" type="email" placeholder="hello@example.com" required/><button type="submit" aria-label="Subscribe">${icon('arrow', 18)}</button></div><small>By subscribing, you agree to receive Threadz & Looms updates.</small></form></div></section>
  </main>`;
}

function shopPage() {
  const filtered = state.products.filter((p) => {
    const matchesCategory = state.category === 'All' || (state.category === 'New In' ? p.badge === 'New' || p.badge === 'Just in' : p.category === state.category);
    const term = state.search.trim().toLowerCase();
    const matchesSearch = !term || `${p.name} ${p.category} ${p.description || ''}`.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });
  return `<main class="shop-page wrap"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><span>Shop</span></div><div class="shop-head"><div><span class="eyebrow">THE THREADZ COLLECTION</span><h1>Find your <em>fit.</em></h1><p>Thoughtful pieces for the days that make up your life.</p></div><div class="shop-count">${filtered.length} pieces to love</div></div><div class="shop-toolbar"><div class="filter-chips">${categories().map((cat) => `<button class="filter-chip ${state.category === cat ? 'active' : ''}" data-action="set-category" data-category="${esc(cat)}">${esc(cat)}</button>`).join('')}</div><span class="sort-note">Showing ${filtered.length} of ${state.products.length}</span></div>${state.search ? `<div class="search-summary">Results for <b>“${esc(state.search)}”</b><button data-action="clear-search">Clear search ×</button></div>` : ''}<div class="product-grid shop-grid">${filtered.length ? filtered.map(productCard).join('') : `<div class="empty-state"><span>✳</span><h3>No pieces found just yet.</h3><p>Try another search or browse the full collection.</p><button class="button button-dark" data-action="clear-filters">View all pieces</button></div>`}</div></main>`;
}

function productPage() {
  const id = decodeURIComponent(location.hash.split('/')[1] || '');
  const p = getProduct(id);
  if (!p) return `<main class="wrap not-found"><h1>That piece is taking a break.</h1><a class="button button-dark" href="#shop">Back to the collection</a></main>`;
  return `<main class="product-page wrap"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><a href="#shop">Shop</a><span>/</span><span>${esc(p.name)}</span></div><div class="product-detail"><div class="detail-image"><img src="${esc(p.image)}" alt="${esc(p.name)}"/></div><div class="detail-copy"><span class="eyebrow">${esc(p.category.toUpperCase())} · THREADZ EDIT</span><h1>${esc(p.name)}</h1><div class="detail-price"><b>${money(p.price)}</b>${p.oldPrice ? `<del>${money(p.oldPrice)}</del><span>Save ${Math.round((1 - p.price / p.oldPrice) * 100)}%</span>` : ''}</div><p class="detail-description">${esc(p.description || 'Thoughtful details and an easy fit, made for your everyday.')}</p><div class="detail-field"><div class="field-heading"><b>Choose your size</b><a href="#home">Size guide</a></div><div class="size-options">${(p.sizes || ['XS', 'S', 'M', 'L', 'XL']).map((s) => `<button class="size-option" data-action="select-size" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div></div><div class="detail-field"><b>Colour</b><div class="colour-options">${(p.colors || ['As shown']).map((c, i) => `<button class="colour-option ${i === 0 ? 'selected' : ''}" data-action="select-colour" data-colour="${esc(c)}"><i></i>${esc(c)}</button>`).join('')}</div></div><button class="button button-dark add-detail-button" data-action="add-to-cart" data-id="${esc(p.id)}">Add to bag · ${money(p.price)} ${icon('bag', 17)}</button><button class="detail-wish" data-action="toggle-wishlist" data-id="${esc(p.id)}">${icon('heart', 17)} Save to wishlist</button><div class="product-assurances"><div>${icon('truck', 19)} Free shipping over ₹999</div><div>${icon('shield', 19)} Easy 7-day returns</div><div>${icon('card', 19)} Secure payments</div></div><div class="detail-accordion"><details open><summary>Product details</summary><p>${esc(p.description || '')} Designed for comfort, made for repeat wear. Please refer to the garment care label for washing instructions.</p></details><details><summary>Delivery & returns</summary><p>Orders are usually dispatched within 1–2 business days. Eligible items can be returned within 7 days of delivery.</p></details></div></div></div></main>`;
}

function authPage(mode) {
  const signup = mode === 'signup';
  const phoneMode = state.authMethod === 'phone';
  let phoneContent = '';
  if (phoneMode) {
    if (state.phoneOtpSent) {
      phoneContent = '<form id="phone-otp-form"><p class="threadz-phone-hint">Enter the 6-digit code sent to <b>' + esc(state.phoneNumberPending) + '</b>.</p><label>SMS verification code<input name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" pattern="[0-9]{6}" maxlength="6" required/></label><button class="auth-continue" type="submit">Verify &amp; continue</button><button class="auth-text-button" type="button" data-action="phone-edit">Use a different number</button></form>';
    } else {
      phoneContent = '<form id="phone-auth-form" data-mode="' + (signup ? 'signup' : 'login') + '">' +
        (signup ? '<label>Your name<input name="name" type="text" placeholder="Your full name" autocomplete="name" required/></label>' : '') +
        '<label>Country / region<input class="country-readonly" value="India (+91)" readonly aria-label="Country or region"/></label>' +
        '<label>Phone number<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+91 98765 43210" value="+91 " required/><small class="field-help">We will send a one-time password by SMS.</small></label>' +
        '<div id="phone-recaptcha"></div><button class="auth-continue" type="submit">Continue</button></form>';
    }
  }
  const emailContent = '<form id="auth-form" data-mode="' + (signup ? 'signup' : 'login') + '" class="threadz-email-form">' +
    '<label>Email<input name="email" type="email" value="' + esc(state.authEmailValue || '') + '" placeholder="you@example.com" autocomplete="email" required/></label>' +
    (state.authEmailExpanded
      ? '<div class="auth-password-step">' + (signup ? '<label>Your name<input name="name" type="text" placeholder="Your full name" autocomplete="name" required/></label>' : '') +
        '<label>Password<input name="password" type="password" placeholder="At least 6 characters" minlength="6" autocomplete="' + (signup ? 'new-password' : 'current-password') + '" required/></label>' +
        (!signup ? '<button class="auth-text-button forgot-link" type="button" data-action="forgot-password">Forgot password?</button>' : '') +
        '<button class="auth-continue" type="submit">' + (signup ? 'Create account' : 'Continue') + '</button></div>'
      : '<button class="auth-continue" type="button" data-action="auth-email-continue">Continue</button>') +
    '</form>';
  return '<main class="threadz-auth-page">' +
    '<a href="#home" class="auth-back-round" aria-label="Back to shopping">' + icon('arrow',22) + '</a>' +
    '<section class="threadz-auth-panel" aria-label="Threadz account access">' +
      '<a class="threadz-auth-brand" href="#home"><img src="./threadz-mark.png" alt="Threadz ribbon mark"/><span>Threadz<small>&amp; LOOMS</small></span></a>' +
      '<span class="auth-kicker">THREADZ &amp; LOOMS ACCOUNT</span><h1>Log in or sign up</h1>' +
      '<p class="auth-intro">Welcome to your wardrobe. Sign in or create an account to save favourites and follow your orders.</p>' +
      (state.authError ? '<div class="threadz-auth-error" role="alert">' + esc(state.authError) + '</div>' : '') +
      (phoneMode ? phoneContent : emailContent) +
      '<div class="threadz-auth-divider"><span>OR</span></div>' +
      '<button class="threadz-auth-provider" type="button" data-action="google-signin"><span class="google-mark">G</span> Continue with Google</button>' +
      '<button class="threadz-auth-provider" type="button" data-action="set-auth-method" data-method="' + (phoneMode ? 'email' : 'phone') + '"><span class="provider-symbol">' + (phoneMode ? '✉' : '⌕') + '</span> Continue with ' + (phoneMode ? 'email' : 'phone') + '</button>' +
      '<p class="threadz-auth-switch">' + (signup ? 'Already have an account? ' : 'New to Threadz &amp; Looms? ') + '<a href="' + (signup ? '#login' : '#signup') + '">' + (signup ? 'Log in' : 'Sign up') + '</a></p>' +
      '<p class="threadz-auth-legal">By continuing, you agree to our <a href="#home">Terms of Use</a> and <a href="#home">Privacy Policy</a>.</p>' +
    '</section></main>';
}
function cartDrawer() {
  const empty = state.cart.length === 0;
  return `<div class="drawer-backdrop" data-action="close-cart"></div><aside class="cart-drawer" aria-label="Shopping bag"><div class="drawer-head"><div><span class="eyebrow">YOUR GOOD FINDS</span><h2>Your bag <small>(${totalCount()})</small></h2></div><button class="close-button" data-action="close-cart" aria-label="Close bag">${icon('close', 20)}</button></div>${empty ? `<div class="cart-empty"><div class="empty-bag">${icon('bag', 35)}</div><h3>Your bag is waiting.</h3><p>Give it something good to carry.</p><a class="button button-dark" href="#shop" data-action="close-cart">Explore the collection ${icon('arrow', 16)}</a></div>` : `<div class="cart-items">${state.cart.map((item) => { const p = getProduct(item.id) || item; return `<div class="cart-item"><img src="${esc(p.image || './product-dress.svg')}" alt="${esc(p.name)}"/><div class="cart-item-info"><b>${esc(p.name)}</b><small>${esc(item.size || 'One size')} · ${esc(item.color || (p.colors || [''])[0])}</small><strong>${money(p.price)}</strong><div class="qty-control"><button data-action="qty-down" data-id="${esc(p.id)}" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button data-action="qty-up" data-id="${esc(p.id)}" aria-label="Increase quantity">+</button></div></div><button class="remove-item" data-action="remove-item" data-id="${esc(p.id)}" aria-label="Remove item">${icon('trash', 16)}</button></div>`; }).join('')}</div><div class="drawer-summary"><div class="shipping-progress"><span>${subtotal() >= 999 ? 'You unlocked free shipping!' : `You're ${money(999 - subtotal())} away from free shipping`}</span><div><i style="width:${Math.min(100, subtotal() / 999 * 100)}%"></i></div></div><div class="summary-line"><span>Subtotal</span><b>${money(subtotal())}</b></div><div class="summary-line"><span>Shipping</span><b>${shippingCost() ? money(shippingCost()) : 'Free'}</b></div><div class="summary-line total-line"><span>Total</span><b>${money(cartTotal())}</b></div><button class="button button-dark checkout-button" data-action="checkout">Continue to checkout ${icon('arrow', 17)}</button><p class="secure-note">${icon('shield', 14)} Secure checkout · Easy 7-day returns</p></div>`}</aside>`;
}

function quickViewModal() {
  const p = state.quickProduct && getProduct(state.quickProduct);
  if (!p) return '';
  return `<div class="modal-backdrop" data-action="close-quick"></div><section class="quick-modal" role="dialog" aria-modal="true" aria-label="Quick view"><button class="close-button quick-close" data-action="close-quick" aria-label="Close">${icon('close', 20)}</button><div class="quick-image"><img src="${esc(p.image)}" alt="${esc(p.name)}"/></div><div class="quick-info"><span class="eyebrow">${esc(p.category.toUpperCase())}</span><h2>${esc(p.name)}</h2><div class="detail-price"><b>${money(p.price)}</b>${p.oldPrice ? `<del>${money(p.oldPrice)}</del>` : ''}</div><p>${esc(p.description || '')}</p><b class="quick-size-label">Choose your size</b><div class="size-options">${(p.sizes || ['XS', 'S', 'M', 'L', 'XL']).map((s) => `<button class="size-option" data-action="select-size" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div><button class="button button-dark" data-action="add-to-cart" data-id="${esc(p.id)}">Add to bag ${icon('bag', 17)}</button><a class="text-link" href="${productLink(p)}" data-action="close-quick">View full details ${icon('arrow', 14)}</a></div></section>`;
}

function accountPage() {
  if (!state.currentUser) return `<main class="wrap account-page"><div class="account-empty"><span class="eyebrow">YOUR THREADZ & LOOMS ACCOUNT</span><h1>Keep your <em>favourites</em> close.</h1><p>Sign in to see your orders, saved pieces and account details.</p><a class="button button-dark" href="#login">Sign in ${icon('arrow', 16)}</a><a class="text-link" href="#signup">Create an account</a></div></main>`;
  const name = state.profile?.displayName || state.currentUser.displayName || state.currentUser.email?.split('@')[0] || 'there';
  return `<main class="wrap account-page"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><span>My account</span></div><div class="account-welcome"><div><span class="eyebrow">YOUR LITTLE CORNER</span><h1>Hello, <em>${esc(name.split(' ')[0])}.</em></h1><p>Everything you love, all in one place.</p></div><button class="button button-outline" data-action="logout">Sign out</button></div><div class="account-cards"><a href="#shop" class="account-card"><span>${icon('bag', 23)}</span><h3>Keep exploring</h3><p>Find a new favourite for your wardrobe.</p><b>Shop now ↗</b></a><a href="#wishlist" class="account-card"><span>${icon('heart', 23)}</span><h3>Your wishlist</h3><p>${state.wishlist.length} saved ${state.wishlist.length === 1 ? 'piece' : 'pieces'} waiting for you.</p><b>View saved pieces ↗</b></a><div class="account-card"><span>${icon('shield', 23)}</span><h3>Account details</h3><p>${esc(state.currentUser.email || '')}</p><b>Profile verified ${icon('check', 14)}</b></div></div><div class="account-orders"><h2>Your orders</h2>${state.orders.length ? state.orders.slice(0, 8).map((order) => `<div class="account-order-row"><div><b>${esc(order.id)}</b><small>${esc(order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : 'Recently placed')}</small></div><span>${esc(order.status || 'Placed')}</span><strong>${money(order.total)}</strong></div>`).join('') : '<p>Your recent purchases will appear here after checkout.</p>'}</div></main>`;
}

function wishlistPage() {
  const saved = state.products.filter((p) => state.wishlist.includes(p.id));
  return `<main class="wrap shop-page"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><span>Wishlist</span></div><div class="shop-head"><div><span class="eyebrow">THE PIECES YOU LOVE</span><h1>Your <em>wishlist.</em></h1><p>Keep the good ones close.</p></div><div class="shop-count">${saved.length} saved</div></div><div class="product-grid shop-grid">${saved.length ? saved.map(productCard).join('') : `<div class="empty-state"><span>♡</span><h3>Your wishlist is a blank canvas.</h3><p>Tap the heart on anything you love and it will be waiting here.</p><a class="button button-dark" href="#shop">Find a favourite</a></div>`}</div></main>`;
}

function checkoutPage() {
  if (!state.cart.length) return `<main class="wrap checkout-empty"><h1>Your bag is feeling a little light.</h1><a class="button button-dark" href="#shop">Explore the collection</a></main>`;
  if (!state.currentUser) {
    state.returnToCheckout = true;
    return `<main class="wrap checkout-empty"><span class="eyebrow">ONE QUICK STEP</span><h1>Sign in to <em>check out.</em></h1><p>Your bag is safe. Sign in or create an account to continue.</p><a class="button button-dark" href="#login">Sign in to continue ${icon('arrow', 16)}</a></main>`;
  }
  return `<main class="wrap checkout-page"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><a href="#shop">Shop</a><span>/</span><span>Checkout</span></div><div class="checkout-title"><span class="eyebrow">ALMOST YOURS</span><h1>Let's make it <em>official.</em></h1></div><div class="checkout-layout"><form class="checkout-form" id="checkout-form"><section class="checkout-section"><div class="checkout-section-title"><span>01</span><div><h3>Delivery details</h3><p>Where should we send the good stuff?</p></div></div><div class="form-grid"><label>Full name<input name="name" type="text" value="${esc(state.profile?.displayName || state.currentUser.displayName || '')}" required/></label><label>Phone number<input name="phone" type="tel" inputmode="numeric" placeholder="10-digit mobile number" required/></label><label class="span-two">Address<input name="address" type="text" placeholder="House / flat, street, area" required/></label><label>City<input name="city" type="text" placeholder="City" required/></label><label>PIN code<input name="pincode" type="text" inputmode="numeric" pattern="[0-9]{6}" placeholder="6-digit PIN" required/></label><label class="span-two">State<input name="state" type="text" placeholder="State" required/></label></div></section><section class="checkout-section"><div class="checkout-section-title"><span>02</span><div><h3>Payment method</h3><p>Choose what works for you.</p></div></div><div class="payment-options"><label class="payment-option"><input type="radio" name="payment" value="razorpay" checked/><span class="payment-icon">${icon('card', 21)}</span><span><b>Pay online</b><small>UPI, cards, net banking & wallets via Razorpay</small></span><span class="payment-tag">Recommended</span></label><label class="payment-option"><input type="radio" name="payment" value="cod"/><span class="payment-icon">${icon('truck', 21)}</span><span><b>Cash on delivery</b><small>Pay when your order arrives</small></span></label></div><p class="payment-hint">Online payments become active once your Razorpay keys are added to Vercel. Cash on delivery is available in this preview.</p></section><button class="button button-dark place-order" type="submit">Place order · ${money(cartTotal())} ${icon('arrow', 17)}</button><p class="secure-note">${icon('shield', 14)} Your details are protected with secure checkout.</p></form><aside class="order-summary"><h3>Your bag <small>(${totalCount()} items)</small></h3>${state.cart.map((item) => { const p = getProduct(item.id) || item; return `<div class="summary-product"><img src="${esc(p.image)}" alt=""/><div><b>${esc(p.name)}</b><small>Qty ${item.qty} · ${esc(item.size || 'One size')}</small></div><strong>${money(p.price * item.qty)}</strong></div>`; }).join('')}<div class="summary-line"><span>Subtotal</span><b>${money(subtotal())}</b></div><div class="summary-line"><span>Shipping</span><b>${shippingCost() ? money(shippingCost()) : 'Free'}</b></div><div class="summary-line total-line"><span>Total</span><b>${money(cartTotal())}</b></div><div class="summary-note">A good choice. A good fit. A little more you.</div></aside></div></main>`;
}

function orderConfirmationPage() {
  const order = state.lastOrder || readJSON('threadz-last-order-v1', null);
  return `<main class="wrap confirmation-page"><div class="confirmation-icon">${icon('check', 34)}</div><span class="eyebrow">IT'S OFFICIALLY ON ITS WAY</span><h1>Order placed.<br/><em>Good choice.</em></h1><p>Thank you for choosing Threadz. We've saved your order and will keep you posted on its journey.</p>${order ? `<div class="confirmation-number">Order reference <b>${esc(order.id || 'TZ-' + Date.now().toString().slice(-6))}</b><span>${money(order.total || 0)}</span></div>` : ''}<div class="confirmation-actions"><a href="#shop" class="button button-dark">Keep exploring ${icon('arrow', 16)}</a><a href="#account" class="text-link">View my account</a></div></main>`;
}

function adminPage() {
  if (!isAdmin()) return `<main class="wrap not-found"><div class="not-found-mark">✳</div><span class="eyebrow">PAGE NOT AVAILABLE</span><h1>Let's get you <em>back.</em></h1><p>This page isn't available.</p><a class="button button-dark" href="#home">Back to Threadz</a></main>`;
  const orders = state.orders;
  return `<main class="admin-shell"><aside class="admin-sidebar"><a class="brand" href="#home"><img src="./threadz-mark.png" alt=""/><span>Threadz <small class="brand-amp">&amp; Looms</small></span></a><span class="admin-label">STORE MANAGEMENT</span><a class="admin-nav-item active" href="#admin">${icon('sparkle', 18)} Overview</a><a class="admin-nav-item" href="#admin" data-action="admin-products">${icon('bag', 18)} Products <span>${state.products.length}</span></a><a class="admin-nav-item" href="#admin" data-action="admin-orders">${icon('card', 18)} Orders <span>${orders.length}</span></a><div class="admin-sidebar-bottom"><div class="admin-user"><div class="admin-avatar">T</div><div><b>Threadz admin</b><small>${firebaseConfigured ? esc(state.currentUser?.email || 'Admin') : 'Local preview mode'}</small></div></div><button data-action="admin-exit">Back to storefront ↗</button></div></aside><section class="admin-main"><div class="admin-topbar"><div><span class="eyebrow">MONDAY, ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</span><h1>Good morning, <em>admin.</em></h1></div><div class="admin-top-actions"><span class="admin-live-dot">Store preview</span><button class="button button-dark" data-action="toggle-admin-form">${icon('plus', 16)} Add a product</button></div></div><div class="admin-stats"><div class="admin-stat"><span>PRODUCTS IN STORE</span><b>${state.products.length}</b><small>${firebaseConfigured ? 'Synced with Firestore' : 'Saved in this browser'}</small></div><div class="admin-stat"><span>ORDERS IN PREVIEW</span><b>${orders.length}</b><small>Recent customer orders</small></div><div class="admin-stat"><span>SHOPPING BAG ITEMS</span><b>${totalCount()}</b><small>Across this preview session</small></div></div>${state.adminFormOpen ? `<section class="admin-product-form-panel"><div class="admin-panel-heading"><div><span class="eyebrow">PRODUCT CATALOGUE</span><h2>Add a new piece.</h2></div><button class="close-button" data-action="toggle-admin-form" aria-label="Close">${icon('close', 19)}</button></div><form id="admin-product-form" class="admin-product-form"><label>Product name<input name="name" required placeholder="e.g. The Sunday Shirt"/></label><label>Category<select name="category" required><option value="">Choose category</option><option>Dresses</option><option>Tops</option><option>Bottoms</option><option>Sets</option><option>Men</option><option>Women</option><option>Kids</option></select></label><label>Price (₹)<input name="price" type="number" min="1" step="1" required placeholder="1990"/></label><label>Compare-at price (₹)<input name="oldPrice" type="number" min="0" step="1" placeholder="2490"/></label><label class="span-two">Short description<textarea name="description" rows="3" placeholder="What makes this piece special?"></textarea></label><label>Sizes<input name="sizes" type="text" placeholder="XS, S, M, L, XL" value="XS, S, M, L, XL"/></label><label>Colour names<input name="colors" type="text" placeholder="Black, Cream" value="As shown"/></label><label class="span-two">Product image<input name="image" type="file" accept="image/*"/><small class="input-help">Upload a JPG, PNG or WEBP. Keep images under 5 MB.</small></label><div class="span-two admin-form-actions"><button type="button" class="button button-outline" data-action="toggle-admin-form">Cancel</button><button type="submit" class="button button-dark">Save product ${icon('arrow', 16)}</button></div></form></section>` : ''}<section class="admin-table-panel" id="admin-products-panel"><div class="admin-panel-heading"><div><span class="eyebrow">THE THREADZ COLLECTION</span><h2>Products <small>${state.products.length}</small></h2></div><button class="text-link" data-action="toggle-admin-form">+ Add a product</button></div><div class="admin-product-list"><div class="admin-list-head"><span>PRODUCT</span><span>CATEGORY</span><span>PRICE</span><span>STATUS</span><span></span></div>${state.products.map((p) => `<div class="admin-product-row"><div class="admin-product-cell"><img src="${esc(p.image)}" alt=""/><div><b>${esc(p.name)}</b><small>ID: ${esc(p.id)}</small></div></div><span>${esc(p.category)}</span><b>${money(p.price)}</b><span class="status-pill">Live</span><button class="remove-product" data-action="delete-product" data-id="${esc(p.id)}" aria-label="Delete ${esc(p.name)}">${icon('trash', 16)}</button></div>`).join('')}</div></section><section class="admin-orders-panel" id="admin-orders-panel"><div class="admin-panel-heading"><div><span class="eyebrow">CUSTOMER CHECKOUTS</span><h2>Recent orders</h2></div></div>${orders.length ? orders.slice().reverse().slice(0, 5).map((o) => `<div class="admin-order-row"><b>${esc(o.id)}</b><span>${esc(o.customerName || o.customer || 'Threadz customer')}</span><span>${esc(o.paymentMethod || 'COD')}</span><b>${money(o.total)}</b><span class="status-pill">${esc(o.status || 'Placed')}</span></div>`).join('') : `<div class="admin-empty-orders"><span>${icon('bag', 24)}</span><b>No orders yet.</b><small>New customer orders will show up here.</small></div>`}</section></section></main>`;
}

function render() {
  const route = getRoute();
  let page = '';
  if (route === 'home') page = homePage();
  else if (route === 'shop') page = shopPage();
  else if (route.startsWith('product')) page = productPage();
  else if (route === 'login' || route === 'signup') page = authPage(route);
  else if (route === 'admin') page = adminPage();
  else if (route === 'account') page = accountPage();
  else if (route === 'wishlist') page = wishlistPage();
  else if (route === 'checkout') page = checkoutPage();
  else if (route === 'order-confirmed') page = orderConfirmationPage();
  else page = `<main class="wrap not-found"><h1>Let's find our way back.</h1><a class="button button-dark" href="#home">Back home</a></main>`;

  const isAuth = route === 'login' || route === 'signup';
  const isAdminRoute = route === 'admin';
  const isStandalone = isAuth || isAdminRoute;
  const overlay = state.drawer === 'cart' ? cartDrawer() : '';
  appRoot.innerHTML = `${!isStandalone ? header() : ''}${state.notice ? `<div class="toast toast-${state.noticeKind}" role="status">${esc(state.notice)}<button data-action="dismiss-notice">${icon('close', 15)}</button></div>` : ''}${page}${!isStandalone ? footer() : ''}${state.quickProduct ? quickViewModal() : ''}${overlay}`;
}

function updateCart(nextCart) { state.cart = nextCart; writeJSON(CART_KEY, nextCart); }
function addToCart(id, size = 'M', color = '') {
  const p = getProduct(id);
  if (!p) return;
  const found = state.cart.find((x) => x.id === id && x.size === size && x.color === color);
  if (found) found.qty += 1;
  else state.cart.push({ id, qty: 1, size, color: color || (p.colors || ['As shown'])[0], price: p.price });
  updateCart(state.cart);
  state.quickProduct = null;
  state.drawer = 'cart';
  setNotice(`${p.name} added to your bag.`);
  render();
}
function toggleWishlist(id) {
  state.wishlist = state.wishlist.includes(id) ? state.wishlist.filter((x) => x !== id) : [...state.wishlist, id];
  writeJSON(WISHLIST_KEY, state.wishlist);
  render();
}

async function handleAuthSubmit(form) {
  const data = new FormData(form);
  const email = String(data.get('email') || '').trim().toLowerCase();
  const password = String(data.get('password') || '');
  const name = String(data.get('name') || '').trim();
  const mode = form.dataset.mode;
  state.authEmailValue = email;
  state.authBusy = true; state.authError = ''; render();
  try {
    if (firebaseConfigured && state.services) {
      const a = state.services.authSdk;
      let credential;
      if (mode === 'signup') credential = await a.createUserWithEmailAndPassword(state.services.auth, email, password);
      else credential = await a.signInWithEmailAndPassword(state.services.auth, email, password);
      if (mode === 'signup' && name) {
        await a.updateProfile(credential.user, { displayName: name });
        await loadProfile(credential.user);
        try { await state.services.dbSdk.updateDoc(state.services.dbSdk.doc(state.services.db, 'users', credential.user.uid), { displayName: name }); }
        catch (profileWriteError) { console.warn('Customer profile update queued until Firestore is online:', profileWriteError?.code); }
      } else await loadProfile(credential.user);
      state.currentUser = credential.user;
    } else {
      const accounts = readJSON('threadz-demo-users-v1', []);
      if (mode === 'signup') {
        if (accounts.some((u) => u.email === email)) throw new Error('An account with this email already exists. Sign in instead.');
        accounts.push({ email, displayName: name || email.split('@')[0] });
        writeJSON('threadz-demo-users-v1', accounts);
      } else if (!accounts.some((u) => u.email === email)) {
        throw new Error('No preview account found. Create an account first.');
      }
      const person = accounts.find((u) => u.email === email) || { email, displayName: name };
      state.currentUser = { uid: `preview-${btoa(email).replace(/=/g, '')}`, email, displayName: person.displayName };
      state.profile = { ...person, role: 'user' };
      state.orders = readJSON('threadz-demo-orders-v1', []);
      writeJSON(SESSION_KEY, state.currentUser);
    }
    state.authBusy = false;
    setNotice(mode === 'signup' ? 'Your Threadz account is ready.' : 'Welcome back to Threadz.');
    if (state.returnToCheckout) { state.returnToCheckout = false; location.hash = '#checkout'; }
    else location.hash = '#account';
  } catch (error) {
    console.error(error);
    state.authBusy = false;
    state.authError = readableAuthError(error);
    render();
  }
}

async function sendPhoneCode(form) {
  if (!firebaseConfigured || !state.services) {
    state.authError = 'Phone SMS sign-in needs your live Firebase project. Start the site with Firebase configured to receive real SMS codes.';
    render(); return;
  }
  const data = new FormData(form);
  state.phoneDisplayName = String(data.get('name') || '').trim();
  const rawPhone = String(data.get('phone') || '').replace(/[\s()-]/g, '');
  const phone = rawPhone.startsWith('+') ? rawPhone : `+91${rawPhone.replace(/^0/, '')}`;
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) { state.authError = 'Enter a valid mobile number with country code, for example +91 98765 43210.'; render(); return; }
  state.authBusy = true; state.authError = ''; render();
  try {
    const a = state.services.authSdk;
    if (state.recaptchaVerifier) {
      try { state.recaptchaVerifier.clear(); } catch {}
      state.recaptchaVerifier = null;
    }
    state.recaptchaVerifier = new a.RecaptchaVerifier(state.services.auth, 'phone-recaptcha', { size: 'invisible' });
    await state.recaptchaVerifier.render();
    state.phoneConfirmation = await a.signInWithPhoneNumber(state.services.auth, phone, state.recaptchaVerifier);
    state.phoneNumberPending = phone;
    state.phoneOtpSent = true;
    state.authBusy = false;
    setNotice(`Verification code sent to ${phone}.`);
    render();
  } catch (error) {
    state.authBusy = false;
    state.authError = readableAuthError(error);
    render();
  }
}

async function verifyPhoneCode(form) {
  if (!state.phoneConfirmation) { state.authError = 'Request a new SMS code first.'; render(); return; }
  const otp = String(new FormData(form).get('otp') || '').trim();
  if (!/^\d{6}$/.test(otp)) { state.authError = 'Enter the 6-digit SMS verification code.'; render(); return; }
  state.authBusy = true; state.authError = ''; render();
  try {
    const credential = await state.phoneConfirmation.confirm(otp);
    const user = credential.user;
    if (state.phoneDisplayName && !user.displayName) {
      await state.services.authSdk.updateProfile(user, { displayName: state.phoneDisplayName });
      try { await state.services.dbSdk.setDoc(state.services.dbSdk.doc(state.services.db, 'users', user.uid), { displayName: state.phoneDisplayName, phoneNumber: user.phoneNumber || state.phoneNumberPending, email: user.email || '', role: 'user', createdAt: new Date().toISOString() }, { merge: true }); }
      catch (profileWriteError) { console.warn('Phone profile sync deferred until Firestore is online:', profileWriteError?.code); }
    }
    await loadProfile(user);
    state.currentUser = user;
    state.phoneConfirmation = null;
    state.phoneOtpSent = false;
    state.phoneNumberPending = '';
    state.phoneDisplayName = '';
    state.authBusy = false;
    if (state.recaptchaVerifier) {
      try { state.recaptchaVerifier.clear(); } catch {}
      state.recaptchaVerifier = null;
    }
    setNotice('Your phone number is verified. Welcome to Threadz.');
    if (state.returnToCheckout) { state.returnToCheckout = false; location.hash = '#checkout'; }
    else location.hash = '#account';
  } catch (error) {
    state.authBusy = false;
    state.authError = readableAuthError(error);
    render();
  }
}

function readableAuthError(error) {
  const code = String(error?.code || '');
  if (code.includes('email-already-in-use')) return 'That email already has an account. Sign in instead.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Those sign-in details do not match. Please try again.';
  if (code.includes('weak-password')) return 'Choose a password with at least 6 characters.';
  if (code.includes('invalid-email')) return 'Please enter a valid email address.';
  if (code.includes('popup-closed')) return 'Google sign-in was closed before it finished.';
  if (code.includes('popup-blocked')) return 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.';
  if (code.includes('unauthorized-domain')) return 'This website domain is not authorized in Firebase Authentication. Add both threadz-kappa.vercel.app and threadz-admin.vercel.app under Authentication → Settings → Authorized domains.';
  if (code.includes('operation-not-allowed')) return 'Google sign-in is not enabled. Turn on the Google provider in Firebase Authentication → Sign-in method.';
  if (code.includes('invalid-oauth-client-id')) return 'Google OAuth is not configured correctly. Check the Web client ID and secret in Firebase Authentication → Google provider.';
  if (code.includes('internal-error')) return 'Google sign-in failed inside Firebase. Check: Google provider enabled; Firebase Web OAuth client ID and secret match the Google Cloud Web client; both Threadz domains are Firebase Authorized Domains; and the reCAPTCHA Enterprise App Check key allows both domains. If App Check is enforced for Authentication, confirm this web app is registered and receiving valid App Check tokens.';
  if (code.includes('network-request-failed')) return 'The sign-in request could not reach Google/Firebase. Check your connection and try again.';
  if (code.includes('web-storage-unsupported')) return 'This browser is blocking the storage needed for sign-in. Open Threadz in Chrome and enable site storage.';
  if (code.includes('invalid-phone-number')) return 'That mobile number is not valid. Include the country code, such as +91.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Please wait a while before requesting another code.';
  if (code.includes('invalid-verification-code')) return 'That SMS code is incorrect. Check it and try again.';
  if (code.includes('code-expired')) return 'That SMS code has expired. Request a fresh code.';
  if (code.includes('captcha-check-failed') || code.includes('missing-recaptcha-token')) return 'Phone verification could not complete. Refresh and try again.';
  if (code.includes('quota-exceeded')) return 'Firebase SMS quota has been reached. Try again later or configure billing.';
  return error?.message || 'Something went wrong. Please try again.';
}

async function googleSignIn() {
  try {
    if (firebaseConfigured && state.services) {
      const a = state.services.authSdk;
      const provider = new a.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      let result;
      try {
        result = await a.signInWithPopup(state.services.auth, provider);
      } catch (popupError) {
        // A redirect is a safe fallback only when the browser explicitly blocks
        // or does not support the popup. Do not mask server/OAuth configuration errors.
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(popupError?.code)) {
          await a.signInWithRedirect(state.services.auth, provider);
          return;
        }
        throw popupError;
      }
      await loadProfile(result.user);
      state.currentUser = result.user;
    } else {
      const email = 'preview.google@threadz.store';
      state.currentUser = { uid: 'preview-google', email, displayName: 'Google Preview Shopper' };
      state.profile = { displayName: 'Google Preview Shopper', email, role: 'user' };
      writeJSON(SESSION_KEY, state.currentUser);
    }
    if (state.returnToCheckout) { state.returnToCheckout = false; location.hash = '#checkout'; }
    else location.hash = '#account';
  } catch (error) {
    console.error('Threadz Google sign-in failed:', {
      code: error?.code,
      message: error?.message,
      originalError: error?.customData?.originalError,
      serverResponse: error?.customData?._tokenResponse || error?.customData?.serverResponse,
    });
    state.authError = readableAuthError(error);
    render();
  }
}

async function logout() {
  if (firebaseConfigured && state.services) await state.services.authSdk.signOut(state.services.auth);
  state.currentUser = null; state.profile = null;
  storageRemoveItem(SESSION_KEY);
  state.drawer = ''; location.hash = '#home';
  setNotice('You have been signed out. See you soon.');
  render();
}

async function addAdminProduct(form) {
  const data = new FormData(form);
  const file = data.get('image');
  const name = String(data.get('name') || '').trim();
  const price = Number(data.get('price'));
  const oldPrice = Number(data.get('oldPrice') || 0);
  if (!name || !price || price < 1) throw new Error('Add a product name and a valid price.');
  const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-5)}`;
  let imageUrl = './product-dress.svg';
  const product = {
    name, category: String(data.get('category') || 'Dresses'), price, oldPrice,
    description: String(data.get('description') || ''),
    sizes: String(data.get('sizes') || 'XS, S, M, L, XL').split(',').map((x) => x.trim()).filter(Boolean),
    colors: String(data.get('colors') || 'As shown').split(',').map((x) => x.trim()).filter(Boolean),
    badge: 'New', featured: true,
  };

  if (firebaseConfigured && state.services) {
    if (!isAdmin()) throw new Error('Your account does not have admin permissions.');
    if (file instanceof File && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) throw new Error('Please choose an image smaller than 5 MB.');
      const storageRef = state.services.storageSdk.ref(state.services.storage, `products/${state.currentUser.uid}/${id}-${file.name}`);
      const uploaded = await state.services.storageSdk.uploadBytes(storageRef, file, { contentType: file.type });
      imageUrl = await state.services.storageSdk.getDownloadURL(uploaded.ref);
    }
    product.image = imageUrl;
    await state.services.dbSdk.setDoc(state.services.dbSdk.doc(state.services.db, 'products', id), { ...product, createdAt: new Date().toISOString() });
  } else {
    if (file instanceof File && file.size > 0) {
      if (file.size > 1.5 * 1024 * 1024) throw new Error('For this local preview, use an image under 1.5 MB.');
      imageUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
    }
    product.image = imageUrl;
    const local = readJSON('threadz-demo-products-v1', []);
    local.unshift({ id, ...product });
    writeJSON('threadz-demo-products-v1', local);
  }
  await loadProducts();
  if (!firebaseConfigured) {
    const local = readJSON('threadz-demo-products-v1', []);
    state.products = [...local, ...starterProducts];
  }
  state.adminFormOpen = false;
  setNotice(`${name} has been added to your collection.`);
  render();
}

async function deleteProduct(id) {
  const p = getProduct(id);
  if (!p || !confirm(`Remove “${p.name}” from the store?`)) return;
  if (firebaseConfigured && state.services) {
    if (!isAdmin()) { setNotice('Admin permission is required.', 'error'); render(); return; }
    await state.services.dbSdk.deleteDoc(state.services.dbSdk.doc(state.services.db, 'products', id));
    await loadProducts();
  } else {
    const local = readJSON('threadz-demo-products-v1', []).filter((x) => x.id !== id);
    writeJSON('threadz-demo-products-v1', local);
    state.products = [...local, ...starterProducts.filter((x) => x.id !== id)];
  }
  setNotice('Product removed from the collection.'); render();
}

async function loadRazorpayScript() {
  if (window.Razorpay) return true;
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.body.appendChild(script);
  });
}

async function submitCheckout(form) {
  const data = new FormData(form);
  const paymentMethod = String(data.get('payment') || 'razorpay');
  const address = {
    name: String(data.get('name') || '').trim(),
    phone: String(data.get('phone') || '').trim(),
    address: String(data.get('address') || '').trim(),
    city: String(data.get('city') || '').trim(),
    pincode: String(data.get('pincode') || '').trim(),
    state: String(data.get('state') || '').trim(),
  };
  if (firebaseConfigured && state.services) {
    const token = await state.currentUser.getIdToken();
    const response = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ items: state.cart.map((x) => ({ id: x.id, qty: x.qty })), paymentMethod, address }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'We could not create your order.');
    if (paymentMethod === 'cod') {
      state.lastOrder = { id: result.orderId, total: result.total };
      await loadOrders();
      writeJSON('threadz-last-order-v1', state.lastOrder);
      updateCart([]); location.hash = '#order-confirmed'; return;
    }
    await loadRazorpayScript();
    const checkout = new window.Razorpay({
      key: result.keyId, amount: result.amount, currency: 'INR', name: 'Threadz', description: 'Your Threadz order', order_id: result.razorpayOrderId,
      prefill: { name: address.name, email: state.currentUser.email, contact: address.phone },
      theme: { color: '#b93440' },
      handler: async (paymentResult) => {
        const verify = await fetch('/api/verify-payment', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ orderId: result.orderId, razorpayOrderId: paymentResult.razorpay_order_id, razorpayPaymentId: paymentResult.razorpay_payment_id, razorpaySignature: paymentResult.razorpay_signature }) });
        const verified = await verify.json();
        if (!verify.ok) { setNotice(verified.error || 'Payment verification failed. Contact support before retrying.', 'error'); render(); return; }
        state.lastOrder = { id: result.orderId, total: result.total };
        await loadOrders();
        writeJSON('threadz-last-order-v1', state.lastOrder); updateCart([]); location.hash = '#order-confirmed';
      },
      modal: { ondismiss: () => { setNotice('Payment was not completed. Your bag is still saved.', 'error'); render(); } },
    });
    checkout.open();
    return;
  }

  // Local preview mode: COD demonstrates the order flow. Online payments need live gateway keys.
  if (paymentMethod !== 'cod') throw new Error('Online payment is ready for Razorpay setup. Add your Firebase and Razorpay keys to test live UPI, card and net-banking payments. Choose Cash on delivery to preview checkout now.');
  const order = {
    id: `TZ-${Date.now().toString().slice(-7)}`,
    customer: address.name,
    email: state.currentUser.email,
    items: state.cart.map((x) => ({ ...x })),
    total: cartTotal(), paymentMethod: 'Cash on delivery', status: 'Placed', createdAt: new Date().toISOString(),
  };
  const orders = state.orders.length ? state.orders : readJSON('threadz-demo-orders-v1', []);
  orders.push(order); writeJSON('threadz-demo-orders-v1', orders); state.orders = orders;
  state.lastOrder = order; writeJSON('threadz-last-order-v1', order);
  updateCart([]); location.hash = '#order-confirmed';
}

appRoot.addEventListener('click', async (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  try {
    if (action === 'open-cart') { state.drawer = 'cart'; render(); }
    else if (action === 'auth-email-continue') { const emailInput = document.querySelector('#auth-form input[name="email"]'); state.authEmailValue = emailInput?.value?.trim() || ''; if (!state.authEmailValue) { emailInput?.reportValidity(); return; } state.authEmailExpanded = true; state.authError = ''; render(); document.querySelector('#auth-form input[name="password"]')?.focus(); }
    else if (action === 'close-cart') { state.drawer = ''; render(); }
    else if (action === 'quick-view') { state.quickProduct = el.dataset.id; render(); }
    else if (action === 'close-quick') { state.quickProduct = null; render(); }
    else if (action === 'toggle-wishlist') { toggleWishlist(el.dataset.id); }
    else if (action === 'wishlist-page') { location.hash = '#wishlist'; }
    else if (action === 'add-to-cart') {
      const modal = el.closest('.quick-info');
      const selectedSize = modal?.querySelector('.size-option.selected')?.dataset.size || document.querySelector('.detail-copy .size-option.selected')?.dataset.size || 'M';
      const selectedColour = modal?.querySelector('.colour-option.selected')?.dataset.colour || '';
      addToCart(el.dataset.id, selectedSize, selectedColour);
    }
    else if (action === 'qty-up' || action === 'qty-down') {
      const item = state.cart.find((x) => x.id === el.dataset.id);
      if (item) item.qty = action === 'qty-up' ? item.qty + 1 : item.qty - 1;
      updateCart(state.cart.filter((x) => x.qty > 0)); render();
    }
    else if (action === 'remove-item') { updateCart(state.cart.filter((x) => x.id !== el.dataset.id)); render(); }
    else if (action === 'checkout') { state.drawer = ''; location.hash = '#checkout'; }
    else if (action === 'set-category') { state.category = el.dataset.category; state.search = ''; location.hash = '#shop'; render(); }
    else if (action === 'clear-search' || action === 'clear-filters') { state.search = ''; state.category = 'All'; const input = document.querySelector('#header-search-input'); if (input) input.value = ''; render(); }
    else if (action === 'select-size') { const group = el.parentElement; group.querySelectorAll('.size-option').forEach((x) => x.classList.remove('selected')); el.classList.add('selected'); }
    else if (action === 'select-colour') { const group = el.parentElement; group.querySelectorAll('.colour-option').forEach((x) => x.classList.remove('selected')); el.classList.add('selected'); }
    else if (action === 'logout') await logout();
    else if (action === 'google-signin') await googleSignIn();
    else if (action === 'set-auth-method') { state.authMethod = el.dataset.method; state.phoneOtpSent = false; state.phoneConfirmation = null; state.authError = ''; state.authEmailExpanded = false; render(); }
    else if (action === 'phone-edit') { state.phoneOtpSent = false; state.phoneConfirmation = null; state.authError = ''; render(); }
    else if (action === 'forgot-password') {
      const email = document.querySelector('#auth-form input[name="email"]')?.value?.trim();
      if (firebaseConfigured && state.services && email) {
        await state.services.authSdk.sendPasswordResetEmail(state.services.auth, email);
        setNotice('Password reset email sent. Check your inbox.');
      } else {
        setNotice(email ? 'Enter your registered email and use Firebase password reset after setup.' : 'Enter your email address first.', 'error');
      }
      render();
    }
    else if (action === 'dismiss-notice') { state.notice = ''; render(); }
    else if (action === 'mobile-menu') { document.querySelector('#mobile-nav')?.classList.toggle('is-open'); }
    else if (action === 'toggle-admin-form') { state.adminFormOpen = !state.adminFormOpen; render(); }
    else if (action === 'admin-products') { document.querySelector('#admin-products-panel')?.scrollIntoView({ behavior: 'smooth' }); }
    else if (action === 'admin-orders') { document.querySelector('#admin-orders-panel')?.scrollIntoView({ behavior: 'smooth' }); }
    else if (action === 'admin-exit') { location.hash = '#home'; }
    else if (action === 'delete-product') await deleteProduct(el.dataset.id);
  } catch (error) {
    console.error(error); setNotice(error.message || 'Something went wrong.', 'error'); render();
  }
});

appRoot.addEventListener('submit', async (event) => {
  const form = event.target;
  if (form.id === 'search-form') {
    event.preventDefault(); state.search = String(new FormData(form).get('') || document.querySelector('#header-search-input')?.value || '').trim();
    state.category = 'All'; location.hash = '#shop'; render();
  } else if (form.id === 'auth-form') {
    event.preventDefault(); await handleAuthSubmit(form);
  } else if (form.id === 'phone-auth-form') {
    event.preventDefault(); await sendPhoneCode(form);
  } else if (form.id === 'phone-otp-form') {
    event.preventDefault(); await verifyPhoneCode(form);
  } else if (form.id === 'checkout-form') {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true; button.textContent = 'Creating your order…';
    try { await submitCheckout(form); }
    catch (error) { setNotice(error.message || 'Checkout could not be completed.', 'error'); render(); }
  } else if (form.id === 'admin-product-form') {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]'); button.disabled = true; button.textContent = 'Saving…';
    try { await addAdminProduct(form); }
    catch (error) { setNotice(error.message || 'Product could not be saved.', 'error'); render(); }
  } else if (form.id === 'newsletter-form') {
    event.preventDefault(); setNotice('You’re on the list. Watch your inbox for a little Threadz note.'); render();
  }
});

window.addEventListener('hashchange', () => {
  state.quickProduct = null;
  state.drawer = '';
  const route = getRoute();
  if (route === 'shop') {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    if (params.has('category')) state.category = params.get('category');
  }
  if (route === 'admin' && !isAdmin()) { render(); return; }
  if ((route === 'admin' || route === 'account') && firebaseConfigured && state.currentUser && !state.profile) return;
  render();
});

// Keep the demo's admin URL unlisted in the customer UI. To preview locally only:
// storageSetItem('threadz-preview-admin', 'enabled'); location.hash = '#admin';
if (!location.hash) location.hash = '#home';
start();

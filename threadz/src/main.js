import { starterProducts } from './data.js';
import { connectFirebase, firebaseConfigured } from './firebase.js';

const appRoot = document.querySelector('#app');
const STORE_KEY = 'threadz-demo-store-v1';
const SESSION_KEY = 'threadz-demo-session-v1';
const CART_KEY = 'threadz-cart-v1';
const WISHLIST_KEY = 'threadz-wishlist-v1';
const SOCIAL_CHANNELS = [
  { name: 'Instagram', mark: '◎', profileUrl: '', setupUrl: 'https://www.instagram.com/accounts/emailsignup/', tone: 'instagram', note: 'Reels, outfit stories & new drops' },
  { name: 'Facebook', mark: 'f', profileUrl: '', setupUrl: 'https://www.facebook.com/pages/create', tone: 'facebook', note: 'Community, launches & updates' },
  { name: 'Pinterest', mark: 'P', profileUrl: '', setupUrl: 'https://www.pinterest.com/business/create/', tone: 'pinterest', note: 'Style boards & outfit inspiration' },
  { name: 'TikTok', mark: '♪', profileUrl: '', setupUrl: 'https://www.tiktok.com/business/', tone: 'tiktok', note: 'Short-form styling & behind the scenes' },
  { name: 'YouTube', mark: '▶', profileUrl: '', setupUrl: 'https://www.youtube.com/', tone: 'youtube', note: 'Campaign films & styling guides' },
  { name: 'WhatsApp', mark: '◔', profileUrl: '', setupUrl: 'https://www.whatsapp.com/business/', tone: 'whatsapp', note: 'Customer care & launch broadcasts' },
];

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
  phoneOtpSent: false,
  phoneConfirmation: null,
  phoneNumberPending: '',
  phoneDisplayName: '',
  recaptchaVerifier: null,
  returnToCheckout: false,
  lastOrder: null,
  adminFormOpen: false,
  socialFormOpen: false,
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
function productImage(product) {
  const fallback = starterProducts.find((item) => item.id === product?.id)?.image;
  const current = String(product?.image || '');
  // Older Firestore seed records still contain local SVG placeholders; use the updated photo catalogue for those records.
  if (current.startsWith('./assets/product-') && fallback) return fallback;
  return current || fallback || './assets/product-dress.svg';
}
function totalCount() { return state.cart.reduce((sum, item) => sum + item.qty, 0); }
function subtotal() { return state.cart.reduce((sum, item) => sum + (Number(getProduct(item.id)?.price || item.price || 0) * item.qty), 0); }
function shippingCost() { return subtotal() === 0 || subtotal() >= 999 ? 0 : 49; }
function cartTotal() { return subtotal() + shippingCost(); }
function setNotice(message, kind = 'success') { state.notice = message; state.noticeKind = kind; }
function categories() { return ['All', 'New In', 'Dresses', 'Tops', 'Bottoms', 'Sets']; }
function productLink(product) { return `#product/${encodeURIComponent(product.id)}`; }

async function start() {
  // Load the local preview session first. Production auth state replaces it below.
  if (!firebaseConfigured) {
    const saved = readJSON(SESSION_KEY, null);
    if (saved) { state.currentUser = saved; state.profile = readJSON('threadz-demo-profile-v1', { displayName: saved.displayName || '', email: saved.email || '', role: 'user' }); }
    const demoProducts = readJSON('threadz-demo-products-v1', []);
    if (demoProducts.length) state.products = [...demoProducts, ...starterProducts];
    state.orders = readJSON('threadz-demo-orders-v1', []);
    render();
    state.isLoading = false;
    return;
  }

  try {
    state.services = await connectFirebase();
    await loadSocialAccounts();
    const { authSdk, auth, db } = state.services;
    authSdk.onAuthStateChanged(auth, async (user) => {
      try {
        state.currentUser = user;
        state.profile = null;
        if (user) await loadProfile(user);
        else state.orders = [];
        await loadProducts();
        await loadOrders();
        state.isLoading = false;
        if (getRoute() === 'admin' && !isAdmin()) location.hash = '#home';
        render();
      } catch (error) {
        console.error('Threadz Firebase data initialization failed:', error);
        state.isLoading = false;
        const detail = error?.code ? String(error.code) : (error?.message || 'Unknown Firebase error');
        setNotice(`Firebase connected, but account data could not load: ${detail}`, 'error');
        render();
      }
    });
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    state.isLoading = false;
    const detail = error?.code ? String(error.code) : (error?.message || 'Unknown Firebase initialization error');
    setNotice(`Firebase initialization failed: ${detail}`, 'error');
    render();
  }
}

async function loadProfile(user) {
  const { db, dbSdk } = state.services;
  const profileRef = dbSdk.doc(db, 'users', user.uid);
  const snap = await dbSdk.getDoc(profileRef);
  if (!snap.exists()) {
    const profile = { displayName: user.displayName || user.email?.split('@')[0] || user.phoneNumber || 'Threadz shopper', email: user.email || '', phoneNumber: user.phoneNumber || '', role: 'user', createdAt: new Date().toISOString() };
    await dbSdk.setDoc(profileRef, profile);
    state.profile = { ...profile, ...readJSON('threadz-demo-profile-v1', {}) };
  } else {
    state.profile = snap.data();
  }
  await loadSocialAccounts();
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

async function saveSocialAccounts(form) {
  if (!isAdmin()) throw new Error('Admin access required.');
  const data = new FormData(form);
  for (const channel of SOCIAL_CHANNELS) {
    const url = String(data.get(channel.name) || '').trim();
    if (url && !url.startsWith('https://')) throw new Error(channel.name + ' link must begin with https://');
    channel.profileUrl = url;
  }
  writeJSON('threadz-social-channels-v1', SOCIAL_CHANNELS);
  if (state.services && state.currentUser) {
    const { db, dbSdk } = state.services;
    await dbSdk.setDoc(dbSdk.doc(db, 'storeSettings', 'social'), { channels: SOCIAL_CHANNELS, updatedAt: new Date().toISOString() }, { merge: true });
  }
  state.socialFormOpen = false;
  setNotice('Social account links saved.');
  render();
}
async function loadSocialAccounts() {
  try {
    if (state.services) {
      const { db, dbSdk } = state.services;
      const snap = await dbSdk.getDoc(dbSdk.doc(db, 'storeSettings', 'social'));
      if (snap.exists() && Array.isArray(snap.data().channels)) {
        for (const saved of snap.data().channels) { const item = SOCIAL_CHANNELS.find((channel) => channel.name === saved.name); if (item) item.profileUrl = saved.profileUrl || ''; }
        writeJSON('threadz-social-channels-v1', SOCIAL_CHANNELS);
        return;
      }
    }
  } catch (error) { console.warn('Social links load failed:', error); }
  const saved = readJSON('threadz-social-channels-v1', []);
  for (const item of saved) { const channel = SOCIAL_CHANNELS.find((entry) => entry.name === item.name); if (channel) channel.profileUrl = item.profileUrl || ''; }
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
    <div class="announcement"><span>THE THREADZ EDIT</span><span>Thoughtful fits. Better every day.</span><a href="#shop">Explore the collection ${icon('arrow', 13)}</a></div>
    <header class="site-header">
      <div class="header-main wrap">
        <a class="brand" href="#home" aria-label="Threadz home"><img src="./assets/threadz-mark.svg" alt=""/><span>Thread<span class="brand-z">z</span></span></a>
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
    <div class="wrap footer-top"><div class="footer-brand"><a class="brand brand-light" href="#home"><img src="./assets/threadz-mark.svg" alt=""/><span>Thread<span class="brand-z">z</span></span></a><p>Good clothes. Good days.<br/>A little more you, in every thread.</p><div class="social-row">${SOCIAL_CHANNELS.filter((channel) => channel.profileUrl).map((channel) => `<a href="${esc(channel.profileUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Threadz on ${esc(channel.name)}">${esc(channel.mark)}</a>`).join('') || '<span class="social-pending">Social profiles coming soon</span>'}</div></div>
      <div class="footer-col"><h4>Explore</h4><a href="#shop?category=New%20In">New in</a><a href="#shop?category=Dresses">Dresses</a><a href="#shop?category=Tops">Tops</a><a href="#shop?category=Bottoms">Bottoms</a></div>
      <div class="footer-col"><h4>Help desk</h4><a href="#account">My account</a><a href="#account">Track an order</a><a href="mailto:hello@threadz.store">Contact us</a><a href="#home">Shipping & returns</a></div>
      <div class="footer-note"><span class="eyebrow">A note from us</span><h3>Wear what<br/><em>feels like you.</em></h3><p>New favourites, thoughtful details and little reasons to get dressed.</p><a href="#shop" class="text-link">Shop the edit ${icon('arrow', 15)}</a></div>
    </div><div class="wrap footer-bottom"><span>© ${new Date().getFullYear()} Threadz. Made for your everyday.</span><span>Privacy · Terms · Made with care</span></div>
  </footer>`;
}

function productCard(p, index = 0) {
  const saved = state.wishlist.includes(p.id);
  return `<article class="product-card" style="--card-delay:${index * 55}ms">
    <div class="product-media"><a href="${productLink(p)}" aria-label="View ${esc(p.name)}"><img src="${esc(productImage(p))}" alt="${esc(p.name)}" loading="lazy"/></a>
      ${p.badge ? `<span class="product-badge">${esc(p.badge)}</span>` : ''}
      <button class="wish-button ${saved ? 'is-saved' : ''}" data-action="toggle-wishlist" data-id="${esc(p.id)}" aria-label="${saved ? 'Remove from' : 'Add to'} wishlist">${icon('heart', 18)}</button>
      <button class="quick-add" data-action="quick-view" data-id="${esc(p.id)}">Quick view <span>+</span></button>
    </div>
    <div class="product-info"><div><a href="${productLink(p)}" class="product-name">${esc(p.name)}</a><span class="product-category">${esc(p.category)} · ${Number.isFinite(Number(p.stock)) ? Number(p.stock) + ' in stock' : 'Available'}</span></div><div class="product-price"><strong>${money(p.price)}</strong>${p.oldPrice ? `<del>${money(p.oldPrice)}</del>` : ''}${p.discountPercent ? `<small class="discount-label">${esc(p.discountPercent)}% OFF</small>` : ''}</div></div>
  </article>`;
}

function homePage() {
  const featured = state.products.filter((p) => p.featured !== false).slice(0, 4);
  return `<main>
    <section class="hero wrap"><div class="hero-copy"><span class="eyebrow"><span class="eyebrow-line"></span> THE NEW SEASON IS HERE</span><h1>Find your<br/><em>everyday</em><br/>favourite.</h1><p>Pieces that feel like you. Considered silhouettes, beautiful little details, and the confidence to wear it your way.</p><div class="hero-cta"><a class="button button-dark" href="#shop">Shop the collection ${icon('arrow', 17)}</a><a class="under-link" href="#shop?category=New%20In">Discover new in</a></div><div class="hero-review"><div class="review-avatars"><span>R</span><span>A</span><span>M</span></div><div><div class="review-stars">★★★★★</div><small>Loved by 2,000+ happy wardrobes</small></div></div></div>
      <div class="hero-art"><img src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=90" alt="Threadz seasonal fashion editorial"/><div class="hero-stamp"><span>STYLE</span><b>is</b><span>PERSONAL</span></div><div class="hero-caption"><span>01 / 03</span><span>THE SOFT STRUCTURE EDIT</span></div><div class="hero-side-note">DRESS FOR<br/>YOURSELF.</div></div>
      <div class="hero-vertical">THREADZ · MADE TO BE WORN</div>
    </section>
    <section class="benefit-strip"><div class="wrap benefit-inner"><div>${icon('truck', 22)}<span><b>Free shipping</b><small>On orders above ₹999</small></span></div><div>${icon('shield', 22)}<span><b>Easy 7-day returns</b><small>Because fit should feel right</small></span></div><div>${icon('card', 22)}<span><b>Secure checkout</b><small>Safe & simple payments</small></span></div><div>${icon('sparkle', 22)}<span><b>Made to be loved</b><small>Details worth noticing</small></span></div></div></section>
    <section class="category-section wrap"><div class="section-heading"><div><span class="eyebrow">A GOOD PLACE TO START</span><h2>Shop by <em>mood.</em></h2></div><a class="text-link" href="#shop">View everything ${icon('arrow', 15)}</a></div><div class="category-grid">
      <a class="category-tile category-tile-tall" href="#shop?category=Dresses"><div class="category-art category-art-dress"><span class="category-spark">✳</span><div class="mini-dress"></div></div><div class="category-label"><span>01 / THE ONE-AND-DONE</span><h3>Dresses <b>↗</b></h3></div></a>
      <a class="category-tile" href="#shop?category=Tops"><div class="category-art category-art-top"><span class="mini-top"></span></div><div class="category-label"><span>02 / THE LITTLE LAYERS</span><h3>Tops <b>↗</b></h3></div></a>
      <a class="category-tile" href="#shop?category=Bottoms"><div class="category-art category-art-bottom"><span class="mini-trouser"></span></div><div class="category-label"><span>03 / THE GOOD FOUNDATIONS</span><h3>Bottoms <b>↗</b></h3></div></a>
      <a class="category-tile" href="#shop?category=Sets"><div class="category-art category-art-set"><span class="mini-set"></span></div><div class="category-label"><span>04 / THE MATCH-MAKERS</span><h3>Co-ords <b>↗</b></h3></div></a>
    </div></section>
    <section class="featured-section"><div class="wrap"><div class="section-heading"><div><span class="eyebrow">THE PIECES EVERYONE'S TALKING ABOUT</span><h2>Good things, <em>in rotation.</em></h2></div><a class="text-link" href="#shop">Shop bestsellers ${icon('arrow', 15)}</a></div><div class="product-grid">${featured.map(productCard).join('')}</div></div></section>
    <section class="editorial-banner wrap"><div class="editorial-visual"><div class="editorial-orbit"></div><div class="editorial-quote">“</div><span class="editorial-word">FEEL<br/>GOOD<br/>IN YOU.</span></div><div class="editorial-copy"><span class="eyebrow">A LITTLE THREADZ PHILOSOPHY</span><h2>Style isn't<br/>a rulebook.<br/><em>It's your story.</em></h2><p>We believe the best outfit is the one that makes you feel most like yourself. That's why we keep the details thoughtful, the fits effortless, and the possibilities wide open.</p><a class="button button-outline" href="#shop">Find your fit ${icon('arrow', 16)}</a></div></section>
    <section class="social-marketing-section"><div class="wrap">
      <div class="social-marketing-head"><div><span class="eyebrow">THE THREADZ COMMUNITY</span><h2>Style is better <em>shared.</em></h2><p>Follow the edit for new drops, outfit ideas, creator stories and behind-the-scenes moments.</p></div><a class="text-link" href="https://business.facebook.com/" target="_blank" rel="noopener noreferrer">Meta Business Suite ${icon('arrow', 15)}</a></div>
      <div class="social-channel-grid">${SOCIAL_CHANNELS.map((channel) => `<article class="social-channel-card social-${channel.tone}"><span class="social-channel-mark" aria-hidden="true">${esc(channel.mark)}</span><div class="social-channel-copy"><h3>${esc(channel.name)}</h3><p>${esc(channel.note)}</p></div><a class="social-channel-action" href="${esc(channel.profileUrl || channel.setupUrl)}" target="_blank" rel="noopener noreferrer">${channel.profileUrl ? 'Follow Threadz' : 'Create profile'} ${icon('arrow', 13)}</a></article>`).join('')}</div>
      <p class="social-setup-note">Official profile links will appear here once your Threadz social accounts are created and added to <code>SOCIAL_CHANNELS</code> in <code>src/main.js</code>.</p>
    </div></section>
    <section class="newsletter-section"><div class="wrap newsletter-inner"><div><span class="eyebrow">LET'S KEEP IN TOUCH</span><h2>A little note<br/>from <em>Threadz.</em></h2><p>First looks, fresh arrivals and 10% off your first order. No noise, just the good stuff.</p></div><form class="newsletter-form" id="newsletter-form"><label for="newsletter-email">Your email address</label><div><input id="newsletter-email" name="email" type="email" placeholder="hello@example.com" required/><button type="submit" aria-label="Subscribe">${icon('arrow', 18)}</button></div><small>By subscribing, you agree to receive Threadz updates.</small></form></div></section>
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
  return `<main class="product-page wrap"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><a href="#shop">Shop</a><span>/</span><span>${esc(p.name)}</span></div><div class="product-detail"><div class="detail-image"><img src="${esc(productImage(p))}" alt="${esc(p.name)}"/></div><div class="detail-copy"><span class="eyebrow">${esc(p.category.toUpperCase())} · THREADZ EDIT</span><h1>${esc(p.name)}</h1><div class="detail-price"><b>${money(p.price)}</b>${p.oldPrice ? `<del>${money(p.oldPrice)}</del><span>Save ${Math.round((1 - p.price / p.oldPrice) * 100)}%</span>` : ''}</div><p class="detail-description">${esc(p.description || 'Thoughtful details and an easy fit, made for your everyday.')}</p><div class="detail-field"><div class="field-heading"><b>Choose your size</b><a href="#home">Size guide</a></div><div class="size-options">${(p.sizes || ['XS', 'S', 'M', 'L', 'XL']).map((s) => `<button class="size-option" data-action="select-size" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div></div><div class="detail-field"><b>Colour</b><div class="colour-options">${(p.colors || ['As shown']).map((c, i) => `<button class="colour-option ${i === 0 ? 'selected' : ''}" data-action="select-colour" data-colour="${esc(c)}"><i></i>${esc(c)}</button>`).join('')}</div></div><button class="button button-dark add-detail-button" data-action="add-to-cart" data-id="${esc(p.id)}">Add to bag · ${money(p.price)} ${icon('bag', 17)}</button><button class="detail-wish" data-action="toggle-wishlist" data-id="${esc(p.id)}">${icon('heart', 17)} Save to wishlist</button><div class="product-assurances"><div>${icon('truck', 19)} Free shipping over ₹999</div><div>${icon('shield', 19)} Easy 7-day returns</div><div>${icon('card', 19)} Secure payments</div></div><div class="detail-accordion"><details open><summary>Product details</summary><p>${esc(p.description || '')} Designed for comfort, made for repeat wear. Please refer to the garment care label for washing instructions.</p></details><details><summary>Delivery & returns</summary><p>Orders are usually dispatched within 1–2 business days. Eligible items can be returned within 7 days of delivery.</p></details></div></div></div></main>`;
}

function authPage(mode) {
  const signup = mode === 'signup';
  const phoneMode = state.authMethod === 'phone';
  const phoneForm = state.phoneOtpSent
    ? `<form id="phone-otp-form"><p class="phone-hint">Enter the 6-digit code sent to <b>${esc(state.phoneNumberPending)}</b>.</p><label>SMS verification code<input name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" pattern="[0-9]{6}" maxlength="6" required/></label><button class="button button-dark auth-submit" type="submit" ${state.authBusy ? 'disabled' : ''}>${state.authBusy ? 'Verifying…' : 'Verify & continue'} ${icon('arrow', 16)}</button><button class="phone-back" type="button" data-action="phone-edit">Use a different number</button></form>`
    : `<form id="phone-auth-form" data-mode="${signup ? 'signup' : 'login'}">${signup ? `<label>Your name<input name="name" type="text" placeholder="Your full name" autocomplete="name" required/></label>` : ''}<label>Mobile number<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+91 98765 43210" value="+91 " required/><small class="field-help">We’ll send a one-time password by SMS.</small></label><div id="phone-recaptcha"></div><button class="button button-dark auth-submit" type="submit" ${state.authBusy ? 'disabled' : ''}>${state.authBusy ? 'Sending code…' : 'Send SMS code'} ${icon('arrow', 16)}</button></form>`;
  return `<main class="auth-page"><div class="auth-image"><img src="./assets/hero-editorial.svg" alt="Threadz editorial illustration"/><div class="auth-image-copy"><span>THE THREADZ EDIT</span><h2>Wear what<br/><em>feels like you.</em></h2><p>Your next favourite is just around the corner.</p></div><a href="#home" class="auth-back">← Back to shopping</a></div><div class="auth-form-side"><a class="brand auth-brand" href="#home"><img src="./assets/threadz-mark.svg" alt=""/><span>Thread<span class="brand-z">z</span></span></a><div class="auth-card"><span class="eyebrow">${signup ? 'MAKE YOURSELF AT HOME' : 'WELCOME BACK'}</span><h1>${signup ? 'Create your account.' : 'Good to see you.'}</h1><p>${signup ? 'A better way to keep your favourites close.' : 'Sign in to pick up where you left off.'}</p>${state.authError ? `<div class="form-alert">${esc(state.authError)}</div>` : ''}<div class="auth-method-switch"><button type="button" data-action="set-auth-method" data-method="email" class="${!phoneMode ? 'active' : ''}">Email</button><button type="button" data-action="set-auth-method" data-method="phone" class="${phoneMode ? 'active' : ''}">Phone + SMS</button></div>${phoneMode ? phoneForm : `<form id="auth-form" data-mode="${signup ? 'signup' : 'login'}">${signup ? `<label>Your name<input name="name" type="text" placeholder="Your full name" autocomplete="name" required/></label>` : ''}<label>Email address<input name="email" type="email" placeholder="you@example.com" autocomplete="email" required/></label><label>Password<input name="password" type="password" placeholder="At least 6 characters" minlength="6" autocomplete="${signup ? 'new-password' : 'current-password'}" required/></label>${signup ? '' : '<div class="auth-extra"><label class="remember-label"><input type="checkbox" name="remember" checked/> Remember me</label><a href="#login" data-action="forgot-password">Forgot password?</a></div>'}<button class="button button-dark auth-submit" type="submit" ${state.authBusy ? 'disabled' : ''}>${state.authBusy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} ${icon('arrow', 16)}</button></form>`}<div class="auth-divider"><span>or continue with</span></div><button class="google-button" data-action="google-signin"><b>G</b> Continue with Google</button><div class="auth-switch">${signup ? 'Already have an account?' : 'New to Threadz?'} <a href="${signup ? '#login' : '#signup'}">${signup ? 'Sign in' : 'Create an account'}</a></div></div><p class="auth-terms">By continuing, you agree to our <a href="#home">Terms of Service</a> and <a href="#home">Privacy Policy</a>.</p></div></main>`;
}

function cartDrawer() {
  const empty = state.cart.length === 0;
  return `<div class="drawer-backdrop" data-action="close-cart"></div><aside class="cart-drawer" aria-label="Shopping bag"><div class="drawer-head"><div><span class="eyebrow">YOUR GOOD FINDS</span><h2>Your bag <small>(${totalCount()})</small></h2></div><button class="close-button" data-action="close-cart" aria-label="Close bag">${icon('close', 20)}</button></div>${empty ? `<div class="cart-empty"><div class="empty-bag">${icon('bag', 35)}</div><h3>Your bag is waiting.</h3><p>Give it something good to carry.</p><a class="button button-dark" href="#shop" data-action="close-cart">Explore the collection ${icon('arrow', 16)}</a></div>` : `<div class="cart-items">${state.cart.map((item) => { const p = getProduct(item.id) || item; return `<div class="cart-item"><img src="${esc(productImage(p))}" alt="${esc(p.name)}"/><div class="cart-item-info"><b>${esc(p.name)}</b><small>${esc(item.size || 'One size')} · ${esc(item.color || (p.colors || [''])[0])}</small><strong>${money(p.price)}</strong><div class="qty-control"><button data-action="qty-down" data-id="${esc(p.id)}" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button data-action="qty-up" data-id="${esc(p.id)}" aria-label="Increase quantity">+</button></div></div><button class="remove-item" data-action="remove-item" data-id="${esc(p.id)}" aria-label="Remove item">${icon('trash', 16)}</button></div>`; }).join('')}</div><div class="drawer-summary"><div class="shipping-progress"><span>${subtotal() >= 999 ? 'You unlocked free shipping!' : `You're ${money(999 - subtotal())} away from free shipping`}</span><div><i style="width:${Math.min(100, subtotal() / 999 * 100)}%"></i></div></div><div class="summary-line"><span>Subtotal</span><b>${money(subtotal())}</b></div><div class="summary-line"><span>Shipping</span><b>${shippingCost() ? money(shippingCost()) : 'Free'}</b></div><div class="summary-line total-line"><span>Total</span><b>${money(cartTotal())}</b></div><button class="button button-dark checkout-button" data-action="checkout">Continue to checkout ${icon('arrow', 17)}</button><p class="secure-note">${icon('shield', 14)} Secure checkout · Easy 7-day returns</p></div>`}</aside>`;
}

function quickViewModal() {
  const p = state.quickProduct && getProduct(state.quickProduct);
  if (!p) return '';
  return `<div class="modal-backdrop" data-action="close-quick"></div><section class="quick-modal" role="dialog" aria-modal="true" aria-label="Quick view"><button class="close-button quick-close" data-action="close-quick" aria-label="Close">${icon('close', 20)}</button><div class="quick-image"><img src="${esc(productImage(p))}" alt="${esc(p.name)}"/></div><div class="quick-info"><span class="eyebrow">${esc(p.category.toUpperCase())}</span><h2>${esc(p.name)}</h2><div class="detail-price"><b>${money(p.price)}</b>${p.oldPrice ? `<del>${money(p.oldPrice)}</del>` : ''}</div><p>${esc(p.description || '')}</p><b class="quick-size-label">Choose your size</b><div class="size-options">${(p.sizes || ['XS', 'S', 'M', 'L', 'XL']).map((s) => `<button class="size-option" data-action="select-size" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div><button class="button button-dark" data-action="add-to-cart" data-id="${esc(p.id)}">Add to bag ${icon('bag', 17)}</button><a class="text-link" href="${productLink(p)}" data-action="close-quick">View full details ${icon('arrow', 14)}</a></div></section>`;
}

function accountPage() {
  if (!state.currentUser) return `<main class="wrap account-page"><div class="account-empty"><span class="eyebrow">YOUR THREADZ ACCOUNT</span><h1>Keep your <em>favourites</em> close.</h1><p>Sign in to see your orders, saved pieces and account details.</p><a class="button button-dark" href="#login">Sign in ${icon('arrow', 16)}</a><a class="text-link" href="#signup">Create an account</a></div></main>`;
  const name = state.profile?.displayName || state.currentUser.displayName || state.currentUser.email?.split('@')[0] || 'there';
  const address = state.profile?.defaultAddress || {};
  return `<main class="wrap account-page"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><span>My account</span></div><div class="account-welcome"><div><span class="eyebrow">CUSTOMER ACCOUNT</span><h1>Hello, <em>${esc(name.split(' ')[0])}.</em></h1><p>Manage your profile, delivery address, payment preference and orders.</p></div><button class="button button-outline" data-action="logout">Sign out</button></div><div class="account-cards"><a href="#shop" class="account-card"><span>${icon('bag', 23)}</span><h3>Shop clothing</h3><p>Explore the latest Threadz collection.</p><b>Shop now ↗</b></a><a href="#wishlist" class="account-card"><span>${icon('heart', 23)}</span><h3>Your wishlist</h3><p>${state.wishlist.length} saved pieces.</p><b>View saved pieces ↗</b></a><div class="account-card"><span>${icon('shield', 23)}</span><h3>Sign-in details</h3><p>${esc(state.currentUser.email || state.currentUser.phoneNumber || '')}</p><b>Account active ${icon('check', 14)}</b></div></div><section class="account-orders account-profile-panel"><h2>Personal details & delivery address</h2><p>Keep your contact and default delivery details up to date.</p><form id="account-profile-form" class="admin-product-form"><label>Full name<input name="displayName" required value="${esc(state.profile?.displayName || name)}"/></label><label>Mobile number<input name="phoneNumber" type="tel" value="${esc(state.profile?.phoneNumber || state.currentUser.phoneNumber || '')}" placeholder="+91 98765 43210"/></label><label class="span-two">Email address<input type="email" value="${esc(state.currentUser.email || '')}" disabled/></label><label class="span-two">House / flat, street, area<input name="address" value="${esc(address.address || '')}" placeholder="Door number, street and area"/></label><label>City<input name="city" value="${esc(address.city || '')}" placeholder="City"/></label><label>PIN code<input name="pincode" inputmode="numeric" pattern="[0-9]{6}" value="${esc(address.pincode || '')}" placeholder="6-digit PIN"/></label><label>State<input name="state" value="${esc(address.state || '')}" placeholder="State"/></label><label>Preferred payment method<select name="defaultPaymentMethod"><option value="razorpay" ${state.profile?.defaultPaymentMethod !== 'cod' ? 'selected' : ''}>Online payment (UPI / card / net banking)</option><option value="cod" ${state.profile?.defaultPaymentMethod === 'cod' ? 'selected' : ''}>Cash on delivery (COD)</option></select></label><div class="span-two admin-form-actions"><button class="button button-dark" type="submit">Save account details</button></div></form><p class="payment-hint">For your safety, Threadz never stores your full card number, CVV or UPI PIN. Payment details are handled by the payment provider.</p></section><div class="account-orders"><h2>Order history</h2>${state.orders.length ? state.orders.slice(0, 8).map((order) => `<div class="account-order-row"><div><b>${esc(order.id)}</b><small>${esc(order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : 'Recently placed')} · ${esc(order.paymentMethod || 'Payment pending')}</small></div><span>${esc(order.status || 'Placed')}</span><strong>${money(order.total)}</strong></div>`).join('') : '<p>Your recent purchases will appear here after checkout.</p>'}</div></main>`;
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
  return `<main class="wrap checkout-page"><div class="breadcrumbs"><a href="#home">Home</a><span>/</span><a href="#shop">Shop</a><span>/</span><span>Checkout</span></div><div class="checkout-title"><span class="eyebrow">ALMOST YOURS</span><h1>Let's make it <em>official.</em></h1></div><div class="checkout-layout"><form class="checkout-form" id="checkout-form"><section class="checkout-section"><div class="checkout-section-title"><span>01</span><div><h3>Delivery details</h3><p>Where should we send the good stuff?</p></div></div><div class="form-grid"><label>Full name<input name="name" type="text" value="${esc(state.profile?.displayName || state.currentUser.displayName || '')}" required/></label><label>Phone number<input name="phone" type="tel" inputmode="numeric" value="${esc(state.profile?.phoneNumber || state.currentUser.phoneNumber || state.profile?.defaultAddress?.phone || '')}" placeholder="10-digit mobile number" required/></label><label class="span-two">Address<input name="address" type="text" value="${esc(state.profile?.defaultAddress?.address || '')}" placeholder="House / flat, street, area" required/></label><label>City<input name="city" type="text" value="${esc(state.profile?.defaultAddress?.city || '')}" placeholder="City" required/></label><label>PIN code<input name="pincode" type="text" inputmode="numeric" pattern="[0-9]{6}" value="${esc(state.profile?.defaultAddress?.pincode || '')}" placeholder="6-digit PIN" required/></label><label class="span-two">State<input name="state" type="text" value="${esc(state.profile?.defaultAddress?.state || '')}" placeholder="State" required/></label></div></section><section class="checkout-section"><div class="checkout-section-title"><span>02</span><div><h3>Payment method</h3><p>Choose what works for you.</p></div></div><div class="payment-options"><label class="payment-option"><input type="radio" name="payment" value="razorpay" ${state.profile?.defaultPaymentMethod !== 'cod' ? 'checked' : ''}/><span class="payment-icon">${icon('card', 21)}</span><span><b>Pay online</b><small>UPI, cards, net banking & wallets via Razorpay</small></span><span class="payment-tag">Recommended</span></label><label class="payment-option"><input type="radio" name="payment" value="cod" ${state.profile?.defaultPaymentMethod === 'cod' ? 'checked' : ''}/><span class="payment-icon">${icon('truck', 21)}</span><span><b>Cash on delivery</b><small>Pay when your order arrives</small></span></label></div><p class="payment-hint">Online payments become active once your Razorpay keys are added to Vercel. Cash on delivery is available in this preview.</p></section><button class="button button-dark place-order" type="submit">Place order · ${money(cartTotal())} ${icon('arrow', 17)}</button><p class="secure-note">${icon('shield', 14)} Your details are protected with secure checkout.</p></form><aside class="order-summary"><h3>Your bag <small>(${totalCount()} items)</small></h3>${state.cart.map((item) => { const p = getProduct(item.id) || item; return `<div class="summary-product"><img src="${esc(productImage(p))}" alt=""/><div><b>${esc(p.name)}</b><small>Qty ${item.qty} · ${esc(item.size || 'One size')}</small></div><strong>${money(p.price * item.qty)}</strong></div>`; }).join('')}<div class="summary-line"><span>Subtotal</span><b>${money(subtotal())}</b></div><div class="summary-line"><span>Shipping</span><b>${shippingCost() ? money(shippingCost()) : 'Free'}</b></div><div class="summary-line total-line"><span>Total</span><b>${money(cartTotal())}</b></div><div class="summary-note">A good choice. A good fit. A little more you.</div></aside></div></main>`;
}

function orderConfirmationPage() {
  const order = state.lastOrder || readJSON('threadz-last-order-v1', null);
  return `<main class="wrap confirmation-page"><div class="confirmation-icon">${icon('check', 34)}</div><span class="eyebrow">IT'S OFFICIALLY ON ITS WAY</span><h1>Order placed.<br/><em>Good choice.</em></h1><p>Thank you for choosing Threadz. We've saved your order and will keep you posted on its journey.</p>${order ? `<div class="confirmation-number">Order reference <b>${esc(order.id || 'TZ-' + Date.now().toString().slice(-6))}</b><span>${money(order.total || 0)}</span></div>` : ''}<div class="confirmation-actions"><a href="#shop" class="button button-dark">Keep exploring ${icon('arrow', 16)}</a><a href="#account" class="text-link">View my account</a></div></main>`;
}

function adminPage() {
  if (!isAdmin()) return `<main class="wrap not-found"><div class="not-found-mark">✳</div><span class="eyebrow">PAGE NOT AVAILABLE</span><h1>Let's get you <em>back.</em></h1><p>This page isn't available.</p><a class="button button-dark" href="#home">Back to Threadz</a></main>`;
  const orders = state.orders;
  return `<main class="admin-shell"><aside class="admin-sidebar"><a class="brand" href="#home"><img src="./assets/threadz-mark.svg" alt=""/><span>Thread<span class="brand-z">z</span></span></a><span class="admin-label">STORE MANAGEMENT</span><a class="admin-nav-item active" href="#admin">${icon('sparkle', 18)} Overview</a><a class="admin-nav-item" href="#admin" data-action="admin-products">${icon('bag', 18)} Products <span>${state.products.length}</span></a><a class="admin-nav-item" href="#admin" data-action="admin-orders">${icon('card', 18)} Orders <span>${orders.length}</span></a><a class="admin-nav-item" href="#admin" data-action="admin-social">Social accounts</a><div class="admin-sidebar-bottom"><div class="admin-user"><div class="admin-avatar">T</div><div><b>Threadz admin</b><small>${firebaseConfigured ? esc(state.currentUser?.email || 'Admin') : 'Local preview mode'}</small></div></div><button data-action="admin-exit">Back to storefront ↗</button></div></aside><section class="admin-main"><div class="admin-topbar"><div><span class="eyebrow">MONDAY, ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase()}</span><h1>Good morning, <em>admin.</em></h1></div><div class="admin-top-actions"><span class="admin-live-dot">Store preview</span><button class="button button-dark" data-action="toggle-admin-form">${icon('plus', 16)} Add a product</button></div></div><div class="admin-stats"><div class="admin-stat"><span>PRODUCTS IN STORE</span><b>${state.products.length}</b><small>${firebaseConfigured ? 'Synced with Firestore' : 'Saved in this browser'}</small></div><div class="admin-stat"><span>ORDERS IN PREVIEW</span><b>${orders.length}</b><small>Recent customer orders</small></div><div class="admin-stat"><span>SHOPPING BAG ITEMS</span><b>${totalCount()}</b><small>Across this preview session</small></div></div>${state.socialFormOpen ? `<section class="admin-product-form-panel" id="admin-social-panel"><div class="admin-panel-heading"><div><span class="eyebrow">BRAND MARKETING</span><h2>Manage social accounts</h2><p>Enter official profile links to show them on the storefront.</p></div></div><form id="admin-social-form" class="admin-product-form">${SOCIAL_CHANNELS.map((channel) => `<label>${esc(channel.name)} profile URL<input type="url" name="${esc(channel.name)}" placeholder="https://..." value="${esc(channel.profileUrl || '')}"/></label>`).join('')}<div class="span-two admin-form-actions"><button type="button" class="button button-outline" data-action="toggle-social-form">Cancel</button><button type="submit" class="button button-dark">Save social accounts</button></div></form></section>` : ''}${state.adminFormOpen ? `<section class="admin-product-form-panel"><div class="admin-panel-heading"><div><span class="eyebrow">PRODUCT CATALOGUE</span><h2>Add a new piece.</h2></div><button class="close-button" data-action="toggle-admin-form" aria-label="Close">${icon('close', 19)}</button></div><form id="admin-product-form" class="admin-product-form"><label>Product name<input name="name" required placeholder="e.g. The Sunday Shirt"/></label><label>Category<select name="category" required><option value="">Choose category</option><option>Dresses</option><option>Tops</option><option>Bottoms</option><option>Sets</option></select></label><label>Base selling price (₹)<input name="price" type="number" min="1" step="1" required placeholder="1990"/><small class="input-help">Used when no MRP discount is entered.</small></label><label>Original price / MRP (₹)<input name="oldPrice" type="number" min="0" step="1" placeholder="2490"/></label><label>Discount (%)<input name="discount" type="number" min="0" max="90" step="1" placeholder="e.g. 20"/><small class="input-help">With MRP, calculates the final customer price.</small></label><label>Available stock<input name="stock" type="number" min="0" step="1" value="10" required/></label><label class="span-two">Product description<textarea name="description" rows="3" placeholder="Fabric, fit, care instructions and product details"></textarea></label><label>Sizes<input name="sizes" type="text" placeholder="XS, S, M, L, XL" value="XS, S, M, L, XL"/></label><label>Colour names<input name="colors" type="text" placeholder="Black, Cream" value="As shown"/></label><label class="span-two">Product image<input name="image" type="file" accept="image/*"/><small class="input-help">Upload a JPG, PNG or WEBP. Keep images under 5 MB.</small></label><div class="span-two admin-form-actions"><button type="button" class="button button-outline" data-action="toggle-admin-form">Cancel</button><button type="submit" class="button button-dark">Save product ${icon('arrow', 16)}</button></div></form></section>` : ''}<section class="admin-table-panel" id="admin-products-panel"><div class="admin-panel-heading"><div><span class="eyebrow">THE THREADZ COLLECTION</span><h2>Products <small>${state.products.length}</small></h2></div><button class="text-link" data-action="toggle-admin-form">+ Add a product</button></div><div class="admin-product-list"><div class="admin-list-head"><span>PRODUCT</span><span>CATEGORY</span><span>PRICE</span><span>STATUS</span><span></span></div>${state.products.map((p) => `<div class="admin-product-row"><div class="admin-product-cell"><img src="${esc(productImage(p))}" alt=""/><div><b>${esc(p.name)}</b><small>ID: ${esc(p.id)}</small></div></div><span>${esc(p.category)}</span><div><b>${money(p.price)}</b>${p.oldPrice ? `<small>MRP ${money(p.oldPrice)}</small>` : ''}</div><span class="status-pill">${Number(p.stock || 0)} in stock ${p.discountPercent ? '· ' + esc(p.discountPercent) + '% off' : ''}</span><button class="remove-product" data-action="delete-product" data-id="${esc(p.id)}" aria-label="Delete ${esc(p.name)}">${icon('trash', 16)}</button></div>`).join('')}</div></section><section class="admin-orders-panel" id="admin-orders-panel"><div class="admin-panel-heading"><div><span class="eyebrow">CUSTOMER CHECKOUTS</span><h2>Recent orders</h2></div></div>${orders.length ? orders.slice().reverse().slice(0, 5).map((o) => `<div class="admin-order-row"><b>${esc(o.id)}</b><span>${esc(o.customerName || o.customer || 'Threadz customer')}<small>${esc(o.address?.city || '')} ${esc(o.address?.pincode || '')}</small></span><span>${esc(String(o.paymentMethod || 'COD').toUpperCase())}<small>${esc(o.paymentStatus || 'pending')}</small></span><b>${money(o.total)}</b><span class="status-pill">${esc(o.status || 'Placed')}</span></div>`).join('') : `<div class="admin-empty-orders"><span>${icon('bag', 24)}</span><b>No orders yet.</b><small>New customer orders will show up here.</small></div>`}</section></section></main>`;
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
        await state.services.dbSdk.updateDoc(state.services.dbSdk.doc(state.services.db, 'users', credential.user.uid), { displayName: name });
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
      state.profile = { ...person, ...readJSON('threadz-demo-profile-v1', {}), role: 'user' };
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
      await state.services.dbSdk.setDoc(state.services.dbSdk.doc(state.services.db, 'users', user.uid), { displayName: state.phoneDisplayName, phoneNumber: user.phoneNumber || state.phoneNumberPending, email: user.email || '', role: 'user', createdAt: new Date().toISOString() }, { merge: true });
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
      const result = await a.signInWithPopup(state.services.auth, provider);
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
  const enteredPrice = Number(data.get('price'));
  const oldPrice = Number(data.get('oldPrice') || 0);
  const discountPercent = Math.max(0, Math.min(90, Number(data.get('discount') || 0)));
  const price = oldPrice > 0 && discountPercent > 0 ? Math.round(oldPrice * (100 - discountPercent) / 100) : enteredPrice;
  const stock = Math.max(0, Math.floor(Number(data.get('stock') ?? 10)));
  if (!name || !price || price < 1) throw new Error('Add a product name and a valid price.');
  const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-5)}`;
  let imageUrl = './assets/product-dress.svg';
  const product = {
    name, category: String(data.get('category') || 'Dresses'), price, oldPrice, discountPercent, stock,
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
    else if (action === 'set-auth-method') { state.authMethod = el.dataset.method; state.phoneOtpSent = false; state.phoneConfirmation = null; state.authError = ''; render(); }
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
    else if (action === 'admin-social') { state.socialFormOpen = true; render(); document.querySelector('#admin-social-panel')?.scrollIntoView({behavior:'smooth'}); }
    else if (action === 'toggle-social-form') { state.socialFormOpen = !state.socialFormOpen; render(); }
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
  } else if (form.id === 'account-profile-form') {
    event.preventDefault();
    try {
      const data = new FormData(form);
      const displayName = String(data.get('displayName') || '').trim();
      const phoneNumber = String(data.get('phoneNumber') || '').trim();
      const address = String(data.get('address') || '').trim();
      const city = String(data.get('city') || '').trim();
      const pincode = String(data.get('pincode') || '').trim();
      const stateName = String(data.get('state') || '').trim();
      if (pincode && !/^\d{6}$/.test(pincode)) throw new Error('Enter a valid 6-digit PIN code.');
      const defaultAddress = { name: displayName, phone: phoneNumber, address, city, pincode, state: stateName };
      const defaultPaymentMethod = String(data.get('defaultPaymentMethod') || 'razorpay');
      if (firebaseConfigured && state.services && state.currentUser) {
        await state.services.dbSdk.setDoc(state.services.dbSdk.doc(state.services.db, 'users', state.currentUser.uid), { displayName, phoneNumber, defaultAddress, defaultPaymentMethod, updatedAt: new Date().toISOString() }, { merge: true });
        state.profile = { ...state.profile, displayName, phoneNumber, defaultAddress, defaultPaymentMethod };
        if (displayName && state.services.auth.currentUser?.displayName !== displayName) await state.services.authSdk.updateProfile(state.services.auth.currentUser, { displayName });
      } else {
        state.profile = { ...state.profile, displayName, phoneNumber, defaultAddress, defaultPaymentMethod };
        writeJSON('threadz-demo-profile-v1', state.profile);
      }
      setNotice('Your account and delivery details have been saved.');
      render();
    } catch (error) { setNotice(error.message || 'Account details could not be saved.', 'error'); render(); }
  } else if (form.id === 'admin-social-form') {
    event.preventDefault();
    try { await saveSocialAccounts(form); } catch (error) { setNotice(error.message || 'Could not save social links.', 'error'); render(); }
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

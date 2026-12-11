import './style.css';
import { adminFirebaseConfig as config } from '../../shared/firebase/config.js';


const root = document.querySelector('#app');
const version = '13.4.0';
const money = n => new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(Number(n)||0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sdk, user, profile={}, page='overview', products=[], customers=[], orders=[], social={}, confirmation=null, verifier=null, editingId=null;

async function init() {
  // Keep Firebase CDN imports as literal external URLs. Vite otherwise rewrites
  // template-string imports into invalid relative paths such as ../https:/...
  const [A,U,D,S,F] = await Promise.all([
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js'),
    import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js')
  ]);
  const app=A.initializeApp(config);
  const functions=F.getFunctions(app,'asia-south1');
  // Prefer local-storage persistence; use memory persistence if browser storage is blocked.
  const auth=U.initializeAuth(app,{
    persistence:[U.browserLocalPersistence,U.inMemoryPersistence],
    popupRedirectResolver:U.browserPopupRedirectResolver
  });
  // Use long-polling transport for better compatibility with restrictive mobile networks/proxies.
  const db=D.initializeFirestore(app,{experimentalForceLongPolling:true});
  sdk={auth,db,storage:S.getStorage(app),functions,U,D,S,F};
  U.onAuthStateChanged(sdk.auth, async current => {
    user=current;
    if (!current) return login();
    try {
      const ref=D.doc(sdk.db,'users',current.uid);
      let snap=await D.getDoc(ref);
      profile=snap.exists()?snap.data():{};

      // Existing admins do not need the bootstrap callable on every sign-in.
      // Only the verified, allow-listed owner can request first-time promotion.
      const isConfiguredOwner=(current.email||'').trim().toLowerCase()==='sivabalanchellappa0404@gmail.com';
      if (profile.role !== 'admin' && isConfiguredOwner) {
        if (!current.emailVerified) {
          await U.signOut(sdk.auth);
          return login('Verify sivabalanchellappa0404@gmail.com before accessing the store dashboard. Sign in with the Google account or verify the email address first.');
        }
        try {
          await F.httpsCallable(functions,'bootstrapThreadzOwner')({});
          snap=await D.getDoc(ref);
          profile=snap.exists()?snap.data():{};
        } catch (bootstrapError) {
          console.error('Threadz owner bootstrap failed:',{code:bootstrapError?.code,message:bootstrapError?.message});
          throw new Error(
            bootstrapError?.code==='functions/not-found'
              ? 'The owner-access function is not deployed yet. Deploy Firebase Cloud Functions from the repository before signing in again.'
              : readable(bootstrapError)
          );
        }
      }

      if (!snap.exists() && profile.role !== 'admin') {
        await D.setDoc(ref,{
          displayName:current.displayName||'',
          email:current.email||'',
          phoneNumber:current.phoneNumber||'',
          role:'user',
          createdAt:new Date().toISOString()
        });
        snap=await D.getDoc(ref);
        profile=snap.exists()?snap.data():{role:'user'};
      }

      if (profile.role !== 'admin') {
        await U.signOut(sdk.auth);
        return login('This account is not approved for administrator access. The store owner must approve its users/{UID} profile.');
      }

      await reload();
      render();
    } catch(e) {
      // Do not leave a partially authenticated session behind on the login screen.
      try { await U.signOut(sdk.auth); } catch {}
      login(readable(e));
    }
  });
}
function readable(e) {
  const map={
    'auth/invalid-credential':'Email or password is incorrect.',
    'auth/api-key-not-valid':'Firebase rejected the Web API key. In Firebase Project settings → General, copy the current Web App config and verify the API key is active in Google Cloud APIs & Services → Credentials.',
    'auth/invalid-api-key':'Firebase rejected the Web API key. Check the current THREADZ-LOOMS Web App configuration and API key restrictions.',
    'auth/user-not-found':'No account found. Create an account first.',
    'auth/email-already-in-use':'This email already has an account. Sign in instead.',
    'auth/weak-password':'Use a password with at least 6 characters.',
    'auth/invalid-phone-number':'Enter a valid phone number with country code.',
    'auth/too-many-requests':'Too many attempts. Please wait and try again.',
    'auth/popup-closed-by-user':'Google sign-in was cancelled.',
    'auth/popup-blocked':'Your browser blocked the Google sign-in window. Allow pop-ups and try again.',
    'auth/unauthorized-domain':'Add threadz-admin.vercel.app under Firebase Authentication → Settings → Authorized domains.',
    'auth/operation-not-allowed':'Enable Google in Firebase Authentication → Sign-in method.',
    'auth/invalid-oauth-client-id':'Check the Google Web OAuth client ID and secret in Firebase Authentication.',
    'auth/internal-error':'Google sign-in could not complete. Check that Google is enabled in Firebase Authentication, the Web OAuth client ID is selected in the Google provider settings, and the OAuth client has this exact origin and Firebase redirect URI.',
    'unavailable':'Firestore cannot reach the server. Check your internet connection, then retry; your account and store data have not been deleted.'
  };
  return map[e?.code] || e?.message || 'Something went wrong. Please try again.';
}
function login(message='', stage='email', initialEmail='') {
  let authStage=stage;
  let emailValue=initialEmail;
  let authChoice='login';
  const renderAuth=()=>{
    const needsPassword=authStage==='password';
    root.innerHTML=`<main class="auth-page"><section class="auth-card auth-card-unified">
      <a class="admin-auth-brand" href="https://threadz-kappa.vercel.app/" aria-label="Threadz & Looms">
        <img src="/threadz-ribbon.svg" alt="Threadz ribbon logo">
        <span>Threadz<small>&amp; LOOMS</small></span>
      </a>
      <div class="eyebrow">THREADZ &amp; LOOMS · ADMIN ACCESS</div>
      <h1>Log in or sign up</h1>
      <p class="muted">Access your secure store workspace. New accounts require owner approval before admin access is granted.</p>
      ${message?`<div class="notice ${message.startsWith('Account created')||message.startsWith('Password reset')?'success':'error'}">${esc(message)}</div>`:''}
      <form id="email-auth" class="unified-email-form">
        <label>Email address<input id="admin-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(emailValue)}" ${needsPassword?'readonly':''}></label>
        ${needsPassword?`<div class="auth-choice" role="group" aria-label="Choose account action">
          <button type="button" class="${authChoice==='login'?'active':''}" data-auth-choice="login">Log in</button>
          <button type="button" class="${authChoice==='signup'?'active':''}" data-auth-choice="signup">Create account</button>
        </div>
        ${authChoice==='signup'?'<label>Your name<input id="admin-name" name="name" required autocomplete="name" placeholder="Full name"></label>':''}
        <label>Password<input id="admin-password" name="password" type="password" minlength="6" required autocomplete="${authChoice==='signup'?'new-password':'current-password'}" placeholder="At least 6 characters"></label>
        <button class="primary full" id="email-submit" type="submit">${authChoice==='signup'?'Create account':'Sign in securely'}</button>
        ${authChoice==='login'?'<button class="text-button auth-forgot" id="forgot-password" type="button">Forgot password?</button>':''}
        <button class="text-button auth-back" id="change-email" type="button">← Use a different email</button>`:`
        <button class="primary full" id="email-continue" type="submit">Continue</button>`}
      </form>
      ${needsPassword?'':'<div class="or"><span>or</span></div><button class="secondary full auth-provider" id="google-login"><span class="google-g">G</span> Continue with Google</button><button class="secondary full auth-provider" id="phone-toggle"><span class="phone-symbol">☎</span> Continue with phone</button>'}
      <div id="phone-auth-panel" class="phone-box hidden">
        <label>Country / region<input value="India (+91)" readonly aria-label="Country or region"></label>
        <label>Phone number<input id="phone-number" type="tel" placeholder="+91 98765 43210" autocomplete="tel"></label>
        <div id="recaptcha-container"></div>
        <button class="primary full" id="send-code" type="button">Send verification code</button>
        <form id="otp-form" class="hidden"><label>6-digit verification code<input id="otp-code" inputmode="numeric" maxlength="6" placeholder="123456" required></label><button class="primary full" type="submit">Verify &amp; continue</button></form>
      </div>
      <p class="auth-foot">New accounts receive standard customer access first. The store owner must approve an account before it can open the admin dashboard.</p>
      <p class="auth-legal">Terms of Use · Privacy Policy</p>
    </section></main>`;
    const emailForm=document.querySelector('#email-auth');
    emailForm.onsubmit=async e=>{
      e.preventDefault();
      const email=document.querySelector('#admin-email').value.trim();
      if(!needsPassword){
        if(!email){login('Enter your email address to continue.','email');return;}
        emailValue=email;authStage='password';authChoice='login';renderAuth();return;
      }
      const password=document.querySelector('#admin-password').value;
      const name=document.querySelector('#admin-name')?.value.trim()||'';
      const submit=document.querySelector('#email-submit');
      submit.disabled=true;submit.textContent=authChoice==='signup'?'Creating account…':'Signing in…';
      try{
        if(authChoice==='signup'){
          const credential=await sdk.U.createUserWithEmailAndPassword(sdk.auth,email,password);
          if(name)await sdk.U.updateProfile(credential.user,{displayName:name});
          await sdk.D.setDoc(sdk.D.doc(sdk.db,'users',credential.user.uid),{displayName:name,email:credential.user.email||'',phoneNumber:'',role:'user',createdAt:new Date().toISOString()},{merge:true});
          await sdk.U.sendEmailVerification(credential.user);
          await sdk.U.signOut(sdk.auth);
          login('Account created. Verify your email before signing in. New accounts receive customer access only; administrator access is reserved for the verified store-owner account.','email');
        }else{
          await sdk.U.signInWithEmailAndPassword(sdk.auth,email,password);
        }
      }catch(error){console.error('Admin email authentication failed:',{code:error?.code,message:error?.message});login(readable(error),'password',email);}
    };
    document.querySelectorAll('[data-auth-choice]').forEach(button=>button.onclick=()=>{authChoice=button.dataset.authChoice;renderAuth();});
    const changeEmail=document.querySelector('#change-email');
    if(changeEmail)changeEmail.onclick=()=>{authStage='email';renderAuth();};
    const forgot=document.querySelector('#forgot-password');
    if(forgot)forgot.onclick=async()=>{
      const email=document.querySelector('#admin-email').value.trim();
      try{await sdk.U.sendPasswordResetEmail(sdk.auth,email);login('Password reset email sent. Check your inbox.','email');}
      catch(error){login(readable(error),'password',email);}
    };
    const google=document.querySelector('#google-login');
    if(google)google.onclick=async()=>{
      google.disabled=true;google.textContent='Connecting to Google…';
      try{
        const provider=new sdk.U.GoogleAuthProvider();
        provider.setCustomParameters({prompt:'select_account'});
        // Redirect is more reliable than popups in Android in-app browsers.
        if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){
          await sdk.U.signInWithRedirect(sdk.auth,provider);
          return;
        }
        await sdk.U.signInWithPopup(sdk.auth,provider);
      }catch(error){
        console.error('Admin Google sign-in failed:',{code:error?.code,message:error?.message,projectId:config.projectId,authDomain:config.authDomain});
        login(readable(error),authStage,emailValue);
      }
    };
    const phoneToggle=document.querySelector('#phone-toggle');
    if(phoneToggle)phoneToggle.onclick=()=>{
      document.querySelector('#phone-auth-panel').classList.toggle('hidden');
      document.querySelector('#phone-number').focus();
    };
    const sendCode=document.querySelector('#send-code');
    if(sendCode)sendCode.onclick=async()=>{
      const phone=document.querySelector('#phone-number').value.trim().replace(/[\\s()-]/g,'');
      if(!/^\\+[1-9]\\d{7,14}$/.test(phone)){login('Enter a valid phone number with country code, for example +91 98765 43210.',authStage,emailValue);return;}
      try{
        if(verifier){verifier.clear();verifier=null;}
        verifier=new sdk.U.RecaptchaVerifier(sdk.auth,'recaptcha-container',{size:'normal'});
        await verifier.render();
        confirmation=await sdk.U.signInWithPhoneNumber(sdk.auth,phone,verifier);
        document.querySelector('#otp-form').classList.remove('hidden');
        sendCode.textContent='Code sent — resend';
      }catch(error){login(readable(error),authStage,emailValue);}
    };
    const otpForm=document.querySelector('#otp-form');
    if(otpForm)otpForm.onsubmit=async e=>{e.preventDefault();try{await confirmation.confirm(document.querySelector('#otp-code').value.trim());}catch(error){login(readable(error),authStage,emailValue);}};
  };
  renderAuth();
}
async function reload(){
  const D=sdk.D;
  const [u,p,o,s]=await Promise.all([
    D.getDocs(D.collection(sdk.db,'users')),D.getDocs(D.collection(sdk.db,'products')),
    D.getDocs(D.collection(sdk.db,'orders')),D.getDoc(D.doc(sdk.db,'settings','social'))
  ]);
  customers=u.docs.map(x=>({id:x.id,...x.data()}));
  products=p.docs.map(x=>({id:x.id,...x.data()}));
  orders=o.docs.map(x=>({id:x.id,...x.data()})).sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
  social=s.exists()?s.data():{};
}
const nav=[['overview','Overview'],['products','Products'],['orders','Orders'],['customers','Customers'],['social','Social links']];
function render(){
  root.innerHTML=`<div class="app-shell"><aside class="sidebar"><a class="brand-lockup" href="#"><img class="brand-logo" src="/threadz-ribbon.svg" alt="Threadz ribbon logo"><span>Threadz<small>&amp; LOOMS</small></span></a><div class="nav-label">MANAGE STORE</div><nav>${nav.map(([id,label])=>`<button data-page="${id}" class="${page===id?'active':''}"><span>${label}</span><small>${id==='products'?products.length:id==='orders'?orders.length:id==='customers'?customers.filter(x=>x.role!=='admin').length:''}</small></button>`).join('')}</nav><div class="sidebar-bottom"><div class="admin-avatar">${esc((profile.displayName||user.email||'A').slice(0,1).toUpperCase())}</div><div class="admin-identity"><b>${esc(profile.displayName||'Store administrator')}</b><small>${esc(user.email||user.phoneNumber||'Verified account')}</small></div><button id="logout" class="logout">Sign out ↗</button></div></aside>
  <main class="main-area"><header class="topbar"><div><div class="eyebrow">THREADZ & LOOMS CONTROL CENTRE</div><h1>${nav.find(x=>x[0]===page)?.[1]||'Overview'}</h1></div><div class="top-actions"><span class="live-dot">Connected</span><a class="store-link" href="https://threadz-kappa.vercel.app" target="_blank" rel="noreferrer">View storefront ↗</a></div></header><div id="page-content">${pageView()}</div></main></div>`;
  document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page=b.dataset.page;render();});
  document.querySelector('#logout').onclick=()=>sdk.U.signOut(sdk.auth);
  bindPage();
}
function stats(){return `<div class="stats-grid"><article><span>PRODUCTS</span><b>${products.length}</b><small>In your catalogue</small></article><article><span>CUSTOMERS</span><b>${customers.filter(x=>x.role!=='admin').length}</b><small>Registered accounts</small></article><article><span>ORDERS</span><b>${orders.length}</b><small>All store orders</small></article><article><span>GROSS ORDER VALUE</span><b>${money(orders.reduce((n,o)=>n+(Number(o.total)||0),0))}</b><small>Based on recorded orders</small></article></div>`;}
function pageView(){
 if(page==='overview')return stats()+`<section class="panel"><div class="panel-heading"><div><div class="eyebrow">LATEST ACTIVITY</div><h2>Recent orders</h2></div><button class="text-button" data-jump="orders">All orders ↗</button></div>${orderTable(orders.slice(0,7))}</section><div class="quick-grid"><button data-jump="products">＋ Add or edit products</button><button data-jump="customers">♙ View customer accounts</button><button data-jump="social">◎ Update social links</button></div>`;
 if(page==='products')return `<section class="panel"><div class="panel-heading"><div><div class="eyebrow">CATALOGUE MANAGEMENT</div><h2>Products <small>${products.length}</small></h2></div><button class="primary" id="add-product">＋ Add product</button></div><div id="product-form"></div>${productTable()}</section>`;
 if(page==='orders')return `<section class="panel"><div class="panel-heading"><div><div class="eyebrow">CUSTOMER CHECKOUTS</div><h2>All orders</h2></div><input id="order-search" class="search-input" placeholder="Search order or customer"></div><div id="orders-table">${orderTable(orders)}</div></section>`;
 if(page==='customers')return `<section class="panel"><div class="panel-heading"><div><div class="eyebrow">CUSTOMER DIRECTORY</div><h2>Customers <small>${customers.filter(x=>x.role!=='admin').length}</small></h2></div><input id="customer-search" class="search-input" placeholder="Search name, email or user ID"></div><div id="customers-table">${customerTable(customers)}</div></section>`;
 return `<section class="panel"><div class="eyebrow">BRAND PRESENCE</div><h2>Social media links</h2><p class="muted">These URLs are stored in Firestore and can be used by the storefront footer.</p><form id="social-form" class="social-form">${[['instagram','Instagram URL'],['facebook','Facebook URL'],['twitter','X / Twitter URL'],['youtube','YouTube URL']].map(([k,l])=>`<label>${l}<input type="url" name="${k}" value="${esc(social[k]||'')}" placeholder="https://"></label>`).join('')}<button class="primary">Save social links</button><p class="form-message" id="social-message"></p></form></section>`;
}
function productTable(){return `<div class="table-wrap"><table><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>DISCOUNT</th><th>STOCK</th><th>ACTIONS</th></tr></thead><tbody>${products.map(p=>{const old=Number(p.oldPrice||p.compareAt)||0,price=Number(p.price)||0,discount=old>price&&old?Math.round((1-price/old)*100):0;return `<tr><td><div class="product-cell"><img src="${esc(p.image||'')}" alt=""><span><b>${esc(p.name)}</b><small>${esc(p.id)}</small></span></div></td><td>${esc(p.category||'—')}</td><td>${money(price)}</td><td>${discount?discount+'%':'—'}</td><td>${esc(p.stock??'—')}</td><td><button class="text-button" data-edit="${esc(p.id)}">Edit</button><button class="text-button danger" data-delete="${esc(p.id)}">Delete</button></td></tr>`}).join('')||'<tr><td colspan="6" class="empty">No products yet. Add your first product.</td></tr>'}</tbody></table></div>`;}
function customerTable(list){return `<div class="table-wrap"><table><thead><tr><th>CUSTOMER</th><th>USER ID</th><th>PHONE</th><th>ROLE</th><th>ORDERS</th></tr></thead><tbody>${list.filter(x=>x.role!=='admin').map(c=>{const count=orders.filter(o=>o.userId===c.id).length;return `<tr><td><b>${esc(c.displayName||c.name||'Threadz & Looms customer')}</b><small>${esc(c.email||'')}</small></td><td class="mono">${esc(c.id)}</td><td>${esc(c.phoneNumber||c.phone||'—')}</td><td><span class="status">${esc(c.role||'user')}</span></td><td>${count}</td></tr>`}).join('')||'<tr><td colspan="5" class="empty">No customer accounts found.</td></tr>'}</tbody></table></div>`;}
function orderTable(list){return `<div class="table-wrap"><table><thead><tr><th>ORDER ID</th><th>CUSTOMER / USER ID</th><th>DATE</th><th>PAYMENT DETAILS</th><th>STATUS</th><th>TOTAL</th><th></th></tr></thead><tbody>${list.map(o=>`<tr><td class="mono">${esc(o.id)}</td><td>${esc(o.customerName||o.customer||o.userId||'—')}<small>${esc(o.email||o.customerEmail||'')}</small></td><td>${esc(o.createdAt?new Date(o.createdAt).toLocaleDateString('en-IN'):'—')}</td><td>${esc(o.paymentMethod||'—')}<small>${esc(o.paymentStatus||'')}${o.paymentId?' · '+esc(o.paymentId):''}</small></td><td><select class="status-select" data-order-status="${esc(o.id)}">${['Placed','Processing','Shipped','Delivered','Cancelled'].map(s=>`<option ${(o.status||'Placed')===s?'selected':''}>${s}</option>`).join('')}</select></td><td><b>${money(o.total)}</b></td><td><button class="text-button" data-details="${esc(o.id)}">Details</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">No orders have been placed yet.</td></tr>'}</tbody></table></div>`;}
function bindPage(){
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{page=b.dataset.jump;render();});
 const add=document.querySelector('#add-product');if(add)add.onclick=()=>productForm();
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>productForm(products.find(p=>p.id===b.dataset.edit)));
 document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this product from the catalogue?'))return;try{await sdk.D.deleteDoc(sdk.D.doc(sdk.db,'products',b.dataset.delete));await reload();render();}catch(e){alert(readable(e));}});
 const cs=document.querySelector('#customer-search');if(cs)cs.oninput=()=>document.querySelector('#customers-table').innerHTML=customerTable(customers.filter(c=>[c.displayName,c.name,c.email,c.id,c.phoneNumber].join(' ').toLowerCase().includes(cs.value.toLowerCase())));
 const os=document.querySelector('#order-search');if(os)os.oninput=()=>document.querySelector('#orders-table').innerHTML=orderTable(orders.filter(o=>[o.id,o.userId,o.customerName,o.email].join(' ').toLowerCase().includes(os.value.toLowerCase())));
 document.querySelectorAll('[data-order-status]').forEach(s=>s.onchange=async()=>{try{await sdk.D.updateDoc(sdk.D.doc(sdk.db,'orders',s.dataset.orderStatus),{status:s.value,updatedAt:new Date().toISOString()});const o=orders.find(x=>x.id===s.dataset.orderStatus);if(o)o.status=s.value;}catch(e){alert(readable(e));}});
 document.querySelectorAll('[data-details]').forEach(b=>b.onclick=()=>{const o=orders.find(x=>x.id===b.dataset.details);alert('Order: '+o.id+'\nUser ID: '+(o.userId||'—')+'\nPayment: '+(o.paymentMethod||'—')+'\nPayment status: '+(o.paymentStatus||'—')+'\nTransaction ID: '+(o.paymentId||o.razorpayPaymentId||'—')+'\nTotal: '+money(o.total)+'\nItems: '+JSON.stringify(o.items||[]));});
 const sf=document.querySelector('#social-form');if(sf)sf.onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(sf));try{await sdk.D.setDoc(sdk.D.doc(sdk.db,'settings','social'),{...data,updatedAt:new Date().toISOString()},{merge:true});social=data;document.querySelector('#social-message').textContent='Social links saved.';}catch(x){document.querySelector('#social-message').textContent=readable(x);}};
}
function productForm(p={}){
 editingId=p.id||null;const box=document.querySelector('#product-form');
 box.innerHTML=`<form id="product-editor" class="product-editor"><div class="editor-title"><b>${p.id?'Edit product':'Add a new product'}</b><button type="button" class="text-button" id="close-editor">Close ×</button></div><div class="form-grid">
 <label>Product name<input name="name" required value="${esc(p.name||'')}" placeholder="e.g. Everyday cotton shirt"></label>
 <label>Category<select name="category">${['Men','Women','Kids','Accessories'].map(x=>`<option ${p.category===x?'selected':''}>${x}</option>`).join('')}</select></label>
 <label>Price (₹)<input name="price" type="number" min="1" required value="${esc(p.price??'')}"></label>
 <label>Original price (₹)<input name="oldPrice" type="number" min="0" value="${esc(p.oldPrice??p.compareAt??'')}"></label>
 <label>Stock quantity<input name="stock" type="number" min="0" value="${esc(p.stock??0)}"></label>
 <label>SKU<input name="sku" value="${esc(p.sku||'')}" placeholder="Optional SKU"></label>
 <label class="wide">Product photo<input name="imageFile" type="file" accept="image/*"><small>Choose a JPG, PNG or WEBP image. Existing image is retained if no new file is selected.</small><input name="image" type="url" value="${esc(p.image||'')}" placeholder="Or paste an image URL"></label>
 <label class="wide">Description<textarea name="description" rows="3">${esc(p.description||'')}</textarea></label>
 <label>Sizes<input name="sizes" value="${esc((p.sizes||[]).join(', '))}" placeholder="S, M, L, XL"></label>
 <label>Colours<input name="colors" value="${esc((p.colors||[]).join(', '))}" placeholder="Black, Blue"></label>
 </div><div class="editor-actions"><button type="button" class="secondary" id="cancel-editor">Cancel</button><button class="primary" id="save-product">Save product</button></div><p id="editor-message" class="form-message"></p></form>`;
 document.querySelector('#close-editor').onclick=document.querySelector('#cancel-editor').onclick=()=>box.innerHTML='';
 document.querySelector('#product-editor').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,fd=new FormData(f),btn=document.querySelector('#save-product'),msg=document.querySelector('#editor-message');btn.disabled=true;btn.textContent='Saving…';try{let image=String(fd.get('image')||'').trim();const file=fd.get('imageFile');if(file&&file.size){if(file.size>5*1024*1024)throw new Error('Image must be 5 MB or smaller.');const path='products/'+user.uid+'/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const ref=sdk.S.ref(sdk.storage,path);await sdk.S.uploadBytes(ref,file);image=await sdk.S.getDownloadURL(ref);}const data={name:String(fd.get('name')).trim(),category:fd.get('category'),price:Number(fd.get('price')),oldPrice:Number(fd.get('oldPrice'))||0,stock:Number(fd.get('stock'))||0,sku:String(fd.get('sku')).trim(),image,description:String(fd.get('description')).trim(),sizes:String(fd.get('sizes')).split(',').map(x=>x.trim()).filter(Boolean),colors:String(fd.get('colors')).split(',').map(x=>x.trim()).filter(Boolean),updatedAt:new Date().toISOString()};if(editingId)await sdk.D.updateDoc(sdk.D.doc(sdk.db,'products',editingId),data);else await sdk.D.addDoc(sdk.D.collection(sdk.db,'products'),{...data,createdAt:new Date().toISOString()});await reload();page='products';render();}catch(x){msg.textContent=readable(x);btn.disabled=false;btn.textContent='Save product';}};
}
init().catch(e=>login(readable(e)));

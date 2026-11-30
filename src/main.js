import { createClient } from '@supabase/supabase-js';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
console.log('Supabase URL:', SUPABASE_URL);
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = supabaseReady ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const state = {
  session: null, page: 'dashboard', customers: [], followups: [], opportunities: [],
  selectedCustomer: null, search: '', status: 'All', loading: false
};

const app = document.querySelector('#app');
const today = new Date().toISOString().slice(0, 10);
const esc = (v='') => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = d => d ? new Date(`${d}T00:00:00`).toLocaleDateString() : '—';
const badge = (s='New Lead') => `<span class="badge ${String(s).toLowerCase().replaceAll(' ','-')}">${esc(s)}</span>`;
const notify = msg => { const el=document.querySelector('#toast'); if(el){el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600);} };

function shell(content) {
  app.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark">T</div><div><b>TradeFlow</b><small>FOREIGN TRADE CRM</small></div></div>
        <div class="nav-label">WORKSPACE</div>
        ${navItem('dashboard','▦','Dashboard')}
        ${navItem('customers','♙','Customers')}
        ${navItem('followups','↻','Follow-ups')}
        ${navItem('opportunities','◇','Opportunities')}
        <div class="nav-label">MANAGEMENT</div>
        ${navItem('reports','▥','Reports')}
        <div class="sidebar-bottom">
          <div class="user-chip"><div class="avatar">${esc((state.session?.user?.email||'U').slice(0,1).toUpperCase())}</div><div class="user-info"><b>${esc(state.session?.user?.email||'Preview mode')}</b><small>Personal workspace</small></div></div>
          ${state.session ? '<button class="btn-quiet full" id="logout">Sign out</button>' : '<div class="hint">Demo mode · connect Supabase to save data online</div>'}
        </div>
      </aside>
      <main class="main">
        <header class="topbar"><div><span class="eyebrow">WORKSPACE / ${esc(state.page.toUpperCase())}</span><h1>${pageTitle()}</h1></div><div class="top-actions"><span class="date-pill">${new Date().toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span><button class="btn btn-primary" id="quick-add">＋ Add customer</button></div></header>
        ${content}
      </main>
    </div><div id="toast" class="toast"></div>`;
  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{state.page=b.dataset.page;render();}));
  document.querySelector('#quick-add')?.addEventListener('click',()=>customerModal());
  document.querySelector('#logout')?.addEventListener('click',async()=>{await supabase.auth.signOut();});
}
function navItem(page, icon, label){return `<button class="nav-item ${state.page===page?'active':''}" data-page="${page}"><span>${icon}</span>${label}</button>`;}
function pageTitle(){return ({dashboard:'Good day',customers:'Customer management',followups:'Follow-up center',opportunities:'Sales opportunities',reports:'Performance overview'})[state.page]||'Dashboard';}

function authScreen(){
  app.innerHTML = `<div class="auth-wrap"><div class="auth-card"><div class="brand centered"><div class="brand-mark">T</div><div><b>TradeFlow</b><small>FOREIGN TRADE CRM</small></div></div><h1>Welcome back</h1><p class="muted">Sign in to manage your customers and sales pipeline.</p>
  <form id="auth-form"><label>Email address<input name="email" type="email" required placeholder="you@company.com"></label><label>Password<input name="password" type="password" required minlength="6" placeholder="At least 6 characters"></label><button class="btn btn-primary full" type="submit">Sign in</button></form>
  <button class="btn btn-outline full" id="signup">Create account</button><p class="tiny muted">Your CRM data is stored in your own Supabase project.</p></div></div>`;
  document.querySelector('#auth-form').addEventListener('submit', async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await supabase.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)notify(error.message);});
  document.querySelector('#signup').addEventListener('click',async()=>{const email=document.querySelector('[name=email]').value;const password=document.querySelector('[name=password]').value;if(!email||password.length<6)return notify('Enter an email and a password of at least 6 characters.');const {error}=await supabase.auth.signUp({email,password});notify(error?error.message:'Account created. Check your email if confirmation is enabled.');});
}

async function loadData(){
  if(!supabase || !state.session){state.customers=demoCustomers;state.followups=demoFollowups;state.opportunities=[];return;}
  state.loading=true;
  const [c,f,o]=await Promise.all([
    supabase.from('customers').select('*').order('updated_at',{ascending:false}),
    supabase.from('followups').select('*, customers(company_name)').order('followup_date',{ascending:false}).limit(500),
    supabase.from('opportunities').select('*, customers(company_name)').order('created_at',{ascending:false})
  ]);
  state.loading=false;
  if(c.error||f.error||o.error){notify((c.error||f.error||o.error).message);return;}
  state.customers=c.data||[];state.followups=f.data||[];state.opportunities=o.data||[];
}
const demoCustomers = [
 {id:'demo-1',company_name:'Al Noor Medical Trading',country:'Saudi Arabia',contact_name:'Ahmed Hassan',email:'ahmed@example.com',whatsapp:'+966 5X XXX XXXX',source:'Alibaba International',customer_type:'Distributor',customer_level:'A',status:'Quotation Sent',interested_products:'Anesthesia consumables; breathing circuits',next_followup_date:today,notes:'Requested updated quotation and product catalogue.'},
 {id:'demo-2',company_name:'Meditech Supplies LLC',country:'United Arab Emirates',contact_name:'Sarah',email:'sarah@example.com',whatsapp:'+971 5X XXX XXXX',source:'LinkedIn',customer_type:'Importer',customer_level:'B',status:'Interested',interested_products:'Laboratory consumables',next_followup_date:today,notes:'Interested in distributor cooperation.'},
 {id:'demo-3',company_name:'BioLab Mexico',country:'Mexico',contact_name:'Carlos Morales',email:'carlos@example.com',whatsapp:'+52 XXX XXX XXXX',source:'Trade Shows',customer_type:'Distributor',customer_level:'B',status:'Contacted',interested_products:'PCR equipment',next_followup_date:'2026-12-04',notes:'Met at exhibition; follow up with catalogue.'},
 {id:'demo-4',company_name:'Global Lab Solutions',country:'Singapore',contact_name:'Michelle Tan',email:'michelle@example.com',whatsapp:'',source:'Facebook',customer_type:'Laboratory',customer_level:'C',status:'New Lead',interested_products:'Cell culture products',next_followup_date:'2026-12-08',notes:''}
];
const demoFollowups = [
 {id:'f1',customer_id:'demo-1',followup_date:today,channel:'WhatsApp',subject:'Quotation follow-up',content:'Sent revised quotation; customer will review.',next_action:'Check feedback on revised price',next_followup_date:today},
 {id:'f2',customer_id:'demo-2',followup_date:today,channel:'Email',subject:'Product catalogue',content:'Shared laboratory consumables catalogue.',next_action:'Ask which product range they need',next_followup_date:today}
];

async function render(){
  if(!supabaseReady){setupScreen();return;}
  if(!state.session){authScreen();return;}
  await loadData();
  let content='';
  if(state.page==='dashboard')content=dashboard();
  if(state.page==='customers')content=customersPage();
  if(state.page==='followups')content=followupsPage();
  if(state.page==='opportunities')content=opportunitiesPage();
  if(state.page==='reports')content=reportsPage();
  shell(content);
  bindPage();
}
function setupScreen(){
  app.innerHTML=`<div class="auth-wrap"><div class="auth-card wide"><div class="brand centered"><div class="brand-mark">T</div><div><b>TradeFlow</b><small>FOREIGN TRADE CRM</small></div></div><h1>Connect your CRM database</h1><p class="muted">Add your Supabase project URL and public anon key to a local <code>.env</code> file. Follow the README included in the project.</p><div class="setup-steps"><div><b>1. Create a Supabase project</b><p>Open <a href="https://supabase.com" target="_blank" rel="noreferrer">supabase.com</a> and create a free project.</p></div><div><b>2. Configure environment variables</b><pre>VITE_SUPABASE_URL=...\nVITE_SUPABASE_ANON_KEY=...</pre></div><div><b>3. Run the database script</b><p>Copy <code>supabase/schema.sql</code> into Supabase → SQL Editor → Run.</p></div><div><b>4. Start the app</b><pre>npm install\nnpm run dev</pre></div></div><p class="tiny muted">The included demo data is only a visual preview. It is not saved. Do not put real customer data in the demo preview.</p></div></div>`;
}
function dashboard(){
 const overdue=state.customers.filter(c=>c.next_followup_date&&c.next_followup_date<today&&c.status!=='Order Confirmed'&&c.status!=='Lost');
 const due=state.customers.filter(c=>c.next_followup_date===today&&c.status!=='Order Confirmed'&&c.status!=='Lost');
 const newMonth=state.customers.filter(c=>(c.created_at||'').slice(0,7)===today.slice(0,7));
 const active=state.customers.filter(c=>!['Order Confirmed','Lost'].includes(c.status));
 const rows=[...overdue,...due].slice(0,6);
 return `<section class="stats-grid">
  ${stat('Total customers',state.customers.length,'All customer records','♙')}
  ${stat('Due today',due.length,'Scheduled for today','◷')}
  ${stat('Overdue',overdue.length,'Need your attention','!')}
  ${stat('Active prospects',active.length,'Not won or lost','◇')}
 </section>
 <section class="content-grid"><div class="panel"><div class="panel-head"><div><h2>Follow-up priority</h2><p>Customers due today or overdue</p></div><button class="text-btn" data-goto="followups">View all →</button></div>${rows.length?`<div class="table-wrap"><table><thead><tr><th>Customer</th><th>Country</th><th>Status</th><th>Due date</th><th></th></tr></thead><tbody>${rows.map(c=>`<tr><td><b>${esc(c.company_name)}</b><small>${esc(c.contact_name||'')}</small></td><td>${esc(c.country||'—')}</td><td>${badge(c.status)}</td><td>${fmt(c.next_followup_date)}</td><td><button class="icon-btn" data-customer="${c.id}">↗</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No follow-ups due. You are all caught up.</div>'}</div>
 <div class="panel"><div class="panel-head"><div><h2>Customer sources</h2><p>Where your leads come from</p></div></div>${sourceBreakdown()}</div></section>
 <section class="panel"><div class="panel-head"><div><h2>Recently added customers</h2><p>Your latest customer records</p></div><button class="text-btn" data-goto="customers">All customers →</button></div>${customerTable(state.customers.slice(0,5))}</section>`;
}
function stat(label,value,sub,icon){return `<div class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><strong>${value}</strong><small>${sub}</small></div>`;}
function sourceBreakdown(){
 const sources=['Alibaba International','LinkedIn','Facebook','Trade Shows'];
 return `<div class="source-list">${sources.map(s=>{const n=state.customers.filter(c=>c.source===s).length;const p=state.customers.length?Math.round(n/state.customers.length*100):0;return `<div class="source-row"><div><span>${s}</span><b>${n}</b></div><div class="bar"><i style="width:${p}%"></i></div></div>`}).join('')}</div>`;
}
function customersPage(){
 const filtered=state.customers.filter(c=>(`${c.company_name} ${c.country} ${c.contact_name} ${c.email}`.toLowerCase().includes(state.search.toLowerCase()))&&(state.status==='All'||c.status===state.status));
 return `<div class="toolbar"><input id="search" class="search" placeholder="⌕  Search company, contact, country..." value="${esc(state.search)}"><select id="status-filter"><option>All</option>${statuses.map(s=>`<option ${state.status===s?'selected':''}>${s}</option>`).join('')}</select><button class="btn btn-outline" id="export">↓ Export CSV</button><button class="btn btn-primary" id="add-customer">＋ Add customer</button></div><div class="panel no-pad">${customerTable(filtered)}</div><p class="tiny muted">${filtered.length} customer(s) shown.</p>`;
}
const statuses=['New Lead','Contacted','Interested','Quotation Sent','Negotiation','Sample','Order Confirmed','Follow-up Later','Lost'];
function customerTable(rows){
 if(!rows.length)return '<div class="empty">No customers found. Add your first customer to get started.</div>';
 return `<div class="table-wrap"><table><thead><tr><th>Company / Contact</th><th>Country</th><th>Source</th><th>Interested products</th><th>Status</th><th>Next follow-up</th><th></th></tr></thead><tbody>${rows.map(c=>`<tr><td><b>${esc(c.company_name)}</b><small>${esc(c.contact_name||'—')} · ${esc(c.email||'')}</small></td><td>${esc(c.country||'—')}</td><td>${esc(c.source||'—')}</td><td class="truncate">${esc(c.interested_products||'—')}</td><td>${badge(c.status)}</td><td>${fmt(c.next_followup_date)}</td><td><button class="icon-btn" data-customer="${c.id}" title="View customer">↗</button></td></tr>`).join('')}</tbody></table></div>`;
}
function followupsPage(){
 const items=[...state.customers].filter(c=>c.next_followup_date).sort((a,b)=>a.next_followup_date.localeCompare(b.next_followup_date));
 return `<div class="toolbar"><div class="filter-note">Review overdue tasks and upcoming customer touchpoints.</div><button class="btn btn-primary" id="add-followup">＋ Log follow-up</button></div><div class="panel"><div class="panel-head"><div><h2>Follow-up schedule</h2><p>Sorted by next follow-up date</p></div></div>${items.length?`<div class="table-wrap"><table><thead><tr><th>Customer</th><th>Country</th><th>Status</th><th>Next follow-up</th><th>Priority</th><th></th></tr></thead><tbody>${items.map(c=>{const overdue=c.next_followup_date<today;const due=c.next_followup_date===today;return `<tr><td><b>${esc(c.company_name)}</b><small>${esc(c.contact_name||'')}</small></td><td>${esc(c.country||'—')}</td><td>${badge(c.status)}</td><td>${fmt(c.next_followup_date)}</td><td>${overdue?'<span class="priority danger">Overdue</span>':due?'<span class="priority warn">Due today</span>':'<span class="priority normal">Upcoming</span>'}</td><td><button class="btn btn-small btn-outline" data-log="${c.id}">Log activity</button></td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">No follow-up dates yet.</div>'}</div><div class="panel"><div class="panel-head"><div><h2>Recent activity</h2><p>Latest logged interactions</p></div></div>${followupTable(state.followups.slice(0,10))}</div>`;
}
function followupTable(rows){return rows.length?`<div class="table-wrap"><table><thead><tr><th>Date</th><th>Customer</th><th>Channel</th><th>Subject</th><th>Next action</th></tr></thead><tbody>${rows.map(f=>`<tr><td>${fmt(f.followup_date)}</td><td>${esc(f.customers?.company_name||state.customers.find(c=>c.id===f.customer_id)?.company_name||'—')}</td><td>${esc(f.channel)}</td><td>${esc(f.subject||'—')}</td><td>${esc(f.next_action||'—')}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No follow-up activities recorded yet.</div>';}
function opportunitiesPage(){
 return `<div class="toolbar"><div class="filter-note">Track qualified inquiries from first interest to order confirmation.</div><button class="btn btn-primary" id="add-opportunity">＋ Add opportunity</button></div><div class="panel">${state.opportunities.length?`<div class="table-wrap"><table><thead><tr><th>Opportunity</th><th>Customer</th><th>Stage</th><th>Value</th><th>Expected close</th></tr></thead><tbody>${state.opportunities.map(o=>`<tr><td><b>${esc(o.title)}</b></td><td>${esc(o.customers?.company_name||'—')}</td><td>${badge(o.stage)}</td><td>${esc(o.currency||'USD')} ${Number(o.amount||0).toLocaleString()}</td><td>${fmt(o.expected_close_date)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No opportunities yet. Create one when a customer has a qualified purchase requirement.</div>'}</div>`;
}
function reportsPage(){
 return `<section class="stats-grid">${stat('Total customers',state.customers.length,'All-time records','♙')}${stat('A-level customers',state.customers.filter(c=>c.customer_level==='A').length,'Highest priority','★')}${stat('Quotations sent',state.customers.filter(c=>['Quotation Sent','Negotiation'].includes(c.status)).length,'Active pricing discussions','▤')}${stat('Won customers',state.customers.filter(c=>c.status==='Order Confirmed').length,'Order confirmed','✓')}</section><div class="content-grid"><div class="panel"><div class="panel-head"><div><h2>Lead source analysis</h2><p>Customer acquisition channels</p></div></div>${sourceBreakdown()}</div><div class="panel"><div class="panel-head"><div><h2>Pipeline status</h2><p>Customers by current stage</p></div></div><div class="source-list">${statuses.map(s=>{const n=state.customers.filter(c=>c.status===s).length;return `<div class="source-row"><div><span>${esc(s)}</span><b>${n}</b></div><div class="bar"><i style="width:${state.customers.length?n/state.customers.length*100:0}%"></i></div></div>`}).join('')}</div></div></div>`;
}
function bindPage(){
 document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>{state.page=b.dataset.goto;render();});
 document.querySelectorAll('[data-customer]').forEach(b=>b.onclick=()=>customerDetail(b.dataset.customer));
 document.querySelector('#add-customer')?.addEventListener('click',()=>customerModal());
 document.querySelector('#search')?.addEventListener('input',e=>{state.search=e.target.value;const pos=e.target.selectionStart;const html=customersPage();document.querySelector('.main').querySelector('.toolbar').outerHTML;document.querySelector('.main').innerHTML=`<header class="topbar"><div><span class="eyebrow">WORKSPACE / CUSTOMERS</span><h1>Customer management</h1></div><div class="top-actions"><button class="btn btn-primary" id="quick-add">＋ Add customer</button></div></header>${html}`;bindPage();const x=document.querySelector('#search');x?.focus();x?.setSelectionRange(pos,pos);});
 document.querySelector('#status-filter')?.addEventListener('change',e=>{state.status=e.target.value;render();});
 document.querySelector('#export')?.addEventListener('click',exportCustomers);
 document.querySelector('#add-followup')?.addEventListener('click',()=>followupModal());
 document.querySelectorAll('[data-log]').forEach(b=>b.onclick=()=>followupModal(b.dataset.log));
 document.querySelector('#add-opportunity')?.addEventListener('click',()=>opportunityModal());
}
function modal(html){const wrap=document.createElement('div');wrap.className='modal-backdrop';wrap.innerHTML=`<div class="modal">${html}</div>`;document.body.append(wrap);wrap.addEventListener('click',e=>{if(e.target===wrap)wrap.remove();});wrap.querySelector('[data-close]')?.addEventListener('click',()=>wrap.remove());return wrap;}
function customerModal(customer=null){
 const c=customer||{};const isEdit=Boolean(c.id);
 const m=modal(`<div class="modal-head"><div><h2>${isEdit?'Edit customer':'Add customer'}</h2><p>Keep a complete record of your overseas account.</p></div><button class="icon-btn" data-close>×</button></div><form id="customer-form" class="form-grid">
 <label class="span-2">Company name *<input name="company_name" required value="${esc(c.company_name)}" placeholder="Company legal or trading name"></label>
 <label>Country<input name="country" value="${esc(c.country)}" placeholder="e.g. Saudi Arabia"></label>
 <label>Contact person<input name="contact_name" value="${esc(c.contact_name)}"></label>
 <label>Email<input name="email" type="email" value="${esc(c.email)}"></label><label>WhatsApp<input name="whatsapp" value="${esc(c.whatsapp)}"></label>
 <label>Lead source<select name="source">${['Alibaba International','LinkedIn','Facebook','Trade Shows','Google Search','Referral','Other'].map(s=>`<option ${c.source===s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>Customer type<select name="customer_type">${['Distributor','Importer','Wholesaler','Hospital','Laboratory','Manufacturer','Other'].map(s=>`<option ${c.customer_type===s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>Customer level<select name="customer_level">${['A','B','C'].map(s=>`<option ${c.customer_level===s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>Status<select name="status">${statuses.map(s=>`<option ${c.status===s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label class="span-2">Interested products<input name="interested_products" value="${esc(c.interested_products)}" placeholder="e.g. PCR machine; laboratory consumables"></label>
 <label>Next follow-up date<input name="next_followup_date" type="date" value="${esc(c.next_followup_date)}"></label>
 <label class="span-2">Notes<textarea name="notes" rows="3" placeholder="Customer requirements, background, preferences...">${esc(c.notes)}</textarea></label>
 <div class="form-actions span-2"><button type="button" class="btn btn-outline" data-close>Cancel</button><button class="btn btn-primary" type="submit">Save customer</button></div></form>`);
 m.querySelector('#customer-form').onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(!supabase||!state.session){notify('Connect Supabase and sign in to save records.');return;}let q=isEdit?supabase.from('customers').update(data).eq('id',c.id):supabase.from('customers').insert(data);const {error}=await q;if(error)return notify(error.message);m.remove();notify('Customer saved.');render();};
}
async function customerDetail(id){
 const c=state.customers.find(x=>x.id===id);if(!c)return;
 let logs=state.followups.filter(f=>f.customer_id===id);
 if(supabase&&state.session){const {data}=await supabase.from('followups').select('*').eq('customer_id',id).order('followup_date',{ascending:false});logs=data||logs;}
 const m=modal(`<div class="modal-head"><div><span class="eyebrow">CUSTOMER PROFILE</span><h2>${esc(c.company_name)}</h2><p>${esc(c.country||'')} · ${esc(c.customer_type||'')}</p></div><button class="icon-btn" data-close>×</button></div>
 <div class="detail-grid"><div><small>Contact person</small><b>${esc(c.contact_name||'—')}</b></div><div><small>Status</small>${badge(c.status)}</div><div><small>Email</small><b>${esc(c.email||'—')}</b></div><div><small>WhatsApp</small><b>${esc(c.whatsapp||'—')}</b></div><div><small>Lead source</small><b>${esc(c.source||'—')}</b></div><div><small>Customer level</small><b>${esc(c.customer_level||'—')}</b></div><div class="span-2"><small>Interested products</small><b>${esc(c.interested_products||'—')}</b></div><div class="span-2"><small>Notes</small><p>${esc(c.notes||'—')}</p></div><div><small>Next follow-up</small><b>${fmt(c.next_followup_date)}</b></div></div>
 <div class="panel-head in-modal"><div><h3>Interaction history</h3><p>${logs.length} recorded activities</p></div><button class="btn btn-small btn-primary" id="detail-log">＋ Log activity</button></div>${followupTable(logs)}
 <div class="form-actions"><button class="btn btn-outline" id="edit-customer">Edit customer</button></div>`);
 m.querySelector('#edit-customer').onclick=()=>{m.remove();customerModal(c);};
 m.querySelector('#detail-log').onclick=()=>{m.remove();followupModal(id);};
}
function followupModal(customerId=''){
 const options=state.customers.map(c=>`<option value="${c.id}" ${customerId===c.id?'selected':''}>${esc(c.company_name)}</option>`).join('');
 const m=modal(`<div class="modal-head"><div><h2>Log follow-up</h2><p>Record every meaningful customer interaction.</p></div><button class="icon-btn" data-close>×</button></div><form id="followup-form" class="form-grid">
 <label class="span-2">Customer *<select name="customer_id" required>${options}</select></label>
 <label>Date<input name="followup_date" type="date" value="${today}" required></label>
 <label>Channel<select name="channel">${['Email','WhatsApp','Phone','LinkedIn','Facebook','Alibaba','Trade Show','Meeting','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label>
 <label class="span-2">Subject<input name="subject" placeholder="e.g. Follow-up on quotation"></label>
 <label class="span-2">Interaction details *<textarea name="content" rows="4" required placeholder="What did you discuss? What was the customer's response?"></textarea></label>
 <label class="span-2">Next action<input name="next_action" placeholder="e.g. Send revised quotation"></label>
 <label>Next follow-up date<input name="next_followup_date" type="date"></label>
 <div class="form-actions span-2"><button type="button" class="btn btn-outline" data-close>Cancel</button><button class="btn btn-primary">Save activity</button></div></form>`);
 m.querySelector('#followup-form').onsubmit=async e=>{e.preventDefault();if(!supabase||!state.session)return notify('Connect Supabase and sign in to save records.');const data=Object.fromEntries(new FormData(e.target));const {error}=await supabase.from('followups').insert(data);if(error)return notify(error.message);if(data.next_followup_date){await supabase.from('customers').update({next_followup_date:data.next_followup_date}).eq('id',data.customer_id);}m.remove();notify('Follow-up saved.');render();};
}
function opportunityModal(){
 const m=modal(`<div class="modal-head"><div><h2>Add opportunity</h2><p>Track a potential order.</p></div><button class="icon-btn" data-close>×</button></div><form id="opp-form" class="form-grid">
 <label class="span-2">Opportunity title *<input name="title" required placeholder="e.g. Annual laboratory consumables supply"></label>
 <label class="span-2">Customer *<select name="customer_id" required>${state.customers.map(c=>`<option value="${c.id}">${esc(c.company_name)}</option>`).join('')}</select></label>
 <label>Stage<select name="stage">${['Qualification','Needs Analysis','Quotation','Negotiation','Sample','Won','Lost'].map(s=>`<option>${s}</option>`).join('')}</select></label>
 <label>Currency<select name="currency"><option>USD</option><option>EUR</option><option>GBP</option><option>CNY</option><option>SAR</option></select></label>
 <label>Estimated value<input name="amount" type="number" min="0" step="0.01"></label><label>Expected close<input name="expected_close_date" type="date"></label>
 <div class="form-actions span-2"><button type="button" class="btn btn-outline" data-close>Cancel</button><button class="btn btn-primary">Save opportunity</button></div></form>`);
 m.querySelector('#opp-form').onsubmit=async e=>{e.preventDefault();if(!supabase||!state.session)return notify('Connect Supabase and sign in to save records.');const data=Object.fromEntries(new FormData(e.target));data.amount=Number(data.amount||0);const {error}=await supabase.from('opportunities').insert(data);if(error)return notify(error.message);m.remove();notify('Opportunity saved.');render();};
}
function exportCustomers(){
 const cols=['company_name','country','contact_name','email','whatsapp','source','customer_type','customer_level','status','interested_products','next_followup_date','notes'];
 const csv=[cols.join(','),...state.customers.map(c=>cols.map(k=>`"${String(c[k]??'').replaceAll('"','""')}"`).join(','))].join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='tradeflow-customers.csv';a.click();URL.revokeObjectURL(a.href);
}

if(supabaseReady){
 supabase.auth.onAuthStateChange((_event,session)=>{state.session=session;render();});
 supabase.auth.getSession().then(({data})=>{state.session=data.session;render();});
}else{render();}

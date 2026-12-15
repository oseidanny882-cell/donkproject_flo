const API = window.DONK_FLO_CONFIG.API_BASE;
let token = localStorage.getItem("dkf_token");
let user = JSON.parse(localStorage.getItem("dkf_user") || "null");
let authMode = "login", currentPage = "overview", currentItems = [], activeKind = "";
let chatHistory = [], chatPending = false;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) {
  headers.set("Content-Type", "application/json");
}

 
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API}${path}`, { ...options, headers });
  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    if (typeof data === "object" && data?.detail) {
      throw new Error(typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail));
    }
    throw new Error(typeof data === "string" && data ? data : `Request failed (${response.status})`);
  }
  return data;
}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function addChatMessage(role,content){
  const message=document.createElement("div");
  message.className=`ai-chat-message ${role}`;
  const label=document.createElement("span");label.className="ai-chat-role";label.textContent=role==="user"?"You":"FLORI AI";
  const body=document.createElement("p");body.className="ai-chat-bubble";body.textContent=content;
  message.append(label,body);$("#aiChatMessages").append(message);
  const list=$("#aiChatMessages");list.scrollTop=list.scrollHeight;
}
function setChatStatus(message,isError=false){const status=$("#aiChatStatus");status.textContent=message;status.classList.toggle("error",isError);}
function resetChat(){chatHistory=[];const list=$("#aiChatMessages");list.replaceChildren();addChatMessage("assistant","Hi! I’m Florence your wife. What would you like help with?");setChatStatus("Your chat is kept in this browser session.");}
function initAIChat(){
  const toggle=$("#aiChatToggle"),panel=$("#aiChatPanel"),form=$("#aiChatForm"),input=$("#aiChatInput"),send=$("#aiChatSend");
  toggle.addEventListener("click",()=>{panel.hidden=!panel.hidden;toggle.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)input.focus();});
  $("#aiChatClose").addEventListener("click",()=>{panel.hidden=true;toggle.setAttribute("aria-expanded","false");toggle.focus();});
  $("#aiChatClear").addEventListener("click",resetChat);
  input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit();}});
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const message=input.value.trim();
    if(!message||chatPending)return;
    chatPending=true;input.value="";input.disabled=true;send.disabled=true;setChatStatus("Thinking…");addChatMessage("user",message);
    try{
      const response=await api("/ai/chat",{method:"POST",body:JSON.stringify({message,history:chatHistory.slice(-18)})});
      if(typeof response?.reply!=="string"||!response.reply.trim())throw new Error("The assistant returned an empty response.");
      chatHistory.push({role:"user",content:message},{role:"assistant",content:response.reply});
      chatHistory=chatHistory.slice(-18);addChatMessage("assistant",response.reply);setChatStatus("Your chat is kept in this browser session.");
    }catch(error){setChatStatus(error.message,true);}
    finally{chatPending=false;input.disabled=false;send.disabled=false;input.focus();}
  });
}
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function addBotanicalBloom(card){
  if(card.querySelector(".card-bloom"))return;
  const namespace="http://www.w3.org/2000/svg";
  const flower=document.createElementNS(namespace,"svg");
  flower.setAttribute("viewBox","0 0 40 40");
  flower.setAttribute("aria-hidden","true");
  flower.classList.add("card-bloom");
  const petals=document.createElementNS(namespace,"g");
  petals.classList.add("bloom-petals");
  [0,60,120,180,240,300].forEach(angle=>{
    const petal=document.createElementNS(namespace,"ellipse");
    petal.setAttribute("cx","20");petal.setAttribute("cy","9");
    petal.setAttribute("rx","3.5");petal.setAttribute("ry","7");
    petal.setAttribute("fill",angle%120===0?"#d99096":"#d5a74d");
    petal.setAttribute("transform",`rotate(${angle} 20 20)`);
    petals.append(petal);
  });
  const center=document.createElementNS(namespace,"circle");
  center.setAttribute("cx","20");center.setAttribute("cy","20");center.setAttribute("r","3.5");center.setAttribute("fill","#e1bd68");
  flower.append(petals,center);card.append(flower);
}
function mountAmbientPetals(){
  if(reduceMotion.matches||document.querySelector(".ambient-petals")||$("#appShell").classList.contains("hidden"))return;
  const layer=document.createElement("div");layer.className="ambient-petals";layer.setAttribute("aria-hidden","true");
  for(let index=0;index<18;index++){
    const particle=document.createElement("span");
    const pollen=index%3===0;
    particle.className=pollen?"pollen-particle":"petal-particle";
    particle.style.left=`${(index*47+11)%100}%`;
    particle.style.setProperty("--sway",`${18+(index%5)*8}px`);
    particle.style.setProperty("--fall-duration",`${19+(index%7)*2.6}s`);
    particle.style.setProperty("--fall-delay",`${-(index%9)*2.1}s`);
    if(!pollen)particle.innerHTML='<svg viewBox="0 0 36 52"><path d="M18 2C34 13 34 31 18 50 2 31 2 13 18 2Z" fill="currentColor"/><path d="M18 8C19 21 19 34 18 46" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/></svg>';
    layer.append(particle);
  }
  document.body.append(layer);
}
function animatePageContent(){document.querySelectorAll(".page-content .card").forEach(addBotanicalBloom);}
function showAuth(){ $("#authScreen").classList.remove("hidden");$("#appShell").classList.add("hidden");document.querySelector(".ambient-petals")?.remove();}
function showApp(){ $("#authScreen").classList.add("hidden");$("#appShell").classList.remove("hidden");mountAmbientPetals();$("#userName").textContent=user?.full_name||"Your account";$("#userEmail").textContent=user?.email||"";$("#userAvatar").textContent=(user?.full_name||"D").charAt(0).toUpperCase();loadPage("overview");}
function logout(notify=true){token=null;user=null;resetChat();localStorage.removeItem("dkf_token");localStorage.removeItem("dkf_user");showAuth();if(notify)toast("Signed out.");}
function setAuthSubmitLabel(label){const button=$("#authSubmit");button.firstChild.textContent=label;}
document.querySelectorAll("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>{authMode=b.dataset.authTab;document.querySelectorAll("[data-auth-tab]").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b));});$("#nameWrap").classList.toggle("hidden",authMode!=="register");$("#authPassword").autocomplete=authMode==="login"?"current-password":"new-password";$("#authHeading").textContent=authMode==="login"?"Sign in to your space":"Create your account";$("#authEyebrow").textContent=authMode==="login"?"WELCOME BACK":"A SPACE THAT'S YOURS";setAuthSubmitLabel(authMode==="login"?"Sign in":"Create account");$("#authError").textContent="";}));
$("#authForm").addEventListener("submit",async e=>{e.preventDefault();const button=$("#authSubmit");$("#authError").textContent="";button.disabled=true;setAuthSubmitLabel(authMode==="login"?"Signing in...":"Creating account...");try{const payload={email:$("#authEmail").value,password:$("#authPassword").value};if(authMode==="register")payload.full_name=$("#authName").value;const d=await api("/auth/"+(authMode==="login"?"login":"register"),{method:"POST",body:JSON.stringify(payload)});token=d.access_token;user=d.user;localStorage.setItem("dkf_token",token);localStorage.setItem("dkf_user",JSON.stringify(user));showApp();}catch(err){$("#authError").textContent=err.message;}finally{button.disabled=false;setAuthSubmitLabel(authMode==="login"?"Sign in":"Create account");}});
const authThemeToggle=$("#authThemeToggle");
if(localStorage.getItem("dkf_auth_light")==="1")document.body.classList.add("auth-light");
function updateAuthThemeToggle(){const light=document.body.classList.contains("auth-light");authThemeToggle.setAttribute("aria-pressed",String(light));authThemeToggle.setAttribute("aria-label",light?"Switch to dark theme":"Switch to light theme");authThemeToggle.title=light?"Switch to dark theme":"Switch to light theme";authThemeToggle.firstElementChild.innerHTML=light?"&#9788;":"&#9681;";}
updateAuthThemeToggle();
authThemeToggle.addEventListener("click",()=>{document.body.classList.toggle("auth-light");localStorage.setItem("dkf_auth_light",document.body.classList.contains("auth-light")?"1":"0");updateAuthThemeToggle();});
if(!reduceMotion.matches){
  const authScreen=$("#authScreen"),authCard=$(".auth-card");
  authScreen.addEventListener("pointermove",event=>{
    const screenRect=authScreen.getBoundingClientRect(),cardRect=authCard.getBoundingClientRect();
    authScreen.style.setProperty("--pointer-x",`${(event.clientX-screenRect.left)/screenRect.width*100}%`);
    authScreen.style.setProperty("--pointer-y",`${(event.clientY-screenRect.top)/screenRect.height*100}%`);
    authCard.style.setProperty("--pointer-x",`${(event.clientX-cardRect.left)/cardRect.width*100}%`);
    authCard.style.setProperty("--pointer-y",`${(event.clientY-cardRect.top)/cardRect.height*100}%`);
  },{passive:true});
}
$("#logoutBtn").onclick=()=>logout();$("#userChip").onclick=()=>loadPage("settings");
$("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");
$("#themeToggle").onclick=()=>{document.body.classList.toggle("dark");localStorage.setItem("dkf_dark",document.body.classList.contains("dark")?"1":"0");};
if(localStorage.getItem("dkf_dark")==="1")document.body.classList.add("dark");
$("#mainNav").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){loadPage(b.dataset.page);$("#sidebar").classList.remove("open");}});
const pageNames={overview:"Overview",tasks:"Tasks",goals:"Goals",developer:"Developer hub",finance:"Finance",notes:"Notes",resources:"Resources",motivation:"Daily motivation",memory:"Personal AI memory",files:"File manager",backup:"Backup & restore",settings:"Settings",search:"Search results"};
function heading(title,sub,button=""){return `<div class="page-heading"><div><p class="eyebrow">DON_K FLO WORKSPACE</p><h1>${title}</h1><p>${sub}</p></div>${button?`<div class="heading-actions">${button}</div>`:""}</div>`}
function addButton(label="Add new"){return `<button class="btn primary" id="addItemBtn">＋ ${label}</button>`}
function empty(label="Nothing here yet",sub="Add your first item to get started."){return `<div class="empty"><strong>${label}</strong>${sub}</div>`}
async function loadPage(page){currentPage=page;$("#pageCrumb").textContent=pageNames[page]||page;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));try{const html=await renderPage(page);$("#pageContent").innerHTML=html;animatePageContent();bindPage(page);}catch(e){$("#pageContent").innerHTML=heading("Unable to load this view","Please try again.")+`<div class="card">${esc(e.message)}</div>`;animatePageContent();}}
async function getItems(kind){return api(`/items?kind=${encodeURIComponent(kind)}`)}
function stat(label,value,foot,icon){return `<div class="card stat-card"><span class="stat-icon">${icon}</span><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`}
function taskRows(items){return items.length?items.slice(0,6).map(x=>`<div class="task-row"><button class="check ${x.status==="done"?"done":""}" data-toggle="${x.id}">${x.status==="done"?"✓":""}</button><div class="row-main"><b>${esc(x.title)}</b><small>${esc(x.description||"No description")}</small></div><span class="tag ${x.priority==="high"?"red":x.priority==="low"?"green":"amber"}">${esc(x.priority||"normal")}</span></div>`).join(""):empty("No tasks yet","Create a task to start organising your day.")}
async function renderPage(page){
 if(page==="overview"){
  const [tasks,goals,notes,finance]=await Promise.all([getItems("task"),getItems("goal"),getItems("note"),getItems("transaction")]);
  const open=tasks.filter(x=>x.status!=="done"),done=tasks.filter(x=>x.status==="done").length;
  const balance=finance.reduce((a,x)=>a+(x.direction==="income"?Number(x.amount):-Number(x.amount)),0);
  return `<div class="welcome-banner"><div><p class="eyebrow" style="color:#aaa5ff">YOUR SPACE. YOUR PACE.</p><h2>Good to see you, ${esc((user?.full_name||"friend").split(" ")[0])}.</h2><p>Small consistent steps create meaningful progress.</p></div><span class="date-pill">${new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"})}</span></div>
  <div class="grid stats-grid">${stat("Open tasks",open.length,"Tasks still in progress","✓")}${stat("Goals in motion",goals.length,"Goals you're tracking","◎")}${stat("Notes saved",notes.length,"Ideas and thoughts","▤")}${stat("Net finance",`GH₵ ${balance.toFixed(2)}`,"Based on recorded entries","₵")}</div>
  <div class="grid overview-grid"><section class="card"><div class="card-head"><h3>Today's priorities</h3><button class="text-btn" data-go="tasks">View all →</button></div>${taskRows(open)}</section><section class="card"><div class="card-head"><h3>Daily focus</h3><span class="tag green">Keep going</span></div><div class="quote-card card"><p class="eyebrow">A REMINDER</p><blockquote>“Progress is built by showing up, even when the steps feel small.”</blockquote><cite>DON_K FLO DAILY MOTIVATION</cite></div><div style="margin-top:18px"><div class="card-head"><h3>Task completion</h3><b>${tasks.length?Math.round(done/tasks.length*100):0}%</b></div><div class="progress"><span style="width:${tasks.length?done/tasks.length*100:0}%"></span></div><p class="tiny muted" style="margin-top:8px">${done} completed · ${open.length} remaining</p></div></section></div>`;
 }
  if(page==="memory")return memoryPageHTML();
 const configs={tasks:["Tasks","Capture priorities, set deadlines and keep moving.","task","Task"],goals:["Goals","Turn bigger ambitions into clear milestones.","goal","Goal"],developer:["Developer hub","Track projects, technologies and what you're learning.","project","Project"],finance:["Finance","Keep an eye on your money. All amounts are recorded in Ghana cedis (GH₵).","transaction","Transaction"],notes:["Notes","A home for thoughts, plans and useful snippets.","note","Note"],resources:["Resources","Save links, references and learning material.","resource","Resource"],memory:["Personal AI memory","Store personal context you explicitly want your assistant to use.","memory","Memory"]};
 if(configs[page]){
  const [title,sub,kind,label]=configs[page],items=await getItems(kind);currentItems=items;activeKind=kind;
  if(page==="finance")return heading(title,sub,addButton("Add transaction"))+`<div class="card table-wrap"><table class="data-table"><thead><tr><th>DESCRIPTION</th><th>TYPE</th><th>AMOUNT</th><th>DATE</th><th></th></tr></thead><tbody>${items.map(x=>`<tr><td>${esc(x.title)}</td><td><span class="tag ${x.direction==="income"?"green":"red"}">${esc(x.direction||"expense")}</span></td><td>GH₵ ${Number(x.amount||0).toFixed(2)}</td><td>${esc(x.date||"—")}</td><td><button class="mini-btn" data-delete="${x.id}">Delete</button></td></tr>`).join("")||`<tr><td colspan="5">${empty("No transactions yet")}</td></tr>`}</tbody></table></div>`;
  return heading(title,sub,addButton(`Add ${label.toLowerCase()}`))+`<div class="grid item-grid">${items.map(x=>`<article class="card item-card"><div class="card-head"><span class="tag">${esc(x.status||x.category||label)}</span><button class="mini-btn" data-delete="${x.id}">Delete</button></div><h3>${esc(x.title)}</h3><p>${esc(x.description||x.content||x.url||"No details added.")}</p>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener" class="text-btn">Open resource ↗</a>`:""}<div class="item-meta"><span>${esc(x.due_date||x.created_at?.slice(0,10)||"Saved")}</span>${x.priority?`<span>${esc(x.priority)} priority</span>`:""}</div>${page==="goals"?`<div class="progress"><span style="width:${Math.min(100,Number(x.progress||0))}%"></span></div>`:""}</article>`).join("")||empty(`No ${label.toLowerCase()}s yet`,`Add your first ${label.toLowerCase()} to this space.`)}</div>`;
 }
 if(page==="motivation")return motivationPageHTML();
 if(page==="files")return heading("File manager","Upload and manage files associated with your account.")+fileManagerPageHTML();
 if(page==="backup")return heading("Backup & restore","Export a copy of your account data or restore from a previous export.")+backupPageHTML();
 if(page==="settings")return heading("Settings","Manage your profile and sign-in details.")+`<div class="card" style="max-width:650px"><form id="profileForm"><label>Full name<input id="profileName" value="${esc(user?.full_name||"")}" required></label><label>Email<input value="${esc(user?.email||"")}" disabled></label><button class="btn primary">Save profile</button></form><hr style="border:0;border-top:1px solid var(--line);margin:24px 0"><h3>Account security</h3><p class="muted">Use a unique password and never share your login details.</p><button class="btn ghost" id="signOut">Sign out</button></div>`;
 if(page==="search")return heading("Search results","Matching items from across your workspace.")+`<div class="card"><div style="margin-bottom:12px"><input type="text" id="globalSearchInput" value="" placeholder="Search everything…"></div><div id="globalSearchResults">Enter a term above.</div></div>`;
 return heading("Workspace","Choose a section from the navigation.");
}
function bindPage(page){
 document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>loadPage(b.dataset.go));
 document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=async()=>{const item=currentItems.find(x=>String(x.id)===b.dataset.toggle);if(item){await api(`/items/${item.id}`,{method:"PATCH",body:JSON.stringify({status:item.status==="done"?"active":"done"})});loadPage(page);}});
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this item?")){await api(`/items/${b.dataset.delete}`,{method:"DELETE"});toast("Item deleted.");loadPage(page);}});
 $("#addItemBtn")?.addEventListener("click",()=>openItemModal(page));
 $("#newQuote")?.addEventListener("click",()=>{const q=["Discipline is choosing what matters most over what feels easiest right now.","Your future is shaped by the habits you practise today.","Start where you are. Use what you have. Do what you can.","Consistency turns ordinary effort into extraordinary progress."];const el=$(".quote-card blockquote");el.textContent="“"+q[Math.floor(Math.random()*q.length)]+"”";});
 if(page==="files")loadFileManagerPage();
if(page==="memory")loadMemoryPage();
 if(page==="backup")loadBackupPage();
 if(page==="motivation")loadMotivationData();
 if(page==="settings"){ $("#profileForm").onsubmit=async e=>{e.preventDefault();try{user=await api("/auth/me",{method:"PATCH",body:JSON.stringify({full_name:$("#profileName").value})});localStorage.setItem("dkf_user",JSON.stringify(user));showApp();toast("Profile updated.");}catch(err){toast(err.message);}};$("#signOut").onclick=()=>logout();}
}
function field(name,label,type="text",required=true,placeholder=""){return `<label>${label}<${type==="textarea"?"textarea":`input type="${type}"`} name="${name}" ${required?"required":""} placeholder="${placeholder}"></${type==="textarea"?"textarea":"input"}></label>`}

function memoryPageHTML(){
  return `<div class="grid stats-grid" style="grid-template-columns:1.2fr 1fr">
    <section class="card" style="grid-column:1/-1">
      <div class="card-head"><h3>Personal AI Memory Settings</h3></div>
      <form id="memorySettingsForm">
        <label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="memEnabled" style="width:18px;height:18px"> Enable AI memory</label>
        <label style="display:flex;align-items:center;gap:8px;margin-top:10px"><input type="checkbox" id="memSensitive" style="width:18px;height:18px"> Require explicit authorization for sensitive memories</label>
        <label style="margin-top:10px">Max memories <input id="memMax" type="number" min="10" max="10000" style="width:120px;margin-left:8px;padding:4px"></label>
        <button class="btn primary" style="margin-top:14px">Save settings</button>
      </form>
      <div id="memorySettingsMsg" class="muted" style="margin-top:10px"></div>
    </section>
    <section class="card" style="grid-column:1/-1">
      <div class="card-head"><h3>Saved Memories</h3><button class="btn primary" id="addMemoryBtn" style="padding:6px 10px;font-size:11px">＋ Add memory</button> <button class="btn ghost" id="clearMemoriesBtn" style="padding:6px 10px;font-size:11px;color:var(--danger)">Clear all</button></div>
      <div id="memoriesList" style="display:flex;flex-direction:column;gap:10px">Loading…</div>
    </section>
    <section class="card" style="grid-column:1/-1">
      <div class="card-head"><h3>Search memories</h3></div>
      <div class="search-bar"><input type="text" id="memSearch" placeholder="Search your memories…"></div>
      <div id="memSearchResults" style="display:flex;flex-direction:column;gap:10px;margin-top:10px"></div>
    </section>
  </div>`;
}
function openItemModal(page){const map={tasks:["task","Task"],goals:["goal","Goal"],developer:["project","Project"],finance:["transaction","Transaction"],notes:["note","Note"],resources:["resource","Resource"],memory:["memory","Memory"]};const [kind,label]=map[page];activeKind=kind;$("#modalTitle").textContent=`Add ${label.toLowerCase()}`;$("#modalEyebrow").textContent=`NEW ${label.toUpperCase()}`;let f=field("title","Title","text",true,`Enter ${label.toLowerCase()} title`)+field("description","Description","textarea",false,"Add details…");if(kind==="task")f+=`<label>Priority<select name="priority"><option>normal</option><option>high</option><option>low</option></select></label><label>Due date<input name="due_date" type="date"></label>`;if(kind==="goal")f+=`<label>Progress (%)<input name="progress" type="number" min="0" max="100" value="0"></label>`;if(kind==="transaction")f+=`<label>Amount (GH₵)<input name="amount" type="number" min="0.01" step="0.01" required></label><label>Type<select name="direction"><option value="expense">Expense</option><option value="income">Income</option></select></label><label>Date<input name="date" type="date"></label>`;if(kind==="resource")f+=field("url","Resource URL","url",false,"https://");if(kind==="note"||kind==="memory")f+=field("content","Content","textarea",false,"Write here…");$("#modalFields").innerHTML=f;const dlg=$("#itemDialog");dlg.showModal();$("#itemForm").onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target).entries());Object.keys(data).forEach(k=>{if(data[k]==="")delete data[k]});if(data.amount)data.amount=Number(data.amount);if(data.progress)data.progress=Number(data.progress);try{await api("/items",{method:"POST",body:JSON.stringify({kind,...data})});dlg.close();toast(`${label} saved.`);loadPage(page);}catch(err){toast(err.message);}};}
async function loadFiles(){try{const fs=await api("/files");$("#fileList").innerHTML=fs.map(f=>`<div class="list-row"><div class="row-main"><b>${esc(f.filename)}</b><small>${(f.size/1024).toFixed(1)} KB · ${esc(f.created_at?.slice(0,10)||"")}</small></div><a class="text-btn" href="${API}/files/${f.id}/download" target="_blank" rel="noopener">Download</a><button class="mini-btn" data-filedelete="${f.id}">Delete</button></div>`).join("")||empty("No files uploaded");document.querySelectorAll("[data-filedelete]").forEach(b=>b.onclick=async()=>{await api(`/files/${b.dataset.filedelete}`,{method:"DELETE"});loadFiles();});$("#uploadForm").onsubmit=async e=>{e.preventDefault();const fd=new FormData();fd.append("file",$("#uploadFile").files[0]);await api("/files",{method:"POST",body:fd});toast("File uploaded.");loadFiles();};}catch(e){$("#fileList").textContent=e.message;}}
function downloadJSON(data,name){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
$("#globalSearch").addEventListener("keydown",async e=>{if(e.key==="Enter"&&e.target.value.trim()){const q=e.target.value.trim();loadPage("search");try{const d=await api(`/search?q=${encodeURIComponent(q)}`);$("#searchResults").innerHTML=d.length?d.map(x=>`<div class="list-row"><div class="row-main"><b>${esc(x.title)}</b><small>${esc(x.kind)} · ${esc(x.description||"")}</small></div></div>`).join(""):empty("No matches","Try another search term.");}catch(err){$("#searchResults").textContent=err.message;}}});
reduceMotion.addEventListener("change",event=>{
  if(event.matches)document.querySelector(".ambient-petals")?.remove();
  else mountAmbientPetals();
});
initAIChat();
if(token&&user)showApp();else showAuth();

function motivationPageHTML(){
  return `<div class="grid stats-grid" style="grid-template-columns:1.2fr 1fr">
    <section class="card">
      <div class="card-head"><h3>Today's Motivation</h3><button class="text-btn" id="refreshToday">Refresh</button></div>
      <div id="todayMotivation" class="quote-card" style="text-align:center;padding:28px">
        <p class="eyebrow" style="color:#aaa5ff">Loading today's thought…</p>
        <blockquote id="todayQuote" style="font-size:17px;line-height:1.6;">—</blockquote>
        <cite id="todayAuthor" style="display:block;margin-top:12px;color:var(--muted);font-size:12px;"></cite>
        <div style="margin-top:22px;display:flex;gap:10px;justify-content:center">
          <button class="btn ghost" id="favTodayBtn">★ Favorite</button>
          <button class="btn primary" id="customTodayBtn">Custom Message</button>
        </div>
      </div>
    </section>
    <section class="card">
      <div class="card-head"><h3>Your Achievements</h3><button class="btn primary" id="addAchievementBtn" style="padding:6px 10px;font-size:11px">＋ Add</button></div>
      <div id="achievementsList" style="display:flex;flex-direction:column;gap:10px">Loading…</div>
    </section>
  </div>
  <div class="grid item-grid" style="margin-top:20px">
    <section class="card">
      <div class="card-head"><h3>Motivational Quotes</h3><button class="btn primary" id="addQuoteBtn" style="padding:6px 10px;font-size:11px">＋ Add Quote</button></div>
      <div id="quotesList" style="display:flex;flex-direction:column;gap:10px">Loading…</div>
    </section>
    <section class="card">
      <div class="card-head"><h3>Motivation History</h3></div>
      <div id="motivationHistory" style="display:flex;flex-direction:column;gap:10px">Loading…</div>
    </section>
  </div>`;
}

async function loadMotivationData(){
  try{
    const today = await api("/motivation/daily/today");
    const quotes = await api("/motivation/quotes");
    const achievements = await api("/motivation/achievements");
    const history = await api("/motivation/history");
    const todayEl = $("#todayMotivation");
    const quoteEl = $("#todayQuote");
    const authorEl = $("#todayAuthor");
    const favBtn = $("#favTodayBtn");

    quoteEl.textContent = today.message || "“Keep going. Small consistent steps create meaningful progress.”";
    authorEl.textContent = today.quote?.author || "DON_K FLO";
    favBtn.onclick = async() => {
      if(today.quote){
        await api(`/motivation/quotes/${today.quote.id}/favorite`,{method:"PATCH",body:JSON.stringify({is_favorite:!today.quote.is_favorite})});
        toast(today.quote.is_favorite ? "Removed from favorites" : "Added to favorites");
        loadPage("motivation");
      } else {
        toast("No quote to favorite today");
      }
    };
    $("#refreshToday").onclick = async() => { loadPage("motivation"); };
    $("#customTodayBtn").onclick = async() => {
      const msg = prompt("Enter your custom motivational message:");
      if(msg && msg.trim()){
        await api("/motivation/daily",{method:"POST",body:JSON.stringify({message:msg.trim(),is_custom:true})});
        toast("Custom motivation saved.");
        loadPage("motivation");
      }
    };
    const qList = $("#quotesList");
    qList.innerHTML = quotes.length ? quotes.map(q => `
      <div class="list-row" style="padding:10px 0">
        <div class="row-main">
          <b>${esc(q.quote_text)}</b>
          <small>${q.author ? "— "+esc(q.author) : "Unknown"} ${q.category ? " · "+esc(q.category) : ""}</small>
        </div>
        <div style="display:flex;gap:8px">
          <button class="mini-btn" data-quote-fav="${q.id}">${q.is_favorite ? "★" : "☆"}</button>
          <button class="mini-btn" data-quote-edit="${q.id}">Edit</button>
          <button class="mini-btn" data-quote-del="${q.id}">Delete</button>
        </div>
      </div>
    `).join("") : empty("No quotes yet","Add your first motivational quote.");
    document.querySelectorAll("[data-quote-fav]").forEach(b=>b.onclick=async()=>{
      const id = Number(b.dataset.quoteFav);
      const q = quotes.find(x=>x.id===id);
      await api(`/motivation/quotes/${id}/favorite`,{method:"PATCH",body:JSON.stringify({is_favorite:!q.is_favorite})});
      loadPage("motivation");
    });
    document.querySelectorAll("[data-quote-edit]").forEach(b=>b.onclick=()=>{
      const id = Number(b.dataset.quoteEdit);
      const q = quotes.find(x=>x.id===id);
      const text = prompt("Edit quote text:", q.quote_text);
      const author = prompt("Edit author:", q.author || "");
      if(text !== null){
        api(`/motivation/quotes/${id}`,{method:"PATCH",body:JSON.stringify({quote_text:text,author:author===null?q.author:author})}).then(()=>{loadPage("motivation");});
      }
    });
    document.querySelectorAll("[data-quote-del]").forEach(b=>b.onclick=async()=>{
      if(confirm("Delete this quote?")){await api(`/motivation/quotes/${b.dataset.quoteDel}`,{method:"DELETE"});loadPage("motivation");}
    });
    const aList = $("#achievementsList");
    aList.innerHTML = achievements.length ? achievements.map(a => `
      <div class="list-row">
        <div class="row-main">
          <b>${esc(a.title)}</b>
          <small>${esc(a.achieved_at)} ${a.category ? " · "+esc(a.category) : ""}</small>
          ${a.description ? `<div style="margin-top:4px;color:var(--muted);font-size:11px">${esc(a.description)}</div>` : ""}
        </div>
        <div style="display:flex;gap:8px">
          <button class="mini-btn" data-ach-celebrate="${a.id}">${a.is_celebrated ? "✓ Celebrated" : "Celebrate"}</button>
          <button class="mini-btn" data-ach-del="${a.id}">Delete</button>
        </div>
      </div>
    `).join("") : empty("No achievements yet","Add your first personal achievement.");
    document.querySelectorAll("[data-ach-celebrate]").forEach(b=>b.onclick=async()=>{
      const id = Number(b.dataset.achCelebrate);
      const a = achievements.find(x=>x.id===id);
      await api(`/motivation/achievements/${id}`,{method:"PATCH",body:JSON.stringify({is_celebrated:!a.is_celebrated})});
      loadPage("motivation");
    });
    document.querySelectorAll("[data-ach-del]").forEach(b=>b.onclick=async()=>{
      if(confirm("Delete this achievement?")){await api(`/motivation/achievements/${b.dataset.achDel}`,{method:"DELETE"});loadPage("motivation");}
    });
    const hList = $("#motivationHistory");
    hList.innerHTML = history.length ? history.map(h => `
      <div class="list-row">
        <div class="row-main"><b>${esc(h.date)}</b><small>${esc(h.quote_author||"Custom motivation")}</small></div>
        <div class="row-main" style="color:var(--muted);font-size:11px;margin-top:4px">${esc(h.message)}</div>
      </div>
    `).join("") : empty("No history yet","Your daily motivations will appear here.");
    $("#addQuoteBtn").onclick = async() => {
      const text = prompt("Enter your motivational quote:");
      if(!text || !text.trim()) return;
      const author = prompt("Author (optional):");
      const category = prompt("Category (optional, e.g. Focus, Courage, Growth):");
      await api("/motivation/quotes",{method:"POST",body:JSON.stringify({quote_text:text.trim(),author:author||undefined,category:category||undefined,is_custom:true})});
      toast("Quote added.");
      loadPage("motivation");
    };
    $("#addAchievementBtn").onclick = async() => {
      const title = prompt("Achievement title:");
      if(!title || !title.trim()) return;
      const description = prompt("Description (optional):");
      const category = prompt("Category (optional):");
      const achieved_at = prompt("Date achieved (YYYY-MM-DD):", new Date().toISOString().slice(0,10));
      await api("/motivation/achievements",{method:"POST",body:JSON.stringify({title:title.trim(),description:description||undefined,category:category||undefined,achieved_at:achieved_at||new Date().toISOString().slice(0,10)})});
      toast("Achievement added.");
      loadPage("motivation");
    };
  }catch(e){
    $("#pageContent").innerHTML = heading("Unable to load motivation","Please try again.")+`<div class="card">${esc(e.message)}</div>`;
  }
}

async function loadMemoryPage(){
  try{
    const settings = await api("/ai/memory/settings");
    const memories = await api("/ai/memory");
    $("#memEnabled").checked = settings.memory_enabled;
    $("#memSensitive").checked = settings.require_sensitive_consent;
    $("#memMax").value = settings.max_memories;
    $("#memorySettingsForm").onsubmit = async e => {
      e.preventDefault();
      try{
        const parsedMax = parseInt($("#memMax")?.value, 10);
        await api("/ai/memory/settings",{method:"PATCH",body:JSON.stringify({
          memory_enabled:$("#memEnabled").checked,
          require_sensitive_consent:$("#memSensitive").checked,
          max_memories: Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : 1000,
        })});
        const s2 = await api("/ai/memory/settings");
        toast("AI memory settings saved.");
      }catch(err){toast(err.message);}
    };
    $("#memoriesList").innerHTML = memories.length ? memories.map(m => `
      <div class="list-row" style="padding:10px 0;border:1px solid var(--line);border-radius:8px">
        <div class="row-main">
          <b style="color:var(--accent)">${esc(m.category||"Memory")}</b>
          <small style="color:var(--muted)">${esc(m.source||"AI")} · ${new Date(m.created_at||"").toLocaleDateString()}</small>
          <div style="margin-top:6px">${esc(m.content)}</div>
          ${m.is_sensitive ? `<span class="tag red" style="font-size:10px">SENSITIVE</span>` : ""}
        </div>
        <div style="display:flex;gap:8px">
          <button class="mini-btn" data-mem-edit="${m.id}">Edit</button>
          <button class="mini-btn" data-mem-del="${m.id}">Delete</button>
        </div>
      </div>
    `).join("") : empty("No memories yet","Add your first memory.");
    document.querySelectorAll("[data-mem-edit]").forEach(b=>b.onclick=()=>{
      const id=Number(b.dataset.memEdit);const m=memories.find(x=>x.id===id);
      const content=prompt("Edit memory content:",m.content);
      if(content!==null){
        api(`/ai/memory/${id}`,{method:"PATCH",body:JSON.stringify({content})}).then(()=>{loadPage("memory");});
      }
    });
    document.querySelectorAll("[data-mem-del]").forEach(b=>b.onclick=async()=>{
      if(confirm("Delete this memory?")){await api(`/ai/memory/${b.dataset.memDel}`,{method:"DELETE"});loadPage("memory");}
    });
    $("#addMemoryBtn").onclick=async()=>{
      const content=prompt("What should the AI remember?");
      if(!content||!content.trim())return;
      const category=prompt("Category (e.g. Preferences, Projects, Progress):");
      const is_sensitive=confirm("Is this sensitive information? (requires explicit authorization)");
      await api("/ai/memory",{method:"POST",body:JSON.stringify({content:content.trim(),category:category||undefined,is_sensitive})});
      toast("Memory saved.");
      loadPage("memory");
    };
    $("#clearMemoriesBtn").onclick=async()=>{
      if(confirm("Clear ALL AI memories? This cannot be undone.")){
        await api("/ai/memory/clear",{method:"POST"});
        toast("All memories cleared.");
        loadPage("memory");
      }
    };
    $("#memSearch").oninput=async()=>{
      const q=$("#memSearch").value.trim();
      if(!q){$("#memSearchResults").innerHTML="";return;}
      try{
        const res=await api(`/ai/memory/search?q=${encodeURIComponent(q)}`);
        $("#memSearchResults").innerHTML = res.length ? res.map(m => `
          <div class="list-row" style="padding:10px 0"><div class="row-main"><b>${esc(m.category||"Memory")}</b><div style="margin-top:4px">${esc(m.content)}</div></div></div>
        `).join("") : empty("No matching memories");
      }catch(err){$("#memSearchResults").textContent=err.message;}
    };
  }catch(e){$("#pageContent").innerHTML=heading("Unable to load AI memory","Please try again.")+`<div class="card">${esc(e.message)}</div>`;}
}

async function loadBackupPage(){
  try{
    const records = await api("/backup/records");
    const schedule = await api("/backup/schedule");
    $("#backupStatus").textContent = `Schedule: ${schedule.schedule_type} · ${schedule.is_active ? "Active" : "Inactive"}`;
    $("#backupList").innerHTML = records.length ? records.map(r => `
      <div class="list-row" style="padding:10px 0;border:1px solid var(--line);border-radius:8px">
        <div class="row-main">
          <b>${esc(r.backup_type)}</b>
          <span class="tag ${r.status==="completed"?"green":"red"}">${esc(r.status)}</span>
          <small>${esc(r.started_at?.slice(0,16)||"")} · ${r.record_count} records${r.size?" · "+(r.size/1024).toFixed(1)+" KB":""}</small>
          ${r.error_message ? `<div style="margin-top:4px;color:var(--danger);font-size:11px">${esc(r.error_message)}</div>` : ""}
          ${r.verification_status ? `<div style="margin-top:2px;color:var(--muted);font-size:11px">Verification: ${esc(r.verification_status)}</div>` : ""}
        </div>
        <div style="display:flex;gap:8px">
          <button class="mini-btn" data-bk-del="${r.id}">Delete</button>
        </div>
      </div>
    `).join("") : empty("No backups yet","Create your first backup.");
    document.querySelectorAll("[data-bk-del]").forEach(b=>b.onclick=async()=>{
      if(confirm("Delete this backup?")){await api(`/backup/records/${b.dataset.bkDel}`,{method:"DELETE"});loadPage("backup");}
    });
    $("#createBackupBtn").onclick=async()=>{
      try{
        await api("/backup/create",{method:"POST",body:JSON.stringify({backup_type:"manual"})});
        toast("Backup created.");
        loadPage("backup");
      }catch(err){toast(err.message);}
    };
    $("#backupScheduleBtn").onclick=async()=>{
      const type=prompt("Schedule type (manual/daily/weekly):",schedule.schedule_type);
      if(!type)return;
      const active=confirm("Enable automatic backups?");
      await api("/backup/schedule",{method:"PATCH",body:JSON.stringify({schedule_type:type,is_active:active})});
      toast("Schedule updated.");
      loadPage("backup");
    };
    $("#restoreBackupBtn").onclick=async()=>{
      const target=prompt("Enter backup ID to restore:");
      if(!target)return;
      if(!confirm("WARNING: This will overwrite current data. A recovery point will be created first. Continue?"))return;
      try{
        await api(`/backup/restore/${target}`,{method:"POST",body:JSON.stringify({confirm:true})});
        toast("Backup restored. A recovery point was created.");
        loadPage("backup");
      }catch(err){toast(err.message);}
    };
  }catch(e){$("#pageContent").innerHTML=heading("Unable to load backup","Please try again.")+`<div class="card">${esc(e.message)}</div>`;}
}

async function loadGlobalSearchPage(q){
  try{
    const res=await api(`/search/global?q=${encodeURIComponent(q)}`);
    $("#globalSearchResults").innerHTML = `
      <div style="margin-bottom:12px"><b>${res.total}</b> result${res.total!==1?"s":""} for "<span style="color:var(--accent)">${esc(q)}</span>"</div>
      ${res.results.length ? res.results.map(r => `
        <div class="list-row" style="padding:10px 0;border-bottom:1px solid var(--line)">
          <div class="row-main">
            <b style="color:var(--accent)">[${r.category}]</b> ${esc(r.title||"Untitled")}
            ${r.description ? `<div style="margin-top:4px;color:var(--muted);font-size:12px">${esc(r.description)}</div>` : ""}
            ${r.preview ? `<div style="margin-top:4px;color:var(--muted);font-size:11px">${esc(r.preview)}</div>` : ""}
            ${r.is_sensitive ? `<span class="tag red" style="font-size:10px">SENSITIVE</span>` : ""}
          </div>
        </div>
      `).join("") : empty("No matches","Try another search term.")}
    `;
  }catch(e){$("#globalSearchResults").textContent=e.message;}
}

function fileManagerPageHTML(){
  return `<div class="card">
    <div class="card-head"><h3>File Manager</h3></div>
    <div style="display:flex;gap:10px;margin-bottom:14px">
      <button class="btn primary" id="addFolderBtn">＋ New folder</button>
      <div style="flex:1"><input type="text" id="fileSearch" placeholder="Search files…"></div>
    </div>
    <div class="search-bar" id="folderBar" style="margin-bottom:14px"></div>
    <form id="uploadForm" style="margin-bottom:14px;border:1px dashed var(--line);padding:16px;border-radius:8px;background:var(--surface)">
      <label style="display:flex;align-items:center;gap:10px">Select a file<input type="file" id="uploadFile" required style="flex:1"></label>
      <label style="margin-left:auto"><input type="text" id="fileCategory" placeholder="Category (optional)" style="padding:4px 8px"></label>
      <button class="btn primary" style="margin-top:10px">Upload file</button>
    </form>
    <div id="storageSummary" class="muted" style="font-size:12px;margin-bottom:10px"></div>
    <div id="fileList">Loading files…</div>
  </div>`;
}

async function loadFileManagerPage(){
  try{
    const folders = await api("/files/folders");
    const files = await api("/files");
    const summary = await api("/files/storage-summary");
    $("#folderBar").innerHTML = folders.length ? folders.map(f => `
      <button class="tag" style="cursor:pointer" data-folder="${f.id}">${esc(f.name)}</button>
    `).join("") : empty("No folders yet","Create a folder to organise your files.");
    document.querySelectorAll("[data-folder]").forEach(b=>b.onclick=async()=>{
      const fid=Number(b.dataset.folder);
      const fs = await api(`/files?folder_id=${fid}`);
      renderFiles(fs);
    });
    $("#addFolderBtn").onclick=async()=>{
      const name=prompt("Folder name:");
      if(!name||!name.trim())return;
      await api("/files/folders",{method:"POST",body:JSON.stringify({name:name.trim()})});
      toast("Folder created.");
      loadPage("files");
    };
    renderFiles(files);
    $("#storageSummary").textContent = `Storage: ${(summary.total_bytes/1024/1024).toFixed(2)} MB / ${(summary.limit_bytes/1024/1024).toFixed(0)} MB (${summary.used_percent}%) · ${summary.file_count} files`;
    $("#fileSearch").oninput=async()=>{
      const q=$("#fileSearch").value.trim();
      if(!q){renderFiles(files);return;}
      try{
        const res=await api(`/files/search?q=${encodeURIComponent(q)}`);
        renderFiles(res);
      }catch(err){toast(err.message);}
    };
       $("#uploadForm").onsubmit = async e => {
      e.preventDefault();
      const fileInput = $("#uploadFile");
      if (!fileInput || !fileInput.files.length) {
        toast("Please select a file first.");
        return;
      }
      const fd = new FormData();
      fd.append("file", fileInput.files[0]);
      const cat = ($("#fileCategory")?.value || "").trim();
      if (cat) fd.append("category", cat);
      try {
        await api("/files", { method: "POST", body: fd });
        toast("File uploaded.");
        loadPage("files");
      } catch (err) {
        toast(err.message);
      }
    };

  }catch(e){$("#pageContent").innerHTML=heading("Unable to load file manager","Please try again.")+`<div class="card">${esc(e.message)}</div>`;}
}

async function downloadFile(fileId, filename = "download") {
  try {
    const res = await fetch(`${API}/files/${fileId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    toast(err.message);
  }
}

function renderFiles(files){
  $("#fileList").innerHTML = files.length ? files.map(f => `
    <div class="list-row" style="padding:10px 0;border:1px solid var(--line);border-radius:8px">
      <div class="row-main">
        <b>${esc(f.filename)}</b><small>${(f.size/1024).toFixed(1)} KB · ${new Date(f.created_at||"").toLocaleDateString()}</small>
        ${f.category ? `<span class="tag" style="font-size:10px;margin-left:6px">${esc(f.category)}</span>` : ""}
        ${f.description ? `<div style="margin-top:4px;color:var(--muted);font-size:11px">${esc(f.description)}</div>` : ""}
      </div>
      <div style="display:flex;gap:8px">
        <button class="text-btn" data-file-dl="${f.id}">Download</button>
        <button class="mini-btn" data-file-rename="${f.id}">Rename</button>
        <button class="mini-btn" data-file-del="${f.id}">Delete</button>
      </div>
    </div>
  `).join("") : empty("No files","Upload your first file.");
  document.querySelectorAll("[data-file-dl]").forEach(b=>b.onclick=()=>{
    const id=Number(b.dataset.fileDl);
    const f=files.find(x=>x.id===id);
    downloadFile(id, f?.filename || "download");
  });
  document.querySelectorAll("[data-file-del]").forEach(b=>b.onclick=async()=>{
    if(confirm("Delete this file?")){await api(`/files/${b.dataset.fileDel}`,{method:"DELETE"});loadPage("files");}
  });
  document.querySelectorAll("[data-file-rename]").forEach(b=>b.onclick=()=>{
    const id=Number(b.dataset.fileRename);const f=files.find(x=>x.id===id);
    const name=prompt("New filename:",f.filename);
    if(name&&name.trim()){
      api(`/files/${id}`,{method:"PATCH",body:JSON.stringify({filename:name.trim(),description:f.description,category:f.category})}).then(()=>{loadPage("files");});
    }
  });
}


function backupPageHTML(){
  return `<div class="card">
    <div class="card-head"><h3>Backup &amp; Restore</h3></div>
    <div style="display:flex;gap:10px;margin-bottom:14px">
      <button class="btn primary" id="createBackupBtn">＋ Create backup</button>
      <button class="btn ghost" id="backupScheduleBtn">Schedule</button>
    </div>
    <div id="backupStatus" class="muted" style="margin-bottom:14px"></div>
    <div id="backupList">Loading backups…</div>
    <div style="margin-top:18px;padding-top:18px;border-top:1px solid var(--line)">
      <h3 style="font-size:14px;margin-bottom:8px">Restore from backup</h3>
      <p class="muted" style="margin-bottom:10px">Restoring will overwrite current data. A recovery point is created before any restore.</p>
      <button class="btn ghost" id="restoreBackupBtn">Choose backup to restore</button>
      <div id="restoreConfirm" style="margin-top:10px"></div>
    </div>
  </div>`;
}

const closeItemDialog = () => {
  const dlg = $("#itemDialog");
  if (dlg?.open) dlg.close();
};

$("#itemDialogClose")?.addEventListener("click", closeItemDialog);
$("#itemDialogCancel")?.addEventListener("click", closeItemDialog);

$("#itemDialog")?.addEventListener("click", event => {
  if (event.target === $("#itemDialog")) closeItemDialog();
});


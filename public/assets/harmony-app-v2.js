'use strict';
const $ = id => document.getElementById(id);
function safeParseStorage(key,fallback){
  try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}
  catch(err){console.warn('ข้อมูล Cache เสียหาย:',key,err);return fallback}
}
function escapeHtml(value=''){
  return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));
}
function inlineJsString(value=''){
  return JSON.stringify(String(value)).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
}
function newId(){
  // Production runs on HTTPS, where crypto.randomUUID() is available.
  // Call the browser API directly; calling globalThis.newId() would recurse forever.
  try{
    if(typeof globalThis.crypto?.randomUUID==='function')return globalThis.crypto.randomUUID();
  }catch(err){console.warn('crypto.randomUUID ใช้งานไม่ได้ จะใช้ UUID fallback',err)}
  const bytes=new Uint8Array(16);
  if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(bytes);
  else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=[...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
function getDialog(id){
  const dialog=$(id);
  if(!dialog)throw new Error(`ไม่พบหน้าต่าง ${id}`);
  return dialog;
}
function openDialogById(id){
  const dialog=getDialog(id);
  if(typeof dialog.showModal==='function'){
    if(!dialog.open)dialog.showModal();
  }else{
    dialog.setAttribute('open','');
  }
  return dialog;
}
function closeDialogById(id){
  const dialog=$(id);
  if(!dialog)return;
  if(typeof dialog.close==='function'&&dialog.open)dialog.close();
  else dialog.removeAttribute('open');
}

function stableCategoryId(prefix,name){
  let hash=2166136261;
  const source=`${prefix}:${String(name||'').trim().toLowerCase()}`;
  for(let i=0;i<source.length;i++){hash^=source.charCodeAt(i);hash=Math.imul(hash,16777619)}
  return `${prefix}-${(hash>>>0).toString(36)}`;
}
function categoryNode(name,icon='🏷️',children=[]){
  return {id:stableCategoryId('cat',name),name,icon,children:children.map(sub=>{
    if(typeof sub==='string')return {id:stableCategoryId(`sub-${name}`,sub),name:sub,children:[]};
    const subName=sub.name||'อื่น ๆ';
    return {
      id:sub.id||stableCategoryId(`sub-${name}`,subName),
      name:subName,
      children:(sub.children||[]).map(detail=>({
        id:typeof detail==='string'?stableCategoryId(`detail-${name}-${subName}`,detail):(detail.id||stableCategoryId(`detail-${name}-${subName}`,detail.name)),
        name:typeof detail==='string'?detail:detail.name
      }))
    };
  })};
}
function defaultCategoryCatalog(){
  return [
    categoryNode('อาหาร','🍽️',[
      {name:'ร้านอาหาร',children:['อาหารไทย','อาหารญี่ปุ่น','อาหารเกาหลี','ปิ้งย่าง','บุฟเฟต์','ฟาสต์ฟู้ด','อาหารตามสั่ง']},
      {name:'ซื้อวัตถุดิบ',children:['ของสด','ของแห้ง','เครื่องปรุง','ขนมและของทานเล่น']},
      {name:'เดลิเวอรี',children:['GrabFood','LINE MAN','foodpanda','อื่น ๆ']}
    ]),
    categoryNode('เครื่องดื่ม','☕',[
      {name:'คาเฟ่',children:['กาแฟ','ชา','โกโก้','เบเกอรี']},
      {name:'เครื่องดื่มทั่วไป',children:['น้ำดื่ม','น้ำอัดลม','น้ำผลไม้','เครื่องดื่มชูกำลัง']}
    ]),
    categoryNode('ของใช้ในบ้าน','🛒',[
      {name:'ของใช้ประจำวัน',children:['กระดาษและทิชชู','ของใช้ในห้องน้ำ','ของใช้ในครัว']},
      {name:'ทำความสะอาด',children:['น้ำยาทำความสะอาด','อุปกรณ์ทำความสะอาด']},
      {name:'เครื่องใช้ในบ้าน',children:['เฟอร์นิเจอร์','เครื่องใช้ไฟฟ้า','ของตกแต่ง']}
    ]),
    categoryNode('ค่าน้ำค่าไฟ','💡',[
      {name:'สาธารณูปโภค',children:['ค่าไฟ','ค่าน้ำ','ค่าแก๊ส']},
      {name:'สื่อสาร',children:['อินเทอร์เน็ตบ้าน','โทรศัพท์มือถือ','บริการออนไลน์']}
    ]),
    categoryNode('เดินทาง','🚌',[
      {name:'ขนส่งสาธารณะ',children:['รถไฟฟ้า','รถเมล์','รถไฟ','เรือ']},
      {name:'รถรับจ้าง',children:['แท็กซี่','Grab','Bolt']},
      {name:'การเดินทางไกล',children:['ตั๋วเครื่องบิน','รถทัวร์','รถเช่า']}
    ]),
    categoryNode('รถยนต์','🚗',[
      {name:'เชื้อเพลิง',children:['ดีเซล','เบนซิน','แก๊ส','ชาร์จรถไฟฟ้า']},
      {name:'ค่าทางและที่จอด',children:['ค่าทางด่วน','ค่าจอดรถ']},
      {name:'ซ่อมบำรุง',children:['เช็กระยะ','น้ำมันเครื่อง','ยาง','แบตเตอรี่','อะไหล่','ล้างรถ']},
      {name:'เอกสารและประกัน',children:['ประกันรถ','พ.ร.บ.','ภาษีรถ','ค่าปรับ']}
    ]),
    categoryNode('ที่อยู่อาศัย','🏠',[
      {name:'ค่าที่อยู่',children:['ค่าเช่า','ผ่อนบ้าน','ค่าส่วนกลาง']},
      {name:'ซ่อมและปรับปรุง',children:['ซ่อมบ้าน','ต่อเติม','อุปกรณ์ช่าง']}
    ]),
    categoryNode('สุขภาพ','🏥',[
      {name:'การรักษา',children:['พบแพทย์','ทันตกรรม','กายภาพบำบัด']},
      {name:'ยาและเวชภัณฑ์',children:['ยา','วิตามิน','อุปกรณ์การแพทย์']},
      {name:'สุขภาพเชิงป้องกัน',children:['ตรวจสุขภาพ','วัคซีน','ประกันสุขภาพ']}
    ]),
    categoryNode('ท่องเที่ยว','✈️',[
      {name:'ที่พัก',children:['โรงแรม','รีสอร์ต','โฮมสเตย์']},
      {name:'กิจกรรม',children:['ค่าเข้าชม','ทัวร์','กิจกรรมผจญภัย']},
      {name:'ค่าใช้จ่ายทริป',children:['อาหารทริป','การเดินทางในทริป','ของฝาก']}
    ]),
    categoryNode('ช้อปปิ้ง','🛍️',[
      {name:'ของใช้ส่วนตัว',children:['เสื้อผ้า','รองเท้า','กระเป๋า','เครื่องสำอาง']},
      {name:'อุปกรณ์ไอที',children:['คอมพิวเตอร์','โทรศัพท์','อุปกรณ์เสริม']},
      {name:'ของขวัญ',children:['ของขวัญครอบครัว','ของขวัญเพื่อน','ของขวัญลูกค้า']}
    ]),
    categoryNode('บันเทิง','🎮',[
      {name:'สมาชิกและสตรีมมิ่ง',children:['Netflix','YouTube','Spotify','บริการอื่น ๆ']},
      {name:'กิจกรรมบันเทิง',children:['ภาพยนตร์','คอนเสิร์ต','เกม','งานอดิเรก']}
    ]),
    categoryNode('การศึกษา','📚',[
      {name:'ค่าเรียน',children:['คอร์สออนไลน์','ค่าอบรม','ค่าเทอม']},
      {name:'สื่อการเรียน',children:['หนังสือ','ซอฟต์แวร์','อุปกรณ์การเรียน']}
    ]),
    categoryNode('ธุรกิจและงาน','💼',[
      {name:'สำนักงาน',children:['อุปกรณ์สำนักงาน','ซอฟต์แวร์','ค่าบริการรายเดือน']},
      {name:'ลูกค้าและการตลาด',children:['เลี้ยงลูกค้า','โฆษณา','ของสมนาคุณ']},
      {name:'ค่าธรรมเนียม',children:['ธนาคาร','ภาครัฐ','ขนส่ง']}
    ]),
    categoryNode('รายได้','💰',[
      {name:'รายได้ประจำ',children:['เงินเดือน','ค่าจ้าง','โบนัส']},
      {name:'รายได้อื่น',children:['รายได้เสริม','ดอกเบี้ย','เงินปันผล','เงินคืน']}
    ]),
    categoryNode('อื่น ๆ','🏷️',[
      {name:'ไม่ระบุ',children:['ทั่วไป']}
    ])
  ];
}
function normalizeCategoryCatalog(raw,legacy=[]){
  const source=Array.isArray(raw)&&raw.length?raw:defaultCategoryCatalog();
  const normalizeNode=(node,level=0,parent='root')=>{
    if(typeof node==='string')return {id:stableCategoryId(`${level}-${parent}`,node),name:node,icon:level===0?'🏷️':undefined,children:[]};
    const name=String(node?.name||'').trim();
    if(!name)return null;
    return {
      id:node.id||stableCategoryId(`${level}-${parent}`,name),
      name,
      ...(level===0?{icon:node.icon||'🏷️'}:{}),
      children:(Array.isArray(node.children)?node.children:[]).map(child=>normalizeNode(child,level+1,`${parent}-${name}`)).filter(Boolean)
    };
  };
  const catalog=source.map(node=>normalizeNode(node)).filter(Boolean);
  (Array.isArray(legacy)?legacy:[]).forEach(name=>{
    if(name&&!catalog.some(node=>node.name===name))catalog.push(categoryNode(name,'🏷️',[]));
  });
  if(!catalog.some(node=>node.name==='อื่น ๆ'))catalog.push(categoryNode('อื่น ๆ','🏷️',[{name:'ไม่ระบุ',children:['ทั่วไป']}]));
  return catalog;
}
function parseTagInput(value){
  const seen=new Set();
  return String(value||'').split(/[,#\n]/).map(tag=>tag.trim()).filter(Boolean).filter(tag=>{
    const key=tag.toLocaleLowerCase('th-TH');
    if(seen.has(key))return false;
    seen.add(key);return true;
  }).slice(0,12);
}
function categoryPathLabel(path){
  return (Array.isArray(path)?path:[]).filter(Boolean).join(' › ');
}
function categoryPathValue(path){
  return encodeURIComponent(JSON.stringify((Array.isArray(path)?path:[]).filter(Boolean)));
}
function parseCategoryPathValue(value){
  try{
    const parsed=JSON.parse(decodeURIComponent(String(value||'')));
    return Array.isArray(parsed)?parsed.filter(Boolean):[];
  }catch{return value?[String(value)]:[]}
}
function flattenedCategoryPaths(){
  const rows=[];
  categoryCatalog.forEach(main=>{
    rows.push([main.name]);
    (main.children||[]).forEach(sub=>{
      rows.push([main.name,sub.name]);
      (sub.children||[]).forEach(detail=>rows.push([main.name,sub.name,detail.name]));
    });
  });
  return rows;
}
function detailedCategoryOptions(selectedPath=[]){
  const selected=categoryPathLabel(selectedPath);
  return flattenedCategoryPaths().map(path=>{
    const label=path.length===1?path[0]:`${'— '.repeat(path.length-1)}${path[path.length-1]}`;
    return `<option value="${categoryPathValue(path)}" ${categoryPathLabel(path)===selected?'selected':''}>${escapeHtml(label)}</option>`;
  }).join('');
}
function matchesCategoryPath(entry,path){
  const target=Array.isArray(path)&&path.length?path:[entry?.category].filter(Boolean);
  const actual=entryCategoryPath(entry);
  return target.every((part,index)=>actual[index]===part);
}
function entryCategoryPath(entry){
  if(Array.isArray(entry?.categoryPath)&&entry.categoryPath.length)return entry.categoryPath.filter(Boolean);
  return [entry?.category,entry?.subcategory,entry?.detailCategory].filter(Boolean);
}
function entryCategoryLabel(entry){
  return categoryPathLabel(entryCategoryPath(entry))||entry?.category||'ไม่ระบุ';
}
function normalizeMerchantKey(value){
  return String(value||'').trim().toLocaleLowerCase('th-TH').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim();
}

const appLifecycle={booting:false,ready:false,redirecting:false,bootAttempts:0,lastError:null};
let entries = safeParseStorage('home-expense-entries',[]);
let imageData = [];
let splitCounter = 0;

let currentPeriod = 'month';
const initialParams = new URLSearchParams(location.search);
const urlUser = initialParams.get('user');
let projectDeepLinkOpened=false;
function handleProjectDeepLink(){
  const projectId=initialParams.get('project');if(!projectId||projectDeepLinkOpened)return false;
  if(!projects.some(p=>p.id===projectId))return false;
  projectDeepLinkOpened=true;openProject(projectId);
  const tab=initialParams.get('tab');if(tab)selectProjectTab(tab==='balances'?'settlements':tab);
  return true;
}
let activeUser = urlUser || sessionStorage.getItem('home-expense-user') || localStorage.getItem('home-expense-user') || '';

let appSettings = safeParseStorage('home-expense-settings',{});
let profiles = safeParseStorage('home-expense-profiles',{
  Toey:{name:'Toey',photo:''},
  Perla:{name:'Perla',photo:''}
});
let categories = safeParseStorage('home-expense-categories',["อาหาร","ของใช้ในบ้าน","ค่าน้ำค่าไฟ","เดินทาง","รถยนต์","ที่อยู่อาศัย","สุขภาพ","ท่องเที่ยว","รายได้","อื่น ๆ"]);
let categoryCatalog = normalizeCategoryCatalog(safeParseStorage('home-expense-category-catalog',null),categories);
let tagLibrary = safeParseStorage('home-expense-tag-library',[]);
let merchantCategoryMemory = safeParseStorage('home-expense-merchant-category-memory',{});
let pendingMerchantSuggestions={};
categories=categoryCatalog.map(node=>node.name);

let budgets = safeParseStorage('home-expense-budgets',[]);
let recurringItems = safeParseStorage('home-expense-recurring',[]);
let creditCards = safeParseStorage('home-expense-cards',[]);

let projects = safeParseStorage('home-expense-projects',[]);
let tripProposalFilter='all';
let tripProposalImagesData=[];
let projectSettlementDialogContext={fromId:'',toId:'',limit:0};
let calendarItems = safeParseStorage('home-expense-calendar',[]);
let appNotifications = safeParseStorage('home-expense-notifications',[]);
let calendarViewDate=new Date();let selectedCalendarDate=today();let calendarFilter='all';
let currentProjectId = null;
let projectExpenseImagesData = [];
let cloudReady=false;
let cloudSaveTimer=null;
let cloudSaving=false;
let cloudVersion=null;
let cloudBaseline=null;
let cloudDirty=false;
let cloudEditCount=0;
let cloudSaveAgain=false;
const cloudDataKeys=[
  'home-expense-entries','home-expense-settings','home-expense-profiles','home-expense-categories',
  'home-expense-budgets','home-expense-recurring','home-expense-cards','home-expense-projects','home-expense-calendar','home-expense-notifications',
  'home-expense-category-catalog','home-expense-tag-library','home-expense-merchant-category-memory'
];

function setBootState(title,message,{error=false,showActions=false}={}){
  const overlay=$('appBoot');
  if(!overlay)return;
  overlay.classList.toggle('error',error);
  overlay.classList.remove('hidden');
  $('appBootTitle').textContent=title||'Harmony Haven';
  $('appBootMessage').textContent=message||'';
  $('appBootActions').classList.toggle('hidden',!showActions);
}
function finishBoot(){
  appLifecycle.ready=true;appLifecycle.booting=false;
  document.body.classList.remove('app-loading');
  $('appBoot')?.classList.add('hidden');
}
function reportRuntimeError(message,error){
  console.error(message,error||'');
  let el=$('runtimeBanner');
  if(!el){el=document.createElement('div');el.id='runtimeBanner';el.className='runtime-banner';document.body.appendChild(el)}
  el.textContent=message;
  clearTimeout(reportRuntimeError.timer);
  reportRuntimeError.timer=setTimeout(()=>el.remove(),7000);
}
function redirectToLogin(reason='กรุณาเข้าสู่ระบบใหม่'){
  if(appLifecycle.redirecting)return;
  appLifecycle.redirecting=true;
  sessionStorage.removeItem('home-expense-user');
  setBootState('ต้องเข้าสู่ระบบ',reason,{error:true,showActions:true});
}
function persistActiveUser(name){
  if(!name)return;
  activeUser=name;
  sessionStorage.setItem('home-expense-user',name);
  if(appSettings.rememberUser!==false)localStorage.setItem('home-expense-user',name);
}
async function fetchJsonWithTimeout(url,options={},timeoutMs=15000){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const res=await fetch(url,{...options,signal:controller.signal});
    let data={};
    try{data=await res.json()}catch{data={}}
    return {res,data};
  }finally{clearTimeout(timer)}
}
const CLOUD_CACHE_DB='harmony-haven-cache';
const CLOUD_CACHE_STORE='state';
const CLOUD_CACHE_KEY='latest';
function openCloudCacheDb(){
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window))return resolve(null);
    const req=indexedDB.open(CLOUD_CACHE_DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(CLOUD_CACHE_STORE))req.result.createObjectStore(CLOUD_CACHE_STORE)};
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function readCloudCache(){
  try{
    const db=await openCloudCacheDb(); if(!db)return null;
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(CLOUD_CACHE_STORE,'readonly');
      const req=tx.objectStore(CLOUD_CACHE_STORE).get(CLOUD_CACHE_KEY);
      req.onsuccess=()=>resolve(req.result||null); req.onerror=()=>reject(req.error);
    });
  }catch(err){console.warn('อ่าน Cloud cache ไม่สำเร็จ',err);return null}
}
async function writeCloudCache(state){
  try{
    const db=await openCloudCacheDb(); if(!db)return;
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(CLOUD_CACHE_STORE,'readwrite');
      tx.objectStore(CLOUD_CACHE_STORE).put({state,savedAt:Date.now()},CLOUD_CACHE_KEY);
      tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error);
    });
  }catch(err){console.warn('บันทึก Cloud cache ไม่สำเร็จ',err)}
}
function renderLoadedState(){
  initializeStaticUI();refreshProfilesUI();refreshCategories();applyDashboardSettings();renderAll();
}
function cloudStateSnapshot(){
  return {schemaVersion:3,entries,appSettings,profiles,categories,categoryCatalog,tagLibrary,merchantCategoryMemory,budgets,recurringItems,creditCards,projects,calendarItems,appNotifications};
}
function setCloudStatus(text,type=''){
  const el=$('cloudSyncStatus');if(!el)return;
  el.textContent=text;el.className='cloud-sync-status '+type;
}
function applyCloudState(state={}){
  entries=Array.isArray(state.entries)?state.entries:[];
  appSettings=state.appSettings&&typeof state.appSettings==='object'?state.appSettings:{};
  profiles=state.profiles&&typeof state.profiles==='object'?state.profiles:profiles;
  categories=Array.isArray(state.categories)&&state.categories.length?state.categories:categories;
  categoryCatalog=normalizeCategoryCatalog(state.categoryCatalog,categories);
  categories=categoryCatalog.map(node=>node.name);
  tagLibrary=Array.isArray(state.tagLibrary)?state.tagLibrary:[];
  merchantCategoryMemory=state.merchantCategoryMemory&&typeof state.merchantCategoryMemory==='object'?state.merchantCategoryMemory:{};
  budgets=Array.isArray(state.budgets)?state.budgets:[];
  recurringItems=Array.isArray(state.recurringItems)?state.recurringItems:[];
  creditCards=Array.isArray(state.creditCards)?state.creditCards:[];
  projects=Array.isArray(state.projects)?state.projects:[];
  calendarItems=Array.isArray(state.calendarItems)?state.calendarItems:[];
  appNotifications=Array.isArray(state.appNotifications)?state.appNotifications:[];
}
function clearLegacyCloudData(){cloudDataKeys.forEach(k=>localStorage.removeItem(k));}
async function saveCloudState(){
  if(!cloudReady||!appLifecycle.ready||cloudVersion===null)return false;
  if(cloudSaving){cloudSaveAgain=true;return;}
  const edits=cloudEditCount;
  const localSnapshot=structuredClone(cloudStateSnapshot());
  let snapshot=localSnapshot;
  cloudSaving=true;setCloudStatus('กำลังบันทึก…','syncing');
  let reconciled=false;
  try{
    let version=cloudVersion;
    for(let attempt=0;attempt<3;attempt++){
      const {res,data}=await fetchJsonWithTimeout('/api/cloud/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:snapshot,version})});
      if(res.ok){cloudVersion=data.version;break;}
      if(res.status!==409||!cloudBaseline||attempt===2)throw Object.assign(new Error(data.error||'บันทึกไม่สำเร็จ'),{status:res.status});
      const latest=await fetchJsonWithTimeout('/api/cloud/state',{cache:'no-store'});
      if(!latest.res.ok||!latest.data.exists)throw new Error('โหลดข้อมูลล่าสุดไม่สำเร็จ');
      if(edits!==cloudEditCount){cloudSaveAgain=true;return false;}
      try{snapshot=mergeCloudChanges(cloudBaseline,localSnapshot,latest.data.state)}
      catch{throw Object.assign(new Error('รายการเดียวกันถูกแก้จากอีกเครื่อง กรุณาสำรองงานในเครื่องก่อนโหลดข้อมูลล่าสุด'),{status:409})}
      version=latest.data.version;
      reconciled=true;
    }
    const before=cloudBaseline;
    cloudBaseline=structuredClone(snapshot);
    if(reconciled){
      if(edits===cloudEditCount){
        applyCloudState(snapshot);
      }else{
        try{applyCloudState(mergeCloudChanges(before,cloudStateSnapshot(),snapshot))}
        catch{
          cloudVersion=null;
          throw Object.assign(new Error('มีรายการใหม่ในเครื่องระหว่างซิงก์ กรุณาสำรองงานก่อนโหลดข้อมูลล่าสุด'),{status:409});
        }
      }
      renderAll();
      if(projectById())renderProjectDetail();
    }
    if(edits===cloudEditCount)cloudDirty=false;
    $('cloudConflictHelp').hidden=true;
    clearLegacyCloudData();
    if(!cloudDirty)writeCloudCache(snapshot);
    setCloudStatus(cloudDirty?'รอบันทึก…':'บันทึกบน Cloud แล้ว',cloudDirty?'syncing':'ok');
    return true;
  }catch(err){
    console.error(err);setCloudStatus('Cloud มีปัญหา','error');
    if(err.status===409)$('cloudConflictHelp').hidden=false;
    reportRuntimeError(err.name==='AbortError'?'บันทึก Cloud ใช้เวลานานเกินไป ระบบจะลองใหม่เมื่อมีการเปลี่ยนแปลง':'บันทึก Cloud ไม่สำเร็จ: '+err.message,err);
  }finally{
    cloudSaving=false;
    if(cloudSaveAgain){cloudSaveAgain=false;setTimeout(saveCloudState,400)}
  }
}
function queueCloudSave(){
  if(!cloudReady||!appLifecycle.ready)return;
  cloudDirty=true;cloudEditCount++;
  clearTimeout(cloudSaveTimer);setCloudStatus('รอบันทึก…','syncing');
  cloudSaveTimer=setTimeout(saveCloudState,800);
}
async function bootstrapCloudState(){
  if(appLifecycle.booting)return;
  appLifecycle.booting=true;appLifecycle.bootAttempts+=1;
  setBootState('กำลังเปิด Harmony Haven','กำลังเตรียมข้อมูล…');
  setCloudStatus('กำลังโหลด Cloud…','syncing');
  const legacy=cloudStateSnapshot();
  let cacheRendered=false;
  try{
    tripReimbursements=await import('/assets/trip-reimbursements.mjs?v=2.7.7');
    const cached=await Promise.race([readCloudCache(),new Promise(resolve=>setTimeout(()=>resolve(null),1200))]);
    if(cached?.state){
      applyCloudState(cached.state);
      const cachedProfile=activeUser||Object.keys(profiles||{})[0];
      if(cachedProfile)persistActiveUser(cachedProfile);
      cloudReady=true;renderLoadedState();finishBoot();handleProjectDeepLink();cacheRendered=true;
      setCloudStatus('กำลังตรวจข้อมูลล่าสุด…','syncing');
    }
    const {res,data}=await fetchJsonWithTimeout('/api/cloud/state',{cache:'no-store'},12000);
    if(res.status===401||res.status===403){
      if(!cacheRendered){redirectToLogin(data.error||'เซสชันหมดอายุ');appLifecycle.booting=false;return;}
      setCloudStatus('ใช้งานข้อมูลแคชชั่วคราว','error');appLifecycle.booting=false;return;
    }
    if(!res.ok)throw new Error(data.error||'โหลด Cloud ไม่สำเร็จ');
    cloudVersion=data.version;
    if(data.exists)applyCloudState(data.state||{}); else applyCloudState(legacy);
    const profileName=data.activeProfile?.name||activeUser||Object.keys(profiles||{})[0];
    if(!profileName){if(!cacheRendered){redirectToLogin('ไม่พบโปรไฟล์ที่กำลังใช้งาน');appLifecycle.booting=false;return;}}
    else persistActiveUser(profileName);
    cloudBaseline=structuredClone(cloudStateSnapshot());
    cloudReady=true;clearLegacyCloudData();
    renderLoadedState();
    handleProjectDeepLink();
    writeCloudCache(cloudStateSnapshot());
    setCloudStatus('ข้อมูล Cloud ล่าสุด','ok');
    const page=initialParams.get('page');if(page&&$(page))showPage(page,{updateUrl:false});
    const clean=new URL(location.href);clean.searchParams.delete('user');history.replaceState({},'',clean.pathname+clean.search);
    if(!cacheRendered)finishBoot();
    appLifecycle.booting=false;
    if(!data.exists)queueCloudSave();
  }catch(err){
    appLifecycle.lastError=err;appLifecycle.booting=false;
    const msg=err.name==='AbortError'?'Cloud ตอบสนองช้า ระบบเปิดจากข้อมูลล่าสุดในเครื่องให้ก่อน':err.message;
    setCloudStatus(cacheRendered?'ใช้งานข้อมูลแคชชั่วคราว':'โหลด Cloud ไม่สำเร็จ','error');
    if(cacheRendered){reportRuntimeError(msg,err);return;}
    setBootState('เปิดระบบไม่สำเร็จ',msg,{error:true,showActions:true});
    console.error(err);
  }
}


const supportedCurrencies=[
  ['THB','บาท'],['USD','ดอลลาร์สหรัฐ'],['JPY','เยน'],['EUR','ยูโร'],['GBP','ปอนด์'],
  ['CNY','หยวน'],['HKD','ดอลลาร์ฮ่องกง'],['SGD','ดอลลาร์สิงคโปร์'],['KRW','วอนเกาหลี'],
  ['VND','ดองเวียดนาม'],['MYR','ริงกิต'],['TWD','ดอลลาร์ไต้หวัน'],['AUD','ดอลลาร์ออสเตรเลีย'],['CHF','ฟรังก์สวิส']
];

function entryBaseAmount(entry){
  return Number(entry.baseAmount ?? (Number(entry.amount||0)*Number(entry.exchangeRate||1)));
}

function currencyOptions(selected='THB'){
  return supportedCurrencies.map(([code,name])=>`<option value="${code}" ${code===selected?'selected':''}>${code} ${name}</option>`).join('');
}
function expenseBaseAmount(e){
  return Number(e.baseAmount ?? (Number(e.amount||0)*Number(e.exchangeRate||1)));
}







function profileInitial(name){ return (name||'?').trim().charAt(0).toUpperCase(); }
function defaultAvatar(name){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="100%" height="100%" rx="60" fill="#ff9a2f"/><text x="50%" y="56%" text-anchor="middle" font-family="Arial" font-size="48" font-weight="700" fill="white">${profileInitial(name)}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function refreshProfilesUI(){
  const t=profiles.Toey||{name:'Toey',photo:''}, p=profiles.Perla||{name:'Perla',photo:''};
  $('loginNameToey').textContent=t.name; $('loginNamePerla').textContent=p.name;
  $('loginPhotoToey').src=t.photo||defaultAvatar(t.name); $('loginPhotoPerla').src=p.photo||defaultAvatar(p.name);
  $('profileNameToey').value=t.name; $('profileNamePerla').value=p.name;
  $('profilePhotoToey').src=t.photo||defaultAvatar(t.name); $('profilePhotoPerla').src=p.photo||defaultAvatar(p.name);
  $('currentUser').innerHTML=`<option value="Toey">${t.name}</option><option value="Perla">${p.name}</option>`;
  $('payer').innerHTML=`<option value="Toey">${t.name}</option><option value="Perla">${p.name}</option>`;
  ['recurringPayer','cardOwner'].forEach(id=>{ if($(id)) $(id).innerHTML=`<option value="Toey">${t.name}</option><option value="Perla">${p.name}</option>`; });
  if(activeUser){
    $('currentUser').value=activeUser;
    $('activeUserName').textContent=profiles[activeUser]?.name||activeUser;
    $('payer').value=activeUser;
  }
}
function categoryMainById(id){return categoryCatalog.find(node=>node.id===id)}
function categorySubById(main,id){return main?.children?.find(node=>node.id===id)}
function selectedCategoryPath(prefix){
  const main=categoryMainById($(`${prefix}CategoryMain`)?.value);
  const sub=categorySubById(main,$(`${prefix}CategorySub`)?.value);
  const detail=sub?.children?.find(node=>node.id===$(`${prefix}CategoryDetail`)?.value);
  return [main?.name,sub?.name,detail?.name].filter(Boolean);
}
function refreshCategoryPathPreview(prefix){
  const preview=$(`${prefix}CategoryPathPreview`);
  if(preview)preview.textContent=categoryPathLabel(selectedCategoryPath(prefix))||'ยังไม่ได้เลือกหมวดหมู่';
}
function populateCategoryPicker(prefix,path=[]){
  const mainEl=$(`${prefix}CategoryMain`),subEl=$(`${prefix}CategorySub`),detailEl=$(`${prefix}CategoryDetail`);
  if(!mainEl||!subEl||!detailEl)return;
  const wanted=Array.isArray(path)?path:[];
  const previous=selectedCategoryPath(prefix);
  const target=wanted.length?wanted:previous;
  mainEl.innerHTML=categoryCatalog.map(node=>`<option value="${node.id}">${escapeHtml(node.icon||'🏷️')} ${escapeHtml(node.name)}</option>`).join('');
  let main=categoryCatalog.find(node=>node.name===target[0])||categoryMainById(mainEl.value)||categoryCatalog[0];
  if(main)mainEl.value=main.id;
  subEl.innerHTML='<option value="">ไม่ระบุหมวดย่อย</option>'+(main?.children||[]).map(node=>`<option value="${node.id}">${escapeHtml(node.name)}</option>`).join('');
  let sub=(main?.children||[]).find(node=>node.name===target[1])||categorySubById(main,subEl.value);
  subEl.value=sub?.id||'';
  detailEl.innerHTML='<option value="">ไม่ระบุรายละเอียด</option>'+(sub?.children||[]).map(node=>`<option value="${node.id}">${escapeHtml(node.name)}</option>`).join('');
  const detail=(sub?.children||[]).find(node=>node.name===target[2]);
  detailEl.value=detail?.id||'';
  subEl.disabled=!(main?.children||[]).length;
  detailEl.disabled=!(sub?.children||[]).length;
  refreshCategoryPathPreview(prefix);
}
function setCategoryPath(prefix,path=[]){populateCategoryPicker(prefix,path)}
const boundCategoryPickers=new Set();
function bindCategoryPicker(prefix){
  if(boundCategoryPickers.has(prefix))return;
  const mainEl=$(`${prefix}CategoryMain`),subEl=$(`${prefix}CategorySub`),detailEl=$(`${prefix}CategoryDetail`);
  if(!mainEl||!subEl||!detailEl)return;
  mainEl.addEventListener('change',()=>populateCategoryPicker(prefix,[categoryMainById(mainEl.value)?.name]));
  subEl.addEventListener('change',()=>{
    const main=categoryMainById(mainEl.value),sub=categorySubById(main,subEl.value);
    populateCategoryPicker(prefix,[main?.name,sub?.name]);
  });
  detailEl.addEventListener('change',()=>refreshCategoryPathPreview(prefix));
  boundCategoryPickers.add(prefix);
}
function syncFlatCategories(){
  categories=categoryCatalog.map(node=>node.name);
  if(!categories.length){categoryCatalog=defaultCategoryCatalog();categories=categoryCatalog.map(node=>node.name)}
}
function refreshTagLibrary(){
  const options=tagLibrary.map(tag=>`<option value="${escapeHtml(tag)}"></option>`).join('');
  ['entryTagSuggestions','projectTagSuggestions'].forEach(id=>{if($(id))$(id).innerHTML=options});
  const quick=tagLibrary.slice(0,10).map(tag=>`<button type="button" class="tag quick-tag" onclick="appendTagToInput('entryTags',${inlineJsString(tag)})">#${escapeHtml(tag)}</button>`).join('');
  if($('entryTagQuick'))$('entryTagQuick').innerHTML=quick;
  if($('projectTagQuick'))$('projectTagQuick').innerHTML=tagLibrary.slice(0,10).map(tag=>`<button type="button" class="tag quick-tag" onclick="appendTagToInput('projectExpenseTags',${inlineJsString(tag)})">#${escapeHtml(tag)}</button>`).join('');
  if($('tagLibraryTags'))$('tagLibraryTags').innerHTML=tagLibrary.length?tagLibrary.map((tag,i)=>`<span class="tag">#${escapeHtml(tag)}<button type="button" class="tag-delete" onclick="removeLibraryTag(${i})">×</button></span>`).join(''):'<span class="muted">ยังไม่มีแท็กที่บันทึกไว้</span>';
}
function appendTagToInput(inputId,tag){
  const input=$(inputId);if(!input)return;
  const tags=parseTagInput(input.value);
  if(!tags.some(x=>x.toLocaleLowerCase('th-TH')===String(tag).toLocaleLowerCase('th-TH')))tags.push(tag);
  input.value=tags.join(', ');
}
function rememberTags(tags){
  let changed=false;
  tags.forEach(tag=>{if(!tagLibrary.some(x=>x.toLocaleLowerCase('th-TH')===tag.toLocaleLowerCase('th-TH'))){tagLibrary.push(tag);changed=true}});
  if(changed){tagLibrary.sort((a,b)=>a.localeCompare(b,'th'));refreshTagLibrary()}
}
function removeLibraryTag(index){
  tagLibrary.splice(index,1);queueCloudSave();refreshTagLibrary();
}
function categoryUsageCount(path){
  const key=categoryPathLabel(path);
  let count=entries.filter(entry=>categoryPathLabel(entryCategoryPath(entry)).startsWith(key)).length;
  projects.forEach(project=>(project.expenses||[]).forEach(expense=>{if(categoryPathLabel(entryCategoryPath(expense)).startsWith(key))count++}));
  return count;
}
function renderCategoryManager(){
  const tree=$('categoryManagerTree');if(!tree)return;
  tree.innerHTML=categoryCatalog.map((main,index)=>`<details class="category-tree-main" ${index===0?'open':''}>
    <summary><span>${escapeHtml(main.icon||'🏷️')} <strong>${escapeHtml(main.name)}</strong></span><button type="button" class="category-tree-delete" onclick="event.preventDefault();event.stopPropagation();removeCategoryNode('${main.id}')">ลบ</button></summary>
    <div class="category-tree-children">${(main.children||[]).length?(main.children||[]).map(sub=>`<div class="category-tree-sub">
      <div class="category-tree-row"><span>↳ ${escapeHtml(sub.name)}</span><button type="button" class="category-tree-delete" onclick="removeCategoryNode('${main.id}','${sub.id}')">ลบ</button></div>
      <div class="category-tree-details">${(sub.children||[]).map(detail=>`<span class="tag">${escapeHtml(detail.name)}<button type="button" class="tag-delete" onclick="removeCategoryNode('${main.id}','${sub.id}','${detail.id}')">×</button></span>`).join('')||'<span class="muted">ยังไม่มีรายละเอียดระดับ 3</span>'}</div>
    </div>`).join(''):'<div class="muted">ยังไม่มีหมวดย่อย</div>'}</div>
  </details>`).join('');
  const mainOptions=categoryCatalog.map(main=>`<option value="${main.id}">${escapeHtml(main.name)}</option>`).join('');
  if($('categoryParentMain'))$('categoryParentMain').innerHTML=mainOptions;
  refreshCategorySubParentOptions();
}
function refreshCategorySubParentOptions(){
  const main=categoryMainById($('categoryParentMain')?.value)||categoryCatalog[0];
  if($('categoryParentSub'))$('categoryParentSub').innerHTML=(main?.children||[]).map(sub=>`<option value="${sub.id}">${escapeHtml(sub.name)}</option>`).join('')||'<option value="">กรุณาเพิ่มหมวดย่อยก่อน</option>';
}
function addMainCategory(){
  const input=$('newMainCategory'),name=input?.value.trim();if(!name)return;
  if(categoryCatalog.some(node=>node.name.toLocaleLowerCase('th-TH')===name.toLocaleLowerCase('th-TH')))return alert('มีหมวดหลักนี้อยู่แล้ว');
  categoryCatalog.push({id:newId(),name,icon:'🏷️',children:[]});input.value='';syncFlatCategories();queueCloudSave();refreshCategories();
}
function addSubCategory(){
  const main=categoryMainById($('categoryParentMain')?.value),input=$('newSubCategory'),name=input?.value.trim();
  if(!main||!name)return;
  if((main.children||[]).some(node=>node.name.toLocaleLowerCase('th-TH')===name.toLocaleLowerCase('th-TH')))return alert('มีหมวดย่อยนี้อยู่แล้ว');
  main.children.push({id:newId(),name,children:[]});input.value='';queueCloudSave();refreshCategories();
}
function addDetailCategory(){
  const main=categoryMainById($('categoryParentMain')?.value),sub=categorySubById(main,$('categoryParentSub')?.value),input=$('newDetailCategory'),name=input?.value.trim();
  if(!sub||!name)return alert('กรุณาเลือกหมวดย่อยก่อน');
  if((sub.children||[]).some(node=>node.name.toLocaleLowerCase('th-TH')===name.toLocaleLowerCase('th-TH')))return alert('มีรายละเอียดนี้อยู่แล้ว');
  sub.children.push({id:newId(),name});input.value='';queueCloudSave();refreshCategories();
}
function removeCategoryNode(mainId,subId='',detailId=''){
  const main=categoryMainById(mainId);if(!main)return;
  const sub=categorySubById(main,subId);
  const detail=sub?.children?.find(node=>node.id===detailId);
  const path=[main.name,sub?.name,detail?.name].filter(Boolean),used=categoryUsageCount(path);
  if(!subId&&categoryCatalog.length<=1)return alert('ต้องมีหมวดหลักอย่างน้อย 1 หมวด');
  const warning=used?`\nพบ ${used} รายการเก่าที่ใช้หมวดนี้ รายการเก่าจะยังคงข้อมูลเดิม แต่จะเลือกหมวดนี้กับรายการใหม่ไม่ได้`:'';
  if(!confirm(`ลบ “${categoryPathLabel(path)}” ออกจากรายการหมวดหมู่หรือไม่?${warning}`))return;
  if(detailId)sub.children=sub.children.filter(node=>node.id!==detailId);
  else if(subId)main.children=main.children.filter(node=>node.id!==subId);
  else categoryCatalog=categoryCatalog.filter(node=>node.id!==mainId);
  syncFlatCategories();queueCloudSave();refreshCategories();
}
function renderMerchantMemory(){
  const el=$('merchantMemoryList');if(!el)return;
  const rows=Object.entries(merchantCategoryMemory).sort((a,b)=>String(b[1]?.updatedAt||'').localeCompare(String(a[1]?.updatedAt||''))).slice(0,50);
  el.innerHTML=rows.length?rows.map(([key,item])=>`<div class="category-memory-row"><div><strong>${escapeHtml(item.label||key)}</strong><div class="muted">${escapeHtml(categoryPathLabel(item.path))}${(item.tags||[]).length?' · '+item.tags.map(tag=>'#'+escapeHtml(tag)).join(' '):''}</div></div><button type="button" class="btn btn-light" onclick="removeMerchantMemory(${inlineJsString(key)})">ลบ</button></div>`).join(''):'<div class="muted">ระบบจะเริ่มจำหมวดหมู่หลังจากบันทึกรายการ</div>';
}
function removeMerchantMemory(key){delete merchantCategoryMemory[key];queueCloudSave();renderMerchantMemory()}
function clearMerchantMemory(){
  if(!confirm('ล้างความจำร้านค้าและหมวดหมู่ทั้งหมดหรือไม่?'))return;
  merchantCategoryMemory={};queueCloudSave();renderMerchantMemory();
}
function refreshCategories(){
  syncFlatCategories();
  ['entry','projectExpense'].forEach(prefix=>{bindCategoryPicker(prefix);populateCategoryPicker(prefix)});
  if($('budgetCategory'))$('budgetCategory').innerHTML=detailedCategoryOptions();
  if($('recurringCategory'))$('recurringCategory').innerHTML=detailedCategoryOptions();
  renderCategoryManager();refreshTagLibrary();renderMerchantMemory();
}
const merchantKeywordRules=[
  {words:['pt station','shell','caltex','esso','บางจาก','ปั๊ม'],path:['รถยนต์','เชื้อเพลิง'],tags:['เติมน้ำมัน']},
  {words:['cafe amazon','café amazon','amazon café','amazon cafe','starbucks','คาเฟ่','coffee'],path:['เครื่องดื่ม','คาเฟ่'],tags:['คาเฟ่']},
  {words:['grabfood','line man','lineman','foodpanda'],path:['อาหาร','เดลิเวอรี'],tags:['เดลิเวอรี']},
  {words:['grab','bolt','taxi','แท็กซี่'],path:['เดินทาง','รถรับจ้าง'],tags:['เดินทาง']},
  {words:['lotus','big c','makro','tops','gourmet market'],path:['ของใช้ในบ้าน','ของใช้ประจำวัน'],tags:['ซื้อของเข้าบ้าน']},
  {words:['netflix','spotify','youtube premium','disney+'],path:['บันเทิง','สมาชิกและสตรีมมิ่ง'],tags:['รายเดือน']},
  {words:['โรงพยาบาล','คลินิก','hospital'],path:['สุขภาพ','การรักษา'],tags:['สุขภาพ']},
  {words:['agoda','booking.com','hotel','โรงแรม'],path:['ท่องเที่ยว','ที่พัก'],tags:['ทริป']}
];
function merchantCategorySuggestion(value){
  const key=normalizeMerchantKey(value);if(!key)return null;
  const remembered=merchantCategoryMemory[key];
  if(remembered)return {...remembered,source:'memory'};
  const rule=merchantKeywordRules.find(item=>item.words.some(word=>key.includes(normalizeMerchantKey(word))));
  return rule?{label:value,path:rule.path,tags:rule.tags,source:'rule'}:null;
}
function applyCategorySuggestion(prefix,suggestion,tagInputId){
  if(!suggestion)return;
  setCategoryPath(prefix,suggestion.path||[]);
  const input=$(tagInputId);
  if(input){
    const current=parseTagInput(input.value);
    (suggestion.tags||[]).forEach(tag=>{if(!current.some(x=>x.toLocaleLowerCase('th-TH')===tag.toLocaleLowerCase('th-TH')))current.push(tag)});
    input.value=current.join(', ');
  }
  pendingMerchantSuggestions[prefix]=null;
}
function showMerchantCategorySuggestion(inputId,prefix,hintId,tagInputId){
  const input=$(inputId),hint=$(hintId);if(!input||!hint)return;
  const suggestion=merchantCategorySuggestion(input.value);
  pendingMerchantSuggestions[prefix]=suggestion;
  if(!suggestion){hint.innerHTML='';return}
  const label=escapeHtml(categoryPathLabel(suggestion.path));
  if(suggestion.source==='memory'){
    applyCategorySuggestion(prefix,suggestion,tagInputId);
    hint.innerHTML=`<span class="smart-category-ok">✨ ใช้หมวดจากครั้งก่อน: ${label}</span>`;
  }else{
    hint.innerHTML=`<span>✨ แนะนำ: ${label}</span> <button type="button" class="smart-category-apply" onclick="applyPendingMerchantSuggestion('${prefix}')">ใช้คำแนะนำ</button>`;
  }
}
function applyPendingMerchantSuggestion(prefix){
  const config=prefix==='entry'?{tagInputId:'entryTags',hintId:'merchantCategoryHint'}:{tagInputId:'projectExpenseTags',hintId:'projectMerchantCategoryHint'};
  const suggestion=pendingMerchantSuggestions[prefix];
  applyCategorySuggestion(prefix,suggestion,config.tagInputId);
  if($(config.hintId)&&suggestion)$(config.hintId).innerHTML=`<span class="smart-category-ok">✓ เลือก ${escapeHtml(categoryPathLabel(suggestion.path))} แล้ว</span>`;
}
function rememberMerchantCategory(label,path,tags=[]){
  const key=normalizeMerchantKey(label);if(!key||!path?.length)return;
  merchantCategoryMemory[key]={label:String(label).trim(),path:[...path],tags:[...tags],updatedAt:new Date().toISOString()};
}
$('merchant')?.addEventListener('blur',()=>showMerchantCategorySuggestion('merchant','entry','merchantCategoryHint','entryTags'));
$('projectExpenseName')?.addEventListener('blur',()=>showMerchantCategorySuggestion('projectExpenseName','projectExpense','projectMerchantCategoryHint','projectExpenseTags'));

function applyDashboardSettings(){
  const d=appSettings.dashboard||{};
  $('metricIncome').classList.toggle('hidden',d.income===false);
  $('metricExpense').classList.toggle('hidden',d.expense===false);
  $('metricBalance').classList.toggle('hidden',d.balance===false);
  $('metricPending').classList.toggle('hidden',d.pending===false);
  const hideChart=d.chart===false;
  $('chartTitle').classList.toggle('hidden',hideChart);
  $('chartCard').classList.toggle('hidden',hideChart);
}

function loginAs(name){
  persistActiveUser(name);
  if($('currentUser'))$('currentUser').value=name;
  if($('activeUserName'))$('activeUserName').textContent=profiles[name]?.name||name;
  if($('payer'))$('payer').value=name;
  $('loginScreen')?.classList.add('hidden');
}
function logout(){
  if(appLifecycle.redirecting)return;
  appLifecycle.redirecting=true;activeUser='';
  sessionStorage.removeItem('home-expense-user');localStorage.removeItem('home-expense-user');
  setBootState('กำลังออกจากระบบ','กรุณารอสักครู่…');
  window.location.replace('/logout');
}


function money(n){ return '฿' + Number(n||0).toLocaleString('th-TH',{minimumFractionDigits:0,maximumFractionDigits:2}); }
function save(){ queueCloudSave(); renderAll(); }
function today(){ return new Date().toISOString().slice(0,10); }
let staticUiInitialized=false;
function initializeStaticUI(){
  if(!staticUiInitialized){
    if($('date'))$('date').value=today();
    if($('summaryMonth'))$('summaryMonth').value=today().slice(0,7);
    const currentYear=new Date().getFullYear();
    if($('summaryYear')&&!$('summaryYear').options.length){
      for(let y=currentYear+1;y>=currentYear-5;y--){const opt=document.createElement('option');opt.value=y;opt.textContent=y+543+' ('+y+')';$('summaryYear').appendChild(opt)}
    }
    if($('summaryYear'))$('summaryYear').value=currentYear;
    if($('summaryQuarter'))$('summaryQuarter').value=Math.floor(new Date().getMonth()/3)+1;
    if($('entryCurrency')){$('entryCurrency').innerHTML=currencyOptions('THB');$('entryCurrency').value='THB';updateEntryRateHint()}
    staticUiInitialized=true;
  }
  const checks={dashIncome:appSettings.dashboard?.income!==false,dashExpense:appSettings.dashboard?.expense!==false,dashBalance:appSettings.dashboard?.balance!==false,dashPending:appSettings.dashboard?.pending!==false,dashChart:appSettings.dashboard?.chart!==false,useBuddhistYear:appSettings.useBuddhistYear!==false,rememberUser:appSettings.rememberUser!==false,confirmDelete:appSettings.confirmDelete!==false,notifyRecurring:appSettings.notifyRecurring!==false,notifyBudget:appSettings.notifyBudget!==false,notifyCard:appSettings.notifyCard!==false};
  Object.entries(checks).forEach(([id,value])=>{if($(id))$(id).checked=value});
  if(activeUser)loginAs(activeUser);
}


document.querySelectorAll('[data-period]').forEach(btn=>btn.addEventListener('click',()=>{
  currentPeriod=btn.dataset.period;
  document.querySelectorAll('[data-period]').forEach(b=>b.classList.toggle('active',b===btn));
  $('monthPickerWrap').classList.toggle('hidden',currentPeriod!=='month');
  $('quarterPickerWrap').classList.toggle('hidden',currentPeriod!=='quarter');
  renderDashboard();
}));
['summaryMonth','summaryQuarter','summaryYear'].forEach(id=>$(id).addEventListener('change',renderDashboard));


document.querySelectorAll('nav button[data-page]').forEach(btn=>btn.addEventListener('click',()=>showPage(btn.dataset.page)));
function showPage(id,{updateUrl=true}={}){
  const target=id?$(id):null;if(!target?.classList.contains('page'))return;
  document.querySelectorAll('.page').forEach(p=>p.classList.add('hidden'));
  target.classList.remove('hidden');
  document.querySelectorAll('nav button[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===id));
  const renderers={projects:renderProjects,calendar:renderCalendar,budget:renderBudgets,recurring:renderRecurring,cards:renderCards};
  try{renderers[id]?.()}catch(err){reportRuntimeError('เปิดหน้า '+id+' ไม่สำเร็จ',err)}
  if(id==='settings'){try{refreshProfilesUI();refreshCategories();loadStorageUsage()}catch(err){reportRuntimeError('โหลดหน้าตั้งค่าไม่สำเร็จ',err)}}
  if(updateUrl){const u=new URL(location.href);u.searchParams.set('page',id);history.replaceState({},'',u.pathname+u.search)}
  window.scrollTo({top:0,behavior:'smooth'});
}

function addSplitRow(name='', amount=''){
  splitCounter++;
  const row=document.createElement('div');
  row.className='split-row';
  row.innerHTML=`
    <div><label>ชื่อผู้รับผิดชอบ</label><input class="split-name" value="${name}" placeholder="ชื่อสมาชิกหรือบุคคลภายนอก"></div>
    <div><label>ยอดที่รับผิดชอบ</label><input class="split-amount" type="number" min="0" step="0.01" value="${amount}"></div>
    <div><label>สถานะคืนเงิน</label><select class="split-status"><option value="unpaid">ยังไม่คืน</option><option value="paid">คืนแล้ว</option></select></div>
    <button type="button" class="btn btn-danger remove-split">ลบ</button>`;
  row.querySelector('.remove-split').onclick=()=>{row.remove();updateSplitTotal()};
  row.querySelector('.split-amount').oninput=updateSplitTotal;
  $('splitRows').appendChild(row);
  updateSplitTotal();
}
$('toggleSplit').onclick=()=>{
  $('splitSection').classList.toggle('hidden');
  if(!$('splitSection').classList.contains('hidden') && !document.querySelector('.split-row')){
    addSplitRow();
  }
};
$('addSplit').onclick=()=>addSplitRow();

$('amount')?.addEventListener('input',updateSplitTotal);
$('type')?.addEventListener('change',()=>{
  const isIncome=$('type').value==='income';
  $('toggleSplit').classList.toggle('hidden',isIncome);
  if(isIncome){
    $('splitSection').classList.add('hidden');
    setCategoryPath('entry',['รายได้']);
  }else if(selectedCategoryPath('entry')[0]==='รายได้'){
    setCategoryPath('entry',[categoryCatalog.find(node=>node.name!=='รายได้')?.name||'อื่น ๆ']);
  }
});

function updateSplitTotal(){
  const rows=[...document.querySelectorAll('.split-row')];
  const total=rows.reduce((s,row)=>s+Number(row.querySelector('.split-amount')?.value||0),0);
  if(!rows.length){
    $('splitSummary').innerHTML='ยังไม่มีการแชร์บิล';
  }else{
    $('splitSummary').innerHTML=`ยอดของผู้ร่วมแชร์รวม: <strong>${money(total)}</strong> / ยอดบิล <strong>${money($('amount').value)}</strong><br>ส่วนที่เหลือถือเป็นยอดรับผิดชอบของผู้จ่าย`;
  }
}

$('uploadImageBtn')?.addEventListener('click',()=> $('images').click());
$('cameraImageBtn')?.addEventListener('click',()=> $('cameraImages').click());

async function addSelectedImages(files, replace=false){
  if(replace){
    imageData=[];
    $('preview').innerHTML='';
  }
  for(const file of [...files]){
    let data;
    try{data=await compressImage(file,1600,.78,460800);}catch(err){alert(`${file.name||'รูปภาพ'}: ${err.message}`);continue;}
    imageData.push(data);
    const wrap=document.createElement('div');
    wrap.style.position='relative';
    wrap.innerHTML=`<img src="${data}" class="preview"><button type="button" class="btn btn-danger" style="position:absolute;right:4px;top:4px;padding:4px 7px;border-radius:8px">×</button>`;
    wrap.querySelector('button').onclick=()=>{
      const index=[...$('preview').children].indexOf(wrap);
      if(index>=0) imageData.splice(index,1);
      wrap.remove();
    };
    $('preview').appendChild(wrap);
  }
}

$('images')?.addEventListener('change', async e=>{
  await addSelectedImages(e.target.files, false);
  e.target.value='';
});

$('cameraImages')?.addEventListener('change', async e=>{
  await addSelectedImages(e.target.files, false);
  e.target.value='';
});

function dataUrlBytes(dataUrl=''){
  const base64=(dataUrl.split(',')[1]||'');
  return Math.ceil(base64.length*3/4);
}

async function compressImage(file,maxWidth=1600,quality=.78,maxBytes=460800){
  if(!file || !String(file.type||'').startsWith('image/')) throw new Error('รองรับเฉพาะไฟล์รูปภาพ');
  if(file.size>25*1024*1024) throw new Error('รูปต้นฉบับต้องมีขนาดไม่เกิน 25 MB');

  const bitmap=await createImageBitmap(file, {imageOrientation:'from-image'}).catch(()=>null);
  let source=bitmap;
  if(!source){
    source=await new Promise((resolve,reject)=>{
      const img=new Image();
      const url=URL.createObjectURL(file);
      img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('ไม่สามารถอ่านรูปนี้ได้'));};
      img.src=url;
    });
  }

  let width=source.width||source.naturalWidth;
  let height=source.height||source.naturalHeight;
  const scale=Math.min(1,maxWidth/Math.max(width,height));
  width=Math.max(1,Math.round(width*scale));
  height=Math.max(1,Math.round(height*scale));

  const render=(w,h,q)=>{
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
    ctx.drawImage(source,0,0,w,h);
    return canvas.toDataURL('image/jpeg',q);
  };

  let q=Math.min(.9,Math.max(.45,quality));
  let data=render(width,height,q);
  while(dataUrlBytes(data)>maxBytes && q>.5){q-=.08;data=render(width,height,q);}
  while(dataUrlBytes(data)>maxBytes && width>720){
    width=Math.round(width*.82);height=Math.round(height*.82);
    data=render(width,height,Math.max(.5,q));
  }
  if(bitmap?.close) bitmap.close();
  return data;
}


const pulledRates=new WeakMap();
const kbankRateLabel=quote=>quote?.source==='kbank-tt-selling'&&Number.isFinite(Date.parse(quote.fetchedAt))
  ? 'กสิกรไทย · เรทขายเงินโอน · ดึง ' + new Intl.DateTimeFormat('th-TH',{
    dateStyle:'short',timeStyle:'medium',timeZone:'Asia/Bangkok'
  }).format(new Date(quote.fetchedAt)) : '';
function savedRate(input,from,to){
  const quote=pulledRates.get(input);
  return quote?.from===from&&quote.to===to&&Number(input.value)===quote.rate?quote:undefined;
}
async function pullKBankRate(button,input,currentPair,updateHint){
  const pair=currentPair();
  if(!pair||pair.from===pair.to)return;
  const initialValue=input.value;
  button.disabled=true;
  button.textContent='กำลังดึง…';
  try{
    const params=new URLSearchParams({from:pair.from,to:pair.to});
    const {res,data}=await fetchJsonWithTimeout('/api/exchange-rate?'+params,{cache:'no-store'},10000);
    const current=currentPair();
    if(!current||current.from!==pair.from||current.to!==pair.to||current.context!==pair.context||input.value!==initialValue)return;
    if(!res.ok||data.source!=='kbank-tt-selling'||!Number.isFinite(data.rate)||data.rate<=0){
      throw new Error(data.error||'ดึงเรทกสิกรไทยไม่ได้ กรุณากรอกเรทเอง');
    }
    input.value=data.rate;
    pulledRates.set(input,data);
    updateHint();
  }catch(error){
    alert(error.name==='AbortError'?'ใช้เวลาดึงเรทนานเกินไป กรุณาลองใหม่หรือกรอกเรทเอง':error.message);
  }finally{
    button.disabled=false;
    button.textContent='ดึงเรทกสิกร';
  }
}

function updateEntryRateHint(){
  const from=$('entryCurrency')?.value||'THB';
  const wrap=$('entryRateWrap'),rateInput=$('entryExchangeRate'),hint=$('entryRateHint');
  if(!wrap||!rateInput||!hint)return;
  const isTHB=from==='THB';
  wrap.classList.toggle('hidden',isTHB);
  if(isTHB){rateInput.value=1;hint.textContent='บันทึกเป็นเงินบาท';return}
  const rate=Number(rateInput.value||0),amount=Number($('amount')?.value||0);
  hint.textContent=`1 ${from} = ${rate||0} THB · ยอดประมาณ ${money(amount*(rate||0))}`;
  const label=kbankRateLabel(savedRate(rateInput,from,'THB'));
  if(label)hint.textContent+=' · '+label;
}
$('entryCurrency')?.addEventListener('change',()=>{
  if($('entryCurrency').value==='THB')$('entryExchangeRate').value=1;
  else $('entryExchangeRate').value='';
  pulledRates.delete($('entryExchangeRate'));
  updateEntryRateHint();
});
$('entryExchangeRate')?.addEventListener('input',()=>{
  pulledRates.delete($('entryExchangeRate'));
  updateEntryRateHint();
});
$('amount')?.addEventListener('input',updateEntryRateHint);
$('entryFetchRateBtn')?.addEventListener('click',event=>{
  pullKBankRate(event.currentTarget,$('entryExchangeRate'),()=>({from:$('entryCurrency').value,to:'THB',context:$('entryForm')}),updateEntryRateHint);
});

$('entryForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const splits=[...document.querySelectorAll('.split-row')].map(row=>({
    name:row.querySelector('.split-name').value.trim(),
    amount:Number(row.querySelector('.split-amount').value||0),
    status:row.querySelector('.split-status').value
  })).filter(x=>x.name&&x.amount>0);
  const amount=Number($('amount').value);
  const categoryPath=selectedCategoryPath('entry');
  const tags=parseTagInput($('entryTags')?.value);
  const merchant=$('merchant').value.trim();
  if(!categoryPath.length)return alert('กรุณาเลือกหมวดหมู่');

  const entryCurrency=$('entryCurrency').value;
  const entryRate=entryCurrency==='THB'?1:Number($('entryExchangeRate').value);
  if(entryCurrency!=='THB' && (!entryRate || entryRate<=0)){
    alert('กรุณาระบุเรทแลกเปลี่ยน');
    return;
  }

  if($('type').value==='expense'){
    const splitTotal=splits.reduce((s,x)=>s+x.amount,0);
    if(splitTotal-amount>0.01){
      alert('ยอดของผู้ร่วมแชร์รวมต้องไม่เกินยอดบิล');
      return;
    }
  }
  const entry={
    id:newId(), createdAt:new Date().toISOString(), createdBy:activeUser || $('currentUser').value,
    type:$('type').value,date:$('date').value,amount,
    currency:$('entryCurrency').value,
    exchangeQuote:savedRate($('entryExchangeRate'),entryCurrency,'THB'),
    exchangeRate:$('entryCurrency').value==='THB'?1:Number($('entryExchangeRate').value||0),
    baseAmount:amount*($('entryCurrency').value==='THB'?1:Number($('entryExchangeRate').value||0)),
    category:categoryPath[0]||'อื่น ๆ',
    subcategory:categoryPath[1]||'',
    detailCategory:categoryPath[2]||'',
    categoryPath,
    tags,
    merchant,payer:$('payer').value,payment:$('payment').value,
    status:$('status').value,note:$('note').value.trim(),images:imageData,splits
  };
  entries.unshift(entry);
  rememberMerchantCategory(merchant,categoryPath,tags);
  rememberTags(tags);
  save();
  e.target.reset(); $('date').value=today(); imageData=[]; $('preview').innerHTML=''; $('splitRows').innerHTML=''; $('splitSection').classList.add('hidden');
  $('entryCurrency').value='THB'; $('entryExchangeRate').value=1; updateEntryRateHint(); updateSplitTotal();
  populateCategoryPicker('entry',[categoryCatalog[0]?.name]);
  if($('merchantCategoryHint'))$('merchantCategoryHint').innerHTML='';
  refreshTagLibrary();renderMerchantMemory();
  alert('บันทึกเรียบร้อย'); showPage('dashboard');
});

function summaryPeriod(){
  const year=Number($('summaryYear').value || new Date().getFullYear());
  if(currentPeriod==='month'){
    const month=$('summaryMonth').value || today().slice(0,7);
    const [y,m]=month.split('-').map(Number);
    return {start:`${y}-${String(m).padStart(2,'0')}-01`,end:new Date(y,m,0).toISOString().slice(0,10),label:new Date(y,m-1,1).toLocaleDateString('th-TH',{month:'long',year:'numeric'})};
  }
  if(currentPeriod==='quarter'){
    const q=Number($('summaryQuarter').value||1), sm=(q-1)*3+1, em=sm+2;
    return {start:`${year}-${String(sm).padStart(2,'0')}-01`,end:new Date(year,em,0).toISOString().slice(0,10),label:`ไตรมาส ${q} ปี ${year+543}`};
  }
  return {start:`${year}-01-01`,end:`${year}-12-31`,label:`ปี ${year+543}`};
}
function periodEntries(){
  const p=summaryPeriod();
  return entries.filter(e=>e.date>=p.start && e.date<=p.end);
}
function renderDashboard(){
  const data=periodEntries();
  const period=summaryPeriod();
  $('periodLabel').textContent=period.label;
  $('chartPeriodLabel').textContent=period.label;
  const income=data.filter(e=>e.type==='income').reduce((s,e)=>s+entryBaseAmount(e),0);
  const expense=data.filter(e=>e.type==='expense').reduce((s,e)=>s+entryBaseAmount(e),0);
  $('sumIncome').textContent=money(income); $('sumExpense').textContent=money(expense); $('sumBalance').textContent=money(income-expense);
  const pending=entries.flatMap(e=>e.type==='expense'?e.splits.map(s=>({...s,payer:e.payer})):[])
    .filter(s=>s.status==='unpaid'&&s.name!==s.payer).reduce((a,s)=>a+s.amount,0);
  $('sumPending').textContent=money(pending);

  const cats={};
  data.filter(e=>e.type==='expense').forEach(e=>{const main=e.category||entryCategoryPath(e)[0]||'อื่น ๆ';cats[main]=(cats[main]||0)+entryBaseAmount(e)});
  const max=Math.max(...Object.values(cats),1);
  $('categoryChart').innerHTML=Object.keys(cats).length?Object.entries(cats).map(([k,v])=>`
    <div class="bar-wrap"><div class="muted">${money(v)}</div><div class="bar" style="height:${Math.max(6,v/max*130)}px"></div><div class="bar-label">${k}</div></div>`).join(''):'<div class="empty" style="width:100%">ยังไม่มีข้อมูลเดือนนี้</div>';

  $('latestList').innerHTML=entries.length?entries.slice(0,5).map(e=>`
    <div style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);cursor:pointer" onclick="openDetail('${e.id}')">
      <div><strong>${escapeHtml(e.merchant)}</strong><div class="muted">${e.date} · ${escapeHtml(entryCategoryLabel(e))} · โดย ${escapeHtml(profiles[e.createdBy]?.name||e.createdBy)}</div></div>
      <strong class="${e.type==='income'?'income':'expense'}">${e.type==='income'?'+':'-'}${money(e.amount)}</strong>
    </div>`).join(''):'<div class="empty">ยังไม่มีรายการ</div>';
}

function historyRangeLabel(start,end){
  if(!start&&!end)return 'กำลังแสดงทุกช่วงเวลา';
  const fmt=v=>v?new Date(v+'T12:00:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'}):'ไม่จำกัด';
  return `ช่วง ${fmt(start)} ถึง ${fmt(end)}`;
}
function setHistoryPeriodPreset(value){
  const now=new Date(), start=$('historyStartDate'), end=$('historyEndDate');
  const set=(a,b)=>{start.value=a||'';end.value=b||'';};
  if(value==='custom'){renderHistory();return;}
  if(value==='all')set('','');
  else if(value==='today'){const d=ymd(now);set(d,d);}
  else if(value==='7days'){const d=new Date(now);d.setDate(d.getDate()-6);set(ymd(d),ymd(now));}
  else if(value==='30days'){const d=new Date(now);d.setDate(d.getDate()-29);set(ymd(d),ymd(now));}
  else if(value==='currentMonth')set(ymd(new Date(now.getFullYear(),now.getMonth(),1)),ymd(new Date(now.getFullYear(),now.getMonth()+1,0)));
  else if(value==='previousMonth')set(ymd(new Date(now.getFullYear(),now.getMonth()-1,1)),ymd(new Date(now.getFullYear(),now.getMonth(),0)));
  else if(value==='currentYear')set(`${now.getFullYear()}-01-01`,`${now.getFullYear()}-12-31`);
  renderHistory();
}
function filteredEntries(){
  const q=($('search')?.value||'').trim().toLowerCase(), type=$('filterType')?.value||'';
  const start=$('historyStartDate')?.value||'', end=$('historyEndDate')?.value||'';
  if(start&&end&&start>end)return [];
  return entries.filter(e=>{
    const date=String(e.date||'');
    const hay=[e.merchant,entryCategoryLabel(e),e.note,e.payer,...(e.tags||[])].filter(Boolean).join(' ').toLowerCase();
    return (!q||hay.includes(q))&&(!type||e.type===type)&&(!start||date>=start)&&(!end||date<=end)
  }).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
}
function renderHistory(){
  const data=filteredEntries();
  const start=$('historyStartDate')?.value||'', end=$('historyEndDate')?.value||'';
  const invalid=start&&end&&start>end;
  if($('historyFilterSummary')) $('historyFilterSummary').textContent=invalid?'วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด':`${historyRangeLabel(start,end)} · พบ ${data.length} รายการ`;
  $('historyTable').innerHTML=data.length?`<table><thead><tr><th>วันที่</th><th>รายการ</th><th>ผู้จ่าย</th><th>ประเภท</th><th>ยอด</th><th>บิล</th><th></th></tr></thead><tbody>${
    data.map(e=>`<tr>
      <td>${e.date}</td><td><strong>${escapeHtml(e.merchant)}</strong><div class="muted">${escapeHtml(entryCategoryLabel(e))}</div>${(e.tags||[]).length?`<div class="history-tags">${e.tags.map(tag=>`<span>#${escapeHtml(tag)}</span>`).join('')}</div>`:''}</td>
      <td>${profiles[e.payer]?.name||e.payer}</td><td><span class="badge ${e.type==='income'?'in':'out'}">${e.type==='income'?'รายรับ':'รายจ่าย'}</span></td>
      <td class="${e.type==='income'?'income':'expense'}">${e.currency&&e.currency!=='THB'?`${projectCurrency({currency:e.currency},e.amount)}<div class="muted">≈ ${money(entryBaseAmount(e))}</div>`:money(e.amount)}</td>
      <td>${e.images?.length||0} รูป</td>
      <td><div class="actions"><button class="btn btn-light" onclick="openDetail('${e.id}')">ดู</button><button class="btn btn-danger" onclick="removeEntry('${e.id}')">ลบ</button></div></td>
    </tr>`).join('')
  }</tbody></table>`:'<div class="empty">ไม่พบรายการในช่วงเวลาที่เลือก</div>';
}
let historyRenderTimer=null;
['search','filterType','historyStartDate','historyEndDate'].forEach(id=>$(id)?.addEventListener('input',()=>{
  if((id==='historyStartDate'||id==='historyEndDate')&&$('historyPeriodPreset'))$('historyPeriodPreset').value='custom';
  clearTimeout(historyRenderTimer);historyRenderTimer=setTimeout(renderHistory,100);
}));
$('historyPeriodPreset')?.addEventListener('change',e=>setHistoryPeriodPreset(e.target.value));
$('clearHistoryRangeBtn')?.addEventListener('click',()=>{$('historyPeriodPreset').value='all';setHistoryPeriodPreset('all')});

function renderSettle(){
  const obligations=[];
  entries.filter(e=>e.type==='expense').forEach(e=>(e.splits||[]).forEach(s=>{
    if(s.name!==e.payer) obligations.push({entry:e,from:s.name,to:e.payer,amount:s.amount,status:s.status});
  }));
  const unpaid=obligations.filter(o=>o.status==='unpaid');
  const agg={};
  unpaid.forEach(o=>{const key=o.from+'|'+o.to;agg[key]=(agg[key]||0)+o.amount});
  $('settleCards').innerHTML=Object.keys(agg).length?Object.entries(agg).map(([k,v])=>{
    const [from,to]=k.split('|');return `<div class="card settle-card"><div class="muted">${from} ต้องคืนให้ ${to}</div><div class="value" style="font-size:24px;font-weight:800;margin-top:6px">${money(v)}</div></div>`;
  }).join(''):'<div class="card empty">ไม่มียอดค้าง</div>';
  $('settleTable').innerHTML=obligations.length?`<table><thead><tr><th>วันที่</th><th>รายการ</th><th>ผู้คืน</th><th>ผู้รับ</th><th>ยอด</th><th>สถานะ</th></tr></thead><tbody>${
    obligations.map(o=>`<tr><td>${o.entry.date}</td><td>${o.entry.merchant}</td><td>${o.from}</td><td>${o.to}</td><td>${money(o.amount)}</td><td><span class="badge ${o.status==='paid'?'in':'out'}">${o.status==='paid'?'คืนแล้ว':'ยังไม่คืน'}</span></td></tr>`).join('')
  }</tbody></table>`:'<div class="empty">ยังไม่มีข้อมูลแบ่งยอด</div>';
}

function openDetail(id){
  const e=entries.find(x=>x.id===id); if(!e)return;
  $('detailBody').innerHTML=`
    <h2 style="margin-top:0">${escapeHtml(e.merchant)}</h2>
    <p><strong>${e.currency&&e.currency!=='THB'?projectCurrency({currency:e.currency},e.amount):money(e.amount)}</strong> · ${e.type==='income'?'รายรับ':'รายจ่าย'} · ${e.date}</p>
    ${e.currency&&e.currency!=='THB'?`<p class="muted">คิดเป็นประมาณ ${money(entryBaseAmount(e))} · เรท ${Number(e.exchangeRate||1).toLocaleString()}</p>`:''}
    <p>หมวดหมู่: ${escapeHtml(entryCategoryLabel(e))}<br>ผู้จ่าย: ${escapeHtml(profiles[e.payer]?.name||e.payer)}<br>วิธีชำระ: ${escapeHtml(e.payment)}<br>ผู้บันทึก: ${escapeHtml(profiles[e.createdBy]?.name||e.createdBy)}</p>
    ${(e.tags||[]).length?`<p>แท็ก: ${(e.tags||[]).map(tag=>`<span class="tag">#${escapeHtml(tag)}</span>`).join(' ')}</p>`:''}
    ${e.note?`<p>หมายเหตุ: ${escapeHtml(e.note)}</p>`:''}
    ${e.splits?.length?`<h3>การแบ่งยอด</h3><table><tbody>${e.splits.map(s=>`<tr><td>${s.name}</td><td>${money(s.amount)}</td><td>${s.status==='paid'?'คืนแล้ว':'ยังไม่คืน'}</td></tr>`).join('')}</tbody></table>`:''}
    <h3>รูปบิล / หลักฐาน</h3>
    <div class="bill-grid">${e.images?.length?e.images.map(src=>`<img src="${src}">`).join(''):'<div class="muted">ไม่มีรูปแนบ</div>'}</div>`;
  $('detailDialog').showModal();
}
function removeEntry(id){ if(appSettings.confirmDelete===false || confirm('ต้องการลบรายการนี้หรือไม่?')){ entries=entries.filter(e=>e.id!==id); save(); } }

$('exportBtn').onclick=()=>{
  const rows=[['วันที่','ประเภท','รายการ','หมวดหลัก','หมวดหมู่แบบละเอียด','แท็ก','จำนวนเงิน','ผู้จ่าย','ผู้บันทึก','หมายเหตุ']];
  filteredEntries().forEach(e=>rows.push([e.date,e.type,e.merchant,e.category,entryCategoryLabel(e),(e.tags||[]).join(' | '),e.amount,e.payer,e.createdBy,e.note]));
  const csv='\uFEFF'+rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='home-expense.csv';a.click();
};
$('clearBtn').onclick=()=>{if(confirm('ล้างข้อมูลส่วนกลางบน Cloud ทั้งหมดหรือไม่?')){
  entries=[];budgets=[];recurringItems=[];creditCards=[];projects=[];saveFeatureData();saveProjects();save();
}};
$('demoBtn').onclick=()=>{
  const d=today();
  entries=[
    {id:newId(),createdAt:new Date().toISOString(),createdBy:'Toey',type:'expense',date:d,amount:1850,category:'ของใช้ในบ้าน',merchant:"Lotus's",payer:'Toey',payment:'บัตรเครดิต',status:'paid',note:'ซื้อของเข้าบ้าน',images:[],splits:[{name:'Toey',amount:925,status:'paid'},{name:'Perla',amount:925,status:'unpaid'}]},
    {id:newId(),createdAt:new Date().toISOString(),createdBy:'Perla',type:'expense',date:d,amount:3200,category:'ค่าน้ำค่าไฟ',merchant:'ค่าไฟเดือนนี้',payer:'Perla',payment:'โอนเงิน',status:'paid',note:'',images:[],splits:[{name:'Toey',amount:1600,status:'unpaid'},{name:'Perla',amount:1600,status:'paid'}]},
    {id:newId(),createdAt:new Date().toISOString(),createdBy:'Toey',type:'income',date:d,amount:50000,category:'รายได้',merchant:'เงินเดือน',payer:'Toey',payment:'โอนเงิน',status:'paid',note:'',images:[],splits:[]}
  ]; save();
};


async function readProfileImage(input, key){
  if(!input.files?.[0]) return;
  try{
    const data=await compressImage(input.files[0],640,.82,184320);
    profiles[key].photo=data;
    refreshProfilesUI();
  }catch(err){alert(err.message);}finally{input.value='';}
}
$('profileUploadToey')?.addEventListener('change',e=>readProfileImage(e.target,'Toey'));
$('profileUploadPerla')?.addEventListener('change',e=>readProfileImage(e.target,'Perla'));

$('saveProfilesBtn').onclick=()=>{
  profiles.Toey.name=$('profileNameToey').value.trim()||'Toey';
  profiles.Perla.name=$('profileNamePerla').value.trim()||'Perla';
  queueCloudSave();
  refreshProfilesUI();
  renderAll();
  alert('บันทึกข้อมูลผู้ใช้แล้ว');
};
$('saveDashboardBtn').onclick=()=>{
  appSettings.dashboard={
    income:$('dashIncome').checked,expense:$('dashExpense').checked,balance:$('dashBalance').checked,
    pending:$('dashPending').checked,chart:$('dashChart').checked
  };
  queueCloudSave();
  applyDashboardSettings();
  alert('บันทึกการแสดงผลแล้ว');
};
$('saveGeneralBtn').onclick=()=>{
  appSettings.useBuddhistYear=$('useBuddhistYear').checked;
  appSettings.rememberUser=$('rememberUser').checked;
  appSettings.confirmDelete=$('confirmDelete').checked;
  queueCloudSave();
  if(!appSettings.rememberUser) localStorage.removeItem('home-expense-user');
  alert('บันทึกการตั้งค่าแล้ว');
};
$('addMainCategoryBtn')?.addEventListener('click',addMainCategory);
$('addSubCategoryBtn')?.addEventListener('click',addSubCategory);
$('addDetailCategoryBtn')?.addEventListener('click',addDetailCategory);
$('categoryParentMain')?.addEventListener('change',refreshCategorySubParentOptions);
$('addTagBtn')?.addEventListener('click',()=>{
  const input=$('newTag'),tag=input?.value.trim();if(!tag)return;
  if(tagLibrary.some(x=>x.toLocaleLowerCase('th-TH')===tag.toLocaleLowerCase('th-TH')))return alert('มีแท็กนี้อยู่แล้ว');
  tagLibrary.push(tag);tagLibrary.sort((a,b)=>a.localeCompare(b,'th'));input.value='';queueCloudSave();refreshTagLibrary();
});
$('clearMerchantMemoryBtn')?.addEventListener('click',clearMerchantMemory);



function saveProjects(){ queueCloudSave(); }
function projectById(id=currentProjectId){ return projects.find(p=>p.id===id); }
function projectCurrency(p,amount){
  const c=p?.currency||'THB';
  const symbol={THB:'฿',USD:'$',JPY:'¥',EUR:'€',GBP:'£',CNY:'¥',HKD:'HK$',SGD:'S$',KRW:'₩',VND:'₫',MYR:'RM',TWD:'NT$',AUD:'A$',CHF:'CHF '}[c]||c+' ';
  return symbol+Number(amount||0).toLocaleString('th-TH',{maximumFractionDigits:2});
}

function toggleNewProjectTravelFields(){
  const travel=$('newProjectType')?.value==='international_trip';
  $('newProjectDestinationWrap')?.classList.toggle('hidden',!travel);
  $('newProjectCurrencyWrap').classList.toggle('hidden',!travel);
  if(!travel)$('newProjectCurrency').value='THB';
}
$('newProjectType')?.addEventListener('change',toggleNewProjectTravelFields);
function openProjectCreate(){
  $('newProjectName').value='';
  $('newProjectType').value='domestic_trip';
  $('newProjectCurrency').value='THB';
  $('newProjectDestination').value='';
  $('newProjectCities').value='';
  toggleNewProjectTravelFields();
  $('newProjectStart').value=today();
  $('newProjectEnd').value='';
  $('newProjectMembers').value=activeUser||'';
  $('newProjectNote').value='';
  openDialogById('projectCreateDialog');
}
function createProject(){
  const name=$('newProjectName').value.trim();
  if(!name)return alert('กรุณาระบุชื่อทริป');
  if($('newProjectEnd').value&&$('newProjectStart').value>$('newProjectEnd').value)return alert('วันสิ้นสุดต้องไม่มาก่อนวันเริ่ม');
  const names=$('newProjectMembers').value.split(',').map(x=>x.trim()).filter(Boolean);
  const uniq=[...new Set(names)];
  const projectType=$('newProjectType').value;
  const p={
    id:newId(),name,start:$('newProjectStart').value,end:$('newProjectEnd').value,
    currency:$('newProjectCurrency').value,note:$('newProjectNote').value.trim(),status:'active',type:projectType,
    createdAt:new Date().toISOString(),owner:activeUser||'Toey',
    members:uniq.map(n=>({id:newId(),name:n,active:true})),
    expenses:[],pending:[],settlements:[],
    travelPlan:{destination:projectType==='domestic_trip'?'ไทย':$('newProjectDestination').value.trim(),cities:$('newProjectCities').value.trim(),proposals:[],itinerary:[],fundContributions:[]}
  };
  p.travelPlan.fundHolderId=p.members.find(member=>member.name===p.owner)?.id||p.members[0]?.id||'';
  projects.unshift(p);saveProjects();$('projectCreateDialog').close();renderProjects();openProject(p.id);
}
function activeTripMembers(project){
  return (project.members||[]).filter(member=>member.active!==false);
}
function renderProjects(){
  $('projectList').innerHTML=projects.length?projects.map(p=>{
    const total=(p.expenses||[]).reduce((s,e)=>s+expenseBaseAmount(e),0);
    return `<div class="project-card">
      <div class="muted"><span class="status-dot ${p.status!=='active'?'closed':''}"></span> ${p.status==='closed'?'จบแล้ว':p.status==='cancelled'?'ยกเลิกแล้ว':'กำลังดำเนินการ'}</div>
      <h3>${escapeHtml(p.name)} ${p.type==='international_trip'?'<span class="travel-badge">✈️ ต่างประเทศ</span>':''}</h3>
      <div class="muted">${p.start||'-'} ${p.end?'ถึง '+p.end:''}${p.type==='international_trip'&&p.travelPlan?.destination?` · ${escapeHtml(p.travelPlan.destination)}`:''}</div>
      <div style="margin:12px 0"><strong>${projectCurrency(p,total)}</strong> · ${p.expenses?.length||0} รายการ · ${activeTripMembers(p).length} คน${p.type==='international_trip'?` · ${(p.travelPlan?.proposals||[]).length} ข้อเสนอ`:''}</div>
      <button class="btn btn-primary" onclick="openProject('${p.id}')">เปิดทริป</button>
    </div>`;
  }).join(''):'<div class="card empty">ยังไม่มีทริป กด “สร้างทริป” เพื่อเริ่มใช้งาน</div>';
}
function openProject(id){
  currentProjectId=id;
  renderProjectDetail();
  selectProjectTab('overview');
  showPage('projectDetail');
  if(projectById()?.owner===activeUser)refreshProjectInbox();
}
function renderProjectDetail(){
  const p=projectById(); if(!p)return;
  $('projectTitle').textContent=p.name;
  const members=activeTripMembers(p);
  $('tripHeaderMeta').textContent=[[p.start,p.end].filter(Boolean).join(' ถึง '),p.travelPlan?.destination,p.travelPlan?.cities,members.length+' คน'].filter(Boolean).join(' · ');
  $('tripOverviewMembers').innerHTML=members.map(member=>`<span class="member-chip">${escapeHtml(member.name)}</span>`).join('')||'ยังไม่มีสมาชิก';
  const itinerary=(p.travelPlan?.itinerary||[]).slice().sort((a,b)=>((a.date||'')+(a.time||'')).localeCompare((b.date||'')+(b.time||'')));
  const next=itinerary.find(item=>item.date>=today())||itinerary[0];
  $('tripOverviewNext').textContent=next?[next.date,next.time,next.title,next.place].filter(Boolean).join(' · '):'ยังไม่มีแผนรายวัน';
  $('tripOverviewAttachment').textContent=p.sharedItinerary?.name||'';
  $('tripOverviewPlanButton').hidden=!(p.type==='international_trip'||p.travelPlan);
  $('quickTripExpense').hidden=p.status!=='active';
  $('shareTripButton').hidden=p.owner!==activeUser||p.status==='cancelled';
  updateTripInboxLabel(p);
  $('projectTotal').textContent=projectCurrency(p,(p.expenses||[]).reduce((s,e)=>s+expenseBaseAmount(e),0));
  $('projectCount').textContent=p.expenses?.length||0;
  $('projectMemberCount').textContent=members.length;
  $('projectStatus').textContent=p.status==='closed'?'จบโปรเจกต์แล้ว':p.status==='cancelled'?'ยกเลิกแล้ว':'กำลังดำเนินการ';
  $('deleteCancelledProjectBtn').classList.toggle('hidden',p.status!=='cancelled');
  $('closeProjectBtn').textContent=p.status==='closed'?'เปิดทริปอีกครั้ง':'ปิดทริป';
  $('closeProjectBtn').disabled=p.status==='cancelled';
  $('cancelProjectBtn').disabled=p.status==='cancelled';
  $('cancelProjectBtn').classList.toggle('hidden',p.status==='cancelled');
  const isTrip=p.type==='international_trip'||!!p.travelPlan;
  $('projectTravelTabBtn')?.classList.toggle('hidden',!isTrip);
  $('enableTripPlannerBtn')?.classList.toggle('hidden',isTrip);
  if(isTrip){ensureTravelPlan(p);renderTripPlanner();}
  else if(document.querySelector('[data-project-tab="travel"]')?.classList.contains('active'))document.querySelector('[data-project-tab="expenses"]')?.click();
  renderProjectExpenses();
  renderProjectBalances();
  renderProjectSettlements();
  renderProjectSettlementProgress();
  renderProjectSettlementHistory();
  renderProjectSettlementHeadline();
  renderProjectPending();
  if(!$('projectTabSupplies').classList.contains('hidden'))renderTripSupplies(p);
  if(!$('projectTabReport').classList.contains('hidden'))renderTripReport();
  if(!$('projectTabCollections').classList.contains('hidden'))renderTripCollections();
}
function updateTripInboxLabel(project){
  const count=project.pending?.length||0;
  const button=$('quickTripPending');
  button.classList.toggle('hidden',project.owner!==activeUser||count===0);
  button.textContent='รออนุมัติ ('+count+')';
  $('tripInboxTab').textContent=count?'รอตรวจสอบ ('+count+')':'รอตรวจสอบ';
}
function selectProjectTab(name){
  const selected=[...document.querySelectorAll('[data-project-tab]')].find(button=>button.dataset.projectTab===name);
  if(!selected||selected.classList.contains('hidden'))return;
  document.querySelectorAll('[data-project-tab]').forEach(button=>{
    button.classList.toggle('active',button===selected);
    button.setAttribute('aria-pressed',String(button===selected));
  });
  const panel=$('projectTab'+name.charAt(0).toUpperCase()+name.slice(1));
  document.querySelectorAll('.project-tab-panel').forEach(item=>item.classList.toggle('hidden',item!==panel));
  if(name==='travel')renderTripPlanner();
  if(name==='supplies'){renderTripSupplies(projectById());refreshProjectInbox();}
  if(name==='pending')refreshProjectInbox();
  if(name==='report'){renderTripReport();refreshProjectInbox();}
  if(name==='collections'){renderTripCollections();refreshProjectInbox();}
}
document.querySelectorAll('[data-project-tab]').forEach(button=>button.addEventListener('click',()=>selectProjectTab(button.dataset.projectTab)));

function renderTripSupplies(project){
  if(!project)return;
  const categories=[['buy','ของที่ต้องซื้อ'],['ingredient','วัตถุดิบทำอาหาร'],['bring','ของที่จะเอาไป']];
  const states=[['proposed','เสนอแล้ว'],['accepted','ตกลงเตรียม'],['ready','พร้อมแล้ว'],['declined','ไม่เลือก']];
  const supplies=project.supplySuggestions||[];
  const owner=project.owner===activeUser&&project.status!=='cancelled';
  const list=$('tripSuppliesList');
  list.innerHTML=categories.map(([key,label])=>{
    const items=supplies.filter(item=>item.category===key);
    const rows=items.map(item=>{
      const name=escapeHtml(item.name);
      const author=escapeHtml(project.members?.find(member=>member.id===item.memberId)?.name||'สมาชิกเดิม');
      const state=states.find(([key])=>key===item.status)||states[0];
      const control=owner
        ? `<select data-supply-id="${escapeHtml(item.id)}" aria-label="สถานะ ${name}">${states.map(([key,label])=>`<option value="${key}" ${key===state[0]?'selected':''}>${label}</option>`).join('')}</select>`
        : `<span class="trip-supply-state">${state[1]}</span>`;
      return `<article class="trip-supply"><strong>${name}</strong>${control}<div class="muted full">${item.quantity?escapeHtml(item.quantity)+' · ':''}เสนอโดย ${author}</div>${item.note?`<p class="full">${escapeHtml(item.note)}</p>`:''}</article>`;
    }).join('');
    return `<section class="card"><h3>${label}</h3>${rows||'<p class="muted">ยังไม่มีรายการ</p>'}</section>`;
  }).join('');
  list.querySelectorAll('[data-supply-id]').forEach(select=>{
    select.onchange=()=>{
      const current=projectById();
      const item=current?.id===project.id&&current.owner===activeUser&&current.status!=='cancelled'
        ? current.supplySuggestions?.find(item=>item.id===select.dataset.supplyId) : null;
      if(!item||!states.some(([key])=>key===select.value))return;
      item.status=select.value;
      saveProjects();
      showToast('อัปเดตสถานะของที่ต้องเตรียมแล้ว');
    };
  });
}

const TRIP_CATEGORIES=[
  ['flight','✈️ เที่ยวบิน'],['hotel','🏨 ที่พัก'],['transport','🚆 การเดินทาง'],['food','🍜 อาหาร'],
  ['activity','🎟️ กิจกรรม/สถานที่'],['visa','🛂 วีซ่า/ประกัน'],['shopping','🛍️ ช้อปปิ้ง/ของฝาก'],
  ['communication','📶 ซิม/อินเทอร์เน็ต'],['emergency','🧰 เงินสำรอง'],['other','📌 อื่น ๆ']
];
const TRIP_STATUS_LABELS={proposed:'เสนอ',shortlisted:'เข้ารอบ',approved:'อนุมัติ',booked:'จองแล้ว',rejected:'ไม่เลือก'};
function ensureTravelPlan(p){
  if(!p.travelPlan||typeof p.travelPlan!=='object')p.travelPlan={};
  const t=p.travelPlan;
  t.destination=String(t.destination||'');t.cities=String(t.cities||'');t.targetBudget=Number(t.targetBudget||0);
  t.emergencyPercent=Number.isFinite(Number(t.emergencyPercent))?Number(t.emergencyPercent):10;
  t.transportRef=String(t.transportRef||'');t.accommodation=String(t.accommodation||'');t.importantNote=String(t.importantNote||'');
  t.fundHolderId=String(t.fundHolderId||'');
  t.proposals=Array.isArray(t.proposals)?t.proposals:[];
  t.proposals.forEach(item=>{item.images=Array.isArray(item.images)?item.images.filter(isSafeTripImage).slice(0,4):[];item.votes=Array.isArray(item.votes)?item.votes:[];item.comments=Array.isArray(item.comments)?item.comments:[]});
  t.itinerary=Array.isArray(t.itinerary)?t.itinerary:[];
  t.fundContributions=Array.isArray(t.fundContributions)?t.fundContributions:[];
  return t;
}
function tripCategoryLabel(key){return TRIP_CATEGORIES.find(x=>x[0]===key)?.[1]||'📌 อื่น ๆ'}
function safeExternalUrl(value){
  try{const u=new URL(String(value||''));return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}
}
function isSafeTripImage(value){return /^data:image\/(?:jpeg|jpg|png|webp);base64,/i.test(String(value||''))}
function tripContributionBaseAmount(item){return Number(item?.amount||0)*Number(item?.exchangeRate||1)}
function tripCentralExpenses(p){return (p?.expenses||[]).filter(item=>item?.fundSource==='central')}
function tripProposalBaseAmount(p,item){return Number(item.amount||0)*Number(item.exchangeRate||1)}
function tripMemberName(p,id){return p.members?.find(m=>m.id===id)?.name||id||'-'}
function travelCurrencyOptions(selected='THB'){
  return ['THB','USD','JPY','EUR','GBP','CNY','HKD','SGD','KRW','VND','MYR','TWD','AUD','CHF'].map(c=>`<option value="${c}" ${c===selected?'selected':''}>${c}</option>`).join('');
}
function enableTravelPlanner(){
  const p=projectById();if(!p)return;
  if(!confirm('เปิดส่วนวางแผนท่องเที่ยวต่างประเทศสำหรับโปรเจกต์นี้หรือไม่?'))return;
  p.type='international_trip';ensureTravelPlan(p);saveProjects();renderProjectDetail();
  document.querySelector('[data-project-tab="travel"]')?.click();openTripSettings();
}
function openTripSettings(){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);
  $('tripDestination').value=t.destination;$('tripCities').value=t.cities;$('tripTargetBudget').value=t.targetBudget||'';
  $('tripEmergencyPercent').value=t.emergencyPercent;$('tripTransportRef').value=t.transportRef;$('tripAccommodation').value=t.accommodation;$('tripImportantNote').value=t.importantNote;
  const holder=defaultTripFundHolderId(p,t);
  $('tripFundHolder').innerHTML=tripMemberOptions(p,holder);
  openDialogById('tripSettingsDialog');
}
function saveTripSettings(){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);
  t.destination=$('tripDestination').value.trim();t.cities=$('tripCities').value.trim();t.targetBudget=Math.max(0,Number($('tripTargetBudget').value||0));
  t.emergencyPercent=Math.min(100,Math.max(0,Number($('tripEmergencyPercent').value||0)));t.transportRef=$('tripTransportRef').value.trim();
  t.accommodation=$('tripAccommodation').value.trim();t.importantNote=$('tripImportantNote').value.trim();t.fundHolderId=$('tripFundHolder').value||'';p.type='international_trip';
  saveProjects();closeDialogById('tripSettingsDialog');renderProjectDetail();showToast('บันทึกข้อมูลทริปแล้ว');
}
function defaultTripFundHolderId(p,t=ensureTravelPlan(p)){
  if(t?.fundHolderId&&p.members?.some(member=>member.id===t.fundHolderId))return t.fundHolderId;
  const ownerMember=p.members?.find(member=>member.id===p.owner||member.name===p.owner);
  return ownerMember?.id||p.members?.find(member=>member.active!==false)?.id||'';
}
function tripMemberOptions(p,selected=''){
  return (p.members||[]).filter(m=>m.active!==false||m.id===selected).map(m=>`<option value="${m.id}" ${m.id===selected?'selected':''}>${escapeHtml(m.name)}${m.active===false?' (ปิดใช้งาน)':''}</option>`).join('');
}
function renderTripProposalImagePreview(){
  const preview=$('tripProposalImagePreview'),meta=$('tripProposalImageMeta');if(!preview||!meta)return;
  tripProposalImagesData=tripProposalImagesData.filter(isSafeTripImage).slice(0,4);
  preview.innerHTML=tripProposalImagesData.map((src,index)=>`<div class="trip-image-preview-item"><img loading="lazy" src="${src}" alt="รูปประกอบข้อเสนอ ${index+1}" onclick="openTripImage(${index})"><button type="button" aria-label="ลบรูป" onclick="removeTripProposalImage(${index})">×</button></div>`).join('');
  const bytes=tripProposalImagesData.reduce((sum,src)=>sum+dataUrlBytes(src),0);
  meta.textContent=tripProposalImagesData.length?`แนบแล้ว ${tripProposalImagesData.length}/4 รูป · ขนาดรวมประมาณ ${formatProjectImageSize(bytes)}`:'ยังไม่ได้แนบรูป';
}
function openTripImage(indexOrSource){
  const src=typeof indexOrSource==='number'?tripProposalImagesData[indexOrSource]:String(indexOrSource||'');
  if(!isSafeTripImage(src))return;
  $('tripImageViewer').src=src;openDialogById('tripImageViewerDialog');
}
function removeTripProposalImage(index){tripProposalImagesData.splice(index,1);renderTripProposalImagePreview()}
async function addTripProposalImages(files){
  for(const file of [...files]){
    if(tripProposalImagesData.length>=4){alert('แนบรูปได้สูงสุด 4 รูปต่อข้อเสนอ');break}
    try{tripProposalImagesData.push(await compressImage(file,1200,.74,266240))}
    catch(err){alert(`${file.name||'รูปภาพ'}: ${err.message}`)}
  }
  renderTripProposalImagePreview();
}
$('tripProposalUploadBtn')?.addEventListener('click',()=> $('tripProposalImages')?.click());
$('tripProposalCameraBtn')?.addEventListener('click',()=> $('tripProposalCamera')?.click());
$('tripProposalImages')?.addEventListener('change',async event=>{await addTripProposalImages(event.target.files);event.target.value=''});
$('tripProposalCamera')?.addEventListener('change',async event=>{await addTripProposalImages(event.target.files);event.target.value=''});
function openTripProposal(id=''){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);const item=t.proposals.find(x=>x.id===id);
  $('tripProposalDialogTitle').textContent=item?'แก้ไขข้อเสนอ':'เสนอข้อมูลท่องเที่ยว';$('tripProposalId').value=item?.id||'';
  $('tripProposalCategory').innerHTML=TRIP_CATEGORIES.map(([key,label])=>`<option value="${key}" ${item?.category===key?'selected':''}>${label}</option>`).join('');
  $('tripProposalStatus').value=item?.status||'proposed';$('tripProposalTitle').value=item?.title||'';$('tripProposalPlace').value=item?.place||'';
  $('tripProposalDate').value=item?.date||'';$('tripProposalAmount').value=item?.amount||'';$('tripProposalCurrency').innerHTML=travelCurrencyOptions(item?.currency||p.currency);
  $('tripProposalRate').value=item?.exchangeRate||1;$('tripProposalBy').innerHTML=tripMemberOptions(p,item?.proposedBy||p.members?.[0]?.id||'');
  $('tripProposalPeople').value=item?.people||Math.max(1,(p.members||[]).filter(m=>m.active!==false).length);$('tripProposalLink').value=item?.link||'';$('tripProposalNote').value=item?.note||'';
  tripProposalImagesData=(item?.images||[]).filter(isSafeTripImage).slice(0,4);renderTripProposalImagePreview();
  if($('tripProposalImages'))$('tripProposalImages').value='';if($('tripProposalCamera'))$('tripProposalCamera').value='';
  openDialogById('tripProposalDialog');
}
function saveTripProposal(){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);const id=$('tripProposalId').value;const title=$('tripProposalTitle').value.trim();
  if(!title)return alert('กรุณาระบุชื่อข้อเสนอ');const amount=Math.max(0,Number($('tripProposalAmount').value||0));const currency=$('tripProposalCurrency').value;
  const exchangeRate=currency===p.currency?1:Number($('tripProposalRate').value||0);if(amount>0&&(!exchangeRate||exchangeRate<=0))return alert('กรุณาระบุเรทแลกเปลี่ยน');
  const saveBtn=$('tripProposalSaveBtn');if(saveBtn?.disabled)return;if(saveBtn){saveBtn.disabled=true;saveBtn.textContent='กำลังบันทึก…'}
  try{
    const current=t.proposals.find(x=>x.id===id);const item={
      id:id||newId(),category:$('tripProposalCategory').value,status:$('tripProposalStatus').value,title,place:$('tripProposalPlace').value.trim(),date:$('tripProposalDate').value,
      amount,currency,exchangeRate:currency===p.currency?1:exchangeRate,people:Math.max(1,Number($('tripProposalPeople').value||1)),proposedBy:$('tripProposalBy').value,
      link:safeExternalUrl($('tripProposalLink').value),note:$('tripProposalNote').value.trim(),images:tripProposalImagesData.filter(isSafeTripImage).slice(0,4),votes:Array.isArray(current?.votes)?current.votes:[],comments:Array.isArray(current?.comments)?current.comments:[],
      createdAt:current?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()
    };
    if(current)Object.assign(current,item);else t.proposals.unshift(item);saveProjects();closeDialogById('tripProposalDialog');renderTripPlanner();showToast(current?'แก้ไขข้อเสนอแล้ว':'เพิ่มข้อเสนอแล้ว');
  }catch(err){console.error(err);alert('บันทึกข้อเสนอไม่สำเร็จ กรุณาลองใหม่')}
  finally{if(saveBtn){saveBtn.disabled=false;saveBtn.textContent='บันทึกข้อเสนอ'}}
}
function setTripProposalStatus(id,status){const p=projectById();const item=ensureTravelPlan(p).proposals.find(x=>x.id===id);if(!item)return;item.status=status;item.updatedAt=new Date().toISOString();saveProjects();renderTripPlanner()}
function voteTripProposal(id){
  const p=projectById();const item=ensureTravelPlan(p).proposals.find(x=>x.id===id);if(!item)return;const voter=activeUser||p.owner||'ผู้ใช้';item.votes=Array.isArray(item.votes)?item.votes:[];
  const idx=item.votes.indexOf(voter);if(idx>=0)item.votes.splice(idx,1);else item.votes.push(voter);saveProjects();renderTripPlanner();
}
function addTripProposalComment(id){
  const p=projectById();const item=ensureTravelPlan(p).proposals.find(x=>x.id===id);if(!item)return;const text=prompt('แสดงความคิดเห็นหรือเพิ่มข้อมูล');if(!text?.trim())return;
  item.comments=Array.isArray(item.comments)?item.comments:[];item.comments.push({id:newId(),by:activeUser||p.owner||'ผู้ใช้',text:text.trim(),createdAt:new Date().toISOString()});saveProjects();renderTripPlanner();
}
function deleteTripProposal(id){const p=projectById();if(!confirm('ลบข้อเสนอนี้หรือไม่?'))return;const t=ensureTravelPlan(p);t.proposals=t.proposals.filter(x=>x.id!==id);saveProjects();renderTripPlanner()}
function setTripProposalFilter(filter){tripProposalFilter=filter;renderTripPlanner()}
function openTripFundContribution(id=''){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);const item=t.fundContributions.find(x=>x.id===id);
  if(item?.collectionRequestId)return openCollectionSlip(p.id,item.collectionRequestId);
  const holder=defaultTripFundHolderId(p,t);
  $('tripFundContributionTitle').textContent=item?'แก้ไขเงินกองกลาง':'รับเงินกองกลาง';$('tripFundContributionId').value=item?.id||'';
  $('tripFundContributor').innerHTML=tripMemberOptions(p,item?.contributorId||p.members?.find(m=>m.active!==false)?.id||'');
  $('tripFundReceivedBy').innerHTML=tripMemberOptions(p,item?.receivedById||holder);$('tripFundReceivedBy').disabled=!!holder;$('tripFundDate').value=item?.date||today();
  $('tripFundMethod').value=item?.method||'transfer';$('tripFundAmount').value=item?.amount||'';$('tripFundCurrency').innerHTML=travelCurrencyOptions(item?.currency||p.currency);
  $('tripFundRate').value=item?.exchangeRate||1;$('tripFundNote').value=item?.note||'';updateTripFundRateHint();openDialogById('tripFundContributionDialog');
}
function updateTripFundRateHint(){
  const p=projectById();if(!p||!$('tripFundRateHint'))return;const currency=$('tripFundCurrency')?.value||p.currency;const rate=currency===p.currency?1:Number($('tripFundRate')?.value||0);const amount=Number($('tripFundAmount')?.value||0);
  $('tripFundRateHint').textContent=currency===p.currency?'สกุลเดียวกับโปรเจกต์ เรท = 1':`ประมาณ ${projectCurrency(p,amount*rate)} ในสกุลหลักของโปรเจกต์`;
}
$('tripFundCurrency')?.addEventListener('change',()=>{const p=projectById();if(!p)return;$('tripFundRate').value=$('tripFundCurrency').value===p.currency?1:'';updateTripFundRateHint()});
$('tripFundAmount')?.addEventListener('input',updateTripFundRateHint);$('tripFundRate')?.addEventListener('input',updateTripFundRateHint);
function saveTripFundContribution(){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);const id=$('tripFundContributionId').value;const amount=Number($('tripFundAmount').value||0);const currency=$('tripFundCurrency').value;
  if(!Number.isFinite(amount)||amount<=0)return alert('กรุณากรอกจำนวนเงินกองกลางมากกว่า 0');const exchangeRate=currency===p.currency?1:Number($('tripFundRate').value||0);if(!exchangeRate||exchangeRate<=0)return alert('กรุณาระบุเรทแลกเปลี่ยน');
  const contributorId=$('tripFundContributor').value,receivedById=$('tripFundReceivedBy').value;if(!contributorId||!receivedById)return alert('กรุณาเลือกผู้ให้และผู้รับเงิน');
  const saveBtn=$('tripFundSaveBtn');if(saveBtn?.disabled)return;if(saveBtn){saveBtn.disabled=true;saveBtn.textContent='กำลังบันทึก…'}
  try{
    const current=t.fundContributions.find(x=>x.id===id);const item={id:id||newId(),contributorId,receivedById,date:$('tripFundDate').value||today(),method:$('tripFundMethod').value,amount,currency,exchangeRate,note:$('tripFundNote').value.trim(),createdAt:current?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
    if(current)Object.assign(current,item);else t.fundContributions.unshift(item);if(!t.fundHolderId)t.fundHolderId=receivedById;saveProjects();closeDialogById('tripFundContributionDialog');renderTripPlanner();showToast(current?'แก้ไขเงินกองกลางแล้ว':'บันทึกรับเงินกองกลางแล้ว');
  }catch(err){console.error(err);alert('บันทึกเงินกองกลางไม่สำเร็จ กรุณาลองใหม่')}
  finally{if(saveBtn){saveBtn.disabled=false;saveBtn.textContent='บันทึกรับเงิน'}}
}
function deleteTripFundContribution(id){const p=projectById();if(!p)return;if(p.travelPlan?.fundContributions?.find(item=>item.id===id)?.collectionRequestId)return alert('รายการจากรอบเก็บเงินเปิดดูได้จากปุ่มดูสลิป');if(!confirm('ลบรายการรับเงินกองกลางนี้หรือไม่?'))return;const t=ensureTravelPlan(p);t.fundContributions=t.fundContributions.filter(x=>x.id!==id);saveProjects();renderTripPlanner()}
let tripReimbursements;

function tripFundSummary(p,t){
  const contributions=t.fundContributions||[],centralExpenses=tripCentralExpenses(p);
  const total=contributions.reduce((sum,item)=>sum+tripContributionBaseAmount(item),0);
  const covered=(p.expenses||[]).map(expense=>({expense,base:expenseBaseAmount(expense),reimbursed:tripReimbursements.reimbursementTotal(expense)}));
  const reimbursed=covered.reduce((sum,item)=>sum+item.reimbursed,0);
  const spent=centralExpenses.reduce((sum,item)=>sum+expenseBaseAmount(item),0)+reimbursed;
  const members=(p.members||[]).map(member=>{
    const contributed=contributions.filter(item=>item.contributorId===member.id).reduce((sum,item)=>sum+tripContributionBaseAmount(item),0);
    const responsible=covered.reduce((sum,{expense,base,reimbursed})=>{
      const ratio=expense.fundSource==='central'?1:base>0?Math.min(1,reimbursed/base):0;
      return sum+(expense.shares||[]).filter(share=>share.memberId===member.id)
        .reduce((value,share)=>value+Number(share.amount||0)*ratio,0);
    },0);
    return {member,contributed,responsible};
  });
  return {contributions,total,spent,reimbursed,balance:total-spent,members};
}
function renderTripFund(p,t){
  const summary=tripFundSummary(p,t),holderId=defaultTripFundHolderId(p,t),holderName=tripMemberName(p,holderId);
  $('tripFundTotal').textContent=projectCurrency(p,summary.total);$('tripFundSpent').textContent=projectCurrency(p,summary.spent);$('tripFundBalance').textContent=projectCurrency(p,summary.balance);
  $('tripFundBalance').className=summary.balance>=0?'income':'expense';$('tripFundHolderText').textContent=holderId?`เงินอยู่กับ ${holderName}`:'ยังไม่ได้เลือกผู้ถือเงินกองกลาง';
  $('tripFundMetrics').innerHTML=`<div class="trip-fund-stat"><div><span>รับเข้ากองกลาง</span><strong>${projectCurrency(p,summary.total)}</strong></div><div><span>ใช้จากกองกลาง</span><strong>${projectCurrency(p,summary.spent)}</strong></div><div><span>${summary.balance>=0?'คงเหลือ':'สำรองจ่ายเกินกองกลาง'}</span><strong class="${summary.balance>=0?'income':'expense'}">${projectCurrency(p,Math.abs(summary.balance))}</strong></div></div>`;
  $('tripFundContributionList').innerHTML=summary.contributions.length?summary.contributions.map(item=>`<div class="trip-fund-row"><div><strong>${escapeHtml(tripMemberName(p,item.contributorId))}</strong> ส่งให้ ${escapeHtml(tripMemberName(p,item.receivedById))}<div class="muted">${item.date||'-'} · ${item.method==='cash'?'เงินสด':item.method==='other'?'อื่น ๆ':'โอนเงิน'}${item.note?` · ${escapeHtml(item.note)}`:''}</div></div><div style="text-align:right"><strong>${projectCurrency({currency:item.currency||p.currency},item.amount)}</strong>${item.currency!==p.currency?`<div class="muted">≈ ${projectCurrency(p,tripContributionBaseAmount(item))}</div>`:''}<div><button class="btn btn-light" type="button" onclick="openTripFundContribution('${item.id}')">${item.collectionRequestId?'ดูสลิป':'แก้ไข'}</button> ${item.collectionRequestId?'':`<button class="btn btn-danger" type="button" onclick="deleteTripFundContribution('${item.id}')">ลบ</button>`}</div></div></div>`).join(''):'<div class="travel-empty">ยังไม่มีสมาชิกส่งเงินเข้ากองกลาง</div>';
  const rows=summary.members.filter(row=>row.contributed||row.responsible),unified=calculateProjectBalances(p);
  $('tripFundReconciliation').innerHTML=rows.length?`<h4 style="margin:14px 0 8px">สรุปกองกลางรายคน</h4><div class="trip-fund-reconcile">${rows.map(row=>{const finalNet=unified[row.member.id]?.net||0;return `<div class="trip-fund-reconcile-row"><div><strong>${escapeHtml(row.member.name)}</strong><div class="muted">ส่ง ${projectCurrency(p,row.contributed)} · รับผิดชอบจากกองกลาง ${projectCurrency(p,row.responsible)}</div></div><strong class="${finalNet>=0?'income':'expense'}">${finalNet>=0?'สุทธิทั้งโปรเจกต์ควรได้ ':'สุทธิทั้งโปรเจกต์ต้องจ่าย '}${projectCurrency(p,Math.abs(finalNet))}</strong></div>`}).join('')}</div><div class="muted" style="margin-top:8px">สถานะสุทธิด้านขวารวมเงินส่วนตัว เงินกองกลาง และเงินคงเหลือที่ผู้ถือเงินกำลังถืออยู่แล้ว โดยใช้สูตรเดียวกับหัวสรุปและแท็บ “สรุปการโอน”</div>`:'<div class="muted" style="margin-top:10px">เมื่อมีเงินเข้าและค่าใช้จ่ายจากกองกลาง ระบบจะแสดงยอดรายคนและเชื่อมเข้ากับสรุปการโอนของโปรเจกต์อัตโนมัติ</div>';
}

function openTripItinerary(id=''){
  const p=projectById();if(!p)return;const item=ensureTravelPlan(p).itinerary.find(x=>x.id===id);$('tripItineraryId').value=item?.id||'';
  $('tripItineraryDate').value=item?.date||p.start||today();$('tripItineraryTime').value=item?.time||'';$('tripItineraryTitle').value=item?.title||'';$('tripItineraryPlace').value=item?.place||'';
  $('tripItineraryBy').innerHTML=tripMemberOptions(p,item?.proposedBy||p.members?.[0]?.id||'');$('tripItineraryNote').value=item?.note||'';openDialogById('tripItineraryDialog');
}
function saveTripItinerary(){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);const id=$('tripItineraryId').value;const title=$('tripItineraryTitle').value.trim();if(!title)return alert('กรุณาระบุกิจกรรมหรือสถานที่');
  const current=t.itinerary.find(x=>x.id===id);const item={id:id||newId(),date:$('tripItineraryDate').value||p.start||today(),time:$('tripItineraryTime').value,title,place:$('tripItineraryPlace').value.trim(),proposedBy:$('tripItineraryBy').value,note:$('tripItineraryNote').value.trim(),createdAt:current?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(current)Object.assign(current,item);else t.itinerary.push(item);saveProjects();closeDialogById('tripItineraryDialog');renderTripPlanner();showToast('บันทึกแผนรายวันแล้ว');
}
function deleteTripItinerary(id){const p=projectById();if(!confirm('ลบแผนรายการนี้หรือไม่?'))return;const t=ensureTravelPlan(p);t.itinerary=t.itinerary.filter(x=>x.id!==id);saveProjects();renderTripPlanner()}
function renderTripPlanner(){
  const p=projectById();if(!p)return;const t=ensureTravelPlan(p);const activeMembers=(p.members||[]).filter(m=>m.active!==false);const actual=(p.expenses||[]).reduce((s,e)=>s+expenseBaseAmount(e),0);
  const relevant=t.proposals.filter(x=>x.status!=='rejected');const estimated=relevant.reduce((s,x)=>s+tripProposalBaseAmount(p,x),0);const approved=t.proposals.filter(x=>['approved','booked'].includes(x.status)).reduce((s,x)=>s+tripProposalBaseAmount(p,x),0);
  const emergency=estimated*(Math.max(0,t.emergencyPercent||0)/100);$('tripEstimatedTotal').textContent=projectCurrency(p,estimated+emergency);$('tripApprovedTotal').textContent=projectCurrency(p,approved);$('tripActualTotal').textContent=projectCurrency(p,actual);
  $('tripPerPerson').textContent=projectCurrency(p,(estimated+emergency)/Math.max(1,activeMembers.length));
  renderTripFund(p,t);
  renderProjectItineraryAttachment(p);
  const parts=[t.destination,t.cities,p.start&&p.end?`${p.start} – ${p.end}`:(p.start||p.end),`${activeMembers.length} คน`].filter(Boolean);$('tripOverviewText').textContent=parts.join(' · ')||'เพิ่มประเทศ เมือง และงบประมาณเพื่อเริ่มวางแผนร่วมกัน';
  $('tripProposalCount').textContent=`${t.proposals.length} ข้อเสนอ · ${t.proposals.reduce((s,x)=>s+(x.votes?.length||0),0)} คะแนน`;
  const filters=[['all','ทั้งหมด'],...TRIP_CATEGORIES];$('tripProposalFilters').innerHTML=filters.map(([key,label])=>`<button type="button" class="${tripProposalFilter===key?'active':''}" onclick="setTripProposalFilter('${key}')">${label}</button>`).join('');
  const list=t.proposals.filter(x=>tripProposalFilter==='all'||x.category===tripProposalFilter).sort((a,b)=>{
    const rank={booked:0,approved:1,shortlisted:2,proposed:3,rejected:4};return (rank[a.status]??9)-(rank[b.status]??9)||String(a.date||'9999').localeCompare(String(b.date||'9999'));
  });
  $('tripProposalList').innerHTML=list.length?list.map(x=>{
    const base=tripProposalBaseAmount(p,x),url=safeExternalUrl(x.link),voted=(x.votes||[]).includes(activeUser||p.owner||'ผู้ใช้');
    return `<article class="travel-proposal"><div class="travel-proposal-top"><div><span class="travel-status ${x.status}">${TRIP_STATUS_LABELS[x.status]||x.status}</span><div class="travel-proposal-title">${escapeHtml(x.title)}</div><div class="travel-proposal-meta">${tripCategoryLabel(x.category)}${x.place?` · ${escapeHtml(x.place)}`:''}${x.date?` · ${x.date}`:''}<br>เสนอโดย ${escapeHtml(tripMemberName(p,x.proposedBy))} · ครอบคลุม ${Number(x.people||1)} คน${x.note?`<br>${escapeHtml(x.note)}`:''}</div></div><div class="travel-proposal-cost">${projectCurrency({currency:x.currency||p.currency},x.amount)}${x.currency!==p.currency?`<div class="muted">≈ ${projectCurrency(p,base)}</div>`:''}</div></div>
    ${(x.images||[]).length?`<div class="trip-proposal-images">${x.images.filter(isSafeTripImage).map((src,index)=>`<img loading="lazy" src="${src}" alt="รูปประกอบ ${escapeHtml(x.title)} ${index+1}" onclick="openTripImage(this.src)">`).join('')}</div>`:''}
    ${(x.comments||[]).slice(-3).map(c=>`<div class="travel-comment"><strong>${escapeHtml(c.by)}:</strong> ${escapeHtml(c.text)}</div>`).join('')}
    <div class="travel-proposal-actions"><button class="btn btn-light ${voted?'travel-vote':''}" onclick="voteTripProposal('${x.id}')">👍 ${(x.votes||[]).length}</button><button class="btn btn-light" onclick="addTripProposalComment('${x.id}')">💬 ${(x.comments||[]).length}</button>${url?`<a class="btn btn-light" href="${escapeHtml(url)}" target="_blank" rel="noopener">เปิดลิงก์</a>`:''}<button class="btn btn-light" onclick="openTripProposal('${x.id}')">แก้ไข</button>${x.status==='proposed'?`<button class="btn btn-light" onclick="setTripProposalStatus('${x.id}','shortlisted')">เข้ารอบ</button>`:''}${x.status!=='approved'&&x.status!=='booked'?`<button class="btn btn-primary" onclick="setTripProposalStatus('${x.id}','approved')">อนุมัติ</button>`:''}${x.status==='approved'?`<button class="btn btn-dark" onclick="setTripProposalStatus('${x.id}','booked')">จองแล้ว</button>`:''}<button class="btn btn-danger" onclick="deleteTripProposal('${x.id}')">ลบ</button></div></article>`;
  }).join(''):'<div class="travel-empty">ยังไม่มีข้อเสนอ กด “เสนอรายการ” เพื่อให้สมาชิกช่วยกันเพิ่มโรงแรม เที่ยวบิน ร้านอาหาร หรือสถานที่เที่ยว</div>';
  const itinerary=[...t.itinerary].sort((a,b)=>((a.date||'')+(a.time||'')).localeCompare((b.date||'')+(b.time||'')));
  const days=new Map();
  itinerary.forEach(item=>{
    const day=item.date||'ยังไม่กำหนดวัน';
    if(!days.has(day))days.set(day,[]);
    days.get(day).push(item);
  });
  $('tripItineraryList').innerHTML=[...days].map(([date,items])=>`
    <h4 class="trip-day">${escapeHtml(date)}</h4>
    ${items.map(item=>`<div class="travel-itinerary-item">
      <div class="travel-itinerary-time">${escapeHtml(item.time||'—')}</div>
      <div><strong>${escapeHtml(item.title)}</strong>
        ${item.place?`<div class="muted">${escapeHtml(item.place)}</div>`:''}
        ${item.note?`<div class="muted">${escapeHtml(item.note)}</div>`:''}
      </div>
      <button class="btn btn-light" type="button" data-itinerary-edit="${escapeHtml(item.id)}">แก้ไข</button>
      <button class="btn btn-danger" type="button" data-itinerary-delete="${escapeHtml(item.id)}">ลบ</button>
    </div>`).join('')}`).join('')||'<div class="travel-empty">ยังไม่มีแผนรายวัน</div>';
  $('tripItineraryList').querySelectorAll('[data-itinerary-edit]').forEach(button=>{
    button.onclick=()=>openTripItinerary(button.dataset.itineraryEdit);
  });
  $('tripItineraryList').querySelectorAll('[data-itinerary-delete]').forEach(button=>{
    button.onclick=()=>deleteTripItinerary(button.dataset.itineraryDelete);
  });
  const categoryTotals=TRIP_CATEGORIES.map(([key,label])=>({key,label,total:relevant.filter(x=>x.category===key).reduce((s,x)=>s+tripProposalBaseAmount(p,x),0)})).filter(x=>x.total>0);const max=Math.max(1,...categoryTotals.map(x=>x.total));
  $('tripBudgetByCategory').innerHTML=categoryTotals.length?categoryTotals.map(x=>`<div class="travel-budget-row"><div class="travel-budget-head"><span>${x.label}</span><strong>${projectCurrency(p,x.total)}</strong></div><div class="travel-budget-bar"><div style="width:${Math.min(100,x.total/max*100)}%"></div></div></div>`).join(''):'<div class="travel-empty">ยังไม่มีประมาณการ</div>';
  const budget=t.targetBudget||0;const remaining=budget-(estimated+emergency);$('tripImportantInfo').innerHTML=`<div class="travel-overview">${t.transportRef?`<span>✈️ ${escapeHtml(t.transportRef)}</span>`:''}${t.accommodation?`<span>🏨 ${escapeHtml(t.accommodation)}</span>`:''}${budget?`<span>🎯 งบ ${projectCurrency(p,budget)}</span><span class="${remaining>=0?'income':'expense'}">${remaining>=0?'เหลือ':'เกิน'} ${projectCurrency(p,Math.abs(remaining))}</span>`:''}<span>🧰 สำรอง ${Number(t.emergencyPercent||0)}%</span></div>${t.importantNote?`<div class="muted" style="white-space:pre-wrap">${escapeHtml(t.importantNote)}</div>`:'<div class="muted">ยังไม่มีข้อมูลสำคัญ</div>'}`;
}
const tripCollectionsModule=()=>import('/assets/trip-collections.mjs?v=2.7.3');
function previewSharedTrip(){
  const link=$('projectShareLink').value;
  if(!link)return alert('กดสร้างลิงก์ก่อนเปิดหน้าแบบเพื่อน');
  window.open(link,'_blank','noopener,noreferrer');
}
function openTripCollection(){
  const p=projectById();
  if(!p||p.owner!==activeUser||p.status!=='active')return;
  const form=$('tripCollectionForm');
  form.reset();
  form.elements.holder.innerHTML=p.members.filter(m=>m.active!==false).map(m=>`<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`).join('');
  form.elements.holder.value=defaultTripFundHolderId(p,p.travelPlan||{})||'';
  $('collectionCurrency').textContent=p.currency||'THB';
  $('collectionSaveStatus').textContent='';
  openDialogById('tripCollectionDialog');
}
$('tripCollectionForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const p=projectById(), form=event.currentTarget, status=$('collectionSaveStatus'),button=form.querySelector('[type="submit"]');
  if(!p||p.owner!==activeUser||p.status!=='active'||button.disabled)return;
  const fields=new FormData(form), cents=Math.round(Number(fields.get('amount'))*100);
  const name=String(fields.get('name')).trim(), holderId=fields.get('holder');
  const account={name:String(fields.get('accountName')).trim(),number:String(fields.get('accountNumber')).trim()};
  const file=fields.get('qr');
  if(!name||!Number.isSafeInteger(cents)||cents<1||cents>1000000000||!p.members.some(m=>m.id===holderId&&m.active!==false)){
    status.textContent='กรอกชื่อรอบ ยอดต่อคน และผู้ถือเงินให้ครบ';return;
  }
  if(!account.number&&!file?.size){status.textContent='กรอกเลขบัญชีหรือแนบรูป QR อย่างน้อยหนึ่งอย่าง';return;}
  button.disabled=true;
  try{
    const qr=file?.size?await compressImage(file,1200,.9,320000):null;
    if(projectById()!==p)return;
    const round={id:newId(),name,holderId,account,dueDate:fields.get('dueDate'),qr,closed:false,
      targets:p.members.filter(m=>m.active!==false).map(m=>({id:m.id,name:m.name,cents}))};
    if(cloudSaving||cloudDirty||cloudVersion===null)throw new Error('รอให้ Cloud บันทึกข้อมูลก่อน แล้วลองอีกครั้ง');
    const previous=p.fundCollections;
    p.fundCollections=[...(previous||[]),round];
    if(!await saveCloudState()){
      p.fundCollections=previous;throw new Error('บันทึกไม่สำเร็จ กรุณาโหลดข้อมูลล่าสุดแล้วลองอีกครั้ง');
    }
    closeDialogById('tripCollectionDialog');
    renderTripCollections();
    showToast('เปิดรอบเก็บเงินแล้ว');
  }catch(error){status.textContent=error.message}
  finally{button.disabled=false}
});
async function updateTripCollection(roundId,targetId,action,value){
  const p=projectById();
  if(!p||p.owner!==activeUser||p.status==='cancelled')return;
  const {collectionEditsPreservePayments}=await tripCollectionsModule();
  if(projectById()!==p||cloudDirty||cloudSaving||cloudVersion===null)return alert('รอให้ Cloud พร้อมแล้วลองอีกครั้ง');
  const previous=p.fundCollections||[];
  const round=previous.find(item=>item.id===roundId);
  if(!round)return;
  const target=round.targets.find(item=>item.id===targetId);
  if(action!=='delete-round'&&!target)return;
  const cents=Math.round(Number(value)*100);
  if(action==='amount'&&(!Number.isSafeInteger(cents)||cents<1||cents>100000000))return alert('กรอกยอดตั้งแต่ 0.01 ถึง 1,000,000');
  if(action==='remove'&&round.targets.length===1)return alert('หากต้องการนำคนสุดท้ายออก ให้ใช้ปุ่มลบรอบ');
  const next=action==='delete-round'?previous.filter(item=>item!==round):previous.map(item=>item!==round?item:{
    ...round,
    targets:action==='remove'?round.targets.filter(item=>item!==target):round.targets.map(item=>item===target?{...item,cents}:item)
  });
  if(!collectionEditsPreservePayments(p,next))return alert('รายการที่ชำระแล้วหรือรอตรวจสลิปยังแก้ยอดหรือลบไม่ได้');
  if(action!=='amount'&&!confirm(action==='delete-round'?'ลบรอบเก็บเงินนี้หรือไม่?':'นำสมาชิกออกจากรอบเก็บเงินนี้หรือไม่?'))return;
  p.fundCollections=next;
  if(!await saveCloudState()){
    p.fundCollections=previous;
    alert('บันทึกไม่สำเร็จ กรุณาโหลดข้อมูลล่าสุดแล้วลองใหม่');
    await refreshProjectInbox();
  }else showToast('บันทึกรอบเก็บเงินแล้ว');
  if(projectById()===p)renderTripCollections();
}
async function renderTripCollections(){
  const p=projectById();if(!p)return;
  const {collectionStatus}=await tripCollectionsModule();
  if(projectById()!==p)return;
  $('openCollectionForm').hidden=p.owner!==activeUser||p.status!=='active';
  const list=$('tripCollectionList');
  list.innerHTML=(p.fundCollections||[]).map(round=>{
    const status=collectionStatus(p,round);
    const canManage=p.owner===activeUser&&p.status!=='cancelled';
    const canDelete=canManage&&!status.some(x=>x.paid||x.pending);
    return `<section class="card trip-fold"><div class="section-title"><div><h3>${escapeHtml(round.name)}</h3><p class="muted">${round.closed?'ปิดรับแล้ว':'เปิดรับ'}${round.dueDate?' · ครบกำหนด '+escapeHtml(round.dueDate):''}</p></div>
      <div class="actions">${canDelete?`<button type="button" class="btn btn-danger" data-collection-round="${escapeHtml(round.id)}" data-collection-action="delete-round">ลบรอบ</button>`:''}
      ${canManage&&!round.closed?`<button type="button" class="btn btn-light" data-collection-close="${escapeHtml(round.id)}">ปิดรับ</button>`:''}</div></div>
      ${status.map(x=>`<div class="list-row collection-target-row"><div><strong>${escapeHtml(tripMemberName(p,x.id))}</strong><div>รับแล้ว ${projectCurrency(p,x.paid/100)} / ${projectCurrency(p,x.cents/100)}${x.pending?` · รอตรวจ ${projectCurrency(p,x.pending/100)}`:''}</div></div>
      ${canManage&&!x.paid&&!x.pending?`<div class="actions"><input class="collection-target-amount" aria-label="ยอดเรียกเก็บของ ${escapeHtml(tripMemberName(p,x.id))}" type="number" min="0.01" max="1000000" step="0.01" value="${x.cents/100}">
      <button type="button" class="btn btn-light" data-collection-round="${escapeHtml(round.id)}" data-collection-target="${escapeHtml(x.id)}" data-collection-action="amount">บันทึกยอด</button>
      <button type="button" class="btn btn-danger" data-collection-round="${escapeHtml(round.id)}" data-collection-target="${escapeHtml(x.id)}" data-collection-action="remove">นำออก</button></div>`:''}</div>`).join('')}</section>`;
  }).join('')||'<div class="card muted">ยังไม่มีรอบเก็บเงินกองกลาง</div>';
  list.querySelectorAll('[data-collection-action]').forEach(button=>{
    button.onclick=()=>updateTripCollection(button.dataset.collectionRound,button.dataset.collectionTarget,
      button.dataset.collectionAction,button.parentElement.querySelector('input')?.value);
  });
  list.querySelectorAll('[data-collection-close]').forEach(button=>{button.onclick=async()=>{
    const round=p.fundCollections.find(item=>item.id===button.dataset.collectionClose);
    if(!round||cloudDirty||cloudSaving||cloudVersion===null)return alert('รอให้ Cloud พร้อมแล้วลองอีกครั้ง');
    button.disabled=true;
    round.closed=true;
    if(!await saveCloudState()){round.closed=false;alert('ปิดรอบไม่สำเร็จ กรุณาโหลดข้อมูลล่าสุด');}
    renderTripCollections();
  }});
}
async function openCollectionSlip(projectId,requestId){
  try{
    const {res,data}=await fetchJsonWithTimeout('/api/project-share',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'collection-proof',projectId,requestId})
    });
    if(!res.ok||!data.url)throw new Error(data.error||'เปิดสลิปไม่สำเร็จ');
    $('tripImageViewer').src=data.url;openDialogById('tripImageViewerDialog');
  }catch(error){alert(error.message)}
}
async function shareTripPlan(button){
  const project=projectById();
  if(!project||button.disabled)return;
  button.disabled=true;
  const linkPromise=requestProjectShareLink(project);
  try{
    if(window.ClipboardItem&&navigator.clipboard?.write){
      const item=new ClipboardItem({'text/plain':linkPromise.then(link=>new Blob([link],{type:'text/plain'}))});
      await navigator.clipboard.write([item]);
    }else{
      await navigator.clipboard.writeText(await linkPromise);
    }
    if(projectById()?.id===project.id){
      openProjectShare();
      $('projectShareLink').value=await linkPromise;
      showToast('คัดลอกลิงก์ทริปแล้ว');
    }
  }catch{
    try{
      const link=await linkPromise;
      if(projectById()?.id!==project.id)return;
      openProjectShare();
      $('projectShareLink').value=link;
      await copyProjectLink();
    }catch(error){alert(error.message)}
  }finally{
    button.disabled=false;
  }
}

function openTripNameEditor(){
  const project=projectById();
  if(!project)return;
  $('editTripName').value=project.name;
  openDialogById('tripNameDialog');
  $('editTripName').focus();
}
$('tripNameForm').addEventListener('submit',event=>{
  event.preventDefault();
  const project=projectById(), name=$('editTripName').value.trim();
  if(!project||!name||name.length>120)return alert('กรุณากรอกชื่อทริปไม่เกิน 120 ตัวอักษร');
  project.name=name;
  saveProjects();
  renderProjects();
  renderProjectDetail();
  closeDialogById('tripNameDialog');
});
$('addTripMemberForm').addEventListener('submit',event=>{
  event.preventDefault();
  addProjectMember();
});
function openMemberManager(){
  if(!projectById())return;
  $('newMemberName').value='';
  renderMemberManager();
  $('memberDialog').showModal();
}
function projectPaymentPair(project,id){
  return (project.paymentPairs||[]).find(pair=>pair.includes(id));
}
function renderMemberManager(){
  const p=projectById(); if(!p)return;
  const list=$('memberManagerList');
  list.innerHTML=p.members.map(member=>{
    const used=memberHasFinancialHistory(p,member.id);
    const active=member.active!==false;
    const keepHistory=used||memberHasPendingRequest(p,member.id)||Boolean(projectPaymentPair(p,member.id));
    return `<div class="list-row trip-member-row" data-member-id="${escapeHtml(member.id)}">
      <div><label>ชื่อสมาชิก<input data-member-name maxlength="80" value="${escapeHtml(member.name)}"></label><div class="muted">${active?'ใช้งานอยู่':'ไม่ใช้งาน'}${used?' · มีประวัติในทริป':''}</div></div>
      <div class="actions">
        <button type="button" class="btn btn-primary" data-name-save>บันทึกชื่อ</button>
        <button type="button" class="btn btn-light" data-member-toggle>${active?'ปิดใช้งาน':'เปิดใช้งาน'}</button>
        ${active||!keepHistory?`<button type="button" class="btn btn-danger" data-member-delete>${keepHistory?'นำออกจากทริป':'ลบ'}</button>`:''}
      </div></div>`;
  }).join('');
  list.querySelectorAll('[data-member-id]').forEach(row=>{
    const id=row.dataset.memberId,input=row.querySelector('[data-member-name]');
    row.querySelector('[data-name-save]').onclick=()=>renameProjectMember(id,input.value);
    row.querySelector('[data-member-toggle]').onclick=()=>toggleProjectMember(id);
    row.querySelector('[data-member-delete]')?.addEventListener('click',()=>deleteProjectMember(id));
  });
  const pairs=$('memberPairList');
  pairs.innerHTML=(p.paymentPairs||[]).map(([first,second])=>`
    <div class="list-row"><strong>${escapeHtml(projectSettlementMemberName(p,first))} + ${escapeHtml(projectSettlementMemberName(p,second))}</strong>
    <button class="btn btn-light" type="button" data-pair-remove="${escapeHtml(first)}">แยกคู่</button></div>`).join('')||'<p class="muted">ยังไม่มีคู่จ่ายร่วม</p>';
  pairs.querySelectorAll('[data-pair-remove]').forEach(button=>{
    button.onclick=()=>removeProjectPaymentPair(button.dataset.pairRemove);
  });
  const available=p.members.filter(member=>member.active!==false&&!projectPaymentPair(p,member.id));
  const options=available.map(member=>`<option value="${escapeHtml(member.id)}">${escapeHtml(member.name)}</option>`).join('');
  $('pairFirstMember').innerHTML=$('pairSecondMember').innerHTML='<option value="">เลือกสมาชิก</option>'+options;
  $('addTripPair').disabled=available.length<2;
}
function renameProjectMember(id,value){
  const p=projectById(),member=p?.members.find(item=>item.id===id),name=value.trim();
  if(!member||member.name===name)return;
  if(!name||name.length>80)return alert('กรุณาระบุชื่อสมาชิกไม่เกิน 80 ตัวอักษร');
  if(p.members.some(item=>item.id!==id&&item.name.toLowerCase()===name.toLowerCase()))return alert('มีชื่อนี้แล้ว');
  if(p.travelPlan&&!p.travelPlan.fundHolderId&&defaultTripFundHolderId(p,p.travelPlan)===id)p.travelPlan.fundHolderId=id;
  member.name=name;
  commitTripMemberChange();
}
function pairingHasPayments(project,ids){
  return projectSettlementRecords(project).some(payment=>ids.includes(payment.fromId)||ids.includes(payment.toId));
}
function addProjectPaymentPair(){
  const p=projectById(),first=$('pairFirstMember').value,second=$('pairSecondMember').value;
  if(!p||p.status==='cancelled')return;
  const ids=[first,second];
  if(first===second||!ids.every(id=>p.members.some(member=>member.id===id&&member.active!==false)&&!projectPaymentPair(p,id)))return alert('เลือกสมาชิกที่ยังไม่มีคู่สองคน');
  if(pairingHasPayments(p,ids))return alert('สมาชิกมีการเคลียร์ยอดแล้ว จึงยังเปลี่ยนการจับคู่ไม่ได้');
  (p.paymentPairs||=[]).push(ids);
  commitTripMemberChange();
}
function removeProjectPaymentPair(id){
  const p=projectById(),pair=p&&projectPaymentPair(p,id);
  if(!pair||p.status==='cancelled')return;
  if(pairingHasPayments(p,pair))return alert('คู่นี้มีการเคลียร์ยอดแล้ว จึงยังแยกคู่ไม่ได้');
  p.paymentPairs=p.paymentPairs.filter(item=>item!==pair);
  commitTripMemberChange();
}
function addProjectMember(){
  const p=projectById(),name=$('newMemberName').value.trim();
  if(!p||!name||name.length>80)return alert('กรุณากรอกชื่อสมาชิกไม่เกิน 80 ตัวอักษร');
  if(p.members.some(m=>m.name.toLowerCase()===name.toLowerCase()))return alert('มีชื่อนี้แล้ว');
  p.members.push({id:newId(),name,active:true});$('newMemberName').value='';commitTripMemberChange();
}
function memberHasFinancialHistory(p,memberId){
  const approved=(p.expenses||[]).some(e=>e.payerId===memberId || (e.shares||[]).some(s=>s.memberId===memberId) || tripReimbursements.expenseReimbursements(e).some(item=>item.holderId===memberId));
  const settled=(p.settlements||[]).some(s=>s.fromId===memberId||s.toId===memberId);
  const travel=p.travelPlan&&(
    (p.travelPlan.fundContributions||[]).some(item=>item.contributorId===memberId||item.receivedById===memberId)||
    (p.travelPlan.proposals||[]).some(item=>item.proposedBy===memberId)||
    (p.travelPlan.itinerary||[]).some(item=>item.proposedBy===memberId)||p.travelPlan.fundHolderId===memberId
  );
  return approved||settled||travel||(p.fundCollections||[]).some(round=>round.holderId===memberId||round.targets.some(target=>target.id===memberId));
}
function memberHasPendingRequest(project,id){
  return (project.pending||[]).some(item=>item.submitterId===id||item.payerId===id||item.toId===id||
    item.participantIds?.includes(id)||item.allocations?.some(allocation=>allocation.id===id));
}
function deleteProjectMember(id){
  const p=projectById(),member=p?.members.find(item=>item.id===id);
  if(!member)return;
  const keepHistory=memberHasFinancialHistory(p,id)||memberHasPendingRequest(p,id)||Boolean(projectPaymentPair(p,id));
  const name=member.name;
  if(!confirm(keepHistory?`นำ ${name} ออกจากรายชื่อที่ใช้งาน และเก็บประวัติเดิมไว้หรือไม่?`:`ลบ ${name} ออกจากทริปหรือไม่?`))return;
  if(keepHistory)member.active=false;
  else p.members=p.members.filter(item=>item.id!==id);
  commitTripMemberChange();
}
function toggleProjectMember(id){
  const p=projectById(),member=p?.members.find(item=>item.id===id);
  if(!member)return;
  member.active=member.active===false;
  commitTripMemberChange();
}

function commitTripMemberChange(){
  saveProjects();
  renderMemberManager();
  renderProjectDetail();
  renderProjects();
}

let projectExpenseRequestId;
$('projectExpenseDialog')?.addEventListener('cancel',event=>{
  if(event.currentTarget.querySelector('.project-expense-footer button')?.disabled)event.preventDefault();
});
function openProjectExpense(){
  const p=projectById(); if(!p)return;
  if(p.status!=='active')return alert(p.status==='cancelled'?'โปรเจกต์นี้ถูกยกเลิกแล้ว':'โปรเจกต์นี้ปิดแล้ว');
  projectExpenseRequestId=newId();
  $('projectExpenseStatus').textContent='';
  $('projectExpenseDate').value=today();$('projectExpenseAmount').value='';$('projectExpenseName').value='';$('projectExpenseNote').value='';
  if($('projectExpenseTags'))$('projectExpenseTags').value='';
  if($('projectMerchantCategoryHint'))$('projectMerchantCategoryHint').innerHTML='';
  populateCategoryPicker('projectExpense',[categoryCatalog[0]?.name]);
  $('projectExpenseCurrency').innerHTML=currencyOptions(p.currency);
  $('projectExpenseCurrency').value=p.currency;
  $('projectExchangeRate').value=1;
  pulledRates.delete($('projectExchangeRate'));
  updateExchangeHint();
  const active=activeTripMembers(p);
  $('projectExpensePayer').innerHTML=active.map(m=>`<option value="${m.id}">${m.name}</option>`).join('');
  const travelPlan=p.type==='international_trip'||p.travelPlan?ensureTravelPlan(p):null;const holderId=travelPlan?defaultTripFundHolderId(p,travelPlan):'';
  $('projectFundSourceWrap')?.classList.toggle('hidden',!travelPlan);
  if($('projectFundSource'))$('projectFundSource').value=travelPlan&&holderId?'central':'personal';
  if(travelPlan&&holderId&&p.members.some(m=>m.id===holderId&&m.active!==false))$('projectExpensePayer').value=holderId;
  updateProjectFundSource();
  $('projectParticipantChecks').innerHTML=active.map(m=>{
    const initial=escapeHtml((m.name||'?').trim().charAt(0).toUpperCase());
    return `<label class="project-participant-card"><input type="checkbox" class="project-participant" value="${m.id}" checked><span class="project-participant-avatar">${initial}</span><span class="project-participant-name">${escapeHtml(m.name)}</span></label>`;
  }).join('');
  $('projectSplitMode').value='equal';$('customSplitWrap').classList.add('hidden');$('customSplitRows').innerHTML='';
  projectExpenseImagesData=[];$('projectExpensePreview').innerHTML='';
  updateProjectExpensePreviewMeta();
  updateProjectSplitSummary();
  $('projectExpenseImages').value='';$('projectExpenseCamera').value='';
  $('projectExpenseDialog').showModal();
}

function updateProjectFundSource(){
  const p=projectById();if(!p||!$('projectExpensePayer'))return;const t=p.type==='international_trip'||p.travelPlan?ensureTravelPlan(p):null;const source=$('projectFundSource')?.value||'personal';const holderId=t?defaultTripFundHolderId(p,t):'';
  const central=!!t&&source==='central';
  if(central&&holderId&&p.members.some(m=>m.id===holderId&&m.active!==false))$('projectExpensePayer').value=holderId;
  $('projectExpensePayer').disabled=central&&!!holderId;
  if($('projectFundSourceHint'))$('projectFundSourceHint').textContent=central?(holderId?`จะหักจากเงินกองกลางที่อยู่กับ ${tripMemberName(p,holderId)}`:'ยังไม่ได้เลือกผู้ถือเงินกองกลาง กรุณาตั้งค่าทริปก่อน'):'นับเป็นเงินส่วนตัวที่ผู้จ่ายสำรองออกไป';
}
$('projectFundSource')?.addEventListener('change',updateProjectFundSource);

function updateExchangeHint(){
  const p=projectById(); if(!p)return;
  const from=$('projectExpenseCurrency').value, rate=Number($('projectExchangeRate').value||0), amount=Number($('projectExpenseAmount').value||0);
  $('exchangeRateHint').textContent=from===p.currency
    ?`สกุลเดียวกับโปรเจกต์ เรท = 1`
    :`1 ${from} = ${rate||0} ${p.currency} · ยอดสรุปประมาณ ${projectCurrency(p,amount*rate)}`;
  const label=kbankRateLabel(savedRate($('projectExchangeRate'),from,p.currency));
  if(label)$('exchangeRateHint').textContent+=' · '+label;
}
$('projectExpenseCurrency')?.addEventListener('change',()=>{
  const p=projectById();
  pulledRates.delete($('projectExchangeRate'));
  $('projectExchangeRate').value=$('projectExpenseCurrency').value===p.currency?1:'';
  updateExchangeHint();
  updateProjectSplitSummary();
});
$('projectExpenseAmount')?.addEventListener('input',()=>{updateExchangeHint();updateProjectSplitSummary();});
$('projectExchangeRate')?.addEventListener('input',()=>{
  pulledRates.delete($('projectExchangeRate'));
  updateExchangeHint();
});
$('fetchRateBtn')?.addEventListener('click',event=>{
  pullKBankRate(event.currentTarget,$('projectExchangeRate'),()=>{
    const project=projectById();
    return project&&{from:$('projectExpenseCurrency').value,to:project.currency,context:projectExpenseRequestId};
  },updateExchangeHint);
});

$('projectSplitMode')?.addEventListener('change',()=>{
  const custom=$('projectSplitMode').value==='custom';
  $('customSplitWrap').classList.toggle('hidden',!custom);
  if(custom)renderCustomSplitRows();
  updateProjectSplitSummary();
});
$('projectParticipantChecks')?.addEventListener('change',()=>{if($('projectSplitMode').value==='custom')renderCustomSplitRows();updateProjectSplitSummary();});
function renderCustomSplitRows(){
  const p=projectById();
  const ids=[...document.querySelectorAll('.project-participant:checked')].map(x=>x.value);
  $('customSplitRows').innerHTML=ids.map(id=>{
    const m=p.members.find(x=>x.id===id);
    return `<div class="expense-split-row"><div>${escapeHtml(m.name)}</div><input class="project-custom-share" data-member="${id}" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0"><div></div></div>`;
  }).join('');
  $('customSplitRows').querySelectorAll('.project-custom-share').forEach(input=>input.addEventListener('input',updateProjectSplitSummary));
  updateProjectSplitSummary();
}
function updateProjectSplitSummary(){
  const p=projectById(); if(!p)return;
  const amount=Number($('projectExpenseAmount')?.value||0);
  const ids=[...document.querySelectorAll('.project-participant:checked')].map(x=>x.value);
  let each=ids.length?amount/ids.length:0;
  if($('projectSplitMode')?.value==='custom'){
    const values=[...document.querySelectorAll('.project-custom-share')].map(x=>Number(x.value||0));
    each=values.length?values.reduce((a,b)=>a+b,0)/values.length:0;
  }
  $('projectSplitTotal').textContent=projectCurrency({currency:$('projectExpenseCurrency')?.value||p.currency},amount);
  $('projectSplitCount').textContent=`${ids.length} คน`;
  $('projectSplitEach').textContent=projectCurrency({currency:$('projectExpenseCurrency')?.value||p.currency},each);
}
function projectImageBytes(dataUrl){
  const base64=String(dataUrl||'').split(',')[1]||'';
  return Math.max(0,Math.floor(base64.length*0.75));
}
function formatProjectImageSize(bytes){
  if(bytes<1024)return `${bytes} B`;
  if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/1024/1024).toFixed(1)} MB`;
}
function updateProjectExpensePreviewMeta(){
  const el=$('projectExpensePreviewMeta'); if(!el)return;
  if(!projectExpenseImagesData.length){el.textContent='ยังไม่ได้แนบรูป';return;}
  const total=projectExpenseImagesData.reduce((sum,data)=>sum+projectImageBytes(data),0);
  el.textContent=`แนบแล้ว ${projectExpenseImagesData.length} รูป · ขนาดประมาณ ${formatProjectImageSize(total)} · ระบบบีบอัดอัตโนมัติแล้ว`;
}
$('projectUploadImageBtn')?.addEventListener('click',()=> $('projectExpenseImages').click());
$('projectCameraImageBtn')?.addEventListener('click',()=> $('projectExpenseCamera').click());

async function addProjectExpenseImages(files){
  for(const file of [...files]){
    let data;
    try{data=await compressImage(file,1600,.78,460800);}catch(err){alert(`${file.name||'รูปภาพ'}: ${err.message}`);continue;}
    projectExpenseImagesData.push(data);
    updateProjectExpensePreviewMeta();
    const wrap=document.createElement('div');
    wrap.style.position='relative';
    wrap.innerHTML=`<img src="${data}" class="preview"><button type="button" class="btn btn-danger" style="position:absolute;right:4px;top:4px;padding:4px 7px;border-radius:8px">×</button>`;
    wrap.querySelector('button').onclick=()=>{
      const index=[...$('projectExpensePreview').children].indexOf(wrap);
      if(index>=0) projectExpenseImagesData.splice(index,1);
      wrap.remove();
      updateProjectExpensePreviewMeta();
    };
    $('projectExpensePreview').appendChild(wrap);
  }
}
$('projectExpenseImages')?.addEventListener('change',async e=>{
  await addProjectExpenseImages(e.target.files);
  e.target.value='';
});
$('projectExpenseCamera')?.addEventListener('change',async e=>{
  await addProjectExpenseImages(e.target.files);
  e.target.value='';
});
async function saveProjectExpense(){
  const dialog=$('projectExpenseDialog');
  const p=projectById();
  if(!p)return alert('ไม่พบโปรเจกต์ กรุณาปิดหน้าต่างแล้วเปิดใหม่');
  const amount=Number($('projectExpenseAmount')?.value||0);
  const categoryPath=selectedCategoryPath('projectExpense');
  const typedName=$('projectExpenseName')?.value.trim()||'';
  const name=typedName||categoryPath.slice().reverse().find(Boolean)||'ค่าใช้จ่ายโปรเจกต์';
  const participantIds=[...dialog.querySelectorAll('.project-participant:checked')]
    .map(x=>x.value).filter(id=>activeTripMembers(p).some(m=>m.id===id));
  if(!Number.isFinite(amount)||amount<=0)return alert('กรุณากรอกจำนวนเงินมากกว่า 0');
  if(!categoryPath.length)return alert('กรุณาเลือกหมวดหมู่');
  if(!participantIds.length)return alert('กรุณาเลือกผู้ร่วมหารอย่างน้อย 1 คน');
  if(!projectExpenseImagesData.length)return alert('กรุณาแนบรูปบิลหรือหลักฐานอย่างน้อย 1 รูป');
  const payerId=$('projectExpensePayer')?.value;
  if(!payerId||!p.members.some(m=>m.id===payerId))return alert('กรุณาเลือกคนจ่าย');
  const fundSource=(p.type==='international_trip'||p.travelPlan)?($('projectFundSource')?.value||'personal'):'personal';
  if(fundSource==='central'&&!defaultTripFundHolderId(p,ensureTravelPlan(p)))return alert('กรุณาไปที่ตั้งค่าทริปและเลือกผู้ถือเงินกองกลางก่อน');
  const tags=parseTagInput($('projectExpenseTags')?.value);
  let shares=[];
  if($('projectSplitMode').value==='equal'){
    const each=amount/participantIds.length;
    shares=participantIds.map((id,i)=>({memberId:id,amount:i===participantIds.length-1?amount-each*(participantIds.length-1):each}));
  }else{
    shares=[...dialog.querySelectorAll('.project-custom-share')]
      .filter(x=>participantIds.includes(x.dataset.member))
      .map(x=>({memberId:x.dataset.member,amount:Number(x.value||0)}));
    const total=shares.reduce((sum,x)=>sum+x.amount,0);
    if(shares.some(x=>!Number.isFinite(x.amount)||x.amount<0))return alert('กรุณากรอกยอดแบ่งของแต่ละคนให้ถูกต้อง');
    if(Math.abs(total-amount)>0.01)return alert(`ยอดแบ่งรวม ${total.toLocaleString('th-TH')} ต้องเท่ากับยอดรายการ ${amount.toLocaleString('th-TH')}`);
  }
  const currency=$('projectExpenseCurrency').value;
  const exchangeRate=currency===p.currency?1:Number($('projectExchangeRate').value);
  if(!Number.isFinite(exchangeRate)||exchangeRate<=0)return alert('กรุณาระบุเรทแลกเปลี่ยน');
  const saveBtn=dialog.querySelector('.project-expense-footer .btn');
  if(saveBtn?.disabled)return;
  if(saveBtn){saveBtn.disabled=true;saveBtn.textContent='กำลังบันทึก…'}
  const status=$('projectExpenseStatus');
  const close=dialog.querySelector('.project-expense-close');
  close.disabled=true;
  status.textContent='กำลังบันทึกขึ้น Cloud…';
  const expense={
    id:projectExpenseRequestId,date:$('projectExpenseDate').value||today(),amount,currency,exchangeRate,name,
    categoryPath,tags,payerId,originalShares:shares,fundSource,
    exchangeQuote:savedRate($('projectExchangeRate'),currency,p.currency),
    note:$('projectExpenseNote').value.trim(),images:[...projectExpenseImagesData]
  };
  try{
    if(cloudDirty&&!cloudSaving)await saveCloudState();
    const target=projectById(p.id);
    if(!target)throw new Error('ไม่พบทริปนี้ในข้อมูลล่าสุด');
    const version=cloudVersion;
    const apply=(data,target,state)=>{
      const expenses=target.expenses||=[];
      if(!expenses.some(item=>item.id===data.expense.id))expenses.unshift(data.expense);
      if(data.merchant)(state.merchantCategoryMemory||={})[data.merchant.key]=data.merchant.value;
      if(data.addedTags?.length){
        const library=state.tagLibrary||=[];
        const known=new Set(library.map(tag=>tag.toLocaleLowerCase('th-TH')));
        library.push(...data.addedTags.filter(tag=>!known.has(tag.toLocaleLowerCase('th-TH'))));
        library.sort((a,b)=>a.localeCompare(b,'th'));
      }
    };
    const body={action:'create-expense',expense};
    try{await saveTripExpenseChange(target,body,apply)}
    catch(error){
      const current=projectById(p.id);
      if(error.status!==409||!current||cloudVersion===version)throw error;
      if(!current.expenses?.some(item=>item.id===expense.id))await saveTripExpenseChange(current,body,apply);
    }
    dialog.close();
    renderProjectDetail();refreshTagLibrary();renderMerchantMemory();
    showToast('บันทึกค่าใช้จ่ายขึ้น Cloud แล้ว');
  }catch(error){
    status.textContent=error.name==='AbortError'?'Cloud ตอบกลับช้า กดบันทึกอีกครั้งได้':error.message;
  }finally{
    close.disabled=false;
    saveBtn.disabled=false;saveBtn.textContent='บันทึกค่าใช้จ่าย';
  }
}
function renderProjectExpenses(){
  const p=projectById();
  $('projectExpenseList').innerHTML=p.expenses?.length?`<table><thead><tr><th>วันที่</th><th>รายการ</th><th>ผู้จ่าย</th><th>ยอด</th><th>หาร</th><th></th></tr></thead><tbody>${
    p.expenses.map(e=>{
      const payer=p.members.find(m=>m.id===e.payerId)?.name||'-';
      const names=(e.shares||[]).map(s=>p.members.find(m=>m.id===s.memberId)?.name).filter(Boolean).join(', ');
      const proofCount=(Array.isArray(e.images)?e.images:[]).filter(isSafeTripImage).length;
      return `<tr class="project-expense-row"><td data-label="วันที่">${escapeHtml(e.date||'')}</td><td class="trip-expense-name"><button type="button" class="project-expense-link" data-expense-id="${escapeHtml(e.id)}">${escapeHtml(e.name||'ค่าใช้จ่าย')}</button>${proofCount?`<span class="badge">หลักฐาน ${proofCount} รูป</span>`:''}${e.fundSource==='central'?` <span class="trip-fund-badge">💰 กองกลาง</span>`:''}<div class="muted">${escapeHtml(entryCategoryLabel(e))}</div>${(e.tags||[]).length?`<div class="history-tags">${e.tags.map(tag=>`<span>#${escapeHtml(tag)}</span>`).join('')}</div>`:''}${e.note?`<div class="muted">${escapeHtml(e.note)}</div>`:''}</td><td data-label="ผู้จ่าย">${escapeHtml(payer)}</td><td data-label="ยอด">${projectCurrency({currency:e.currency||p.currency},e.amount)}${(e.currency&&e.currency!==p.currency)?`<div class="muted">≈ ${projectCurrency(p,expenseBaseAmount(e))} · เรท ${Number(e.exchangeRate||1).toLocaleString()}</div>`:''}</td><td data-label="ร่วมหาร">${escapeHtml(names)}</td><td><button class="btn btn-danger" onclick="deleteProjectExpense('${e.id}')">ลบ</button></td></tr>`;
    }).join('')
  }</tbody></table>`:'<div class="empty">ยังไม่มีค่าใช้จ่าย</div>';
  $('projectExpenseList').querySelectorAll('.project-expense-row').forEach(row=>{
    const detail=row.querySelector('[data-expense-id]');
    row.addEventListener('click',event=>{
      if(event.target.closest('button')&&event.target.closest('button')!==detail)return;
      openProjectExpenseDetail(detail.dataset.expenseId);
    });
  });
}
function openProjectExpenseDetail(id){
  const project=projectById();
  const expense=project?.expenses?.find(item=>item.id===id);
  if(!expense)return;
  const memberName=id=>escapeHtml(project.members.find(member=>member.id===id)?.name||'—');
  const images=(Array.isArray(expense.images)?expense.images:[]).filter(isSafeTripImage);
  const reimbursements=tripReimbursements.expenseReimbursements(expense);
  const limit=project.owner===activeUser&&project.status==='active'&&(project.travelPlan||project.type==='international_trip')
    ? tripReimbursements.reimbursementLimit(project,expense) : null;
  const returned=tripReimbursements.reimbursementTotal(expense);
  $('detailBody').innerHTML=`
    <h2>${escapeHtml(expense.name||'ค่าใช้จ่าย')}</h2>
    <p><strong>${projectCurrency({currency:expense.currency||project.currency},expense.amount)}</strong> · ${escapeHtml(expense.date||'')}</p>
    <p>ผู้จ่าย ${memberName(expense.payerId)} · ${escapeHtml(entryCategoryLabel(expense))}</p>
    ${expense.note?`<p>${escapeHtml(expense.note)}</p>`:''}
    ${expense.shares?.length?`<h3>การแบ่งยอด</h3><table><tbody>${expense.shares.map(share=>`<tr><td>${memberName(share.memberId)}</td><td>${projectCurrency(project,share.amount)}</td></tr>`).join('')}</tbody></table>`:''}
    ${project.owner===activeUser&&project.status==='active'?'<button type="button" class="btn btn-light" id="editTripExpenseSplit">แก้คนหาร</button>':''}
    ${limit||reimbursements.length?`<section class="trip-reimbursement-card">
      <h3>คืนจากกองกลาง</h3>
      <p>คืนแล้ว <strong>${projectCurrency(project,returned)}</strong> · เหลือสำรองจ่าย <strong>${projectCurrency(project,Math.max(0,expenseBaseAmount(expense)-returned))}</strong></p>
      ${reimbursements.map((record,index)=>`<div class="trip-reimbursement-row"><span>${escapeHtml(record.date)} · ${memberName(record.holderId)} · <strong>${projectCurrency(project,record.cents/100)}</strong></span><button type="button" class="btn btn-light" data-reimbursement-proof="${index}">ดูสลิปคืนเงิน</button></div>`).join('')}
      ${limit?.maxCents?'<button type="button" class="btn btn-primary" id="openTripReimbursement">คืนจากกองกลาง</button>':limit?.outstanding?'<p class="muted">เงินที่ผู้ถือกองกลางมีไม่พอสำหรับบันทึกคืน</p>':''}
    </section>`:''}
    <p id="projectExpenseRateSource" class="muted"></p>
    <h3>สลิป / หลักฐาน</h3>
    <div class="bill-grid">${images.length?images.map((src,index)=>`<button type="button" class="btn btn-light project-proof-image" data-proof-index="${index}"><img src="${escapeHtml(src)}" alt="เปิดรูปหลักฐาน ${index+1}"></button>`).join(''):'<div class="muted">ไม่มีรูปแนบ</div>'}</div>`;
  $('projectExpenseRateSource').textContent=kbankRateLabel(expense.exchangeQuote);
  $('detailBody').querySelectorAll('[data-proof-index]').forEach(button=>{
    button.addEventListener('click',()=>openTripImage(images[Number(button.dataset.proofIndex)]));
  });
  $('detailBody').querySelectorAll('[data-reimbursement-proof]').forEach(button=>{
    const record=reimbursements[Number(button.dataset.reimbursementProof)];
    button.onclick=()=>openTripImage(record.image);
  });
  $('openTripReimbursement')?.addEventListener('click',()=>openTripReimbursement(project,expense,limit));
  $('editTripExpenseSplit')?.addEventListener('click',()=>openTripSplitEditor(project,expense));
  openDialogById('detailDialog');
}
let reimbursementEdit;
const reimbursementForm=$('tripReimbursementForm');
const reimbursementSubmit=reimbursementForm.querySelector('[type=submit]');
const reimbursementClose=$('tripReimbursementDialog').querySelector('[data-close-reimbursement]');
function openTripReimbursement(project,expense,limit){
  reimbursementEdit={projectId:project.id,expenseId:expense.id,requestId:newId(),holderId:limit.holderId};
  reimbursementForm.reset();
  reimbursementForm.elements.date.value=today();
  showReimbursementLimit(project,expense,limit);
  $('tripReimbursementStatus').textContent='';
  closeDialogById('detailDialog');
  openDialogById('tripReimbursementDialog');
}
function showReimbursementLimit(project,expense,limit){
  const max=(limit.maxCents/100).toFixed(2);
  reimbursementForm.elements.amount.max=max;
  if(!reimbursementForm.elements.amount.value)reimbursementForm.elements.amount.value=max;
  $('tripReimbursementContext').textContent=
    `${expense.name||'ค่าใช้จ่าย'} · ${tripMemberName(project,limit.holderId)} คืนให้ ${tripMemberName(project,expense.payerId)} · บันทึกได้สูงสุด ${projectCurrency(project,limit.maxCents/100)}`;
}
reimbursementClose.onclick=()=>{
  closeDialogById('tripReimbursementDialog');
  if(projectById()?.id===reimbursementEdit?.projectId)openProjectExpenseDetail(reimbursementEdit.expenseId);
};
$('tripReimbursementDialog').addEventListener('cancel',event=>{
  event.preventDefault();
  if(!reimbursementSubmit.disabled)reimbursementClose.click();
});
reimbursementForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const project=projectById(),edit=reimbursementEdit,fields=reimbursementForm.elements;
  if(reimbursementSubmit.disabled||!edit||project?.id!==edit.projectId)return;
  const status=$('tripReimbursementStatus');
  const cents=Math.round(Number(fields.amount.value)*100),date=fields.date.value,file=fields.proof.files[0];
  const fieldset=reimbursementForm.querySelector('fieldset');
  reimbursementSubmit.disabled=reimbursementClose.disabled=fieldset.disabled=true;
  status.textContent='กำลังบันทึก…';
  const showSaved=()=>{
    showToast('บันทึกคืนจากกองกลางแล้ว');
    closeDialogById('tripReimbursementDialog');
    if(projectById()?.id===edit.projectId){
      renderProjectDetail();
      openProjectExpenseDetail(edit.expenseId);
    }
  };
  try{
    const image=await compressImage(file,1000,.75,170000);
    await saveTripExpenseChange(project,{action:'reimburse-expense',id:edit.expenseId,requestId:edit.requestId,
      holderId:edit.holderId,cents,date,image},(data,target)=>{
      const expense=target.expenses?.find(item=>item.id===edit.expenseId);
      if(!expense)return;
      const records=tripReimbursements.expenseReimbursements(expense);
      if(!records.some(item=>item.id===data.reimbursement.id))expense.reimbursements=[...records,data.reimbursement];
    });
    showSaved();
  }catch(error){
    const current=projectById();
    const expense=current?.id===edit.projectId&&current.expenses?.find(item=>item.id===edit.expenseId);
    if(expense&&tripReimbursements.expenseReimbursements(expense).some(item=>item.id===edit.requestId)){
      showSaved();
    }else{
      const limit=expense&&tripReimbursements.reimbursementLimit(current,expense);
      const sameHolder=limit?.holderId===edit.holderId;
      if(sameHolder)showReimbursementLimit(current,expense,limit);
      status.textContent=limit&&!sameHolder?'ผู้ถือกองกลางเปลี่ยนแล้ว กรุณาเปิดรายละเอียดใหม่':error.message;
    }
  }finally{
    reimbursementSubmit.disabled=reimbursementClose.disabled=fieldset.disabled=false;
  }
});
let tripSplitEdit;
function openTripSplitEditor(project,expense){
  tripSplitEdit={projectId:project.id,expenseId:expense.id};
  const base=expenseBaseAmount(expense),original=Number(expense.amount);
  const shares=new Map((expense.originalShares||expense.shares?.map(item=>({
    memberId:item.memberId,amount:Number(item.amount)/base*original
  }))||[]).map(item=>[item.memberId,item.amount]));
  const equal=original/shares.size;
  $('tripSplitMode').value=[...shares.values()].some(amount=>Math.abs(amount-equal)>0.005)?'custom':'equal';
  $('tripSplitTitle').textContent=expense.name+' · '+projectCurrency({currency:expense.currency||project.currency},original);
  $('tripSplitMembers').innerHTML=project.members.filter(member=>member.active!==false||shares.has(member.id)).map(member=>`
    <label class="trip-split-member"><input type="checkbox" name="member" value="${escapeHtml(member.id)}" ${shares.has(member.id)?'checked':''}>
    ${escapeHtml(member.name)}${member.active===false?' (ออกจากทริปแล้ว)':''}
    <input type="number" min="0" step="any" aria-label="ยอดหารของ ${escapeHtml(member.name)}" value="${escapeHtml(shares.get(member.id)??'')}"></label>
  `).join('');
  $('tripSplitStatus').textContent='';
  updateTripSplitFields();
  closeDialogById('detailDialog');
  openDialogById('tripSplitDialog');
}
function updateTripSplitFields(){
  const custom=$('tripSplitMode').value==='custom';
  $('tripSplitMembers').querySelectorAll('.trip-split-member').forEach(row=>{
    const amount=row.querySelector('[type=number]');
    amount.hidden=!custom;
    amount.disabled=!custom||!row.querySelector('[type=checkbox]').checked;
    amount.required=!amount.disabled;
  });
}
$('tripSplitMode').addEventListener('change',updateTripSplitFields);
$('tripSplitMembers').addEventListener('change',updateTripSplitFields);
$('tripSplitForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const project=projectById(),edit=tripSplitEdit,status=$('tripSplitStatus');
  if(!edit||project?.id!==edit.projectId)return;
  const checked=[...$('tripSplitMembers').querySelectorAll(':checked')];
  if(!checked.length){status.textContent='เลือกผู้ร่วมหารอย่างน้อยหนึ่งคน';return;}
  const body={action:'edit-expense-split',id:edit.expenseId,members:checked.map(input=>input.value)};
  if($('tripSplitMode').value==='custom')body.amounts=checked.map(input=>Number(input.closest('label').querySelector('[type=number]').value));
  const button=event.currentTarget.querySelector('[type=submit]');
  if(button.disabled)return;
  button.disabled=true;
  status.textContent='กำลังบันทึก…';
  try{
    await saveTripExpenseChange(project,body,(data,target)=>{
      const expense=target.expenses.find(item=>item.id===edit.expenseId);
      expense.shares=data.shares;expense.originalShares=data.originalShares;
    });
    closeDialogById('tripSplitDialog');
    if(projectById()===project){
      renderProjectDetail();
      openProjectExpenseDetail(edit.expenseId);
    }
    showToast('บันทึกคนหารแล้ว');
  }catch(error){status.textContent=error.message}
  finally{button.disabled=false}
});
async function saveTripExpenseChange(project,body,apply){
  if(cloudDirty||cloudSaving||cloudVersion===null)throw new Error('รอให้ข้อมูลบันทึกเสร็จ แล้วลองใหม่');
  cloudSaving=true;
  let conflict=false;
  try{
    const {res,data}=await fetchJsonWithTimeout('/api/cloud/state',{
      method:'PATCH',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...body,projectId:project.id,version:cloudVersion})
    });
    conflict=res.status===409;
    if(!res.ok)throw Object.assign(new Error(data.error||(res.status===413
      ? 'ขนาดรูปแนบรวมใหญ่เกินไป กรุณาลดจำนวนรูปแล้วลองใหม่' : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง')), {status:res.status});
    cloudVersion=data.version;
    const savedProject=cloudBaseline?.projects?.find(item=>item.id===project.id);
    if(savedProject)apply(data,savedProject,cloudBaseline);
    apply(data,project,cloudStateSnapshot());
    if(!cloudDirty)writeCloudCache(cloudStateSnapshot());
  }finally{
    cloudSaving=false;
    if(cloudSaveAgain){cloudSaveAgain=false;queueCloudSave();}
    if(conflict)await refreshProjectInbox();
  }
}
function deleteProjectExpense(id){
  const p=projectById();
  if(p.status!=='active')return alert('โปรเจกต์นี้ไม่อยู่ในสถานะใช้งาน');
  if(tripReimbursements.expenseReimbursements(p.expenses.find(item=>item.id===id)).length)return alert('รายการนี้มีประวัติคืนจากกองกลางแล้ว');
  if(!confirm('ลบรายการนี้หรือไม่?'))return;
  p.expenses=p.expenses.filter(e=>e.id!==id);saveProjects();renderProjectDetail();
}
function projectSettlementRecords(p,{includeVoid=false}={}){
  if(!Array.isArray(p?.settlements))p.settlements=[];
  return p.settlements.filter(item=>{
    const amount=Number(item?.amount||0);
    if(!item?.fromId||!item?.toId||item.fromId===item.toId||!Number.isFinite(amount)||amount<=0)return false;
    return includeVoid||item.status!=='void';
  });
}
function projectSettlementMemberName(p,id,fallback='-'){
  return p?.members?.find(m=>m.id===id)?.name||fallback||id||'-';
}
function projectSettlementGroupId(project,id){
  return projectPaymentPair(project,id)?.[0]||id;
}
function projectSettlementGroupName(project,id,fallback){
  const pair=projectPaymentPair(project,id);
  return pair?pair.map(memberId=>projectSettlementMemberName(project,memberId)).join(' + '):projectSettlementMemberName(project,id,fallback);
}
function projectSettlementMemberOptions(p,selected=''){
  return (p.members||[]).filter(m=>projectSettlementGroupId(p,m.id)===m.id).map(m=>
    `<option value="${escapeHtml(m.id)}" ${m.id===projectSettlementGroupId(p,selected)?'selected':''}>${escapeHtml(projectSettlementGroupName(p,m.id))}</option>`
  ).join('');
}
function projectSettlementMethodLabel(method){return {transfer:'โอนเงิน',cash:'เงินสด',wallet:'Wallet / QR',other:'อื่น ๆ'}[method]||'อื่น ๆ'}
function calculateProjectBalances(p){
  const map={};
  (p.members||[]).forEach(m=>map[m.id]={member:m,personalPaid:0,centralContributed:0,owed:0,centralCustody:0,settlementPaid:0,settlementReceived:0,paid:0,net:0});
  const isTrip=!!(p&&(p.type==='international_trip'||p.travelPlan));
  const t=isTrip?ensureTravelPlan(p):null;

  // ค่าใช้จ่ายสร้างภาระรับผิดชอบตาม shares เสมอ ส่วนเงินที่จ่ายจริงแยกเป็นส่วนตัว/กองกลาง
  (p.expenses||[]).forEach(e=>{
    const base=expenseBaseAmount(e);
    (e.shares||[]).forEach(share=>{if(map[share.memberId])map[share.memberId].owed+=Number(share.amount||0)});
    if(isTrip&&e.fundSource==='central'){
      const custodianId=e.payerId||defaultTripFundHolderId(p,t);
      if(map[custodianId])map[custodianId].centralCustody-=base;
    }else if(map[e.payerId])map[e.payerId].personalPaid+=base;
    for(const record of tripReimbursements.expenseReimbursements(e)){
      const value=record.cents/100;
      if(map[e.payerId])map[e.payerId].personalPaid-=value;
      if(map[record.holderId])map[record.holderId].centralCustody-=value;
    }
  });

  if(isTrip){
    (t.fundContributions||[]).forEach(item=>{
      const base=tripContributionBaseAmount(item);
      if(map[item.contributorId])map[item.contributorId].centralContributed+=base;
      const receiverId=item.receivedById||defaultTripFundHolderId(p,t);
      if(map[receiverId])map[receiverId].centralCustody+=base;
    });
  }

  Object.values(map).forEach(x=>{
    x.paid=x.personalPaid+x.centralContributed;
    x.net=x.paid-x.owed-x.centralCustody;
  });

  // เงินที่สมาชิกโอนเคลียร์กันแล้วไม่ใช่รายรับ/รายจ่ายใหม่ แต่ลดลูกหนี้-เจ้าหนี้ของทั้งสองฝ่าย
  projectSettlementRecords(p).forEach(item=>{
    const amount=Number(item.amount||0);
    if(map[item.fromId]){map[item.fromId].settlementPaid+=amount;map[item.fromId].net+=amount}
    if(map[item.toId]){map[item.toId].settlementReceived+=amount;map[item.toId].net-=amount}
  });
  return map;
}
function renderProjectBalances(){
  const p=projectById(),map=calculateProjectBalances(p),isTrip=!!(p&&(p.type==='international_trip'||p.travelPlan));
  $('projectBalances').innerHTML=Object.values(map).map(x=>{
    const settled=[];
    if(x.settlementPaid>0.005)settled.push(`เคลียร์แล้วจ่าย ${projectCurrency(p,x.settlementPaid)}`);
    if(x.settlementReceived>0.005)settled.push(`เคลียร์แล้วรับ ${projectCurrency(p,x.settlementReceived)}`);
    if(!isTrip){
      return `<div class="member-balance"><div><strong>${escapeHtml(x.member.name)}</strong><div class="muted">จ่ายจริง ${projectCurrency(p,x.personalPaid)} · รับผิดชอบ ${projectCurrency(p,x.owed)}${settled.length?` · ${settled.join(' · ')}`:''}</div></div><strong class="${x.net>=0?'income':'expense'}">${x.net>=0?'ต้องได้คืน ':'ต้องจ่าย '}${projectCurrency(p,Math.abs(x.net))}</strong></div>`;
    }
    const custody=x.centralCustody>0.005
      ?`<span>ถือกองกลาง ${projectCurrency(p,x.centralCustody)}</span>`
      :x.centralCustody<-0.005?`<span>สำรองแทนกองกลาง ${projectCurrency(p,Math.abs(x.centralCustody))}</span>`:'';
    return `<div class="member-balance"><div><strong>${escapeHtml(x.member.name)}</strong><div class="member-balance-breakdown"><span>จ่ายส่วนตัว ${projectCurrency(p,x.personalPaid)}</span><span>ส่งเข้ากองกลาง ${projectCurrency(p,x.centralContributed)}</span><span>รับผิดชอบ ${projectCurrency(p,x.owed)}</span>${custody}${settled.map(v=>`<span>${escapeHtml(v)}</span>`).join('')}</div></div><strong class="${x.net>=0?'income':'expense'}">${x.net>=0?'ควรได้รับสุทธิ ':'ต้องจ่ายสุทธิ '}${projectCurrency(p,Math.abs(x.net))}</strong></div>`;
  }).join('')||'<div class="empty">ยังไม่มีสมาชิก</div>';
  if(isTrip)$('projectBalances').insertAdjacentHTML('afterbegin','<div class="project-accounting-note">ยอดสุทธิรวมเงินส่วนตัว เงินกองกลาง เงินคงเหลือที่ผู้ถือเงินกำลังถือ และยอดที่สมาชิกเคลียร์กันไปแล้ว หน้ารายการโอนจะรวมยอดให้สมาชิกที่ตั้งเป็นคู่จ่ายร่วม</div>');
}
function calculateProjectSettlementGroups(project){
  const groups=new Map();
  for(const balance of Object.values(calculateProjectBalances(project))){
    const id=projectSettlementGroupId(project,balance.member.id);
    if(!groups.has(id))groups.set(id,{id,name:projectSettlementGroupName(project,id),net:0});
    groups.get(id).net+=balance.net;
  }
  return groups;
}
function calculateSettlements(p){
  const vals=[...calculateProjectSettlementGroups(p).values()];
  const creditors=vals.filter(x=>x.net>0.005).map(x=>({id:x.id,name:x.name,amount:x.net})).sort((a,b)=>b.amount-a.amount);
  const debtors=vals.filter(x=>x.net<-0.005).map(x=>({id:x.id,name:x.name,amount:-x.net})).sort((a,b)=>b.amount-a.amount);
  const result=[];let i=0,j=0;
  while(i<debtors.length&&j<creditors.length){
    const amount=Math.min(debtors[i].amount,creditors[j].amount);
    result.push({fromId:debtors[i].id,from:debtors[i].name,toId:creditors[j].id,to:creditors[j].name,amount});
    debtors[i].amount-=amount;creditors[j].amount-=amount;
    if(debtors[i].amount<0.005)i++;
    if(creditors[j].amount<0.005)j++;
  }
  return result;
}
function tripReportData(project){
  const expenses=(project.expenses||[]).slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  const categories=new Map();
  let total=0;
  expenses.forEach(expense=>{
    const value=expenseBaseAmount(expense);
    const category=expense.categoryPath?.[0]||expense.category||'ไม่ระบุหมวด';
    const group=categories.get(category)||{name:category,count:0,value:0};
    group.count++;
    group.value+=value;
    categories.set(category,group);
    total+=value;
  });
  const transfers=calculateSettlements(project);
  const payments=projectSettlementRecords(project).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const members=Object.values(calculateProjectBalances(project));
  const grouped=[...calculateProjectSettlementGroups(project).values()];
  return {
    expenses,categories:[...categories.values()].sort((a,b)=>b.value-a.value),total,transfers,payments,members,
    outstanding:transfers.reduce((sum,transfer)=>sum+transfer.amount,0),
    settled:payments.reduce((sum,payment)=>sum+Number(payment.amount),0),
    difference:grouped.reduce((sum,item)=>sum+item.net,0),
    pending:project.pending?.length||0
  };
}
function renderTripReport(){
  const project=projectById();
  if(!project)return;
  const report=tripReportData(project);
  const money=value=>escapeHtml(projectCurrency(project,value));
  const text=value=>escapeHtml(String(value??'—'));
  const table=(title,headers,rows,empty)=>`<section class="trip-report-section"><h3>${title}</h3>${rows.length?
    `<div class="trip-report-scroll"><table><thead><tr>${headers.map(header=>`<th scope="col">${header}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:
    `<p class="muted">${empty}</p>`}</section>`;
  const dates=[project.start,project.end].filter(Boolean).join(' ถึง ');
  const state=project.status==='closed'?'ปิดทริปแล้ว':project.status==='cancelled'?'ยกเลิกทริป':'ทริปยังเปิดอยู่';
  const plan=project.travelPlan;
  const fund=plan?tripFundSummary(project,plan):null;
  $('tripReport').innerHTML=`
    <header class="trip-report-header"><h2>${text(project.name)}</h2><p>${text([dates,state].filter(Boolean).join(' · '))}</p></header>
    <div class="trip-report-metrics">
      <div><span>ใช้จ่ายจริง · ${report.expenses.length} รายการ</span><strong>${money(report.total)}</strong></div>
      <div><span>โอนเคลียร์แล้ว</span><strong>${money(report.settled)}</strong></div>
      <div><span>ยังต้องโอนคืน</span><strong>${money(report.outstanding)}</strong></div>
    </div>
    ${report.pending?`<p class="notice">มี ${report.pending} รายการรอตรวจสอบ ยอดด้านล่างยังไม่รวมรายการเหล่านี้</p>`:''}
    ${Math.abs(report.difference)>0.01?`<p class="notice">ยอดรวมของสมาชิกต่างกัน ${money(Math.abs(report.difference))} กรุณาตรวจรายการแบ่งยอดก่อนใช้รายงานเคลียร์ทริป</p>`:''}
    ${table('ใครต้องโอนคืนใคร',['ผู้จ่าย','ผู้รับ','ยอดคงค้าง'],report.transfers.map(item=>[text(item.from),text(item.to),money(item.amount)]),'ไม่มีรายการที่ต้องโอนคืน')}
    ${table('ค่าใช้จ่ายแยกตามหมวด',['หมวด','จำนวนรายการ','ยอดรวม'],report.categories.map(item=>[text(item.name),item.count,money(item.value)]),'ยังไม่มีค่าใช้จ่าย')}
    ${fund?table('เงินกองกลาง',['รับเข้า','ใช้จากกองกลาง','คืนจากกองกลาง (รวมในยอดใช้)','คงเหลือ'],[[money(fund.total),money(fund.spent),money(fund.reimbursed),money(fund.balance)]],''):''}
    ${fund?.reimbursed?table('ประวัติคืนจากกองกลาง',['วันที่','รายการ','ผู้คืน','ผู้รับ','ยอดคืน'],report.expenses.flatMap(expense=>tripReimbursements.expenseReimbursements(expense).map(record=>[
      text(record.date),text(expense.name),text(tripMemberName(project,record.holderId)),text(tripMemberName(project,expense.payerId)),money(record.cents/100)
    ])),''):''}
    ${table('ยอดที่สมาชิกสำรองจ่าย',['สมาชิก','สำรองจ่ายส่วนตัวคงเหลือ','ส่งเข้ากองกลาง','ส่วนที่รับผิดชอบ'],report.members.map(item=>[text(item.member.name),money(item.personalPaid),money(item.centralContributed),money(item.owed)]),'ยังไม่มีสมาชิก')}
    ${table('รายการค่าใช้จ่ายทั้งหมด',['วันที่','รายการ','ผู้จ่าย / แหล่งเงิน','ยอดในสกุลหลัก'],report.expenses.map(item=>[text(item.date),text(item.name),text(item.fundSource==='central'?'เงินกองกลาง':projectSettlementMemberName(project,item.payerId)),money(expenseBaseAmount(item))]),'ยังไม่มีค่าใช้จ่าย')}
    ${table('รายการที่โอนแล้ว',['วันที่','ผู้จ่าย','ผู้รับ','ยอดชำระ'],report.payments.map(item=>[text(item.date),text(projectSettlementGroupName(project,item.fromId,item.fromName)),text(projectSettlementGroupName(project,item.toId,item.toName)),money(Number(item.amount))]),'ยังไม่มีประวัติการชำระ')}
  `;
}
function printTripReport(){
  renderTripReport();
  document.body.classList.add('printing-trip-report');
  window.addEventListener('afterprint',()=>document.body.classList.remove('printing-trip-report'),{once:true});
  window.print();
}
function projectSettlementTransferTotal(p){return calculateSettlements(p).reduce((sum,row)=>sum+Number(row.amount||0),0)}
function projectSettlementStats(p){
  const completed=projectSettlementRecords(p).reduce((sum,item)=>sum+Number(item.amount||0),0);
  const outstanding=projectSettlementTransferTotal(p);
  const total=completed+outstanding;
  return {completed,outstanding,total,percent:total>0?Math.min(100,completed/total*100):(completed>0?100:0),count:projectSettlementRecords(p).length};
}
function renderProjectSettlementProgress(){
  const p=projectById(),el=$('projectSettlementProgress');if(!p||!el)return;
  const stats=projectSettlementStats(p);
  if(stats.total<=0.005){el.innerHTML=`<div class="settlement-progress-head"><div><h3>สถานะการเคลียร์ยอด</h3><div class="muted" style="margin-top:4px">ตอนนี้ยังไม่มียอดค้างระหว่างสมาชิก</div></div><div class="settlement-progress-amount"><strong class="income">✓ เรียบร้อย</strong><span>${stats.count} รายการชำระ</span></div></div>`;return}
  el.innerHTML=`<div class="settlement-progress-head"><div><h3>สถานะการเคลียร์ยอด</h3><div class="muted" style="margin-top:4px">ติดตามยอดที่จ่ายแล้วและยอดที่ยังต้องเคลียร์</div></div><div class="settlement-progress-amount"><strong>${Math.round(stats.percent)}%</strong><span>เคลียร์แล้ว</span></div></div><div class="settlement-progress-track"><div style="width:${stats.percent}%"></div></div><div class="settlement-progress-meta"><span>ชำระแล้ว <strong class="income">${projectCurrency(p,stats.completed)}</strong></span><span>คงเหลือ <strong class="expense">${projectCurrency(p,stats.outstanding)}</strong></span><span>${stats.count} รายการชำระ</span></div>`;
}
function renderProjectSettlements(){
  const p=projectById(),rows=calculateSettlements(p),isTrip=!!(p&&(p.type==='international_trip'||p.travelPlan));
  let context='';
  if(isTrip){
    const t=ensureTravelPlan(p),fund=tripFundSummary(p,t),holderId=defaultTripFundHolderId(p,t),holder=holderId?tripMemberName(p,holderId):'-';
    const balanceLabel=fund.balance>=0?`คงเหลือ ${projectCurrency(p,fund.balance)}`:`ใช้เกินกองกลาง ${projectCurrency(p,Math.abs(fund.balance))}`;
    context=`<div class="trip-settlement-context"><strong>สรุปนี้รวมเงินกองกลางและยอดที่เคลียร์แล้ว</strong><div class="muted" style="margin-top:4px">รับเข้ากองกลาง ${projectCurrency(p,fund.total)} · ใช้จากกองกลาง ${projectCurrency(p,fund.spent)} · ${balanceLabel} · ผู้ถือเงิน ${escapeHtml(holder)}</div></div>`;
  }
  const list=rows.length?rows.map(s=>`<div class="settlement-task"><div class="settlement-task-main"><button type="button" class="settlement-check" role="checkbox" aria-checked="false" title="ติ๊กว่าชำระเต็มยอดแล้ว" onclick="confirmProjectSettlementFull('${s.fromId}','${s.toId}',${Number(s.amount)})">✓</button><div class="settlement-route"><strong>${escapeHtml(s.from)}</strong><span class="settlement-route-arrow">→</span><strong>${escapeHtml(s.to)}</strong><div class="muted">ยอดที่แนะนำสำหรับเคลียร์ตอนนี้</div></div><div class="settlement-task-amount"><strong>${projectCurrency(p,s.amount)}</strong><span>คงค้าง</span></div></div><div class="settlement-task-actions"><button class="btn btn-primary" type="button" onclick="confirmProjectSettlementFull('${s.fromId}','${s.toId}',${Number(s.amount)})">✓ ชำระครบ</button><button class="btn btn-light" type="button" onclick="openProjectSettlementPayment('${s.fromId}','${s.toId}',${Number(s.amount)})">จ่ายบางส่วน</button><button class="btn btn-light" type="button" onclick="openProjectSettlementPayment('${s.fromId}','${s.toId}')">เปลี่ยนคู่ชำระ</button></div></div>`).join(''):'<div class="empty">✓ ไม่มีเงินต้องโอนระหว่างกัน ณ ตอนนี้</div>';
  $('projectSettlements').innerHTML=context+list;
}
function projectSettlementPairLimit(p,fromId,toId){
  const groups=calculateProjectSettlementGroups(p);
  const from=groups.get(projectSettlementGroupId(p,fromId)),to=groups.get(projectSettlementGroupId(p,toId));
  const fromDue=from?Math.max(0,-Number(from.net||0)):0,toDue=to?Math.max(0,Number(to.net||0)):0;
  return {fromDue,toDue,limit:from&&to&&from!==to?Math.min(fromDue,toDue):0};
}
function updateProjectSettlementDialog({resetAmount=false}={}){
  const p=projectById();if(!p)return;
  const fromId=$('projectSettlementFrom')?.value||'',toId=$('projectSettlementTo')?.value||'';
  const info=projectSettlementPairLimit(p,fromId,toId);projectSettlementDialogContext={fromId,toId,limit:info.limit};
  const hint=$('projectSettlementDialogHint'),amount=$('projectSettlementAmount'),save=$('projectSettlementSaveBtn');
  if(resetAmount&&amount)amount.value=info.limit>0.005?Number(info.limit.toFixed(2)):'';
  const fromName=projectSettlementGroupName(p,fromId),toName=projectSettlementGroupName(p,toId);
  if(!fromId||!toId||fromId===toId){hint.className='settlement-dialog-hint invalid';hint.textContent='กรุณาเลือกผู้จ่ายและผู้รับคนละคน';if(save)save.disabled=true;return}
  if(info.limit<=0.005){hint.className='settlement-dialog-hint invalid';hint.innerHTML=`คู่นี้ไม่ใช่ทิศทางยอดค้างปัจจุบัน — ${escapeHtml(fromName)} ไม่มีหนี้ที่ต้องจ่ายให้ฝั่งเจ้าหนี้ หรือ ${escapeHtml(toName)} ไม่มียอดที่ต้องรับ`;if(save)save.disabled=true;return}
  hint.className='settlement-dialog-hint valid';hint.innerHTML=`${escapeHtml(fromName)} ยังต้องจ่ายรวม ${projectCurrency(p,info.fromDue)} · ${escapeHtml(toName)} ยังควรได้รับรวม ${projectCurrency(p,info.toDue)}<br><strong>ยอดสูงสุดที่บันทึกสำหรับคู่นี้: ${projectCurrency(p,info.limit)}</strong>`;
  if(save)save.disabled=false;
}
function openProjectSettlementPayment(fromId='',toId='',amount=''){
  const p=projectById();if(!p)return;if(p.status==='cancelled')return alert('โปรเจกต์นี้ถูกยกเลิกแล้ว');
  const rows=calculateSettlements(p),fallback=rows[0]||{};
  const groupIds=[...calculateProjectSettlementGroups(p).keys()];
  fromId=fromId||fallback.fromId||groupIds[0]||'';
  toId=toId||fallback.toId||groupIds.find(id=>id!==projectSettlementGroupId(p,fromId))||'';
  $('projectSettlementFrom').innerHTML=projectSettlementMemberOptions(p,fromId);$('projectSettlementTo').innerHTML=projectSettlementMemberOptions(p,toId);
  $('projectSettlementDate').value=today();$('projectSettlementMethod').value='transfer';$('projectSettlementNote').value='';
  updateProjectSettlementDialog({resetAmount:!amount});if(amount)$('projectSettlementAmount').value=Number(amount).toFixed(2);
  openDialogById('projectSettlementDialog');
}
function setProjectSettlementFraction(fraction){
  const limit=Number(projectSettlementDialogContext.limit||0);if(limit<=0)return;
  $('projectSettlementAmount').value=(limit*Math.max(0,Math.min(1,Number(fraction||0)))).toFixed(2);
}
function swapProjectSettlementMembers(){
  const from=$('projectSettlementFrom'),to=$('projectSettlementTo');if(!from||!to)return;
  const a=from.value;from.value=to.value;to.value=a;updateProjectSettlementDialog({resetAmount:true});
}
function recordProjectSettlementPayment({fromId,toId,amount,date=today(),method='transfer',note=''}){
  const p=projectById();if(!p)return false;if(p.status==='cancelled'){alert('โปรเจกต์นี้ถูกยกเลิกแล้ว');return false}
  const info=projectSettlementPairLimit(p,fromId,toId),value=Number(amount||0);
  if(!Number.isFinite(value)||value<=0){alert('กรุณาระบุยอดชำระมากกว่า 0');return false}
  if(info.limit<=0.005){alert('คู่นี้ไม่มีทิศทางยอดค้างให้ชำระแล้ว กรุณาเลือกผู้จ่ายและผู้รับใหม่');return false}
  if(value>info.limit+0.01){alert(`ยอดชำระสูงกว่ายอดที่คู่นี้สามารถเคลียร์ได้ (${projectCurrency(p,info.limit)})`);return false}
  if(!Array.isArray(p.settlements))p.settlements=[];
  p.settlements.push({id:newId(),fromId,toId,fromName:projectSettlementGroupName(p,fromId),toName:projectSettlementGroupName(p,toId),amount:value,date:date||today(),method,note:String(note||'').trim(),status:'completed',createdAt:new Date().toISOString(),createdBy:activeUser||''});
  saveProjects();renderProjectBalances();renderProjectSettlements();renderProjectSettlementProgress();renderProjectSettlementHistory();renderProjectSettlementHeadline();
  return true;
}
function saveProjectSettlementPayment(){
  const fromId=$('projectSettlementFrom').value,toId=$('projectSettlementTo').value,amount=Number($('projectSettlementAmount').value||0);
  const btn=$('projectSettlementSaveBtn');if(btn?.disabled)return;
  if(recordProjectSettlementPayment({fromId,toId,amount,date:$('projectSettlementDate').value||today(),method:$('projectSettlementMethod').value,note:$('projectSettlementNote').value})){
    closeDialogById('projectSettlementDialog');showToast(amount+0.005>=projectSettlementDialogContext.limit?'บันทึกว่าชำระครบแล้ว':'บันทึกการชำระบางส่วนแล้ว');
  }
}
function confirmProjectSettlementFull(fromId,toId,amount){
  const p=projectById();if(!p)return;const info=projectSettlementPairLimit(p,fromId,toId),value=Math.min(Number(amount||0),info.limit);
  if(value<=0.005)return renderProjectSettlements();
  const from=projectSettlementGroupName(p,fromId),to=projectSettlementGroupName(p,toId);
  if(!confirm(`ยืนยันว่า ${from} จ่ายให้ ${to} จำนวน ${projectCurrency(p,value)} แล้วหรือไม่?`))return;
  if(recordProjectSettlementPayment({fromId,toId,amount:value,date:today(),method:'transfer',note:'ชำระเต็มยอดจากสรุป'}))showToast('✓ เคลียร์ยอดรายการนี้แล้ว');
}
function voidProjectSettlement(id){
  const p=projectById();if(!p)return;const item=(p.settlements||[]).find(x=>x.id===id);if(!item||item.status==='void')return;
  if(!confirm(`ยกเลิกรายการชำระ ${projectCurrency(p,item.amount)} หรือไม่? ยอดค้างจะถูกคำนวณกลับให้อัตโนมัติ`))return;
  item.status='void';item.voidedAt=new Date().toISOString();item.voidedBy=activeUser||'';saveProjects();renderProjectBalances();renderProjectSettlements();renderProjectSettlementProgress();renderProjectSettlementHistory();renderProjectSettlementHeadline();showToast('ยกเลิกรายการชำระแล้ว');
}
function renderProjectSettlementHistory(){
  const p=projectById(),el=$('projectSettlementHistory');if(!p||!el)return;
  const rows=projectSettlementRecords(p,{includeVoid:true}).slice().sort((a,b)=>String(b.createdAt||b.date||'').localeCompare(String(a.createdAt||a.date||'')));
  el.innerHTML=rows.length?rows.map(item=>{
    const isVoid=item.status==='void',from=projectSettlementGroupName(p,item.fromId,item.fromName),to=projectSettlementGroupName(p,item.toId,item.toName);
    return `<div class="settlement-history-row ${isVoid?'void':''}"><div class="settlement-history-icon">${isVoid?'↶':'✓'}</div><div><strong>${escapeHtml(from)} → ${escapeHtml(to)}</strong><div class="muted">${escapeHtml(item.date||'-')} · ${escapeHtml(projectSettlementMethodLabel(item.method))}${item.note?` · ${escapeHtml(item.note)}`:''}${isVoid?' · ยกเลิกแล้ว':''}</div></div><div class="settlement-history-amount"><strong>${projectCurrency(p,item.amount)}</strong><span class="muted">${isVoid?'ไม่นับในยอด':'ชำระแล้ว'}</span></div><div class="settlement-history-actions">${item.images?.some(isSafeTripImage)?`<button class="btn btn-light" type="button" data-settlement-proof="${escapeHtml(item.id)}">ดูสลิป</button>`:''}${isVoid?'':`<button class="btn btn-danger" type="button" onclick="voidProjectSettlement('${item.id}')">ยกเลิก</button>`}</div></div>`;
  }).join(''):'<div class="empty">ยังไม่มีประวัติการชำระระหว่างสมาชิก</div>';
  el.querySelectorAll('[data-settlement-proof]').forEach(button=>{
    const item=rows.find(entry=>entry.id===button.dataset.settlementProof);
    button.onclick=()=>openTripImage(item.images.find(isSafeTripImage));
  });
}
$('projectSettlementFrom')?.addEventListener('change',()=>updateProjectSettlementDialog({resetAmount:true}));
$('projectSettlementTo')?.addEventListener('change',()=>updateProjectSettlementDialog({resetAmount:true}));
$('projectSettlementSwap')?.addEventListener('click',swapProjectSettlementMembers);
$('projectSettlementAmount')?.addEventListener('input',()=>{
  const btn=$('projectSettlementSaveBtn'),value=Number($('projectSettlementAmount').value||0),limit=Number(projectSettlementDialogContext.limit||0);
  if(btn)btn.disabled=limit<=0.005||value<=0||value>limit+0.01;
});
function renderProjectSettlementHeadline(){
  const p=projectById();if(!p)return;
  const isTrip=!!(p.type==='international_trip'||p.travelPlan);
  const fundMetric=$('projectTripFundMetric'),clearMetric=$('projectTripClearMetric'),headline=$('projectSettlementHeadline');
  fundMetric?.classList.toggle('hidden',!isTrip);clearMetric?.classList.toggle('hidden',!isTrip);headline?.classList.toggle('hidden',!isTrip);
  if(!isTrip)return;
  const t=ensureTravelPlan(p),fund=tripFundSummary(p,t),rows=calculateSettlements(p),clearTotal=rows.reduce((sum,row)=>sum+Number(row.amount||0),0);
  const holderId=defaultTripFundHolderId(p,t),holder=holderId?tripMemberName(p,holderId):'-';
  const fundValue=$('projectTripFundBalance'),fundLabel=$('projectTripFundMetricLabel'),clearValue=$('projectTripClearTotal');
  if(fundLabel)fundLabel.textContent=fund.balance>=0?'กองกลางคงเหลือ':'กองกลางใช้เกิน';
  if(fundValue){fundValue.textContent=projectCurrency(p,Math.abs(fund.balance));fundValue.className=`value ${fund.balance>=0?'income':'expense'}`}
  if(clearValue){clearValue.textContent=projectCurrency(p,clearTotal);clearValue.className=`value ${clearTotal>0.005?'expense':'income'}`}
  const preview=rows.slice(0,4).map(row=>`<div class="project-settlement-preview-row"><span><strong>${escapeHtml(row.from)}</strong> → ${escapeHtml(row.to)}</span><strong>${projectCurrency(p,row.amount)}</strong></div>`).join('');
  const more=rows.length>4?`<div class="muted" style="margin-top:6px">และอีก ${rows.length-4} รายการ</div>`:'';
  const fundBalanceText=fund.balance>=0?projectCurrency(p,fund.balance):`-${projectCurrency(p,Math.abs(fund.balance))}`;
  $('projectSettlementHeadlineBody').innerHTML=`<div class="project-settlement-headline-head"><div><strong style="font-size:17px">💰 สรุปเคลียร์ยอดทริป ณ ตอนนี้</strong><div class="muted">รวมทั้งเงินส่วนตัวและเงินกองกลางแล้ว</div></div></div><div class="project-settlement-headline-grid"><div><span>รับเข้ากองกลาง</span><strong>${projectCurrency(p,fund.total)}</strong></div><div><span>ใช้จากกองกลาง</span><strong>${projectCurrency(p,fund.spent)}</strong></div><div><span>${fund.balance>=0?'คงเหลือกับผู้ถือเงิน':'ใช้เกินกองกลาง'}</span><strong class="${fund.balance>=0?'income':'expense'}">${fundBalanceText}</strong></div></div><div class="muted">ผู้ถือเงิน: ${escapeHtml(holder)} · หากเคลียร์ตอนนี้ต้องโอนรวม ${projectCurrency(p,clearTotal)}</div>${preview||'<div class="empty" style="padding:12px 0">ตอนนี้ทุกคนเคลียร์กันพอดี</div>'}${more}<div class="project-accounting-note">หลักการคำนวณ: เงินที่สมาชิกส่งเข้ากองกลางนับเป็นเงินที่สมาชิกคนนั้นออกแล้ว ส่วนเงินกองกลางที่ยังเหลือจะนับเป็นเงินที่ผู้ถือเงินกำลังถือแทนกลุ่ม จึงไม่สร้างค่าใช้จ่ายซ้ำและสามารถสรุป “ใครต้องจ่ายใคร” ได้ในยอดเดียว</div>`;
}
function closeCurrentProject(){
  const p=projectById(); if(!p)return;
  if(p.status==='cancelled')return alert('โปรเจกต์ถูกยกเลิกแล้ว หากต้องการใช้งานอีกครั้งให้สร้างโปรเจกต์ใหม่');
  if(p.status==='closed'){ if(confirm('เปิดโปรเจกต์นี้อีกครั้งหรือไม่?'))p.status='active'; else return; }
  else{ if(!confirm('ปิดโปรเจกต์และล็อกการแก้ไขรายการหรือไม่?'))return;p.status='closed'; }
  saveProjects();renderProjectDetail();renderProjects();
  alert(p.status==='closed'?'ปิดโปรเจกต์แล้ว':'เปิดโปรเจกต์อีกครั้งแล้ว');
}
function cancelCurrentProject(){
  const p=projectById(); if(!p)return;
  if(p.status==='cancelled')return alert('โปรเจกต์นี้ยกเลิกแล้ว');
  if(!confirm('ยกเลิกโปรเจกต์นี้หรือไม่? ข้อมูลจะยังคงอยู่และสามารถลบได้หลังยกเลิก'))return;
  p.status='cancelled';saveProjects();renderProjectDetail();renderProjects();
  alert('ยกเลิกโปรเจกต์แล้ว สามารถกดลบโปรเจกต์ได้');
}
function deleteCancelledProject(){
  const p=projectById(); if(!p||p.status!=='cancelled')return;
  if(!confirm('ลบโปรเจกต์ที่ยกเลิกนี้ถาวรหรือไม่? ข้อมูลและรูปบิลทั้งหมดจะหายไป'))return;
  projects=projects.filter(x=>x.id!==p.id);currentProjectId=null;saveProjects();renderProjects();showPage('projects');
}

$('closeProjectBtn')?.addEventListener('click',closeCurrentProject);
$('cancelProjectBtn')?.addEventListener('click',cancelCurrentProject);
$('deleteCancelledProjectBtn')?.addEventListener('click',deleteCancelledProject);

let inboxRefreshing=false;
setInterval(()=>{
  if(!document.hidden&&!$('projectDetail').classList.contains('hidden')&&!$('projectTabPending').classList.contains('hidden'))refreshProjectInbox();
},10000);
async function refreshProjectInbox(){
  if(inboxRefreshing||cloudDirty||cloudSaving||cloudVersion===null)return;
  inboxRefreshing=true;
  const edits=cloudEditCount;
  try{
    const {res,data}=await fetchJsonWithTimeout('/api/cloud/state?version='+encodeURIComponent(cloudVersion),{cache:'no-store'});
    if(!res.ok||!data.exists)throw new Error(data.error||'โหลดรายการใหม่ไม่ได้');
    if(data.unchanged||cloudDirty||cloudSaving||edits!==cloudEditCount||data.version<=cloudVersion)return;
    cloudVersion=data.version;
    applyCloudState(data.state);
    cloudBaseline=structuredClone(cloudStateSnapshot());
    writeCloudCache(cloudStateSnapshot());
    renderAll();
    if(projectById())renderProjectDetail();
    else showPage('projects');
  }catch(err){reportRuntimeError(err.message,err)}
  finally{inboxRefreshing=false}
}
function openProjectShare(){
  const project=projectById();
  if(!project||project.owner!==activeUser)return alert('เฉพาะเจ้าของโปรเจกต์เท่านั้นที่แชร์ได้');
  $('projectShareLink').value='';
  openDialogById('projectShareDialog');
}
async function requestProjectShareLink(project){
  if(!project||project.owner!==activeUser)throw new Error('เฉพาะเจ้าของโปรเจกต์เท่านั้นที่แชร์ได้');
  if(cloudSaving||cloudVersion===null)throw new Error('กรุณารอให้ Cloud พร้อม');
  if(cloudDirty&&!(await saveCloudState()))throw new Error('กรุณาบันทึกโปรเจกต์ขึ้น Cloud ก่อน');
  const {res,data}=await fetchJsonWithTimeout('/api/project-share',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({projectId:project.id})
  });
  if(!res.ok||!data.token)throw new Error(data.error||'สร้างลิงก์ไม่ได้');
  const link=new URL(data.short?'/t':'/project-guest.html','https://expense-six-tau.vercel.app');
  link.hash=data.token;
  return link.href;
}
async function createProjectShareLink(){
  const project=projectById();
  try{
    const link=await requestProjectShareLink(project);
    if(projectById()?.id===project.id)$('projectShareLink').value=link;
  }catch(err){alert(err.message)}
}
async function copyProjectLink(){
  const input=$('projectShareLink');
  if(!input.value)return alert('กรุณากดสร้างลิงก์ก่อน');
  try{await navigator.clipboard.writeText(input.value);showToast('คัดลอกลิงก์แล้ว')}
  catch{input.select();showToast('เลือกลิงก์แล้ว กดคัดลอกได้เลย')}
}
function renderProjectItineraryAttachment(project){
  const name=project.sharedItinerary?.name;
  const button=$('tripAttachItinerary');
  button.hidden=project.owner!==activeUser||project.status==='cancelled';
  button.textContent=name?'อัปเดตกำหนดการ':'แนบกำหนดการ';
  $('projectShareFileName').textContent=name?'ไฟล์ปัจจุบัน '+name:'ยังไม่มีไฟล์กำหนดการ';
  $('projectItinerarySave').textContent=name?'อัปเดตไฟล์':'บันทึกไฟล์แนบ';
  $('projectItineraryRemove').hidden=!name;
}
function openProjectItineraryAttachment(){
  const project=projectById();
  if(!project||project.owner!==activeUser||project.status==='cancelled')return;
  closeDialogById('projectShareDialog');
  $('projectShareFile').value='';
  $('projectItineraryStatus').textContent='';
  renderProjectItineraryAttachment(project);
  openDialogById('projectItineraryAttachmentDialog');
}
async function uploadProjectItinerary(project,file){
  const {res,data}=await fetchJsonWithTimeout('/api/project-share',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'upload-itinerary',projectId:project.id,name:file.name,size:file.size})
  });
  if(!res.ok)throw new Error(data.error||'เตรียมอัปโหลดไฟล์ไม่สำเร็จ');
  const uploaded=await fetch(data.uploadUrl,{
    method:'PUT',headers:{'Content-Type':data.file.type,'Cache-Control':'max-age=0'},
    body:file,signal:AbortSignal.timeout(180000)
  });
  if(!uploaded.ok)throw new Error('อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่');
  return data.file;
}
async function updateProjectShareFile(remove=false){
  const project=projectById(),input=$('projectShareFile'),file=input.files[0];
  const status=$('projectItineraryStatus'),save=$('projectItinerarySave');
  if(!project||project.owner!==activeUser||project.status==='cancelled'||save.disabled)return;
  if(!remove&&(!file||!/\.(html?|pdf|jpe?g|png|webp|docx)$/i.test(file.name)||!file.size||file.size>25*1024*1024)){
    status.textContent='เลือกไฟล์ HTML, PDF, JPG, PNG, WebP หรือ DOCX ขนาดไม่เกิน 25 MB';
    return;
  }
  if(cloudSaving||cloudVersion===null){
    status.textContent='กรุณารอให้ Cloud พร้อม แล้วลองอีกครั้ง';
    return;
  }
  const controls=[input,save,$('projectItineraryRemove'),$('projectItineraryClose')];
  controls.forEach(control=>control.disabled=true);
  status.textContent='กำลังบันทึก…';
  try{
    const attachment=remove?null:await uploadProjectItinerary(project,file);
    if(projectById()!==project)return;
    if(cloudSaving)throw new Error('กำลังบันทึก Cloud กรุณาลองอีกครั้ง');
    const previous=project.sharedItinerary;
    const wasDirty=cloudDirty;
    project.sharedItinerary=attachment;
    queueCloudSave();
    const edits=cloudEditCount;
    clearTimeout(cloudSaveTimer);
    if(!(await saveCloudState())){
      project.sharedItinerary=previous;
      if(edits===cloudEditCount)cloudDirty=wasDirty;
      throw new Error('ยังบันทึกไฟล์ขึ้น Cloud ไม่สำเร็จ กรุณาตรวจสถานะ Cloud แล้วลองอีกครั้ง');
    }
    if(projectById()!==project)return;
    input.value='';
    renderProjectItineraryAttachment(project);
    status.textContent=remove?'นำไฟล์ออกแล้ว':'บันทึกแล้ว ผู้ร่วมทริปเปิดดูจากลิงก์เดิมได้';
  }catch(error){
    status.textContent=error.message;
  }finally{
    controls.forEach(control=>control.disabled=false);
  }
}
function revokeProjectShare(){
  const project=projectById();
  if(!project||project.owner!==activeUser||!confirm('ปิดลิงก์ที่แชร์ไว้ทั้งหมดของโปรเจกต์นี้หรือไม่?'))return;
  project.shareVersion=newId();
  $('projectShareLink').value='';
  queueCloudSave();
}
function renderProjectPending(){
  const project=projectById();
  updateTripInboxLabel(project);
  const owner=project.owner===activeUser;
  $('projectPending').innerHTML=(project.pending||[]).map(item=>{
    const member=id=>escapeHtml(project.members.find(m=>m.id===id)?.name||'-');
    const title=item.kind==='collection'?'เงินกองกลาง · '+escapeHtml((project.fundCollections||[]).find(round=>round.id===item.collectionId)?.name||''):item.kind==='payment'?'แจ้งโอนเงินให้ '+member(item.toId):escapeHtml(item.name);
    const buttons=owner?`<div class="actions"><button class="btn btn-primary" data-approve>อนุมัติ</button><button class="btn btn-danger" data-reject>ปฏิเสธ</button></div>`:'';
    return `<div class="list-row" data-request-id="${escapeHtml(item.id)}"><div><strong>${title}</strong><div>${escapeHtml(item.date)} · ผู้ส่ง ${member(item.submitterId)} · ${escapeHtml(projectCurrency(project,item.amount))}</div><div>${escapeHtml(item.note||'')}</div>${item.kind==='collection'?`<div class="muted">ลงยอดให้ ${item.allocations.map(entry=>member(entry.id)+' '+escapeHtml(projectCurrency(project,entry.cents/100))).join(' · ')}</div>`:''}${(item.images||[]).filter(isSafeTripImage).map(src=>`<button type="button" class="btn btn-light" data-review-image><img src="${escapeHtml(src)}" alt="เปิดดูหลักฐาน" loading="lazy" decoding="async" style="max-width:160px"></button>`).join('')}${owner&&item.kind==='payment'&&item.images?.some(isSafeTripImage)?'<button type="button" class="btn btn-light" data-copy-payment-proof>ส่งลิงก์สลิปให้ผู้รับ</button>':''}</div>${item.kind==='collection'&&owner?'<button type="button" class="btn btn-light" data-collection-slip>ดูสลิปกองกลาง</button>':''}${buttons}</div>`;
  }).join('')||'<div class="empty">ไม่มีรายการรอตรวจสอบ</div>';
  $('projectPending').querySelectorAll('[data-request-id]').forEach(row=>{
    row.querySelectorAll('[data-review-image]').forEach(button=>{
      button.onclick=()=>openTripImage(button.querySelector('img').src);
    });
    row.querySelector('[data-copy-payment-proof]')?.addEventListener('click',()=>copyPendingPaymentProof(project.id,row.dataset.requestId));
    row.querySelector('[data-collection-slip]')?.addEventListener('click',()=>openCollectionSlip(project.id,row.dataset.requestId));
    row.querySelector('[data-approve]')?.addEventListener('click',()=>reviewProjectRequest(row.dataset.requestId,true));
    row.querySelector('[data-reject]')?.addEventListener('click',()=>reviewProjectRequest(row.dataset.requestId,false));
  });
}
async function copyPendingPaymentProof(projectId,requestId){
  try{
    const {res,data}=await fetchJsonWithTimeout('/api/project-share',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'payment-proof-link',projectId,requestId})
    });
    if(!res.ok||!data.token)throw new Error(data.error||'สร้างลิงก์สลิปไม่สำเร็จ');
    const url=new URL('/t?proof=1','https://expense-six-tau.vercel.app');
    url.hash=data.token;
    try{await navigator.clipboard.writeText(url.href);showToast('คัดลอกลิงก์สลิปแล้ว ส่งให้ผู้รับโอนโดยตรง')}
    catch{window.prompt('คัดลอกลิงก์สลิปสำหรับผู้รับโอน',url.href)}
  }catch(error){alert(error.message)}
}
async function reviewProjectRequest(id,approve){
  const p=projectById(),item=p?.pending?.find(x=>x.id===id);
  if(!item||p.owner!==activeUser||p.status==='cancelled'||cloudSaving||cloudVersion===null)return;
  if(cloudDirty)return alert('กรุณารอให้ Cloud บันทึกรายการก่อนหน้าเสร็จ');
  if(!approve&&!confirm('ปฏิเสธรายการนี้หรือไม่?'))return;
  if(item.kind!=='collection'&&item.kind!=='payment'&&p.status==='active'){
    const status=$('projectPendingStatus');
    status.textContent=approve?'กำลังอนุมัติ…':'กำลังปฏิเสธ…';
    try{
      await saveTripExpenseChange(p,{action:'review-expense',id,approve},(data,target)=>{
        target.pending=target.pending.filter(entry=>entry.id!==id);
        if(data.expense)(target.expenses||=[]).unshift(structuredClone(data.expense));
      });
      if(projectById()===p)renderProjectDetail();
      status.textContent=approve?'อนุมัติแล้ว':'ปฏิเสธแล้ว';
    }catch(error){status.textContent=error.message}
    return;
  }
  const before=structuredClone(p);
  if(approve&&item.kind==='collection'){
    const round=(p.fundCollections||[]).find(entry=>entry.id===item.collectionId);
    if(!round||!p.members.some(member=>member.id===round.holderId)||!item.allocations?.length)return alert('ไม่พบรอบเก็บเงินหรือผู้ถือเงิน');
    const plan=ensureTravelPlan(p);
    if(!item.allocations.every(entry=>p.members.some(member=>member.id===entry.id)))return alert('ไม่พบสมาชิกในรายการนี้');
    for(const allocation of item.allocations){
      plan.fundContributions.unshift({id:newId(),collectionRequestId:id,collectionId:round.id,proofPath:item.proofPath,
        contributorId:allocation.id,receivedById:round.holderId,date:item.date,method:'transfer',amount:allocation.cents/100,
        currency:p.currency||'THB',exchangeRate:1,note:round.name,createdAt:item.createdAt});
    }
  }else if(approve&&item.kind==='payment'){
    if(!recordProjectSettlementPayment({fromId:item.submitterId,toId:item.toId,amount:item.amount,date:item.date,method:item.method,note:item.note}))return;
    p.settlements.at(-1).guestRequestId=id;
    if(item.images?.length)p.settlements.at(-1).images=item.images;
  }else if(approve){
    if(p.status!=='active')return alert('กรุณาเปิดโปรเจกต์ก่อนอนุมัติค่าใช้จ่าย');
    const ids=item.participantIds;
    if(!ids?.length||![...ids,item.payerId].every(mid=>p.members.some(m=>m.id===mid)))return alert('รายชื่อผู้ร่วมหารเปลี่ยนไป');
    const each=item.amount/ids.length;
    const shares=ids.map((memberId,i)=>({memberId,amount:i===ids.length-1?item.amount-each*(ids.length-1):each}));
    p.expenses.unshift({id:newId(),guestRequestId:id,date:item.date,amount:item.amount,currency:p.currency,
      exchangeRate:1,baseAmount:item.amount,name:item.name,payerId:item.payerId,shares,
      note:item.note,images:item.images||[],createdBy:item.submitterId,createdAt:item.createdAt,source:'guest'});
  }
  p.pending=p.pending.filter(x=>x.id!==id);
  const edits=cloudEditCount;
  clearTimeout(cloudSaveTimer);
  if(!(await saveCloudState())){
    if(edits===cloudEditCount){
      projects=projects.map(project=>project===p?before:project);
      cloudDirty=false;
    }
    alert('ยังไม่ได้บันทึกผลตรวจสอบ กรุณากดโหลดรายการใหม่ก่อนลองอีกครั้ง');
  }
  if(projectById()?.id===p.id)renderProjectDetail();
}

function saveFeatureData(){ queueCloudSave(); }
function renderBudgets(){
  const month=today().slice(0,7);
  $('budgetList').innerHTML=budgets.length?budgets.map((b,i)=>{
    const path=entryCategoryPath(b),label=categoryPathLabel(path)||b.category||'ไม่ระบุ';
    const spent=entries.filter(e=>e.type==='expense'&&matchesCategoryPath(e,path)&&e.date.startsWith(month)).reduce((s,e)=>s+entryBaseAmount(e),0);
    const pct=b.amount?Math.round(spent/b.amount*100):0;
    return `<div class="card"><div class="list-row"><div><strong>${escapeHtml(label)}</strong><div class="muted">ใช้ ${money(spent)} จาก ${money(b.amount)}</div></div><button class="btn btn-danger" onclick="removeBudget(${i})">ลบ</button></div><div class="progress ${pct>100?'over':''}"><div style="width:${Math.min(pct,100)}%"></div></div><div class="muted" style="margin-top:6px">${pct}%</div></div>`;
  }).join(''):'<div class="card empty">ยังไม่ได้ตั้งงบประมาณ</div>';
}
function removeBudget(i){budgets.splice(i,1);saveFeatureData();renderBudgets();renderNotifications();}
$('addBudgetBtn').onclick=()=>{
  const path=parseCategoryPathValue($('budgetCategory').value), amount=Number($('budgetAmount').value);
  if(!path.length)return alert('กรุณาเลือกหมวดหมู่');
  if(!amount)return alert('กรุณาระบุงบประมาณ');
  const key=categoryPathLabel(path),old=budgets.find(b=>categoryPathLabel(entryCategoryPath(b))===key);
  if(old){old.amount=amount;old.alert=Number($('budgetAlert').value);old.category=path[0];old.categoryPath=path;}
  else budgets.push({category:path[0],categoryPath:path,amount,alert:Number($('budgetAlert').value)});
  saveFeatureData();$('budgetAmount').value='';renderBudgets();renderNotifications();
};

function nextDueDate(day){
  const now=new Date(), y=now.getFullYear(), m=now.getMonth();
  let d=new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
  if(d<new Date(now.toDateString())) d=new Date(y,m+1,Math.min(day,new Date(y,m+2,0).getDate()));
  return d;
}
function renderRecurring(){
  $('recurringList').innerHTML=recurringItems.length?recurringItems.map((r,i)=>{
    const due=nextDueDate(r.day);
    const diff=Math.ceil((due-new Date())/86400000);
    const label=categoryPathLabel(entryCategoryPath(r))||r.category||'ไม่ระบุ';
    return `<div class="list-row"><div><strong>${escapeHtml(r.name)}</strong><div class="muted">${money(r.amount)} · ${escapeHtml(label)} · ครบกำหนดวันที่ ${r.day} · อีก ${Math.max(diff,0)} วัน</div></div><div class="actions"><button class="btn btn-primary" onclick="postRecurring(${i})">บันทึกเป็นรายจ่าย</button><button class="btn btn-danger" onclick="removeRecurring(${i})">ลบ</button></div></div>`;
  }).join(''):'<div class="empty">ยังไม่มีรายการประจำ</div>';
}
$('addRecurringBtn').onclick=()=>{
  const name=$('recurringName').value.trim(),amount=Number($('recurringAmount').value),day=Number($('recurringDay').value);
  const path=parseCategoryPathValue($('recurringCategory').value);
  if(!name||!amount||!day||!path.length)return alert('กรอกข้อมูลให้ครบ');
  recurringItems.push({name,amount,day,category:path[0],subcategory:path[1]||'',detailCategory:path[2]||'',categoryPath:path,payer:$('recurringPayer').value,payment:$('recurringPayment').value,notify:Number($('recurringNotify').value)});
  saveFeatureData();$('recurringName').value='';$('recurringAmount').value='';renderRecurring();renderNotifications();
};
function removeRecurring(i){recurringItems.splice(i,1);saveFeatureData();renderRecurring();renderNotifications();}
function postRecurring(i){
  const r=recurringItems[i],path=entryCategoryPath(r);
  entries.unshift({id:newId(),createdAt:new Date().toISOString(),createdBy:activeUser||r.payer,type:'expense',date:today(),amount:r.amount,baseAmount:r.amount,currency:'THB',exchangeRate:1,category:path[0]||r.category||'อื่น ๆ',subcategory:path[1]||'',detailCategory:path[2]||'',categoryPath:path,merchant:r.name,payer:r.payer,payment:r.payment,status:'paid',note:'สร้างจากรายการประจำ',images:[],splits:[],tags:['รายเดือน']});
  rememberMerchantCategory(r.name,path,['รายเดือน']);rememberTags(['รายเดือน']);
  save();alert('บันทึกเป็นรายจ่ายแล้ว');
}

function renderCards(){
  $('cardList').innerHTML=creditCards.length?creditCards.map((c,i)=>{
    const month=today().slice(0,7);
    const total=entries.filter(e=>e.type==='expense'&&e.payment==='บัตรเครดิต'&&e.payer===c.owner&&e.date.startsWith(month)).reduce((s,e)=>s+entryBaseAmount(e),0);
    return `<div class="card"><div class="list-row"><div><strong>${c.name}</strong><div class="muted">${profiles[c.owner]?.name||c.owner} · ตัดรอบวันที่ ${c.cutDay} · ชำระวันที่ ${c.dueDay}</div></div><button class="btn btn-danger" onclick="removeCard(${i})">ลบ</button></div><div class="metric"><div class="label">ยอดรูดเดือนนี้</div><div class="value expense">${money(total)}</div></div></div>`;
  }).join(''):'<div class="card empty">ยังไม่มีข้อมูลบัตรเครดิต</div>';
}
$('addCardBtn').onclick=()=>{
  const name=$('cardName').value.trim();
  if(!name)return alert('กรุณาระบุชื่อบัตร');
  creditCards.push({name,owner:$('cardOwner').value,cutDay:Number($('cardCutDay').value),dueDay:Number($('cardDueDay').value)});
  saveFeatureData();$('cardName').value='';renderCards();renderNotifications();
};
function removeCard(i){creditCards.splice(i,1);saveFeatureData();renderCards();renderNotifications();}

function renderNotifications(){
  const notices=[];
  if(appSettings.notifyBudget!==false){
    const month=today().slice(0,7);
    budgets.forEach(b=>{
      const path=entryCategoryPath(b),label=categoryPathLabel(path)||b.category||'ไม่ระบุ';
      const spent=entries.filter(e=>e.type==='expense'&&matchesCategoryPath(e,path)&&e.date.startsWith(month)).reduce((s,e)=>s+entryBaseAmount(e),0);
      const pct=b.amount?spent/b.amount*100:0;
      if(pct>=b.alert) notices.push({danger:pct>=100,text:`งบ ${label} ใช้ไป ${Math.round(pct)}% (${money(spent)} จาก ${money(b.amount)})`});
    });
  }
  if(appSettings.notifyRecurring!==false){
    recurringItems.forEach(r=>{
      const diff=Math.ceil((nextDueDate(r.day)-new Date())/86400000);
      if(diff<=r.notify) notices.push({danger:false,text:`${r.name} ครบกำหนดใน ${Math.max(diff,0)} วัน จำนวนประมาณ ${money(r.amount)}`});
    });
  }
  if(appSettings.notifyCard!==false){
    creditCards.forEach(c=>{
      const now=new Date(), due=new Date(now.getFullYear(),now.getMonth(),Math.min(c.dueDay,new Date(now.getFullYear(),now.getMonth()+1,0).getDate()));
      let diff=Math.ceil((due-new Date(now.toDateString()))/86400000);
      if(diff<0) diff+=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
      if(diff<=5) notices.push({danger:false,text:`บัตร ${c.name} ใกล้ถึงวันชำระ อีก ${diff} วัน`});
    });
  }
  $('notificationArea').innerHTML=notices.map(n=>`<div class="notice ${n.danger?'danger':''}">${n.text}</div>`).join('');
}

$('saveNotifyBtn').onclick=()=>{
  appSettings.notifyRecurring=$('notifyRecurring').checked;
  appSettings.notifyBudget=$('notifyBudget').checked;
  appSettings.notifyCard=$('notifyCard').checked;
  queueCloudSave();
  renderNotifications();alert('บันทึกการแจ้งเตือนแล้ว');
};
$('saveConflictBackup').onclick=()=>$('backupBtn').click();
$('reloadConflictCloud').onclick=()=>{
  if(confirm('โหลดข้อมูลล่าสุดจาก Cloud หรือไม่? งานที่ยังไม่ได้บันทึกในเครื่องจะหาย ควรดาวน์โหลดสำรองก่อน'))location.reload();
};
$('backupBtn').onclick=()=>{
  const data={version:3,exportedAt:new Date().toISOString(),entries,appSettings,profiles,categories,categoryCatalog,tagLibrary,merchantCategoryMemory,budgets,recurringItems,creditCards,projects,calendarItems,appNotifications};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download='home-expense-backup.json';a.click();
};
$('restoreFile')?.addEventListener('change',async e=>{
  try{
    const data=JSON.parse(await e.target.files[0].text());
    if(!confirm('นำเข้าข้อมูลนี้และแทนที่ข้อมูลปัจจุบันหรือไม่?'))return;
    entries=data.entries||[];appSettings=data.appSettings||{};profiles=data.profiles||profiles;categories=data.categories||categories;
    categoryCatalog=normalizeCategoryCatalog(data.categoryCatalog,categories);syncFlatCategories();
    tagLibrary=Array.isArray(data.tagLibrary)?data.tagLibrary:[];
    merchantCategoryMemory=data.merchantCategoryMemory&&typeof data.merchantCategoryMemory==='object'?data.merchantCategoryMemory:{};
    budgets=data.budgets||[];recurringItems=data.recurringItems||[];creditCards=data.creditCards||[];projects=data.projects||[];
    calendarItems=data.calendarItems||[];appNotifications=data.appNotifications||[];
    refreshProfilesUI();refreshCategories();renderAll();queueCloudSave();alert('นำเข้าข้อมูลแล้วและกำลังบันทึกขึ้น Cloud');
  }catch(err){alert('ไฟล์ข้อมูลไม่ถูกต้อง');}
  e.target.value='';
});


function formatBytes(bytes){
  const n=Number(bytes||0);
  if(n<1024)return n.toLocaleString('th-TH')+' B';
  if(n<1048576)return (n/1024).toLocaleString('th-TH',{maximumFractionDigits:1})+' KB';
  if(n<1073741824)return (n/1048576).toLocaleString('th-TH',{maximumFractionDigits:1})+' MB';
  return (n/1073741824).toLocaleString('th-TH',{maximumFractionDigits:2})+' GB';
}
function browserStorageStats(){
  let bytes=0;
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i),value=localStorage.getItem(key)||'';
    bytes+=(key.length+value.length)*2;
  }
  $('browserStorageUsed').textContent=formatBytes(bytes)+' (Session/Cache)';
  return bytes;
}
async function loadStorageUsage(){
  $('storageUsageNote').textContent='กำลังโหลดข้อมูลจาก Supabase...';
  try{
    const res=await fetch('/api/storage/summary',{cache:'no-store'});
    const data=await res.json();
    if(!res.ok)throw new Error(data.error||'โหลดข้อมูลไม่สำเร็จ');
    $('storageUsed').textContent=formatBytes(data.usedBytes);
    $('storageRemaining').textContent=formatBytes(data.remainingBytes);
    $('storageFileCount').textContent=Number(data.fileCount||0).toLocaleString('th-TH');
    $('storageProgress').querySelector('div').style.width=Math.min(Number(data.percentUsed||0),100)+'%';
    $('storageUsageNote').textContent=`ใช้ไป ${Number(data.percentUsed||0).toLocaleString('th-TH',{maximumFractionDigits:1})}% · อัปเดต ${new Date(data.calculatedAt).toLocaleString('th-TH')}`;
  }catch(err){
    $('storageUsageNote').textContent='โหลด Supabase Storage ไม่สำเร็จ: '+err.message;
    $('storageUsed').textContent='-';$('storageRemaining').textContent='-';$('storageFileCount').textContent='-';
  }
  browserStorageStats();
}
async function scanOldStorageFiles(){
  const days=Number($('attachmentAge').value||365);
  $('storageFileList').innerHTML='<div class="empty">กำลังค้นหาไฟล์...</div>';
  try{
    const res=await fetch(`/api/storage/files?bucket=receipts&olderThanDays=${days}&limit=500`,{cache:'no-store'});
    const data=await res.json();
    if(!res.ok)throw new Error(data.error||'ค้นหาไฟล์ไม่สำเร็จ');
    const files=data.files||[];
    $('deleteSelectedStorageBtn').disabled=!files.length;
    $('storageFileList').innerHTML=files.length?`<div class="muted" style="margin-bottom:8px">พบ ${files.length.toLocaleString('th-TH')} ไฟล์ รวม ${formatBytes(data.totalBytes)}</div>${files.map(f=>`<label class="storage-file-row"><input class="storage-file-check" type="checkbox" value="${encodeURIComponent(f.path)}"><div><strong>${f.path.split('/').pop()}</strong><div class="muted">${new Date(f.createdAt).toLocaleDateString('th-TH')}</div></div><span class="storage-size muted">${formatBytes(f.size)}</span></label>`).join('')}`:'<div class="empty">ไม่พบไฟล์ตามช่วงอายุที่เลือก</div>';
  }catch(err){
    $('storageFileList').innerHTML=`<div class="notice danger">${err.message}</div>`;
    $('deleteSelectedStorageBtn').disabled=true;
  }
}
async function deleteSelectedStorageFiles(){
  const paths=[...document.querySelectorAll('.storage-file-check:checked')].map(x=>decodeURIComponent(x.value));
  if(!paths.length)return alert('กรุณาเลือกไฟล์ที่ต้องการลบ');
  if(!confirm(`ลบไฟล์ ${paths.length} รายการจาก Supabase ถาวรหรือไม่?`))return;
  const btn=$('deleteSelectedStorageBtn');btn.disabled=true;btn.textContent='กำลังลบ...';
  try{
    const res=await fetch('/api/storage/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bucket:'receipts',paths})});
    const data=await res.json();
    if(!res.ok)throw new Error(data.error||'ลบไฟล์ไม่สำเร็จ');
    alert(`ลบไฟล์แล้ว ${data.deleted} รายการ`);
    await scanOldStorageFiles();await loadStorageUsage();
  }catch(err){alert(err.message)}
  finally{btn.textContent='ลบไฟล์ที่เลือกจาก Supabase';btn.disabled=false;}
}
function deleteOldLocalAttachments(){
  const days=Number($('attachmentAge').value||365);
  const cutoff=Date.now()-days*86400000;
  let removed=0;
  entries.forEach(e=>{
    const date=new Date(e.date||e.createdAt||0).getTime();
    if(date&&date<cutoff&&Array.isArray(e.images)&&e.images.length){removed+=e.images.length;e.images=[];}
  });
  projects.forEach(p=>(p.expenses||[]).forEach(e=>{
    const date=new Date(e.date||e.createdAt||0).getTime();
    if(date&&date<cutoff&&Array.isArray(e.images)&&e.images.length){removed+=e.images.length;e.images=[];}
  }));
  if(!removed)return alert('ไม่พบรูปเก่าแบบเดิมตามช่วงเวลาที่เลือก');
  if(!confirm(`พบรูปเก่า ${removed} รูป ต้องการลบเฉพาะรูปและเก็บรายการไว้หรือไม่?`))return;
  queueCloudSave();
  saveProjects();renderAll();browserStorageStats();
  queueCloudSave();alert(`ลบรูปเก่าแล้ว ${removed} รูป และกำลังอัปเดต Cloud`);
}
$('refreshStorageBtn')?.addEventListener('click',loadStorageUsage);
$('scanAttachmentsBtn')?.addEventListener('click',scanOldStorageFiles);
$('deleteSelectedStorageBtn')?.addEventListener('click',deleteSelectedStorageFiles);
$('deleteLocalOldAttachmentsBtn')?.addEventListener('click',deleteOldLocalAttachments);
document.addEventListener('change',e=>{
  if(e.target.classList?.contains('storage-file-check')){
    $('deleteSelectedStorageBtn').disabled=!document.querySelector('.storage-file-check:checked');
  }
});


function ymd(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function calendarOccurrences(item,start,end){
  const base=new Date(item.date+'T12:00:00'), out=[]; if(isNaN(base))return out;
  let d=new Date(base),guard=0;
  while(d<start&&guard++<500){if(item.repeat==='daily')d.setDate(d.getDate()+1);else if(item.repeat==='weekly')d.setDate(d.getDate()+7);else if(item.repeat==='monthly')d.setMonth(d.getMonth()+1);else if(item.repeat==='yearly')d.setFullYear(d.getFullYear()+1);else break;}
  while(d<=end&&guard++<800){if(d>=start)out.push({...item,occurrenceDate:ymd(d)});if(item.repeat==='daily')d.setDate(d.getDate()+1);else if(item.repeat==='weekly')d.setDate(d.getDate()+7);else if(item.repeat==='monthly')d.setMonth(d.getMonth()+1);else if(item.repeat==='yearly')d.setFullYear(d.getFullYear()+1);else break;}
  return out;
}
function filteredCalendarItems(start,end){
  return calendarItems.flatMap(i=>calendarOccurrences(i,start,end)).filter(i=>calendarFilter==='all'||calendarFilter===i.type||(calendarFilter==='mine'&&(i.assignees||[]).includes(activeUser)));
}
function renderCalendar(){
  const y=calendarViewDate.getFullYear(),m=calendarViewDate.getMonth(),first=new Date(y,m,1),gridStart=new Date(y,m,1-first.getDay()),gridEnd=new Date(gridStart);gridEnd.setDate(gridEnd.getDate()+41);
  $('calendarMonthTitle').textContent=calendarViewDate.toLocaleDateString('th-TH',{month:'long',year:'numeric'});
  const occ=filteredCalendarItems(gridStart,gridEnd);
  $('calendarGrid').innerHTML=Array.from({length:42},(_,n)=>{const d=new Date(gridStart);d.setDate(d.getDate()+n);const ds=ymd(d),items=occ.filter(x=>x.occurrenceDate===ds);return `<div class="calendar-day ${d.getMonth()!==m?'other':''} ${ds===today()?'today':''} ${ds===selectedCalendarDate?'selected':''}" onclick="selectCalendarDate('${ds}')"><div class="day-number">${d.getDate()}</div>${items.slice(0,3).map(i=>`<div class="day-event ${i.type} ${i.status==='done'?'done':''}">${i.time?i.time+' ':''}${escapeHtml(i.name)}</div>`).join('')}${items.length>3?`<div class="muted">+${items.length-3} รายการ</div>`:''}</div>`}).join('');
  renderCalendarAgenda();renderUpcomingAgenda();updateNotificationBadge();
}
function selectCalendarDate(ds){selectedCalendarDate=ds;renderCalendar()}
function moveCalendarMonth(n){calendarViewDate.setMonth(calendarViewDate.getMonth()+n);renderCalendar()}
function itemOccurrenceOn(item,ds){return calendarOccurrences(item,new Date(ds+'T00:00:00'),new Date(ds+'T23:59:59')).length>0}
function renderCalendarAgenda(){
  const items=calendarItems.filter(i=>itemOccurrenceOn(i,selectedCalendarDate)&&(calendarFilter==='all'||calendarFilter===i.type||(calendarFilter==='mine'&&(i.assignees||[]).includes(activeUser))));
  $('agendaTitle').textContent=new Date(selectedCalendarDate+'T12:00:00').toLocaleDateString('th-TH',{weekday:'long',day:'numeric',month:'long'});
  $('calendarAgenda').innerHTML=items.length?items.map(i=>calendarItemHtml(i,selectedCalendarDate)).join(''):'<div class="empty">ไม่มีรายการในวันนี้</div>';
}
function renderUpcomingAgenda(){const start=new Date(),end=new Date();end.setDate(end.getDate()+30);const items=filteredCalendarItems(start,end).filter(i=>i.status!=='done').sort((a,b)=>(a.occurrenceDate+a.time).localeCompare(b.occurrenceDate+b.time)).slice(0,8);$('upcomingAgenda').innerHTML=items.length?items.map(i=>`<div class="list-row"><div><strong>${escapeHtml(i.name)}</strong><div class="muted">${new Date(i.occurrenceDate+'T12:00:00').toLocaleDateString('th-TH')} ${i.time||''}</div></div>${i.amount?`<strong>${money(i.amount)}</strong>`:''}</div>`).join(''):'<div class="empty">ไม่มีรายการใกล้ถึง</div>'}
function calendarItemHtml(i,ds){
  const overdue=ds<today()&&i.status!=='done',categoryLabel=entryCategoryLabel(i);
  return `<div class="agenda-item ${overdue?'overdue':''} ${i.status==='done'?'done':''}"><div style="display:flex;justify-content:space-between;gap:8px"><div><strong>${i.type==='bill'?'💳':i.type==='task'?'✅':'📌'} ${escapeHtml(i.name)}</strong><div class="muted">${i.time||'ทั้งวัน'} · ${(i.assignees||[]).map(a=>profiles[a]?.name||a).join(', ')||'ไม่ได้ระบุผู้รับผิดชอบ'}</div>${i.type==='bill'?`<div class="small">${escapeHtml(categoryLabel)}</div>`:''}${i.note?`<div class="small">${escapeHtml(i.note)}</div>`:''}</div>${i.amount?`<strong>${money(i.amount)}</strong>`:''}</div><div class="actions" style="margin-top:9px">${i.status!=='done'?`<button class="btn btn-primary" onclick="completeCalendarItem('${i.id}','${ds}')">${i.type==='bill'?'ชำระแล้ว':'เสร็จแล้ว'}</button>`:'<span class="badge in">เสร็จแล้ว</span>'}<button class="btn btn-light" onclick="openCalendarEditor('${i.id}')">แก้ไข</button></div></div>`;
}
function openCalendarEditor(id='',presetType=''){
  try{
    const i=calendarItems.find(x=>x.id===id);
    $('calendarEditId').value=id;
    $('calendarEditorTitle').textContent=i?'แก้ไขกำหนดการ':presetType==='task'?'เพิ่มงานใหม่':'เพิ่มกำหนดการ';
    $('calendarName').value=i?.name||'';
    $('calendarType').value=i?.type||presetType||'bill';
    $('calendarPriority').value=i?.priority||'normal';
    $('calendarDate').value=i?.date||selectedCalendarDate||today();
    $('calendarTime').value=i?.time||'';
    $('calendarAmount').value=i?.amount||'';
    const calendarPath=i?entryCategoryPath(i):['อื่น ๆ'];
    $('calendarCategory').innerHTML=detailedCategoryOptions(calendarPath);
    $('calendarRepeat').value=i?.repeat||'none';
    $('calendarRemind').value=String(i?.remindDays??1);
    $('calendarPayment').value=i?.payment||'โอนเงิน';
    $('calendarNote').value=i?.note||'';
    $('calendarProject').innerHTML='<option value="">ไม่เชื่อมโปรเจกต์</option>'+projects.map(p=>`<option value="${escapeHtml(p.id)}" ${p.id===i?.projectId?'selected':''}>${escapeHtml(p.name)}</option>`).join('');
    $('calendarAssignees').innerHTML=Object.keys(profiles).map(k=>`<label><input type="checkbox" value="${escapeHtml(k)}" ${(i?.assignees||[activeUser]).includes(k)?'checked':''}> ${escapeHtml(profiles[k]?.name||k)}</label>`).join('');
    $('deleteCalendarBtn').classList.toggle('hidden',!i);
    openDialogById('calendarEditorDialog');
    requestAnimationFrame(()=>$('calendarName')?.focus());
  }catch(err){
    reportRuntimeError('เปิดหน้าต่างเพิ่มงานไม่สำเร็จ: '+err.message,err);
  }
}
const calendarForm=$('calendarForm');
if(calendarForm)calendarForm.onsubmit=e=>{
  e.preventDefault();
  const submitButton=calendarForm.querySelector('button[type="submit"]');
  if(submitButton?.disabled)return;
  try{
    const name=$('calendarName').value.trim();
    const date=$('calendarDate').value;
    if(!name){$('calendarName').focus();throw new Error('กรุณาระบุชื่องานหรือชื่อกำหนดการ')}
    if(!date){$('calendarDate').focus();throw new Error('กรุณาระบุวันที่')}
    if(submitButton){submitButton.disabled=true;submitButton.textContent='กำลังบันทึก…'}
    const id=$('calendarEditId').value||newId(),old=calendarItems.find(x=>x.id===id);
    const path=parseCategoryPathValue($('calendarCategory').value);
    const item={
      id,name,type:$('calendarType').value,priority:$('calendarPriority').value,
      date,time:$('calendarTime').value,amount:Number($('calendarAmount').value||0),
      category:path[0]||'อื่น ๆ',subcategory:path[1]||'',detailCategory:path[2]||'',categoryPath:path,
      repeat:$('calendarRepeat').value,remindDays:Number($('calendarRemind').value||0),
      assignees:[...$('calendarAssignees').querySelectorAll('input:checked')].map(x=>x.value),
      projectId:$('calendarProject').value,payment:$('calendarPayment').value,note:$('calendarNote').value.trim(),
      status:old?.status||'pending',completedOccurrences:old?.completedOccurrences||[],
      createdBy:old?.createdBy||activeUser,createdAt:old?.createdAt||new Date().toISOString()
    };
    if(old)calendarItems=calendarItems.map(x=>x.id===id?item:x);else calendarItems.unshift(item);
    queueCloudSave();closeDialogById('calendarEditorDialog');renderCalendar();
    createNotification(item.assignees,`${old?'แก้ไข':'เพิ่ม'}กำหนดการ: ${item.name}`,item.date,item.id);
  }catch(err){
    reportRuntimeError('บันทึกงานไม่สำเร็จ: '+err.message,err);
  }finally{
    if(submitButton){submitButton.disabled=false;submitButton.textContent='บันทึก'}
  }
};
$('deleteCalendarBtn').onclick=()=>deleteCalendarItem();
function completeCalendarItem(id,occurrenceDate){
  const i=calendarItems.find(x=>x.id===id);if(!i)return;
  if(i.repeat&&i.repeat!=='none')i.completedOccurrences=[...(i.completedOccurrences||[]),occurrenceDate];
  else i.status='done';
  if(i.type==='bill'&&i.amount){
    const path=entryCategoryPath(i);
    entries.unshift({
      id:newId(),date:occurrenceDate,type:'expense',amount:i.amount,baseAmount:i.amount,currency:'THB',exchangeRate:1,
      category:path[0]||'อื่น ๆ',subcategory:path[1]||'',detailCategory:path[2]||'',categoryPath:path,
      tags:['ปฏิทิน'],payer:activeUser,payment:i.payment||'โอนเงิน',merchant:i.name,note:'สร้างจากปฏิทิน',
      images:[],splits:[],createdAt:new Date().toISOString(),createdBy:activeUser
    });
    rememberMerchantCategory(i.name,path,['ปฏิทิน']);rememberTags(['ปฏิทิน']);
  }
  createNotification(i.assignees,`${i.type==='bill'?'ชำระ':'ทำงาน'}แล้ว: ${i.name}`,occurrenceDate,i.id);
  queueCloudSave();renderAll();
}
function deleteCalendarItem(){
  const id=$('calendarEditId').value;
  if(confirm('ลบกำหนดการนี้หรือไม่?')){
    calendarItems=calendarItems.filter(x=>x.id!==id);
    queueCloudSave();closeDialogById('calendarEditorDialog');renderCalendar();
  }
}
function createNotification(users,title,date,itemId){if(!(users||[]).includes(activeUser))return;const n={id:newId(),title,date,itemId,read:false,createdAt:new Date().toISOString()};appNotifications.unshift(n);showToast(title);sendBrowserNotification(title,date);queueCloudSave();updateNotificationBadge()}
function showToast(text){const el=document.createElement('div');el.className='toast';el.textContent=text;$('toastStack').appendChild(el);setTimeout(()=>el.remove(),4500)}
async function sendBrowserNotification(title,body=''){if(!('Notification'in window))return;if(Notification.permission==='default')await Notification.requestPermission();if(Notification.permission==='granted'){try{const reg=await navigator.serviceWorker?.ready;if(reg)reg.showNotification(title,{body,icon:'/icon-192.png',badge:'/icon-192.png',data:{url:'/app.html?page=calendar'}});else new Notification(title,{body})}catch{new Notification(title,{body})}}}
function checkDueCalendarReminders(){const count=appNotifications.length;const now=new Date();calendarItems.forEach(i=>{if(!(i.assignees||[]).includes(activeUser)||i.status==='done')return;const horizon=new Date(now);horizon.setDate(horizon.getDate()+Number(i.remindDays||0));const occ=calendarOccurrences(i,new Date(now.getFullYear(),now.getMonth(),now.getDate()),horizon);occ.forEach(o=>{const key=`${i.id}:${o.occurrenceDate}:${activeUser}`;if(appNotifications.some(n=>n.reminderKey===key))return;const n={id:newId(),title:`ใกล้ถึงกำหนด: ${i.name}`,date:o.occurrenceDate,itemId:i.id,read:false,reminderKey:key,createdAt:new Date().toISOString()};appNotifications.unshift(n);showToast(n.title);sendBrowserNotification(n.title,`กำหนด ${new Date(o.occurrenceDate+'T12:00:00').toLocaleDateString('th-TH')}`)})});if(appNotifications.length!==count)queueCloudSave();updateNotificationBadge()}
function updateNotificationBadge(){const count=appNotifications.filter(n=>!n.read).length;$('notificationBadge')?.classList.toggle('hidden',!count);if($('notificationBadge'))$('notificationBadge').textContent=count;$('calendarNavBadge')?.classList.toggle('hidden',!count);if($('calendarNavBadge'))$('calendarNavBadge').textContent=count}
function openNotificationCenter(){renderNotificationCenter();openDialogById('notificationCenterDialog')}
function renderNotificationCenter(){$('notificationCenterList').innerHTML=appNotifications.length?appNotifications.map(n=>`<div class="list-row"><div><strong>${escapeHtml(n.title)}</strong><div class="muted">${n.date||''} · ${new Date(n.createdAt).toLocaleString('th-TH')}</div></div>${n.read?'<span class="badge">อ่านแล้ว</span>':`<button class="btn btn-light" onclick="markNotificationRead('${n.id}')">อ่านแล้ว</button>`}</div>`).join(''):'<div class="empty">ไม่มีการแจ้งเตือน</div>'}
function markNotificationRead(id){const n=appNotifications.find(x=>x.id===id);if(n)n.read=true;queueCloudSave();renderNotificationCenter();updateNotificationBadge()}
function markAllNotificationsRead(){appNotifications.forEach(n=>n.read=true);queueCloudSave();renderNotificationCenter();updateNotificationBadge()}
document.querySelectorAll('[data-cal-filter]').forEach(b=>b.onclick=()=>{calendarFilter=b.dataset.calFilter;document.querySelectorAll('[data-cal-filter]').forEach(x=>x.classList.toggle('active',x===b));renderCalendar()});
if(navigator.serviceWorker?.register)navigator.serviceWorker.register('/sw.js').catch(err=>console.warn('Service Worker:',err));
setInterval(checkDueCalendarReminders,60*60*1000);
setTimeout(checkDueCalendarReminders,2500);

function renderAll(){
  const jobs=[['Dashboard',renderDashboard],['History',renderHistory],['Settle',renderSettle],['Projects',renderProjects],['Calendar',renderCalendar],['Budgets',renderBudgets],['Recurring',renderRecurring],['Cards',renderCards],['Notifications',renderNotifications],['Badge',updateNotificationBadge],['Settings',applyDashboardSettings]];
  jobs.forEach(([name,fn])=>{try{fn()}catch(err){console.error('Render '+name+' failed',err)}});
}
$('retryBootBtn')?.addEventListener('click',()=>bootstrapCloudState());
$('backToLoginBtn')?.addEventListener('click',()=>{if(!appLifecycle.redirecting)appLifecycle.redirecting=true;location.replace('/')});
window.addEventListener('error',event=>reportRuntimeError('ระบบพบข้อผิดพลาด: '+(event.error?.message||event.message),event.error));
window.addEventListener('unhandledrejection',event=>reportRuntimeError('การทำงานบางส่วนไม่สำเร็จ: '+(event.reason?.message||String(event.reason)),event.reason));
window.addEventListener('pageshow',event=>{if(event.persisted&&appLifecycle.ready)renderAll()});
bootstrapCloudState();

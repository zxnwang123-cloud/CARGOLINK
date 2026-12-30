/* cargoLinkStep37SharedRules */
/* CargoLink Step 37: unified task priorities, localised built-in folders, exact-match completion. */
Object.assign(T.en,{
  s37AddMaterialUsed:'Add Material Used',s37SaveAndComplete:'Save & Complete Production',
  s37StockAdded:'Stock added',s37StockUsed:'Stock deducted',s37StockReserved:'Stock reserved',s37StockReleased:'Reservation released',
  s37TaskCentreSub:'Requires Attention = an action for your account. Ongoing = no action currently required. Completed = project delivered.'
});
Object.assign(T.zh,{
  s37AddMaterialUsed:'添加使用材料',s37SaveAndComplete:'保存并完成生产',
  s37StockAdded:'库存增加',s37StockUsed:'库存扣减',s37StockReserved:'库存预留',s37StockReleased:'解除预留',
  s37TaskCentreSub:'需要处理＝当前账号必须操作；进行中＝暂不需要操作；已完成＝项目已交付。'
});
function cl37ProjectDelivered(task){
  if(!task)return false;
  try{return taskCargoStatus(task)==='Delivered';}catch(_e){return task.cargoStatus==='Delivered';}
}
function cl37FolderLabel(name){
  const value=String(name||'');
  if(typeof L==='undefined'||L!=='zh'){return value.replace(/QAQC/g,'QA/QC');}
  const map={Procurement:'采购文件',Logistics:'物流文件',QAQC:'质检文件','QA/QC':'质检文件','Quality Assurance':'质检文件'};
  if(map[value])return map[value];
  const qaRound=value.match(/^(\d+)(?:st|nd|rd|th)\s+(?:QAQC|QA\/QC)$/i);
  if(qaRound)return `第${qaRound[1]}次质检文件`;
  return value;
}
function cl37FileKindLabel(kind){
  const value=String(kind||'');
  if(typeof L==='undefined'||L!=='zh')return value.replace(/QAQC/g,'QA/QC');
  const map={
    File:'文件',Folder:'文件夹',Procurement:'采购文件',Logistics:'物流文件',QAQC:'质检文件',
    'QA/QC Inspection File':'质检图片／附件','QA/QC Inspection Report':'质检报告',
    'QAQC Inspection File':'质检图片／附件','QAQC Inspection Report':'质检报告',
    'Shipping Order':'订舱单','Shipping Order (SO)':'订舱单（SO）',
    'Purchase Order':'采购订单','Purchase Order (PO)':'采购订单（PO）',
    'Delivery Order':'送货单','Delivery Order (DO)':'送货单（DO）'
  };
  return map[value]||value.replace(/QAQC/g,'质检');
}
function cl37UserResponsibleForTask(task,dept,role){
  if(!task||typeof me==='undefined'||!me)return false;
  if(role==='Manager')return true;
  try{return !!window.cargoLinkHierarchyUserAssignedToTask?.(task,me.u,dept);}catch(_e){return false;}
}
function cl37NeedsAction(task,department='',position=''){
  if(!task||cl37ProjectDelivered(task)||!task.projectConfirmed)return false;
  const dept=String(department||'').trim();
  const role=String(position||'').trim();
  let stage='';try{stage=taskCargoStatus(task);}catch(_e){stage=task.cargoStatus||'';}
  const key=task.groupId||task.id;
  const group=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(t=>(t.groupId||t.id)===key);
  if(dept==='Sales')return !task.projectConfirmed;
  if(!cl37UserResponsibleForTask(task,dept,role))return false;
  // Managers have a pending decision if no supervisor/handler has been assigned,
  // even when the production phase has not started yet.
  if(role==='Manager'&&['Manufacturing','Procurement','Logistics','Quality Assurance'].includes(dept)){
    let assigned=false;
    try{
      if(dept==='Quality Assurance')assigned=group.some(t=>(t.qaQcAssignees||[]).length>0);
      else{
        const source=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:logisticsTasks;
        assigned=(source||[]).some(t=>((t.linkedSalesGroupId||'')===key||(t.linkedSalesTaskId||'')===task.id||(t.linkedSalesTaskId||'')===key)&&!!t.assignedTo);
      }
    }catch(_e){}
    if(!assigned)return true;
    // A Manager who delegated work to a Supervisor is monitoring, not awaiting a click.
    // Only personally handled tasks or unresolved Procurement notices need their action.
    let managerHandlesIt=false;
    try{
      const source=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:dept==='Logistics'?logisticsTasks:[];
      managerHandlesIt=(source||[]).some(t=>((t.linkedSalesGroupId||'')===key||(t.linkedSalesTaskId||'')===task.id)&&t.assignedTo===me.u);
      if(dept==='Quality Assurance')managerHandlesIt=group.some(t=>(t.qaQcAssignees||[]).includes(me.u));
    }catch(_e){}
    if(!managerHandlesIt&&dept!=='Procurement')return false;
  }
  if(role==='Supervisor'){
    try{
      const workerList=window.cargoLinkHierarchyWorkersForTask?.(task,dept)||[];
      const personal=window.cargoLinkSupervisorHandlesPersonally?.(task,dept)||false;
      if(!workerList.length&&!personal)return true;
    }catch(_e){}
  }
  if(dept==='Procurement'){
    try{
      const notices=group.flatMap(t=>t.materialOthersNotices||[]);
      if(notices.some(n=>!n.resolved))return true;
      const req=typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null;
      if(req&&['Submitted','Sourcing','Ordered','Arrived'].includes(req.status))return true;
    }catch(_e){}
    return stage==='Procurement';
  }
  if(dept==='Manufacturing'){
    try{if(typeof canConfirmPickupByManufacturing==='function'&&canConfirmPickupByManufacturing(task))return true;}catch(_e){}
    try{if(typeof canConfirmProcurementItemsReceived==='function'&&canConfirmProcurementItemsReceived(task))return true;}catch(_e){}
    return stage==='Manufacturing';
  }
  if(dept==='Quality Assurance'){
    return stage==='QA/QC';
  }
  if(dept==='Logistics')return ['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage);
  return false;
}
// Build-in QA/QC name is a display label; existing project stages, file IDs and audit data stay unchanged.
T.en.qaFirstRound='QA/QC';
T.zh.qaFirstRound='质检';
T.en.qaRound='Inspection Round';

;
/* cargoLinkStep38ClientBindAndProcurementNav */
(function(){
 'use strict';
 if(window.__cl38Installed)return;
 window.__cl38Installed=true;
 Object.assign(T.en,{
  cl38BindNewProject:'Bind New Project',cl38BindTitle:'Bind another project',
  cl38BindIntro:'Enter the 6-character verification code provided by Sales. Your existing Client account will be linked to the new project.',
  cl38CodeLabel:'Project verification code',cl38CodePlaceholder:'Enter 6-character code',cl38Confirm:'Bind Project',cl38Cancel:'Cancel',
  cl38Required:'Enter the 6-character code supplied by Sales.',cl38Invalid:'Code not recognised. Confirm the code with Sales and make sure you are using the same CargoLink data.',
  cl38Expired:'This code has expired. Ask Sales or Admin to generate a new code.',cl38Replaced:'This code has been replaced. Ask Sales for the current code.',
  cl38Already:'This project is already linked to your account.',cl38Success:'Project linked to your Client account successfully.',
  cl38SaveFailed:'Unable to save the link. Please try again.',cl38Hint:'Your existing projects will remain linked. Codes expire 24 hours after issue; only Sales or Admin can generate a replacement code.'
 });
 Object.assign(T.zh,{
  cl38BindNewProject:'绑定新项目',cl38BindTitle:'绑定其他项目',
  cl38BindIntro:'请输入销售部门提供的 6 位项目验证码。系统会将新项目绑定到您现有的客户账号，无需再创建账号。',
  cl38CodeLabel:'项目验证码',cl38CodePlaceholder:'输入 6 位验证码',cl38Confirm:'绑定项目',cl38Cancel:'取消',
  cl38Required:'请输入销售部门提供的 6 位验证码。',cl38Invalid:'无法识别验证码。请向销售部门核对，并确认双方使用相同的 CargoLink 数据。',
  cl38Expired:'验证码已过期。请联系销售部门或管理员手动生成新验证码。',cl38Replaced:'此验证码已被替换。请向销售部门获取最新验证码。',
  cl38Already:'此项目已经绑定到您的账号。',cl38Success:'已成功将项目绑定到当前客户账号。',
  cl38SaveFailed:'无法保存绑定信息，请重试。',cl38Hint:'原有项目不会受影响。验证码生成后有效期为 24 小时；只有销售或管理员可以手动生成新验证码。'
 });
 const $id=id=>document.getElementById(id);
 const isClient=()=>typeof isClientUser==='function'&&isClientUser();
 const isProcurement=()=>typeof isProcurementUser==='function'&&isProcurementUser();
 const localize=key=>typeof tr==='function'?tr(key):key;
 function fixProcurementLabels(){
  const req=$id('inventoryBtn');
  if(!req)return;
  // Procurement uses the inventoryBtn element as its PURCHASE REQUESTS view.
  // Stock inventory is a separate procurementStockBtn control.
  const key=isProcurement()?'procurementWorkspace':'inventory';
  req.dataset.k=key;
  const first=[...req.childNodes].find(n=>n.nodeType===Node.TEXT_NODE);
  if(first)first.nodeValue=localize(key);else req.insertBefore(document.createTextNode(localize(key)),req.firstChild);
  const stock=$id('procurementStockBtn');if(stock)stock.textContent=localize('procurementInventoryNav');
 }
 function installControls(){
  const dash=$id('dashBtn');
  if(!dash)return;
  let bind=$id('cl38BindNavBtn');
  if(!bind){
   bind=document.createElement('button');bind.id='cl38BindNavBtn';bind.type='button';
   bind.onclick=()=>window.cl38OpenBindModal();dash.insertAdjacentElement('afterend',bind);
  }
  bind.textContent=localize('cl38BindNewProject');
  bind.classList.toggle('hide',!isClient());
  fixProcurementLabels();
 }
 function modal(){
  let m=$id('cl38BindModal');
  if(m)return m;
  m=document.createElement('div');m.id='cl38BindModal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','cl38BindTitle');
  m.innerHTML=`<div class="cl38Card">
    <div class="cl38Head"><h3 id="cl38BindTitle"></h3><button type="button" class="btn mini alt cl38Close" id="cl38Close" aria-label="Close">×</button></div>
    <p id="cl38BindIntro"></p>
    <form id="cl38BindForm" autocomplete="off"><label id="cl38CodeLabel" for="cl38BindCode"></label>
      <input id="cl38BindCode" type="text" maxlength="40" inputmode="text" spellcheck="false" autocapitalize="off" autocomplete="one-time-code" required>
      <div id="cl38BindMsg" role="status" aria-live="polite"></div>
      <div class="cl38Actions"><button type="button" class="btn alt" id="cl38Cancel"></button><button type="submit" class="btn" id="cl38Confirm"></button></div>
    </form><div class="cl38Help" id="cl38BindHint"></div>
  </div>`;
  document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m)close();});
  $id('cl38Close').addEventListener('click',close);
  $id('cl38Cancel').addEventListener('click',close);
  $id('cl38BindForm').addEventListener('submit',onSubmit);
  $id('cl38BindCode').addEventListener('input',()=>setMessage(''));
  return m;
 }
 function setMessage(value,success=false){const node=$id('cl38BindMsg');if(node){node.textContent=value;node.classList.toggle('success',!!success);}}
 function updateModalLanguage(){
  if(!$id('cl38BindModal'))return;
  for(const [id,key] of [['cl38BindTitle','cl38BindTitle'],['cl38BindIntro','cl38BindIntro'],['cl38CodeLabel','cl38CodeLabel'],['cl38Cancel','cl38Cancel'],['cl38Confirm','cl38Confirm'],['cl38BindHint','cl38Hint']]){const el=$id(id);if(el)el.textContent=localize(key);}
  $id('cl38BindCode').placeholder=localize('cl38CodePlaceholder');
  $id('cl38Close').setAttribute('aria-label',localize('cl38Cancel'));
 }
 function close(){const m=$id('cl38BindModal');if(m)m.classList.remove('show');}
 window.cl38OpenBindModal=function(){
  if(!isClient())return false;
  modal();updateModalLanguage();$id('cl38BindCode').value='';setMessage('');$id('cl38BindModal').classList.add('show');$id('cl38BindCode').focus();return true;
 };
 async function onSubmit(e){
  e.preventDefault();
  if(!isClient()){close();return;}
  const raw=$id('cl38BindCode').value;
  const code=String(raw||'').normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'');
  $id('cl38BindCode').value=code;
  if(!/^[A-Za-z0-9]{6}$/.test(code)){setMessage(localize('cl38Required'));return;}
  const btn=$id('cl38Confirm');
  if(btn.disabled)return;btn.disabled=true;
  try{
    const r=await CargoCloud.mutate('bind',{code});
    setMessage(localize('cl38Success')+' · '+r.projectId,true);
  }catch(err){setMessage(CargoCloud.say(err));return}
  finally{btn.disabled=false}
  window.setTimeout(()=>{close();if(isClient()&&typeof renderAdmin==='function')renderAdmin('dash',{preserveScroll:false,animate:false});},550);
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$id('cl38BindModal')?.classList.contains('show'))close();});
 if(typeof configureNav==='function'){
  const prev=configureNav;
  configureNav=function(){const result=prev.apply(this,arguments);installControls();return result;};
 }
 if(typeof setLang==='function'){
  const prev=setLang;
  setLang=function(lang){const result=prev.apply(this,arguments);installControls();updateModalLanguage();requestAnimationFrame(installControls);return result;};
 }
 if(typeof renderAdmin==='function'){
  const prev=renderAdmin;
  renderAdmin=function(){const result=prev.apply(this,arguments);installControls();return result;};
 }
 if(typeof applyLanguage==='function'){
  const prev=applyLanguage;
  applyLanguage=function(){const result=prev.apply(this,arguments);installControls();updateModalLanguage();return result;};
 }
 installControls();
})();

;
/* cargoLinkStep42InventoryLocaleAndNotificationFix */
/* Step 42: signed stock movement display, language-independent inventory history,
   and non-repeating browser permission requests. No old stock records are rewritten. */
function cl42SignedDelta(value){
  const n=Number(value);
  if(!Number.isFinite(n))return '0';
  const rounded=Math.round((n+Math.sign(n)*Number.EPSILON)*1000)/1000;
  return String(rounded===0?0:rounded);
}
function cl42MovementType(value){
  const text=String(value||'').trim();
  if(!text)return '';
  const translationKeys=['openingStock','manualAdjustment','projectReservation','purchaseReceipt',
    'materialUsed','materialWasted','materialReturned','deleteInventoryItem'];
  for(const key of translationKeys){
    if((T.en&&String(T.en[key]||'').toLowerCase()===text.toLowerCase())||
       (T.zh&&T.zh[key]===text))return tr(key);
  }
  const custom={
    'stock added':['Stock added','库存增加'],
    'stock deducted':['Stock deducted','库存扣减'],
    'stock reserved':['Stock reserved','库存预留'],
    'reservation released':['Reservation released','解除预留'],
    'material use recorded':['Material use recorded','已记录物料用量'],
    'material usage recorded':['Material usage recorded','物料使用已记录']
  };
  const hit=custom[text.toLowerCase()];
  if(hit)return typeof L!=='undefined'&&L==='zh'?hit[1]:hit[0];
  for(const pair of Object.values(custom)){
    if(pair.some(v=>v===text))return typeof L!=='undefined'&&L==='zh'?pair[1]:pair[0];
  }
  return text;
}
function cl42MovementRemarks(value){
  const text=String(value||'');
  if(!text)return '';
  // Only localize known automatically generated *phrases*. User-authored remarks and
  // material names must be shown exactly as originally entered.
  const phrases=[
    {en:'Material use recorded',zh:'已记录物料用量',aliases:['物料已记录为使用']},
    {en:'Material usage recorded',zh:'物料使用已记录',aliases:[]},
    {en:'Inventory item edited',zh:'库存物料已修改',aliases:[]},
    {en:'Standalone production material plan removed',zh:'已移除独立生产物料计划',aliases:['独立生产物料计划已移除']},
    {en:'Requirements recalculated',zh:'重新计算物料需求',aliases:[]},
    {en:'Project deleted',zh:'项目已删除',aliases:[]},
    {en:'procurement allocation',zh:'采购库存分配',aliases:[]},
    {en:'plan cancelled',zh:'计划已取消',aliases:[]}
  ];
  return text.split(' · ').map(segment=>{
    const normalized=segment.trim();
    const pair=phrases.find(p=>normalized===p.en||normalized===p.zh||p.aliases.includes(normalized));
    return pair?(typeof L!=='undefined'&&L==='zh'?pair.zh:pair.en):segment;
  }).join(' · ');
}
function cl42MovementActionLabel(entry){
  const total=Number(entry?.totalDelta)||0;
  const reserved=Number(entry?.reservedDelta)||0;
  if(total>0)return tr('s37StockAdded');
  if(total<0)return tr('s37StockUsed');
  if(reserved>0)return tr('s37StockReserved');
  if(reserved<0)return tr('s37StockReleased');
  return typeof L!=='undefined'&&L==='zh'?'无库存变化':'No stock change';
}

;
/* cargoLinkStep43HandlingChoice */
(function(){
  if(window.__cargoLinkStep43HandlingChoiceReady)return;
  window.__cargoLinkStep43HandlingChoiceReady=true;
  if(typeof T==='undefined')return;
  Object.assign(T.en,{
    s43SupervisorChoiceSub:'Choose how to handle this task before opening it. You can assign Workers or complete the work personally.',
    s43AssignWorkers:'Assign Workers',
    s43AssignWorkersSub:'Choose one or more Workers. You will still be able to update the task.',
    s43HandlePersonalSub:'Complete the task yourself without assigning a Worker.'
  });
  Object.assign(T.zh,{
    s43SupervisorChoiceSub:'打开任务前，请选择处理方式：分配员工执行，或由主管亲自处理。',
    s43AssignWorkers:'分配员工',
    s43AssignWorkersSub:'选择一名或多名员工执行任务；主管仍可更新任务进度。',
    s43HandlePersonalSub:'无需分配员工，由主管亲自完成此任务。'
  });
  const depts=new Set(['Manufacturing','Procurement','Quality Assurance','Logistics']);
  const office=v=>{try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const groupKey=t=>{try{return typeof taskGroupKey==='function'?taskGroupKey(t):(t?.groupId||t?.id||'');}catch(_e){return t?.groupId||t?.id||'';}};
  const allTasks=()=>typeof salesProjectTasks!=='undefined'&&Array.isArray(salesProjectTasks)?salesProjectTasks:[];
  function resolve(id){return allTasks().find(t=>t.id===id)||allTasks().find(t=>groupKey(t)===id)||null;}
  function representative(t){try{return typeof representativeTask==='function'?(representativeTask(t)||t):t;}catch(_e){return t;}}
  function isSupervisorUser(){return !!(typeof me!=='undefined'&&me&&me.position==='Supervisor'&&depts.has(me.dept));}
  function deptRows(task){
    const dept=me?.dept;
    if(!task||!dept||dept==='Quality Assurance')return [];
    const rows=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:logisticsTasks;
    const key=groupKey(task);
    const ids=new Set(allTasks().filter(t=>groupKey(t)===key).map(t=>t.id));
    ids.add(key);ids.add(task.id);
    return (rows||[]).filter(row=>(row.linkedSalesGroupId||'')===key||ids.has(row.linkedSalesTaskId||'')).filter(row=>!me?.office||office(row.office)===office(me.office));
  }
  function supervisorAssignmentState(task){
    const dept=me?.dept;
    if(dept==='Quality Assurance'){
      const r=representative(task),g=allTasks().filter(t=>groupKey(t)===groupKey(task));
      const match=g.find(t=>t.qaQcSupervisor===me.u)||r;
      const supervisor=match.qaQcSupervisor||(match.qaQcAssignees||[]).find(u=>u===me.u);
      return {owns:supervisor===me.u,
        workers:[...(match.qaQcWorkers||[])].filter(Boolean),
        personal:!!match.qaQcSupervisorHandlingPersonally};
    }
    const rows=deptRows(task);
    const mine=rows.filter(row=>row.supervisorAssignedTo===me.u||row.assignedTo===me.u);
    const workers=[...new Set(mine.flatMap(row=>Array.isArray(row.workerAssignees)?row.workerAssignees:[]).filter(Boolean))];
    return {owns:mine.some(row=>row.supervisorAssignedTo===me.u||row.assignedTo===me.u),workers,
      personal:mine.some(row=>!!row.supervisorHandlingPersonally)};
  }
  function applicableStage(task){
    const dept=me?.dept;
    let stage='';try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'');}catch(_e){stage=task.cargoStatus||'';}
    if(stage==='Delivered'||task.status==='Completed')return false;
    if(dept==='Manufacturing')return stage==='Manufacturing';
    if(dept==='Quality Assurance')return stage==='QA/QC';
    if(dept==='Logistics')return ['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage);
    if(dept==='Procurement'){
      if(stage==='Procurement')return true;
      try{const request=typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null;
        if(request&&['Submitted','Sourcing','Ordered','InTransit'].includes(request.status))return true;
      }catch(_e){}
    }
    return false;
  }
  function taskInMyOffice(task){
    const values=[];
    allTasks().filter(t=>groupKey(t)===groupKey(task)).forEach(t=>{
      if(t.assignedOffice)values.push(t.assignedOffice);
      if(t.office)values.push(t.office);
      if(Array.isArray(t.targetOffices))values.push(...t.targetOffices);
    });
    return !values.length||values.some(v=>office(v)===office(me?.office));
  }
  function shouldOfferChoice(task){
    if(!isSupervisorUser()||!task?.projectConfirmed||!taskInMyOffice(task)||!applicableStage(task))return false;
    const a=supervisorAssignmentState(task);
    return a.owns&&!a.workers.length&&!a.personal;
  }
  function ensureModal(){
    let modal=document.getElementById('supervisorHandlingChoiceModal');if(modal)return modal;
    modal=document.createElement('div');modal.id='supervisorHandlingChoiceModal';modal.className='modal';
    modal.innerHTML='<div class="modalCard"><div class="modalTop"><div><h2 id="s43ChoiceTitle"></h2><p class="muted" id="s43ChoiceProject"></p></div><button type="button" class="close" id="s43ChoiceClose">×</button></div><p class="muted" id="s43ChoiceSub"></p><div class="managerHandlingChoiceGrid"><button class="managerHandlingChoiceBtn" type="button" id="s43ChooseWorkers"><b></b><small></small></button><button class="managerHandlingChoiceBtn" type="button" id="s43ChoosePersonal"><b></b><small></small></button></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('#s43ChoiceClose').addEventListener('click',closeModal);
    modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
    return modal;
  }
  let choiceTaskId='';
  let pendingWorkerOpen='';
  function closeModal(){document.getElementById('supervisorHandlingChoiceModal')?.classList.remove('show');choiceTaskId='';}
  function showModal(task){
    const m=ensureModal();choiceTaskId=task.id;
    m.querySelector('#s43ChoiceTitle').textContent=tr('chooseTaskHandling');
    m.querySelector('#s43ChoiceProject').textContent=`${task.projectId||'-'} · ${task.title||''}`;
    m.querySelector('#s43ChoiceSub').textContent=tr('s43SupervisorChoiceSub');
    const workers=m.querySelector('#s43ChooseWorkers'),personal=m.querySelector('#s43ChoosePersonal');
    workers.querySelector('b').textContent=tr('s43AssignWorkers');
    workers.querySelector('small').textContent=tr('s43AssignWorkersSub');
    personal.querySelector('b').textContent=tr('handlePersonally');
    personal.querySelector('small').textContent=tr('s43HandlePersonalSub');
    workers.onclick=()=>{
      const id=choiceTaskId;closeModal();if(!id)return;
      pendingWorkerOpen=id;
      if(typeof window.openSupervisorWorkerModal==='function')window.openSupervisorWorkerModal(id);
    };
    personal.onclick=()=>{
      const id=choiceTaskId;closeModal();if(id&&typeof window.supervisorHandlePersonally==='function')window.supervisorHandlePersonally(id,true);
    };
    m.classList.add('show');
  }
  // The existing Manager handling-choice wrapper continues to handle Managers;
  // this extension adds the missing Supervisor gate without interfering with Workers.
  const existingOpen=window.openTaskWorkspace||openTaskWorkspace;
  const guardedOpen=function(taskId){
    const task=resolve(taskId);
    if(task&&shouldOfferChoice(task)){showModal(task);return;}
    const result=existingOpen.apply(this,arguments);
    // Older Manager popup used the generic "Manage Worker" wording even though
    // Managers now assign Supervisors (not Workers) in the established hierarchy.
    if(me?.position==='Manager'&&depts.has(me.dept)){
      const managerModal=document.getElementById('managerHandlingChoiceModal');
      if(managerModal?.classList.contains('show')){
        const btn=managerModal.querySelector('#managerChoiceWorkers');
        if(btn){
          const heading=btn.querySelector('b'),sub=btn.querySelector('small');
          if(heading)heading.textContent=tr('assignSupervisor');
          if(sub)sub.textContent=tr('supervisorOnlyAssignment');
        }
      }
    }
    return result;
  };
  window.openTaskWorkspace=openTaskWorkspace=guardedOpen;
  // When assigning Workers through this popup, proceed to the selected workspace
  // only after an assignment actually saves successfully.
  const priorSaveWorkers=window.saveSupervisorWorkerAssignment;
  if(typeof priorSaveWorkers==='function'){
    window.saveSupervisorWorkerAssignment=function(){
      const pending=pendingWorkerOpen;
      const outcome=priorSaveWorkers.apply(this,arguments);
      if(pending){
        const modal=document.getElementById('supervisorWorkerModal');
        const task=resolve(pending);
        if(task&&!modal?.classList.contains('show')&&supervisorAssignmentState(task).workers.length){
          pendingWorkerOpen='';
          setTimeout(()=>{
            if(isSupervisorUser())guardedOpen(task.id);
          },0);
        }
      }
      return outcome;
    };
  }
  const priorCloseWorkers=window.closeSupervisorWorkerModal;
  if(typeof priorCloseWorkers==='function'){
    window.closeSupervisorWorkerModal=function(){
      const out=priorCloseWorkers.apply(this,arguments);
      // An unsuccessful Save keeps the editor open; cancelling it clears the pending request.
      if(!document.getElementById('supervisorWorkerModal')?.classList.contains('show'))pendingWorkerOpen='';
      return out;
    };
  }
  // Both the Manager and Supervisor choice dialogs inherit the same clear visual design.
})();

;
/* cargoLinkManufacturingAllRolesPurchaseAccessV2 */
/* Procurement requests may be raised by Manufacturing Managers, Supervisors,
   and Workers, but the project must belong to the user's existing assigned list.
   Procurement approval, ordering and goods-receipt rules are not changed. */
(function(){
  if(window.__clManufacturingAllRolesPurchaseAccessV2)return;
  window.__clManufacturingAllRolesPurchaseAccessV2=true;
  if(typeof s7v2CanSubmitPurchaseRequest!=='function'||typeof s7v2SubmitPurchaseRequest!=='function')return;
  const formerPermission=s7v2CanSubmitPurchaseRequest;
  s7v2CanSubmitPurchaseRequest=function(){
    return (typeof isManufacturingUser==='function' && isManufacturingUser() &&
      ['Manager','Supervisor','Worker'].includes(me?.position||'Worker')) ||
      formerPermission.apply(this,arguments);
  };
  const formerSubmit=s7v2SubmitPurchaseRequest;
  s7v2SubmitPurchaseRequest=function(){
    if(typeof isManufacturingUser==='function'&&isManufacturingUser()){
      // Reject stale or manually altered selections that are not authorised for this user.
      const selected=document.getElementById('s7v2PurchaseProject')?.value||s7v2PurchaseDraft?.taskId||'';
      const permitted=typeof s7v2ManufacturingProjects==='function'?
        s7v2ManufacturingProjects().some(task=>task.id===selected):false;
      if(!permitted){
        const message=typeof L!=='undefined'&&L==='zh'
          ?'请先选择您获授权的进行中生产项目。'
          :'Select an ongoing Manufacturing project assigned to you before submitting.';
        if(typeof showRequirementToast==='function')showRequirementToast(message);
        return;
      }
    }
    return formerSubmit.apply(this,arguments);
  };
})();

;
/* clPurchaseRequestPersistenceFix */
/* Preserve submitted Manufacturing purchase requests across re-renders, reloads,
   and saves from a second tab; surface their status near the request form.
   Changes are staged before the Supabase transaction. */
(function(){
  if(window.__clPurchaseRequestPersistenceFix)return;
  window.__clPurchaseRequestPersistenceFix=true;
  const JOURNAL_KEY='clPurchaseRequestJournalV1';
  const isRequest=request=>!!request&&(request.workflowVersion===2||request.isPurchaseRequest===true);
  const array=value=>Array.isArray(value)?value:[];
  const read=(key)=>{try{return JSON.parse(clStore.getItem(key)||'[]');}catch(error){return [];}};
  const esc=value=>typeof escapeHtml==='function'?escapeHtml(String(value??'')):String(value??'');
  const lang=(en,cn)=>typeof L!=='undefined'&&L==='zh'?cn:en;
  const statusRank={Submitted:1,Sourcing:2,Ordered:3,InTransit:4,Arrived:5,Received:6,Cancelled:7};
  function leanRequest(request){
    // Backup the request ledger without large attachment DataURLs that exhaust storage.
    const clone={...request};
    delete clone.poDocumentDataUrl;delete clone.doDocumentDataUrl;
    const update={...(request.procurementUpdate||{})};
    for(const key of Object.keys(update))if(/dataurl|base64|filecontent|blob/i.test(key))delete update[key];
    clone.procurementUpdate=update;
    return clone;
  }
  function journal(){return array(read(JOURNAL_KEY)).filter(isRequest);}
  function saveJournal(){
    if(typeof s7MaterialRequests==='undefined')return;
    const ledger=new Map();
    for(const request of journal())if(request?.id)ledger.set(request.id,request);
    for(const request of array(s7MaterialRequests)){
      if(!isRequest(request)||!request.id)continue;
      const clean=leanRequest(request);
      const old=ledger.get(request.id);
      if(!old || (statusRank[clean.status]||0)>=(statusRank[old.status]||0))ledger.set(request.id,clean);
    }
    const requests=[...ledger.values()].sort((a,b)=>String(b.requestedAt||b.submittedAt||'').localeCompare(String(a.requestedAt||a.submittedAt||'')));
    try{clStore.setItem(JOURNAL_KEY,JSON.stringify(requests));}
    catch(error){
      console.warn('CargoLink purchase-request backup storage is full:',error);
      // Do not let an optional backup prevent the main purchase request from saving.
      try{clStore.setItem(JOURNAL_KEY,JSON.stringify(requests.slice(0,75)));}catch(_){ }
    }
  }
  function recoverMissingRequests(persist=false){
    if(typeof s7MaterialRequests==='undefined')return false;
    let changed=false;
    const existing=new Set(array(s7MaterialRequests).map(request=>String(request?.id||'')));
    const sources=[...journal(),...array(read('clMaterialRequests')).filter(isRequest)];
    for(const request of sources){
      if(!request?.id||existing.has(String(request.id)))continue;
      s7MaterialRequests.push(request);existing.add(String(request.id));changed=true;
    }
    if(changed&&persist){
      try{clStore.setItem('clMaterialRequests',JSON.stringify(s7MaterialRequests));}
      catch(error){console.warn('CargoLink recovered purchase requests in memory but could not persist them:',error);}
    }
    return changed;
  }
  // The original automatic cleanup drops requests if a transient sync does not
  // contain their parent project. Never silently delete a submitted purchase order.
  if(typeof s7CleanupOrphanRequests==='function'){
    const previousCleanup=s7CleanupOrphanRequests;
    s7CleanupOrphanRequests=function(){
      const retained=array(s7MaterialRequests).filter(isRequest);
      previousCleanup.apply(this,arguments);
      const ids=new Set(array(s7MaterialRequests).map(request=>request?.id));
      for(const request of retained)if(!ids.has(request.id)){s7MaterialRequests.push(request);ids.add(request.id);}
    };
  }
  if(typeof applyAppState==='function'){
    const originalApply=applyAppState;
    applyAppState=function(state){
      const result=originalApply.apply(this,arguments);
      recoverMissingRequests(true);
      return result;
    };
  }
  if(typeof save==='function'){
    const originalSave=save;
    save=function(){
      recoverMissingRequests(false);
      const result=originalSave.apply(this,arguments);
      if(result?.ok!==false){saveJournal();recoverMissingRequests(false);}
      return result;
    };
  }
  function visibleManufacturingRequests(){
    if(typeof s7MaterialRequests==='undefined')return [];
    const office=typeof s7Office==='function'?s7Office(me?.office):String(me?.office||'');
    return array(s7MaterialRequests).filter(request=>isRequest(request)&&
      (typeof s7Office==='function'?s7Office(request.office)===office:String(request.office||'')===office))
      .sort((a,b)=>String(b.requestedAt||b.submittedAt||'').localeCompare(String(a.requestedAt||a.submittedAt||'')));
  }
  function trackerHTML(){
    const requests=visibleManufacturingRequests();
    return `<section id="clPurchaseRequestsTracker" class="clRequestTracker" aria-live="polite">
      <div class="clRequestTrackerHead"><div><h3>${lang('Manufacturing Purchase Requests','生产采购申请记录')}</h3>
      <p>${lang('Submitted orders remain listed here while Procurement processes them.','已提交的采购申请将在这里保留，直到采购部完成处理。')}</p></div>
      <span class="clRequestTrackerCount">${requests.length}</span></div>
      ${requests.length?`<div class="clRequestTrackerList">${requests.map(r=>{
        const state=String(r.status||'Submitted');
        const stateText=typeof s7v2RequestStatusLabel==='function'?s7v2RequestStatusLabel(state):state;
        const update=r.procurementUpdate||{};
        const items=array(r.items).map(item=>`${esc(item.name||'-')} × ${esc(item.requestedQty??item.requiredQty??item.quantity??0)} ${esc(item.unit||'')}`).join(' · ');
        return `<article class="clRequestTrackerItem" data-purchase-id="${esc(r.id)}">
          <div class="clRequestTrackerItemHead"><b>${esc(r.projectId||'-')} · ${esc(r.id)}</b><span class="clRequestTrackerStatus ${esc(state.toLowerCase())}">${esc(stateText)}</span></div>
          <small>${items||'-'}</small>
          <small>${lang('Requested by','申请人')}: ${esc(r.requestedBy||'-')} · ${lang('Submitted','提交时间')}: ${esc(r.submittedAt||r.requestedAt||'-')}</small>
          ${update.orderId?`<small>${lang('Purchase Order','采购订单')}: ${esc(update.orderId)}${update.eta?` · ETA: ${esc(update.eta)}`:''}</small>`:''}
        </article>`;
      }).join('')}</div>`:
      `<div class="clRequestTrackerEmpty">${lang('No purchase requests submitted yet. New requests will appear here after submission.','目前没有采购申请。提交后，申请将在此显示。')}</div>`}
    </section>`;
  }
  if(typeof inventoryHTML==='function'){
    const originalInventoryHTML=inventoryHTML;
    inventoryHTML=function(){
      const html=originalInventoryHTML.apply(this,arguments);
      if(!(typeof isManufacturingUser==='function'&&isManufacturingUser()))return html;
      const grid='<div class="s7v2RoleGrid">';
      if(html.includes(grid))return html.replace(grid,trackerHTML()+grid);
      return trackerHTML()+html;
    };
  }
  // Include an order reference in the success message, and scroll to the visible
  // status list rather than making the order appear to vanish when the form resets.
  if(typeof s7v2SubmitPurchaseRequest==='function'){
    const originalSubmit=s7v2SubmitPurchaseRequest;
    s7v2SubmitPurchaseRequest=function(){
      const ids=new Set(array(s7MaterialRequests).map(request=>request?.id));
      const result=originalSubmit.apply(this,arguments);
      const newlyCreated=array(s7MaterialRequests).find(request=>isRequest(request)&&!ids.has(request.id));
      if(newlyCreated){
        saveJournal();
        const tracker=document.getElementById('clPurchaseRequestsTracker');
        if(tracker){tracker.scrollIntoView({behavior:'smooth',block:'start'});const item=[...tracker.querySelectorAll('[data-purchase-id]')].find(el=>el.dataset.purchaseId===newlyCreated.id);if(item)item.style.borderColor='rgba(125,211,252,.65)';}
      }
      return result;
    };
  }
  // Recover saved requests from previous sessions and retain a separate compact ledger.
  recoverMissingRequests(true);
  saveJournal();
})();

;
/* clReliableProcurementInventoryFlowV3 */
/* Confirm procurement receipt against the actual office inventory and persisted
   movement ledger. Do not report success from the order status alone. */
(()=>{
 if(window.__clReliableProcurementInventoryFlowV3)return;
 window.__clReliableProcurementInventoryFlowV3=true;
 const locked=new Set();
 const lang=(english,chinese)=>typeof L!=='undefined'&&L==='zh'?chinese:english;
 const warn=text=>{if(typeof showRequirementToast==='function')showRequirementToast(text);else alert(text);};
 const good=text=>{if(typeof showSuccessToast==='function')showSuccessToast(text);};
 const stamp=()=>typeof nowStamp==='function'?nowStamp():new Date().toISOString();
 const number=v=>{const n=Number(v);return Number.isFinite(n)?n:NaN;};
 const amount=(value,unit)=>typeof clQuantityNormalise==='function'?clQuantityNormalise(value,unit):Math.round(Number(value)*1000)/1000;
 const tonnage=unit=>typeof clQuantityIsTonnage==='function'?clQuantityIsTonnage(unit):/\b(?:t|mt|tons?|tonnes?|tonnage)\b/i.test(String(unit||''));
 const canonical=v=>String(v||'').trim().toLocaleLowerCase();
 const office=v=>typeof s7Office==='function'?s7Office(v):String(v||'');
 const list=v=>Array.isArray(v)?v:[];
 const req=id=>typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
 const ownStock=(stock,request,item)=>!!stock&&office(stock.office)===office(request.office)&&canonical(stock.name)===canonical(item.name)&&canonical(stock.unit||'pcs')===canonical(item.unit||'pcs');
 const docRef=request=>String(request?.procurementUpdate?.orderId||request?.id||'');
 const receiptRemark=request=>`${request.projectId||'-'} · ${docRef(request)} · ${request.id}`;
 const actor=()=>String(me?.u||'Procurement');
 const markers=(movement,request,item)=>{
   if(String(movement.purchaseRequestId||'')===String(request.id)&&String(movement.purchaseItemId||'')===String(item.id))return true;
   // Match receipts saved by earlier CargoLink builds (which lacked request IDs).
   const ref=String(movement.remarks||'');
   const id=docRef(request);
   return !!id&&ref.includes(id)&&
      String(movement.itemName||'').trim().toLocaleLowerCase()===canonical(item.name)&&
      office(movement.office)===office(request.office)&&
      String(movement.type||'').toLocaleLowerCase().includes('receipt');
 };
 const alreadyMoved=(request,item)=>list(s7InventoryMovements).some(m=>markers(m,request,item)&&Number(m.totalDelta)>0);
 function findInventory(request,item){
   const byId=typeof s7InventoryItem==='function'?s7InventoryItem(item.inventoryItemId):null;
   if(ownStock(byId,request,item))return byId;
   return list(s7InventoryItems).find(stock=>ownStock(stock,request,item))||null;
 }
 function receiptQuantity(request,item){
   const delivered=list(request.procurementUpdate?.items).find(r=>String(r.itemId||'')===String(item.id));
   return number(delivered?.deliveredQty??item.receivedQty??item.requestedQty??item.requiredQty??item.quantity);
 }
 function savedState(id){
   try{
     const orders=JSON.parse(clStore.getItem('clMaterialRequests')||'[]');
     const stocks=JSON.parse(clStore.getItem('clInventoryItems')||'[]');
     const moves=JSON.parse(clStore.getItem('clInventoryMovements')||'[]');
     return {request:list(orders).find(r=>r.id===id),stocks:list(stocks),moves:list(moves)};
   }catch(_){return {request:null,stocks:[],moves:[]};}
 }
 function persistedCorrect(id){
   const state=savedState(id),r=state.request;
   if(!r||r.status!=='Received'||!r.inventoryPostedAt||!r.receivedAt)return false;
   for(const item of list(r.items)){
     const qty=receiptQuantity(r,item);
     if(!(qty>0))return false;
     const stock=state.stocks.find(stock=>stock.id===item.inventoryItemId&&ownStock(stock,r,item));
     if(!stock||number(stock.totalStock)<0)return false;
     const moved=state.moves.some(m=>markers(m,r,item)&&Number(m.totalDelta)>0&&m.itemId===stock.id);
     if(!moved)return false;
   }
   return true;
 }
 function requestedRows(r){
   const inputs=[...document.querySelectorAll('#procEasyModal .procEasyQtyRow')];
   const items=[];
   for(const item of list(r.items)){
     const row=inputs.find(el=>el.dataset.itemId===item.id);
     const input=row?.querySelector('.procEasyArrivalQty');
     const original=receiptQuantity(r,item);
     const raw=input?number(input.value):original;
     if(!(raw>0)||(!tonnage(item.unit||'pcs')&&!Number.isInteger(raw))){
       input?.focus();
       warn(lang('Enter a valid delivered quantity. Piece quantities must be whole numbers.','请输入有效的实收数量。件数必须为整数。'));
       return null;
     }
     items.push({itemId:item.id,deliveredQty:amount(raw,item.unit||'pcs')});
   }
   if(!items.length)warn(lang('No materials found in this request.','此采购申请没有物料。'));
   return items.length?items:null;
 }
 async function deliveryDocument(r){
   const input=document.querySelector('#procEasyDoFile');
   const file=input?.files?.[0];
   if(file){
     const value=typeof readFileAsDataUrl==='function'?await readFileAsDataUrl(file):await new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(reader.result);reader.onerror=rej;reader.readAsDataURL(file);});
     return {name:file.name,dataUrl:value};
   }
   const existing=r.procurementUpdate||{};
   return {name:existing.doDocumentName||'',dataUrl:existing.doDocumentDataUrl||''};
 }
 function creditInventory(r,quantities,at,by){
   const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(r):null;
   for(const item of list(r.items)){
     const qrow=quantities.find(row=>row.itemId===item.id),qty=amount(qrow.deliveredQty,item.unit||'pcs');
     if(!(qty>0))throw new Error(`Invalid receipt quantity for ${item.name}`);
     let stock=findInventory(r,item);
     // A stale inventoryItemId may point to a different office. Never credit that stock.
     if(!stock){
       stock={id:`INV-${Date.now()}-${Math.random().toString(36).slice(2,9)}`,
         code:typeof s7v2AutoInventoryCode==='function'?s7v2AutoInventoryCode(r.office):`INV-${Date.now()}`,
         name:item.name,unit:item.unit||'pcs',office:r.office,
         totalStock:0,reservedStock:0,reorderLevel:0,createdAt:at,createdBy:by};
       s7InventoryItems.push(stock);
     }
     const hadMovement=alreadyMoved(r,item);
     // This marker prevents double credit on retries, refreshes or status replays.
     if(!hadMovement){
       stock.totalStock=amount(number(stock.totalStock||0)+qty,stock.unit);
       stock.updatedAt=at;stock.updatedBy=by;
       if(typeof s7AddMovement==='function'){
         s7AddMovement(stock,{type:typeof tr==='function'?tr('purchaseReceipt'):'Procurement Receipt',totalDelta:qty,
           task,remarks:receiptRemark(r),by});
         const latest=s7InventoryMovements[0];
         if(latest&&latest.itemId===stock.id){latest.purchaseRequestId=r.id;latest.purchaseItemId=item.id;latest.receiptOffice=r.office;}
       }
     }
     item.inventoryItemId=stock.id;
     item.receivedQty=qty;
   }
   r.inventoryPostedAt=r.inventoryPostedAt||at;
   r.inventoryPostedBy=r.inventoryPostedBy||by;
 }
 function finalize(r,quantities,document,at,by){
   const previous=r.procurementUpdate||{};
   r.procurementUpdate={...previous,doDocumentName:document.name,doDocumentDataUrl:document.dataUrl,
     items:quantities,status:'Received',updatedAt:at,updatedBy:by};
   creditInventory(r,quantities,at,by);
   r.status='Received';r.urgent=false;
   r.arrivedAt=r.arrivedAt||at;r.arrivedBy=r.arrivedBy||by;
   r.receivedAt=r.receivedAt||at;r.receivedBy=r.receivedBy||by;
   r.receivedByProcurement=true;r.receivedByManufacturing=true;
   salesProjectTasks.forEach(entry=>{
     if((typeof s7v2TaskKey==='function'?s7v2TaskKey(entry):(entry.groupId||entry.id))!==r.groupId)return;
     entry.procurementUpdate={...(entry.procurementUpdate||{}),...r.procurementUpdate,
       itemsReceivedByManufacturing:true,itemsReceivedBy:by,itemsReceivedAt:at,
       goodsReceiptConfirmedByProcurement:true,goodsReceiptConfirmedBy:by,
       goodsReceiptConfirmedAt:at,purchaseRequestId:r.id};
     entry.cargoUpdatedAt=at;
   });
   procurementTasks.forEach(entry=>{
     if((entry.linkedSalesGroupId||entry.linkedSalesTaskId)===r.groupId&&office(entry.office)===office(r.office))entry.status='Completed';
   });
   calItems=calItems.filter(entry=>!(entry.source==='procurementDelivery'&&entry.purchaseRequestId===r.id));
   if(typeof s7v2SyncRequestFile==='function')s7v2SyncRequestFile(r,document.name,document.dataUrl,'Delivery Order','deliveryOrderDocument');
   const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(r):null;
   if(task&&typeof s7v2SyncProcurementCalendar==='function')s7v2SyncProcurementCalendar(r,task);
   if(task&&typeof s7ProjectUpdate==='function'&&!r.receiptProjectUpdateLoggedAt){
     s7ProjectUpdate(task,{type:'procurementItemsReceived',stage:'Manufacturing',deliveryDate:r.procurementUpdate.eta||'',
       procurementItems:list(r.items).map(item=>({name:item.name,quantity:item.receivedQty})),receivedByDepartment:'Procurement'});
     r.receiptProjectUpdateLoggedAt=at;
   }
 }
 function showStock(received){
   if(typeof procEasyClose==='function')procEasyClose();
   // Show the result in the actual Inventory screen for an easier walkthrough.
   if(typeof renderAdmin==='function')renderAdmin('procurementStock',{preserveScroll:false,animate:false});
   const names=new Set(list(received.items).map(item=>canonical(item.name)));
   for(const row of document.querySelectorAll('#clInvList [data-clinv-row]')){
     const label=canonical(row.querySelector('.clInvItemMain b')?.textContent);
     if(names.has(label)){row.classList.add('clReceiptFreshStock');}
   }
   good(lang('Goods received. Stock and inventory movement history have been saved.','收货成功，库存及库存变动记录已保存。'));
 }
 function busy(v){
   document.querySelectorAll('#procEasyModal button[onclick*="procEasyMarkArrived"]').forEach(btn=>{
     if(v){btn.dataset.clOldReceiptText=btn.textContent;btn.disabled=true;btn.textContent=lang('Saving goods receipt…','正在保存收货…');}
     else{btn.disabled=false;if(btn.dataset.clOldReceiptText){btn.textContent=btn.dataset.clOldReceiptText;delete btn.dataset.clOldReceiptText;}}
   });
 }
 window.procEasyMarkArrived=async function(id){
   if(locked.has(id))return;
   let r=req(id);
   if(!r||!((typeof s7v2CanProcessRequest==='function')&&s7v2CanProcessRequest(r)))return;
   if(r.status==='Received'){
     if(persistedCorrect(id)){showStock(r);return;}
     // Repair a recorded goods receipt only when the stock was never posted.
     const entries=list(r.items).map(i=>({itemId:i.id,deliveredQty:receiptQuantity(r,i)}));
     if(entries.length&&!entries.some(e=>!(e.deliveredQty>0))&&
        entries.every(e=>{const item=list(r.items).find(i=>i.id===e.itemId);return !alreadyMoved(r,item)&&!findInventory(r,item);})){ 
       locked.add(id);try{creditInventory(r,entries,stamp(),actor());const result=save();if(result?.ok!==false&&persistedCorrect(id)){showStock(r);return;}}catch(error){console.error('CargoLink receipt repair failed',error);}finally{locked.delete(id);}
     }
     warn(lang('This order is marked received, but its inventory record needs checking. Do not receive it twice.','订单已标记收货，但库存记录需要检查，请勿重复入库。'));
     return;
   }
   if(!['Ordered','InTransit'].includes(String(r.status||'')))return;
   const current=r.procurementUpdate||{};
   if(!current.orderId||!current.eta||(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!current.poDocumentDataUrl)){warn(lang('Save the Purchase Order and PO document first.','请先保存采购订单及采购订单文件。'));return;}
   const lines=requestedRows(r);if(!lines)return;
   locked.add(id);busy(true);
   if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(45000);
   try{
     const doc=await deliveryDocument(r);
     if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(45000);
     if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!doc.dataUrl){warn(lang('Upload the Delivery Order before confirming receipt.','确认收货前请上传送货单。'));return;}
     // An async attachment read may refresh state; use the current in-memory request.
     r=req(id);
     if(!r){warn(lang('The purchase request could not be found.','无法找到采购申请。'));return;}
     if(r.status==='Received'&&persistedCorrect(id)){showStock(r);return;}
     if(!['Ordered','InTransit'].includes(String(r.status||'')))return;
     const at=stamp(),by=actor();
     finalize(r,lines,doc,at,by);
     const result=typeof save==='function'?save():{ok:false};
     if(result?.ok===false||!persistedCorrect(id)){
       warn(lang('Receipt was not saved to Inventory. Check your connection and retry.','收货未能保存至库存。请检查网络连接后重试。'));
       return;
     }
     showStock(r);
   }catch(error){
     console.error('CargoLink procurement goods receipt failed:',error);
     warn(lang('Goods receipt failed; the order was not confirmed successfully.','收货失败，订单尚未成功确认。'));
   }finally{
     locked.delete(id);busy(false);
     if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(1600);
   }
 };
})();

;
/* clReceiptAntiRollbackV4 */
/* CargoLink durable goods receipt recovery.
   The 500ms live-sync and asynchronous IndexedDB hydration can load older
   clInventoryItems/clInventoryMovements snapshots after a valid goods receipt.
   Store a compact immutable receipt evidence record outside those snapshots,
   and reconcile missing stock/movements before any save or after any state load.
   Later material usage/adjustments are respected by accounting for newer deltas. */
(()=>{
  if(window.__clReceiptAntiRollbackV4)return;
  window.__clReceiptAntiRollbackV4=true;
  const KEY='clConfirmedGoodsReceiptsV4';
  const list=v=>Array.isArray(v)?v:[];
  const norm=v=>String(v??'').trim().toLocaleLowerCase();
  const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0;};
  const rnd=v=>Math.round((num(v)+Number.EPSILON)*1000)/1000;
  const office=v=>typeof s7Office==='function'?s7Office(v):String(v||'');
  const receiptKey=(r,i)=>String(r.id)+'::'+String(i.id);
  const read=()=>{try{const a=JSON.parse(clStore.getItem(KEY)||'[]');return list(a);}catch(_){return [];}};
  const write=a=>{try{clStore.setItem(KEY,JSON.stringify(a));return true;}catch(e){console.warn('CargoLink receipt ledger could not be saved',e);return false;}};
  const sgTime=stamp=>{
    const m=String(stamp||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2}):(\d{2})/);
    return m?Date.UTC(+m[3],+m[2]-1,+m[1],+m[4],+m[5],+m[6]):0;
  };
  const movementMillis=m=>{
    const match=String(m?.id||'').match(/INV-MOVE-(\d{12,14})/);
    return match?Number(match[1]):sgTime(m?.time);
  };
  function recordedMovement(r,i){
    const ref=String(r.procurementUpdate?.orderId||r.id||'');
    return list(s7InventoryMovements).find(m=>num(m.totalDelta)>0&&(
      (String(m.purchaseRequestId||'')===String(r.id)&&String(m.purchaseItemId||'')===String(i.id))||
      (String(m.itemId||'')===String(i.inventoryItemId||'')&&
       norm(m.itemName)===norm(i.name)&&office(m.office)===office(r.office)&&
       (String(m.remarks||'').includes(String(r.id))||(ref&&String(m.remarks||'').includes(ref))))
    ));
  }
  function qtyOf(r,i){
    const row=list(r.procurementUpdate?.items).find(x=>String(x.itemId||'')===String(i.id));
    return rnd(row?.deliveredQty??i.receivedQty??i.requestedQty??i.requiredQty??0);
  }
  function stockOf(r,i){
    const byId=list(s7InventoryItems).find(x=>String(x.id)===String(i.inventoryItemId));
    if(byId&&office(byId.office)===office(r.office))return byId;
    return list(s7InventoryItems).find(x=>office(x.office)===office(r.office)&&norm(x.name)===norm(i.name)&&norm(x.unit||'pcs')===norm(i.unit||'pcs'))||null;
  }
  function newerDeltas(stockId,movementId,receiptMs){
    const all=list(s7InventoryMovements);
    const index=all.findIndex(m=>String(m.id)===String(movementId));
    // Inventory movements are prepended in reverse chronological order.
    const after=index>=0?all.slice(0,index):all.filter(m=>movementMillis(m)>receiptMs);
    return rnd(after.filter(m=>String(m.itemId)===String(stockId)).reduce((v,m)=>v+num(m.totalDelta),0));
  }
  let processing=false;
  let savingJournal=false;
  function captureReceiptEvidence(){
    let journal=read(),changed=false;
    const known=new Set(journal.map(e=>e.key));
    for(const r of list(s7MaterialRequests)){
      if(String(r.status)!=='Received'||!r.inventoryPostedAt)continue;
      for(const item of list(r.items)){
        const key=receiptKey(r,item);if(known.has(key))continue;
        const movement=recordedMovement(r,item),stock=stockOf(r,item),qty=qtyOf(r,item);
        if(!movement||!stock||!(qty>0))continue;
        const time=movementMillis(movement)||Date.now();
        // Compute the balance immediately after this receipt (not today), so
        // previously recorded manufacturing usage never gets reversed.
        const subsequent=newerDeltas(stock.id,movement.id,time);
        journal.push({key,requestId:String(r.id),itemId:String(item.id),projectId:String(r.projectId||''),
          groupId:String(r.groupId||''),office:office(r.office),materialName:String(item.name||''),
          unit:String(item.unit||'pcs'),qty,stockId:String(stock.id),stockCode:String(stock.code||''),
          stockAfter:rnd(num(stock.totalStock)-subsequent),reservedAfter:num(stock.reservedStock),
          receiptMillis:time,receiptMovement:{...movement,itemId:stock.id,purchaseRequestId:r.id,purchaseItemId:item.id},
          inventoryPostedAt:r.inventoryPostedAt,receivedAt:r.receivedAt||r.inventoryPostedAt,receivedBy:r.receivedBy||'',
          orderId:String(r.procurementUpdate?.orderId||''),
          doDocumentName:String(r.procurementUpdate?.doDocumentName||''),
          doDocumentRef:String(r.procurementUpdate?.doDocumentDataUrl||'').startsWith('idb://')?r.procurementUpdate.doDocumentDataUrl:''});
        known.add(key);changed=true;
      }
    }
    if(changed){savingJournal=true;try{write(journal);}finally{savingJournal=false;}}
    return changed;
  }
  function reconcileReceipts(){
    if(processing||savingJournal)return false;
    const rows=read();if(!rows.length)return false;
    processing=true;let changed=false;
    try{
      for(const e of rows){
        if(!e||!(num(e.qty)>0)||!e.stockId||!e.requestId)continue;
        const request=list(s7MaterialRequests).find(r=>String(r.id)===String(e.requestId));
        // Do not resurrect an inventory item which was explicitly deleted.
        const isDeleted=list(s7InventoryMovements).some(m=>String(m.itemId)===String(e.stockId)&&
          (/delete|删除|移除/i).test(String(m.type||''))&&movementMillis(m)>=num(e.receiptMillis));
        if(isDeleted)continue;
        let item=list(s7InventoryItems).find(i=>String(i.id)===String(e.stockId));
        if(!item){
          // Only reuse the same material from the same office, never another office's stock.
          item=list(s7InventoryItems).find(i=>office(i.office)===office(e.office)&&norm(i.name)===norm(e.materialName)&&norm(i.unit||'pcs')===norm(e.unit||'pcs'));
        }
        if(!item){
          item={id:e.stockId,code:e.stockCode||('INV-RECEIPT-'+e.stockId.slice(-5)),name:e.materialName,
            unit:e.unit||'pcs',office:e.office,totalStock:0,reservedStock:0,reorderLevel:0,
            createdAt:e.receivedAt,createdBy:e.receivedBy||'Procurement'};
          s7InventoryItems.push(item);changed=true;
        }
        const mData=e.receiptMovement||{};
        let movement=list(s7InventoryMovements).find(m=>String(m.id)===String(mData.id));
        if(!movement){
          // Deduplicate receipt by its request+line identifier on other software versions.
          movement=list(s7InventoryMovements).find(m=>String(m.purchaseRequestId)===String(e.requestId)&&String(m.purchaseItemId)===String(e.itemId));
        }
        if(!movement){
          movement={...mData,id:String(mData.id||('INV-MOVE-RECOVER-'+e.requestId+'-'+e.itemId)),
            itemId:item.id,itemCode:item.code,itemName:item.name,office:item.office,
            type:mData.type||'Procurement Receipt',totalDelta:num(e.qty),reservedDelta:0,
            time:mData.time||e.receivedAt,remarks:mData.remarks||`${e.projectId} · ${e.orderId} · ${e.requestId}`,
            purchaseRequestId:e.requestId,purchaseItemId:e.itemId};
          // Reinsert by timestamp, not at the end: older pre-receipt
          // movements must not be counted as later consumption/receipts.
          const insertion=s7InventoryMovements.findIndex(m=>movementMillis(m)<num(e.receiptMillis));
          if(insertion<0)s7InventoryMovements.push(movement);else s7InventoryMovements.splice(insertion,0,movement);
          changed=true;
        }
        // Preserve the result of subsequent material-use and stock-adjustment records.
        const later=newerDeltas(item.id,movement.id,num(e.receiptMillis));
        const expected=rnd(Math.max(0,num(e.stockAfter)+later));
        if(num(item.totalStock)+.0001<expected){item.totalStock=expected;item.updatedAt=e.receivedAt;item.updatedBy=e.receivedBy;changed=true;}
        const reqItem=list(request?.items).find(x=>String(x.id)===String(e.itemId));
        if(reqItem){
          if(String(reqItem.inventoryItemId||'')!==String(item.id)){reqItem.inventoryItemId=item.id;changed=true;}
          if(!(num(reqItem.receivedQty)>0)){reqItem.receivedQty=num(e.qty);changed=true;}
        }
        if(request){
          if(['Submitted','Sourcing','Ordered','InTransit','Arrived',''].includes(String(request.status||''))){request.status='Received';changed=true;}
          if(!request.inventoryPostedAt){request.inventoryPostedAt=e.inventoryPostedAt;changed=true;}
          if(!request.receivedAt){request.receivedAt=e.receivedAt;changed=true;}
          if(!request.receivedByProcurement){request.receivedByProcurement=true;changed=true;}
          request.procurementUpdate=request.procurementUpdate||{};
          if(request.procurementUpdate.status!=='Received'){request.procurementUpdate.status='Received';changed=true;}
          if(!request.procurementUpdate.doDocumentName&&e.doDocumentName){request.procurementUpdate.doDocumentName=e.doDocumentName;changed=true;}
          if(!request.procurementUpdate.doDocumentDataUrl&&e.doDocumentRef){request.procurementUpdate.doDocumentDataUrl=e.doDocumentRef;changed=true;}
          if(!request.receivedByManufacturing){request.receivedByManufacturing=true;changed=true;}
        }
      }
      if(changed)window.__clReceiptRecoveryCount=(window.__clReceiptRecoveryCount||0)+1;
      return changed;
    }finally{processing=false;}
  }
  // Install after all historical wrappers, so the real synchronous persistence
  // path cannot write stale inventory over a confirmed receipt.
  const baseSaveLocal=saveLocalState;
  saveLocalState=function(){
    if(!processing){captureReceiptEvidence();reconcileReceipts();}
    return baseSaveLocal.apply(this,arguments);
  };
  const baseApply=applyAppState;
  applyAppState=function(state){
    const result=baseApply.apply(this,arguments);
    if(reconcileReceipts()){
      const saved=baseSaveLocal.call(this);
      if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}
    }
    return result;
  };
  // Repair old receipts where the entire inventory item was lost in an earlier
  // version. Don't guess/credit if a matching stock item still exists.
  function recoverLegacyMissingItems(){
    let changed=false;
    for(const r of list(s7MaterialRequests)){
      if(r.status!=='Received'||!r.inventoryPostedAt)continue;
      for(const line of list(r.items)){
        if(read().some(e=>e.key===receiptKey(r,line)))continue;
        const existing=stockOf(r,line),recorded=recordedMovement(r,line);
        const isDeleted=list(s7InventoryMovements).some(m=>String(m.itemId||'')===String(line.inventoryItemId||'')&&/delete|删除|移除/i.test(String(m.type||'')));
        if(isDeleted)continue;
        const qty=qtyOf(r,line);if(!(qty>0))continue;
        const stamp=r.receivedAt||r.inventoryPostedAt;
        // Old received orders may have retained their movement but lost the stock row.
        // Reconstruct from the whole movement log rather than adding the receipt twice.
        if(!existing){
          const id=line.inventoryItemId||`INV-RECOVER-${r.id}-${line.id}`;
          const recordedTotal=list(s7InventoryMovements).filter(m=>String(m.itemId||'')===String(id)).reduce((n,m)=>n+num(m.totalDelta),0);
          const newStock={id,
            code:recorded?.itemCode||(typeof s7v2AutoInventoryCode==='function'?s7v2AutoInventoryCode(r.office):`INV-RECOVER-${Date.now()}`),
            name:line.name,unit:line.unit||'pcs',office:r.office,totalStock:rnd(Math.max(0,recorded?recordedTotal:qty)),reservedStock:0,
            reorderLevel:0,createdAt:stamp,createdBy:r.receivedBy||'Procurement'};
          s7InventoryItems.push(newStock);line.inventoryItemId=newStock.id;line.receivedQty=qty;changed=true;
        }
        if(!recorded&&!existing){
          const stock=stockOf(r,line);
          const m={id:`INV-MOVE-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,itemId:stock.id,
            itemCode:stock.code,itemName:line.name,office:r.office,type:'Procurement Receipt',totalDelta:qty,reservedDelta:0,
            projectId:r.projectId||'',projectGroupId:r.groupId||'',remarks:`${r.projectId||''} · ${r.procurementUpdate?.orderId||r.id} · ${r.id}`,
            time:stamp,by:r.receivedBy||'Procurement',purchaseRequestId:r.id,purchaseItemId:line.id};
          s7InventoryMovements.unshift(m);changed=true;
        }
        // A prior version might retain a receipt movement but store the old
        // stock balance. Use known movement totals as a conservative lower bound.
        const stock=stockOf(r,line);
        if(stock&&recorded){
          const net=list(s7InventoryMovements).filter(m=>String(m.itemId||'')===String(stock.id)).reduce((n,m)=>n+num(m.totalDelta),0);
          if(num(stock.totalStock)+.0001<net){stock.totalStock=rnd(net);changed=true;}
        }
      }
    }
    if(changed){captureReceiptEvidence();const saved=saveLocalState();if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}}
    return changed;
  }
  // A maintenance entry point is useful when importing data from an older HTML.
  window.clRepairReceivedInventory=function(){
    const changed=reconcileReceipts()||recoverLegacyMissingItems();
    if(changed){const saved=saveLocalState();if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}}
    if(typeof renderAdmin==='function'&&typeof page!=='undefined')renderAdmin(page,{preserveScroll:true,animate:false});
    return changed;
  };
  // Record new receipts as soon as their normal handler has saved successfully.
  const baseReceive=window.procEasyMarkArrived;
  window.procEasyMarkArrived=async function(id){
    const result=await baseReceive.apply(this,arguments);
    const req=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
    if(req?.status==='Received'){
      captureReceiptEvidence();
      const repaired=reconcileReceipts();
      if(repaired){const saved=saveLocalState();if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}}
    }
    return result;
  };
  // Backfill from previously confirmed receipts with intact movements on load.
  captureReceiptEvidence();
  if(reconcileReceipts()){
    const saved=saveLocalState();if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}
  }
  // The prior HTML could leave a Received order with neither an inventory row
  // nor a receipt movement. Repair only that unambiguous missing-item case.
  setTimeout(()=>{try{recoverLegacyMissingItems();}catch(err){console.warn('CargoLink legacy receipt recovery skipped',err);}},350);
})();

;
/* clManufacturingCommitProtectionV1 */
/* Protect completed/partial manufacturing saves against delayed hydration, stale
   live-sync snapshots, and other tabs saving older clSalesProjectTasks data.
   Commit records are lean, stored separately, and only captured after a
   successful ordinary save. Never replay a completion over a QA/QC rework. */
(()=>{
  if(window.__clManufacturingCommitProtectionV1)return;
  window.__clManufacturingCommitProtectionV1=true;
  const KEY='clManufacturingCommitLedgerV1';
  const arr=x=>Array.isArray(x)?x:[];
  const num=x=>{const n=Number(x);return Number.isFinite(n)?n:0;};
  const rounded=x=>Math.round((num(x)+Number.EPSILON)*1000)/1000;
  const group=t=>String(t?.groupId||t?.id||'');
  const clone=x=>JSON.parse(JSON.stringify(x));
  const same=(a,b)=>String(a||'')===String(b||'');
  const read=()=>{try{const x=JSON.parse(clStore.getItem(KEY)||'[]');return arr(x);}catch(_){return [];}};
  const write=entries=>{try{clStore.setItem(KEY,JSON.stringify(entries.slice(-120)));return true;}catch(error){console.warn('Manufacturing commit ledger save failed',error);return false;}};
  const projectFor=(id)=>arr(salesProjectTasks).find(t=>same(t.id,id));
  const groupTasks=(k,projectId)=>arr(salesProjectTasks).filter(t=>group(t)===k&&same(t.projectId,projectId));
  const isRework=t=>['Rework Required','Rework Scheduled'].includes(String(t?.qaQcUpdate?.status||''));
  const ms=m=>{const x=String(m?.id||'').match(/INV-MOVE-(\d{12,14})/);return x?Number(x[1]):0;};
  const mergeById=(original,incoming)=>{
    const out=arr(original).slice(),known=new Set(out.map(x=>String(x?.id||'')));
    for(const e of arr(incoming))if(e?.id&&!known.has(String(e.id))){out.push(clone(e));known.add(String(e.id));}
    return out;
  };
  let transaction=null,repairing=false;
  let lastWarning=false;

  function takeContext(taskId){
    const task=projectFor(taskId);
    if(!task)return null;
    const k=group(task),ws=taskWorkspaces?.[k]||{};
    return {taskId,k,projectId:String(task.projectId||''),movementIds:new Set(arr(s7InventoryMovements).map(m=>String(m.id))),
      updateIds:new Set(arr(ws.cargoUpdates).map(e=>String(e.id))),at:Date.now()};
  }
  function capture(context){
    const task=projectFor(context.taskId),all=groupTasks(context.k,context.projectId);
    if(!task||!all.length)return;
    const movements=arr(s7InventoryMovements).filter(m=>!context.movementIds.has(String(m.id))&&group({groupId:m.projectGroupId||''})===context.k&&num(m.totalDelta)<0)
      .map(m=>{const item=arr(s7InventoryItems).find(x=>same(x.id,m.itemId));return {...clone(m),stockAfter:item?num(item.totalStock):null,reservedAfter:item?num(item.reservedStock):null};});
    const ws=taskWorkspaces?.[context.k]||{};
    const updates=arr(ws.cargoUpdates).filter(u=>!context.updateIds.has(String(u.id))&&/manufactur|materialUsage|qaQcReady/i.test(String(u.type||''))).map(clone);
    const usage=all.flatMap(t=>arr(t.materialUsageRecords)).filter(x=>x?.id);
    const notices=all.flatMap(t=>arr(t.materialOthersNotices)).filter(x=>x?.id);
    const requests=arr(s7MaterialRequests).filter(r=>same(r.groupId,context.k)).map(r=>({id:r.id,
      items:arr(r.items).map(i=>({id:i.id,usedQty:num(i.usedQty)})),
      usageRecords:arr(r.usageRecords).filter(u=>u?.id).map(clone)}));
    const record={key:context.k,projectId:context.projectId,updatedAt:Date.now(),updatedBy:me?.u||'',
      stage:String(task.cargoStatus||''),qaQcUpdate:task.cargoStatus==='QA/QC'?clone(task.qaQcUpdate||{}):null,
      items:arr(task.items).map((i,index)=>({index,name:i.name,quantity:num(i.quantity),tonnage:num(i.tonnage),
        completedQuantity:num(i.completedQuantity),completedTonnage:num(i.completedTonnage),
        progress:num(i.progress),estimatedCompletion:String(i.estimatedCompletion||'')})),
      manufacturingTaskIds:arr(manufacturingTasks).filter(t=>same(t.linkedSalesGroupId,context.k)||same(t.linkedSalesTaskId,context.taskId)||same(t.linkedSalesTaskId,context.k)).map(t=>t.id),
      movements,usageRecords:usage.map(clone),notices:notices.map(clone),requests,updates,
      calendar:arr(calItems).filter(c=>same(c.projectGroupId,context.k)&&c.source==='qaManufacturingEta').map(clone),
      extraParticipants:arr(ws.extraParticipants).slice()};
    const entries=read(),i=entries.findIndex(e=>same(e.key,context.k)&&same(e.projectId,context.projectId));
    if(i>=0){
      const old=entries[i];
      record.movements=mergeById(old.movements,record.movements);
      record.usageRecords=mergeById(old.usageRecords,record.usageRecords);
      record.notices=mergeById(old.notices,record.notices);
      record.updates=mergeById(old.updates,record.updates);
      record.requests=arr(record.requests).map(r=>{const prev=arr(old.requests).find(x=>same(x.id,r.id));return {
        ...r,items:arr(r.items).map(it=>({...it,usedQty:Math.max(num(it.usedQty),num(arr(prev?.items).find(x=>same(x.id,it.id))?.usedQty))})),
        usageRecords:mergeById(prev?.usageRecords,r.usageRecords)};});
      entries.splice(i,1);
    }
    entries.push(record);
    if(!write(entries)&&!lastWarning){
      lastWarning=true;
      try{showRequirementToast(typeof L!=='undefined'&&L==='zh'?'生产数据已保存，但防覆盖记录无法写入。请检查浏览器空间。':'Work saved, but its recovery record could not be stored. Check your connection.');}catch(_){}
    }
  }
  function reconcile(){
    if(repairing||transaction)return false;
    const entries=read();if(!entries.length)return false;
    repairing=true;let changed=false,ledgerChanged=false;
    try{
      for(const entry of entries){
        if(!entry?.key||!entry.projectId)continue;
        const siblings=groupTasks(String(entry.key),String(entry.projectId));
        if(!siblings.length)continue; // Never resurrect a genuinely deleted project.
        const representative=siblings[0];
        const currentStage=String(representative.cargoStatus||'');
        const rework=siblings.some(isRework);
        // An actual QA/QC rejection is a valid return to Manufacturing, not a stale rollback.
        if(rework&&entry.stage==='QA/QC'&&!entry.reworkAcknowledged){entry.reworkAcknowledged=true;ledgerChanged=true;}
        const newerStage=['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'].includes(currentStage);
        const canRepairProgress=!rework&&!entry.reworkAcknowledged&&!newerStage&&['Manufacturing','QA/QC'].includes(currentStage);
        if(canRepairProgress){
          for(const task of siblings){
            for(const original of arr(entry.items)){
              const dest=arr(task.items)[original.index];
              if(!dest||String(dest.name)!==String(original.name))continue;
              const beforeQ=num(dest.completedQuantity),beforeT=num(dest.completedTonnage);
              if(beforeQ+.0000001<num(original.completedQuantity)||beforeT+.0000001<num(original.completedTonnage)){
                dest.completedQuantity=Math.max(beforeQ,num(original.completedQuantity));
                dest.completedTonnage=Math.max(beforeT,num(original.completedTonnage));
                dest.progress=Math.max(num(dest.progress),num(original.progress));
                if(original.estimatedCompletion)dest.estimatedCompletion=original.estimatedCompletion;
                changed=true;
              }
            }
            if(entry.stage==='QA/QC'&&currentStage==='Manufacturing'){
              task.cargoStatus='QA/QC';
              if(!task.qaQcUpdate?.inspectionDate&&!task.qaQcUpdate?.completedAt&&entry.qaQcUpdate)task.qaQcUpdate=clone(entry.qaQcUpdate);
              task.cargoUpdatedAt=task.cargoUpdatedAt||new Date(entry.updatedAt).toISOString();
              changed=true;
            }
          }
        }
        const atQa=siblings.some(t=>t.cargoStatus==='QA/QC');
        if(atQa&&entry.stage==='QA/QC'&&!rework&&!entry.reworkAcknowledged){
          for(const t of arr(manufacturingTasks)){
            if(arr(entry.manufacturingTaskIds).includes(t.id)||same(t.linkedSalesGroupId,entry.key)||same(t.linkedSalesTaskId,entry.key)){
              if(t.status!=='Completed'){t.status='Completed';changed=true;}
            }
          }
          const ws=typeof getTaskWorkspace==='function'?getTaskWorkspace(entry.key):null;
          if(ws){
            const merged=mergeById(ws.cargoUpdates,entry.updates);
            if(merged.length!==arr(ws.cargoUpdates).length){ws.cargoUpdates=merged;changed=true;}
            const participants=new Set(arr(ws.extraParticipants));
            for(const p of arr(entry.extraParticipants))if(!participants.has(p)){participants.add(p);changed=true;}
            ws.extraParticipants=[...participants];
          }
          for(const event of arr(entry.calendar)){
            if(!arr(calItems).some(x=>same(x.owner,event.owner)&&same(x.source,event.source)&&same(x.projectGroupId,event.projectGroupId)&&same(x.date,event.date))){calItems.push(clone(event));changed=true;}
          }
        }
        // Manufacturing consumption must remain in the project audit trail even
        // when an unrelated tab supplies an older version of this project.
        for(const t of siblings){
          const u=mergeById(t.materialUsageRecords,entry.usageRecords);
          const n=mergeById(t.materialOthersNotices,entry.notices);
          if(u.length!==arr(t.materialUsageRecords).length){t.materialUsageRecords=u;changed=true;}
          if(n.length!==arr(t.materialOthersNotices).length){t.materialOthersNotices=n;changed=true;}
        }
        for(const savedReq of arr(entry.requests)){
          const r=arr(s7MaterialRequests).find(x=>same(x.id,savedReq.id));if(!r)continue;
          for(const savedLine of arr(savedReq.items)){
            const line=arr(r.items).find(x=>same(x.id,savedLine.id));
            if(line&&num(line.usedQty)+.00001<num(savedLine.usedQty)){line.usedQty=num(savedLine.usedQty);changed=true;}
          }
          const uses=mergeById(r.usageRecords,savedReq.usageRecords);
          if(uses.length!==arr(r.usageRecords).length){r.usageRecords=uses;changed=true;}
        }
        // Restore consumed-stock movements exactly once. If stock is already at
        // the post-usage balance, leave it unchanged rather than deducting twice.
        for(const savedMove of arr(entry.movements)){
          if(arr(s7InventoryMovements).some(m=>same(m.id,savedMove.id)))continue;
          const stock=arr(s7InventoryItems).find(i=>same(i.id,savedMove.itemId));
          if(!stock)continue;
          const delta=num(savedMove.totalDelta),reserved=num(savedMove.reservedDelta);
          const later=arr(s7InventoryMovements).filter(m=>same(m.itemId,stock.id)&&ms(m)>ms(savedMove));
          const laterTotal=later.reduce((sum,m)=>sum+num(m.totalDelta),0);
          const laterReserved=later.reduce((sum,m)=>sum+num(m.reservedDelta),0);
          if(savedMove.stockAfter!==null&&savedMove.stockAfter!==undefined){
            const expected=Math.max(0,rounded(num(savedMove.stockAfter)+laterTotal));
            if(num(stock.totalStock)>expected+.0001){stock.totalStock=expected;changed=true;}
          }else if(delta<0){stock.totalStock=Math.max(0,rounded(num(stock.totalStock)+delta));changed=true;}
          if(savedMove.reservedAfter!==null&&savedMove.reservedAfter!==undefined){
            const expected=Math.max(0,rounded(num(savedMove.reservedAfter)+laterReserved));
            if(num(stock.reservedStock)>expected+.0001){stock.reservedStock=expected;changed=true;}
          }else if(reserved<0){stock.reservedStock=Math.max(0,rounded(num(stock.reservedStock)+reserved));changed=true;}
          const {stockAfter,reservedAfter,...move}=savedMove;
          s7InventoryMovements.unshift(clone(move));changed=true;
        }
      }
      if(ledgerChanged)write(entries);
    }catch(err){console.warn('Manufacturing progress recovery skipped',err);}finally{repairing=false;}
    return changed;
  }

  // Department tasks must be completed when Manufacturing hands the project to
  // QA/QC, not only after Sales marks the entire shipment Delivered. The old
  // derived-status helper ignored manufacturingTasks.status and always looked
  // at linkedSalesTask.status, so a saved job appeared to revert to Ongoing.
  const previousDepartmentTaskIsCompleted=departmentTaskIsCompleted;
  departmentTaskIsCompleted=function(task){
    const manufacturingTask=arr(manufacturingTasks).some(t=>same(t.id,task?.id));
    if(!manufacturingTask)return previousDepartmentTaskIsCompleted.apply(this,arguments);
    const linked=typeof linkedSalesRepresentativeForDepartmentTask==='function'?linkedSalesRepresentativeForDepartmentTask(task):null;
    if(!linked)return task?.status==='Completed';
    if(isRework(linked))return false;
    const stage=typeof taskCargoStatus==='function'?taskCargoStatus(linked):String(linked.cargoStatus||'');
    if(stage==='Manufacturing'){
      return task?.status==='Completed'&&typeof manufacturingCompletionReady==='function'&&manufacturingCompletionReady(linked,false);
    }
    if(['QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'].includes(stage))return true;
    return linked.status==='Completed';
  };

  const baseUpdate=updateManufacturingWork;
  updateManufacturingWork=function(taskId){
    if(transaction)return;
    transaction=takeContext(taskId);
    try{return baseUpdate.apply(this,arguments);}finally{transaction=null;}
  };
  const baseSave=saveLocalState;
  saveLocalState=function(){
    if(!repairing&&!transaction)reconcile();
    const result=baseSave.apply(this,arguments);
    if(result?.ok&&transaction)capture(transaction);
    return result;
  };
  const baseApply=applyAppState;
  applyAppState=function(state){
    const result=baseApply.apply(this,arguments);
    if(reconcile()){
      const saved=saveLocalState();
      if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}
    }
    return result;
  };
  const baseSync=handleLiveSync;
  handleLiveSync=function(){
    const result=baseSync.apply(this,arguments);
    // Outer sync code may have compared the stale snapshot it just replaced.
    try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}
    return result;
  };
  window.clRepairManufacturingProgress=function(){
    const fixed=reconcile();
    if(fixed){saveLocalState();if(typeof renderAdmin==='function')renderAdmin(page,{preserveScroll:true,animate:false});}
    return fixed;
  };
  if(reconcile()){
    const persisted=saveLocalState();
    if(persisted?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}
  }
})();

;
/* clLogisticsBookingPersistenceV1 */
(()=>{
  if(window.__clLogisticsBookingPersistenceV1)return;
  window.__clLogisticsBookingPersistenceV1=true;
  const KEY='clLogisticsBookingLedgerV1';
  const array=a=>Array.isArray(a)?a:[];
  const group=t=>String(t?.groupId||t?.id||'');
  const copy=x=>JSON.parse(JSON.stringify(x));
  const read=()=>{try{return array(JSON.parse(clStore.getItem(KEY)||'[]'));}catch(_){return [];}};
  const write=e=>{try{clStore.setItem(KEY,JSON.stringify(e.slice(-80)));return true;}catch(err){console.warn('Logistics booking recovery ledger full',err);return false;}};
  let repairing=false;
  const laterStages=['Ready for Pickup','In Transit','Customs Clearance','Delivered'];
  const complete=x=>!!(x?.vesselName&&x?.billOfLadingNumber&&x?.proformaEtd&&(window.CL_VIDEO_DEMO_NO_DOCUMENTS||(x?.shippingOrderDataUrl&&x?.shippingOrderName)));
  window.clCommitLogisticsBooking=function(key,projectId,update,stage){
    if(!complete(update))return false;
    const entries=read().filter(e=>!(e.groupKey===key&&e.projectId===projectId));
    // Small SOs are included to recover an accidental stale overwrite. For
    // large SOs avoid duplicating the base64 blob in clStore.
    const document=String(update.shippingOrderDataUrl||'');
    const audit=array(taskWorkspaces?.[key]?.cargoUpdates).filter(a=>
      ['logisticsUpdated','stageChanged'].includes(a.type)).slice(-2).map(copy);
    entries.push({groupKey:key,projectId,at:Date.now(),stage,audit,
      update:{...copy(update),shippingOrderDataUrl:document.length<=180000?document:''}});
    return write(entries);
  };
  function reconcile(){
    if(repairing||window.__clLogisticsBookingSaving)return false;
    repairing=true;let changed=false;
    try{
      // Repair confirmed booking metadata if another tab wrote an old project.
      for(const entry of read()){
        if(!entry?.groupKey||!entry.projectId)continue;
        const siblings=array(salesProjectTasks).filter(t=>group(t)===entry.groupKey&&t.projectId===entry.projectId);
        if(!siblings.length)continue;
        const current=siblings[0],stage=String(current.cargoStatus||'');
        const correcting=siblings.some(t=>t.adminBacktrackCorrectionStage==='Vessel and Container Booking');
        const qaRework=siblings.some(t=>['Rework Required','Rework Scheduled'].includes(t.qaQcUpdate?.status));
        // Do not undo Admin backtracks, QA/QC rework or a genuine completed delivery.
        if(correcting||qaRework||!['Vessel and Container Booking',...laterStages].includes(stage))continue;
        const saved=entry.update||{},old=current.logisticsUpdate||{};
        const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(entry.groupKey):null;
        const fromWorkspace=array(workspace?.files).find(f=>f.sourceTag==='logisticsShippingOrder'&&f.dataUrl);
        const doc=old.shippingOrderDataUrl||fromWorkspace?.dataUrl||saved.shippingOrderDataUrl||'';
        if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!doc)continue;
        const update={...saved,...old,shippingOrderDataUrl:doc,
          shippingOrderName:old.shippingOrderName||fromWorkspace?.name||saved.shippingOrderName||'',
          vesselName:old.vesselName||saved.vesselName||'',
          billOfLadingNumber:old.billOfLadingNumber||saved.billOfLadingNumber||'',
          proformaEtd:old.proformaEtd||saved.proformaEtd||''};
        if(!complete(update))continue;
        if(workspace&&!fromWorkspace){
          const file=typeof syncShippingOrderToWorkspace==='function'?syncShippingOrderToWorkspace(entry.groupKey,update):null;
          if(file){update.shippingOrderWorkspaceFileId=file.id;changed=true;}
        }
        if(workspace){
          const existingIds=new Set(array(workspace.cargoUpdates).map(a=>a.id));
          for(const audit of array(entry.audit)){
            if(!audit?.id||existingIds.has(audit.id))continue;
            workspace.cargoUpdates.push(copy(audit));existingIds.add(audit.id);changed=true;
          }
        }
        if(!array(calItems).some(c=>c.source==='projectEtd'&&c.projectGroupId===entry.groupKey)&&update.proformaEtd){
          syncProjectEtdCalendar(current,update);changed=true;
        }
        for(const task of siblings){
          if(!complete(task.logisticsUpdate)||task.logisticsUpdate.vesselName!==update.vesselName||task.logisticsUpdate.shippingOrderDataUrl!==doc){
            task.logisticsUpdate={...task.logisticsUpdate,...update};changed=true;
          }
          if(task.cargoStatus==='Vessel and Container Booking'&&entry.stage==='Ready for Pickup'){
            task.cargoStatus='Ready for Pickup';changed=true;
          }
        }
      }
      // Bring forward a previously submitted booking from versions that saved
      // the form but forgot to advance from Booking to Pickup.
      const handled=new Set();
      for(const t of array(salesProjectTasks)){
        const key=group(t);if(handled.has(key))continue;handled.add(key);
        if(t.cargoStatus!=='Vessel and Container Booking'||
           t.adminBacktrackCorrectionStage==='Vessel and Container Booking'||
           ['Rework Required','Rework Scheduled'].includes(t.qaQcUpdate?.status)||
           !complete(t.logisticsUpdate))continue;
        const siblings=array(salesProjectTasks).filter(row=>group(row)===key);
        siblings.forEach(row=>{row.cargoStatus='Ready for Pickup';row.logisticsUpdate={...t.logisticsUpdate};});
        changed=true;
      }
      return changed;
    }finally{repairing=false;}
  }
  const previousSave=saveLocalState;
  saveLocalState=function(){
    if(!repairing)reconcile();
    return previousSave.apply(this,arguments);
  };
  const previousApply=applyAppState;
  applyAppState=function(state){
    const result=previousApply.apply(this,arguments);
    if(reconcile()){
      const saved=saveLocalState();
      if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}
    }
    return result;
  };
  window.clRepairLogisticsBooking=function(){
    const fixed=reconcile();
    if(fixed){saveLocalState();renderAdmin(page,{preserveScroll:true,animate:false});}
    return fixed;
  };
  if(reconcile()){
    const saved=saveLocalState();
    if(saved?.ok){try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}}
  }
})();

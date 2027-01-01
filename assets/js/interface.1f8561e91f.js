/* cargoLinkIconRailAccessibility */
/* Keeps icon-only navigation discoverable and translated without changing any original handlers. */
(function(){
  const names = {
    dashBtn: 'Dashboard', adminDirectTasksBtn: 'Tasks', procurementItemsBtn: 'Inventory',
    projectCreateBtn: 'Project Creation', tasksMenuBtn: 'Tasks',
    manageAssignBtn: 'Manage Assignments', accBtn: 'Account Management',
    reqBtn: 'Client Requests', chatBtn: 'Chat', notifBtn: 'Notifications',
    calendarBtn: 'Calendar'
  };
  const localizedIcons={chatBtn:'聊天',notifBtn:'通知',calendarBtn:'日历'};
  const dynamic = new Set(['adminDirectTasksBtn','dashBtn','procurementItemsBtn','projectCreateBtn','tasksMenuBtn','manageAssignBtn','accBtn','reqBtn']);
  function attach(id, fallback){
    const button=document.getElementById(id);
    if(!button || button.dataset.railReady==='1')return;
    button.dataset.railReady='1';
    function sync(){
      const target=button.querySelector('.tasksLabel') || button;
      const chinese=document.documentElement.lang.startsWith('zh');
      let label=dynamic.has(id) ? (target.textContent||'').trim() : (chinese&&localizedIcons[id])||fallback;
      if(!label)label=fallback;
      button.setAttribute('data-rail-label',label);
      button.setAttribute('aria-label',label);
      button.setAttribute('title',label);
    }
    sync();
    if(dynamic.has(id))new MutationObserver(sync).observe(button,{subtree:true,childList:true,characterData:true});
    else new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  Object.entries(names).forEach(([id,fallback])=>attach(id,fallback));
  const nav=document.querySelector('#systemPage .nav');
  if(nav)new MutationObserver(()=>{Object.entries(names).forEach(([id,fallback])=>attach(id,fallback));}).observe(nav,{childList:true});
  const logo=document.querySelector('#systemPage .sideLogo');
  if(logo)logo.setAttribute('title','CargoLink');
  // Update secondary navigation accessibility without altering the original dropdown behavior.
  for(const id of ['tasksMenuBtn','manageAssignBtn']){
    const button=document.getElementById(id);
    if(button && !button.hasAttribute('aria-expanded'))button.setAttribute('aria-expanded','false');
    if(button)button.setAttribute('aria-haspopup','menu');
  }
})();

;
/* cargoLinkSidebarDynamicButtonLabels */
(function(){
  const fallbacks={salesDirectTasksBtn:'Tasks',cl38BindNavBtn:'Bind Project',gmProjectsBtn:'Projects',
    gmInventoryBtn:'Inventory',inventoryBtn:'Inventory',procurementStockBtn:'Procurement Stock'};
  const tracked=new WeakSet();
  function attach(btn,fallback){
    if(!btn||tracked.has(btn))return;
    tracked.add(btn);
    function refresh(){
      const label=String((btn.querySelector('.tasksLabel')||btn).textContent||'').trim()||fallback;
      btn.dataset.railLabel=label;
      btn.setAttribute('aria-label',label);
      btn.title=label;
    }
    refresh();
    new MutationObserver(refresh).observe(btn,{subtree:true,childList:true,characterData:true});
  }
  function install(){
    for(const [id,label] of Object.entries(fallbacks))attach(document.getElementById(id),label);
  }
  install();
  const nav=document.querySelector('#systemPage .nav');
  if(nav)new MutationObserver(install).observe(nav,{childList:true});
})();

;
/* cargoLinkSidebarAuthScrollReset */
/* Avoid mobile browsers retaining the login form's scroll position after switching views. */
(function(){
  const login=document.getElementById('loginPage'), app=document.getElementById('systemPage');
  if(!login||!app)return;
  let active=app.classList.contains('hide')?'login':'system';
  const sync=()=>{
    const next=app.classList.contains('hide')?'login':'system';
    if(next===active)return;
    active=next;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{window.scrollTo({top:0,left:0,behavior:'instant'});}catch(e){window.scrollTo(0,0);}
    }));
  };
  new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});
})();

;
/* cargoLinkSidebarAnimationEvents */
/* Enhances existing navigation visually; original click handlers remain unchanged. */
(function(){
  const nav=document.querySelector('#systemPage .nav');
  if(!nav)return;
  const enhanced=new WeakSet();
  function initialise(){
    const rows=Array.from(nav.children).filter(el=>el.matches('button, .navDropdown'));
    rows.sort((a,b)=>Number(getComputedStyle(a).order)-Number(getComputedStyle(b).order));
    rows.forEach((row,i)=>{
      row.style.setProperty('--cl-rail-delay',Math.min(i,12)*42+'ms');
      const button=row.matches('button')?row:row.querySelector(':scope > button');
      if(!button||enhanced.has(button))return;
      enhanced.add(button);
      button.addEventListener('click',()=>{
        button.classList.remove('cl-rail-click');
        void button.offsetWidth;
        button.classList.add('cl-rail-click');
      });
      button.addEventListener('animationend',e=>{
        if(e.animationName==='clRailClickPop')button.classList.remove('cl-rail-click');
      });
    });
  }
  initialise();
  new MutationObserver(initialise).observe(nav,{childList:true});
})();

;
/* cargoLinkSidebarUtilityLabels */
/* Tooltip labels stay in sync with the existing translation and language handlers. */
(function(){
 const client=document.getElementById('bindClientBtn');
 const lang=document.querySelector('#systemPage .nav > label.lang');
 const check=document.getElementById('adminLang');
 if(client){
  const sync=()=>{const t=client.textContent.trim()||(document.documentElement.lang.startsWith('zh')?'客户访问':'Client Access');client.dataset.railLabel=t;client.setAttribute('aria-label',t);client.title=t;};
  sync();new MutationObserver(sync).observe(client,{subtree:true,characterData:true,childList:true});
 }
 if(lang && check){
  const sync=()=>{
   const txt=check.checked?'Language: English · Switch to 中文':'语言：中文 · 切换至 EN';
   lang.dataset.railLabel=txt;lang.title=txt;check.setAttribute('aria-label',txt);
  };
  sync();check.addEventListener('change',sync);
  new MutationObserver(sync).observe(check,{attributes:true,attributeFilter:['checked']});
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 }
})();

;
/* cargoLinkMobileNavigationHelpers */
/* Phone navigation: Tasks opens the task centre, never a redundant tasks popover.
   The existing in-page Attention / Ongoing / Completed tabs handle task filtering.
   Manage Assignments keeps its original popup where the role permits it. */
(function(){
  const mq=window.matchMedia('(max-width:620px), (max-width:1000px) and (max-height:540px) and (pointer:coarse)');
  const popup=document.createElement('div');
  popup.id='clMobileNavPopup';
  popup.setAttribute('role','menu');
  popup.setAttribute('aria-label','CargoLink navigation');
  document.body.appendChild(popup);
  let current='';
  function close(){popup.classList.remove('open');popup.replaceChildren();current='';}
  function showAssignments(){
    if(!mq.matches)return;
    const wrap=document.getElementById('manageAssignDropdown');
    const menu=document.getElementById('manageAssignDropdownMenu');
    if(!wrap||wrap.classList.contains('hide')||!menu){close();return;}
    const originals=Array.from(menu.querySelectorAll('button')).filter(b=>!b.disabled&&!b.classList.contains('hide'));
    if(!originals.length){close();return;}
    if(current==='manageAssignDropdown'&&popup.classList.contains('open')){close();return;}
    close();current='manageAssignDropdown';
    originals.forEach(original=>{
      const clone=document.createElement('button');clone.type='button';clone.setAttribute('role','menuitem');
      clone.textContent=(original.innerText||original.textContent||'').trim();
      clone.addEventListener('click',()=>{original.click();close();wrap.classList.remove('open');});
      popup.appendChild(clone);
    });
    popup.classList.add('open');
  }
  const tasksButton=document.getElementById('tasksMenuBtn');
  if(tasksButton)tasksButton.addEventListener('click',e=>{
    if(!mq.matches)return;
    close();
    const wrap=document.getElementById('tasksDropdown');
    if(wrap?.classList.contains('managerDirectTasks'))return; // Retain manager's attention-first behavior.
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    wrap?.classList.remove('open');tasksButton.setAttribute('aria-expanded','false');
    if(typeof renderAdmin==='function')renderAdmin('ongoing');
  },true);
  const assignButton=document.getElementById('manageAssignBtn');
  if(assignButton)assignButton.addEventListener('click',()=>setTimeout(showAssignments,0));
  document.addEventListener('click',e=>{
    if(!mq.matches)return;
    // The direct Admin tasks button and ordinary page switching always dismiss any popup.
    if(e.target.closest('#adminDirectTasksBtn,#tasksMenuBtn,#dashBtn,#ongoingBtn,#completedBtn,#logout'))close();
    if(!popup.classList.contains('open'))return;
    if(popup.contains(e.target)||e.target.closest('#manageAssignBtn'))return;
    close();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  mq.addEventListener?.('change',close);
  document.querySelector('#systemPage .nav')?.addEventListener('click',e=>{
    if(!mq.matches)return;
    if(e.target.closest('#manageAssignBtn'))return;
    close();
  });
  // Guard against a stale tasks menu left open by earlier HTML versions.
  const taskContent=document.getElementById('content');
  taskContent?.addEventListener('click',e=>{
    if(mq.matches&&e.target.closest('.deptTaskTabs,.deptTaskTab'))close();
  });
})();

;
/* cargoLinkMobileTeamCreditsPosition2026 */
/* Place creator credits below the mobile form; restore their exact original DOM position on tablets/desktop. */
(function(){
  const root=document.getElementById('loginPage');
  const team=root?.querySelector('.brand .creators');
  if(!root||!team)return;
  const originalParent=team.parentNode;
  const originalNext=team.nextSibling;
  const mobile=window.matchMedia('(max-width:620px)');
  const update=()=>{
    if(mobile.matches){if(team.parentNode!==root)root.appendChild(team);}
    else if(team.parentNode!==originalParent){originalParent.insertBefore(team,originalNext);}
  };
  update();
  if(mobile.addEventListener)mobile.addEventListener('change',update);
  else if(mobile.addListener)mobile.addListener(update);
})();

;
/* cargoLinkRoleChartsScript2026 */
(function(){
  'use strict';
  const colors=['#a891fa','#70b4eb','#69c8b5','#e4ac70','#d58eaf','#7d87df','#9aca79','#be9cfa'];
  const tx=(en,zh)=>typeof L!=='undefined'&&L==='zh'?zh:en;
  const enc=value=>typeof escapeHtml==='function'?escapeHtml(String(value??'')):String(value??'');
  const num=value=>Math.max(0,Number(value)||0);
  const safeArray=value=>Array.isArray(value)?value:[];
  const unique=items=>{const seen=new Set();return safeArray(items).filter(v=>{const k=String(v?.groupId||v?.id||'');if(!k||seen.has(k))return false;seen.add(k);return true;});};
  const stage=t=>{try{return taskCargoStatus(t)||'Inquiry'}catch(_){return 'Inquiry'}};
  const stageName=s=>{
    const labels={Inquiry:['Inquiry','询价'],Procurement:['Procurement','采购'],Manufacturing:['Manufacturing','生产'],'QA/QC':['QA/QC','质检'],'Vessel and Container Booking':['Booking','订舱'],'Ready for Pickup':['Pickup','提货'],'In Transit':['In Transit','运输中'],'Customs Clearance':['Customs','清关'],Delivered:['Delivered','已交付']};
    return tx(...(labels[s]||[s,s]));
  };
  const row=(name,value)=>({name,value:num(value)});
  function countBy(items,keyFn,keys){const counts=new Map(keys.map(x=>[x,0]));safeArray(items).forEach(item=>{const key=keyFn(item);counts.set(key,(counts.get(key)||0)+1)});return counts;}
  function asRows(counts,keys,fmt=x=>x){return keys.map(key=>row(fmt(key),counts.get(key)||0));}
  function bars(title,subtitle,rows,foot=''){
    rows=safeArray(rows);const max=Math.max(1,...rows.map(r=>num(r.value)));const total=rows.reduce((a,r)=>a+num(r.value),0);
    return `<section class="clRoleChartCard"><header class="clRoleChartHead"><div><h3>${enc(title)}</h3><p>${enc(subtitle)}</p></div><span class="clRoleChartChip">${total} ${tx('records','项')}</span></header><div class="clRoleChartRows" role="img" aria-label="${enc(title)}">${rows.map((r,i)=>`<div class="clRoleChartRow"><span class="clRoleChartRowLabel">${enc(r.name)}</span><div class="clRoleChartTrack" title="${enc(r.name)}: ${num(r.value)}"><span class="clRoleChartFill" style="width:${Math.max(0,Math.min(100,num(r.value)/max*100)).toFixed(2)}%;background:${colors[i%colors.length]}"></span></div><b class="clRoleChartRowValue">${num(r.value)}</b></div>`).join('')}</div>${!total?`<p class="clRoleChartEmpty">${tx('No records available yet.','暂无相关记录。')}</p>`:''}${foot?`<p class="clRoleChartFoot">${enc(foot)}</p>`:''}</section>`;
  }
  function donut(title,subtitle,rows,foot=''){
    rows=safeArray(rows);const total=rows.reduce((a,r)=>a+num(r.value),0);let offset=0;
    const parts=rows.filter(r=>num(r.value)>0).map((r,i)=>{const degrees=num(r.value)/total*360;const start=offset;offset+=degrees;const idx=rows.indexOf(r);return `${colors[idx%colors.length]} ${start.toFixed(2)}deg ${offset.toFixed(2)}deg`;});
    const bg=total?`conic-gradient(${parts.join(',')})`:'conic-gradient(rgba(179,161,230,.18) 0deg 360deg)';
    return `<section class="clRoleChartCard"><header class="clRoleChartHead"><div><h3>${enc(title)}</h3><p>${enc(subtitle)}</p></div><span class="clRoleChartChip">${tx('Overview','概览')}</span></header><div class="clRoleDonutLayout"><div class="clRoleDonut" style="background:${bg}" role="img" aria-label="${enc(title)}: ${total} ${tx('total','总计')}"><div class="clRoleDonutCenter"><b>${total}</b><span>${tx('total','总计')}</span></div></div><div class="clRoleLegend">${rows.map((r,i)=>`<div class="clRoleLegendItem"><span><i style="background:${colors[i%colors.length]}"></i>${enc(r.name)}</span><b>${num(r.value)}</b></div>`).join('')}</div></div>${!total?`<p class="clRoleChartEmpty">${tx('No records available yet.','暂无相关记录。')}</p>`:''}${foot?`<p class="clRoleChartFoot">${enc(foot)}</p>`:''}</section>`;
  }
  const allProjects=()=>unique(safeArray(salesProjectTasks));
  const currentProjects=()=>unique(safeArray(salesRelevantTasks(false)).concat(safeArray(salesRelevantTasks(true))));
  function dueRows(tasks){const now=new Date();now.setHours(0,0,0,0);const counts={over:0,soon:0,later:0,none:0};safeArray(tasks).filter(t=>t.status!=='Completed'&&stage(t)!=='Delivered').forEach(t=>{const raw=t.deadline||'';const d=new Date(raw);if(!raw||Number.isNaN(d.getTime())){counts.none++;return;}d.setHours(0,0,0,0);const remaining=Math.round((d-now)/86400000);if(remaining<0)counts.over++;else if(remaining<=7)counts.soon++;else counts.later++;});return [row(tx('Overdue','逾期'),counts.over),row(tx('Next 7 days','未来7天'),counts.soon),row(tx('Later','稍后到期'),counts.later),row(tx('No deadline','无截止日期'),counts.none)];}
  function stageRows(tasks,stages){const counts=countBy(tasks,stage,stages);return asRows(counts,stages,stageName);}
  const officeKey=o=>{const s=String(o||'').toLowerCase();if(s.includes('singapore')||s==='sg')return 'SG';if(s.includes('china')||s==='cn'||s.includes('tianjin'))return 'CN';return 'Other';};
  function officeRows(tasks){const keys=['SG','CN','Other'];const c=countBy(tasks,t=>officeKey(t.assignedOffice||t.targetOffices?.[0]),keys);return asRows(c,keys,k=>k==='SG'?tx('Singapore','新加坡'):k==='CN'?tx('China','中国'):tx('Other / Unassigned','其他／未分配'));}
  function getRoleCharts(){
    if(!me)return '';
    const dept=String(me.dept||'');
    if(isAdminUser()){
      const projects=allProjects().filter(p=>p.projectConfirmed);const active=projects.filter(p=>p.status!=='Completed');
      return bars(tx('Projects by Workflow Stage','按工作阶段划分的项目'),tx('Confirmed active projects only','仅统计已确认的进行中项目'),stageRows(active,['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance']),tx('Live records; each project counted once.','使用现有记录，每个项目仅计算一次。'))+
        donut(tx('Projects by Office','各办公室项目'),tx('Confirmed projects by assigned office','按分配办公室统计已确认项目'),officeRows(projects));
    }
    if(isGeneralManagerUser()){
      const projects=clGmOfficeProjectRows(salesProjectTasks,me?.office).filter(p=>p.projectConfirmed);
      const active=projects.filter(p=>p.status!=='Completed');
      return bars(tx('My Office · Project Stages','本办公室 · 项目阶段'),tx('Confirmed active projects assigned to your office','仅统计分配至本办公室的已确认进行中项目'),stageRows(active,['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance']))+
        donut(tx('My Office · Project Status','本办公室 · 项目状态'),tx('Confirmed projects for your office','当前办公室的已确认项目'),[row(tx('Ongoing','进行中'),active.length),row(tx('Completed','已完成'),projects.filter(p=>p.status==='Completed').length)]);
    }
    if(isHRUser()){
      const staff=safeArray(scopedUsers()).filter(u=>u.role!=='Client'&&u.dept!=='Client');
      const depts=['Sales','Procurement','Manufacturing','Quality Assurance','Logistics','HR'];
      const dc=countBy(staff,u=>depts.includes(u.dept)?u.dept:'Other',depts.concat('Other'));
      const deptRows=asRows(dc,depts.concat('Other'),v=>v==='Quality Assurance'?'QAQC':v==='Other'?tx('Other','其他'):v);
      const ranks=['Manager','Supervisor','Worker','Other'];const rc=countBy(staff,u=>ranks.includes(u.position)?u.position:'Other',ranks);
      return bars(tx('Staff by Department','各部门员工人数'),tx('Staff accounts in your office','当前办公室的员工账户'),deptRows)+
        donut(tx('Staff by Position','按职位划分的员工'),tx('Role distribution in your office','当前办公室的职位分布'),asRows(rc,ranks,k=>tx(...({'Manager':['Manager','经理'],'Supervisor':['Supervisor','主管'],'Worker':['Worker','员工'],'Other':['Other','其他']}[k]))));
    }
    if(isClientUser()){
      const mine=unique(clientVisibleTasks());const stages=['Inquiry','Manufacturing','QA/QC','Vessel and Container Booking','In Transit','Customs Clearance','Delivered'];
      const count=countBy(mine,t=>t.status==='Completed'?'Delivered':stage(t),stages);
      return bars(tx('My Shipment Stages','我的货运阶段'),tx('Only shipments linked to this client account','仅显示当前客户关联的货运项目'),asRows(count,stages,stageName))+
        donut(tx('Upcoming Delivery Dates','即将到期的交付日期'),tx('Deadlines for active shipments','进行中货运项目的交付期限'),dueRows(mine));
    }
    if(isSalesUser()){
      const own=unique(salesProjectTasks.filter(t=>t.createdBy===me.u));
      const state=t=>t.status==='Completed'?'done':!t.projectConfirmed?'unconfirmed':['Inquiry','Procurement','Manufacturing','QA/QC'].includes(stage(t))?'production':'logistics';
      const keys=['unconfirmed','production','logistics','done'],c=countBy(own,state,keys);
      const names={unconfirmed:tx('Unconfirmed Orders','待确认订单'),production:tx('Production & QA','生产与质检'),logistics:tx('Shipping Process','物流流程'),done:tx('Delivered','已交付')};
      return bars(tx('Sales Order Pipeline','销售订单流程'),tx('Orders created by this Sales account','当前销售账户创建的订单'),asRows(c,keys,k=>names[k]))+
        donut(tx('Delivery Deadline Overview','交付期限概览'),tx('Deadlines for ongoing Sales projects','进行中销售项目的交付日期'),dueRows(own));
    }
    if(isProcurementUser()){
      const projects=currentProjects();const keys=new Set(projects.map(p=>String(p.groupId||p.id||'')));const office=officeKey(me.office);
      const requests=safeArray(s7MaterialRequests).filter(r=>officeKey(r.office)===office&&keys.has(String(r.groupId||'')));
      const orderStatus=r=>['Delivered','Ready','Received'].includes(r.status)?'received':['Ordered','InTransit'].includes(r.status)?'ordered':['Submitted','Sourcing'].includes(r.status)?'submitted':'pending';
      const orderKeys=['pending','submitted','ordered','received'];const rc=countBy(requests,orderStatus,orderKeys);const rNames={pending:tx('Pending','待处理'),submitted:tx('Submitted / Sourcing','已提交／采购中'),ordered:tx('Ordered / In Transit','已订购／运输中'),received:tx('Received / Ready','已收货／就绪')};
      const stocks=safeArray(s7InventoryItems).filter(i=>officeKey(i.office)===office);
      const stockState=i=>{const state=s7InventoryStatus(i).key;return state==='outOfStock'?'out':['lowStock','fullyReserved'].includes(state)?'low':'available';};
      const stockCounts=countBy(stocks,stockState,['available','low','out']);
      return bars(tx('Procurement Request Status','采购申请状态'),tx('Requests associated with accessible projects','当前账户可查看项目的采购申请'),asRows(rc,orderKeys,k=>rNames[k]))+
        donut(tx('Inventory Health','库存状态'),tx('Stock items in your office','当前办公室的库存物品'),asRows(stockCounts,['available','low','out'],k=>({available:tx('Available','库存正常'),low:tx('Low / Reserved','库存低／已预留'),out:tx('Out of Stock','无库存')})[k]));
    }
    if(isManufacturingUser()){
      const office=officeKey(me.office);const manager=typeof isManufacturingManager==='function'&&isManufacturingManager();
      const work=safeArray(manufacturingTasks).filter(t=>officeKey(t.office)===office&&(manager||t.assignedTo===me.u));
      const wc=countBy(work,t=>departmentTaskIsCompleted(t)?'completed':t.assignedTo?'assigned':'unassigned',['unassigned','assigned','completed']);
      const projects=currentProjects();const stages=['Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];
      const proj=countBy(projects,t=>stage(t)==='Manufacturing'?'production':stage(t)==='QA/QC'?'qa':t.status==='Completed'||stage(t)==='Delivered'?'delivered':'handed',['production','qa','handed','delivered']);
      return bars(tx('Production Work Assignments','生产任务分配'),tx('Assigned departmental work records','部门生产任务记录'),asRows(wc,['unassigned','assigned','completed'],k=>({unassigned:tx('Unassigned','未分配'),assigned:tx('Assigned / Active','已分配／进行中'),completed:tx('Completed','已完成')})[k]))+
        donut(tx('Production Handover Stages','生产移交阶段'),tx('Projects accessible to this account','当前账户可查看的项目'),asRows(proj,['production','qa','handed','delivered'],k=>({production:tx('Manufacturing','生产中'),qa:'QAQC',handed:tx('Handed to Logistics','已移交物流'),delivered:tx('Delivered','已交付')})[k]));
    }
    if(isQualityUser()){
      const mine=unique(salesProjectTasks.filter(t=>{try{return canAccessSalesTask(t)&&!!currentQaQcUpdate(t)?.status}catch(_){return false}}));
      const upd=t=>currentQaQcUpdate(t)||{};
      const state=t=>{const s=String(upd(t).status||'');if(s==='Completed')return 'completed';if(/Rework|Rejected|Failed/i.test(s))return 'rework';if(s==='Scheduled')return 'scheduled';return 'awaiting';};
      const statusKeys=['awaiting','scheduled','rework'];const sc=countBy(mine.filter(t=>state(t)!=='completed'),state,statusKeys);
      const dateCounts={over:0,soon:0,later:0,unscheduled:0};const now=new Date();now.setHours(0,0,0,0);
      mine.filter(t=>state(t)!=='completed').forEach(t=>{const value=upd(t).inspectionDate;const d=new Date(value||'');if(!value||Number.isNaN(d.getTime())){dateCounts.unscheduled++;return;}d.setHours(0,0,0,0);const diff=Math.round((d-now)/86400000);if(diff<0)dateCounts.over++;else if(diff<=7)dateCounts.soon++;else dateCounts.later++;});
      return bars(tx('QAQC Inspection Status','质量检验状态'),tx('Open inspections assigned or visible to this account','当前账户有权限查看的待完成检验项目'),asRows(sc,statusKeys,k=>({awaiting:tx('Awaiting Schedule','待安排'),scheduled:tx('Scheduled','已安排'),rework:tx('Rework / Rejected','返工／不合格')})[k]))+
        donut(tx('Inspection Schedule','检验日程'),tx('Upcoming dates for unfinished inspections','未完成检验的日期'),[row(tx('Overdue','逾期'),dateCounts.over),row(tx('Next 7 days','未来7天'),dateCounts.soon),row(tx('Later','稍后'),dateCounts.later),row(tx('Not Scheduled','未安排'),dateCounts.unscheduled)]);
    }
    if(isLogisticsUser()){
      const own=currentProjects().filter(t=>!['Manufacturing','QA/QC'].includes(stage(t)));
      const stageKeys=['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];const c=countBy(own,t=>t.status==='Completed'?'Delivered':stage(t),stageKeys);
      return bars(tx('Shipment Movement Stages','货运流程阶段'),tx('Accessible logistics projects','当前账户可查看的物流项目'),asRows(c,stageKeys,stageName))+
        donut(tx('Shipping Deadlines','货运交付期限'),tx('Remaining active shipment deadlines','进行中货运的交付期限'),dueRows(own));
    }
    const mine=currentProjects();return bars(tx('Project Workflow','项目工作流程'),tx('Projects available to this account','当前账户可查看的项目'),stageRows(mine,['Inquiry','Manufacturing','QA/QC','In Transit','Delivered']))+
      donut(tx('Project Deadlines','项目截止日期'),tx('Upcoming deadlines','即将到期日期'),dueRows(mine));
  }
  function addCharts(){
    if(!me||page!=='dash'||document.getElementById('systemPage')?.classList.contains('hide'))return;
    const root=document.getElementById('content');if(!root)return;
    root.querySelectorAll('.clRoleChartGrid').forEach(node=>node.remove());
    const charts=getRoleCharts();if(!charts)return;
    const section=document.createElement('div');section.className='clRoleChartGrid';section.setAttribute('aria-label',tx('Department charts','部门统计图表'));section.innerHTML=charts;
    // Keep the original dashboards/taskbar. Place charts near the top of each role view.
    const overviewMain=root.querySelector('.dashboardOverview .dashboardMainGrid');
    const qaStats=root.querySelector('.qaStats');
    const gmGrid=root.querySelector('.gmGrid');
    const adminBottom=root.querySelector('.clAdminGridBottom');
    const hrCalendar=root.querySelector('.hrDashboardOnly #calendarCard');
    if(isAdminUser()&&adminBottom)adminBottom.before(section);
    else if(isHRUser()&&hrCalendar)hrCalendar.before(section);
    else if(isClientUser()){const panel=root.querySelector('.clientPortal');if(panel)panel.insertBefore(section,panel.children[1]||null);else root.prepend(section);}
    else if(isQualityUser()&&qaStats)qaStats.after(section);
    else if(isGeneralManagerUser()&&gmGrid)gmGrid.before(section);
    else if(overviewMain)overviewMain.before(section);
    else {const cal=root.querySelector('#calendarCard');if(cal)cal.before(section);else root.prepend(section);}

  }
  if(typeof renderAdmin==='function'){
    const previousRenderAdmin=renderAdmin;
    renderAdmin=function(){const result=previousRenderAdmin.apply(this,arguments);if(page==='dash'){try{addCharts()}catch(error){console.warn('CargoLink charts could not render:',error)}}return result;};
  }
})();

;
/* clGmQaOfficeScopeScript */
(function(){
  const isGM=()=>!!me&&me.dept==='General Manager';
  const visible=t=>clGmProjectInOffice(t,me?.office);
  if(typeof canAccessSalesTask==='function'){
    const prior=canAccessSalesTask;
    canAccessSalesTask=function(task){if(isGM())return !!task&&visible(task);return prior.apply(this,arguments);};
  }
  if(typeof salesRelevantTasks==='function'){
    const prior=salesRelevantTasks;
    salesRelevantTasks=function(){const rows=prior.apply(this,arguments);return isGM()?clGmOfficeProjectRows(rows,me?.office):rows;};
  }
  if(typeof dashboardProjectTasksByStatus==='function'){
    const prior=dashboardProjectTasksByStatus;
    dashboardProjectTasksByStatus=function(){const rows=prior.apply(this,arguments);return isGM()?clGmOfficeProjectRows(rows,me?.office):rows;};
  }
  if(typeof userHandlesProjectTask==='function'){
    const prior=userHandlesProjectTask;
    userHandlesProjectTask=function(task,owner){
      const u=owner?users.find(item=>item.u===owner):me;
      if(u?.dept==='General Manager')return !!task&&clGmProjectInOffice(task,u.office);
      return prior.apply(this,arguments);
    };
  }
  if(typeof dashboardRecentActivityItems==='function'){
    const prior=dashboardRecentActivityItems;
    dashboardRecentActivityItems=function(limit=6){
      if(!isGM())return prior.apply(this,arguments);
      const allowed=clGmOfficeProjectRows(salesProjectTasks,me?.office);
      const groups=new Set(allowed.map(t=>String(t.groupId||t.id||'')));
      const ids=new Set(allowed.map(t=>String(t.projectId||'')).filter(Boolean));
      if(typeof trimRecentActivityLog==='function')trimRecentActivityLog();
      return (Array.isArray(recentActivityLog)?recentActivityLog:[])
        .filter(item=>item?.projectGroupId?groups.has(String(item.projectGroupId)):ids.has(String(item.projectId||'')))
        .slice(0,Math.max(0,Math.min(Number(limit)||6,30)))
        .map(item=>({...item,displayTitle:recentActivityDisplayTitle(item)}));
    };
  }
  if(typeof openTaskWorkspace==='function'){
    const prior=openTaskWorkspace;
    openTaskWorkspace=function(id){
      if(isGM()){
        const task=salesProjectTasks.find(t=>String(t.id)===String(id)||String(t.groupId||'')===String(id));
        if(!task||!visible(task))return;
      }
      return prior.apply(this,arguments);
    };
  }
})();

;
/* cargoLinkCalendarV3 */
/* CargoLink Calendar v3: centralised, role-scoped, live milestones.
   Read-only view derived from existing persisted project, inspection,
   purchasing and shipping records. It does not rewrite project workflows. */
(function(){
  'use strict';
  const normalizeDay = value => {
    const raw=String(value||'').trim();
    const m=raw.match(/^(\d{4}-\d{2}-\d{2})/);
    if(!m)return '';
    const d=new Date(m[1]+'T12:00:00');
    return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===m[1]?m[1]:'';
  };
  const timePart = value => {
    const m=String(value||'').match(/T(\d{2}:\d{2})/);
    return m?m[1]:'';
  };
  const accountOffice=user=>clOfficeKey(user?.office||'');
  const allGroups=()=>{
    const map=new Map();
    (salesProjectTasks||[]).forEach(row=>{
      const key=String(row?.groupId||row?.id||'');
      if(!key)return;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(row);
    });
    return [...map.entries()].filter(([,rows])=>rows.some(row=>row.projectConfirmed));
  };
  const officeList=rows=>{
    const result=new Set();
    rows.forEach(row=>{
      [row.office,row.assignedOffice,...(Array.isArray(row.targetOffices)?row.targetOffices:[])].forEach(val=>{
        const key=clOfficeKey(val);
        if(['SG','CN'].includes(key))result.add(key);
      });
      const creator=users.find(u=>u.u===row.createdBy);
      if(creator&&['SG','CN'].includes(accountOffice(creator)))result.add(accountOffice(creator));
      const qa=row.qaQcUpdate||{};
      if(qa.qaOffice&&['SG','CN'].includes(clOfficeKey(qa.qaOffice)))result.add(clOfficeKey(qa.qaOffice));
    });
    return result;
  };
  const hasAccess=(rows)=>{
    if(!me)return false;
    if(isAdminUser())return true;
    if(isClientUser())return rows.some(row=>row.clientAccount===me.u);
    const mine=accountOffice(me), offices=officeList(rows);
    if(isGeneralManagerUser())return !!mine&&rows.some(row=>clGmProjectInOffice(row,me.office));
    if(isHRUser())return !!mine&&offices.has(mine);
    if(isSalesUser()&&rows.some(row=>row.createdBy===me.u))return true;
    if(!mine||!offices.has(mine))return false;
    if(isManagerUser()||me?.position==='Supervisor'||isSalesUser())return true;
    return rows.some(row=>userHandlesProjectTask(row,me.u))||
      (isQualityUser()&&rows.some(row=>{
        const update=row.qaQcUpdate||{};
        return update.qaOffice&&clOfficeKey(update.qaOffice)===mine;
      }));
  };
  const allowedKinds={
    deadline:'all',
    materialRequired:['Admin','General Manager','Procurement','Manufacturing'],
    procurementETA:['Admin','General Manager','Procurement','Manufacturing'],
    materialsReceived:['Admin','General Manager','Procurement','Manufacturing'],
    manufacturingETA:['Admin','General Manager','Manufacturing','Quality Assurance','Sales','Logistics'],
    productionComplete:['Admin','General Manager','Manufacturing','Quality Assurance'],
    inspection:['Admin','General Manager','Manufacturing','Quality Assurance'],
    qaRejected:['Admin','General Manager','Manufacturing','Quality Assurance','Sales'],
    reworkETA:['Admin','General Manager','Manufacturing','Quality Assurance','Sales','Logistics'],
    reworkCompleted:['Admin','General Manager','Manufacturing','Quality Assurance'],
    qaPassed:['Admin','General Manager','Quality Assurance','Manufacturing','Logistics','Sales'],
    pickup:['Admin','General Manager','Logistics','Manufacturing'],
    departure:['Admin','General Manager','Logistics','Sales','Client'],
    arrival:['Admin','General Manager','Logistics','Sales','Client'],
    customs:['Admin','General Manager','Logistics','Sales','Client'],
    delivered:'all'
  };
  const allowKind=kind=>{
    if(isHRUser())return kind==='deadline'||kind==='delivered';
    const scope=allowedKinds[kind];
    return scope==='all'||Array.isArray(scope)&&scope.includes(isAdminUser()?'Admin':me?.dept||me?.role||'');
  };
  const labels={
    deadline:['Contractual delivery deadline','合同交货期限'],
    materialRequired:['Materials required by','物料需求期限'],
    procurementETA:['Expected material arrival','预计物料到货'],
    materialsReceived:['Materials received','物料已收到'],
    manufacturingETA:['Manufacturing completion ETA','预计生产完成'],
    productionComplete:['Ready for QA/QC','待质量检验'],
    inspection:['QA/QC inspection','质量检验日期'],
    qaRejected:['QA/QC rejected · Rework required','质检未通过 · 需要返工'],
    reworkETA:['Rework completion ETA','预计返工完成'],
    reworkCompleted:['Rework completed · QA/QC handover','返工完成 · 移交质检'],
    qaPassed:['QA/QC passed · Logistics handover','质检通过 · 移交物流'],
    pickup:['Logistics pickup','物流提货日期'],
    departure:['Estimated vessel departure','预计船舶离港'],
    arrival:['Estimated shipment arrival','预计货物抵达'],
    customs:['Customs clearance completed','海关清关完成'],
    delivered:['Goods delivered','货物已交付']
  };
  const field=(records,keys)=>{
    for(const record of records){
      for(const key of keys){const value=record?.[key];if(normalizeDay(value))return value;}
    }
    return '';
  };
  function milestones(){
    const result=[];
    for(const [groupId,rows] of allGroups()){
      if(!hasAccess(rows))continue;
      const task=rows.find(r=>r.projectId)||rows[0];
      const projectId=String(task.projectId||task.title||groupId);
      const updates=rows.map(r=>r.qaQcUpdate).filter(Boolean);
      const qa=updates.find(u=>u?.status)||updates[0]||{};
      const logUpdates=rows.map(r=>r.logisticsUpdate).filter(Boolean);
      const pickUpdates=rows.map(r=>r.pickupUpdate).filter(Boolean);
      const finalUpdates=rows.map(r=>r.finalDeliveryUpdate).filter(Boolean);
      const purchaseUpdates=rows.map(r=>r.procurementUpdate).filter(Boolean);
      const requests=typeof s7MaterialRequests!=='undefined'?(s7MaterialRequests||[]).filter(r=>String(r.groupId||'')===groupId):[];
      const plans=typeof s7v2ProductionPlans!=='undefined'?(s7v2ProductionPlans||[]).filter(p=>String(p.groupId||'')===groupId&&p.status==='Planned'):[];
      const done=rows.some(r=>r.status==='Completed'||taskCargoStatus(r)==='Delivered');
      const operationalHistory=Array.isArray(taskWorkspaces?.[groupId]?.cargoUpdates)?taskWorkspaces[groupId].cargoUpdates:[];
      const latestLog=(type)=>operationalHistory.filter(e=>e?.type===type).slice(-1)[0]||{};
      const add=(kind,value,details='',part='',unique='')=>{
        if(!allowKind(kind))return;
        const date=normalizeDay(value);
        if(!date)return;
        const name=labels[kind]?.[L==='zh'?1:0]||kind;
        const title=escapeHtml(projectId)+' · '+escapeHtml(name)+(part?' · '+escapeHtml(String(part)):'');
        result.push({date,time:timePart(value),type:kind==='deadline'?'due':kind==='delivered'||kind==='materialsReceived'||kind==='qaPassed'?'next':'manual',
          title,remarks:escapeHtml(details),source:'clMilestoneV3',milestoneKind:kind,projectGroupId:groupId,
          projectId, eventKey:[groupId,kind,unique||part||''].join('|')});
      };
      // Deadline is a committed milestone, even after delivery (retains audit context).
      add('deadline',field(rows,['deadline','dateline','dueDate']));
      for(const request of requests){
        const suffix=request.id||request.office||'';
        const name=request.procurementUpdate?.orderId||request.name||'';
        add('materialRequired',request.requiredBy||request.requiredDate||'', '', name,suffix);
        const eta=request.procurementUpdate?.eta||request.procurementUpdate?.deliveryDate||'';
        if(!['Cancelled','Received'].includes(request.status))add('procurementETA',eta,request.status||'',name,suffix);
        if(request.status==='Received'||request.receivedByManufacturing){
          add('materialsReceived',request.receivedAt||request.receivedByManufacturingAt||request.procurementUpdate?.receivedAt||request.updatedAt||latestLog('procurementItemsReceived').time||'', '',name,suffix);
        }
      }
      if(!requests.length){
        for(const [i,u] of purchaseUpdates.entries())add('procurementETA',u.eta||u.deliveryDate||'',u.status||'',u.orderId||'',i);
      }
      const dates=(rows.flatMap(r=>Array.isArray(r.items)?r.items:[])).map(i=>i.estimatedCompletion).filter(normalizeDay).sort();
      const manufacturing=dates[dates.length-1]||field(updates,['manufacturingEta']);
      add('manufacturingETA',manufacturing);
      for(const plan of plans)add('manufacturingETA',plan.estimatedCompletion,'',plan.productItemName||'',plan.id||'');
      add('productionComplete',field(updates,['manufacturingCompletedAt','readyAt']));
      if(qa.inspectionDate) add('inspection',qa.inspectionDate+(qa.inspectionTime?'T'+qa.inspectionTime:''),qa.inspectionLocation||'',
        qa.attempt&&Number(qa.attempt)>1?`Round ${qa.attempt}`:'');
      for(const history of (Array.isArray(qa.inspectionHistory)?qa.inspectionHistory:[])){
        const round=String(history.attempt||'');
        if(history.result==='Rejected')add('qaRejected',history.rejectedAt||history.inspectionDate||'', '',round,round);
        // Completed historical rounds stay in inspection history; do not invent scheduled dates.
      }
      if(qa.status==='Rework Required'&&!qa.reworkEta)add('qaRejected',qa.rejectedAt||qa.reworkRequestedAt||'');
      if(qa.reworkEta&&['Rework Required','Rework Scheduled','Awaiting Scheduling','Scheduled'].includes(qa.status))add('reworkETA',qa.reworkEta);
      add('reworkCompleted',qa.reworkCompletedAt||'');
      if(qa.status==='Completed'||qa.completedAt)add('qaPassed',qa.completedAt||qa.handoverAt||'');
      const pickup=pickUpdates.find(u=>u.pickupDate)||pickUpdates[0]||{};
      add('pickup',pickup.pickupDate||'', '', '');
      const logistics=logUpdates.find(u=>u.proformaEtd)||logUpdates[0]||{};
      add('departure',logistics.proformaEtd||logistics.etd||'',logistics.vesselName||'');
      add('arrival',field([...finalUpdates,...logUpdates],['estimatedArrivalDate','arrivalDate','eta','estimatedArrival','arrivalEta']));
      add('customs',field([latestLog('customsCompleted'),...finalUpdates,...logUpdates],['time','customsCompletedAt','customsClearanceAt','customsClearanceDate']));
      if(done)add('delivered',field([latestLog('arrivalDetailsUpdated'),...finalUpdates,...rows],['time','deliveredAt','actualDeliveryDate','deliveredDate','deliveryCompletedAt','cargoUpdatedAt']));
    }
    // Deduplicate by group/type/underlying request; dates always reflect latest record.
    const dedup=new Map();for(const event of result)dedup.set(event.eventKey,event);
    return [...dedup.values()];
  }
  function sharedManual(){
    const owner=calendarOwner();
    return (calItems||[]).map((e,i)=>({...e,i})).filter(e=>!e.source||e.source==='manual')
      .filter(e=>{
        if(isAdminUser())return true;
        if((e.owner||'Admin')===owner||(e.involvedUsers||[]).includes(owner))return true;
        if(isGeneralManagerUser()){
          const user=users.find(u=>u.u===e.owner);
          return !!user&&clOfficeKey(user.office)===clOfficeKey(me?.office);
        }
        return false;
      }).map(e=>({date:e.date,time:e.time||'',type:'manual',title:e.title||'',remarks:e.remarks||'',location:e.location||'',person:e.person||'',
        involvedUsers:e.involvedUsers||[],reminder:e.reminder||'',source:'manual',i:e.i,owner:e.owner||'Admin',projectId:e.projectId||'',projectGroupId:e.projectGroupId||''}));
  }
  // Keep non-project standalone jobs when their owner is authorised.
  const previous=calendarEvents;
  calendarEvents=function(){
    const old=previous();
    const nonProjectJobs=old.filter(e=>e.source==='job');
    return [...milestones(),...sharedManual(),...nonProjectJobs]
      .filter(e=>normalizeDay(e.date)).sort((a,b)=>(a.date+' '+(a.time||'')).localeCompare(b.date+' '+(b.time||'')));
  };
  // Allow clients to view their own delivery/shipping calendar. They cannot add internal deadlines.
  const prevNav=configureNav;
  configureNav=function(){
    const output=prevNav.apply(this,arguments);
    if(isClientUser()){$('#calendarBtn')?.classList.remove('hide');}
    return output;
  };
  const prevPopup=openCalendarPopup;
  openCalendarPopup=function(){
    const output=prevPopup.apply(this,arguments);
    if(isClientUser()){
      $('#calendarModal .addEventBtn')?.classList.add('hide');
      const sub=$('#calendarSub');
      if(sub)sub.textContent=L==='zh'?'仅显示与您的账户绑定的项目交货和运输日期。':'Delivery and shipping dates for your linked projects only.';
    }
    return output;
  };
  const prevDay=openDayView;
  openDayView=function(day){
    const result=prevDay.apply(this,arguments);
    if(isClientUser())$('#dayModal .addEventBtn')?.classList.add('hide');
    return result;
  };
  // Calendar displays fresh values after operational edits and live-sync refresh.
  const prevSave=save;
  let queued=false;
  save=function(){
    const result=prevSave.apply(this,arguments);
    if(result?.ok!==false&&!queued){
      queued=true;
      setTimeout(()=>{queued=false;try{if(me)refreshCalendar();}catch(error){console.warn('Calendar refresh',error);}},0);
    }
    return result;
  };
  T.en.procurementCalendarOnlyNote='Shows confirmed project deadlines, material requests, purchasing dates and goods receipts.';
  T.zh.procurementCalendarOnlyNote='显示已确认项目期限、物料申请、采购到货日期与收货里程碑。';
  // Expose safe diagnostic counters to regression tests (no new editable data store).
  window.CargoLinkCalendarAudit={milestones,groupCount:()=>allGroups().length,visible:()=>calendarEvents()};
  if(me&&isClientUser())$('#calendarBtn')?.classList.remove('hide');
})();

;
/* cargoLinkV4ChatMessageMenuFixScript */
(function(){
  if(window.__cargoLinkV4ChatMessageFixInstalled)return;
  window.__cargoLinkV4ChatMessageFixInstalled=true;
  const menuMap={
    directReplyMoreBtn:'.directReplyMenu',
    groupMessageMoreBtn:'.groupMessageActionMenu',
    taskMessageMenuButton:'.taskMessageMenu'
  };
  function positionVisibleChatMenu(button){
    if(!button?.isConnected)return;
    const bubble=button.closest('.chatMessageBubble');
    const scroller=button.closest('#globalChatMessages,#chatMessagesBox');
    if(!bubble||!scroller)return;
    const key=Object.keys(menuMap).find(name=>button.classList.contains(name));
    const menu=bubble.querySelector(menuMap[key]||'.nonexistent');
    if(!menu?.classList.contains('open'))return;
    document.querySelectorAll('.chatMessageRow.clChatMenuOpenRow').forEach(row=>row.classList.remove('clChatMenuOpenRow'));
    const viewport=scroller.getBoundingClientRect();
    const anchor=bubble.getBoundingClientRect();
    const menuHeight=menu.getBoundingClientRect().height||menu.scrollHeight||80;
    const above=Math.max(0,anchor.top-viewport.top);
    const below=Math.max(0,viewport.bottom-anchor.bottom);
    // Choose the side that can show the whole menu, preferring above if both fit.
    const placeBelow=above < menuHeight+12 && (below>=menuHeight+12 || below>above);
    bubble.dataset.clChatMenuPlacement=placeBelow?'below':'above';
    bubble.closest('.chatMessageRow')?.classList.add('clChatMenuOpenRow');
  }
  // Capture is needed because the original three-dot handlers stop propagation.
  document.addEventListener('click',function(event){
    const button=event.target.closest('.directReplyMoreBtn,.groupMessageMoreBtn,.taskMessageMenuButton');
    if(!button)return;
    requestAnimationFrame(()=>positionVisibleChatMenu(button));
  },true);
  document.addEventListener('click',function(event){
    if(event.target.closest('.directReplyMoreBtn,.groupMessageMoreBtn,.taskMessageMenuButton,.directReplyMenu,.groupMessageActionMenu,.taskMessageMenu'))return;
    document.querySelectorAll('.chatMessageRow.clChatMenuOpenRow').forEach(row=>row.classList.remove('clChatMenuOpenRow'));
  },true);

  // Project/group chats already support editing; private chat previously offered
  // only Reply. Apply the same 3-minute own-message editing rule to private chats.
  Object.assign(T.en,{
    directEditMessage:'Edit message',directSaveEdit:'Save Edit',directCancelEdit:'Cancel',
    directEditingMessage:'Editing message',directEditExpired:'Messages can only be edited within 3 minutes after sending.',
    directEditOwnOnly:'You can only edit your own messages.'
  });
  Object.assign(T.zh,{
    directEditMessage:'编辑消息',directSaveEdit:'保存修改',directCancelEdit:'取消',
    directEditingMessage:'正在编辑消息',directEditExpired:'消息发送后只能在 3 分钟内编辑。',
    directEditOwnOnly:'只能编辑自己发送的消息。'
  });
  let editing=null;
  function activePrivateChat(){
    const user=String(activeDirectChatUser||'');
    return me&&user&&!user.startsWith('grp:')&&getUserRecord(user)?user:null;
  }
  function privateMessageTime(message){
    const stored=Number(message?.createdAt||message?.sentAt||0);
    if(Number.isFinite(stored)&&stored>0)return stored;
    const match=String(message?.id||'').match(/^DM-(\d{10,})-/);
    if(match)return Number(match[1]);
    const fallback=Date.parse(String(message?.time||''));
    return Number.isFinite(fallback)?fallback:0;
  }
  function privateMessageEditable(message){
    const created=privateMessageTime(message);
    const age=Date.now()-created;
    return message?.sender===me?.u && !!message.id && !!created && age>=-5000 && age<=180000;
  }
  function stopPrivateEdit(shouldRender=true){
    editing=null;
    if(shouldRender&&activePrivateChat())renderGlobalChat();
  }
  function beginPrivateEdit(id){
    const user=activePrivateChat();
    if(!user)return;
    const message=getDirectChatThread(user).find(row=>row.id===id);
    if(!message||message.sender!==me?.u){showRequirementToast(tr('directEditOwnOnly'));return;}
    if(!privateMessageEditable(message)){showRequirementToast(tr('directEditExpired'));return;}
    // A message cannot simultaneously be in Edit and Reply mode.
    if(document.querySelector('#globalChatForm .chatReplyComposer')&&typeof window.cancelGlobalReply==='function')window.cancelGlobalReply();
    editing={user,id,draft:String(message.text||'')};
    renderGlobalChat();
    const input=document.getElementById('globalChatInput');
    if(input){input.focus({preventScroll:true});input.setSelectionRange(input.value.length,input.value.length);}
  }
  function addPrivateEditControls(){
    const user=activePrivateChat();
    if(!user){editing=null;return;}
    const messages=getDirectChatThread(user);
    const rows=[...document.querySelectorAll('#globalChatMessages .chatMessageRow')];
    rows.forEach((row,index)=>{
      const message=messages[index];
      const menu=row.querySelector('.directReplyMenu');
      if(!message||!menu||message.sender!==me?.u)return;
      const editButton=document.createElement('button');
      editButton.type='button';
      editButton.className='directChatEditAction';
      editButton.innerHTML=`<span>✏️</span><span>${escapeHtml(tr('directEditMessage'))}</span>`;
      editButton.disabled=!privateMessageEditable(message);
      if(editButton.disabled)editButton.title=tr('directEditExpired');
      editButton.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        menu.classList.remove('open');
        beginPrivateEdit(message.id);
      });
      menu.appendChild(editButton);
    });
    if(editing?.user!==user){editing=null;return;}
    const message=messages.find(row=>row.id===editing.id);
    if(!message||!privateMessageEditable(message)){editing=null;return;}
    const form=document.getElementById('globalChatForm');
    const input=document.getElementById('globalChatInput');
    if(!form||!input)return;
    input.value=editing.draft;
    input.addEventListener('input',()=>{if(editing?.id===message.id)editing.draft=input.value;});
    const strip=document.createElement('div');
    strip.className='directChatEditStrip';
    strip.innerHTML=`<span><b>${escapeHtml(tr('directEditingMessage'))}</b> · ${escapeHtml(String(message.text||'').slice(0,80))}</span><span>≤ 3 min</span>`;
    form.insertBefore(strip,form.firstChild);
    const submit=form.querySelector('button[type="submit"]');
    if(submit)submit.textContent=tr('directSaveEdit');
    const cancel=document.createElement('button');
    cancel.type='button';cancel.className='btn alt directChatCancelEdit';
    cancel.textContent=tr('directCancelEdit');
    cancel.addEventListener('click',()=>stopPrivateEdit());
    form.appendChild(cancel);
  }
  const originalRenderGlobalChat=renderGlobalChat;
  renderGlobalChat=function(){
    const result=originalRenderGlobalChat.apply(this,arguments);
    addPrivateEditControls();
    return result;
  };
  // The document capture handler runs ahead of the original Send handler.
  document.addEventListener('submit',function(event){
    if(event.target?.id!=='globalChatForm'||!editing)return;
    if(activePrivateChat()!==editing.user){editing=null;return;}
    event.preventDefault();
    event.stopImmediatePropagation();
    const input=document.getElementById('globalChatInput');
    const text=String(input?.value||'').trim();
    if(!text)return;
    const message=getDirectChatThread(editing.user).find(row=>row.id===editing.id);
    if(!message||message.sender!==me?.u){showRequirementToast(tr('directEditOwnOnly'));stopPrivateEdit();return;}
    if(!privateMessageEditable(message)){showRequirementToast(tr('directEditExpired'));stopPrivateEdit();return;}
    const threadKey=directChatThreadId(me.u,editing.user);
    if(!clCommitChatMessage('direct',threadKey,{text,editedAt:Date.now(),editedTime:nowStamp()},editing.id))return;
    editing=null;
    clFinishChatSend(input,()=>renderGlobalChat(),'globalChatInput');
  },true);
  if(typeof window.startGlobalReply==='function'){
    const originalStartGlobalReply=window.startGlobalReply;
    window.startGlobalReply=function(){
      if(editing){editing=null;renderGlobalChat();}
      return originalStartGlobalReply.apply(this,arguments);
    };
  }
  window.CargoLinkV4ChatMenuAudit={positionVisibleChatMenu};
})();

;
/* Mobile navigation uses the actual role-filtered buttons, including their badges
   and event handlers. The full grid opens in place of the compact bottom bar. */
(()=>{
 const side=document.querySelector('#systemPage .side'), nav=side.querySelector('.nav');
 const mobile=matchMedia('(max-width:620px), (max-width:1000px) and (max-height:540px) and (pointer:coarse)');
 const more=document.createElement('button');
 more.id='clMore';more.type='button';nav.id='clNavigation';
 more.setAttribute('aria-controls',nav.id);
 more.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></svg><span></span>';
 const shade=document.createElement('div');shade.id='clNavShade';shade.hidden=true;
 side.append(more);side.before(shade);
 const language=nav.querySelector('label.lang');
 const quick={
   dashBtn:['Home','首页'],tasksMenuBtn:['Tasks','任务'],adminDirectTasksBtn:['Tasks','任务'],
   salesDirectTasksBtn:['Tasks','任务'],gmProjectsBtn:['Projects','项目'],
   chatBtn:['Chat','聊天'],notifBtn:['Alerts','通知']
 };
 function labels(){
   const zh=document.documentElement.lang.startsWith('zh'), open=side.classList.contains('clExpanded');
   more.lastChild.textContent=open?(zh?'关闭':'Close'):(zh?'更多':'More');
   for(const [id,words] of Object.entries(quick)){
     const b=document.getElementById(id);
     if(b)b.dataset.shortLabel=words[Number(zh)];
   }
   language.dataset.shortLabel=zh?'English':'中文';
   language.tabIndex=mobile.matches?0:-1;
   language.setAttribute('aria-label',language.dataset.shortLabel);
 }
 function expand(open){
   side.classList.toggle('clExpanded',open);
   more.setAttribute('aria-expanded',String(open));
   shade.hidden=!open;labels();nav.scrollTop=0;
   document.querySelector('#systemPage .adminMain').inert=open;
   if(open)nav.querySelector('#dashBtn').focus({preventScroll:true});
 }
 more.addEventListener('click',()=>expand(shade.hidden));
 shade.addEventListener('click',()=>expand(false));
 nav.addEventListener('click',e=>{
   if(!shade.hidden && e.target.closest('button,label.lang'))expand(false);
 },true);
 language.addEventListener('keydown',e=>{
   if(mobile.matches&&['Enter',' '].includes(e.key)){e.preventDefault();language.click()}
 });
 document.addEventListener('keydown',e=>{
   if(!shade.hidden&&e.key==='Escape'){expand(false);more.focus({preventScroll:true})}
 });
 mobile.addEventListener('change',()=>expand(false));
 new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new MutationObserver(labels).observe(nav,{childList:true});
 new MutationObserver(()=>{if(side.parentElement.classList.contains('hide'))expand(false)})
   .observe(side.parentElement,{attributes:true,attributeFilter:['class']});
 expand(false);
})();

/* iOS keeps the layout viewport tall when the keyboard opens. Size the chat
   to the portion that is still visible, preserving the message scroll area. */
(()=>{
 const view=window.visualViewport,chat=document.getElementById('globalChatModal');
 if(!view||!chat)return;
 function size(){
   if(!chat.classList.contains('show'))return;
   chat.style.setProperty('--cl-chat-height',view.height+'px');
   chat.style.setProperty('--cl-chat-top',view.offsetTop+'px');
 }
 new MutationObserver(size).observe(chat,{attributes:true,attributeFilter:['class']});
 view.addEventListener('resize',size);
 view.addEventListener('scroll',size);
})();

/* cargoLinkEnhancedClientPortalScript */
Object.assign(T.en,{
  clientDashTitle:'Client Portal',clientDashSub:'Track your projects, shipment milestones, documents and latest updates.',
  clientWelcome:'Welcome to your shipment portal',clientWelcomeSub:'Everything you need to follow your CargoLink projects in one place.',clientMyShipments:'My Shipments',clientMyShipmentsSub:'Select a project to view its latest shipment information.',
  clientActiveShipments:'Active Shipments',clientInTransit:'In Transit',clientDelivered:'Delivered',clientUpcoming:'Upcoming Milestones',clientNextMilestone:'Next Milestone',clientLatestUpdates:'Latest Updates',clientLatestUpdatesSub:'Recent client-visible updates across your projects.',
  clientProjectOverview:'Shipment Overview',clientShipmentInfo:'Shipment Information',clientItems:'Project Items',clientDocuments:'Documents',clientDocumentsSub:'Client-facing shipment documents uploaded for this project.',clientNoDocuments:'No client documents are available yet.',
  clientSalesContact:'Sales Contact',clientSalesContactSub:'Contact the Sales representative responsible for this project.',clientRequestUpdate:'Request Update',clientBackDashboard:'Back to Dashboard',clientRoute:'Route',clientStatus:'Current Status',clientProjectProgress:'Project Progress',clientBookingNo:'Booking Number',clientContainer:'Container Number',clientSeal:'Seal Number',clientLastUpdated:'Last Updated',clientNoUpcoming:'No dated milestone is currently available.',clientNoUpdates:'No client-visible updates yet.',clientShippingOrder:'Shipping Order',clientBillOfLading:'Bill of Lading',clientDownload:'Download',clientDeadline:'Project Deadline',clientEstimatedCompletion:'Estimated Completion',clientPickupDate:'Pickup Date',clientMaterialArrival:'Material Arrival',clientShipmentEta:'Estimated Arrival',clientShipmentEtd:'Estimated Departure'
});
Object.assign(T.zh,{
  clientDashTitle:'客户门户',clientDashSub:'查看项目、货运里程碑、文件和最新进展。',
  clientWelcome:'欢迎使用货运客户门户',clientWelcomeSub:'在一个页面查看所有与您相关的 CargoLink 项目和货运进度。',clientMyShipments:'我的货运项目',clientMyShipmentsSub:'选择项目查看最新货运资料。',
  clientActiveShipments:'进行中货运',clientInTransit:'运输中',clientDelivered:'已送达',clientUpcoming:'近期里程碑',clientNextMilestone:'下一里程碑',clientLatestUpdates:'最新动态',clientLatestUpdatesSub:'查看与客户相关的最新项目进展。',
  clientProjectOverview:'货运概览',clientShipmentInfo:'货运资料',clientItems:'项目物料',clientDocuments:'文件',clientDocumentsSub:'此项目可供客户查看的货运文件。',clientNoDocuments:'目前没有可供客户查看的文件。',
  clientSalesContact:'销售联系人',clientSalesContactSub:'联系负责此项目的销售人员。',clientRequestUpdate:'请求更新',clientBackDashboard:'返回客户门户',clientRoute:'路线',clientStatus:'当前状态',clientProjectProgress:'项目进度',clientBookingNo:'订舱编号',clientContainer:'集装箱号',clientSeal:'封条号',clientLastUpdated:'最后更新',clientNoUpcoming:'目前没有已确定日期的下一里程碑。',clientNoUpdates:'暂无客户可见更新。',clientShippingOrder:'Shipping Order',clientBillOfLading:'提单',clientDownload:'下载',clientDeadline:'项目截止日期',clientEstimatedCompletion:'预计完成',clientPickupDate:'提货日期',clientMaterialArrival:'物料到达',clientShipmentEta:'预计到达',clientShipmentEtd:'预计离港'
});

function clientDaysUntil(value){
  const d=String(value||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;
  const a=new Date(`${localTodayISO()}T00:00:00`),b=new Date(`${d}T00:00:00`);return Math.round((b-a)/86400000);
}
function clientTaskRep(task){return representativeTask(task)||task;}
function clientProjectRoute(task){return taskDeliveryRouteText(task)||task?.destinationCountry||projectRouteText(task)||'-';}
function clientContainerNumbers(task){return [...new Set(normalizePickupDrivers(currentPickupUpdate(task)||{}).map(d=>String(d.containerNumber||'').trim()).filter(Boolean))];}
function clientSealNumbers(task){return [...new Set(normalizePickupDrivers(currentPickupUpdate(task)||{}).map(d=>String(d.sealNumber||'').trim()).filter(Boolean))];}
function clientNextMilestone(task){
  const stage=taskCargoStatus(task),logistics=currentLogisticsUpdate(task)||{},pickup=currentPickupUpdate(task)||{},finalUpdate=currentFinalDeliveryUpdate(task)||{};
  let label='',date='';
  if(stage==='Manufacturing'){label=tr('clientEstimatedCompletion');date=taskEstimatedCompletionDate(task)||'';}
  else if(stage==='Vessel and Container Booking'){label=tr('clientShipmentEtd');date=logistics.proformaEtd||'';}
  else if(stage==='Ready for Pickup'){label=tr('clientPickupDate');date=pickup.pickupDate||'';}
  else if(stage==='In Transit'||stage==='Customs Clearance'){label=tr('clientShipmentEta');date=finalUpdate.eta||'';}
  else if(stage==='Delivered'){label=tr('clientShipmentEta');date=finalUpdate.eta||String(task.cargoUpdatedAt||'').slice(0,10);}
  if(!date&&task.deadline){label=tr('clientDeadline');date=task.deadline;}
  return {label:label||tr('clientNextMilestone'),date};
}
function clientSafeUpdateMeta(entry={}){
  const lines=[];
  if(entry.type==='manufacturingProgress'){
    if(entry.itemName)lines.push(`${tr('itemName')}: ${entry.itemName}`);
    if(entry.eta)lines.push(`${tr('clientEstimatedCompletion')}: ${entry.eta}`);
  }else if(entry.type==='manufacturingCompleted'&&entry.eta){lines.push(`${tr('clientEstimatedCompletion')}: ${entry.eta}`);}
  else if(entry.type==='logisticsUpdated'){
    if(entry.vesselName)lines.push(`${tr('vesselName')}: ${entry.vesselName}`);
    if(entry.bookingNumber)lines.push(`${tr('clientBookingNo')}: ${entry.bookingNumber}`);
    if(entry.proformaEtd)lines.push(`${tr('clientShipmentEtd')}: ${entry.proformaEtd}`);
  }else if(entry.type==='pickupUpdated'||entry.type==='pickupConfirmed'){
    if(entry.pickupDate)lines.push(`${tr('clientPickupDate')}: ${entry.pickupDate}`);
  }else if(entry.type==='arrivalDetailsUpdated'){
    if(entry.eta)lines.push(`${tr('clientShipmentEta')}: ${entry.eta}`);
    const destination=[entry.destinationCountry,entry.destinationPort].filter(Boolean).join(' · ');if(destination)lines.push(`${tr('destinationInfo')}: ${destination}`);
  }else if(entry.type==='stageChanged'&&(entry.fromStage||entry.toStage)){
    const from=entry.fromStage?tr(entry.fromStage):'';const to=entry.toStage?tr(entry.toStage):tr(taskCargoStageKey(entry.stage));if(from||to)lines.push(`${from}${from&&to?' → ':''}${to}`);
  }
  if(entry.time)lines.push(`${tr('clientLastUpdated')}: ${entry.time}`);
  return lines.map(line=>escapeHtml(line)).join('<br>');
}
function clientUpdateTitle(entry={}){
  if(entry.type==='procurementUpdated')return L==='zh'?'采购安排已更新':'Procurement arrangements updated';
  if(entry.type==='procurementItemsReceived')return L==='zh'?'生产物料已收货':'Production materials received';
  return cargoUpdateTitle(entry);
}
function clientSafeUpdates(task,limit=0){const rows=cargoUpdateEntries(task);return limit?rows.slice(0,limit):rows;}
function clientDocumentRows(task){
  const logistics=currentLogisticsUpdate(task)||{},finalUpdate=currentFinalDeliveryUpdate(task)||{},rows=[];
  if(logistics.shippingOrderDataUrl)rows.push({icon:'📄',label:tr('clientShippingOrder'),name:logistics.shippingOrderName||'Shipping Order',url:logistics.shippingOrderDataUrl});
  if(finalUpdate.billOfLadingDataUrl)rows.push({icon:'📑',label:tr('clientBillOfLading'),name:finalUpdate.billOfLadingName||'Bill of Lading',url:finalUpdate.billOfLadingDataUrl});
  return rows;
}
function clientRequestProjectUpdate(taskId){
  const task=clientVisibleTasks().find(t=>t.id===taskId||(t.groupId||t.id)===taskId);if(!task)return;
  openDirectChatWithUser(task.createdBy);
  window.setTimeout(()=>{const input=$('#globalChatInput');if(!input)return;input.value=L==='zh'?`你好，我想询问项目 ${task.projectId||task.title||''} 的最新进度，谢谢。`:`Hi, may I have the latest update for project ${task.projectId||task.title||''}? Thank you.`;input.focus();input.setSelectionRange(input.value.length,input.value.length);},60);
}
function clientContactHTML(task){
  const sales=task?.createdBy||'-';return `<div class="clientContact"><div class="clientContactAvatar">${escapeHtml(String(sales).slice(0,1).toUpperCase())}</div><div><b>${escapeHtml(sales)}</b><small>${tr('clientSalesContactSub')}</small></div><div class="clientContactActions"><button class="btn mini alt" type="button" onclick="openDirectChatWithUser('${escapeHtml(sales)}')">${tr('messageSales')}</button><button class="btn mini" type="button" onclick="clientRequestProjectUpdate('${escapeHtml(task.id)}')">${tr('clientRequestUpdate')}</button></div></div>`;
}
function clientShipmentCardHTML(task){
  const progress=cargoProgressPercent(task),milestone=clientNextMilestone(task),route=clientProjectRoute(task);
  return `<div class="clientShipmentCard" onclick="openTaskWorkspace('${escapeHtml(task.id)}')"><div class="clientShipmentTop"><div><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><div class="clientShipmentMeta"><span>${escapeHtml(route)}</span>${milestone.date?`<span>${escapeHtml(milestone.label)}: ${escapeHtml(milestone.date)}</span>`:''}</div></div><span class="clientStageBadge">${escapeHtml(clientVisibleStageLabel(task))}</span></div><div class="clientProgress"><div class="clientProgressHead"><span>${tr('clientProjectProgress')}</span><b>${progress}%</b></div><div class="clientProgressTrack"><span style="width:${progress}%"></span></div></div></div>`;
}
function clientDashboardHTML(){
  const tasks=clientVisibleTasks(),active=tasks.filter(t=>t.status!=='Completed'),inTransit=tasks.filter(t=>taskCargoStatus(t)==='In Transit'),delivered=tasks.filter(t=>taskCargoStatus(t)==='Delivered'||t.status==='Completed');
  const upcoming=tasks.map(task=>({task,m:clientNextMilestone(task)})).filter(x=>{const n=clientDaysUntil(x.m.date);return x.m.date&&n!==null&&n>=0&&n<=30;}).sort((a,b)=>String(a.m.date).localeCompare(String(b.m.date))).slice(0,6);
  const updates=[];tasks.forEach(task=>clientSafeUpdates(task,3).forEach(entry=>updates.push({task,entry})));updates.sort((a,b)=>String(b.entry.time||'').localeCompare(String(a.entry.time||'')));
  const salesTasks=tasks.filter(t=>t.createdBy);const contactTask=salesTasks[0]||null;
  return `<div class="clientPortal"><div class="clientHero"><div><h2>${tr('clientWelcome')}${me?.client?` · ${escapeHtml(me.client)}`:''}</h2><p>${tr('clientWelcomeSub')}</p></div><div class="clientHeroIcon">🚢</div></div>${tasks.length?`<div class="clientKpiGrid"><div class="clientKpi"><div><span>${tr('clientActiveShipments')}</span><b>${active.length}</b></div><div class="clientKpiIcon">📦</div></div><div class="clientKpi"><div><span>${tr('clientInTransit')}</span><b>${inTransit.length}</b></div><div class="clientKpiIcon">🚚</div></div><div class="clientKpi"><div><span>${tr('clientDelivered')}</span><b>${delivered.length}</b></div><div class="clientKpiIcon">✅</div></div><div class="clientKpi"><div><span>${tr('clientUpcoming')}</span><b>${upcoming.length}</b></div><div class="clientKpiIcon">📅</div></div></div>`:''}<div class="clientDashboardGrid"><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientMyShipments')}</h3><p>${tr('clientMyShipmentsSub')}</p></div></div><div class="clientShipmentList">${tasks.length?tasks.map(clientShipmentCardHTML).join(''):`<div class="clientEmpty">${tr('noLinkedGoods')}</div>`}</div></div><div style="display:grid;gap:18px"><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientUpcoming')}</h3><p>${tr('clientNextMilestone')}</p></div></div><div class="clientMilestoneList">${upcoming.length?upcoming.map(({task,m})=>`<div class="clientMilestone"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(m.label)}</b><small>${escapeHtml(task.title||'')}<br>${escapeHtml(clientVisibleStageLabel(task))}</small><span class="clientMilestoneDate">${escapeHtml(m.date)}</span></div>`).join(''):`<div class="clientEmpty">${tr('clientNoUpcoming')}</div>`}</div></div>${contactTask?`<div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientSalesContact')}</h3><p>${tr('clientSalesContactSub')}</p></div></div>${clientContactHTML(contactTask)}</div>`:''}</div></div><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientLatestUpdates')}</h3><p>${tr('clientLatestUpdatesSub')}</p></div></div><div class="clientUpdateList">${updates.length?updates.slice(0,8).map(({task,entry})=>`<div class="clientUpdateItem"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(clientUpdateTitle(entry))}</b><small>${clientSafeUpdateMeta(entry)}</small></div>`).join(''):`<div class="clientEmpty">${tr('clientNoUpdates')}</div>`}</div></div></div>`;
}
function clientTaskWorkspaceHTML(task){
  const rep=clientTaskRep(task),logistics=currentLogisticsUpdate(rep)||{},pickup=currentPickupUpdate(rep)||{},finalUpdate=currentFinalDeliveryUpdate(rep)||{},items=Array.isArray(rep.items)?rep.items:[],progress=cargoProgressPercent(rep),milestone=clientNextMilestone(rep),containers=clientContainerNumbers(rep),seals=clientSealNumbers(rep),docs=clientDocumentRows(rep),updates=clientSafeUpdates(rep,5),destination=[finalUpdate.destinationCountry||rep.destinationCountry,finalUpdate.destinationPort].filter(Boolean).join(' · ')||'-';
  return `<div class="clientPortal"><div class="clientPanel clientProjectHeader"><div class="clientProjectTitleRow"><div><h2>${escapeHtml(rep.projectId||'-')} · ${escapeHtml(rep.title||'')}</h2><p>${tr('clientProjectOverview')}</p></div><div class="clientActionRow"><button class="btn mini alt" type="button" onclick="openDirectChatWithUser('${escapeHtml(rep.createdBy||'')}')">${tr('messageSales')}</button><button class="btn mini alt" type="button" onclick="clientRequestProjectUpdate('${escapeHtml(rep.id)}')">${tr('clientRequestUpdate')}</button><button class="btn mini" type="button" onclick="renderAdmin('dash')">${tr('clientBackDashboard')}</button></div></div>${taskCargoTrackerHTML(rep)}<div class="clientSummaryGrid"><div class="clientSummaryBox"><span>${tr('clientStatus')}</span><b>${escapeHtml(clientVisibleStageLabel(rep))}</b></div><div class="clientSummaryBox"><span>${tr('clientProjectProgress')}</span><b>${progress}%</b></div><div class="clientSummaryBox"><span>${tr('clientNextMilestone')}</span><b>${escapeHtml(milestone.date?`${milestone.label} · ${milestone.date}`:tr('clientNoUpcoming'))}</b></div><div class="clientSummaryBox"><span>${tr('clientRoute')}</span><b>${escapeHtml(clientProjectRoute(rep))}</b></div></div><div class="clientProgress"><div class="clientProgressHead"><span>${tr('clientProjectProgress')}</span><b>${progress}%</b></div><div class="clientProgressTrack"><span style="width:${progress}%"></span></div></div></div><div class="clientDetailGrid"><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientShipmentInfo')}</h3><p>${tr('clientDashSub')}</p></div></div><div class="clientInfoGrid"><div class="clientInfoCell"><span>${tr('vesselName')}</span><b>${escapeHtml(logistics.vesselName||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientBookingNo')}</span><b>${escapeHtml(logistics.billOfLadingNumber||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientShipmentEtd')}</span><b>${escapeHtml(logistics.proformaEtd||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientShipmentEta')}</span><b>${escapeHtml(finalUpdate.eta||'-')}</b></div><div class="clientInfoCell"><span>${tr('destinationInfo')}</span><b>${escapeHtml(destination)}</b></div><div class="clientInfoCell"><span>${tr('clientPickupDate')}</span><b>${escapeHtml(pickup.pickupDate||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientContainer')}</span><b>${escapeHtml(containers.join(' / ')||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientSeal')}</span><b>${escapeHtml(seals.join(' / ')||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientDeadline')}</span><b>${escapeHtml(rep.deadline||'-')}</b></div><div class="clientInfoCell"><span>${tr('clientLastUpdated')}</span><b>${escapeHtml(rep.cargoUpdatedAt||rep.createdAt||'-')}</b></div></div></div><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientDocuments')}</h3><p>${tr('clientDocumentsSub')}</p></div></div><div class="clientDocumentList">${docs.length?docs.map(doc=>`<div class="clientDocument"><div class="clientDocumentInfo"><div class="clientDocumentIcon">${doc.icon}</div><div><b>${escapeHtml(doc.label)}</b><small>${escapeHtml(doc.name)}</small></div></div><a class="btn mini alt" href="${doc.url}" download="${encodeURIComponent(doc.name)}">${tr('clientDownload')}</a></div>`).join(''):`<div class="clientEmpty">${tr('clientNoDocuments')}</div>`}</div></div></div><div class="clientDetailGrid"><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientItems')}</h3><p>${tr('projectSummary')}</p></div></div><div class="clientItemList">${items.length?items.map((item,index)=>{const p=itemProgressPercent(item);return `<div class="clientItem"><div class="clientItemTop"><b>${escapeHtml(item.name||`${tr('itemInfo')} ${index+1}`)}</b><small>${tr('quantity')}: ${escapeHtml(item.quantity||'-')} · ${tr('tonnage')}: ${escapeHtml(item.tonnage||'-')}</small></div><div class="clientProgress"><div class="clientProgressHead"><span>${tr('progress')}</span><b>${p}%</b></div><div class="clientProgressTrack"><span style="width:${p}%"></span></div></div></div>`;}).join(''):`<div class="clientEmpty">${tr('noData')}</div>`}</div></div><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientLatestUpdates')}</h3><p>${tr('clientLatestUpdatesSub')}</p></div>${updates.length?`<button class="btn mini alt" type="button" onclick="openCargoUpdatesModal()">${tr('viewAllUpdates')}</button>`:''}</div><div class="clientUpdateList">${updates.length?updates.map(entry=>`<div class="clientUpdateItem"><b>${escapeHtml(clientUpdateTitle(entry))}</b><small>${clientSafeUpdateMeta(entry)}</small></div>`).join(''):`<div class="clientEmpty">${tr('clientNoUpdates')}</div>`}</div></div></div><div class="clientPanel"><div class="clientPanelHead"><div><h3>${tr('clientSalesContact')}</h3><p>${tr('clientSalesContactSub')}</p></div></div>${clientContactHTML(rep)}</div></div>`;
}
const clientPortalBaseOpenCargoUpdatesModal=openCargoUpdatesModal;
openCargoUpdatesModal=function(){
  if(!isClientUser())return clientPortalBaseOpenCargoUpdatesModal();
  const task=currentTaskRoom();if(!task)return;const updates=clientSafeUpdates(task);
  $('#cargoUpdatesBody').innerHTML=updates.length?`<div class="cargoUpdateList">${updates.map(entry=>`<div class="cargoUpdateHistoryItem"><b>${escapeHtml(clientUpdateTitle(entry))}</b><small>${clientSafeUpdateMeta(entry)}</small></div>`).join('')}</div>`:`<p class="muted">${tr('clientNoUpdates')}</p>`;
  $('#cargoUpdatesModal').classList.add('show');
};

;
/* cargoLinkReliableChatStatusFix */
(function(){
  if(window.__cargoLinkReliableChatStatusInstalled)return;
  window.__cargoLinkReliableChatStatusInstalled=true;

  Object.assign(T.en,{
    chatSent:'Sent',
    chatRead:'Read',
    chatReadBy:'Read by',
    chatNotSaved:'Not saved',
    chatSaveFailed:'Message could not be saved. Please try again.'
  });
  Object.assign(T.zh,{
    chatSent:'已发送',
    chatRead:'已读',
    chatReadBy:'已读人数',
    chatNotSaved:'未保存',
    chatSaveFailed:'消息无法保存，请重试。'
  });

  function statusMessageKey(message,index=0,scope='chat'){
    if(message?.id)return String(message.id);
    return `${scope}|${index}|${message?.sender||''}|${message?.time||''}|${message?.text||''}`;
  }
  function mergeMessageLists(persisted=[],current=[],scope='chat'){
    const out=normalizeLiveArray(persisted).map(message=>({...message}));
    const indexByKey=new Map(out.map((message,index)=>[statusMessageKey(message,index,scope),index]));
    normalizeLiveArray(current).forEach((message,index)=>{
      const key=statusMessageKey(message,index,scope);
      if(indexByKey.has(key)){
        const target=indexByKey.get(key);
        const previous=out[target]||{};
        /* Prefer the newest edited content while preserving fields added by another tab. */
        const previousEdit=Number(previous.editedAt||0),currentEdit=Number(message?.editedAt||0);
        out[target]=currentEdit>=previousEdit?{...previous,...message}:{...message,...previous};
      }else{
        indexByKey.set(key,out.length);
        out.push({...message});
      }
    });
    return out;
  }
  function mergeReadMapsMax(persisted={},current={}){
    const result={};
    const users=new Set([...Object.keys(normalizeLiveObject(persisted)),...Object.keys(normalizeLiveObject(current))]);
    users.forEach(username=>{
      const a=normalizeLiveObject(persisted?.[username]);
      const b=normalizeLiveObject(current?.[username]);
      const merged={};
      new Set([...Object.keys(a),...Object.keys(b)]).forEach(key=>{
        merged[key]=Math.max(Number(a[key]||0),Number(b[key]||0));
      });
      result[username]=merged;
    });
    return result;
  }
  function markMessagesAsSent(){
    const stamp=Date.now();
    Object.values(directChats||{}).forEach(thread=>normalizeLiveArray(thread).forEach(message=>{
      if(!message.createdAt){
        const idMatch=String(message.id||'').match(/-(\d{10,})-/);
        message.createdAt=idMatch?Number(idMatch[1]):stamp;
      }
      if(!message.sentAt)message.sentAt=message.createdAt||stamp;
      if(!message.deliveryState)message.deliveryState='sent';
    }));
    Object.values(groupChats||{}).forEach(group=>normalizeLiveArray(group?.messages).forEach(message=>{
      if(!message.createdAt){
        const idMatch=String(message.id||'').match(/-(\d{10,})-/);
        message.createdAt=idMatch?Number(idMatch[1]):stamp;
      }
      if(!message.sentAt)message.sentAt=message.createdAt||stamp;
      if(!message.deliveryState)message.deliveryState='sent';
    }));
    Object.values(taskWorkspaces||{}).forEach(workspace=>normalizeLiveArray(workspace?.messages).forEach(message=>{
      if(!message.createdAt){
        const idMatch=String(message.id||'').match(/-(\d{10,})-/);
        message.createdAt=idMatch?Number(idMatch[1]):stamp;
      }
      if(!message.sentAt)message.sentAt=message.createdAt||stamp;
      if(!message.deliveryState)message.deliveryState='sent';
    }));
  }
  function mergePersistedChatState(){
    const storedDirect=normalizeLiveObject(loadJSON('clDirectChats',{}));
    const directKeys=new Set([...Object.keys(storedDirect),...Object.keys(directChats||{})]);
    const mergedDirect={};
    directKeys.forEach(key=>{mergedDirect[key]=mergeMessageLists(storedDirect[key],directChats?.[key],`direct-${key}`);});
    directChats=mergedDirect;

    const storedGroups=normalizeLiveObject(loadJSON('clGroupChats',{}));
    Object.keys(groupChats||{}).forEach(groupId=>{
      const current=groupChats[groupId];
      const stored=storedGroups[groupId];
      if(!current)return;
      if(stored)current.messages=mergeMessageLists(stored.messages,current.messages,`group-${groupId}`);
    });

    const storedWorkspaces=normalizeLiveObject(loadJSON('clTaskWorkspaces',{}));
    const workspaceKeys=new Set([...Object.keys(storedWorkspaces),...Object.keys(taskWorkspaces||{})]);
    const mergedWorkspaces={};
    workspaceKeys.forEach(groupId=>{
      const stored=normalizeLiveObject(storedWorkspaces[groupId]);
      const current=normalizeLiveObject(taskWorkspaces?.[groupId]);
      const merged={...stored,...current};
      merged.messages=mergeMessageLists(stored.messages,current.messages,`project-${groupId}`);
      mergedWorkspaces[groupId]=merged;
    });
    taskWorkspaces=mergedWorkspaces;

    directChatReadState=mergeReadMapsMax(loadJSON('clDirectChatReadState',{}),directChatReadState);
    groupChatReadState=mergeReadMapsMax(loadJSON('clGroupChatReadState',{}),groupChatReadState);
  }

  const reliableBaseSave=save;
  save=function(){
    mergePersistedChatState();
    markMessagesAsSent();
    const result=reliableBaseSave();
    if(result&&!result.ok)console.warn('CargoLink save failed; the message status will show Not saved only when a chat message itself was not persisted.');
    return result;
  };

  function messageExistsInStoredThread(storageKey,threadId,message,index,scope){
    const store=normalizeLiveObject(loadJSON(storageKey,{}));
    const thread=normalizeLiveArray(store[threadId]);
    const key=statusMessageKey(message,index,scope);
    return thread.some((entry,i)=>statusMessageKey(entry,i,scope)===key);
  }
  function directMessageStored(message,index,otherUser){
    if(!otherUser?.u)return false;
    const threadId=directChatThreadId(me.u,otherUser.u);
    return messageExistsInStoredThread('clDirectChats',threadId,message,index,`direct-${threadId}`);
  }
  function groupMessageStored(group,message,index){
    const groups=normalizeLiveObject(loadJSON('clGroupChats',{}));
    const thread=normalizeLiveArray(groups?.[group?.id]?.messages);
    const key=statusMessageKey(message,index,`group-${group?.id||''}`);
    return thread.some((entry,i)=>statusMessageKey(entry,i,`group-${group?.id||''}`)===key);
  }
  function projectMessageStored(groupId,message,index){
    const workspaces=normalizeLiveObject(loadJSON('clTaskWorkspaces',{}));
    const thread=normalizeLiveArray(workspaces?.[groupId]?.messages);
    const key=statusMessageKey(message,index,`project-${groupId}`);
    return thread.some((entry,i)=>statusMessageKey(entry,i,`project-${groupId}`)===key);
  }

  directMessageTicks=function(message,index,otherUser){
    if(message?.sender!==me?.u||!otherUser?.u)return '';
    const stored=directMessageStored(message,index,otherUser);
    if(!stored)return `<span class="chatDeliveryState failed" title="${escapeHtml(tr('chatNotSaved'))}"><span>!</span><span>${escapeHtml(tr('chatNotSaved'))}</span></span>`;
    const readCount=directRecipientReadCount(otherUser);
    const isRead=index<readCount;
    return `<span class="chatDeliveryState ${isRead?'read':''}" title="${escapeHtml(isRead?tr('chatRead'):tr('chatSent'))}"><span class="deliveryTicks">${isRead?'✓✓':'✓'}</span><span>${escapeHtml(isRead?tr('chatRead'):tr('chatSent'))}</span></span>`;
  };

  function groupReadInfo(group,index){
    const recipients=normalizeLiveArray(group?.members).filter(name=>name&&name!==me?.u);
    const readers=recipients.filter(name=>Number(groupChatReadState?.[name]?.[group.id]||0)>index);
    return {readers,total:recipients.length};
  }
  function deliveryBadge({stored,read=false,label=''}){
    if(!stored)return `<span class="chatDeliveryState failed"><span>!</span><span>${escapeHtml(tr('chatNotSaved'))}</span></span>`;
    return `<span class="chatDeliveryState ${read?'read':''}"><span class="deliveryTicks">${read?'✓✓':'✓'}</span><span>${escapeHtml(label||(read?tr('chatRead'):tr('chatSent')))}</span></span>`;
  }
  function decorateGlobalDeliveryStates(){
    const key=String(activeDirectChatUser||'');
    if(!key)return;
    const rows=[...$$('#globalChatMessages .chatMessageRow')];
    if(key.startsWith('grp:')){
      const group=groupChats[key.slice(4)];
      if(!group)return;
      const thread=getGroupChatThread(group.id);
      rows.forEach((row,index)=>{
        const message=thread[index];
        if(!message||message.sender!==me?.u)return;
        const meta=row.querySelector('.messageMetaLine');
        if(!meta)return;
        meta.querySelector('.chatDeliveryState')?.remove();
        const stored=groupMessageStored(group,message,index);
        const info=groupReadInfo(group,index);
        const read=info.total>0&&info.readers.length===info.total;
        const label=read?tr('chatRead'):(info.readers.length?`${tr('chatReadBy')} ${info.readers.length}/${info.total}`:tr('chatSent'));
        meta.insertAdjacentHTML('beforeend',deliveryBadge({stored,read,label}));
      });
    }else{
      /* directMessageTicks already renders the authoritative state */
    }
  }
  function decorateProjectDeliveryStates(){
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task)return;
    const groupId=task.groupId||task.id;
    const workspace=getTaskWorkspace(groupId);
    [...$$('#chatMessagesBox .chatMessageRow')].forEach((row,index)=>{
      const message=workspace.messages?.[index];
      if(!message||message.sender!==me?.u)return;
      const meta=row.querySelector('.taskMessageFooterMeta');
      if(!meta)return;
      meta.querySelector('.chatDeliveryState')?.remove();
      const stored=projectMessageStored(groupId,message,index);
      meta.insertAdjacentHTML('beforeend',deliveryBadge({stored,read:false,label:tr('chatSent')}));
    });
  }

  const reliableBaseRenderGlobalChat=renderGlobalChat;
  renderGlobalChat=function(){
    reliableBaseRenderGlobalChat();
    decorateGlobalDeliveryStates();
  };
  const reliableBaseBindTaskWorkspaceForms=bindTaskWorkspaceForms;
  bindTaskWorkspaceForms=function(){
    reliableBaseBindTaskWorkspaceForms();
    if(page==='taskRoom')decorateProjectDeliveryStates();
  };
})();

;
/* cargoLinkProcurementEasyV2Script */
(function(){
  Object.assign(T.en,{
    procEasyTitle:'Purchase Requests',
    procEasySub:'Only handle requests sent by Manufacturing. Choose the stage below and complete the one action shown on each request.',
    procEasyInventorySeparate:'Inventory is separate from purchasing. Use the Inventory button when you need to check or adjust stock.',
    procEasyNew:'New Requests',procEasyNewSub:'Create the purchase order',
    procEasyDelivery:'Waiting for Delivery',procEasyDeliverySub:'Supplier order placed',
    procEasyFactory:'Waiting for Manufacturing',procEasyFactorySub:'Goods arrived at factory',
    procEasyCompleted:'Completed',procEasyCompletedSub:'Inventory updated',
    procEasySearch:'Search project, material, PO or supplier',
    procEasyCreatePO:'Create Purchase Order',procEasyEditPO:'Edit Order Details',procEasyRecordArrival:'Record Goods Arrival',procEasyViewDetails:'View Details',
    procEasyNoNew:'No new purchase requests.',procEasyNoDelivery:'No orders are waiting for delivery.',procEasyNoFactory:'No goods are waiting for Manufacturing receipt.',procEasyNoCompleted:'No completed purchase requests yet.',
    procEasyRequested:'Requested',procEasyRequiredBy:'Required By',procEasyPO:'PO Number',procEasyETA:'Estimated Arrival',
    procEasyOrderTitle:'Purchase Order Details',procEasyOrderSub:'Enter the supplier and purchase order information. The estimated arrival date will appear on the Procurement and Manufacturing calendars.',
    procEasyArrivalTitle:'Goods Arrival',procEasyArrivalSub:'When the supplier delivers the goods, enter the delivered quantity and upload the Delivery Order.',
    procEasyDetailsTitle:'Purchase Request Details',procEasySaveOrder:'Save Purchase Order & ETA',procEasySaveChanges:'Save Order Changes',procEasyMarkArrived:'Confirm Goods Arrived',
    procEasyWaitingFactory:'Goods arrival has been recorded. No further Procurement action is required. Waiting for Manufacturing to confirm receipt before inventory is updated.',
    procEasyCompletedMessage:'Manufacturing confirmed receipt. The delivered quantity has been added to inventory.',
    procEasyPOFile:'Purchase Order (PO)',procEasyDOFile:'Delivery Order (DO)',procEasyOpenInventory:'Open Inventory',procEasyClose:'Close',
    procEasyUrgent:'Required soon',procEasyOverdue:'Required date passed'
  });
  Object.assign(T.zh,{
    procEasyTitle:'采购申请',
    procEasySub:'这里只处理生产部门提交的采购申请。选择下方阶段，并完成每个申请显示的唯一操作。',
    procEasyInventorySeparate:'库存与采购流程分开。如需查看或调整库存，请使用“库存”按钮。',
    procEasyNew:'新申请',procEasyNewSub:'创建采购订单',
    procEasyDelivery:'等待送货',procEasyDeliverySub:'采购订单已下单',
    procEasyFactory:'等待生产确认',procEasyFactorySub:'货物已到工厂',
    procEasyCompleted:'已完成',procEasyCompletedSub:'库存已更新',
    procEasySearch:'搜索项目、物料、采购订单或供应商',
    procEasyCreatePO:'创建采购订单',procEasyEditPO:'编辑订单资料',procEasyRecordArrival:'记录货物到达',procEasyViewDetails:'查看详情',
    procEasyNoNew:'暂无新的采购申请。',procEasyNoDelivery:'暂无等待送货的订单。',procEasyNoFactory:'暂无等待生产部门确认收货的货物。',procEasyNoCompleted:'暂无已完成的采购申请。',
    procEasyRequested:'申请时间',procEasyRequiredBy:'需求日期',procEasyPO:'采购订单编号',procEasyETA:'预计到货日期',
    procEasyOrderTitle:'采购订单资料',procEasyOrderSub:'填写供应商与采购订单资料。预计到货日期会显示在采购和生产部门日历中。',
    procEasyArrivalTitle:'货物到达',procEasyArrivalSub:'供应商送货后，填写实际到货数量并上传送货单。',
    procEasyDetailsTitle:'采购申请详情',procEasySaveOrder:'保存采购订单与预计到货日期',procEasySaveChanges:'保存订单修改',procEasyMarkArrived:'确认货物已到达',
    procEasyWaitingFactory:'到货已记录。采购部门无需继续操作；等待生产部门确认收货后，库存才会更新。',
    procEasyCompletedMessage:'生产部门已确认收货，实际到货数量已经加入库存。',
    procEasyPOFile:'采购订单（PO）',procEasyDOFile:'送货单（DO）',procEasyOpenInventory:'打开库存',procEasyClose:'关闭',
    procEasyUrgent:'即将需要',procEasyOverdue:'已超过需求日期'
  });

  let procEasyTab=null;
  function procEasyRequests(){
    if(!isProcurementUser())return [];
    return s7v2RequestsForOffice(me?.office).filter(r=>!['AwaitingSubmission','Ready','Cancelled'].includes(String(r.status||'')));
  }
  function procEasyStage(request){
    const s=String(request?.status||'Submitted');
    if(['Submitted','Sourcing'].includes(s))return 'new';
    if(['Ordered','InTransit'].includes(s))return 'delivery';
    if(['Arrived','Delivered'].includes(s))return 'factory';
    if(['Received','Completed'].includes(s))return 'completed';
    return 'new';
  }
  function procEasyGroups(){
    const groups={new:[],delivery:[],factory:[],completed:[]};
    procEasyRequests().forEach(r=>groups[procEasyStage(r)].push(r));
    Object.values(groups).forEach(list=>list.sort((a,b)=>{
      const ad=String(a.requiredBy||'9999-12-31'),bd=String(b.requiredBy||'9999-12-31');
      if(ad!==bd)return ad.localeCompare(bd);
      return String(s7v2RequestTimestamp(b)||'').localeCompare(String(s7v2RequestTimestamp(a)||''));
    }));
    return groups;
  }
  function procEasyIsOverdueDelivery(request){
    const eta=String(request?.procurementUpdate?.eta||request?.procurementUpdate?.deliveryDate||'').slice(0,10);
    return !!eta && eta<localTodayISO();
  }
  function procEasySections(groups){
    const overdue=groups.delivery.filter(procEasyIsOverdueDelivery);
    return {
      action:[...groups.new,...overdue],
      progress:groups.delivery.filter(request=>!procEasyIsOverdueDelivery(request)),
      history:[...groups.factory,...groups.completed],
      overdue
    };
  }
  function procEasyEnsureTab(groups){
    const sections=procEasySections(groups);
    if(['action','progress','history'].includes(procEasyTab))return;
    procEasyTab=sections.action.length?'action':sections.progress.length?'progress':'history';
  }
  function procEasyStatusText(stage){
    return stage==='new'?tr('procEasyNew'):stage==='delivery'?tr('procEasyDelivery'):stage==='factory'?tr('procEasyFactory'):tr('procEasyCompleted');
  }
  function procEasyRequestSearchText(request){
    const task=s7v2ProjectForRequest(request),u=request.procurementUpdate||{};
    return `${request.projectId||''} ${task?.title||''} ${request.requestedBy||''} ${u.orderId||''} ${u.supplierName||''} ${s7v2RequestItems(request).map(i=>i.name||'').join(' ')}`.toLowerCase();
  }
  function procEasyDateUrgency(request){
    const raw=String(request?.requiredBy||'').slice(0,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return '-';
    const [year,month,day]=raw.split('-').map(Number);
    const date=new Date(year,month-1,day);
    const display=L==='zh'
      ? `${year}年${month}月${day}日`
      : date.toLocaleDateString('en-SG',{day:'2-digit',month:'short',year:'numeric'});
    const today=localTodayISO();
    const a=new Date(`${today}T00:00:00`),b=new Date(year,month-1,day),days=Math.round((b-a)/86400000);
    const urgent=raw<today||days<=3;
    return `<b class="${urgent?'procEasyUrgent':''}">${escapeHtml(display)}</b>`;
  }
  function procEasyItemsHTML(request){
    const items=s7v2RequestItems(request);
    return `<div class="procEasyItems">${items.map(item=>`<span class="procEasyItem"><strong>${escapeHtml(item.name||'-')}</strong> · ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}</span>`).join('')}</div>`;
  }
  function procEasyCardHTML(request){
    const stage=procEasyStage(request),task=s7v2ProjectForRequest(request),u=request.procurementUpdate||{};
    const isOverdue=stage==='delivery'&&procEasyIsOverdueDelivery(request);
    let status='',next='',action='';
    if(stage==='new'){
      status=L==='zh'?'待下单':'To Order';
      next=L==='zh'?'下一步：创建采购订单':'Next step: Create Purchase Order';
      action=`<button class="btn mini" type="button" onclick="procEasyOpen('${request.id}','order')">${tr('procEasyCreatePO')}</button>`;
    }else if(stage==='delivery'){
      status=isOverdue?(L==='zh'?'送货逾期':'Delivery Overdue'):(L==='zh'?'等待送货':'Awaiting Delivery');
      next=isOverdue?(L==='zh'?'需要处理：跟进供应商或记录到货':'Action needed: Follow up supplier or record arrival'):(L==='zh'?'供应商送货后记录到货':'Record arrival when the supplier delivers');
      action=`<button class="btn mini procPrimaryAction" type="button" onclick="procEasyOpen('${request.id}','arrival')">${tr('procEasyRecordArrival')}</button><button class="procTextAction" type="button" onclick="procEasyOpen('${request.id}','order')">${tr('procEasyEditPO')}</button>`;
    }else if(stage==='factory'){
      status=L==='zh'?'等待生产部门确认':'Waiting for Factory Confirmation';
      next=L==='zh'?'采购部无需继续操作':'No Procurement action required';
      action=`<button class="btn mini alt" type="button" onclick="procEasyOpen('${request.id}','details')">${tr('procEasyViewDetails')}</button>`;
    }else{
      status=L==='zh'?'货物已收货':'Goods Received';
      next=L==='zh'?'采购流程已完成，库存已更新':'Procurement completed · Inventory updated';
      action=`<button class="btn mini alt" type="button" onclick="procEasyOpen('${request.id}','details')">${tr('procEasyViewDetails')}</button>`;
    }
    const supplier=u.supplierName||'-',po=u.orderId||'-',eta=u.eta||u.deliveryDate||'-';
    let meta='';
    if(stage==='new'){
      meta=`<div class="procSimpleMeta"><span><small>${tr('procEasyRequiredBy')}</small><b>${procEasyDateUrgency(request)||escapeHtml(request.requiredBy||'-')}</b></span><span><small>${tr('requestedBy')}</small><b>${escapeHtml(request.requestedBy||'-')}</b></span></div>`;
    }else if(stage==='delivery'){
      meta=`<div class="procSimpleMeta"><span><small>${tr('supplierName')}</small><b>${escapeHtml(supplier)}</b></span><span><small>${tr('procEasyPO')}</small><b>${escapeHtml(po)}</b></span><span><small>${tr('procEasyETA')}</small><b class="${isOverdue?'procEasyUrgent':''}">${escapeHtml(eta)}</b></span></div>`;
    }else{
      meta=`<div class="procSimpleMeta"><span><small>${tr('supplierName')}</small><b>${escapeHtml(supplier)}</b></span><span><small>${tr('procEasyPO')}</small><b>${escapeHtml(po)}</b></span><span><small>${L==='zh'?'实际到货':'Goods Arrival'}</small><b>${escapeHtml(request.arrivedAt||u.updatedAt||'-')}</b></span></div>`;
    }
    return `<div class="procEasyCard ${stage} ${isOverdue?'overdue':''}" data-proc-search="${escapeHtml(procEasyRequestSearchText(request))}"><div class="procEasyCardTop"><div class="procEasyProject"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b><small>${displayOffice(request.office||'-')}</small></div><span class="procEasyStatus ${stage} ${isOverdue?'overdue':''}">${escapeHtml(status)}</span></div>${procEasyItemsHTML(request)}${meta}<div class="procNextStep ${isOverdue?'urgent':''}"><span>${isOverdue?'⚠️':'→'}</span><b>${escapeHtml(next)}</b></div><div class="procEasyCardActions">${action}</div></div>`;
  }
  function procEasyPageHTML(){
    const groups=procEasyGroups();procEasyEnsureTab(groups);
    const sections=procEasySections(groups);
    const list=sections[procEasyTab]||[];
    const tabs=[
      ['action','⚡',L==='zh'?'需要处理':'Action Required',L==='zh'?'只显示现在需要处理的采购事项':'What needs your attention now'],
      ['progress','🚚',L==='zh'?'进行中的订单':'Orders in Progress',L==='zh'?'已下单，等待供应商送货':'Placed orders awaiting delivery'],
      ['history','🕘',L==='zh'?'记录':'History',L==='zh'?'已完成的采购及收货记录':'Completed purchases and goods-receipt records']
    ];
    const emptyText=procEasyTab==='action'?(L==='zh'?'目前没有需要处理的采购事项。':'Nothing needs Procurement action right now.'):
      procEasyTab==='progress'?(L==='zh'?'目前没有进行中的采购订单。':'No purchase orders are currently in progress.'):
      (L==='zh'?'暂无采购记录。':'No procurement history yet.');
    const sub=L==='zh'?'先处理需要你操作的事项。已下单的订单放在“进行中的订单”，到货后自动进入“记录”。':'Start with what needs your action. Placed orders stay under Orders in Progress, and arrived goods move to History.';
    return `<div class="procEasyHero procActionHero"><div><h2>${tr('procEasyTitle')}</h2><p>${sub}</p></div><button class="btn mini alt procEasyInventoryShortcut" type="button" onclick="renderAdmin('procurementStock')">📦 ${tr('procEasyOpenInventory')}</button></div>
      <div class="procSimpleStats">
        <div class="procSimpleStat"><span>🛒</span><div><b>${groups.new.length}</b><small>${L==='zh'?'待下单':'To Order'}</small></div></div>
        <div class="procSimpleStat"><span>🚚</span><div><b>${groups.delivery.length}</b><small>${L==='zh'?'等待送货':'Awaiting Delivery'}</small></div></div>
        <div class="procSimpleStat ${sections.overdue.length?'danger':''}"><span>⚠️</span><div><b>${sections.overdue.length}</b><small>${L==='zh'?'逾期':'Overdue'}</small></div></div>
      </div>
      <div class="procEasyToolbar"><div class="procEasySearch"><span>🔎</span><input id="procEasySearchInput" placeholder="${tr('procEasySearch')}" oninput="procEasyFilter(this.value)"></div></div>
      <div class="procEasyTabs procThreeTabs">${tabs.map(([key,icon,title,desc])=>`<button type="button" class="procEasyTab ${procEasyTab===key?'active':''}" onclick="procEasySelectTab('${key}')"><span class="procEasyTabMain"><span class="procEasyTabIcon">${icon}</span><span class="procEasyTabText"><b>${title}</b><small>${desc}</small></span></span><span class="procEasyTabCount">${sections[key].length}</span></button>`).join('')}</div>
      <div id="procEasyList" class="procEasyList">${list.length?list.map(procEasyCardHTML).join(''):`<div class="procEasyEmpty"><div class="procEasyEmptyIcon">${procEasyTab==='history'?'🕘':'✅'}</div><b>${emptyText}</b></div>`}</div>`;
  }


  function ensureProcEasyModal(){
    if($('#procEasyModal'))return $('#procEasyModal');
    document.body.insertAdjacentHTML('beforeend',`<div id="procEasyModal" class="modal"><div class="modalCard procEasyModalCard"><div class="modalTop"><div><h2 id="procEasyModalTitle"></h2><p id="procEasyModalSub" class="muted"></p></div><button class="close" type="button" onclick="procEasyClose()">×</button></div><div id="procEasyModalBody"></div></div></div>`);
    return $('#procEasyModal');
  }
  function procEasySummaryHTML(request){
    const task=s7v2ProjectForRequest(request);
    return `<div class="procEasyModalSummary"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b><small>${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')} · ${tr('procEasyRequiredBy')}: ${escapeHtml(request.requiredBy||'-')}<br>${s7v2RequestItems(request).map(i=>`${escapeHtml(i.name||'-')} × ${s7v2RequestedQuantity(i)} ${escapeHtml(i.unit||'')}`).join(' · ')}</small></div>`;
  }
  function procEasyDownloadRow(label,name,data){
    if(!name||!data)return '';
    return `<div class="procEasyDocRow"><span>${escapeHtml(label)}: ${escapeHtml(name)}</span><a class="btn mini alt" href="${data}" download="${encodeURIComponent(name)}">${tr('downloadProcurementDocument')}</a></div>`;
  }
  function procEasyWizardDots(total,current){
    return `<div class="procWizardProgress">${Array.from({length:total},(_,i)=>`<span class="${i===current?'active':i<current?'done':''}">${i+1}</span>`).join('')}</div>`;
  }
  function procEasyOrderBody(request){
    const u=request.procurementUpdate||{},editing=procEasyStage(request)==='delivery';
    return `${procEasySummaryHTML(request)}
      <div class="procWizard" data-proc-wizard="order" data-step="0">
        ${procEasyWizardDots(4,0)}
        <div class="procWizardStep active" data-step="0"><div class="procWizardPrompt"><b>${L==='zh'?'1. 选择供应商':'1. Supplier'}</b><small>${L==='zh'?'输入本次采购的供应商。':'Enter the supplier for this purchase.'}</small></div><div class="group"><label>${tr('supplierName')}</label><input id="procEasySupplier" value="${escapeHtml(u.supplierName||'')}" placeholder="${tr('supplierNamePh')}"></div></div>
        <div class="procWizardStep" data-step="1"><div class="procWizardPrompt"><b>${L==='zh'?'2. 采购订单':'2. Purchase Order'}</b><small>${L==='zh'?'填写采购订单编号和下单日期。':'Enter the PO number and order date.'}</small></div><div class="procEasyFormGrid"><div class="group"><label>${tr('purchaseOrderNumber')}</label><input id="procEasyPoNumber" value="${escapeHtml(u.orderId||'')}" placeholder="PO-2026-001"></div><div class="group"><label>${tr('orderDate')}</label><input id="procEasyOrderDate" type="date" value="${escapeHtml(u.orderDate||'')}"></div></div></div>
        <div class="procWizardStep" data-step="2"><div class="procWizardPrompt"><b>${L==='zh'?'3. 预计到货日期':'3. Estimated Arrival'}</b><small>${L==='zh'?'设置供应商预计送达工厂的日期。':'Set when the supplier is expected to deliver.'}</small></div><div class="group"><label>${tr('estimatedGoodsArrival')}</label><input id="procEasyEta" type="date" value="${escapeHtml(u.eta||u.deliveryDate||'')}"></div></div>
        <div class="procWizardStep" data-step="3"><div class="procWizardPrompt"><b>${L==='zh'?'4. 上传采购订单并确认':'4. Upload PO & Confirm'}</b><small>${L==='zh'?'上传采购订单文件并确认以上资料。':'Upload the Purchase Order document and confirm the details.'}</small></div><div class="group procEasyUpload"><label>${tr('procEasyPOFile')} *</label><div class="filePickerRow"><input id="procEasyPoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="procEasyPoFile"><span>📄 ${tr('procEasyPOFile')}</span></label><div id="procEasyPoFileName" class="pickedFileName">${escapeHtml(u.poDocumentName||'')}</div></div>${procEasyDownloadRow(tr('procEasyPOFile'),u.poDocumentName,u.poDocumentDataUrl)}</div><div class="procWizardReview"><span>${L==='zh'?'保存后，订单会移到“进行中的订单”。':'After saving, this request moves to Orders in Progress.'}</span></div></div>
        <div class="procEasyModalActions procWizardActions"><button class="btn alt" type="button" onclick="procEasyClose()">${tr('procEasyClose')}</button><button id="procWizardBack" class="btn alt hide" type="button" onclick="procEasyWizardMove(-1)">${L==='zh'?'上一步':'Back'}</button><button id="procWizardNext" class="btn" type="button" onclick="procEasyWizardMove(1)">${L==='zh'?'下一步':'Next'}</button><button id="procWizardSave" class="btn hide" type="button" onclick="procEasySaveOrder('${request.id}')">${tr(editing?'procEasySaveChanges':'procEasySaveOrder')}</button></div>
      </div>`;
  }
  function procEasyArrivalBody(request){
    const u=request.procurementUpdate||{};
    return `${procEasySummaryHTML(request)}
      <div class="procWizard" data-proc-wizard="arrival" data-step="0">
        ${procEasyWizardDots(2,0)}
        <div class="procWizardStep active" data-step="0"><div class="procWizardPrompt"><b>${L==='zh'?'1. 确认实际到货数量':'1. Confirm Delivered Quantity'}</b><small>${L==='zh'?'输入供应商实际送达的数量。':'Enter the quantity actually delivered by the supplier.'}</small></div><div class="procEasyQtyList">${s7v2RequestItems(request).map(item=>{const q=s7v2ReceivedQuantity(request,item)||s7v2RequestedQuantity(item);return `<div class="procEasyQtyRow" data-item-id="${escapeHtml(item.id)}"><span><b>${escapeHtml(item.name||'-')}</b><small>${tr('requestQuantity')}: ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}</small></span><input class="procEasyArrivalQty" data-unit="${escapeHtml(item.unit||'')}" type="number" min="0" step="${/ton|tonne|tonnage|mt/i.test(String(item.unit||''))?'0.001':'1'}" value="${q}"></div>`;}).join('')}</div></div>
        <div class="procWizardStep" data-step="1"><div class="procWizardPrompt"><b>${L==='zh'?'2. 上传送货单并确认':'2. Upload Delivery Order & Confirm'}</b><small>${L==='zh'?'上传送货单（DO）。确认到货后，实际到货数量会立即加入库存，并完成采购申请。':'Upload the Delivery Order (DO). Confirming arrival will immediately add the delivered quantity to Inventory and complete the purchase request.'}</small></div><div class="group procEasyUpload"><label>${tr('procEasyDOFile')} *</label><div class="filePickerRow"><input id="procEasyDoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="procEasyDoFile"><span>🚚 ${tr('procEasyDOFile')}</span></label><div id="procEasyDoFileName" class="pickedFileName">${escapeHtml(u.doDocumentName||'')}</div></div>${procEasyDownloadRow(tr('procEasyDOFile'),u.doDocumentName,u.doDocumentDataUrl)}</div><div class="procWizardReview"><span>${L==='zh'?'确认到货后，库存会立即更新，此记录会移到“记录”并显示“已完成”。':'After confirming arrival, Inventory is updated immediately and the purchase moves to History as “Completed”.'}</span></div></div>
        <div class="procEasyModalActions procWizardActions"><button class="btn alt" type="button" onclick="procEasyClose()">${tr('procEasyClose')}</button><button id="procWizardBack" class="btn alt hide" type="button" onclick="procEasyWizardMove(-1)">${L==='zh'?'上一步':'Back'}</button><button id="procWizardNext" class="btn" type="button" onclick="procEasyWizardMove(1)">${L==='zh'?'下一步':'Next'}</button><button id="procWizardSave" class="btn hide" type="button" onclick="procEasyMarkArrived('${request.id}')">${tr('procEasyMarkArrived')}</button></div>
      </div>`;
  }

  function procEasyDetailsBody(request){
    const u=request.procurementUpdate||{},stage=procEasyStage(request),received=s7v2RequestItems(request).map(item=>`${escapeHtml(item.name||'-')} × ${s7v2ReceivedQuantity(request,item)||s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}`).join(' · ');
    return `${procEasySummaryHTML(request)}<div class="procEasyFormGrid"><div class="procEasyModalSummary"><b>${tr('supplierName')}</b><small>${escapeHtml(u.supplierName||'-')}</small></div><div class="procEasyModalSummary"><b>${tr('purchaseOrderNumber')}</b><small>${escapeHtml(u.orderId||'-')}</small></div><div class="procEasyModalSummary"><b>${tr('orderDate')}</b><small>${escapeHtml(u.orderDate||'-')}</small></div><div class="procEasyModalSummary"><b>${tr('estimatedGoodsArrival')}</b><small>${escapeHtml(u.eta||u.deliveryDate||'-')}</small></div></div>${stage==='factory'?`<div class="procEasyFactoryWait">${tr('procEasyWaitingFactory')}</div>`:`<div class="procEasyCompletion">${tr('procEasyCompletedMessage')}<br>${tr('updatedBy')}: ${escapeHtml(request.receivedBy||'-')} · ${escapeHtml(request.receivedAt||'-')}</div>`}<div class="procEasyModalSummary" style="margin-top:12px"><b>${tr('receivedQuantity')}</b><small>${received||'-'}</small></div>${procEasyDownloadRow(tr('procEasyPOFile'),u.poDocumentName,u.poDocumentDataUrl)}${procEasyDownloadRow(tr('procEasyDOFile'),u.doDocumentName,u.doDocumentDataUrl)}<div class="procEasyModalActions"><button class="btn alt" type="button" onclick="procEasyClose()">${tr('procEasyClose')}</button></div>`;
  }

  window.procEasyWizardMove=function(delta){
    const wizard=$('#procEasyModalBody .procWizard');if(!wizard)return;
    const steps=[...wizard.querySelectorAll('.procWizardStep')];
    let current=Math.max(0,Math.min(steps.length-1,Number(wizard.dataset.step||0)));
    if(delta>0){
      const step=steps[current];
      const required=[...step.querySelectorAll('input')].filter(input=>input.type!=='file');
      const empty=required.find(input=>!String(input.value||'').trim());
      if(empty){empty.focus();showRequirementToast(L==='zh'?'请先填写此步骤的资料。':'Complete this step before continuing.');return;}
    }
    current=Math.max(0,Math.min(steps.length-1,current+delta));
    wizard.dataset.step=String(current);
    steps.forEach((step,i)=>step.classList.toggle('active',i===current));
    const dots=[...wizard.querySelectorAll('.procWizardProgress span')];
    dots.forEach((dot,i)=>{dot.classList.toggle('active',i===current);dot.classList.toggle('done',i<current);});
    $('#procWizardBack')?.classList.toggle('hide',current===0);
    $('#procWizardNext')?.classList.toggle('hide',current===steps.length-1);
    $('#procWizardSave')?.classList.toggle('hide',current!==steps.length-1);
    wizard.querySelector('.procWizardStep.active input')?.focus();
  };

  window.procEasySelectTab=function(tab){procEasyTab=tab;renderAdmin('inventory',{preserveScroll:false,animate:false});};
  window.procEasyFilter=function(value){const q=String(value||'').trim().toLowerCase();$$('#procEasyList .procEasyCard').forEach(card=>card.classList.toggle('hide',q&&!String(card.dataset.procSearch||'').includes(q)));};
  window.procEasyOpen=function(id,mode){
    const request=s7v2RequestById(id);if(!request)return;
    const modal=ensureProcEasyModal(),title=$('#procEasyModalTitle'),sub=$('#procEasyModalSub'),body=$('#procEasyModalBody');
    if(mode==='order'){title.textContent=tr('procEasyOrderTitle');sub.textContent=tr('procEasyOrderSub');body.innerHTML=procEasyOrderBody(request);}
    else if(mode==='arrival'){title.textContent=tr('procEasyArrivalTitle');sub.textContent=tr('procEasyArrivalSub');body.innerHTML=procEasyArrivalBody(request);}
    else{title.textContent=tr('procEasyDetailsTitle');sub.textContent=procEasyStatusText(procEasyStage(request));body.innerHTML=procEasyDetailsBody(request);}
    modal.classList.add('show');
    applyDateMinimums(body);
    const po=$('#procEasyPoFile'),dof=$('#procEasyDoFile');
    if(po)po.onchange=()=>{const t=$('#procEasyPoFileName');if(t)t.textContent=po.files?.[0]?.name||'';};
    if(dof)dof.onchange=()=>{const t=$('#procEasyDoFileName');if(t)t.textContent=dof.files?.[0]?.name||'';};
  };
  window.procEasyClose=function(){$('#procEasyModal')?.classList.remove('show');};
  window.procEasySaveOrder=async function(id){
    const request=s7v2RequestById(id);if(!request||!s7v2CanProcessRequest(request))return;
    const previous=request.procurementUpdate||{};
    const po=await s7v2ReadSelectedFile('procEasyPoFile',previous.poDocumentName||'',previous.poDocumentDataUrl||'');
    const update={...previous,orderId:$('#procEasyPoNumber')?.value.trim()||'',supplierName:$('#procEasySupplier')?.value.trim()||'',orderDate:$('#procEasyOrderDate')?.value||'',eta:$('#procEasyEta')?.value||'',deliveryDate:$('#procEasyEta')?.value||'',poDocumentName:po.name,poDocumentDataUrl:po.dataUrl,status:'Ordered',updatedAt:nowStamp(),updatedBy:me.u,items:normalizeLiveArray(previous.items)};
    if(!update.orderId||!update.supplierName||!update.orderDate||!update.eta){showRequirementToast(L==='zh'?'请填写采购订单编号、供应商、下单日期及预计到货日期。':'Enter the PO number, supplier, order date, and estimated arrival date.');return;}
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!update.poDocumentDataUrl){showRequirementToast(tr('poRequired'));return;}
    request.procurementUpdate=update;request.status='Ordered';request.urgent=false;
    const task=s7v2ProjectForRequest(request);
    salesProjectTasks.forEach(entry=>{if(s7v2TaskKey(entry)!==request.groupId)return;entry.procurementUpdate={...update,documentName:update.poDocumentName,documentDataUrl:update.poDocumentDataUrl,itemsReceivedByManufacturing:false,purchaseRequestId:request.id};entry.cargoUpdatedAt=nowStamp();});
    s7v2SyncRequestFile(request,update.poDocumentName,update.poDocumentDataUrl,'Purchase Order','purchaseOrderDocument');
    if(task)s7v2SyncProcurementCalendar(request,task);
    if(task)s7ProjectUpdate(task,{type:'procurementUpdated',orderId:update.orderId,deliveryDate:update.eta,procurementItems:s7v2RequestItems(request).map(item=>({name:item.name,quantity:s7v2RequestedQuantity(item)})),procurementDocumentName:update.poDocumentName});
    save();procEasyClose();procEasyTab='progress';renderAdmin('inventory',{preserveScroll:false,animate:false});showSuccessToast(tr('orderDetailsSaved'));
  };
  window.procEasyMarkArrived=async function(id){
    const request=s7v2RequestById(id);if(!request||!s7v2CanProcessRequest(request)||!['Ordered','InTransit'].includes(String(request.status||'')))return;
    const previous=request.procurementUpdate||{};
    if((!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!previous.poDocumentDataUrl)||!previous.orderId||!previous.eta){showRequirementToast(tr('saveOrderFirst'));return;}
    const delivery=await s7v2ReadSelectedFile('procEasyDoFile',previous.doDocumentName||'',previous.doDocumentDataUrl||'');
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!delivery.dataUrl){showRequirementToast(tr('doRequired'));return;}
    const items=[...$$('.procEasyQtyRow')].map(row=>({itemId:row.dataset.itemId,deliveredQty:s7Number(row.querySelector('.procEasyArrivalQty')?.value)}));
    const invalid=s7v2RequestItems(request).find(item=>(items.find(entry=>entry.itemId===item.id)?.deliveredQty||0)<=0);
    if(invalid){showRequirementToast(`${invalid.name}: ${tr('receivedQuantity')}`);return;}
    const update={...previous,doDocumentName:delivery.name,doDocumentDataUrl:delivery.dataUrl,items,status:'Arrived',updatedAt:nowStamp(),updatedBy:me.u};
    request.procurementUpdate=update;request.status='Arrived';request.urgent=false;request.arrivedAt=nowStamp();request.arrivedBy=me.u;
    const task=s7v2ProjectForRequest(request);
    salesProjectTasks.forEach(entry=>{if(s7v2TaskKey(entry)!==request.groupId)return;entry.procurementUpdate={...update,documentName:update.poDocumentName,documentDataUrl:update.poDocumentDataUrl,itemsReceivedByManufacturing:false,purchaseRequestId:request.id};entry.cargoUpdatedAt=nowStamp();});
    s7v2SyncRequestFile(request,update.doDocumentName,update.doDocumentDataUrl,'Delivery Order','deliveryOrderDocument');
    if(task)s7v2SyncProcurementCalendar(request,task);
    if(task)s7ProjectUpdate(task,{type:'procurementUpdated',orderId:update.orderId,deliveryDate:update.eta,procurementItems:s7v2RequestItems(request).map(item=>({name:item.name,quantity:items.find(entry=>entry.itemId===item.id)?.deliveredQty||0})),procurementDocumentName:update.doDocumentName});
    save();procEasyClose();procEasyTab='history';renderAdmin('inventory',{preserveScroll:false,animate:false});showSuccessToast(tr('goodsMarkedArrived'));
  };

  const procEasyBaseInventoryHTML=inventoryHTML;
  inventoryHTML=function(){if(isProcurementUser())return procEasyPageHTML();return procEasyBaseInventoryHTML();};

  const procEasyBaseRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    const result=procEasyBaseRenderAdmin(p,options);
    if(me&&isProcurementUser()&&p==='inventory'){
      if($('#adminTitle'))$('#adminTitle').textContent=tr('procEasyTitle');
      if($('#adminSub'))$('#adminSub').textContent=tr('procEasySub');
    }
    return result;
  };

  document.addEventListener('click',event=>{
    if(event.target?.id==='procEasyModal')procEasyClose();
  });
})();

;
/* cargoLinkChatAutoScrollFix */
(function(){
  function messageIdentity(message,index){
    if(!message)return String(index??'');
    return String(message.id||message.time||`${message.sender||''}-${index??''}`);
  }

  const pendingScrolls=new Map();
  function scrollChatBottom(selector){
    const existing=pendingScrolls.get(selector);
    if(existing){
      if(existing.raf)cancelAnimationFrame(existing.raf);
      if(existing.timer)clearTimeout(existing.timer);
    }

    // Move immediately so the user does not see the chat sitting above the
    // newest message while the rest of the UI finishes rendering.
    const immediate=document.querySelector(selector);
    if(immediate)immediate.scrollTop=immediate.scrollHeight;

    const state={raf:0,timer:0};
    state.raf=requestAnimationFrame(()=>{
      const box=document.querySelector(selector);
      if(box)box.scrollTop=box.scrollHeight;
      // Small corrective pass for resized reply previews, mention menus,
      // fonts, or other elements that finish laying out after the first frame.
      state.timer=setTimeout(()=>{
        const finalBox=document.querySelector(selector);
        if(finalBox)finalBox.scrollTop=finalBox.scrollHeight;
        pendingScrolls.delete(selector);
      },45);
    });
    pendingScrolls.set(selector,state);
  }

  function globalConversationState(){
    if(!me||!activeDirectChatUser)return null;
    let thread=[];
    let key=String(activeDirectChatUser);
    if(key.startsWith('grp:')){
      const groupId=key.slice(4);
      if(!groupChats?.[groupId])return null;
      thread=getGroupChatThread(groupId);
    }else{
      thread=getDirectChatThread(key);
    }
    const last=thread.length?thread[thread.length-1]:null;
    return {key,count:thread.length,lastId:messageIdentity(last,thread.length-1)};
  }

  function projectConversationState(){
    if(!me||page!=='taskRoom')return null;
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task)return null;
    const key=task.groupId||task.id;
    const workspace=getTaskWorkspace(key);
    const thread=workspace?.messages||[];
    const last=thread.length?thread[thread.length-1]:null;
    return {key:String(key),count:thread.length,lastId:messageIdentity(last,thread.length-1)};
  }

  function hasNewMessage(previous,current){
    if(!current)return false;
    if(!previous||previous.key!==current.key)return true;
    if(current.count>previous.count)return true;
    return current.count===previous.count&&current.lastId!==previous.lastId;
  }

  let lastGlobalState=null;
  const autoScrollBaseRenderGlobalChat=renderGlobalChat;
  renderGlobalChat=function(){
    const previous=lastGlobalState;
    const result=autoScrollBaseRenderGlobalChat.apply(this,arguments);
    const current=globalConversationState();
    if(hasNewMessage(previous,current))scrollChatBottom('#globalChatMessages');
    lastGlobalState=current;
    return result;
  };

  let lastProjectState=null;
  const autoScrollBaseRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    const previous=lastProjectState;
    const result=autoScrollBaseRenderAdmin.call(this,p,options);
    const current=projectConversationState();
    if(current&&hasNewMessage(previous,current)&&!(String(currentTaskSearch||'').trim())){
      scrollChatBottom('#chatMessagesBox');
    }
    lastProjectState=current;
    return result;
  };

  // Run immediately during submit as well. The render hooks above then perform
  // a final correction once the newly created message bubble exists.
  document.addEventListener('submit',event=>{
    if(event.target?.id==='globalChatForm')scrollChatBottom('#globalChatMessages');
    if(event.target?.id==='taskMessageForm')scrollChatBottom('#chatMessagesBox');
  },true);

  // Opening or switching a conversation should land on the latest message.
  document.addEventListener('click',event=>{
    if(event.target.closest('.globalChatContact'))setTimeout(()=>scrollChatBottom('#globalChatMessages'),0);
  },true);
})();

;
/* cargoLinkTelegramPinnedPanel */
(()=>{
  let boundBars=new WeakSet();
  let overlay=null;

  function escapePinnedText(value){
    return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function pinnedRowData(row,type,index){
    const bubble=row?.querySelector('.chatMessageBubble');
    if(!bubble)return null;
    const sender=(bubble.querySelector(':scope > b')?.textContent||'').trim()||'Unknown';
    const excluded=['messageMetaLine','groupMessageActionMenu','directReplyMenu','messageReplyQuote','taskMessageFooter','taskMessageMenu'];
    const textNode=[...bubble.children].find(node=>node.tagName==='DIV'&&!excluded.some(cls=>node.classList.contains(cls)));
    const text=(textNode?.innerText||textNode?.textContent||'').replace(/\s+/g,' ').trim();
    let time='';
    if(type==='group') time=(bubble.querySelector('.messageMetaLine > span:first-child')?.textContent||'').trim();
    else time=(bubble.querySelector('.taskMessageFooterMeta > span:first-child')?.textContent||'').trim();
    const id=type==='group'
      ? (row.dataset.groupMessageId||row.dataset.replyMessageId||`group-pin-${index}`)
      : (row.dataset.messageId||row.dataset.replyMessageId||`task-pin-${index}`);
    return {row,sender,text,time,id,type};
  }
  function collectPinned(type){
    const selector=type==='group'?'#globalChatMessages .chatMessageRow.groupMessagePinned':'#chatMessagesBox .chatMessageRow.taskMessageRowPinned';
    return [...document.querySelectorAll(selector)]
      .map((row,index)=>pinnedRowData(row,type,index))
      .filter(Boolean)
      .reverse();
  }
  function flashPinnedRow(row,type){
    if(!row)return;
    const flashClass=type==='group'?'groupMessageFlash':'taskMessageRowFlash';
    row.scrollIntoView({behavior:'smooth',block:'center'});
    row.classList.remove(flashClass);
    void row.offsetWidth;
    row.classList.add(flashClass);
    setTimeout(()=>row.classList.remove(flashClass),1400);
  }
  function closePinnedPanel(){
    if(overlay){overlay.remove();overlay=null;}
  }
  function openPinnedPanel(type){
    closePinnedPanel();
    const items=collectPinned(type);
    overlay=document.createElement('div');
    overlay.className='telegramPinnedOverlay';
    const title=type==='group'?'Pinned Group Messages / 群聊置顶消息':'Pinned Project Messages / 项目置顶消息';
    const subtitle=`${items.length} pinned message${items.length===1?'':'s'} / ${items.length} 条置顶消息`;
    overlay.innerHTML=`<section class="telegramPinnedPanel" role="dialog" aria-modal="true" aria-label="Pinned Messages"><header class="telegramPinnedHeader"><span class="telegramPinnedHeaderIcon">📌</span><span class="telegramPinnedHeaderText"><b>${escapePinnedText(title)}</b><span>${escapePinnedText(subtitle)}</span></span><button type="button" class="telegramPinnedClose" aria-label="Close">×</button></header><div class="telegramPinnedList">${items.length?items.map((item,index)=>`<button type="button" class="telegramPinnedItem" data-pin-index="${index}"><span class="telegramPinnedRail"></span><span class="telegramPinnedItemBody"><span class="telegramPinnedItemSender">${escapePinnedText(item.sender)}</span><span class="telegramPinnedItemText">${escapePinnedText(item.text||'—')}</span></span><span class="telegramPinnedItemTime">${escapePinnedText(item.time)}</span></button>`).join(''):`<div class="telegramPinnedEmpty">No pinned messages / 暂无置顶消息</div>`}</div><div class="telegramPinnedHint">Click a pinned message to jump to it · 点击置顶消息即可跳转</div></section>`;
    document.body.appendChild(overlay);
    overlay.querySelector('.telegramPinnedClose')?.addEventListener('click',closePinnedPanel);
    overlay.addEventListener('click',event=>{if(event.target===overlay)closePinnedPanel();});
    overlay.querySelectorAll('.telegramPinnedItem').forEach(button=>button.addEventListener('click',()=>{
      const item=items[Number(button.dataset.pinIndex)];
      closePinnedPanel();
      setTimeout(()=>flashPinnedRow(item?.row,type),30);
    }));
  }
  function bindPinnedBar(bar,type){
    if(!bar||boundBars.has(bar))return;
    boundBars.add(bar);
    bar.title='Click: jump to pinned message · Double-click: view all pinned messages';
    bar.addEventListener('dblclick',event=>{
      event.preventDefault();
      event.stopPropagation();
      openPinnedPanel(type);
    });
  }
  function scanPinnedBars(){
    document.querySelectorAll('.groupPinnedBar').forEach(bar=>bindPinnedBar(bar,'group'));
    document.querySelectorAll('.taskPinnedBar').forEach(bar=>bindPinnedBar(bar,'task'));
  }
  const observer=new MutationObserver(scanPinnedBars);
  observer.observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&overlay)closePinnedPanel();});
  scanPinnedBars();
})();

;
/* cargoLinkICloudExplorerScript */
(()=>{
  let icloudSelectedWorkspaceItemId=null;
  let icloudExplorerView='grid';

  function icloudCurrentContext(){
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task)return {task:null,workspace:null,item:null};
    const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(task.groupId):null;
    const item=workspace?.files?.find(file=>file.id===icloudSelectedWorkspaceItemId)||null;
    return {task,workspace,item};
  }
  function icloudFileEmoji(item){
    if(!item)return '📄';
    if(item.itemType==='folder')return '📁';
    const text=`${item.name||''} ${item.kind||''}`.toLowerCase();
    if(/\.(png|jpe?g|gif|webp|bmp|svg)\b|image\//.test(text))return '🖼️';
    if(/\.pdf\b|application\/pdf/.test(text))return '📕';
    if(/\.(xls|xlsx|csv)\b|spreadsheet|excel/.test(text))return '📊';
    if(/\.(ppt|pptx)\b|presentation|powerpoint/.test(text))return '📽️';
    if(/\.(doc|docx|txt|rtf)\b|word|text\//.test(text))return '📄';
    if(/\.(zip|rar|7z)\b|archive|compressed/.test(text))return '🗜️';
    return '📄';
  }
  function icloudItemDataUrl(item,task){
    if(!item||item.itemType==='folder')return '';
    try{
      if(typeof workspaceLinkedFileDataUrl==='function')return workspaceLinkedFileDataUrl(item,task)||item.dataUrl||'';
    }catch(e){}
    return item.dataUrl||'';
  }
  async function icloudDownloadItem(item){
    const {task}=icloudCurrentContext();
    const url=await CargoCloud.openFile(icloudItemDataUrl(item,task));
    if(!url)return;
    const a=document.createElement('a');
    a.href=url;
    a.download=item.name||'file';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  function icloudClosePreview(){document.querySelector('.icloudPreviewBackdrop')?.remove()}
  async function icloudPreviewItem(item){
    const {task}=icloudCurrentContext();
    if(!item)return;
    if(item.itemType==='folder'){
      openWorkspaceFolder(item.id);
      return;
    }
    const url=await CargoCloud.openFile(icloudItemDataUrl(item,task));
    if(!url)return;
    const text=`${item.name||''} ${item.kind||''}`.toLowerCase();
    const image=/\.(png|jpe?g|gif|webp|bmp|svg)\b|image\//.test(text);
    const pdf=/\.pdf\b|application\/pdf/.test(text);
    const browserText=/\.(txt|csv|json|html|htm|xml)\b|text\//.test(text);
    if(!image&&!pdf&&!browserText){
      icloudDownloadItem(item);
      return;
    }
    icloudClosePreview();
    const backdrop=document.createElement('div');
    backdrop.className='icloudPreviewBackdrop';
    backdrop.innerHTML=`<div class="icloudPreviewWindow" role="dialog" aria-modal="true"><div class="icloudPreviewHeader"><span>${icloudFileEmoji(item)}</span><b>${escapeHtml(item.name||'File')}</b><button class="icloudToolBtn" type="button" data-icloud-download>⬇ ${L==='zh'?'下载':'Download'}</button><button class="icloudToolBtn" type="button" data-icloud-close>✕</button></div><div class="icloudPreviewBody">${image?`<img src="${url}" alt="${escapeHtml(item.name||'File')}">`:`<iframe src="${url}" title="${escapeHtml(item.name||'File')}"></iframe>`}</div></div>`;
    backdrop.addEventListener('click',event=>{if(event.target===backdrop)icloudClosePreview()});
    backdrop.querySelector('[data-icloud-close]')?.addEventListener('click',icloudClosePreview);
    backdrop.querySelector('[data-icloud-download]')?.addEventListener('click',()=>icloudDownloadItem(item));
    document.body.appendChild(backdrop);
  }
  function icloudOpenSelected(){
    const {item}=icloudCurrentContext();
    if(item)icloudPreviewItem(item);
  }
  function icloudDeleteSelected(){
    const {item}=icloudCurrentContext();
    if(!item)return;
    if(typeof deleteWorkspaceItem==='function')deleteWorkspaceItem(item.id);
    icloudSelectedWorkspaceItemId=null;
  }
  function icloudDownloadSelected(){
    const {item}=icloudCurrentContext();
    if(item&&item.itemType!=='folder')icloudDownloadItem(item);
  }
  function icloudToolbarHtml(item){
    const viewButtons=`<button class="icloudToolBtn ${icloudExplorerView==='grid'?'active':''}" type="button" data-icloud-view="grid" title="${L==='zh'?'图标视图':'Icon view'}">▦</button><button class="icloudToolBtn ${icloudExplorerView==='list'?'active':''}" type="button" data-icloud-view="list" title="${L==='zh'?'列表视图':'List view'}">☰</button>`;
    if(!item)return `<div class="icloudPaneTools">${viewButtons}</div>`;
    const openText=item.itemType==='folder'?(L==='zh'?'打开':'Open'):(L==='zh'?'预览':'Open');
    const download=item.itemType==='folder'?'':`<button class="icloudToolBtn" type="button" data-icloud-action="download">⬇ ${L==='zh'?'下载':'Download'}</button>`;
    return `<div class="icloudPaneTools"><span class="icloudSelectionName">${escapeHtml(item.name||'')}</span><button class="icloudToolBtn" type="button" data-icloud-action="open">↗ ${openText}</button>${download}<button class="icloudToolBtn" type="button" data-icloud-action="delete">⌫ ${L==='zh'?'删除':'Delete'}</button>${viewButtons}</div>`;
  }
  function icloudRefreshToolbar(){
    const shell=document.querySelector('.explorerShell.explorerSimple');
    if(!shell)return;
    const header=shell.querySelector('.explorerPaneHeader');
    if(!header)return;
    header.querySelector('.icloudPaneTools')?.remove();
    const {item}=icloudCurrentContext();
    header.insertAdjacentHTML('beforeend',icloudToolbarHtml(item));
    header.querySelector('[data-icloud-action="open"]')?.addEventListener('click',icloudOpenSelected);
    header.querySelector('[data-icloud-action="download"]')?.addEventListener('click',icloudDownloadSelected);
    header.querySelector('[data-icloud-action="delete"]')?.addEventListener('click',icloudDeleteSelected);
    header.querySelectorAll('[data-icloud-view]').forEach(btn=>btn.addEventListener('click',()=>{
      icloudExplorerView=btn.dataset.icloudView==='list'?'list':'grid';
      icloudApplyView();
      icloudRefreshToolbar();
    }));
  }
  function icloudApplyView(){
    const shell=document.querySelector('.explorerShell.explorerSimple');
    if(!shell)return;
    shell.classList.toggle('icloudGridView',icloudExplorerView==='grid');
    shell.classList.toggle('icloudListView',icloudExplorerView==='list');
  }
  function icloudSelectItem(itemId,row){
    icloudSelectedWorkspaceItemId=itemId;
    document.querySelectorAll('.explorerShell.explorerSimple .workspaceFileRow').forEach(el=>el.classList.toggle('icloudSelected',el===row));
    icloudRefreshToolbar();
  }
  function icloudDecorateRows(shell){
    const {task,workspace}=icloudCurrentContext();
    if(!task||!workspace)return;
    const visibleIds=new Set();
    shell.querySelectorAll('.workspaceFileRow').forEach(row=>{
      const dragAttr=row.getAttribute('ondragstart')||'';
      const match=dragAttr.match(/startWorkspaceDrag\(event,'([^']+)'\)/);
      const itemId=match?.[1];
      if(!itemId)return;
      row.dataset.icloudItemId=itemId;
      visibleIds.add(itemId);
      const item=workspace.files.find(file=>file.id===itemId);
      if(!item)return;
      if(item.itemType==='folder')row.removeAttribute('onclick');
      const icon=row.querySelector('.fileIcon');
      if(icon){
        const url=icloudItemDataUrl(item,task);
        const text=`${item.name||''} ${item.kind||''}`.toLowerCase();
        const image=item.itemType!=='folder'&&url&&(/\.(png|jpe?g|gif|webp|bmp|svg)\b|image\//.test(text));
        if(image)CargoCloud.thumbnail(icon,url);else icon.textContent=icloudFileEmoji(item);
      }
      row.classList.toggle('icloudSelected',itemId===icloudSelectedWorkspaceItemId);
      row.addEventListener('click',event=>{
        if(event.target.closest('button,a'))return;
        event.stopPropagation();
        icloudSelectItem(itemId,row);
      });
      row.addEventListener('dblclick',event=>{
        if(event.target.closest('button,a'))return;
        event.preventDefault();
        event.stopPropagation();
        icloudSelectedWorkspaceItemId=itemId;
        icloudPreviewItem(item);
      });
      if(item.itemType==='folder'){
        row.addEventListener('dragenter',()=>row.classList.add('icloudDropTarget'));
        row.addEventListener('dragleave',event=>{if(!row.contains(event.relatedTarget))row.classList.remove('icloudDropTarget')});
        row.addEventListener('drop',()=>row.classList.remove('icloudDropTarget'));
      }
    });
    if(icloudSelectedWorkspaceItemId&&!visibleIds.has(icloudSelectedWorkspaceItemId))icloudSelectedWorkspaceItemId=null;
  }
  function enhanceICloudExplorer(){
    const shell=document.querySelector('.explorerShell.explorerSimple');
    if(!shell)return;
    if(shell.dataset.icloudEnhanced==='1'){
      icloudApplyView();
      return;
    }
    shell.dataset.icloudEnhanced='1';
    const hint=shell.querySelector('.explorerKeyboardHint');
    if(hint)hint.textContent=L==='zh'?'单击选择 · 双击打开 · 拖动项目到文件夹 · 将电脑文件拖入此处上传':'Click to select · Double-click to open · Drag items into folders · Drop files here to upload';
    const dropZone=shell.querySelector('.explorerDropZone');
    dropZone?.addEventListener('click',event=>{
      if(event.target===dropZone||event.target.classList.contains('fileTable')){
        icloudSelectedWorkspaceItemId=null;
        shell.querySelectorAll('.workspaceFileRow').forEach(el=>el.classList.remove('icloudSelected'));
        icloudRefreshToolbar();
      }
    });
    icloudDecorateRows(shell);
    icloudApplyView();
    icloudRefreshToolbar();
  }

  window.icloudOpenSelected=icloudOpenSelected;
  window.icloudClosePreview=icloudClosePreview;

  if(typeof renderAdmin==='function'){
    const originalRenderAdmin=renderAdmin;
    renderAdmin=function(...args){
      const result=originalRenderAdmin.apply(this,args);
      setTimeout(enhanceICloudExplorer,0);
      return result;
    };
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&document.querySelector('.icloudPreviewBackdrop'))icloudClosePreview();
    if((event.key==='Enter'||event.key===' ')&&icloudSelectedWorkspaceItemId&&document.activeElement?.tagName!=='INPUT'&&document.activeElement?.tagName!=='TEXTAREA'){
      if(event.key==='Enter')icloudOpenSelected();
    }
  });
  setTimeout(enhanceICloudExplorer,0);
})();

;
/* cargoLinkInventoryQuantityRules */
(()=>{
  const qtyRuleMessage=()=>L==='zh'
    ? '件数必须使用整数。只有吨位（ton / tonne / tonnage）物料可以输入小数。'
    : 'Piece quantities must be whole numbers. Decimals are only allowed for tonnage items.';
  const unitChangeMessage=()=>L==='zh'
    ? '此物料现有库存含小数。请先将库存调整为整数后，才可把单位改为非吨位单位。'
    : 'This item currently has decimal stock. Adjust it to a whole number before changing the unit to a non-tonnage unit.';

  window.clQuantityIsTonnage=function(unit){
    const u=String(unit||'').trim().toLowerCase().replace(/[._-]+/g,' ').replace(/\s+/g,' ');
    if(!u)return false;
    return /^(t|mt|ton|tons|tonne|tonnes|tonnage|metric ton|metric tons|metric tonne|metric tonnes)$/.test(u)
      || /\btonnage\b/.test(u)
      || /\bmetric\s+ton(ne)?s?\b/.test(u);
  };
  window.clQuantityIsWhole=function(value){
    const n=Number(value);
    return Number.isFinite(n)&&Math.abs(n-Math.round(n))<1e-9;
  };
  window.clQuantityValidForUnit=function(value,unit){
    const n=Number(value);
    return Number.isFinite(n)&&(clQuantityIsTonnage(unit)||clQuantityIsWhole(n));
  };
  function showQtyRule(){showRequirementToast(qtyRuleMessage());}
  function requestItemById(id){
    for(const req of (window.s7MaterialRequests||[])){
      const list=typeof s7v2RequestItems==='function'?s7v2RequestItems(req):(req.items||[]);
      const found=(list||[]).find(item=>String(item.id||item.inventoryItemId||'')===String(id||''));
      if(found)return found;
    }
    return null;
  }
  function inventoryUnitById(id){return typeof s7InventoryItem==='function'?(s7InventoryItem(id)?.unit||''):'';}
  function unitFromReadOnly(form){
    const box=form?.querySelector('.clInvReadOnly');
    const txt=String(box?.textContent||'').trim();
    const m=txt.match(/[-+]?\d[\d,.]*\s+(.+)$/);
    return m?m[1].trim():'';
  }
  function unitForInput(input){
    if(!input)return '';
    if(input.id==='clInvOpening'||input.id==='clInvReorder')return document.querySelector('#clInvUnit')?.value||'';
    if(input.id==='clInvAdjustQty')return unitFromReadOnly(input.closest('form'));
    if(input.classList.contains('s7RequirementQty')){
      const select=input.closest('.s7RequirementRow')?.querySelector('.s7RequirementItem');
      return inventoryUnitById(select?.value);
    }
    if(input.id==='s7UsageQuantity')return inventoryUnitById(document.querySelector('#s7UsageItem')?.value);
    if(input.classList.contains('procEasyArrivalQty')||input.classList.contains('s7v5ArrivalQty')||input.classList.contains('s7v2DeliveredQty')){
      const row=input.closest('[data-item-id]');
      const reqItem=requestItemById(row?.dataset?.itemId);
      if(reqItem?.unit)return reqItem.unit;
      const small=row?.querySelector('small')?.textContent||'';
      const m=small.match(/\d(?:[\d,.]*)\s+([^\s]+)\s*$/);
      return m?m[1]:'';
    }
    return '';
  }
  function applyRuleToInput(input,positiveOnly=false){
    if(!input)return;
    const unit=unitForInput(input);
    const ton=clQuantityIsTonnage(unit);
    input.step=ton?'0.001':'1';
    input.setAttribute('inputmode',ton?'decimal':'numeric');
    if(positiveOnly)input.min=ton?'0.001':'1';
    input.dataset.quantityUnit=unit||'';
    input.title=ton
      ? (L==='zh'?'吨位数量可输入小数。':'Tonnage quantities may use decimals.')
      : (L==='zh'?'此单位只允许整数数量。':'This unit only allows whole-number quantities.');
  }
  function applyAllQuantityRules(root=document){
    const unitInput=root.querySelector?.('#clInvUnit');
    if(unitInput){
      applyRuleToInput(root.querySelector('#clInvOpening'),false);
      applyRuleToInput(root.querySelector('#clInvReorder'),false);
      if(!unitInput.dataset.qtyRuleBound){
        unitInput.dataset.qtyRuleBound='1';
        unitInput.addEventListener('input',()=>{applyRuleToInput(document.querySelector('#clInvOpening'));applyRuleToInput(document.querySelector('#clInvReorder'));});
        unitInput.addEventListener('change',()=>{applyRuleToInput(document.querySelector('#clInvOpening'));applyRuleToInput(document.querySelector('#clInvReorder'));});
      }
    }
    applyRuleToInput(root.querySelector?.('#clInvAdjustQty'));
    root.querySelectorAll?.('.s7RequirementRow').forEach(row=>{
      const input=row.querySelector('.s7RequirementQty'),select=row.querySelector('.s7RequirementItem');
      applyRuleToInput(input,true);
      if(select&&!select.dataset.qtyRuleBound){select.dataset.qtyRuleBound='1';select.addEventListener('change',()=>applyRuleToInput(input,true));}
    });
    const usage=root.querySelector?.('#s7UsageQuantity');
    if(usage){
      applyRuleToInput(usage,true);
      const select=root.querySelector('#s7UsageItem');
      if(select&&!select.dataset.qtyRuleBound){select.dataset.qtyRuleBound='1';select.addEventListener('change',()=>applyRuleToInput(usage,true));}
    }
    root.querySelectorAll?.('.procEasyArrivalQty,.s7v5ArrivalQty,.s7v2DeliveredQty').forEach(input=>applyRuleToInput(input,true));
  }
  function validateInput(input,unit){
    if(!input||input.value==='')return true;
    if(!clQuantityValidForUnit(input.value,unit)){showQtyRule();input.focus();return false;}
    return true;
  }
  function validateForm(form){
    if(!form)return true;
    if(form.id==='clInvItemForm'){
      const unit=form.querySelector('#clInvUnit')?.value||'';
      if(!validateInput(form.querySelector('#clInvOpening'),unit))return false;
      if(!validateInput(form.querySelector('#clInvReorder'),unit))return false;
      if(!clQuantityIsTonnage(unit)){
        const code=form.querySelector('#clInvCode')?.value.trim()||'';
        const office=form.querySelector('#clInvOffice')?.value||'';
        const existing=(window.s7InventoryItems||[]).find(item=>String(item.code||'').toLowerCase()===code.toLowerCase()&&(!office||String(item.office||'')===String(office)));
        if(existing&&(!clQuantityIsWhole(existing.totalStock||0)||!clQuantityIsWhole(existing.reservedStock||0))){showRequirementToast(unitChangeMessage());return false;}
      }
    }
    if(form.id==='clInvAdjustForm'){
      const input=form.querySelector('#clInvAdjustQty');if(!validateInput(input,unitForInput(input)))return false;
    }
    if(form.id==='s7RequirementsForm'){
      for(const row of form.querySelectorAll('.s7RequirementRow')){
        const input=row.querySelector('.s7RequirementQty'),unit=inventoryUnitById(row.querySelector('.s7RequirementItem')?.value);
        if(!validateInput(input,unit))return false;
      }
    }
    if(form.id==='s7UsageForm'){
      const input=form.querySelector('#s7UsageQuantity');if(!validateInput(input,inventoryUnitById(form.querySelector('#s7UsageItem')?.value)))return false;
    }
    return true;
  }

  document.addEventListener('submit',event=>{
    if(!validateForm(event.target)){event.preventDefault();event.stopImmediatePropagation();}
  },true);

  const oldConfirm=window.s7ConfirmMaterialRequirements;
  if(typeof oldConfirm==='function')window.s7ConfirmMaterialRequirements=function(taskId){
    const form=document.querySelector('#s7RequirementsForm');if(form&&!validateForm(form))return;return oldConfirm.apply(this,arguments);
  };
  const oldUsage=window.s7RecordUsage;
  if(typeof oldUsage==='function')window.s7RecordUsage=function(taskId){
    const form=document.querySelector('#s7UsageForm');if(form&&!validateForm(form))return;return oldUsage.apply(this,arguments);
  };
  const oldArrived=window.procEasyMarkArrived;
  if(typeof oldArrived==='function')window.procEasyMarkArrived=async function(id){
    for(const input of document.querySelectorAll('.procEasyArrivalQty')){
      if(!validateInput(input,unitForInput(input)))return;
    }
    return await oldArrived.apply(this,arguments);
  };

  const observer=new MutationObserver(()=>requestAnimationFrame(()=>applyAllQuantityRules(document)));
  observer.observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('change',event=>{
    if(event.target?.matches?.('.s7RequirementItem,#s7UsageItem,#clInvUnit'))requestAnimationFrame(()=>applyAllQuantityRules(document));
  });
  requestAnimationFrame(()=>applyAllQuantityRules(document));
})();

;
/* cargoLinkModernProjectReportV3 */
/* Modern, easier-to-read CargoLink project PDF report. */
(function(){
  function modernProjectReportPages(task,data){
    const PAGE_W=1240, PAGE_H=1754, M=70, CONTENT_W=PAGE_W-M*2, FOOTER_Y=1680;
    const pages=[];
    let canvas=null,ctx=null,y=0;
    const font='"Segoe UI","Microsoft YaHei","PingFang SC",Arial,sans-serif';
    const C={ink:'#172033',muted:'#66768a',line:'#d9e2ec',pale:'#f6f8fb',navy:'#14253d',blue:'#2563eb',blue2:'#dbeafe',teal:'#0f766e',green:'#16875c',greenBg:'#dcfce7',amber:'#b76a00',amberBg:'#fff3d6',red:'#b42318',redBg:'#fee4e2',white:'#ffffff',slate:'#eef3f8'};
    const zh=typeof L!=='undefined'&&L==='zh';
    const label=(en,cn)=>zh?cn:en;
    const text=v=>String(v??'').trim()||'-';
    const narray=v=>Array.isArray(v)?v:[];
    const rounded=(x,t,w,h,r=14)=>{const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,t);ctx.arcTo(x+w,t,x+w,t+h,rr);ctx.arcTo(x+w,t+h,x,t+h,rr);ctx.arcTo(x,t+h,x,t,rr);ctx.arcTo(x,t,x+w,t,rr);ctx.closePath();};
    const wrap=(value,maxWidth,fontSpec)=>{
      ctx.font=fontSpec;
      const lines=[];
      String(value??'-').replace(/\r/g,'').split('\n').forEach((para,pi)=>{
        if(!para){lines.push('');return;}
        const spaced=/\s/.test(para), units=spaced?para.split(/\s+/):Array.from(para);
        let line='';
        units.forEach(unit=>{
          const join=spaced&&line?' ':''; const candidate=line+join+unit;
          if(line&&ctx.measureText(candidate).width>maxWidth){lines.push(line);line=unit;}else line=candidate;
          if(ctx.measureText(line).width>maxWidth){let part='';Array.from(line).forEach(ch=>{const c=part+ch;if(part&&ctx.measureText(c).width>maxWidth){lines.push(part);part=ch;}else part=c;});line=part;}
        });
        if(line)lines.push(line);
        if(pi<String(value??'-').replace(/\r/g,'').split('\n').length-1)lines.push('');
      });
      return lines.length?lines:['-'];
    };
    const currentStage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'Inquiry');
    const stageName=()=>{try{return typeof tr==='function'&&typeof taskCargoStageKey==='function'?tr(taskCargoStageKey(currentStage)):currentStage;}catch{return currentStage;}};
    const progress=()=>{try{return Math.max(0,Math.min(100,Number(cargoProgressPercent(task))||0));}catch{return 0;}};
    const groupKey=typeof taskGroupKey==='function'?taskGroupKey(task):(task.groupId||task.id);
    const logistics=typeof currentLogisticsUpdate==='function'?(currentLogisticsUpdate(task)||{}):{};
    const pickup=typeof currentPickupUpdate==='function'?(currentPickupUpdate(task)||{}):{};
    const finalDelivery=typeof currentFinalDeliveryUpdate==='function'?(currentFinalDeliveryUpdate(task)||{}):{};
    const procurement=typeof currentProcurementUpdate==='function'?(currentProcurementUpdate(task)||{}):{};
    const purchaseRequest=typeof s7v2RequestForTask==='function'?s7v2RequestForTask(task):(typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null);
    const procurementUpdate=purchaseRequest?.procurementUpdate||{};
    const projectItems=Array.isArray(task.items)&&task.items.length?task.items:narray(data.items);
    const drivers=typeof normalizePickupDrivers==='function'?normalizePickupDrivers(pickup):[];
    const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(groupKey):{files:[],messages:[]};
    const generated=new Date().toLocaleString(zh?'zh-CN':'en-SG',{hour12:false});

    function pageHeader(){
      ctx.fillStyle=C.white;ctx.fillRect(0,0,PAGE_W,PAGE_H);
      ctx.fillStyle=C.navy;ctx.fillRect(0,0,PAGE_W,12);
      ctx.fillStyle=C.navy;rounded(M,32,46,46,12);ctx.fill();
      ctx.fillStyle=C.white;ctx.font=`900 17px ${font}`;ctx.textAlign='center';ctx.fillText('CL',M+23,62);ctx.textAlign='left';
      ctx.fillStyle=C.ink;ctx.font=`850 23px ${font}`;ctx.fillText('CargoLink',M+62,53);
      ctx.fillStyle=C.muted;ctx.font=`500 12px ${font}`;ctx.fillText(label('Project Operations & Shipment Report','项目运营与运输报告'),M+62,72);
      ctx.textAlign='right';ctx.fillStyle=C.ink;ctx.font=`800 14px ${font}`;ctx.fillText(text(task.projectId),PAGE_W-M,50);
      ctx.fillStyle=C.muted;ctx.font=`600 11px ${font}`;ctx.fillText(label('CONFIDENTIAL · INTERNAL USE','机密 · 内部使用'),PAGE_W-M,70);ctx.textAlign='left';
      ctx.strokeStyle=C.line;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(M,96);ctx.lineTo(PAGE_W-M,96);ctx.stroke();
      y=122;
    }
    function startPage(){canvas=document.createElement('canvas');canvas.width=PAGE_W;canvas.height=PAGE_H;ctx=canvas.getContext('2d');pages.push({canvas,ctx});pageHeader();}
    function ensure(h){if(!canvas)startPage();if(y+h>FOOTER_Y-22)startPage();}
    function divider(space=18){ensure(space+1);ctx.strokeStyle=C.line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(M,y);ctx.lineTo(PAGE_W-M,y);ctx.stroke();y+=space;}
    function section(title,subtitle=''){
      ensure(subtitle?82:62);
      ctx.fillStyle=C.ink;ctx.font=`850 23px ${font}`;ctx.fillText(title,M,y+28);
      if(subtitle){ctx.fillStyle=C.muted;ctx.font=`500 13px ${font}`;wrap(subtitle,CONTENT_W-210,`500 13px ${font}`).slice(0,2).forEach((ln,i)=>ctx.fillText(ln,M,y+50+i*18));}
      ctx.fillStyle=C.blue;rounded(PAGE_W-M-78,y+8,78,28,14);ctx.fill();ctx.fillStyle=C.white;ctx.font=`800 11px ${font}`;ctx.textAlign='center';ctx.fillText(label('SECTION','章节'),PAGE_W-M-39,y+27);ctx.textAlign='left';
      y+=subtitle?72:52;ctx.strokeStyle=C.line;ctx.beginPath();ctx.moveTo(M,y);ctx.lineTo(PAGE_W-M,y);ctx.stroke();y+=16;
    }
    function statusPalette(value){
      const s=String(value||'').toLowerCase();
      if(/deliver|complete|received|done|approved/.test(s))return [C.green,C.greenBg];
      if(/overdue|reject|cancel|out of stock|failed/.test(s))return [C.red,C.redBg];
      if(/pending|waiting|procurement|pickup|custom/.test(s))return [C.amber,C.amberBg];
      return [C.blue,C.blue2];
    }
    function pill(value,x,top,maxW=220){
      const v=text(value);ctx.font=`800 12px ${font}`;const w=Math.min(maxW,Math.max(74,ctx.measureText(v).width+28));const [fg,bg]=statusPalette(v);ctx.fillStyle=bg;rounded(x,top,w,30,15);ctx.fill();ctx.fillStyle=fg;ctx.textAlign='center';ctx.fillText(v,x+w/2,top+20);ctx.textAlign='left';return w;
    }
    function hero(){
      ensure(252);
      const h=212;const grad=ctx.createLinearGradient(M,y,PAGE_W-M,y+h);grad.addColorStop(0,C.navy);grad.addColorStop(.64,'#1d466d');grad.addColorStop(1,C.teal);ctx.fillStyle=grad;rounded(M,y,CONTENT_W,h,24);ctx.fill();
      ctx.fillStyle='#cfe0f5';ctx.font=`750 12px ${font}`;ctx.fillText(label('PROJECT REPORT','项目报告'),M+28,y+31);
      ctx.fillStyle=C.white;ctx.font=`900 34px ${font}`;const titleLines=wrap(text(task.title),CONTENT_W-390,`900 34px ${font}`).slice(0,2);titleLines.forEach((ln,i)=>ctx.fillText(ln,M+28,y+72+i*40));
      ctx.fillStyle='#d8e6f4';ctx.font=`600 14px ${font}`;ctx.fillText(`${label('Project ID','项目编号')}: ${text(task.projectId)}`,M+28,y+158);
      const rightX=PAGE_W-M-318;ctx.fillStyle='rgba(255,255,255,.12)';rounded(rightX,y+24,286,164,20);ctx.fill();
      ctx.fillStyle='#cfe0f5';ctx.font=`700 11px ${font}`;ctx.fillText(label('CURRENT STAGE','当前阶段'),rightX+20,y+49);ctx.fillStyle=C.white;ctx.font=`850 19px ${font}`;wrap(stageName(),246,`850 19px ${font}`).slice(0,2).forEach((ln,i)=>ctx.fillText(ln,rightX+20,y+77+i*25));
      ctx.fillStyle='#cfe0f5';ctx.font=`700 11px ${font}`;ctx.fillText(label('OVERALL PROGRESS','整体进度'),rightX+20,y+126);
      ctx.fillStyle='rgba(255,255,255,.18)';rounded(rightX+20,y+141,246,10,5);ctx.fill();ctx.fillStyle='#7dd3fc';rounded(rightX+20,y+141,246*(progress()/100),10,5);ctx.fill();ctx.fillStyle=C.white;ctx.font=`850 14px ${font}`;ctx.textAlign='right';ctx.fillText(`${progress()}%`,rightX+266,y+177);ctx.textAlign='left';
      y+=h+24;
    }
    function metricCards(items){
      const gap=12,w=(CONTENT_W-gap*(items.length-1))/items.length;ensure(92);
      items.forEach((m,i)=>{const x=M+i*(w+gap);ctx.fillStyle=C.white;ctx.strokeStyle=C.line;ctx.lineWidth=1.2;rounded(x,y,w,74,12);ctx.fill();ctx.stroke();ctx.fillStyle=C.muted;ctx.font=`700 10.5px ${font}`;ctx.fillText(String(m[0]).toUpperCase(),x+13,y+21);ctx.fillStyle=C.ink;ctx.font=`800 15px ${font}`;wrap(text(m[1]),w-26,`800 15px ${font}`).slice(0,2).forEach((ln,j)=>ctx.fillText(ln,x+13,y+47+j*18));});y+=92;
    }
    function kvGrid(fields,columns=2){
      const gap=14,w=(CONTENT_W-gap*(columns-1))/columns;
      for(let i=0;i<fields.length;i+=columns){
        const row=fields.slice(i,i+columns);const layouts=row.map(f=>{const ls=wrap(text(f.value),w-28,`700 15px ${font}`);return {ls,h:42+Math.max(1,ls.length)*21+10};});const h=Math.max(...layouts.map(a=>a.h));ensure(h+10);
        row.forEach((f,j)=>{const x=M+j*(w+gap);ctx.fillStyle=C.pale;rounded(x,y,w,h,10);ctx.fill();ctx.fillStyle=C.muted;ctx.font=`700 10.5px ${font}`;ctx.fillText(String(f.label||'').toUpperCase(),x+14,y+20);ctx.fillStyle=C.ink;ctx.font=`700 15px ${font}`;let yy=y+48;layouts[j].ls.forEach(ln=>{ctx.fillText(ln||' ',x+14,yy);yy+=21;});});y+=h+10;
      }
    }
    function paragraph(value){const lines=wrap(text(value),CONTENT_W-34,`500 15px ${font}`);const h=26+lines.length*22;ensure(h+10);ctx.fillStyle=C.pale;rounded(M,y,CONTENT_W,h,10);ctx.fill();ctx.fillStyle=C.ink;ctx.font=`500 15px ${font}`;let yy=y+27;lines.forEach(ln=>{ctx.fillText(ln||' ',M+17,yy);yy+=22;});y+=h+10;}
    function progressLine(labelText,pct){
      ensure(56);const p=Math.max(0,Math.min(100,Number(pct)||0));ctx.fillStyle=C.ink;ctx.font=`700 14px ${font}`;ctx.fillText(labelText,M,y+18);ctx.textAlign='right';ctx.fillStyle=C.blue;ctx.font=`800 14px ${font}`;ctx.fillText(`${p}%`,PAGE_W-M,y+18);ctx.textAlign='left';ctx.fillStyle=C.slate;rounded(M,y+30,CONTENT_W,10,5);ctx.fill();ctx.fillStyle=p>=100?C.green:C.blue;rounded(M,y+30,CONTENT_W*(p/100),10,5);ctx.fill();y+=58;
    }
    function workflow(){
      const stages=[['Inquiry','询价'],['Procurement','采购'],['Manufacturing','生产'],['Vessel and Container Booking','订舱'],['Ready for Pickup','待提货'],['In Transit','运输中'],['Customs Clearance','清关'],['Delivered','已交付']];
      const values=stages.map(s=>s[0]);let idx=values.indexOf(currentStage);if(idx<0)idx=0;
      ensure(142);const left=M+16,right=PAGE_W-M-16, usable=right-left, step=usable/(stages.length-1);const lineY=y+40;
      ctx.strokeStyle=C.line;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(left,lineY);ctx.lineTo(right,lineY);ctx.stroke();
      if(idx>0){ctx.strokeStyle=C.blue;ctx.beginPath();ctx.moveTo(left,lineY);ctx.lineTo(left+step*idx,lineY);ctx.stroke();}
      stages.forEach((s,i)=>{const x=left+step*i;ctx.fillStyle=i<idx?C.green:(i===idx?C.blue:C.white);ctx.strokeStyle=i<=idx?(i<idx?C.green:C.blue):C.line;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,lineY,11,0,Math.PI*2);ctx.fill();ctx.stroke();if(i<=idx){ctx.fillStyle=C.white;ctx.font=`900 10px ${font}`;ctx.textAlign='center';ctx.fillText(i<idx?'✓':'•',x,lineY+4);}const name=label(s[0],s[1]);ctx.fillStyle=i===idx?C.ink:C.muted;ctx.font=`${i===idx?'800':'600'} 10px ${font}`;const ls=wrap(name,115,`${i===idx?'800':'600'} 10px ${font}`).slice(0,2);ls.forEach((ln,j)=>ctx.fillText(ln,x,lineY+34+j*14));ctx.textAlign='left';});y+=126;
    }
    function table(columns,rows,widths,options={}){
      if(!rows.length){paragraph(label('No information available.','暂无资料。'));return;}
      const total=widths.reduce((a,b)=>a+b,0), colW=widths.map(w=>CONTENT_W*w/total), headerH=40;
      const drawHeader=()=>{ensure(headerH+48);ctx.fillStyle=C.navy;rounded(M,y,CONTENT_W,headerH,8);ctx.fill();let x=M;columns.forEach((c,i)=>{ctx.fillStyle=C.white;ctx.font=`750 10.5px ${font}`;wrap(String(c).toUpperCase(),colW[i]-16,`750 10.5px ${font}`).slice(0,2).forEach((ln,j)=>ctx.fillText(ln,x+8,y+24+j*13));x+=colW[i];});y+=headerH;};
      drawHeader();
      rows.forEach((row,rowIndex)=>{
        const lineSets=row.map((cell,i)=>wrap(text(cell),colW[i]-16,`500 12.5px ${font}`));
        const h=Math.max(38,...lineSets.map(ls=>16+ls.length*18));
        if(y+h>FOOTER_Y-30){startPage();drawHeader();}
        ctx.fillStyle=rowIndex%2?C.pale:C.white;ctx.fillRect(M,y,CONTENT_W,h);ctx.strokeStyle=C.line;ctx.lineWidth=.9;ctx.strokeRect(M,y,CONTENT_W,h);
        let x=M;row.forEach((cell,i)=>{if(i){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+h);ctx.stroke();}ctx.fillStyle=C.ink;ctx.font=`500 12.5px ${font}`;let yy=y+20;lineSets[i].forEach(ln=>{ctx.fillText(ln||' ',x+8,yy);yy+=18;});x+=colW[i];});y+=h;
      });y+=14;
    }
    function callout(titleText,bodyText,type='info'){
      const palette=type==='good'?[C.green,C.greenBg]:type==='warn'?[C.amber,C.amberBg]:[C.blue,C.blue2];const lines=wrap(bodyText,CONTENT_W-56,`550 13px ${font}`);const h=44+lines.length*19;ensure(h+10);ctx.fillStyle=palette[1];rounded(M,y,CONTENT_W,h,10);ctx.fill();ctx.fillStyle=palette[0];rounded(M+14,y+15,6,h-30,3);ctx.fill();ctx.fillStyle=C.ink;ctx.font=`800 13px ${font}`;ctx.fillText(titleText,M+32,y+24);ctx.fillStyle=C.muted;ctx.font=`550 13px ${font}`;let yy=y+46;lines.forEach(ln=>{ctx.fillText(ln,M+32,yy);yy+=19;});y+=h+10;
    }

    // Page 1 — Executive summary
    startPage();hero();
    metricCards([
      [label('Deadline','截止日期'),task.deadline],
      [label('ETD','预计离港'),logistics.proformaEtd||data.etd],
      [label('ETA','预计到达'),finalDelivery.eta||data.eta],
      [label('Office','办公室'),typeof displayOfficeList==='function'?displayOfficeList(task.assignedOffice||task.targetOffices||'-'):task.assignedOffice]
    ]);
    section(label('Executive Summary','执行摘要'),label('Key information required to understand the project at a glance.','快速了解项目所需的关键信息。'));
    kvGrid([
      {label:label('Client Company','客户公司'),value:data.clientCompany},
      {label:label('Client Contact','客户联系人'),value:data.clientName},
      {label:label('Delivery Route','交付路线'),value:[finalDelivery.destinationCountry||data.destinationCountry||task.destinationCountry,finalDelivery.destinationPort||data.destinationPort].filter(Boolean).join(' · ')||'-'},
      {label:label('Project Status','项目状态'),value:task.status},
      {label:label('Created By','创建人'),value:task.createdBy},
      {label:label('Generated','生成时间'),value:generated}
    ]);
    section(label('Workflow Progress','流程进度'));workflow();
    section(label('Project Description','项目说明'));paragraph(task.details||'-');

    // Page 2 — Items / procurement / manufacturing
    startPage();section(label('Project Items','项目物料'),label('Production quantity, tonnage and current manufacturing progress.','生产数量、吨位及当前生产进度。'));
    table([label('No.','序号'),label('Item','物料'),label('Qty','数量'),label('Tonnage','吨位'),label('Progress','进度'),label('Estimated Completion','预计完成')],projectItems.map((item,i)=>[i+1,item.name,item.quantity,item.tonnage,`${typeof itemProgressPercent==='function'?itemProgressPercent(item):(item.progress||0)}%`,item.estimatedCompletion||data.estimatedCompletion||'-']),[.07,.29,.12,.12,.12,.28]);
    section(label('Procurement & Goods Receipt','采购与收货'));
    const receiptStatus=purchaseRequest?.status==='Received'?label('Goods Received · Inventory Updated','货物已收货 · 库存已更新'):label('Awaiting Procurement goods receipt','等待采购确认到货');
    kvGrid([
      {label:label('Request Status','申请状态'),value:purchaseRequest?.status||procurement.status||'-'},
      {label:label('PO Number','采购订单编号'),value:procurementUpdate.poNumber||procurementUpdate.orderId||procurement.orderId||'-'},
      {label:label('Supplier','供应商'),value:procurementUpdate.supplierName||procurement.supplierName||'-'},
      {label:label('Estimated Arrival','预计到货'),value:procurementUpdate.eta||procurement.deliveryDate||'-'},
      {label:label('Purchase Order','采购订单文件'),value:procurementUpdate.poDocumentName||procurement.documentName||'-'},
      {label:label('Delivery Order','送货单文件'),value:procurementUpdate.doDocumentName||'-'}
    ]);
    callout(label('Goods Receipt Status','收货状态'),receiptStatus,purchaseRequest?.status==='Received'?'good':'warn');
    const procItems=narray(purchaseRequest?.items).length?narray(purchaseRequest.items):(typeof normalizeProcurementOrderItems==='function'?normalizeProcurementOrderItems(procurement):[]);
    table([label('Material','物料'),label('Requested','申请数量'),label('Received','收到数量'),label('Unit','单位')],procItems.map(item=>[item.name,item.requestedQty??item.requiredQty??item.quantity,item.receivedQty??item.procuredQty??'-',item.unit||'-']),[.43,.20,.20,.17]);
    section(label('Manufacturing Progress','生产进度'));
    projectItems.forEach(item=>progressLine(text(item.name),typeof itemProgressPercent==='function'?itemProgressPercent(item):(item.progress||0)));
    table([label('Item','项目'),label('Completed Qty','完成数量'),label('Completed Tonnage','完成吨位'),label('Estimated Completion','预计完成')],projectItems.map(item=>[item.name,item.completedQuantity??'-',item.completedTonnage??'-',item.estimatedCompletion||'-']),[.38,.18,.20,.24]);
    const materialUsage=[];(Array.isArray(salesProjectTasks)?salesProjectTasks:[]).filter(entry=>(entry.groupId||entry.id)===groupKey).forEach(entry=>narray(entry.materialUsageRecords).forEach(record=>materialUsage.push(record)));
    section(label('Materials Consumed','已使用物料'));
    table([label('Date','日期'),label('Manufactured Item','生产项目'),label('Material','使用物料'),label('Quantity','数量'),label('By','记录人')],materialUsage.map(r=>[r.time,r.manufacturedItem||'-',`${r.itemCode||''} ${r.itemName||''}`.trim(),`${r.quantity||0} ${r.unit||''}`,r.by||'-']),[.18,.24,.29,.14,.15]);

    // Page 3 — Logistics / drivers / assignments / files
    startPage();section(label('Logistics & Shipment','物流与运输'),label('Booking, pickup and final delivery information.','订舱、提货及最终交付资料。'));
    kvGrid([
      {label:label('Vessel Name','船名'),value:logistics.vesselName||data.vesselName},
      {label:label('Booking Number','订舱编号'),value:logistics.billOfLadingNumber||logistics.bookingNumber||data.vesselBookingNumber},
      {label:label('Shipping Company','船运公司'),value:logistics.shippingCompany||logistics.shippingLine||data.shippingCompany},
      {label:label('Pickup Date','提货日期'),value:pickup.pickupDate||'-'},
      {label:label('ETD','预计离港时间'),value:logistics.proformaEtd||data.etd||'-'},
      {label:label('ETA','预计到达日期'),value:finalDelivery.eta||data.eta||'-'},
      {label:label('Destination','目的地'),value:[finalDelivery.destinationCountry||data.destinationCountry,finalDelivery.destinationPort||data.destinationPort].filter(Boolean).join(', ')||'-'},
      {label:label('Shipping Order','订舱单（SO）'),value:logistics.shippingOrderName||'-'},
      {label:label('Bill of Lading','提单'),value:finalDelivery.billOfLadingName||'-'}
    ]);
    section(label('Driver & Container Details','司机与集装箱资料'));
    table([label('Driver','司机'),label('Phone','电话'),label('Vehicle Plate','车牌'),label('Container','集装箱'),label('Seal','封条')],drivers.map(d=>[d.driverName,d.driverPhoneNumber,d.licensePlateNumber,d.containerNumber,d.sealNumber]),[.22,.20,.20,.21,.17]);
    section(label('Task Assignments','任务分配'));
    const assignments=typeof projectReportAssignments==='function'?projectReportAssignments(task):[];
    table([label('Type','类型'),label('Department','部门'),label('Assignee','负责人'),label('Office','办公室'),label('Status','状态')],assignments.map(a=>[a.kind,typeof displayDept==='function'?displayDept(a.department):a.department,a.assignee,a.office,a.status]),[.18,.22,.22,.18,.20]);
    section(label('Project Documents','项目文件'));
    const files=narray(workspace.files).filter(item=>item.itemType==='file');
    table([label('Document','文件名称'),label('Folder','文件夹'),label('Type','类型'),label('Uploaded By','上传者'),label('Uploaded At','上传时间')],files.map(f=>[f.name,typeof projectReportFolderPath==='function'?projectReportFolderPath(workspace,f.parentId||'root'):'-',f.kind||'-',f.by||'-',f.time||'-']),[.30,.20,.14,.16,.20]);

    // Update log always starts on a clean page for readability.
    startPage();section(label('Project Update Log','项目更新记录'),label('Latest recorded operational updates, listed from newest to oldest.','最新运营更新记录，按最新至最早排列。'));
    const updates=typeof cargoUpdateEntries==='function'?cargoUpdateEntries(task):[];
    table([label('Date / Time','日期 / 时间'),label('Update','更新事项'),label('Updated By','更新人'),label('Details','详情')],updates.map(entry=>[entry.time||'-',typeof cargoUpdateTitle==='function'?cargoUpdateTitle(entry):entry.type,entry.by||'-',typeof projectReportPlainText==='function'?projectReportPlainText(cargoUpdateMeta(entry)):entry.stage||'-']),[.19,.21,.16,.44]);

    // Optional chat history remains a separate appendix.
    const includeChat=!!document.querySelector('#reportIncludeChatLog')?.checked;
    if(includeChat){
      startPage();section(label('Appendix · Project Chat History','附录 · 项目聊天记录'),label('The latest version of each message is shown. Edited and pinned messages are labelled.','显示每条消息的最新版本；已编辑及已置顶消息会标注。'));
      const messages=narray(workspace.messages);
      table([label('Date / Time','日期 / 时间'),label('Sender','发送人'),label('Message','消息内容'),label('Status','状态')],messages.map(m=>{const s=[];if(m.editedAt||m.editedTime)s.push(label('Edited','已编辑'));if(m.pinned)s.push(label('Pinned','已置顶'));return [m.time||'-',m.sender||'-',m.text||'-',s.join(' · ')||label('Original','原始消息')];}),[.19,.17,.49,.15]);
    }

    pages.forEach((p,index)=>{
      const c=p.ctx;c.strokeStyle=C.line;c.lineWidth=1;c.beginPath();c.moveTo(M,1690);c.lineTo(PAGE_W-M,1690);c.stroke();c.fillStyle=C.muted;c.font=`550 11.5px ${font}`;c.textAlign='left';c.fillText(`CargoLink · ${text(task.projectId)}`,M,1718);c.textAlign='center';c.fillText(label('Project Operations & Shipment Report','项目运营与运输报告'),PAGE_W/2,1718);c.textAlign='right';c.fillText(label(`Page ${index+1} of ${pages.length}`,`第 ${index+1} 页，共 ${pages.length} 页`),PAGE_W-M,1718);c.textAlign='left';
    });
    return pages;
  }
  window.keyInfoPdfCreatePages=modernProjectReportPages;
  try{keyInfoPdfCreatePages=modernProjectReportPages;}catch(error){}
})();

;
/* cargoLinkProcurementDirectReceiptV1 */
/* Procurement goods arrival is the final receipt confirmation.
   Procurement confirms physical arrival + DO -> Inventory updates immediately -> Manufacturing is notified. */
(function(){
  if(typeof T!=='undefined'){
    T.en.procEasyWaitingFactory='Goods have been received by Procurement and added to Inventory.';
    T.zh.procEasyWaitingFactory='采购部门已确认收货，货物已加入库存。';
    T.en.procEasyCompletedMessage='Goods received by Procurement. Inventory has been updated and Manufacturing has been notified.';
    T.zh.procEasyCompletedMessage='采购部门已确认收货，库存已更新，并已通知生产部门。';
    T.en.goodsMarkedArrived='Goods received. Inventory updated and Manufacturing notified.';
    T.zh.goodsMarkedArrived='货物已收货，库存已更新，并已通知生产部门。';
    T.en.goodsArrivalSaved='Goods received. Inventory updated immediately.';
    T.zh.goodsArrivalSaved='货物已收货，库存已立即更新。';
    T.en.goodsNotAddedYet='';
    T.zh.goodsNotAddedYet='';
    T.en.procurementGuideSub='Create the purchase order, then confirm goods arrival when the supplier delivers. Inventory updates immediately on arrival confirmation.';
    T.zh.procurementGuideSub='创建采购订单；供应商送货后确认到货。确认后库存会立即更新。';
    T.en.procurementStepReceipt='Goods Received';
    T.zh.procurementStepReceipt='货物已收货';
    T.en.procurementStepReceiptSub='Procurement confirmation completes receiving and updates Inventory automatically.';
    T.zh.procurementStepReceiptSub='采购部门确认到货后即完成收货，并自动更新库存。';
    T.en.purchaseCompleted='Goods received. Inventory has been updated.';
    T.zh.purchaseCompleted='货物已收货，库存已更新。';
  }

  function clProcIsTonnageUnit(unit){
    const u=String(unit||'').trim().toLowerCase().replace(/\s+/g,' ');
    return /^(t|mt|ton|tons|tonne|tonnes|tonnage|metric ton|metric tons|metric tonne|metric tonnes)$/.test(u) || /\btonnage\b/.test(u) || /\btonnes?\b/.test(u) || /\btons?\b/.test(u);
  }
  function clProcArrivalRows(request){
    const rows=[...document.querySelectorAll('.procEasyQtyRow')];
    const values=[];
    for(const row of rows){
      const input=row.querySelector('.procEasyArrivalQty');
      const unit=String(input?.dataset?.unit||'').trim();
      const qty=Number(input?.value);
      if(!Number.isFinite(qty)||qty<=0){
        input?.focus();
        if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'实际到货数量必须大于 0。':'Delivered quantity must be greater than 0.');
        return null;
      }
      if(!clProcIsTonnageUnit(unit)&&!Number.isInteger(qty)){
        input?.focus();
        if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'件数必须使用整数；只有吨位物料可以输入小数。':'Piece quantities must be whole numbers. Decimals are only allowed for tonnage items.');
        return null;
      }
      values.push({itemId:row.dataset.itemId,deliveredQty:typeof s7Round==='function'?s7Round(qty):qty});
    }
    if(!values.length&&request){
      return (typeof s7v2RequestItems==='function'?s7v2RequestItems(request):[]).map(item=>({itemId:item.id,deliveredQty:typeof s7v2RequestedQuantity==='function'?s7v2RequestedQuantity(item):Number(item.requestedQty||item.quantity||0)}));
    }
    return values;
  }

  function clProcPostReceiptToInventory(request,actor){
    if(!request)return false;
    const stamp=typeof nowStamp==='function'?nowStamp():new Date().toISOString();
    const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
    const update=request.procurementUpdate||{};
    const alreadyPosted=!!(request.inventoryPostedAt||request.inventoryPreviouslyUpdated);

    if(!alreadyPosted){
      (typeof s7v2RequestItems==='function'?s7v2RequestItems(request):[]).forEach(reqItem=>{
        const qty=typeof s7v2ReceivedQuantity==='function'?s7v2ReceivedQuantity(request,reqItem):Number(reqItem.receivedQty||reqItem.requestedQty||0);
        if(!(qty>0))return;
        let inventory=(typeof s7InventoryItem==='function'?s7InventoryItem(reqItem.inventoryItemId):null);
        if(!inventory&&typeof s7InventoryForOffice==='function'){
          inventory=s7InventoryForOffice(request.office).find(item=>String(item.name||'').trim().toLowerCase()===String(reqItem.name||'').trim().toLowerCase());
        }
        if(!inventory){
          inventory={
            id:`INV-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
            code:typeof s7v2AutoInventoryCode==='function'?s7v2AutoInventoryCode(request.office):`INV-${Date.now()}`,
            name:reqItem.name,
            unit:reqItem.unit||'pcs',
            office:request.office,
            totalStock:0,
            reservedStock:0,
            reorderLevel:0,
            createdAt:stamp,
            createdBy:actor||'Procurement'
          };
          s7InventoryItems.push(inventory);
        }
        inventory.totalStock=typeof s7Round==='function'?s7Round(Number(inventory.totalStock||0)+qty):Number(inventory.totalStock||0)+qty;
        inventory.updatedAt=stamp;
        inventory.updatedBy=actor||'Procurement';
        reqItem.inventoryItemId=inventory.id;
        reqItem.receivedQty=qty;
        if(typeof s7AddMovement==='function')s7AddMovement(inventory,{
          type:typeof tr==='function'?tr('purchaseReceipt'):'Procurement Receipt',
          totalDelta:qty,
          task,
          remarks:`${request.projectId||'-'} · ${update.orderId||request.id}`,
          by:actor||'Procurement'
        });
      });
    }

    request.status='Received';
    request.urgent=false;
    request.arrivedAt=request.arrivedAt||stamp;
    request.arrivedBy=request.arrivedBy||actor||'Procurement';
    request.receivedAt=stamp;
    request.receivedBy=actor||request.arrivedBy||'Procurement';
    request.receivedByProcurement=true;
    request.receivedByManufacturing=true; // retained only for compatibility with older CargoLink workflow checks
    request.inventoryPostedAt=request.inventoryPostedAt||stamp;
    request.inventoryPostedBy=request.inventoryPostedBy||actor||'Procurement';

    if(typeof salesProjectTasks!=='undefined')salesProjectTasks.forEach(entry=>{
      if(typeof s7v2TaskKey==='function'&&s7v2TaskKey(entry)!==request.groupId)return;
      entry.procurementUpdate={
        ...(entry.procurementUpdate||{}),
        ...update,
        itemsReceivedByManufacturing:true,
        itemsReceivedBy:request.receivedBy,
        itemsReceivedAt:request.receivedAt,
        goodsReceiptConfirmedByProcurement:true,
        goodsReceiptConfirmedBy:request.receivedBy,
        goodsReceiptConfirmedAt:request.receivedAt,
        purchaseRequestId:request.id
      };
      entry.cargoUpdatedAt=request.receivedAt;
    });
    if(typeof procurementTasks!=='undefined')procurementTasks.forEach(entry=>{
      if((entry.linkedSalesGroupId||entry.linkedSalesTaskId)===request.groupId && (typeof s7Office!=='function'||s7Office(entry.office)===s7Office(request.office)))entry.status='Completed';
    });
    if(typeof calItems!=='undefined')calItems=calItems.filter(item=>!(item.source==='procurementDelivery'&&item.purchaseRequestId===request.id));
    if(task&&typeof s7ProjectUpdate==='function')s7ProjectUpdate(task,{
      type:'procurementItemsReceived',
      stage:'Manufacturing',
      deliveryDate:update.eta||update.deliveryDate||'',
      procurementItems:(typeof s7v2RequestItems==='function'?s7v2RequestItems(request):[]).map(item=>({name:item.name,quantity:item.receivedQty||(typeof s7v2RequestedQuantity==='function'?s7v2RequestedQuantity(item):item.requestedQty||0)})),
      receivedByDepartment:'Procurement'
    });
    return true;
  }

  // Final action: Procurement confirms the physical delivery and CargoLink posts it to stock immediately.
  window.procEasyMarkArrived=async function(id){
    const request=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
    if(!request||!(typeof s7v2CanProcessRequest==='function'?s7v2CanProcessRequest(request):true)||!['Ordered','InTransit'].includes(String(request.status||'')))return;
    const previous=request.procurementUpdate||{};
    if((!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!previous.poDocumentDataUrl)||!previous.orderId||!previous.eta){
      if(typeof showRequirementToast==='function')showRequirementToast(typeof tr==='function'?tr('saveOrderFirst'):'Save the purchase order first.');
      return;
    }
    const items=clProcArrivalRows(request);if(!items)return;
    const delivery=typeof s7v2ReadSelectedFile==='function'?await s7v2ReadSelectedFile('procEasyDoFile',previous.doDocumentName||'',previous.doDocumentDataUrl||''):{name:'',dataUrl:''};
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!delivery.dataUrl){if(typeof showRequirementToast==='function')showRequirementToast(typeof tr==='function'?tr('doRequired'):'Upload the Delivery Order first.');return;}

    const stamp=typeof nowStamp==='function'?nowStamp():new Date().toISOString();
    const update={...previous,doDocumentName:delivery.name,doDocumentDataUrl:delivery.dataUrl,items,status:'Received',updatedAt:stamp,updatedBy:(typeof me!=='undefined'&&me?.u)||'Procurement'};
    request.procurementUpdate=update;
    request.arrivedAt=stamp;
    request.arrivedBy=(typeof me!=='undefined'&&me?.u)||'Procurement';

    if(typeof s7v2SyncRequestFile==='function')s7v2SyncRequestFile(request,update.doDocumentName,update.doDocumentDataUrl,'Delivery Order','deliveryOrderDocument');
    clProcPostReceiptToInventory(request,request.arrivedBy);
    const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
    if(task&&typeof s7v2SyncProcurementCalendar==='function')s7v2SyncProcurementCalendar(request,task);
    if(typeof save==='function')save();
    if(typeof procEasyClose==='function')procEasyClose();
    try{procEasyTab='history';}catch(error){}
    if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
    if(typeof showSuccessToast==='function')showSuccessToast((typeof L!=='undefined'&&L==='zh')?'货物已收货，库存已更新，并已通知生产部门。':'Goods received. Inventory updated and Manufacturing notified.');
  };

  // Manufacturing no longer has a second "Received" action.
  try{s7v2ToBeReceivedHTML=function(){return '';};}catch(error){}
  try{s7v2ArrivedRequests=function(){return [];};}catch(error){}
  try{procurementReceiptRequired=function(task){return false;};}catch(error){}

  // Add a clearable notification for Manufacturing when Procurement posts goods to Inventory.
  if(typeof systemNotifications==='function'){
    const clProcBaseSystemNotifications=systemNotifications;
    systemNotifications=function(){
      const items=clProcBaseSystemNotifications();
      if(typeof isManufacturingUser!=='function'||!isManufacturingUser()||typeof s7v2RequestsForOffice!=='function')return items;
      const dismissed=typeof s7v2DismissedSet==='function'?s7v2DismissedSet():new Set();
      s7v2RequestsForOffice(me?.office).filter(r=>r.status==='Received'&&r.receivedByProcurement).slice(0,8).forEach(request=>{
        const key=`procurement-received|${request.id}|${request.receivedAt||request.arrivedAt||''}`;
        if(dismissed.has(key))return;
        const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
        items.push({
          icon:'📦',
          title:(typeof L!=='undefined'&&L==='zh')?`${request.projectId||'-'} · 采购物料已到货`:`${request.projectId||'-'} · Materials available in Inventory`,
          meta:(typeof L!=='undefined'&&L==='zh')?'采购部门已确认到货并更新库存，可供生产使用。':`Procurement confirmed goods arrival and updated Inventory${task?.title?` · ${task.title}`:''}.`,
          clearable:true,
          clearHandler:`s7v2DismissNotification('${key}')`,
          _dismissKey:key
        });
      });
      return items;
    };
  }

  // Convert any requests that were already sitting at the old "Arrived / waiting for Manufacturing" stage.
  try{
    if(typeof s7v2Requests==='function'){
      let migrated=false;
      s7v2Requests().filter(r=>r.status==='Arrived'&&!r.receivedByManufacturing).forEach(request=>{
        if(clProcPostReceiptToInventory(request,request.arrivedBy||'Procurement'))migrated=true;
      });
      if(migrated&&typeof save==='function')save();
    }
  }catch(error){console.error('CargoLink procurement receipt migration failed:',error);}
})();

;
/* cargoLinkCloudWorkingSet */
(()=>{
  const safeSet=(k,value)=>clStore.setItem(k,cloudCache.encode(value));
  saveLocalState=function(){
    try{
      safeSet('clUsers',users);
      safeSet('clReqs',reqs);
      safeSet('cargoJobs',jobs);
      try{clStore.removeItem('clJobs');}catch(_error){}
      safeSet('clCalendarItems',calItems);
      safeSet('clManufacturingTasks',manufacturingTasks);
      safeSet('clProcurementTasks',procurementTasks);
      safeSet('clLogisticsTasks',logisticsTasks);
      safeSet('clSalesProjectTasks',salesProjectTasks);
      safeSet('clLogisticsMilestoneNotifications',logisticsMilestoneNotifications);
      safeSet('clClearedLogisticsMilestoneNotifications',clearedLogisticsMilestoneNotifications);
      safeSet('clTaskWorkspaces',taskWorkspaces);
      safeSet('clDirectChats',directChats);
      safeSet('clDirectChatReadState',directChatReadState);
      safeSet('clGroupChats',groupChats);
      safeSet('clGroupChatReadState',groupChatReadState);
      safeSet('clClearedDueSoonNotifications',clearedDueSoonNotifications);
      safeSet('clClearedConfirmedManufacturingNotifications',clearedConfirmedManufacturingNotifications);
      safeSet('clClearedAssignedManufacturingNotifications',clearedAssignedManufacturingNotifications);
      safeSet('clClearedPickupReadyNotifications',clearedPickupReadyNotifications);
      safeSet('clRecentActivityLog',recentActivityLog);
      if(typeof s7InventoryItems!=='undefined')safeSet('clInventoryItems',s7InventoryItems);
      if(typeof s7MaterialRequests!=='undefined')safeSet('clMaterialRequests',s7MaterialRequests);
      if(typeof s7InventoryMovements!=='undefined')safeSet('clInventoryMovements',s7InventoryMovements);
      if(typeof s7v2ProductionPlans!=='undefined')safeSet('clProductionMaterialPlans',s7v2ProductionPlans);
      if(typeof s7v2NotificationDismissals!=='undefined')safeSet('clNotificationDismissals',s7v2NotificationDismissals);
      return {ok:true,error:null};
    }catch(error){
      console.error('CargoLink save failed:',error);
      try{
        const msg=(typeof L!=='undefined'&&L==='zh')
          ?'无法准备最新更改，请重试。':'Could not prepare the latest change. Please try again.';
        setTimeout(()=>typeof showRequirementToast==='function'&&showRequirementToast(msg),0);
      }catch(_error){}
      return {ok:false,error};
    }
  };

})();

;
/* cargoLinkReportBrandLogoPreload */
/* Reuse the same original CargoLink logo that appears on the login page and sidebar. */
(function(){
  try{
    const value=getComputedStyle(document.documentElement).getPropertyValue('--cargo-link-brand-icon');
    const match=String(value).match(/data:image\/png;base64,[A-Za-z0-9+/=]+/);
    if(!match)return;
    const img=new Image();
    window.cargoLinkReportLogo=img;
    img.src=match[0];
    window.cargoLinkReportLogoReady=img.decode?img.decode().catch(()=>{}):Promise.resolve();
  }catch(error){console.warn('CargoLink PDF logo could not preload',error);}
})();

;
/* cargoLinkSimpleReportV3 */
(()=>{
  if(window.__cargoLinkSimpleReportV3)return;
  window.__cargoLinkSimpleReportV3=true;

  function simpleProjectReportPages(task,data){
    const PAGE_W=1240,PAGE_H=1754,M=68,FOOT=1684,W=PAGE_W-M*2;
    // Export at ~375 DPI (3100 x 4385 px per A4 page): much sharper than the
    // previous 150 DPI/JPEG report, especially for Chinese text and tables.
    // Keep all layout calculations in their original logical coordinates.
    const REPORT_RENDER_SCALE=2.5;
    const pages=[];let canvas,ctx,y;
    const font='"Segoe UI","Microsoft YaHei","PingFang SC",Arial,sans-serif';
    /* Shared Midnight Glass palette, carried into the generated PDF. */
    const C={ink:'#f3efff',muted:'#b6accf',line:'#3d3558',soft:'#251e3d',navy:'#16122b',blue:'#b49aff',sky:'#31264f',green:'#9be6cd',greenBg:'#173d39',amber:'#ffd494',amberBg:'#463723',red:'#ffb6c8',redBg:'#49253a',white:'#ffffff',page:'#100d20',pageAlt:'#16112c',panel:'#211a37',lavender:'#a989ff'};
    const zh=typeof L!=='undefined'&&L==='zh';
    const lab=(en,cn)=>zh?cn:en;
    const zhSystemValues={
      'Inquiry':'询价','Procurement':'采购','Manufacturing':'生产','Production':'生产','QAQC':'质检','QA/QC':'质量检验',
      'Quality Assurance & Quality Check':'质量检验','Logistics':'物流','Sales':'销售','HR':'人力资源',
      'Singapore':'新加坡','China':'中国','Global':'全球','Client':'客户','Admin':'管理员',
      'Pending':'待处理','In Progress':'进行中','Ongoing':'进行中','Completed':'已完成','Complete':'已完成',
      'Done':'已完成','Started':'已开始','Not Started':'尚未开始','Awaiting':'等待中','Awaiting Assignment':'待分配',
      'Waiting':'等待中','Open':'进行中','Closed':'已结束','Active':'进行中','Inactive':'未启用',
      'Confirmed':'已确认','Unconfirmed':'未确认','Approved':'已批准','Rejected':'不合格','Failed':'未通过',
      'Passed':'通过','Pass':'通过','Fail':'未通过','Yes':'是','No':'否','None':'无','Ready':'已就绪',
      'Received':'已收货','Requested':'已申请','Ordered':'已下单','Delivered':'已交付',
      'Vessel and Container Booking':'船舶与集装箱订舱','Ready for Pickup':'待提货','In Transit':'运输中',
      'Customs Clearance':'清关','Shipped to Destination':'已发往目的地',
      'Rework Required':'需要返工','Rework Scheduled':'返工已安排','Rework Completed':'返工完成',
      'Inspection Scheduled':'质检已安排','Inspection Pending':'等待质检','Awaiting Inspection':'等待质检',
      'Manager assignment':'经理分配','Worker assignment':'员工分配','Supervisor assignment':'主管分配',
      'Supervisor':'主管','Manager':'经理','Worker':'员工','Handled Personally':'亲自处理',
      'Inspection File':'检验文件','Inspection Report':'检验报告','Procurement Document':'采购文件',
      'Shipping Order':'装运单','Bill of Lading':'提单','Production Document':'生产文件',
      'First QAQC':'第一次质检','Second QAQC':'第二次质检','Third QAQC':'第三次质检',
      'System':'系统','Not confirmed':'尚未确认','Not yet confirmed':'尚未确认',
      'Under Review':'审核中','New':'新建','QAQC Pending':'待质检',
      'Awaiting Scheduling':'等待安排检验','Scheduled':'已安排','Submitted':'已提交',
      'Arrived':'已到货','Planned':'已计划'
    };
    const zhMetaLabels={
      'Status':'状态','Department':'部门','Stage':'阶段','Current Stage':'当前阶段',
      'Inspection Location':'检验地点','Inspection Date':'检验日期','Location':'地点',
      'Round':'轮次','Notes':'备注','Remark':'备注','Remarks':'备注',
      'Updated By':'更新人','Assigned To':'分配给','Assigned Supervisor':'已分配主管',
      'Assigned Worker':'已分配员工','Original Change':'原始更改',
      'Correction Note':'更正说明','Previous Status':'之前状态','New Status':'新状态'
    };
    const reportValue=v=>{
      const text=String(v??'').trim()||'-';if(!zh||text==='-')return text;
      // Never machine-translate names, filenames, comments, personal remarks or project text.
      return text.split('\n').map(line=>{
        const trimmed=line.trim();
        if(Object.prototype.hasOwnProperty.call(zhSystemValues,trimmed))return zhSystemValues[trimmed];
        const roundLabel=trimmed.match(/^(\d+)(?:st|nd|rd|th)\s+QAQC$/i);
        if(roundLabel)return `第${roundLabel[1]}次质检`;
        const match=trimmed.match(/^([A-Za-z ]{3,32}):\s*(.+)$/);
        if(match&&Object.prototype.hasOwnProperty.call(zhMetaLabels,match[1])){
          const raw=match[2].trim();return zhMetaLabels[match[1]]+'：'+(zhSystemValues[raw]||raw);
        }
        return line;
      }).join('\n');
    };
    const val=v=>reportValue(v);
    const arr=v=>Array.isArray(v)?v:[];
    const rounded=(x,t,w,h,r=14)=>{r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,t);ctx.arcTo(x+w,t,x+w,t+h,r);ctx.arcTo(x+w,t+h,x,t+h,r);ctx.arcTo(x,t+h,x,t,r);ctx.arcTo(x,t,x+w,t,r);ctx.closePath();};
    const wrap=(value,maxWidth,fontSpec)=>{ctx.font=fontSpec;const out=[];String(value??'-').replace(/\r/g,'').split('\n').forEach(p=>{if(!p){out.push('');return;}const words=/\s/.test(p)?p.split(/\s+/):Array.from(p);let line='';for(const word of words){const sep=/\s/.test(p)&&line?' ':'';const test=line+sep+word;if(line&&ctx.measureText(test).width>maxWidth){out.push(line);line=word;}else line=test;}if(line)out.push(line);});return out.length?out:['-'];};
    const groupKey=typeof taskGroupKey==='function'?taskGroupKey(task):(task.groupId||task.id);
    const stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'Inquiry');
    const stageLabel=()=>{try{return tr(taskCargoStageKey(stage));}catch(_e){return stage;}};
    const progress=Math.max(0,Math.min(100,Number(typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0)||0));
    const logistics=typeof currentLogisticsUpdate==='function'?(currentLogisticsUpdate(task)||{}):{};
    const pickup=typeof currentPickupUpdate==='function'?(currentPickupUpdate(task)||{}):{};
    const finalDelivery=typeof currentFinalDeliveryUpdate==='function'?(currentFinalDeliveryUpdate(task)||{}):{};
    const procurement=typeof currentProcurementUpdate==='function'?(currentProcurementUpdate(task)||{}):{};
    const request=typeof s7v2RequestForTask==='function'?s7v2RequestForTask(task):(typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null);
    const pu=request?.procurementUpdate||procurement||{};
    const procurementStatus=String(request?.status||pu.status||'');
    const procurementItemsForCheck=arr(request?.items);
    const hasMaterialShortage=procurementItemsForCheck.some(item=>Number(item?.shortageQty||0)>0);
    const hasProcurementDetails=!!(pu.orderId||pu.supplierName||pu.eta||pu.deliveryDate||pu.poDocumentName||pu.documentName||pu.doDocumentName);
    const isDirectPurchaseRequest=!!(request?.isPurchaseRequest===true||request?.workflowVersion===2);
    const procurementUsed=!!(isDirectPurchaseRequest||hasMaterialShortage||hasProcurementDetails);
    const items=arr(task.items).length?arr(task.items):arr(data.items);
    const drivers=typeof normalizePickupDrivers==='function'?normalizePickupDrivers(pickup):[];
    const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(groupKey):{files:[],messages:[]};
    const generated=new Date().toLocaleString(zh?'zh-CN':'en-SG',{hour12:false});

    function header(){
      // A true Midnight Glass page background with a subtle violet glow.
      const pageBg=ctx.createLinearGradient(0,0,PAGE_W,PAGE_H);
      pageBg.addColorStop(0,C.page);pageBg.addColorStop(.55,C.pageAlt);pageBg.addColorStop(1,C.page);
      ctx.fillStyle=pageBg;ctx.fillRect(0,0,PAGE_W,PAGE_H);
      const glow=ctx.createRadialGradient(PAGE_W-120,90,4,PAGE_W-120,90,650);
      glow.addColorStop(0,'rgba(111,73,202,.19)');glow.addColorStop(1,'rgba(111,73,202,0)');
      ctx.fillStyle=glow;ctx.fillRect(0,0,PAGE_W,650);
      const topBar=ctx.createLinearGradient(0,0,PAGE_W,0);
      topBar.addColorStop(0,'#1f1938');topBar.addColorStop(.64,'#171229');topBar.addColorStop(1,'#2e2053');
      ctx.fillStyle=topBar;ctx.fillRect(0,0,PAGE_W,101);
      const accent=ctx.createLinearGradient(0,0,PAGE_W,0);
      accent.addColorStop(0,'#7d59ee');accent.addColorStop(.58,'#b49aff');accent.addColorStop(1,'#6045ae');
      ctx.fillStyle=accent;ctx.fillRect(0,101,PAGE_W,3);
      // Use CargoLink's actual logo asset, preloaded from the application's CSS.
      ctx.fillStyle='#e7eeff';rounded(M,22,56,56,15);ctx.fill();
      const brandLogo=window.cargoLinkReportLogo;
      if(brandLogo&&brandLogo.complete&&brandLogo.naturalWidth>0){
        ctx.drawImage(brandLogo,M+6,28,44,44);
      }else{
        ctx.fillStyle='#1265cb';ctx.font=`900 18px ${font}`;
        ctx.textAlign='center';ctx.fillText('CL',M+28,56);ctx.textAlign='left';
      }
      ctx.fillStyle=C.white;ctx.font=`900 25px ${font}`;ctx.fillText('CargoLink',M+72,46);
      ctx.fillStyle='#c6b4ff';ctx.font=`650 11.5px ${font}`;
      ctx.fillText('One Platform. Connected Operations.',M+73,67);
      ctx.textAlign='right';ctx.fillStyle=C.white;ctx.font=`800 14px ${font}`;
      ctx.fillText(val(task.projectId),PAGE_W-M,44);
      ctx.fillStyle='#c0b6d8';ctx.font=`550 11.5px ${font}`;
      ctx.fillText(lab('PROJECT STATUS REPORT','项目状态报告')+'  ·  '+generated,PAGE_W-M,67);
      ctx.textAlign='left';y=130;
    }
    function start(){
      canvas=document.createElement('canvas');
      canvas.width=Math.round(PAGE_W*REPORT_RENDER_SCALE);
      canvas.height=Math.round(PAGE_H*REPORT_RENDER_SCALE);
      ctx=canvas.getContext('2d',{alpha:false});
      ctx.setTransform(REPORT_RENDER_SCALE,0,0,REPORT_RENDER_SCALE,0,0);
      pages.push({canvas,ctx});
      header();
    }
    function ensure(h){if(!canvas)start();if(y+h>FOOT-18)start();}
    function section(title,sub=''){
      ensure(sub?84:66);
      ctx.fillStyle=C.lavender;rounded(M,y+7,6,30,3);ctx.fill();
      ctx.fillStyle=C.ink;ctx.font=`900 22px ${font}`;ctx.fillText(title,M+22,y+29);
      if(sub){ctx.fillStyle=C.muted;ctx.font=`500 12.5px ${font}`;const ls=wrap(sub,W-38,`500 12.5px ${font}`).slice(0,2);ls.forEach((ln,i)=>ctx.fillText(ln,M+22,y+51+i*17));}
      y+=sub?70:49;ctx.strokeStyle=C.line;ctx.beginPath();ctx.moveTo(M,y);ctx.lineTo(PAGE_W-M,y);ctx.stroke();y+=14;
    }
    function statusColors(text){const s=String(text||'').toLowerCase();if(/deliver|complete|received|done/.test(s))return [C.green,C.greenBg];if(/overdue|cancel|failed/.test(s))return [C.red,C.redBg];if(/waiting|pending|procurement|custom|pickup/.test(s))return [C.amber,C.amberBg];return [C.blue,C.sky];}
    function callout(title,text,tone='blue'){
      const map={blue:[C.blue,C.sky],good:[C.green,C.greenBg],warn:[C.amber,C.amberBg],bad:[C.red,C.redBg]};const [fg,bg]=map[tone]||map.blue;const lines=wrap(val(text),W-40,`650 16px ${font}`);const h=57+lines.length*22;ensure(h+12);ctx.fillStyle=bg;rounded(M,y,W,h,14);ctx.fill();ctx.fillStyle=fg;ctx.font=`850 12px ${font}`;ctx.fillText(String(title).toUpperCase(),M+18,y+22);ctx.fillStyle=C.ink;ctx.font=`650 16px ${font}`;lines.forEach((ln,i)=>ctx.fillText(ln,M+18,y+49+i*22));y+=h+12;
    }
    function cards(fields,cols=3){
      const gap=12,cw=(W-gap*(cols-1))/cols;
      for(let i=0;i<fields.length;i+=cols){const row=fields.slice(i,i+cols);const layouts=row.map(f=>wrap(val(f.value),cw-28,`750 16px ${font}`).slice(0,3));const h=Math.max(76,...layouts.map(l=>48+l.length*22));ensure(h+12);row.forEach((f,j)=>{const x=M+j*(cw+gap);ctx.fillStyle=C.soft;ctx.strokeStyle=C.line;ctx.lineWidth=1;rounded(x,y,cw,h,12);ctx.fill();ctx.stroke();ctx.fillStyle=C.muted;ctx.font=`750 12px ${font}`;ctx.fillText(String(f.label).toUpperCase(),x+14,y+20);ctx.fillStyle=C.ink;ctx.font=`750 16px ${font}`;layouts[j].forEach((ln,k)=>ctx.fillText(ln,x+14,y+48+k*22));});y+=h+12;}
    }
    function progressBar(){ensure(56);ctx.fillStyle=C.soft;rounded(M,y,W,44,14);ctx.fill();ctx.fillStyle=C.muted;ctx.font=`700 11px ${font}`;ctx.fillText(lab('OVERALL PROGRESS','整体进度'),M+16,y+18);ctx.fillStyle='#3c315c';rounded(M+160,y+14,W-235,12,6);ctx.fill();ctx.fillStyle=progress>=100?C.green:C.blue;rounded(M+160,y+14,(W-235)*(progress/100),12,6);ctx.fill();ctx.fillStyle=C.ink;ctx.font=`900 15px ${font}`;ctx.textAlign='right';ctx.fillText(`${progress}%`,PAGE_W-M-16,y+25);ctx.textAlign='left';y+=58;}
    function workflow(){
      const stages=procurementUsed
        ?[['Inquiry','询价'],['Procurement','采购'],['Manufacturing','生产'],['QA/QC','质量检验'],['Vessel and Container Booking','订舱'],['Ready for Pickup','待提货'],['In Transit','运输中'],['Customs Clearance','清关'],['Delivered','已交付']]
        :[['Inquiry','询价'],['Manufacturing','生产'],['QA/QC','质量检验'],['Vessel and Container Booking','订舱'],['Ready for Pickup','待提货'],['In Transit','运输中'],['Customs Clearance','清关'],['Delivered','已交付']];
      let idx=stages.findIndex(s=>s[0]===stage);
      if(idx<0&&stage==='Procurement'&&!procurementUsed)idx=stages.findIndex(s=>s[0]==='Manufacturing');
      if(idx<0)idx=0;
      const gap=7,cw=(W-gap*(stages.length-1))/stages.length;ensure(86);
      stages.forEach((s,i)=>{const x=M+i*(cw+gap);ctx.fillStyle=i<idx?C.greenBg:(i===idx?C.sky:C.soft);ctx.strokeStyle=i<idx?C.green:(i===idx?C.blue:C.line);rounded(x,y,cw,61,11);ctx.fill();ctx.stroke();ctx.fillStyle=i<idx?C.green:(i===idx?C.blue:C.muted);ctx.font=`850 9.5px ${font}`;ctx.textAlign='center';const ls=wrap(lab(s[0],s[1]),cw-10,`850 9.5px ${font}`).slice(0,2);ls.forEach((ln,k)=>ctx.fillText(ln,x+cw/2,y+25+k*13));ctx.textAlign='left';});y+=78;
    }
    // Long filenames, defect descriptions and update logs must never be clipped.
    // Rows continue on a fresh page when needed, with the table heading repeated.
    function table(headers,rows,widths){
      if(!rows?.length){callout(lab('No records','暂无记录'),lab('No information has been recorded for this section yet.','此部分尚未记录资料。'));return;}
      const colX=[];let x=M;for(const ratio of widths){colX.push(x);x+=W*ratio;}
      const textFont=`550 15px ${font}`;
      const fitLines=(value,maxWidth)=>{
        const base=wrap(val(value),Math.max(30,maxWidth),textFont),result=[];
        ctx.font=textFont;
        base.forEach(line=>{
          if(!line||ctx.measureText(line).width<=maxWidth){result.push(line);return;}
          let part='';for(const letter of Array.from(line)){
            if(part&&ctx.measureText(part+letter).width>maxWidth){result.push(part);part=letter;}
            else part+=letter;
          }if(part)result.push(part);
        });
        return result.length?result:['-'];
      };
      const headerLines=headers.map((h,i)=>fitLines(h,W*widths[i]-20));
      const headHeight=Math.max(42,...headerLines.map(lines=>14+lines.length*18));
      const drawHead=()=>{
        ensure(headHeight+36);
        ctx.fillStyle=C.navy;rounded(M,y,W,headHeight-4,8);ctx.fill();
        ctx.fillStyle=C.white;ctx.font=`800 13px ${font}`;
        headerLines.forEach((lines,i)=>lines.forEach((line,j)=>ctx.fillText(line,colX[i]+10,y+20+j*18)));
        y+=headHeight+4;
      };
      drawHead();
      rows.forEach((row,ri)=>{
        const columns=headers.map((_,i)=>fitLines(row[i],W*widths[i]-20));
        let remaining=Math.max(...columns.map(lines=>lines.length));
        while(remaining>0){
          const available=Math.floor((FOOT-18-y-20)/20);
          if(available<2){start();drawHead();continue;}
          const take=Math.min(remaining,available);
          const chunk=columns.map(lines=>lines.splice(0,take));
          const h=Math.max(38,20+take*20);
          ctx.fillStyle=ri%2===0?C.panel:C.soft;ctx.fillRect(M,y,W,h);
          ctx.strokeStyle=C.line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(M,y+h);ctx.lineTo(PAGE_W-M,y+h);ctx.stroke();
          ctx.fillStyle=C.ink;ctx.font=textFont;
          chunk.forEach((lines,i)=>lines.forEach((line,j)=>ctx.fillText(line,colX[i]+10,y+22+j*20)));
          y+=h;
          remaining=Math.max(...columns.map(lines=>lines.length));
          if(remaining>0){start();drawHead();}
        }
      });
      y+=16;
    }
    function nextStep(){
      const map={Inquiry:lab('Confirm the order and prepare the project for execution.','确认订单并准备项目执行。'),Procurement:lab('Complete purchasing and confirm goods arrival.','完成采购并确认货物到达。'),Manufacturing:lab('Complete production and hand over the finished goods to QA/QC.','完成生产并将成品移交质量检验。'),'QA/QC':lab('Schedule and complete the quality inspection before handing over to Logistics.','安排并完成质量检验后再移交物流部。'),'Vessel and Container Booking':lab('Complete booking and prepare pickup details.','完成订舱并准备提货资料。'),'Ready for Pickup':lab('Confirm pickup and move the cargo into transit.','确认提货并进入运输阶段。'),'In Transit':lab('Monitor transit and prepare customs clearance.','跟进运输并准备清关。'),'Customs Clearance':lab('Complete customs clearance and final delivery.','完成清关及最终交付。'),Delivered:lab('Project delivery is complete.','项目交付已完成。')};const quality=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):{};if(stage==='Manufacturing'&&['Rework Required','Rework Scheduled'].includes(quality?.status))return lab('Resolve QA/QC defects, record the revised completion ETA and return the project for reinspection.','整改质量检验问题，填写新完成日期，并重新提交质检。');return map[stage]||'-';
    }

    start();
    const heroBg=ctx.createLinearGradient(M,y,PAGE_W-M,y+192);heroBg.addColorStop(0,'#322154');heroBg.addColorStop(.52,'#241b41');heroBg.addColorStop(1,'#4b3384');
    ctx.fillStyle=heroBg;rounded(M,y,W,192,22);ctx.fill();
    ctx.strokeStyle='rgba(190,170,255,.38)';ctx.lineWidth=1.6;ctx.stroke();
    ctx.fillStyle='#cbb8ff';ctx.font=`800 11px ${font}`;ctx.fillText(lab('PROJECT OVERVIEW','项目概览'),M+26,y+30);ctx.fillStyle=C.white;ctx.font=`900 32px ${font}`;wrap(val(task.title),W-340,`900 32px ${font}`).slice(0,2).forEach((ln,i)=>ctx.fillText(ln,M+26,y+70+i*38));ctx.fillStyle='#d8e5f0';ctx.font=`650 13px ${font}`;ctx.fillText(`${lab('Project ID','项目编号')}: ${val(task.projectId)}`,M+26,y+154);const [sfg,sbg]=statusColors(stageLabel());ctx.fillStyle=sbg;rounded(PAGE_W-M-292,y+28,250,48,16);ctx.fill();ctx.fillStyle=sfg;ctx.font=`850 14px ${font}`;ctx.textAlign='center';ctx.fillText(stageLabel(),PAGE_W-M-167,y+58);ctx.textAlign='left';ctx.fillStyle='#d8e5f0';ctx.font=`700 11px ${font}`;ctx.fillText(lab('CURRENT STAGE','当前阶段'),PAGE_W-M-292,y+99);ctx.fillStyle=C.white;ctx.font=`900 28px ${font}`;ctx.fillText(`${progress}%`,PAGE_W-M-292,y+137);ctx.fillStyle='rgba(255,255,255,.18)';rounded(PAGE_W-M-292,y+151,250,10,5);ctx.fill();ctx.fillStyle='#bba4ff';rounded(PAGE_W-M-292,y+151,250*(progress/100),10,5);ctx.fill();y+=216;
    section(lab('At a Glance','一览信息'),lab('The key information needed to understand the project immediately.','快速了解项目所需的关键信息。'));
    cards([{label:lab('Client','客户'),value:data.clientCompany||data.clientName},{label:lab('Office','办公室'),value:typeof displayOfficeList==='function'?displayOfficeList(task.assignedOffice||task.targetOffices||'-'):(task.assignedOffice||'-')},{label:lab('Deadline','截止日期'),value:task.deadline},{label:'ETD',value:logistics.proformaEtd||data.etd},{label:'ETA',value:finalDelivery.eta||data.eta},{label:lab('Destination','目的地'),value:[finalDelivery.destinationCountry||data.destinationCountry||task.destinationCountry,finalDelivery.destinationPort||data.destinationPort].filter(Boolean).join(' · ')||'-'}]);
    progressBar();section(lab('Workflow','流程'));workflow();
    // Show the actual inspection history on the overview as well as in the audit section.
    const overviewQa=typeof currentQaQcUpdate==='function'?(currentQaQcUpdate(task)||{}):{};
    const overviewRounds=arr(overviewQa.inspectionHistory).slice().sort((a,b)=>Number(a.attempt||1)-Number(b.attempt||1));
    if(overviewRounds.length){
      const overviewFlow=overviewRounds.map(d=>{
        const n=Math.max(1,Number(d.attempt)||1),suf=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');
        const state=d.result==='Passed'?lab('Passed','通过'):d.result==='Rejected'?lab('Rejected','不合格'):lab('Pending','待检');
        return zh?`第${n}次质检：${state}`:`${n}${suf} QA/QC: ${state}`;
      });
      if(overviewRounds.some(d=>d.result==='Rejected'))overviewFlow.push(lab('Manufacturing rework was required','已要求生产返工'));
      if(overviewRounds.some(d=>d.result==='Passed'))overviewFlow.push(lab('Released to Logistics','已移交物流'));
      callout(lab('QA/QC History At a Glance','质检历史摘要'),overviewFlow.join('  ·  '),overviewRounds.some(d=>d.result==='Passed')?'good':'warn');
    }
    callout(lab('Next Step','下一步'),nextStep(),stage==='Delivered'?'good':'blue');
    if(task.details){section(lab('Project Description','项目说明'));callout(lab('Description','说明'),task.details,'blue');}

    ensure(280);section(
      procurementUsed?lab('Production & Procurement','生产与采购'):lab('Production & Materials','生产与物料'),
      procurementUsed?lab('What is being produced, what was purchased, and whether materials have arrived.','查看生产内容、采购资料以及物料是否已到货。'):lab('Production progress and materials supplied directly from existing inventory.','查看生产进度及直接从现有库存领用的物料。')
    );
    table([lab('Item','项目'),lab('Qty','数量'),lab('Tonnage','吨位'),lab('Progress','进度'),lab('Est. Completion','预计完成')],items.map(item=>[item.name,item.quantity,item.tonnage,`${typeof itemProgressPercent==='function'?itemProgressPercent(item):(item.progress||0)}%`,item.estimatedCompletion||data.estimatedCompletion||'-']),[.36,.13,.13,.14,.24]);
    if(procurementUsed){
      section(lab('Procurement Summary','采购摘要'));
      const received=String(request?.status||pu.status||'').toLowerCase()==='received';
      callout(lab('Goods Receipt','收货状态'),received?lab('Goods received by Procurement · Inventory updated','采购已确认收货 · 库存已更新'):lab('Goods not yet confirmed as received','尚未确认收货'),received?'good':'warn');
      cards([{label:lab('PO Number','采购订单编号'),value:pu.orderId||procurement.orderId},{label:lab('Supplier','供应商'),value:pu.supplierName||procurement.supplierName},{label:lab('Estimated Arrival','预计到货'),value:pu.eta||procurement.deliveryDate},{label:lab('Purchase Order','采购订单'),value:pu.poDocumentName||procurement.documentName},{label:lab('Delivery Order','送货单'),value:pu.doDocumentName},{label:lab('Status','状态'),value:request?.status||pu.status||'-'}]);
      const procItems=arr(request?.items).length?arr(request.items):(typeof normalizeProcurementOrderItems==='function'?normalizeProcurementOrderItems(procurement):[]);
      table([lab('Material','物料'),lab('Requested','申请数量'),lab('Received','实收数量'),lab('Unit','单位')],procItems.map(item=>[item.name,item.requestedQty??item.requiredQty??item.quantity,item.receivedQty??item.procuredQty??'-',item.unit||'-']),[.48,.20,.20,.12]);
    }else{
      section(lab('Material Source','物料来源'));
      callout(lab('Source','来源'),lab('Taken from Inventory','从库存领用'),'good');
    }
    /* Material usage is mirrored to each task entry in a grouped project. Deduplicate it for the PDF report. */
    const usage=[],usageSeen=new Set();
    arr(salesProjectTasks).filter(entry=>(entry.groupId||entry.id)===groupKey).forEach(entry=>arr(entry.materialUsageRecords).forEach(r=>{
      const usageKey=r?.id||[
        r?.time||'',r?.manufacturedItem||'',r?.inventoryItemId||'',r?.itemCode||'',r?.itemName||'',
        r?.quantity??'',r?.unit||'',r?.by||''
      ].join('|');
      if(usageSeen.has(usageKey))return;
      usageSeen.add(usageKey);
      usage.push(r);
    }));
    section(lab('Material Usage','物料使用'));table([lab('Date','日期'),lab('Manufactured Item','生产项目'),lab('Material','物料'),lab('Quantity','数量'),lab('By','记录人')],usage.map(r=>[r.time,r.manufacturedItem||'-',`${r.itemCode||''} ${r.itemName||''}`.trim(),`${r.quantity||0} ${r.unit||''}`,r.by||'-']),[.18,.25,.28,.14,.15]);

    // QA/QC audit: preserve the entire pass/fail/rework/reinspection sequence.
    // Decisions live in inspectionHistory, while rework ETA and return-to-QAQC
    // are recorded in the cargo update log. Do not rely on the latest QA state
    // alone because every later round overwrites its live ETA/remarks.
    const qaReport=typeof currentQaQcUpdate==='function'?(currentQaQcUpdate(task)||{}):{};
    const qaEvents=(typeof cargoUpdateEntries==='function'?cargoUpdateEntries(task):[])
      .filter(e=>String(e?.type||'').startsWith('qaQc'))
      .slice().sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
    const qaDecisions=arr(qaReport.inspectionHistory).slice().sort((a,b)=>(Number(a.attempt)||1)-(Number(b.attempt)||1));
    const qaFiles=arr(workspace.files).filter(f=>f.itemType==='file'&&['qaQcPhoto','qaQcReport'].includes(f.sourceTag));
    const hasQaData=!!(qaReport.status||qaDecisions.length||qaEvents.length||qaFiles.length);
    const qaRoundName=n=>{
      const suf=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');
      return zh?`第${n}次质检`:`${n}${suf} QA/QC`;
    };
    const qaDecisionName=result=>result==='Passed'?lab('PASSED','通过'):result==='Rejected'?lab('REJECTED','不合格'):lab('NOT YET DECIDED','尚未判定');
    const lastQaEvent=(type,round)=>qaEvents.filter(e=>e.type===type&&(round===undefined||Number(e.round||1)===round)).slice(-1)[0];
    const qaCurrentRound=Math.max(1,Math.floor(Number(qaReport.attempt)||1));
    const maxQaRound=Math.max(qaCurrentRound,...qaDecisions.map(d=>Math.max(1,Number(d.attempt)||1)),...qaFiles.map(f=>Math.max(1,Number(f.qaQcRound)||1)));
    const qaRejectedCount=qaDecisions.filter(d=>d.result==='Rejected').length;
    const qaApproved=qaDecisions.some(d=>d.result==='Passed');
    const qaLastResult=qaDecisions.length?qaDecisions[qaDecisions.length-1].result:'';

    start();section(lab('QA/QC Inspection, Rework & Reinspection','质检、返工及复检完整记录'),
      lab('Complete inspection history in sequence, including every decision and Manufacturing return.','按时间顺序保留每次检验结论、返工及再次送检的全部记录。'));
    if(!hasQaData){
      callout(lab('QA/QC Not Started','尚未开始质检'),lab('No QA/QC inspection or rework has been recorded for this project.','该项目尚无已记录的质检或返工资料。'),'warn');
    }else{
      const resultStatus=qaApproved?lab('Passed · Released to Logistics','通过 · 已移交物流'):
        ['Rework Required','Rework Scheduled'].includes(qaReport.status)?lab('Rejected · Rework in Manufacturing','不合格 · 生产返工中'):
        qaLastResult==='Rejected'?lab('Reinspection pending','等待复检'):(qaReport.status||lab('Inspection in progress','检验进行中'));
      cards([
        {label:lab('Quality Status','质检当前状态'),value:resultStatus},
        {label:lab('Total Inspection Rounds','总检验轮次'),value:maxQaRound},
        {label:lab('Rejected Inspections','不合格轮次'),value:qaRejectedCount},
        {label:lab('Passed Inspections','通过轮次'),value:qaDecisions.filter(d=>d.result==='Passed').length},
        {label:lab('Current Stage','目前阶段'),value:stageLabel()},
        {label:lab('Evidence Documents','证据文件'),value:`${qaFiles.filter(f=>f.sourceTag==='qaQcPhoto').length} ${lab('files','份文件')} / ${qaFiles.filter(f=>f.sourceTag==='qaQcReport').length} ${lab('reports','份报告')}`}
      ]);
      const steps=[];
      const firstHandover=qaEvents.find(e=>e.type==='qaQcReady');
      if(firstHandover)steps.push(lab('Manufacturing → QA/QC','生产 → 质检'));
      for(let round=1;round<=maxQaRound;round++){
        const decision=qaDecisions.find(d=>Number(d.attempt||1)===round);
        if(decision){
          steps.push(`${qaRoundName(round)} (${qaDecisionName(decision.result)})`);
          if(decision.result==='Rejected')steps.push(lab('Manufacturing rework','生产返工'));
          if(decision.result==='Passed')steps.push(lab('Released to Logistics','移交物流'));
        }else if(round===qaCurrentRound){
          steps.push(`${qaRoundName(round)} (${['Rework Required','Rework Scheduled'].includes(qaReport.status)?lab('Awaiting rework','等待返工'):lab('Pending','待检')})`);
        }
      }
      if(steps.length)callout(lab('Actual QA/QC Process','实际质检流程'),steps.join('  →  '),qaApproved?'good':'blue');

      section(lab('Chronological QA/QC Handover Timeline','质检及部门交接时间线'),
        lab('Recorded updates in earliest-to-latest order, including inspection dates, rework ETAs and handovers.','按时间先后列出检验、返工预计日期及部门交接记录。'));
      const eventLabels={
        qaQcReady:lab('Manufacturing → QA/QC','生产 → 质检'),
        qaQcScheduled:lab('QA/QC Inspection Scheduled','质检已安排'),
        qaQcEvidence:lab('Inspection Evidence Uploaded','检验文件已上传'),
        qaQcRejected:lab('REJECTED · QA/QC → Manufacturing','不合格 · 质检退回生产'),
        qaQcReworkEta:lab('Manufacturing Revised Rework ETA','生产更新返工预计日期'),
        qaQcReworkCompleted:lab('Rework Completed · Manufacturing → QA/QC','返工完成 · 生产再次送检'),
        qaQcPassed:lab('PASSED · QA/QC → Logistics','通过 · 质检移交物流'),
        qaQcCompleted:lab('QA/QC Completed','质检完成')
      };
      const eventDetails=e=>{
        const parts=[];
        if(e.round)parts.push(`${lab('Round','轮次')}: ${qaRoundName(Number(e.round)||1)}`);
        if(e.inspectionDate)parts.push(`${lab('Inspection','检验日期')}: ${e.inspectionDate}${e.inspectionTime?' '+e.inspectionTime:''}`);
        if(e.inspectionLocation)parts.push(`${lab('Location','检验地点')}: ${reportValue(e.inspectionLocation)}`);
        if(e.eta)parts.push(`${lab('Rework ETA','返工预计完成')}: ${e.eta}`);
        if(e.manufacturingEta&&!e.eta)parts.push(`${lab('Manufacturing ETA','生产预计完成')}: ${e.manufacturingEta}`);
        if(e.rejectionReason)parts.push(`${lab('Defects','缺陷')}: ${e.rejectionReason}`);
        if(e.remarks)parts.push(`${lab('Notes','备注')}: ${e.remarks}`);
        if(e.folderName)parts.push(`${lab('New Folder','新文件夹')}: ${e.folderName}`);
        if(e.photoCount!==undefined)parts.push(`${lab('Inspection Files','检验文件')}: ${e.photoCount}`);
        if(e.reportCount!==undefined)parts.push(`${lab('Reports','报告')}: ${e.reportCount}`);
        return parts.join(' · ')||e.stage||'-';
      };
      table([lab('Date / Time','日期 / 时间'),lab('Recorded Movement','交接或进展'),lab('Recorded By','记录人'),lab('Details','具体记录')],
        qaEvents.map(e=>[e.time||'-',eventLabels[e.type]||e.type,e.by||'-',eventDetails(e)]),
        [.18,.28,.14,.40]);

      section(lab('Inspection-by-Inspection Breakdown','逐轮质检详细记录'),
        lab('Each round is reported separately, including the evidence files uploaded to its own QA/QC folder.','每轮单独显示检验结果、对应的质检文件夹以及已上传证据。'));
      for(let round=1;round<=maxQaRound;round++){
        const decision=qaDecisions.find(d=>Number(d.attempt||1)===round);
        const isCurrent=round===qaCurrentRound;
        const files=qaFiles.filter(f=>Number(f.qaQcRound||1)===round||(!f.qaQcRound&&round===1));
        const photoCount=files.filter(f=>f.sourceTag==='qaQcPhoto').length;
        const reportCount=files.filter(f=>f.sourceTag==='qaQcReport').length;
        const date=decision?.inspectionDate||(isCurrent?qaReport.inspectionDate:'')||'';const time=decision?.inspectionTime||(isCurrent?qaReport.inspectionTime:'')||'';
        const location=decision?.inspectionLocation||(isCurrent?qaReport.inspectionLocation:'')||'';
        const status=decision?qaDecisionName(decision.result):
          (isCurrent&&['Rework Required','Rework Scheduled'].includes(qaReport.status)?lab('WAITING FOR MANUFACTURING REWORK','等待生产返工'):
          isCurrent&&date?lab('SCHEDULED · AWAITING DECISION','已安排 · 等待判定'):lab('PENDING REINSPECTION','等待复检'));
        // Prevent a round heading being orphaned at a page bottom.
        ensure(210);
        const roundColor=decision?.result==='Passed'?'good':decision?.result==='Rejected'?'bad':'blue';
        callout(`${qaRoundName(round)} · ${lab('Inspection Result','质检结果')}`,status,roundColor);
        cards([
          {label:lab('Inspection Date / Time','检验日期／时间'),value:(date?`${date}${time?' '+time:''}`:'-')},
          {label:lab('Inspection Location','检验地点'),value:location||'-'},
          {label:lab('Inspector / Decision By','质检员或判定人'),value:decision?.decidedBy||'-'},
          {label:lab('Decision Recorded At','判定记录时间'),value:decision?.decidedAt||'-'},
          {label:lab('Manufacturing Completion ETA','生产完成预计日期'),value:decision?.manufacturingEta||(isCurrent?qaReport.manufacturingEta:'')||'-'},
          {label:lab('File / Report Count','检验文件与报告数量'),value:`${decision?.photoCount??photoCount} / ${decision?.reportCount??reportCount}`}
        ]);
        if(decision?.remarks)callout(lab('Inspection Findings / Remarks','检验发现与备注'),decision.remarks,'blue');
        if(decision?.result==='Rejected'){
          callout(lab('REJECTION REMARK · Returned to Manufacturing','不合格备注 · 退回生产部门'),
            decision.rejectionReason||lab('No rejection remark was recorded (legacy inspection).','历史检验未记录不合格备注。'),'bad');
        }
        const folderName=round===1?'QAQC':qaRoundName(round);
        section(`${qaRoundName(round)} · ${lab('Inspection Files & Reports','检验文件与报告')}`,
          `${lab('Evidence folder','证据文件夹')}: ${folderName}`);
        table([lab('File Name','文件名称'),lab('Type','类别'),lab('Uploaded By','上传人'),lab('Uploaded At','上传时间')],
          files.map(f=>[f.name||'-',f.sourceTag==='qaQcPhoto'?lab('Inspection File','检验文件'):lab('Inspection Report','检验报告'),f.by||'-',f.time||'-']),
          [.43,.18,.18,.21]);

        if(decision?.result==='Rejected'){
          const nextRound=round+1;
          const etaEvent=lastQaEvent('qaQcReworkEta',nextRound);
          const doneEvent=lastQaEvent('qaQcReworkCompleted',nextRound);
          const latestRound=nextRound===qaCurrentRound;
          const eta=etaEvent?.eta||(latestRound?qaReport.reworkEta:'')||'';
          const etaNotes=etaEvent?.remarks||(latestRound?qaReport.reworkRemarks:'')||'';
          const completedAt=doneEvent?.time||(latestRound?qaReport.reworkCompletedAt:'')||'';
          const completedBy=doneEvent?.by||(latestRound?qaReport.reworkCompletedBy:'')||'';
          section(lab(`Manufacturing Rework After ${qaRoundName(round)}`,`第${round}轮质检后的生产返工`),
            lab(`Manufacturing must rectify the defects before ${qaRoundName(nextRound)}.`,`生产部门整改缺陷后，重新送往第${nextRound}轮质检。`));
          cards([
            {label:lab('Rework ETA (Revised)','修订返工预计完成日'),value:eta||lab('Not yet provided','尚未提供')},
            {label:lab('ETA Submitted By','预计日期提交人'),value:etaEvent?.by||(latestRound?qaReport.reworkEtaUpdatedBy:'')||'-'},
            {label:lab('ETA Submitted At','预计日期提交时间'),value:etaEvent?.time||(latestRound?qaReport.reworkEtaUpdatedAt:'')||'-'},
            {label:lab('Rework Completed At','返工完成时间'),value:completedAt||lab('Not yet recorded','尚未记录')},
            {label:lab('Rework Completed By','返工完成人'),value:completedBy||'-'},
            {label:lab('Return to QA/QC','再次移交质检'),value:doneEvent?lab(`${qaRoundName(nextRound)} · Sent for reinspection`,`已送往第${nextRound}轮复检`):lab('Waiting for Manufacturing','等待生产部门')}
          ]);
          if(etaNotes)callout(lab('Manufacturing Correction Notes','生产整改说明'),etaNotes,'warn');
        }else if(decision?.result==='Passed'){
          const passedEvent=lastQaEvent('qaQcPassed',round);
          callout(lab('QA/QC PASSED · Handover to Logistics','质检通过 · 移交物流'),
            `${lab('Passed by','通过人员')}: ${decision.decidedBy||'-'} · ${lab('Handover recorded','交接记录时间')}: ${passedEvent?.time||qaReport.handoverAt||decision.decidedAt||'-'}`,'good');
        }
      }
    }

    ensure(360);section(lab('Logistics & Delivery','物流与交付'),lab('Shipment, pickup, container and final delivery information.','运输、提货、集装箱及最终交付资料。'));
    cards([{label:lab('Vessel','船名'),value:logistics.vesselName||data.vesselName},{label:lab('Booking No.','订舱编号'),value:logistics.billOfLadingNumber||logistics.bookingNumber||data.vesselBookingNumber},{label:lab('Shipping Company','船运公司'),value:logistics.shippingCompany||logistics.shippingLine||data.shippingCompany},{label:lab('Pickup Date','提货日期'),value:pickup.pickupDate},{label:'ETD',value:logistics.proformaEtd||data.etd},{label:'ETA',value:finalDelivery.eta||data.eta},{label:lab('Destination','目的地'),value:[finalDelivery.destinationCountry||data.destinationCountry,finalDelivery.destinationPort||data.destinationPort].filter(Boolean).join(' · ')||'-'},{label:lab('Shipping Order','Shipping Order'),value:logistics.shippingOrderName},{label:lab('Bill of Lading','提单'),value:finalDelivery.billOfLadingName}]);
    section(lab('Driver & Container','司机与集装箱'));table([lab('Driver','司机'),lab('Phone','电话'),lab('Vehicle','车牌'),lab('Container','集装箱'),lab('Seal','封条')],drivers.map(d=>[d.driverName,d.driverPhoneNumber,d.licensePlateNumber,d.containerNumber,d.sealNumber]),[.22,.20,.20,.21,.17]);
    section(lab('Project Documents','项目文件'));
    const files=arr(workspace.files).filter(f=>f.itemType==='file');table([lab('Document','文件'),lab('Folder','文件夹'),lab('Type','类型'),lab('Uploaded By','上传者'),lab('Date','日期')],files.map(f=>[f.name,typeof projectReportFolderPath==='function'?projectReportFolderPath(workspace,f.parentId||'root'):'-',f.kind||'-',f.by||'-',f.time||'-']),[.32,.20,.15,.15,.18]);

    ensure(300);section(lab('Responsibility & Activity','责任与项目动态'),lab('Who is responsible and the latest recorded project changes.','查看负责人及最新项目变更记录。'));
    const assignments=typeof projectReportAssignments==='function'?projectReportAssignments(task):[];table([lab('Type','类型'),lab('Department','部门'),lab('Assignee','负责人'),lab('Office','办公室'),lab('Status','状态')],assignments.map(a=>[a.kind,typeof displayDept==='function'?displayDept(a.department):a.department,a.assignee,a.office,a.status]),[.18,.22,.23,.18,.19]);
    section(lab('Update Log','更新记录'));
    const updates=typeof cargoUpdateEntries==='function'?cargoUpdateEntries(task):[];table([lab('Date / Time','日期 / 时间'),lab('Update','更新事项'),lab('By','更新人'),lab('Details','详情')],updates.map(e=>[e.time||'-',typeof cargoUpdateTitle==='function'?cargoUpdateTitle(e):e.type,e.by||'-',typeof projectReportPlainText==='function'?projectReportPlainText(cargoUpdateMeta(e)):e.stage||'-']),[.19,.23,.15,.43]);

    const includeChat=(typeof includeReportChatHistory!=='undefined'&&includeReportChatHistory)||!!document.querySelector('#reportIncludeChatLog')?.checked;
    if(includeChat){start();section(lab('Appendix · Project Chat History','附录 · 项目聊天记录'),lab('Current message text is shown. Edited and pinned messages are clearly labelled.','显示消息的当前内容；已编辑及已置顶消息会清楚标注。'));table([lab('Date / Time','日期 / 时间'),lab('Sender','发送人'),lab('Message','消息内容'),lab('Status','状态')],arr(workspace.messages).map(m=>{const s=[];if(m.editedAt||m.editedTime)s.push(lab('Edited','已编辑'));if(m.pinned)s.push(lab('Pinned','已置顶'));return [m.time||'-',m.sender||'-',m.text||'-',s.join(' · ')||lab('Original','原始消息')];}),[.19,.17,.49,.15]);}

    pages.forEach((p,index)=>{const c=p.ctx;c.strokeStyle=C.line;c.beginPath();c.moveTo(M,1691);c.lineTo(PAGE_W-M,1691);c.stroke();c.fillStyle=C.muted;c.font=`550 11px ${font}`;c.textAlign='left';c.fillText(`CargoLink · ${val(task.projectId)}`,M,1718);c.textAlign='center';c.fillText(lab('One Platform. Connected Operations.','一个平台，连接运营'),PAGE_W/2,1718);c.textAlign='right';c.fillText(lab(`Page ${index+1} of ${pages.length}`,`第 ${index+1} 页，共 ${pages.length} 页`),PAGE_W-M,1718);c.textAlign='left';});
    return pages;
  }

  window.keyInfoPdfCreatePages=simpleProjectReportPages;
  try{keyInfoPdfCreatePages=simpleProjectReportPages;}catch(_error){}
})();

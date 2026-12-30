/* cargoLinkQuantityPrecisionFixV2 */
/* Quantity precision fix:
   - Count-based quantities are always stored as whole numbers.
   - Tonnage quantities are stored to max 3 decimals.
   - Existing invalid decimal residue is repaired before every save.
   - Numeric inputs are normalised on blur/submit, never while the user is typing. */
(()=>{
  const isTonnage=unit=>{
    if(typeof clQuantityIsTonnage==='function')return clQuantityIsTonnage(unit);
    const u=String(unit||'').trim().toLowerCase().replace(/[._-]+/g,' ').replace(/\s+/g,' ');
    return /^(t|mt|ton|tons|tonne|tonnes|tonnage|metric ton|metric tons|metric tonne|metric tonnes)$/.test(u)||/\btonnage\b/.test(u)||/\btonnes?\b/.test(u)||/\btons?\b/.test(u);
  };
  const finite=value=>{const n=Number(value);return Number.isFinite(n)?n:0;};
  const round3=value=>Math.round((finite(value)+Number.EPSILON)*1000)/1000;
  const normalise=(value,unit)=>isTonnage(unit)?round3(value):Math.round(finite(value));
  const display=(value,unit)=>{
    const n=normalise(value,unit);
    if(!isTonnage(unit))return String(Math.trunc(n));
    return String(Number(n.toFixed(3)));
  };
  window.clQuantityNormalise=normalise;
  window.clQuantityDisplay=display;

  function inventoryById(id){
    try{return typeof s7InventoryItem==='function'?s7InventoryItem(id):(s7InventoryItems||[]).find(x=>x.id===id);}catch(_e){return null;}
  }
  function normaliseInventoryItem(item){
    if(!item)return;
    const unit=item.unit||'';
    item.totalStock=Math.max(0,normalise(item.totalStock,unit));
    item.reservedStock=Math.max(0,normalise(item.reservedStock,unit));
    item.reorderLevel=Math.max(0,normalise(item.reorderLevel,unit));
    if(item.reservedStock>item.totalStock)item.reservedStock=item.totalStock;
  }
  function normaliseRequestItem(item){
    if(!item)return;
    const unit=item.unit||inventoryById(item.inventoryItemId)?.unit||'';
    ['quantity','requestedQty','requiredQty','receivedQty','deliveredQty','shortageQty','procuredQty','reservedQty','usedQty','wastedQty','returnedQty','availableAtCheck'].forEach(key=>{
      if(item[key]!==undefined&&item[key]!==null&&item[key]!=='')item[key]=Math.max(0,normalise(item[key],unit));
    });
  }
  function normaliseProjectItem(item){
    if(!item)return;
    if(item.quantity!==undefined&&item.quantity!==null&&item.quantity!=='')item.quantity=Math.max(0,Math.round(finite(item.quantity)));
    if(item.completedQuantity!==undefined&&item.completedQuantity!==null&&item.completedQuantity!=='')item.completedQuantity=Math.max(0,Math.round(finite(item.completedQuantity)));
    if(item.tonnage!==undefined&&item.tonnage!==null&&item.tonnage!=='')item.tonnage=Math.max(0,round3(item.tonnage));
    if(item.completedTonnage!==undefined&&item.completedTonnage!==null&&item.completedTonnage!=='')item.completedTonnage=Math.max(0,round3(item.completedTonnage));
  }
  function normaliseAllQuantityState(){
    try{(s7InventoryItems||[]).forEach(normaliseInventoryItem);}catch(_e){}
    try{(s7MaterialRequests||[]).forEach(req=>(req.items||[]).forEach(normaliseRequestItem));}catch(_e){}
    try{(salesProjectTasks||[]).forEach(task=>{
      (task.items||[]).forEach(normaliseProjectItem);
      (task.materialUsageRecords||[]).forEach(record=>{
        const unit=record.unit||inventoryById(record.inventoryItemId)?.unit||'';
        if(record.quantity!==undefined)record.quantity=Math.max(0,normalise(record.quantity,unit));
      });
    });}catch(_e){}
    try{(s7v2ProductionPlans||[]).forEach(plan=>{
      const unit=inventoryById(plan.inventoryItemId)?.unit||plan.unit||'';
      if(plan.quantity!==undefined)plan.quantity=Math.max(0,normalise(plan.quantity,unit));
    });}catch(_e){}
    try{(s7InventoryMovements||[]).forEach(move=>{
      const unit=inventoryById(move.itemId)?.unit||move.unit||'';
      if(move.totalDelta!==undefined)move.totalDelta=normalise(move.totalDelta,unit);
      if(move.reservedDelta!==undefined)move.reservedDelta=normalise(move.reservedDelta,unit);
    });}catch(_e){}
  }
  window.clNormaliseAllQuantityState=normaliseAllQuantityState;

  /* Make derived available stock exact for the item's unit. */
  try{
    s7InventoryAvailable=function(item){
      if(!item)return 0;
      const unit=item.unit||'';
      const total=Math.max(0,normalise(item.totalStock,unit));
      const reserved=Math.max(0,normalise(item.reservedStock,unit));
      return Math.max(0,normalise(total-reserved,unit));
    };
  }catch(_e){}

  /* Ensure all state is canonical before it reaches clStore. */
  if(typeof save==='function'){
    const baseSave=save;
    save=function(){normaliseAllQuantityState();return baseSave.apply(this,arguments);};
  }
  if(typeof saveLocalState==='function'){
    const baseSaveLocalState=saveLocalState;
    saveLocalState=function(){normaliseAllQuantityState();return baseSaveLocalState.apply(this,arguments);};
  }

  /* Movement deltas follow the item's unit too. */
  try{
    if(typeof s7AddMovement==='function'){
      const baseAddMovement=s7AddMovement;
      s7AddMovement=function(item,options={}){
        const unit=item?.unit||'';
        const fixed={...options};
        if(fixed.totalDelta!==undefined)fixed.totalDelta=normalise(fixed.totalDelta,unit);
        if(fixed.reservedDelta!==undefined)fixed.reservedDelta=normalise(fixed.reservedDelta,unit);
        return baseAddMovement.call(this,item,fixed);
      };
    }
  }catch(_e){}

  function unitForInput(input){
    if(!input)return '';
    if(input.matches('.salesItemQty,.keyInfoItemQuantityInput,#manufacturingWorkQuantityDone'))return 'pcs';
    if(input.matches('.salesItemTonnage,.keyInfoItemTonnageInput,#manufacturingWorkTonnageDone'))return 'tonnage';
    if(input.id==='clInvOpening'||input.id==='clInvReorder')return document.querySelector('#clInvUnit')?.value||'';
    if(input.id==='clInvAdjustQty'){
      try{return inventoryById(typeof clInvAdjustId!=='undefined'?clInvAdjustId:'')?.unit||input.dataset.quantityUnit||'';}catch(_e){return input.dataset.quantityUnit||'';}
    }
    if(input.id==='manufacturingWorkMaterialQuantity')return inventoryById(document.querySelector('#manufacturingWorkMaterial')?.value||'')?.unit||'';
    if(input.id==='s7UsageQuantity')return inventoryById(document.querySelector('#s7UsageItem')?.value||'')?.unit||'';
    if(input.classList.contains('s7RequirementQty'))return inventoryById(input.closest('.s7RequirementRow')?.querySelector('.s7RequirementItem')?.value||'')?.unit||'';
    if(input.classList.contains('procEasyArrivalQty')||input.classList.contains('s7v5ArrivalQty')||input.classList.contains('s7v2DeliveredQty'))return input.dataset.unit||input.dataset.quantityUnit||'';
    return input.dataset.quantityUnit||'';
  }
  function quantityMinimumForInput(input,unit){
    if(!input)return null;
    /* These fields must be greater than zero. Their minimum must use the same
       base as their step or native browser validation will reject values such
       as 100 pcs as being off-step (0.001 + n * 1). */
    if(input.id==='manufacturingWorkMaterialQuantity'||input.id==='s7UsageQuantity'||input.classList.contains('s7RequirementQty')||input.classList.contains('procEasyArrivalQty')||input.classList.contains('s7v5ArrivalQty')||input.classList.contains('s7v2DeliveredQty')){
      return isTonnage(unit)?'0.001':'1';
    }
    return null;
  }
  function applyQuantityInputRule(input,unit){
    if(!input)return;
    const tonnage=isTonnage(unit);
    input.step=tonnage?'0.001':'1';
    const dynamicMin=quantityMinimumForInput(input,unit);
    if(dynamicMin!==null)input.min=dynamicMin;
    input.setAttribute('inputmode',tonnage?'decimal':'numeric');
  }
  function normaliseInput(input){
    if(!input)return true;
    const unit=unitForInput(input);
    applyQuantityInputRule(input,unit);
    if(input.value==='')return true;
    const n=Number(input.value);
    if(!Number.isFinite(n))return false;
    input.value=display(n,unit);
    return true;
  }
  function applyInputRules(root=document){
    root.querySelectorAll?.('.salesItemQty,.keyInfoItemQuantityInput,#manufacturingWorkQuantityDone,.salesItemTonnage,.keyInfoItemTonnageInput,#manufacturingWorkTonnageDone,#clInvOpening,#clInvReorder,#clInvAdjustQty,#manufacturingWorkMaterialQuantity,#s7UsageQuantity,.s7RequirementQty,.procEasyArrivalQty,.s7v5ArrivalQty,.s7v2DeliveredQty').forEach(input=>{
      const unit=unitForInput(input);
      applyQuantityInputRule(input,unit);
      if(!input.dataset.precisionFixBound){
        input.dataset.precisionFixBound='1';
        input.addEventListener('blur',()=>normaliseInput(input));
        input.addEventListener('change',()=>normaliseInput(input));
      }
    });
  }

  /* Normalise values immediately before existing form handlers read them. */
  document.addEventListener('submit',event=>{
    event.target?.querySelectorAll?.('input[type="number"]').forEach(input=>{
      if(input.matches('.salesItemQty,.keyInfoItemQuantityInput,#manufacturingWorkQuantityDone,.salesItemTonnage,.keyInfoItemTonnageInput,#manufacturingWorkTonnageDone,#clInvOpening,#clInvReorder,#clInvAdjustQty,#manufacturingWorkMaterialQuantity,#s7UsageQuantity,.s7RequirementQty,.procEasyArrivalQty,.s7v5ArrivalQty,.s7v2DeliveredQty'))normaliseInput(input);
    });
  },true);

  document.addEventListener('change',event=>{
    if(event.target?.matches?.('#clInvUnit,#manufacturingWorkMaterial,#s7UsageItem,.s7RequirementItem'))requestAnimationFrame(()=>applyInputRules(document));
  });

  const observer=new MutationObserver(()=>requestAnimationFrame(()=>applyInputRules(document)));
  observer.observe(document.documentElement,{childList:true,subtree:true});

  /* Repair any legacy decimal residue once.  This specifically fixes count-based stock
     such as 99.899999... by restoring it to a valid whole-piece quantity. */
  normaliseAllQuantityState();
  try{
    const key='clQuantityPrecisionFixV2';
    if(clStore.getItem(key)!=='1'){
      const result=typeof save==='function'?save():null;
      if(!result||result.ok!==false)clStore.setItem(key,'1');
    }
  }catch(_e){}
  requestAnimationFrame(()=>applyInputRules(document));
})();

;
/* cargoLinkProcurementPoEntryFixScript */
(function(){
  if(typeof window.procEasyOpen!=='function'||typeof window.procEasySaveOrder!=='function')return;

  const baseOpen=window.procEasyOpen;
  const baseSaveOrder=window.procEasySaveOrder;
  const drafts=new Map();

  function todayISO(){
    if(typeof localTodayISO==='function')return localTodayISO();
    const d=new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function requestSummary(request){
    const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
    const items=typeof s7v2RequestItems==='function'?s7v2RequestItems(request):[];
    const qtyText=items.map(item=>{
      const qty=typeof s7v2RequestedQuantity==='function'?s7v2RequestedQuantity(item):(item.requestedQty||item.quantity||'-');
      return `${escapeHtml(item.name||'-')} × ${qty} ${escapeHtml(item.unit||'')}`;
    }).join(' · ');
    return `<div class="procEasyModalSummary"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b><small>${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')} · ${tr('procEasyRequiredBy')}: ${escapeHtml(request.requiredBy||'-')}<br>${qtyText||'-'}</small></div>`;
  }
  function existingDownload(update){
    if(!update?.poDocumentName||!update?.poDocumentDataUrl)return '';
    return `<div class="procEasyDocRow"><span>${escapeHtml(tr('procEasyPOFile'))}: ${escapeHtml(update.poDocumentName)}</span><a class="btn mini alt" href="${update.poDocumentDataUrl}" download="${encodeURIComponent(update.poDocumentName)}">${tr('downloadProcurementDocument')}</a></div>`;
  }
  function currentDraft(request){
    const saved=request.procurementUpdate||{};
    const draft=drafts.get(request.id)||{};
    return {
      supplierName:draft.supplierName ?? saved.supplierName ?? '',
      orderId:draft.orderId ?? saved.orderId ?? '',
      orderDate:draft.orderDate ?? saved.orderDate ?? todayISO(),
      eta:draft.eta ?? saved.eta ?? saved.deliveryDate ?? '',
      poFile:draft.poFile||null,
      poFileName:draft.poFileName ?? saved.poDocumentName ?? ''
    };
  }
  function bodyHTML(request){
    const update=request.procurementUpdate||{};
    const d=currentDraft(request);
    const editing=['Ordered','InTransit'].includes(String(request.status||''));
    return `${requestSummary(request)}
      <div class="procPoSingleForm">
        <div class="procPoSingleHint"><b>${L==='zh'?'一次填写即可':'Enter once and save once'}</b><br>${L==='zh'?'所有采购订单资料都在同一页。输入内容会暂存在此窗口中，不会因为切换输入框而清空。':'All Purchase Order details are on one page. What you type is kept as a draft in this window and will not clear while you move between fields.'}</div>
        <div class="procPoSingleGrid">
          <div class="group"><label>${tr('supplierName')}</label><input id="procEasySupplier" value="${escapeHtml(d.supplierName)}" placeholder="${tr('supplierNamePh')}" autocomplete="off"></div>
          <div class="group"><label>${tr('purchaseOrderNumber')}</label><input id="procEasyPoNumber" value="${escapeHtml(d.orderId)}" placeholder="PO-2026-001" autocomplete="off"></div>
          <div class="group"><label>${tr('orderDate')}</label><input id="procEasyOrderDate" type="date" value="${escapeHtml(d.orderDate)}"></div>
          <div class="group"><label>${tr('estimatedGoodsArrival')}</label><input id="procEasyEta" type="date" value="${escapeHtml(d.eta)}"></div>
          <div class="group full procEasyUpload"><label>${tr('procEasyPOFile')} *</label><div class="filePickerRow"><input id="procEasyPoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="procEasyPoFile"><span>📄 ${tr('procEasyPOFile')}</span></label><div id="procEasyPoFileName" class="pickedFileName">${escapeHtml(d.poFileName)}</div></div>${existingDownload(update)}</div>
        </div>
        <div id="procPoDraftSaved" class="procPoDraftSaved"></div>
        <div class="procPoSingleActions"><button class="btn alt" type="button" onclick="procEasyClose()">${tr('procEasyClose')}</button><button id="procPoSingleSave" class="btn" type="button" onclick="procEasySaveOrder('${request.id}')">${tr(editing?'procEasySaveChanges':'procEasySaveOrder')}</button></div>
      </div>`;
  }
  function snapshotDraft(id){
    const request=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
    if(!request)return;
    const prior=drafts.get(id)||{};
    const next={
      ...prior,
      supplierName:$('#procEasySupplier')?.value||'',
      orderId:$('#procEasyPoNumber')?.value||'',
      orderDate:$('#procEasyOrderDate')?.value||'',
      eta:$('#procEasyEta')?.value||''
    };
    const file=$('#procEasyPoFile')?.files?.[0];
    if(file){next.poFile=file;next.poFileName=file.name;}
    drafts.set(id,next);
    const saved=$('#procPoDraftSaved');
    if(saved){saved.textContent=L==='zh'?'已暂存输入内容':'Draft kept';clearTimeout(snapshotDraft._t);snapshotDraft._t=setTimeout(()=>{if(saved.isConnected)saved.textContent='';},900);}
  }
  function bindDraft(id){
    ['procEasySupplier','procEasyPoNumber','procEasyOrderDate','procEasyEta'].forEach(inputId=>{
      const input=$(`#${inputId}`);if(!input)return;
      input.addEventListener('input',()=>snapshotDraft(id));
      input.addEventListener('change',()=>snapshotDraft(id));
    });
    const file=$('#procEasyPoFile');
    if(file)file.addEventListener('change',()=>{
      snapshotDraft(id);
      const chosen=file.files?.[0];
      const name=$('#procEasyPoFileName');
      if(name&&chosen)name.textContent=chosen.name;
    });
  }

  window.procEasyOpen=function(id,mode){
    if(mode!=='order')return baseOpen.apply(this,arguments);
    baseOpen.apply(this,arguments);
    const request=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
    if(!request)return;
    const body=$('#procEasyModalBody');
    if(!body)return;
    body.innerHTML=bodyHTML(request);
    if(typeof applyDateMinimums==='function')applyDateMinimums(body);
    bindDraft(id);
    requestAnimationFrame(()=>$('#procEasySupplier')?.focus());
  };

  window.procEasySaveOrder=async function(id){
    snapshotDraft(id);
    const draft=drafts.get(id)||{};
    const fileInput=$('#procEasyPoFile');
    // If a file was selected earlier in this same popup and the DOM input was
    // replaced for any reason, read it from the in-memory draft instead.
    let syntheticFileApplied=false;
    if(draft.poFile&&fileInput&&!fileInput.files?.length){
      try{
        const transfer=new DataTransfer();
        transfer.items.add(draft.poFile);
        fileInput.files=transfer.files;
        syntheticFileApplied=true;
      }catch(_){/* Browsers that block programmatic file assignment still retain the live input in normal use. */}
    }
    const saveBtn=$('#procPoSingleSave');
    if(saveBtn){saveBtn.disabled=true;saveBtn.dataset.oldText=saveBtn.textContent;saveBtn.textContent=L==='zh'?'正在保存…':'Saving…';}
    try{
      await baseSaveOrder(id);
      const request=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
      if(request&&['Ordered','InTransit'].includes(String(request.status||'')))drafts.delete(id);
    }finally{
      const still=$('#procPoSingleSave');
      if(still){still.disabled=false;still.textContent=still.dataset.oldText||tr('procEasySaveOrder');delete still.dataset.oldText;}
    }
  };
})();

;
/* cargoLinkClient2FAAutoBinding */
(function(){
  const CODE_STORAGE_KEY='clClientVerificationCodes';
  let clientVerificationCodes=[];
  try{const raw=JSON.parse(clStore.getItem(CODE_STORAGE_KEY)||'[]');clientVerificationCodes=Array.isArray(raw)?raw:[];}catch(_){clientVerificationCodes=[];}

  Object.assign(T.en,{
    clientRequestTitle:'Create Client Account',
    clientRequestSub:'Enter your project details and the 6-character verification code provided by Sales. A valid code creates and binds the account automatically.',
    requestBtn:'Create & Bind Account',
    sent:'Client account created and automatically bound to the project.',
    clientVerificationCode:'6-Character Verification Code',
    clientVerificationCodePh:'e.g. A7mK2q',
    clientVerificationHelp:'Paste the code provided by Sales. The Project ID is filled automatically; the code is valid for 24 hours.',
    invalidClientCode:'Invalid verification code or Project ID. No account was created.',
    usedClientCode:'This verification code has already been used or replaced. Ask Sales for a new code.',
    duplicateClientUsername:'This username is already in use. Please choose another username.',
    clientAccountCreateFailed:'The client account could not be saved. Please try again.',
    clientAccountLink:'Client Access',
    manageClientBinding:'Client Access & Binding',
    clientBindingPageSub:'Share the project verification code with the client. New client accounts bind automatically after a valid code is entered.',
    editClientBinding:'Rebind Client',
    rebindClient:'Rebind Client',
    generateClientCode:'Generate New Code',
    generateFirstClientCode:'Generate Code',
    copyClientCode:'Copy Code',
    codeCopied:'Verification code copied.',
    activeClientCode:'Active Code',
    noClientCode:'No Code Generated',
    usedClientCodeStatus:'Used',
    clientCodeGenerated:'Generated',
    clientCodeUsedBy:'Used By',
    clientCodeInstructions:'The code contains uppercase letters, lowercase letters and numbers. It is case-sensitive, one-time use, and tied to this Project ID.',
    clientRebindHelp:'Use Rebind Client only if the automatic client-project link needs to be repaired.',
    currentClientBinding:'Current Client',
    autoClientBinding:'Automatic Client Binding',
    autoClientBindingInfo:'Client selection is automatic. After the project is created, open Client Access to share its verification code.',
    codeGenerationFailed:'Unable to save the verification code. Please try again.'
  });
  Object.assign(T.zh,{
    clientRequestTitle:'创建客户账号',
    clientRequestSub:'请输入项目资料及销售部门提供的 6 位字符验证码。验证码正确后，系统会自动创建账号并绑定项目。',
    requestBtn:'创建并绑定账号',
    sent:'客户账号已创建并自动绑定到项目。',
    clientVerificationCode:'6 位字符验证码',
    clientVerificationCodePh:'例如 A7mK2q',
    clientVerificationHelp:'请输入销售部门提供的验证码。验证码区分大小写且只能使用一次。',
    invalidClientCode:'验证码或项目编号不正确。账号未创建。',
    usedClientCode:'该验证码已使用或已被新验证码取代。请向销售部门索取新验证码。',
    duplicateClientUsername:'该用户名已被使用，请选择其他用户名。',
    clientAccountCreateFailed:'客户账号无法保存，请重试。',
    clientAccountLink:'客户访问',
    manageClientBinding:'客户访问与绑定',
    clientBindingPageSub:'将项目验证码提供给客户。客户输入正确验证码创建账号后，系统会自动绑定项目。',
    editClientBinding:'重新绑定客户',
    rebindClient:'重新绑定客户',
    generateClientCode:'生成新验证码',
    generateFirstClientCode:'生成验证码',
    copyClientCode:'复制验证码',
    codeCopied:'验证码已复制。',
    activeClientCode:'有效验证码',
    noClientCode:'尚未生成验证码',
    usedClientCodeStatus:'已使用',
    clientCodeGenerated:'生成时间',
    clientCodeUsedBy:'使用账号',
    clientCodeInstructions:'验证码包含大写字母、小写字母和数字，区分大小写，只能使用一次，并与该项目编号绑定。',
    clientRebindHelp:'只有自动绑定发生错误时才使用“重新绑定客户”。',
    currentClientBinding:'当前客户',
    autoClientBinding:'自动客户绑定',
    autoClientBindingInfo:'客户绑定将自动完成。项目创建后，请到“客户访问”页面将验证码提供给客户。',
    codeGenerationFailed:'无法保存验证码，请重试。'
  });

  function persistCodes(){
    try{clStore.setItem(CODE_STORAGE_KEY,JSON.stringify(clientVerificationCodes));return true;}catch(error){console.error('Client verification code save failed:',error);return false;}
  }
  function projectGroupKey(task){return task?(task.groupId||task.id):'';}
  function currentCodeForTask(task){
    const groupKey=projectGroupKey(task);
    return clientVerificationCodes.slice().reverse().find(item=>item.groupId===groupKey)||null;
  }
  function activeCodeForTask(task){
    const groupKey=projectGroupKey(task);
    return clientVerificationCodes.slice().reverse().find(item=>item.groupId===groupKey&&item.active&&!item.usedAt)||null;
  }
  function randomIndex(max){
    if(globalThis.crypto?.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%max;}
    return Math.floor(Math.random()*max);
  }
  function pick(pool){return pool[randomIndex(pool.length)];}
  function makeVerificationCode(){
    const upper='ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower='abcdefghijkmnopqrstuvwxyz';
    const number='23456789';
    const all=upper+lower+number;
    const chars=[pick(upper),pick(lower),pick(number),pick(all),pick(all),pick(all)];
    for(let i=chars.length-1;i>0;i--){const j=randomIndex(i+1);[chars[i],chars[j]]=[chars[j],chars[i]];}
    return chars.join('');
  }
  function uniqueCode(){
    let code='';
    do{code=makeVerificationCode();}while(clientVerificationCodes.some(item=>item.active&&item.code===code));
    return code;
  }
  function invalidateProjectCodes(groupId,reason='regenerated'){
    clientVerificationCodes.forEach(item=>{if(item.groupId===groupId&&item.active){item.active=false;item.invalidatedAt=nowStamp();item.invalidatedReason=reason;}});
  }
  function createCodeForTask(taskId,silent=false){
    const task=salesProjectTasks.find(item=>item.id===taskId);
    if(!task||!(isSalesUser()||isAdminUser()))return null;
    const groupId=projectGroupKey(task);
    const previousCodes=clientVerificationCodes.map(item=>({...item}));
    invalidateProjectCodes(groupId,'regenerated');
    const entry={
      id:`CVC-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
      groupId,
      projectId:task.projectId||'',
      code:uniqueCode(),
      active:true,
      generatedAt:nowStamp(),
      generatedBy:me?.u||'Sales',
      usedAt:'',
      usedBy:''
    };
    clientVerificationCodes.push(entry);
    if(!persistCodes()){
      clientVerificationCodes=previousCodes;
      if(!silent)showRequirementToast(tr('codeGenerationFailed'));
      return null;
    }
    if(!silent){showSuccessToast(`${tr('activeClientCode')}: ${entry.code}`);renderAdmin('bindClient',{preserveScroll:true,animate:false});}
    return entry;
  }
  window.generateClientVerificationCode=createCodeForTask;

  function ensureCodeForTask(task){return activeCodeForTask(task)||createCodeForTask(task.id,true)||currentCodeForTask(task);}
  // Expose the code helpers for later Client Access UI modules. The compact binding
  // page is defined in a separate script block and must not depend on this IIFE's
  // private lexical scope.
  window.currentCodeForTask=currentCodeForTask;
  window.activeCodeForTask=activeCodeForTask;
  window.ensureCodeForTask=ensureCodeForTask;
  window.clientBindingProjectGroupKey=projectGroupKey;
  function copyTextFallback(value){
    const input=document.createElement('textarea');input.value=value;input.setAttribute('readonly','');input.style.position='fixed';input.style.opacity='0';document.body.appendChild(input);input.select();
    try{document.execCommand('copy');}catch(_){ }input.remove();
  }
  window.copyClientVerificationCode=async function(taskId){
    const task=salesProjectTasks.find(item=>item.id===taskId);if(!task)return;
    const entry=activeCodeForTask(task)||ensureCodeForTask(task);if(!entry?.code)return;
    try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(entry.code);else copyTextFallback(entry.code);}catch(_){copyTextFallback(entry.code);}
    showSuccessToast(tr('codeCopied'));
  };

  // Client binding is automatic during account creation, so the Sales project form only displays the current state.
  renderSalesClientPicker=function(){
    const picker=$('#salesClientPicker');if(!picker)return;
    const editTask=salesProjectTasks.find(t=>t.id===salesEditId);
    const current=editTask?.clientAccount||salesFormDraft?.clientAccount||'';
    // Client binding is handled separately through the verification-code page.
    // Keep the existing binding as a hidden value while removing the unnecessary
    // Client Access section from the Create/Edit Project form.
    picker.innerHTML=`<input type="radio" name="salesClientAccountRadio" value="${escapeHtml(current)}" checked style="display:none">`;
    const group=picker.closest('.group');
    if(group)group.style.display='none';
  };

  bindClientManagementHTML=function(){
    const q=(bindClientPageSearch||'').trim().toLowerCase();
    const tasks=groupedSalesTasksForCreator().filter(task=>`${task.projectId} ${task.title} ${task.clientAccount||''}`.toLowerCase().includes(q));
    return `<div class="card"><div class="chatTopBar"><div class="panelTitle"><h3>${tr('manageClientBinding')}</h3><p>${tr('clientBindingPageSub')}</p></div><div id="bindClientPageSearchWrap" class="chatSearchMini"><span class="searchMiniIcon">🔎</span><input id="bindClientPageSearchInput" placeholder="${tr('searchClientPh')}" aria-label="${tr('search')}" value="${escapeHtml(bindClientPageSearch)}"></div></div><div class="clientAutoBindNotice">${tr('clientCodeInstructions')}<br>${tr('clientRebindHelp')}</div>${tasks.length?`<div class="clientCodeBoard">${tasks.map(task=>{
      const entry=ensureCodeForTask(task);
      const isActive=!!entry?.active&&!entry?.usedAt;
      const codeText=isActive?entry.code:'------';
      const status=isActive?tr('activeClientCode'):(entry?.usedAt?tr('usedClientCodeStatus'):tr('noClientCode'));
      return `<div class="clientCodeCard"><div class="clientCodeTop"><div class="clientCodeTitle"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${tr('taskDeadline')}: ${escapeHtml(task.deadline||'-')}</small></div><span class="clientCodeStatus ${isActive?'active':'used'}">${escapeHtml(status)}</span></div><div class="clientCodeBody"><div class="clientCodeBox"><span>${tr('activeClientCode')}</span><div class="clientCodeValue"><code>${escapeHtml(codeText)}</code>${isActive?`<button class="btn mini alt" type="button" onclick="copyClientVerificationCode('${task.id}')">${tr('copyClientCode')}</button>`:''}</div></div><div class="clientCodeMeta"><div><span>${tr('currentClientBinding')}</span><b>${escapeHtml(task.clientAccount||'-')}</b></div><div><span>${entry?.usedAt?tr('clientCodeUsedBy'):tr('clientCodeGenerated')}</span><b>${escapeHtml(entry?.usedAt?(entry.usedBy||'-'):(entry?.generatedAt||'-'))}</b></div></div></div><div class="clientCodeActions"><button class="btn mini" type="button" onclick="generateClientVerificationCode('${task.id}')">${tr(isActive?'generateClientCode':'generateFirstClientCode')}</button><button class="btn mini alt" type="button" onclick="openBindClientModal('${task.id}')">${tr('rebindClient')}</button><button class="btn mini alt" type="button" onclick="openTaskWorkspace('${task.id}')">${tr('openTask')}</button></div></div>`;
    }).join('')}</div>`:`<p class="muted">${tr('noData')}</p>`}</div>`;
  };

  // Manual Sales rebind remains available as a repair function and invalidates any outstanding code.
  saveBoundClient=function(){
    const selected=$('input[name="bindClientRadio"]:checked')?.value||'';
    if(!currentBindClientTaskId){showMsg($('#bindClientMsg'),tr('selectClientAccountError'));return;}
    const task=salesProjectTasks.find(t=>t.id===currentBindClientTaskId);if(!task)return;
    const groupKey=projectGroupKey(task);
    salesProjectTasks.forEach(t=>{if(projectGroupKey(t)===groupKey)t.clientAccount=selected;});
    invalidateProjectCodes(groupKey,'manual-rebind');
    const result=save();
    persistCodes();
    if(result?.ok===false){showMsg($('#bindClientMsg'),tr('clientAccountCreateFailed'));return;}
    showMsg($('#bindClientMsg'),tr('clientBindSaved'));
    setTimeout(()=>{closeBindClientModal();renderAdmin('bindClient');},350);
  };

  function exactProjectForCode(projectId,code){
    const project=String(projectId||'').trim().toLowerCase();
    const typed=String(code||'').trim();
    const record=clientVerificationCodes.slice().reverse().find(item=>item.active&&!item.usedAt&&String(item.projectId||'').trim().toLowerCase()===project&&item.code===typed);
    if(!record)return null;
    const task=salesProjectTasks.find(item=>projectGroupKey(item)===record.groupId&&String(item.projectId||'').trim().toLowerCase()===project);
    return task?{record,task}:null;
  }
  function hasInactiveMatchingCode(projectId,code){
    const project=String(projectId||'').trim().toLowerCase(),typed=String(code||'').trim();
    return clientVerificationCodes.some(item=>String(item.projectId||'').trim().toLowerCase()===project&&item.code===typed&&(!item.active||item.usedAt));
  }


  // Refresh translated static UI now that the new keys are registered.
  try{setLang(L);}catch(_){ }
})();

;
/* cargoLinkProcurementPoStatusRepair */
/* Final Procurement PO state repair.
   A successfully saved PO is the source of truth even if an older/stale request.status
   is later restored by another tab or legacy workflow. */
(function(){
  function poLooksSaved(request){
    if(!request)return false;
    const u=request.procurementUpdate||{};
    return !!(
      String(u.orderId||'').trim() &&
      String(u.supplierName||'').trim() &&
      String(u.orderDate||'').trim() &&
      String(u.eta||u.deliveryDate||'').trim() &&
      (window.CL_VIDEO_DEMO_NO_DOCUMENTS || String(u.poDocumentDataUrl||'').trim() || String(u.poDocumentName||'').trim())
    );
  }
  function taskPoForRequest(request){
    if(!request||typeof salesProjectTasks==='undefined')return null;
    const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):
      salesProjectTasks.find(t=>(t.groupId||t.id)===request.groupId);
    return task?.procurementUpdate||null;
  }
  function mergeTaskPoBack(request){
    if(!request)return false;
    const current=request.procurementUpdate||{};
    if(poLooksSaved(request))return false;
    const taskUpdate=taskPoForRequest(request);
    if(!taskUpdate)return false;
    const candidate={...taskUpdate,...current};
    const probe={...request,procurementUpdate:candidate};
    if(!poLooksSaved(probe))return false;
    request.procurementUpdate=candidate;
    return true;
  }
  function repairOne(request){
    if(!request)return false;
    let changed=mergeTaskPoBack(request);
    const status=String(request.status||'Submitted');
    const terminal=['Arrived','Delivered','Received','Completed','Cancelled'];
    if(!terminal.includes(status)&&poLooksSaved(request)&&!['Ordered','InTransit'].includes(status)){
      request.status='Ordered';
      request.urgent=false;
      request.procurementUpdate={...(request.procurementUpdate||{}),status:'Ordered'};
      changed=true;
    }
    return changed;
  }
  function repairAll(persist=true){
    if(typeof s7MaterialRequests==='undefined')return false;
    let changed=false;
    s7MaterialRequests.forEach(request=>{
      const isPurchase=typeof s7v2IsPurchaseRequest==='function'?s7v2IsPurchaseRequest(request):!!request?.isPurchaseRequest;
      if(isPurchase&&repairOne(request))changed=true;
    });
    if(changed&&persist&&typeof save==='function'){
      const result=save();
      if(result?.ok===false&&typeof showRequirementToast==='function'){
        showRequirementToast(typeof L!=='undefined'&&L==='zh'
          ?'采购订单已输入，但状态无法保存。请检查网络连接后重试。'
          :'The PO details were entered, but CargoLink could not persist the status. Check the current workspace and try again.');
      }
    }
    return changed;
  }
  window.clRepairProcurementPoStatuses=repairAll;

  /* Repair old requests immediately when this version first opens. */
  try{repairAll(true);}catch(error){console.warn('CargoLink PO status repair failed',error);}

  /* Always repair stale PO states before Procurement pages/dashboard are rendered. */
  if(typeof renderAdmin==='function'){
    const baseRenderAdmin=renderAdmin;
    renderAdmin=function(p,options={}){
      try{
        const target=typeof normalizePage==='function'?normalizePage(p):p;
        if(typeof me!=='undefined'&&me&&typeof isProcurementUser==='function'&&isProcurementUser()&&(target==='inventory'||target==='dash'))repairAll(true);
      }catch(error){console.warn('CargoLink pre-render PO repair failed',error);}
      return baseRenderAdmin.call(this,p,options);
    };
  }

  /* Make PO save atomic from the user's point of view: after a successful save,
     force + verify Ordered before the page is redrawn. */
  if(typeof window.procEasySaveOrder==='function'){
    const baseSaveOrder=window.procEasySaveOrder;
    window.procEasySaveOrder=async function(id){
      await baseSaveOrder.apply(this,arguments);
      const request=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
      if(!request)return;
      if(poLooksSaved(request)){
        const status=String(request.status||'');
        if(!['Ordered','InTransit','Arrived','Delivered','Received','Completed'].includes(status)){
          request.status='Ordered';
        }
        request.urgent=false;
        request.procurementUpdate={...(request.procurementUpdate||{}),status:['Arrived','Delivered','Received','Completed'].includes(String(request.status||''))?request.status:'Ordered'};
        const result=typeof save==='function'?save():{ok:true};
        if(result?.ok!==false){
          try{
            const stored=JSON.parse(clStore.getItem('clMaterialRequests')||'[]');
            const savedRequest=Array.isArray(stored)?stored.find(item=>item.id===id):null;
            if(savedRequest&&poLooksSaved(savedRequest)&&['Submitted','Sourcing',''].includes(String(savedRequest.status||''))){
              savedRequest.status='Ordered';
              savedRequest.urgent=false;
              savedRequest.procurementUpdate={...(savedRequest.procurementUpdate||{}),status:'Ordered'};
              /* Only this lightweight status repair is written directly. File payloads are
                 already compacted by the normal CargoLink save before reaching this point. */
              clStore.setItem('clMaterialRequests',JSON.stringify(stored));
            }
          }catch(error){console.warn('CargoLink PO persistence verification failed',error);}
        }
        if(typeof procEasyClose==='function')procEasyClose();
        if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
      }
    };
  }

  /* When another tab changes Procurement data, repair a stale Submitted state after sync. */
  window.addEventListener('cargo-cloud-compat',event=>{
    if(event.key!=='clMaterialRequests'&&event.key!=='clSalesProjectTasks')return;
    setTimeout(()=>{
      try{
        repairAll(true);
        if(typeof me!=='undefined'&&me&&typeof isProcurementUser==='function'&&isProcurementUser()&&typeof page!=='undefined'&&(page==='inventory'||page==='dash')){
          renderAdmin(page,{preserveScroll:true,animate:false});
        }
      }catch(error){console.warn('CargoLink cross-tab PO repair failed',error);}
    },80);
  });
})();

;
/* cargoLinkClientScrollPerformanceFixScript */
(function(){
  if(window.__cargoLinkClientScrollPerformanceFix)return;
  window.__cargoLinkClientScrollPerformanceFix=true;

  let clientScrolling=false;
  let scrollEndTimer=null;
  let pendingClientLiveRefresh=false;
  let scrollRaf=0;

  function systemPage(){return document.getElementById('systemPage');}
  function clientModeActive(){
    try{return !!(typeof me!=='undefined'&&me&&typeof isClientUser==='function'&&isClientUser());}
    catch(_){return false;}
  }
  function syncClientPerformanceClass(){
    const app=systemPage();
    if(!app)return;
    app.classList.toggle('clientPerformanceMode',clientModeActive());
    if(!clientModeActive())app.classList.remove('clientIsScrolling');
  }

  function markClientScrolling(){
    if(!clientModeActive())return;
    const app=systemPage();
    if(!app||app.classList.contains('hide'))return;
    clientScrolling=true;
    if(!scrollRaf){
      scrollRaf=requestAnimationFrame(()=>{
        scrollRaf=0;
        app.classList.add('clientIsScrolling');
      });
    }
    clearTimeout(scrollEndTimer);
    scrollEndTimer=setTimeout(()=>{
      clientScrolling=false;
      app.classList.remove('clientIsScrolling');
      if(pendingClientLiveRefresh){
        pendingClientLiveRefresh=false;
        try{clientRefreshBase?.();}catch(error){console.warn('CargoLink deferred client refresh failed',error);}
      }
    },110);
  }

  window.addEventListener('scroll',markClientScrolling,{passive:true});
  document.getElementById('content')?.addEventListener('scroll',markClientScrolling,{passive:true});

  /* Every final render goes through this wrapper, including dashboard, project detail,
     language changes and live updates. This guarantees the fast client-only styling is
     enabled immediately after login and removed for staff accounts. */
  if(typeof renderAdmin==='function'){
    const clientRenderBase=renderAdmin;
    renderAdmin=function(p,options={}){
      syncClientPerformanceClass();
      return clientRenderBase.call(this,p,options);
    };
  }

  /* A live update can replace most of #content. If that happens while the user is
     physically scrolling, the browser has to lay out the whole client portal mid-frame.
     Defer only the client page redraw until scrolling has stopped for ~110 ms. Chat,
     calendar and notification modals still refresh immediately. */
  let clientRefreshBase=null;
  if(typeof refreshLiveUI==='function'){
    clientRefreshBase=refreshLiveUI;
    refreshLiveUI=function(){
      syncClientPerformanceClass();
      const modalOpen=!!document.querySelector('.modal.show');
      if(clientModeActive()&&clientScrolling&&!modalOpen){
        try{typeof updateNotificationBadge==='function'&&updateNotificationBadge();}catch(_){ }
        pendingClientLiveRefresh=true;
        return;
      }
      return clientRefreshBase.apply(this,arguments);
    };
  }

  /* The client dashboard can contain many status rows. Disable automatic entrance
     animation work for client-only renders; staff dashboard animations are unchanged. */
  if(typeof animateViewMount==='function'){
    const clientAnimateBase=animateViewMount;
    animateViewMount=function(){
      if(clientModeActive())return;
      return clientAnimateBase.apply(this,arguments);
    };
  }

  syncClientPerformanceClass();
})();

;
/* cargoLinkProcurementGoodsReceiptOneClickFix */
/* Procurement one-click receipt fix.
   Keeps live sync paused for the entire async DO -> inventory -> persistence transaction,
   prevents duplicate submissions, and verifies the saved Received state before redrawing. */
(()=>{
  if(window.__cargoLinkProcurementGoodsReceiptOneClickFix)return;
  window.__cargoLinkProcurementGoodsReceiptOneClickFix=true;
  const receiptLocks=new Set();

  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const actor=()=>((typeof me!=='undefined'&&me?.u)||'Procurement');
  const stamp=()=>typeof nowStamp==='function'?nowStamp():new Date().toISOString();
  const reqById=id=>typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
  const reqItems=request=>typeof s7v2RequestItems==='function'?s7v2RequestItems(request):Array.isArray(request?.items)?request.items:[];
  const requestedQty=item=>typeof s7v2RequestedQuantity==='function'?s7v2RequestedQuantity(item):Number(item?.requestedQty??item?.requiredQty??item?.quantity??0);
  const normQty=(value,unit)=>typeof clQuantityNormalise==='function'?clQuantityNormalise(value,unit):Number(value);
  const isTonnage=unit=>typeof clQuantityIsTonnage==='function'?clQuantityIsTonnage(unit):/\b(?:t|mt|tons?|tonnes?|tonnage)\b/i.test(String(unit||''));

  function setReceiptButtonBusy(busy){
    const selectors=['#procWizardSave','button[onclick*="procEasyMarkArrived"]'];
    document.querySelectorAll(selectors.join(',')).forEach(btn=>{
      if(busy){
        if(!btn.dataset.clReceiptOldText)btn.dataset.clReceiptOldText=btn.textContent||'';
        btn.disabled=true;
        btn.textContent=(typeof L!=='undefined'&&L==='zh')?'正在确认收货…':'Confirming receipt…';
      }else{
        btn.disabled=false;
        if(btn.dataset.clReceiptOldText){btn.textContent=btn.dataset.clReceiptOldText;delete btn.dataset.clReceiptOldText;}
      }
    });
  }

  function collectArrivalItems(request){
    const rows=[...document.querySelectorAll('.procEasyQtyRow')];
    if(!rows.length)return reqItems(request).map(item=>({itemId:item.id,deliveredQty:normQty(requestedQty(item),item.unit||'pcs')}));
    const result=[];
    for(const row of rows){
      const item=reqItems(request).find(x=>String(x.id)===String(row.dataset.itemId));
      const input=row.querySelector('.procEasyArrivalQty');
      const unit=item?.unit||input?.dataset?.unit||'pcs';
      const raw=Number(input?.value);
      if(!Number.isFinite(raw)||raw<=0){
        input?.focus();
        if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'实际到货数量必须大于 0。':'Delivered quantity must be greater than 0.');
        return null;
      }
      if(!isTonnage(unit)&&!Number.isInteger(raw)){
        input?.focus();
        if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'件数必须是整数；只有吨位可以使用小数。':'Piece quantities must be whole numbers. Decimals are only allowed for tonnage.');
        return null;
      }
      result.push({itemId:row.dataset.itemId,deliveredQty:normQty(raw,unit)});
    }
    return result;
  }

  async function readDeliveryOrder(previous){
    const input=document.querySelector('#procEasyDoFile');
    const file=input?.files?.[0]||null;
    if(!file)return {name:previous?.doDocumentName||'',dataUrl:previous?.doDocumentDataUrl||''};
    const dataUrl=typeof readFileAsDataUrl==='function'?await readFileAsDataUrl(file):'';
    return {name:file.name,dataUrl};
  }

  function inventoryForRequestItem(request,item){
    let inventory=typeof s7InventoryItem==='function'?s7InventoryItem(item.inventoryItemId):null;
    if(!inventory&&typeof s7InventoryForOffice==='function'){
      inventory=s7InventoryForOffice(request.office).find(stock=>String(stock.name||'').trim().toLowerCase()===String(item.name||'').trim().toLowerCase())||null;
    }
    return inventory;
  }

  function postInventoryOnce(request,update,receivedAt,receivedBy){
    if(request.inventoryPostedAt||request.inventoryPreviouslyUpdated)return;
    const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
    for(const item of reqItems(request)){
      const delivered=update.items.find(x=>String(x.itemId)===String(item.id));
      const qty=normQty(delivered?.deliveredQty??item.receivedQty??requestedQty(item),item.unit||'pcs');
      if(!(qty>0))continue;
      let inventory=inventoryForRequestItem(request,item);
      if(!inventory){
        inventory={
          id:`INV-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          code:typeof s7v2AutoInventoryCode==='function'?s7v2AutoInventoryCode(request.office):`INV-${Date.now()}`,
          name:item.name,
          unit:item.unit||'pcs',office:request.office,totalStock:0,reservedStock:0,reorderLevel:0,
          createdAt:receivedAt,createdBy:receivedBy
        };
        if(typeof s7InventoryItems!=='undefined')s7InventoryItems.push(inventory);
      }
      inventory.totalStock=normQty(Number(inventory.totalStock||0)+qty,inventory.unit||item.unit||'pcs');
      inventory.updatedAt=receivedAt;inventory.updatedBy=receivedBy;
      item.inventoryItemId=inventory.id;item.receivedQty=qty;
      if(typeof s7AddMovement==='function')s7AddMovement(inventory,{
        type:typeof tr==='function'?tr('purchaseReceipt'):'Procurement Receipt',
        totalDelta:qty,task,remarks:`${request.projectId||'-'} · ${update.orderId||request.id}`,by:receivedBy
      });
    }
    request.inventoryPostedAt=receivedAt;
    request.inventoryPostedBy=receivedBy;
  }

  function applyReceiptState(request,update,receivedAt,receivedBy){
    request.procurementUpdate={...update,status:'Received',updatedAt:receivedAt,updatedBy:receivedBy};
    request.status='Received';request.urgent=false;
    request.arrivedAt=request.arrivedAt||receivedAt;request.arrivedBy=request.arrivedBy||receivedBy;
    request.receivedAt=receivedAt;request.receivedBy=receivedBy;
    request.receivedByProcurement=true;request.receivedByManufacturing=true;
    postInventoryOnce(request,request.procurementUpdate,receivedAt,receivedBy);

    if(typeof salesProjectTasks!=='undefined')salesProjectTasks.forEach(entry=>{
      const matches=typeof s7v2TaskKey==='function'?s7v2TaskKey(entry)===request.groupId:(entry.groupId||entry.id)===request.groupId;
      if(!matches)return;
      entry.procurementUpdate={
        ...(entry.procurementUpdate||{}),...request.procurementUpdate,
        itemsReceivedByManufacturing:true,itemsReceivedBy:receivedBy,itemsReceivedAt:receivedAt,
        goodsReceiptConfirmedByProcurement:true,goodsReceiptConfirmedBy:receivedBy,goodsReceiptConfirmedAt:receivedAt,
        purchaseRequestId:request.id
      };
      entry.cargoUpdatedAt=receivedAt;
    });
    if(typeof procurementTasks!=='undefined')procurementTasks.forEach(entry=>{
      if((entry.linkedSalesGroupId||entry.linkedSalesTaskId)===request.groupId && (typeof s7Office!=='function'||s7Office(entry.office)===s7Office(request.office)))entry.status='Completed';
    });
    if(typeof calItems!=='undefined')calItems=calItems.filter(item=>!(item.source==='procurementDelivery'&&item.purchaseRequestId===request.id));
  }

  function storedReceiptIsComplete(id){
    try{
      const stored=JSON.parse(clStore.getItem('clMaterialRequests')||'[]');
      const r=Array.isArray(stored)?stored.find(x=>x.id===id):null;
      return !!r&&r.status==='Received'&&!!r.inventoryPostedAt&&!!r.procurementUpdate?.doDocumentName;
    }catch(_){return false;}
  }

  async function persistAndVerify(id){
    let last=null;
    for(let attempt=0;attempt<3;attempt++){
      last=typeof save==='function'?save():{ok:true};
      if(last?.ok===false)return last;
      if(storedReceiptIsComplete(id))return {ok:true};
      await wait(60*(attempt+1));
    }
    return {ok:storedReceiptIsComplete(id),error:last?.error||null};
  }

  window.procEasyMarkArrived=async function(id){
    if(receiptLocks.has(id))return;
    const request=reqById(id);
    if(!request)return;
    if(request.status==='Received'){
      if(typeof procEasyClose==='function')procEasyClose();
      try{procEasyTab='history';}catch(_){ }
      if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
      return;
    }
    if(typeof s7v2CanProcessRequest==='function'&&!s7v2CanProcessRequest(request))return;
    if(!['Ordered','InTransit'].includes(String(request.status||'')))return;
    const previous=request.procurementUpdate||{};
    if((!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!previous.poDocumentDataUrl)||!previous.orderId||!previous.eta){
      if(typeof showRequirementToast==='function')showRequirementToast(typeof tr==='function'?tr('saveOrderFirst'):'Save the purchase order first.');
      return;
    }
    const items=collectArrivalItems(request);if(!items)return;

    receiptLocks.add(id);setReceiptButtonBusy(true);
    if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(45000);
    try{
      const delivery=await readDeliveryOrder(previous);
      /* readFileAsDataUrl may internally complete an IndexedDB backup. Re-arm here so
         no live-sync cycle can replace s7MaterialRequests before this transaction commits. */
      if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(45000);
      if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!delivery.dataUrl){
        if(typeof showRequirementToast==='function')showRequirementToast(typeof tr==='function'?tr('doRequired'):'Upload the Delivery Order first.');
        return;
      }

      const receivedAt=stamp(),receivedBy=actor();
      const update={...previous,doDocumentName:delivery.name,doDocumentDataUrl:delivery.dataUrl,items,status:'Received',updatedAt:receivedAt,updatedBy:receivedBy};
      applyReceiptState(request,update,receivedAt,receivedBy);

      if(typeof s7v2SyncRequestFile==='function')s7v2SyncRequestFile(request,update.doDocumentName,update.doDocumentDataUrl,'Delivery Order','deliveryOrderDocument');
      const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
      if(task&&typeof s7v2SyncProcurementCalendar==='function')s7v2SyncProcurementCalendar(request,task);
      if(task&&typeof s7ProjectUpdate==='function'&&!request.receiptProjectUpdateLoggedAt){
        s7ProjectUpdate(task,{
          type:'procurementItemsReceived',stage:'Manufacturing',deliveryDate:update.eta||update.deliveryDate||'',
          procurementItems:reqItems(request).map(item=>({name:item.name,quantity:item.receivedQty||requestedQty(item)})),receivedByDepartment:'Procurement'
        });
        request.receiptProjectUpdateLoggedAt=receivedAt;
      }

      const result=await persistAndVerify(id);
      if(result?.ok===false){
        if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'收货资料未能保存。请检查网络连接后重试。':'Goods receipt could not be saved. Check the current workspace and try again.');
        return;
      }

      if(typeof procEasyClose==='function')procEasyClose();
      try{procEasyTab='history';}catch(_){ }
      if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
      if(typeof showSuccessToast==='function')showSuccessToast((typeof L!=='undefined'&&L==='zh')?'货物已收货，库存已一次完成更新。':'Goods received. Inventory updated successfully in one step.');
    }catch(error){
      console.error('CargoLink one-click goods receipt failed:',error);
      if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'确认收货时发生错误，请重试。':'An error occurred while confirming receipt. Please try again.');
    }finally{
      receiptLocks.delete(id);setReceiptButtonBusy(false);
      if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(1800);
    }
  };
})();

;
/* cargoLinkCompactClientBindingScript */
(function(){
  let clientBindingProjectFilter='ongoing';
  Object.assign(T.en,{
    clientBindOngoing:'Ongoing',
    clientBindCompleted:'Completed',
    clientBindAll:'All',
    clientBindCompactHelp:'Verification codes are one-time use. Use Rebind only when the automatic client link needs to be repaired.',
    clientBindNoOngoing:'No ongoing projects match your search.',
    clientBindNoCompleted:'No completed projects match your search.',
    clientBindNoProjects:'No projects match your search.',
    clientBindBoundClient:'Client',
    clientBindCode:'Code',
    clientBindResults:'projects shown'
  });
  Object.assign(T.zh,{
    clientBindOngoing:'进行中',
    clientBindCompleted:'已完成',
    clientBindAll:'全部',
    clientBindCompactHelp:'验证码只能使用一次。只有自动客户绑定出现问题时才使用“重新绑定客户”。',
    clientBindNoOngoing:'没有符合搜索条件的进行中项目。',
    clientBindNoCompleted:'没有符合搜索条件的已完成项目。',
    clientBindNoProjects:'没有符合搜索条件的项目。',
    clientBindBoundClient:'客户',
    clientBindCode:'验证码',
    clientBindResults:'个项目'
  });

  function isCompletedClientBindingProject(task){
    if(!task)return false;
    const status=String(task.status||'').toLowerCase();
    const cargo=typeof taskCargoStatus==='function'?String(taskCargoStatus(task)||'').toLowerCase():String(task.cargoStatus||'').toLowerCase();
    return status==='completed'||cargo==='delivered';
  }
  function stageLabelForBinding(task){
    if(isCompletedClientBindingProject(task))return tr('clientBindCompleted');
    try{
      const stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'Inquiry');
      const key=typeof taskCargoStageKey==='function'?taskCargoStageKey(stage):'';
      const label=key?tr(key):stage;
      return label&&label!==key?label:(stage||tr('clientBindOngoing'));
    }catch(_){return tr('clientBindOngoing');}
  }
  function sortClientBindingTasks(tasks,completed){
    return tasks.slice().sort((a,b)=>{
      if(completed){
        const av=String(a.cargoUpdatedAt||a.completedAt||a.createdAt||'');
        const bv=String(b.cargoUpdatedAt||b.completedAt||b.createdAt||'');
        return bv.localeCompare(av);
      }
      const ad=String(a.deadline||'9999-12-31'),bd=String(b.deadline||'9999-12-31');
      if(ad!==bd)return ad.localeCompare(bd);
      return String(b.createdAt||'').localeCompare(String(a.createdAt||''));
    });
  }
  window.setClientBindingProjectFilter=function(value){
    clientBindingProjectFilter=['ongoing','completed','all'].includes(value)?value:'ongoing';
    if(typeof renderAdmin==='function')renderAdmin('bindClient',{preserveScroll:false,animate:false});
  };

  bindClientManagementHTML=function(){
    const allTasks=typeof groupedSalesTasksForCreator==='function'?groupedSalesTasksForCreator():[];
    const ongoing=allTasks.filter(task=>!isCompletedClientBindingProject(task));
    const completed=allTasks.filter(isCompletedClientBindingProject);
    const q=(bindClientPageSearch||'').trim().toLowerCase();
    let pool=clientBindingProjectFilter==='completed'?completed:(clientBindingProjectFilter==='all'?allTasks:ongoing);
    pool=pool.filter(task=>{
      const entry=typeof currentCodeForTask==='function'?currentCodeForTask(task):null;
      return `${task.projectId||''} ${task.title||''} ${task.clientAccount||''} ${task.deadline||''} ${entry?.code||''}`.toLowerCase().includes(q);
    });
    pool=sortClientBindingTasks(pool,clientBindingProjectFilter==='completed');

    const tabs=`<div class="clientBindTabs" role="tablist" aria-label="${escapeHtml(tr('manageClientBinding'))}">
      <button class="clientBindTab ${clientBindingProjectFilter==='ongoing'?'active':''}" type="button" onclick="setClientBindingProjectFilter('ongoing')">${tr('clientBindOngoing')}<span class="clientBindTabCount">${ongoing.length}</span></button>
      <button class="clientBindTab ${clientBindingProjectFilter==='completed'?'active':''}" type="button" onclick="setClientBindingProjectFilter('completed')">${tr('clientBindCompleted')}<span class="clientBindTabCount">${completed.length}</span></button>
      <button class="clientBindTab ${clientBindingProjectFilter==='all'?'active':''}" type="button" onclick="setClientBindingProjectFilter('all')">${tr('clientBindAll')}<span class="clientBindTabCount">${allTasks.length}</span></button>
    </div>`;

    const cards=pool.map(task=>{
      const entry=ensureCodeForTask(task);
      const isActive=!!entry?.active&&!entry?.usedAt;
      const completedProject=isCompletedClientBindingProject(task);
      const codeText=isActive?(entry?.code||'------'):(entry?.usedAt?tr('usedClientCodeStatus'):'------');
      const binding=task.clientAccount||'-';
      const codeMeta=entry?.usedAt?(entry.usedBy||binding||'-'):(entry?.generatedAt||'-');
      const projectState=completedProject?tr('clientBindCompleted'):stageLabelForBinding(task);
      return `<article class="clientBindTile">
        <div class="clientBindTileTop">
          <div class="clientBindTileTitle"><b title="${escapeHtml(`${task.projectId||'-'} · ${task.title||''}`)}">${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${tr('taskDeadline')}: ${escapeHtml(task.deadline||'-')}</small></div>
          <span class="clientBindProjectState ${completedProject?'completed':'ongoing'}">${escapeHtml(projectState)}</span>
        </div>
        <div class="clientBindMiniMeta">
          <div><span>${tr('clientBindBoundClient')}</span><b title="${escapeHtml(binding)}">${escapeHtml(binding)}</b></div>
          <div><span>${entry?.usedAt?tr('clientCodeUsedBy'):tr('clientCodeGenerated')}</span><b title="${escapeHtml(codeMeta)}">${escapeHtml(codeMeta)}</b></div>
        </div>
        <div class="clientBindCodeRow">
          <div class="clientBindCodeInfo"><span>${tr('clientBindCode')}</span><code>${escapeHtml(codeText)}</code></div>
          ${isActive?`<button class="btn mini alt" type="button" onclick="copyClientVerificationCode('${task.id}')">${tr('copyClientCode')}</button>`:''}
        </div>
        <div class="clientBindCompactActions">
          <button class="btn mini" type="button" onclick="generateClientVerificationCode('${task.id}')">${tr(isActive?'generateClientCode':'generateFirstClientCode')}</button>
          <button class="btn mini alt" type="button" onclick="openBindClientModal('${task.id}')">${tr('rebindClient')}</button>
          <button class="btn mini alt" type="button" onclick="openTaskWorkspace('${task.id}')">${tr('openTask')}</button>
        </div>
      </article>`;
    }).join('');

    const emptyText=clientBindingProjectFilter==='completed'?tr('clientBindNoCompleted'):(clientBindingProjectFilter==='ongoing'?tr('clientBindNoOngoing'):tr('clientBindNoProjects'));
    return `<div class="card clientBindCompactCard">
      <div class="clientBindCompactHeader">
        <div class="panelTitle"><h3>${tr('manageClientBinding')}</h3><p>${tr('clientBindingPageSub')}</p></div>
        <div id="bindClientPageSearchWrap" class="chatSearchMini"><span class="searchMiniIcon">🔎</span><input id="bindClientPageSearchInput" placeholder="${tr('searchClientPh')}" aria-label="${tr('search')}" value="${escapeHtml(bindClientPageSearch)}"></div>
      </div>
      <div class="clientBindToolbar">${tabs}<span class="clientBindResultCount">${pool.length} ${tr('clientBindResults')}</span></div>
      <div class="clientBindCompactHelp">ℹ️ <span>${tr('clientBindCompactHelp')}</span></div>
      <div class="clientBindCompactGrid">${cards||`<div class="clientBindEmpty">${escapeHtml(emptyText)}</div>`}</div>
    </div>`;
  };
})();

;
/* cargoLinkSalesClientBindingFix */
(function(){
  function uniqueByProjectGroup(tasks){
    const seen=new Set();
    return (tasks||[]).filter(task=>{
      const key=task?.groupId||task?.id;
      if(!key||seen.has(key))return false;
      seen.add(key);
      return true;
    });
  }

  function salesCanManageClientBinding(task){
    if(!task)return false;
    if(typeof isAdminUser==='function'&&isAdminUser())return true;
    if(!(typeof isSalesUser==='function'&&isSalesUser()))return false;
    if(task.createdBy===me?.u)return true;
    const myOffice=typeof officeBase==='function'?officeBase(me?.office||''):String(me?.office||'').toLowerCase();
    const offices=Array.isArray(task.targetOffices)&&task.targetOffices.length?task.targetOffices:[task.assignedOffice||''];
    return offices.some(office=>{
      const value=typeof officeBase==='function'?officeBase(office||''):String(office||'').toLowerCase();
      return !!myOffice&&value===myOffice;
    });
  }

  // Admin can manage every project. Sales can manage projects they created or projects for their own office.
  groupedSalesTasksForCreator=function(){
    let source=[];
    if(typeof isAdminUser==='function'&&isAdminUser())source=salesProjectTasks||[];
    else if(typeof isSalesUser==='function'&&isSalesUser())source=(salesProjectTasks||[]).filter(salesCanManageClientBinding);
    return uniqueByProjectGroup(source);
  };
  window.groupedSalesTasksForCreator=groupedSalesTasksForCreator;

  // Use a direct task lookup instead of relying on a stale filtered list.
  window.openBindClientModal=function(taskId){
    if(!((typeof isSalesUser==='function'&&isSalesUser())||(typeof isAdminUser==='function'&&isAdminUser())))return;
    const raw=(salesProjectTasks||[]).find(task=>task.id===taskId);
    if(!raw||!salesCanManageClientBinding(raw)){
      try{showRequirementToast(L==='zh'?'无法打开客户绑定。请刷新页面后重试。':'Unable to open Client Binding. Please refresh and try again.');}catch(_){ }
      return;
    }
    const groupKey=raw.groupId||raw.id;
    const task=groupedSalesTasksForCreator().find(item=>(item.groupId||item.id)===groupKey)||raw;
    currentBindClientTaskId=task.id;
    bindClientSearch='';
    const label=$('#bindClientTaskLabel');
    if(label)label.textContent=`${task.projectId||'-'} · ${task.title||''}`;
    if(typeof renderBindClientPicker==='function')renderBindClientPicker();
    const msg=$('#bindClientMsg');
    if(msg)msg.style.display='none';
    const modal=$('#bindClientModal');
    if(modal)modal.classList.add('show');
    if(typeof syncBindClientSearchUI==='function')syncBindClientSearchUI();
  };

  function openBindingWorkspace(){
    if(!((typeof isSalesUser==='function'&&isSalesUser())||(typeof isAdminUser==='function'&&isAdminUser())))return;
    try{
      if(typeof renderAdmin==='function')renderAdmin('bindClient',{preserveScroll:false,animate:false});
    }catch(error){
      console.error('Client Access navigation failed:',error);
      try{showRequirementToast(L==='zh'?'客户绑定页面无法打开，请重试。':'Client Access could not be opened. Please try again.');}catch(_){ }
    }
  }
  window.openClientBindingWorkspace=openBindingWorkspace;

  // Capture the persistent header button so later UI overrides cannot break its original handler.
  document.addEventListener('click',function(event){
    const button=event.target?.closest?.('#bindClientBtn');
    if(!button)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openBindingWorkspace();
  },true);

  // Re-attach the direct handler as well for keyboard/programmatic activation.
  const button=document.querySelector('#bindClientBtn');
  if(button)button.onclick=openBindingWorkspace;

  // Make sure the control is visible for both Sales and Admin immediately after this patch loads.
  try{
    if(button)button.classList.toggle('hide',!((typeof isSalesUser==='function'&&isSalesUser())||(typeof isAdminUser==='function'&&isAdminUser())));
  }catch(_){ }
})();

;
/* cargoLinkClientAccessOpenFix */
(function(){
  if(window.__cargoLinkClientAccessOpenFix)return;
  window.__cargoLinkClientAccessOpenFix=true;

  function canOpenClientAccess(){
    try{return !!((typeof isSalesUser==='function'&&isSalesUser())||(typeof isAdminUser==='function'&&isAdminUser()));}
    catch(_){return false;}
  }

  window.openClientBindingWorkspace=function(){
    if(!canOpenClientAccess())return;
    try{
      // Repair any missing global helper references before rendering.
      if(typeof window.ensureCodeForTask!=='function')throw new Error('Client verification helper unavailable');
      renderAdmin('bindClient',{preserveScroll:false,animate:false});
    }catch(error){
      console.error('Client Access navigation failed:',error);
      // Last-resort lightweight page so Sales/Admin are never locked out of Client Access.
      try{
        const content=document.getElementById('content');
        if(content&&typeof bindClientManagementHTML==='function'){
          if(typeof page!=='undefined')page='bindClient';
          if(typeof setActive==='function')setActive('bindClient');
          content.innerHTML=bindClientManagementHTML();
          if(typeof syncBindClientPageSearchUI==='function')syncBindClientPageSearchUI();
          return;
        }
      }catch(fallbackError){
        console.error('Client Access fallback failed:',fallbackError);
      }
      try{showRequirementToast((typeof L!=='undefined'&&L==='zh')?'客户访问页面发生错误，请刷新后重试。':'Client Access encountered an error. Please refresh and try again.');}catch(_){ }
    }
  };

  document.addEventListener('click',function(event){
    const btn=event.target?.closest?.('#bindClientBtn');
    if(!btn)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.openClientBindingWorkspace();
  },true);

  const btn=document.getElementById('bindClientBtn');
  if(btn)btn.onclick=window.openClientBindingWorkspace;
})();

;
/* cargoLinkClient2FA24HourMultiBinding */
(function(){
  if(window.__cargoLinkClient2FA24HourMultiBinding)return;
  window.__cargoLinkClient2FA24HourMultiBinding=true;
  const CODE_KEY='clClientVerificationCodes';
  const CODE_LIFETIME=24*60*60*1000;

  Object.assign(T.en,{
    clientVerificationHelp:'Paste the 6-character code from Sales. The correct Project ID is filled in automatically. Codes remain valid for 24 hours; replacement codes must be generated manually.',
    clientBindingPageSub:'The first project verification code starts with the project and expires after 24 hours. After expiry, a new code is created only when Generate New Code is pressed.',
    clientCodeInstructions:'The initial code is tied to the project start time and expires exactly 24 hours later. CargoLink does not automatically replace an expired code; Sales or Admin must generate a new one manually.',
    clientRebindHelp:'Generating a new code only affects future sign-ups. Existing bound clients remain linked to the project.',
    clientBindCompactHelp:'The initial code is valid only for the first 24 hours after the project starts. When it expires, CargoLink waits for you to press Generate New Code; it will not create another code automatically.',
    currentClientBinding:'Bound Clients',
    clientBindBoundClient:'Bound Clients',
    clientCodeExpiresIn:'Expires in',
    clientCodeExpired:'Expired',
    clientCodeExpiredHelp:'This code has expired. Ask Sales or Admin to generate a new code.',
    clientCodeValid24Hours:'Valid for 24 hours',
    clientCodeClientsBound:'clients bound',
    clientBindAdded:'Client account bound to this project.',
    clientAlreadyBound:'This client account is already bound to the project.'
  });
  Object.assign(T.zh,{
    clientVerificationHelp:'粘贴销售部门提供的 6 位字符验证码，系统会自动填写对应项目编号。验证码有效期为 24 小时，到期后必须手动生成新验证码。',
    clientBindingPageSub:'首个项目验证码从项目开始时计时，24 小时后到期。到期后只有按下“生成新验证码”才会创建新验证码。',
    clientCodeInstructions:'首个验证码与项目开始时间绑定，并在 24 小时后准时到期。验证码到期后系统不会自动更换，必须由销售或管理员手动生成新验证码。',
    clientRebindHelp:'生成新验证码只影响之后的新账号；已经绑定的客户账号会继续保留在项目内。',
    clientBindCompactHelp:'首个验证码只在项目开始后的 24 小时内有效。到期后系统不会自动生成新验证码，必须按下“生成新验证码”。',
    currentClientBinding:'已绑定客户',
    clientBindBoundClient:'已绑定客户',
    clientCodeExpiresIn:'剩余时间',
    clientCodeExpired:'已过期',
    clientCodeExpiredHelp:'该验证码已过期。请让销售或管理员生成新验证码。',
    clientCodeValid24Hours:'有效期 24 小时',
    clientCodeClientsBound:'个客户已绑定',
    clientBindAdded:'客户账号已绑定到该项目。',
    clientAlreadyBound:'该客户账号已绑定到此项目。'
  });

  function readCodes(){
    let records=[];
    try{const value=JSON.parse(clStore.getItem(CODE_KEY)||'[]');records=Array.isArray(value)?value:[];}catch(_){records=[];}
    // Recover a project-issued code when its separate cache is missing/stale.
    // Do not auto-issue any new code or extend the original 24-hour expiry.
    try{
      (salesProjectTasks||[]).forEach(task=>{
        const saved=task?.clientVerificationCodeRecord;
        if(!saved?.id||!saved?.code||!saved?.groupId)return;
        if(!records.some(e=>e?.id===saved.id))records.push({...saved});
      });
    }catch(_){ }
    return records;
  }
  function writeCodes(list){
    try{clStore.setItem(CODE_KEY,JSON.stringify(list));return true;}catch(error){console.error('Client code save failed:',error);return false;}
  }
  function keyOf(task){return task?(task.groupId||task.id):'';}
  function parseCargoStampMs(value){
    if(value===null||value===undefined||value==='')return 0;
    if(Number.isFinite(Number(value))&&Number(value)>100000000000)return Number(value);
    const direct=Date.parse(String(value));
    if(Number.isFinite(direct))return direct;
    const m=String(value).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(m){const d=Number(m[1]),mo=Number(m[2])-1,y=Number(m[3]),h=Number(m[4]),mi=Number(m[5]),sec=Number(m[6]||0);return new Date(y,mo,d,h,mi,sec).getTime();}
    return 0;
  }
  function projectStartMs(task){
    if(!task||!task.projectConfirmed)return 0;
    const groupId=keyOf(task);
    const group=(salesProjectTasks||[]).filter(item=>keyOf(item)===groupId);
    const explicit=group.map(item=>Number(item.projectStartedAtMs||item.projectConfirmedAtMs||0)).filter(value=>Number.isFinite(value)&&value>0);
    if(explicit.length)return Math.min(...explicit);
    try{
      const updates=(typeof taskWorkspaces!=='undefined'&&taskWorkspaces?.[groupId]?.cargoUpdates)||[];
      const confirmed=updates.filter(item=>item?.type==='confirmed').map(item=>parseCargoStampMs(item.time)).filter(Boolean);
      if(confirmed.length)return Math.min(...confirmed);
    }catch(_){ }
    const fallback=group.map(item=>parseCargoStampMs(item.createdAt)).filter(Boolean);
    return fallback.length?Math.min(...fallback):0;
  }
  function latestCodeFrom(list,groupId){
    const matching=list.filter(e=>e?.groupId===groupId);
    // The newest actual issuance wins; an old project mirror may be appended
    // after newer clStore entries during migration.
    return matching.sort((a,b)=>Number(b.issuedAtMs||0)-Number(a.issuedAtMs||0))[0]||null;
  }
  function migrateCodes(){
    const list=readCodes();
    if(!list.length)return;
    let changed=false;
    const latestIndex=new Map();
    list.forEach((item,index)=>{if(item?.groupId)latestIndex.set(item.groupId,index);});
    list.forEach((item,index)=>{
      if(!item||!item.groupId)return;
      if(!Number.isFinite(Number(item.issuedAtMs))){item.issuedAtMs=Date.now();changed=true;}
      if(!Number.isFinite(Number(item.expiresAtMs))){item.expiresAtMs=Number(item.issuedAtMs)+CODE_LIFETIME;changed=true;}
      if(!Array.isArray(item.uses)){
        item.uses=[];
        if(item.usedBy)item.uses.push({u:item.usedBy,at:item.usedAt||item.generatedAt||''});
        changed=true;
      }
      const shouldBeCurrent=latestIndex.get(item.groupId)===index;
      if(!!item.active!==shouldBeCurrent){item.active=shouldBeCurrent;changed=true;}
    });
    if(changed)writeCodes(list);
  }
  migrateCodes();

  function currentCode(task){return latestCodeFrom(readCodes(),keyOf(task));}
  function remainingMs(entry){return entry?Math.max(0,Number(entry.expiresAtMs||0)-Date.now()):0;}
  function isValid(entry){return !!entry&&remainingMs(entry)>0;}
  function randomIndex(max){
    if(globalThis.crypto?.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%max;}
    return Math.floor(Math.random()*max);
  }
  function pick(pool){return pool[randomIndex(pool.length)];}
  function makeCode(){
    const upper='ABCDEFGHJKLMNPQRSTUVWXYZ',lower='abcdefghijkmnopqrstuvwxyz',number='23456789',all=upper+lower+number;
    const chars=[pick(upper),pick(lower),pick(number),pick(all),pick(all),pick(all)];
    for(let i=chars.length-1;i>0;i--){const j=randomIndex(i+1);[chars[i],chars[j]]=[chars[j],chars[i]];}
    return chars.join('');
  }
  function uniqueCode(list){let code='';do{code=makeCode();}while(list.some(item=>item?.code===code));return code;}
  function createCode(taskId,silent=false,options={}){
    const task=(salesProjectTasks||[]).find(item=>item.id===taskId);
    if(!task||!((typeof isSalesUser==='function'&&isSalesUser())||(typeof isAdminUser==='function'&&isAdminUser())))return null;
    const list=readCodes(),groupId=keyOf(task),now=Date.now(),initial=!!options.initial;
    const existing=latestCodeFrom(list,groupId);
    if(initial&&existing)return existing;
    const start=initial?projectStartMs(task):now;
    if(initial&&(!start||now>=start+CODE_LIFETIME))return null;
    list.forEach(item=>{if(item?.groupId===groupId&&item.active){item.active=false;item.invalidatedAt=nowStamp();item.invalidatedReason='regenerated';}});
    const issued=initial?start:now;
    const entry={
      id:`CVC-${now}-${Math.random().toString(36).slice(2,6)}`,groupId,projectId:task.projectId||'',code:uniqueCode(list),active:true,
      issuedAtMs:issued,expiresAtMs:issued+CODE_LIFETIME,generatedAt:initial?(task.projectStartedAt||task.projectConfirmedAt||nowStamp()):nowStamp(),generatedBy:initial?'System':(me?.u||'Sales'),autoInitial:initial,uses:[],usedAt:'',usedBy:''
    };
    list.push(entry);
    if(!writeCodes(list)){if(!silent)showRequirementToast(tr('codeGenerationFailed'));return null;}
    // The verification token belongs to the project, not to whichever page
    // or user happens to be displaying Client Access.
    try{
      (salesProjectTasks||[]).forEach(item=>{
        if(keyOf(item)===groupId)item.clientVerificationCodeRecord={...entry};
      });
      if(typeof save==='function')save();
    }catch(error){console.warn('Project verification code mirror failed',error);}
    if(!silent){showSuccessToast(`${tr('activeClientCode')}: ${entry.code}`);if(typeof renderAdmin==='function')renderAdmin('bindClient',{preserveScroll:true,animate:false});}
    return entry;
  }
  function ensureCode(task){
    const existing=currentCode(task);
    if(existing)return existing; // Expired codes remain visible and are never auto-replaced.
    const start=projectStartMs(task);
    if(!start||Date.now()>=start+CODE_LIFETIME)return null; // Initial 24-hour window already closed.
    return createCode(task.id,true,{initial:true}); // Recovery only: same expiry as project start + 24h.
  }
  window.currentCodeForTask=currentCode;
  window.activeCodeForTask=function(task){const entry=currentCode(task);return isValid(entry)?entry:null;};
  window.ensureCodeForTask=ensureCode;
  window.generateClientVerificationCode=createCode;
  window.generateInitialClientVerificationCode=function(taskId){return createCode(taskId,true,{initial:true});};
  window.clientVerificationProjectStartMs=projectStartMs;

  function copyFallback(value){
    const node=document.createElement('textarea');node.value=value;node.readOnly=true;node.style.position='fixed';node.style.opacity='0';document.body.appendChild(node);node.select();
    try{document.execCommand('copy');}catch(_){ }node.remove();
  }
  window.copyClientVerificationCode=async function(taskId){
    const task=(salesProjectTasks||[]).find(item=>item.id===taskId);if(!task)return;
    const entry=currentCode(task);
    if(!isValid(entry)){showRequirementToast(tr('clientCodeExpiredHelp'));return;}
    try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(entry.code);else copyFallback(entry.code);}catch(_){copyFallback(entry.code);}
    showSuccessToast(tr('codeCopied'));
  };

  function boundClients(task){
    if(!task)return [];
    const groupId=keyOf(task),set=new Set();
    if(Array.isArray(task.clientAccounts))task.clientAccounts.filter(Boolean).forEach(name=>set.add(name));
    if(task.clientAccount)set.add(task.clientAccount);
    (users||[]).filter(user=>user?.role==='Client').forEach(user=>{
      const groups=Array.isArray(user.bindingGroupIds)?user.bindingGroupIds:[];
      if(user.bindingGroupId===groupId||groups.includes(groupId))set.add(user.u);
    });
    return [...set].filter(Boolean).sort((a,b)=>String(a).localeCompare(String(b)));
  }
  function applyBoundClients(groupId,names){
    const clean=[...new Set((names||[]).filter(Boolean))];
    (salesProjectTasks||[]).forEach(task=>{
      if(keyOf(task)!==groupId)return;
      task.clientAccounts=clean.slice();
      if(!task.clientAccount&&clean.length)task.clientAccount=clean[0];
    });
  }
  window.taskClientAccounts=boundClients;
  window.taskHasClientAccount=function(task,username){return !!username&&boundClients(task).includes(username);};

  function migrateBindings(){
    let changed=false;
    const byGroup=new Map();
    (salesProjectTasks||[]).forEach(task=>{
      const groupId=keyOf(task);if(!groupId)return;
      if(!byGroup.has(groupId))byGroup.set(groupId,new Set());
      const set=byGroup.get(groupId);
      if(task.clientAccount)set.add(task.clientAccount);
      if(Array.isArray(task.clientAccounts))task.clientAccounts.filter(Boolean).forEach(name=>set.add(name));
    });
    (users||[]).filter(user=>user?.role==='Client').forEach(user=>{
      let groups=Array.isArray(user.bindingGroupIds)?user.bindingGroupIds.slice():[];
      if(user.bindingGroupId&&!groups.includes(user.bindingGroupId))groups.push(user.bindingGroupId);
      groups=[...new Set(groups.filter(Boolean))];
      if(JSON.stringify(groups)!==JSON.stringify(user.bindingGroupIds||[])){user.bindingGroupIds=groups;changed=true;}
      groups.forEach(groupId=>{if(!byGroup.has(groupId))byGroup.set(groupId,new Set());byGroup.get(groupId).add(user.u);});
    });
    byGroup.forEach((set,groupId)=>{
      const names=[...set].sort((a,b)=>String(a).localeCompare(String(b)));
      (salesProjectTasks||[]).forEach(task=>{
        if(keyOf(task)!==groupId)return;
        const current=Array.isArray(task.clientAccounts)?task.clientAccounts.slice().sort():[];
        if(JSON.stringify(current)!==JSON.stringify(names)){task.clientAccounts=names.slice();changed=true;}
        if(!task.clientAccount&&names.length){task.clientAccount=names[0];changed=true;}
      });
    });
    if(changed)try{save();}catch(_){ }
  }
  migrateBindings();

  // Make client visibility understand multiple bound accounts.
  try{
    const originalCanAccessSalesTask=canAccessSalesTask;
    canAccessSalesTask=function(task){
      if(!task)return false;
      if(typeof isClientUser==='function'&&isClientUser())return window.taskHasClientAccount(task,me?.u);
      return originalCanAccessSalesTask(task);
    };
  }catch(_){ }
  try{
    clientVisibleTasks=function(){
      const seen=new Set();
      return (salesProjectTasks||[]).filter(task=>window.taskHasClientAccount(task,me?.u)).filter(task=>{const key=keyOf(task);if(seen.has(key))return false;seen.add(key);return true;});
    };
  }catch(_){ }
  try{
    const originalCanChatWithUser=canChatWithUser;
    canChatWithUser=function(other){
      if(!other||other.u===me?.u)return false;
      if(typeof isClientUser==='function'&&isClientUser())return other.dept==='Sales'&&(salesProjectTasks||[]).some(task=>window.taskHasClientAccount(task,me?.u)&&task.createdBy===other.u);
      if(other.role==='Client'&&typeof isSalesUser==='function'&&isSalesUser())return (salesProjectTasks||[]).some(task=>window.taskHasClientAccount(task,other.u)&&task.createdBy===me?.u);
      return originalCanChatWithUser(other);
    };
  }catch(_){ }
  try{
    clientAccountRecord=function(task){const names=boundClients(task);return (users||[]).find(user=>user.role==='Client'&&names.includes(user.u))||null;};
    taskClientName=function(task){const names=boundClients(task);return task?.clientDisplayName||(names.length?names.join(', '):'');};
    projectSecondaryText=function(task){const names=boundClients(task);return names.length?`${tr('currentClientBinding')}: ${names.join(', ')}`:`${tr('createdBy')}: ${task?.createdBy||'-'}`;};
  }catch(_){ }

  // Manual Rebind now adds/repairs a client binding instead of replacing all clients.
  saveBoundClient=function(){
    const selected=$('input[name="bindClientRadio"]:checked')?.value||'';
    if(!currentBindClientTaskId||!selected){showMsg($('#bindClientMsg'),tr('selectClientAccountError'));return;}
    const task=(salesProjectTasks||[]).find(t=>t.id===currentBindClientTaskId);if(!task)return;
    const groupId=keyOf(task),names=boundClients(task);
    if(!names.includes(selected))names.push(selected);
    applyBoundClients(groupId,names);
    const user=(users||[]).find(item=>item.role==='Client'&&item.u===selected);
    if(user){
      const groups=new Set(Array.isArray(user.bindingGroupIds)?user.bindingGroupIds:[]);groups.add(groupId);user.bindingGroupIds=[...groups];if(!user.bindingGroupId)user.bindingGroupId=groupId;
    }
    const result=save();
    if(result?.ok===false){showMsg($('#bindClientMsg'),tr('clientAccountCreateFailed'));return;}
    showMsg($('#bindClientMsg'),tr('clientBindAdded'));
    setTimeout(()=>{closeBindClientModal();renderAdmin('bindClient',{preserveScroll:true,animate:false});},300);
  };

  function normalizeClientCode(value){
    return String(value||'').normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'');
  }
  function codeForProject(projectId,typedCode){
    const typed=normalizeClientCode(typedCode);
    const project=String(projectId||'').trim().toLowerCase();
    // A code uniquely identifies its own project. Resolve it first; do not
    // accidentally reject a copied code because a Project ID was mistyped.
    const matching=readCodes().filter(e=>e?.code===typed);
    const entry=matching.sort((a,b)=>Number(b.issuedAtMs||0)-Number(a.issuedAtMs||0))[0];
    let task=entry&&(salesProjectTasks||[]).find(t=>keyOf(t)===entry.groupId);
    if(task){
      const newest=currentCode(task);
      if(!newest||newest.id!==entry.id)return {status:'replaced',task,entry};
      if(!isValid(newest))return {status:'expired',task,entry:newest};
      return {status:'ok',task,entry:newest,correctedProjectId:!!project&&String(task.projectId||'').trim().toLowerCase()!==project};
    }
    task=(salesProjectTasks||[]).find(t=>String(t.projectId||'').trim().toLowerCase()===project);
    if(task){const latest=currentCode(task);if(latest&&!isValid(latest))return {status:'expired',task,entry:latest};}
    return {status:'invalid',task:task||null};
  }
  window.findClientProjectByCode=codeForProject;

  window.__clientBindingFilter=window.__clientBindingFilter||'ongoing';
  window.setClientBindingProjectFilter=function(value){
    window.__clientBindingFilter=['ongoing','completed','all'].includes(value)?value:'ongoing';
    if(typeof renderAdmin==='function')renderAdmin('bindClient',{preserveScroll:false,animate:false});
  };
  function completed(task){
    const status=String(task?.status||'').toLowerCase();
    let cargo=String(task?.cargoStatus||'').toLowerCase();try{if(typeof taskCargoStatus==='function')cargo=String(taskCargoStatus(task)||'').toLowerCase();}catch(_){ }
    return status==='completed'||cargo==='delivered';
  }
  function stageText(task){
    if(completed(task))return tr('clientBindCompleted');
    try{const stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'Inquiry');const key=typeof taskCargoStageKey==='function'?taskCargoStageKey(stage):'';const value=key?tr(key):stage;return value&&value!==key?value:(stage||tr('clientBindOngoing'));}catch(_){return tr('clientBindOngoing');}
  }
  function sortTasks(tasks,isDone){
    return tasks.slice().sort((a,b)=>{if(isDone)return String(b.cargoUpdatedAt||b.completedAt||b.createdAt||'').localeCompare(String(a.cargoUpdatedAt||a.completedAt||a.createdAt||''));const ad=String(a.deadline||'9999-12-31'),bd=String(b.deadline||'9999-12-31');return ad!==bd?ad.localeCompare(bd):String(b.createdAt||'').localeCompare(String(a.createdAt||''));});
  }
  function formatRemaining(ms){
    const total=Math.max(0,Math.floor(ms/1000)),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }
  function compactClientNames(names){
    if(!names.length)return '-';
    if(names.length<=2)return names.join(', ');
    return `${names.slice(0,2).join(', ')} +${names.length-2}`;
  }

  bindClientManagementHTML=function(){
    const allTasks=typeof groupedSalesTasksForCreator==='function'?groupedSalesTasksForCreator():[];
    const ongoing=allTasks.filter(task=>!completed(task)),done=allTasks.filter(completed),filter=window.__clientBindingFilter||'ongoing';
    const q=(bindClientPageSearch||'').trim().toLowerCase();
    let pool=filter==='completed'?done:(filter==='all'?allTasks:ongoing);
    pool=pool.filter(task=>{const entry=currentCode(task),names=boundClients(task);return `${task.projectId||''} ${task.title||''} ${names.join(' ')} ${task.deadline||''} ${entry?.code||''}`.toLowerCase().includes(q);});
    pool=sortTasks(pool,filter==='completed');
    const tabs=`<div class="clientBindTabs" role="tablist" aria-label="${escapeHtml(tr('manageClientBinding'))}">
      <button class="clientBindTab ${filter==='ongoing'?'active':''}" type="button" onclick="setClientBindingProjectFilter('ongoing')">${tr('clientBindOngoing')}<span class="clientBindTabCount">${ongoing.length}</span></button>
      <button class="clientBindTab ${filter==='completed'?'active':''}" type="button" onclick="setClientBindingProjectFilter('completed')">${tr('clientBindCompleted')}<span class="clientBindTabCount">${done.length}</span></button>
      <button class="clientBindTab ${filter==='all'?'active':''}" type="button" onclick="setClientBindingProjectFilter('all')">${tr('clientBindAll')}<span class="clientBindTabCount">${allTasks.length}</span></button>
    </div>`;
    const cards=pool.map(task=>{
      const entry=ensureCode(task),valid=isValid(entry),expired=!!entry&&!valid,names=boundClients(task),isDone=completed(task);
      const code=entry?.code||'------',countdown=entry?formatRemaining(remainingMs(entry)):'--:--:--';
      return `<article class="clientBindTile">
        <div class="clientBindTileTop"><div class="clientBindTileTitle"><b title="${escapeHtml(`${task.projectId||'-'} · ${task.title||''}`)}">${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${tr('taskDeadline')}: ${escapeHtml(task.deadline||'-')}</small></div><span class="clientBindProjectState ${isDone?'completed':'ongoing'}">${escapeHtml(isDone?tr('clientBindCompleted'):stageText(task))}</span></div>
        <div class="clientBindMiniMeta">
          <div><span>${tr('clientBindBoundClient')}</span><div class="clientBindBoundList"><b title="${escapeHtml(names.join(', '))}">${escapeHtml(compactClientNames(names))}</b><i class="clientBindClientCount">${names.length}</i></div></div>
          <div><span>${tr('clientCodeGenerated')}</span><b>${escapeHtml(entry?.generatedAt||'-')}</b></div>
        </div>
        <div class="clientBindCodeRow multiClientCodeRow">
          <div class="clientBindCodeInfo"><span>${tr('clientBindCode')} · <em data-code-status class="clientCodeStatus ${expired?'expired':'active'}">${escapeHtml(expired?tr('clientCodeExpired'):tr('activeClientCode'))}</em></span><code class="${expired?'expired':''}">${escapeHtml(code)}</code></div>
          ${valid?`<button class="btn mini alt" data-copy-expiring-code type="button" onclick="copyClientVerificationCode('${task.id}')">${tr('copyClientCode')}</button>`:''}
          <div class="clientBindCountdown ${expired?'expired':''}" data-client-code-expiry="${Number(entry?.expiresAtMs||0)}"><span>${tr('clientCodeExpiresIn')}</span><b>${expired?'00:00:00':countdown}</b></div>
        </div>
        <div class="clientBindCompactActions"><button class="btn mini" type="button" onclick="generateClientVerificationCode('${task.id}')">${tr(entry?'generateClientCode':'generateFirstClientCode')}</button><button class="btn mini alt" type="button" onclick="openBindClientModal('${task.id}')">${tr('rebindClient')}</button><button class="btn mini alt" type="button" onclick="openTaskWorkspace('${task.id}')">${tr('openTask')}</button></div>
      </article>`;
    }).join('');
    const empty=filter==='completed'?tr('clientBindNoCompleted'):(filter==='ongoing'?tr('clientBindNoOngoing'):tr('clientBindNoProjects'));
    setTimeout(updateCountdowns,0);
    return `<div class="card clientBindCompactCard"><div class="clientBindCompactHeader"><div class="panelTitle"><h3>${tr('manageClientBinding')}</h3><p>${tr('clientBindingPageSub')}</p></div><div id="bindClientPageSearchWrap" class="chatSearchMini"><span class="searchMiniIcon">🔎</span><input id="bindClientPageSearchInput" placeholder="${tr('searchClientPh')}" aria-label="${tr('search')}" value="${escapeHtml(bindClientPageSearch)}"></div></div><div class="clientBindToolbar">${tabs}<span class="clientBindResultCount">${pool.length} ${tr('clientBindResults')}</span></div><div class="clientBindCompactHelp">ℹ️ <span>${tr('clientBindCompactHelp')}</span></div><div class="clientBindCompactGrid">${cards||`<div class="clientBindEmpty">${escapeHtml(empty)}</div>`}</div></div>`;
  };

  function updateCountdowns(){
    document.querySelectorAll('[data-client-code-expiry]').forEach(el=>{
      const expiry=Number(el.getAttribute('data-client-code-expiry')||0),diff=Math.max(0,expiry-Date.now()),b=el.querySelector('b');
      if(b)b.textContent=formatRemaining(diff);
      const tile=el.closest('.clientBindTile');
      if(diff<=0){
        el.classList.add('expired');
        const status=tile?.querySelector('[data-code-status]');if(status){status.textContent=tr('clientCodeExpired');status.classList.remove('active');status.classList.add('expired');}
        const code=tile?.querySelector('.clientBindCodeInfo code');if(code)code.classList.add('expired');
        const copy=tile?.querySelector('[data-copy-expiring-code]');if(copy){copy.disabled=true;copy.style.opacity='.45';}
      }
    });
  }
  if(!window.__cargoLinkClientCodeCountdownTimer){window.__cargoLinkClientCodeCountdownTimer=setInterval(updateCountdowns,1000);}
  setTimeout(updateCountdowns,0);


  try{setLang(L);}catch(_){ }
})();

;
/* cargoLinkAdminCreationProcurementFolderFix */
(function(){
  if(window.__cargoLinkAdminCreationProcurementFolderFix)return;
  window.__cargoLinkAdminCreationProcurementFolderFix=true;

  /* --- Admin account creation hardening ---
     HR must never be able to create Admin accounts, while any signed-in Admin
     account must always have the Admin department available. */
  function clFixAdminDepartmentSelector(){
    if(typeof page!=='undefined'&&page!=='acc')return;
    const form=document.querySelector('#accForm');
    const dept=form?.elements?.d;
    if(!dept)return;
    const options=[...dept.options];
    const adminOption=options.find(option=>option.value==='Admin');
    const adminActive=typeof isAdminUser==='function'&&isAdminUser();
    if(adminActive){
      if(!adminOption){
        const option=document.createElement('option');
        option.value='Admin';
        option.textContent=typeof displayDept==='function'?displayDept('Admin'):'Admin';
        dept.insertBefore(option,dept.firstChild||null);
      }
    }else if(adminOption){
      adminOption.remove();
      if(dept.value==='Admin')dept.selectedIndex=0;
    }
  }

  /* --- Procurement project folder routing --- */
  function clWorkspaceGroupKey(task){return task?(task.groupId||task.id):'';}
  function clProcurementFolder(workspace){
    if(!workspace)return null;
    return typeof ensureWorkspaceFolder==='function'
      ? ensureWorkspaceFolder(workspace,typeof PROCUREMENT_FOLDER_NAME!=='undefined'?PROCUREMENT_FOLDER_NAME:'Procurement')
      : null;
  }
  function clFolderInside(workspace,folderId,ancestorId){
    if(!workspace||!folderId||!ancestorId)return false;
    if(folderId===ancestorId)return true;
    let current=folderId;
    const visited=new Set();
    while(current&&current!=='root'&&!visited.has(current)){
      visited.add(current);
      const folder=workspace.files?.find(item=>item.id===current&&item.itemType==='folder');
      current=folder?.parentId||'root';
      if(current===ancestorId)return true;
    }
    return false;
  }
  function clProcurementUploadTarget(workspace){
    if(!(typeof isProcurementUser==='function'&&isProcurementUser()))return typeof currentWorkspaceFolderId!=='undefined'?currentWorkspaceFolderId:'root';
    const folder=clProcurementFolder(workspace);
    if(!folder)return 'root';
    const current=typeof currentWorkspaceFolderId!=='undefined'?currentWorkspaceFolderId:'root';
    return clFolderInside(workspace,current,folder.id)?current:folder.id;
  }
  async function clAddProcurementWorkspaceFiles(workspace,files,targetFolderId){
    if(!workspace||!Array.isArray(files)||!files.length)return 0;
    let count=0;
    for(const file of files){
      if(!file)continue;
      const dataUrl=typeof readFileAsDataUrl==='function'?await readFileAsDataUrl(file):'';
      workspace.files.push({
        id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
        name:file.name,
        itemType:'file',
        parentId:targetFolderId,
        by:me?.u||'Procurement',
        time:typeof nowStamp==='function'?nowStamp():new Date().toISOString(),
        kind:file.type||'File',
        dataUrl,
        text:'',
        departmentFolder:'Procurement'
      });
      count++;
    }
    return count;
  }

  function clBindProcurementWorkspaceUploads(){
    if(!(typeof isProcurementUser==='function'&&isProcurementUser()))return;
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task)return;
    const groupKey=clWorkspaceGroupKey(task);
    const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(groupKey):null;
    if(!workspace)return;
    const procurementFolder=clProcurementFolder(workspace);
    if(!procurementFolder)return;

    const fileInput=document.querySelector('#workspaceFileInput');
    const pickedName=document.querySelector('#workspacePickedFileName');
    const uploadBtn=document.querySelector('#uploadWorkspaceFileBtn');

    if(fileInput){
      fileInput.onclick=()=>{if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(30000);};
      fileInput.onchange=async()=>{
        const selected=[...(fileInput.files||[])];
        if(!selected.length)return;
        const target=clProcurementUploadTarget(workspace);
        try{
          const count=await clAddProcurementWorkspaceFiles(workspace,selected,target);
          fileInput.value='';
          if(pickedName)pickedName.textContent='';
          if(typeof currentWorkspaceFolderId!=='undefined')currentWorkspaceFolderId=target;
          const result=typeof save==='function'?save():{ok:true};
          if(result?.ok===false){
            if(typeof showRequirementToast==='function')showRequirementToast(typeof L!=='undefined'&&L==='zh'?'文件无法保存，请重试。':'Files could not be saved. Please try again.');
            return;
          }
          if(typeof showSuccessToast==='function')showSuccessToast(`${count} ${typeof explorerText==='function'?explorerText('uploaded'):'file(s) uploaded.'}`);
          if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:true,animate:false});
        }finally{
          if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(1200);
        }
      };
    }

    if(uploadBtn){
      uploadBtn.onclick=async()=>{
        const selected=[...(fileInput?.files||[])];
        if(!selected.length)return;
        const target=clProcurementUploadTarget(workspace);
        const count=await clAddProcurementWorkspaceFiles(workspace,selected,target);
        if(fileInput)fileInput.value='';
        if(pickedName)pickedName.textContent='';
        if(typeof currentWorkspaceFolderId!=='undefined')currentWorkspaceFolderId=target;
        const result=typeof save==='function'?save():{ok:true};
        if(result?.ok===false){
          if(typeof showRequirementToast==='function')showRequirementToast(typeof L!=='undefined'&&L==='zh'?'文件无法保存，请重试。':'Files could not be saved. Please try again.');
          return;
        }
        if(typeof showSuccessToast==='function')showSuccessToast(`${count} ${typeof explorerText==='function'?explorerText('uploaded'):'file(s) uploaded.'}`);
        if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:true,animate:false});
      };
    }

    const folderBtn=document.querySelector('#createFolderBtn');
    if(folderBtn){
      folderBtn.onclick=()=>{
        const input=document.querySelector('#workspaceFolderName');
        const name=input?.value.trim()||'';
        if(!name)return;
        const parentId=clProcurementUploadTarget(workspace);
        workspace.files.push({
          id:`FOLDER-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          name,
          itemType:'folder',
          parentId,
          by:me?.u||'Procurement',
          time:typeof nowStamp==='function'?nowStamp():new Date().toISOString(),
          departmentFolder:'Procurement'
        });
        if(input)input.value='';
        if(typeof workspaceNewFolderOpen!=='undefined')workspaceNewFolderOpen=false;
        if(typeof currentWorkspaceFolderId!=='undefined')currentWorkspaceFolderId=parentId;
        if(typeof save==='function')save();
        if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:true,animate:false});
      };
    }
  }

  /* Re-bind after the standard task-room bindings so Procurement's routing wins. */
  if(typeof bindTaskWorkspaceForms==='function'){
    const clBaseBindTaskWorkspaceForms=bindTaskWorkspaceForms;
    bindTaskWorkspaceForms=function(...args){
      const result=clBaseBindTaskWorkspaceForms.apply(this,args);
      clBindProcurementWorkspaceUploads();
      return result;
    };
  }

  /* Dragging files from the computer into a Procurement project always places
     them in Procurement (or a subfolder already inside Procurement). */
  if(typeof workspaceDropZoneDrop==='function'){
    const clBaseWorkspaceDropZoneDrop=workspaceDropZoneDrop;
    workspaceDropZoneDrop=async function(event){
      const localFiles=[...(event?.dataTransfer?.files||[])];
      if(!(typeof isProcurementUser==='function'&&isProcurementUser())||!localFiles.length){
        return clBaseWorkspaceDropZoneDrop.apply(this,arguments);
      }
      event.preventDefault();
      event.currentTarget?.classList.remove('dragOver');
      const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
      if(!task)return;
      const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(clWorkspaceGroupKey(task)):null;
      if(!workspace)return;
      const target=clProcurementUploadTarget(workspace);
      if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(30000);
      try{
        const count=await clAddProcurementWorkspaceFiles(workspace,localFiles,target);
        if(typeof currentWorkspaceFolderId!=='undefined')currentWorkspaceFolderId=target;
        const result=typeof save==='function'?save():{ok:true};
        if(result?.ok===false){
          if(typeof showRequirementToast==='function')showRequirementToast(typeof L!=='undefined'&&L==='zh'?'文件无法保存，请重试。':'Files could not be saved. Please try again.');
          return;
        }
        if(typeof showSuccessToast==='function')showSuccessToast(`${count} ${typeof explorerText==='function'?explorerText('uploaded'):'file(s) uploaded.'}`);
        if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:true,animate:false});
      }finally{
        if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(1200);
      }
    };
  }

  /* Existing Procurement-uploaded files are migrated into each project's
     Procurement folder. This also guarantees the folder exists for every project. */
  function clMigrateProcurementFolders(){
    if(typeof salesProjectTasks==='undefined'||typeof getTaskWorkspace!=='function')return;
    let changed=false;
    const groups=[...new Set((salesProjectTasks||[]).map(task=>task.groupId||task.id).filter(Boolean))];
    for(const groupKey of groups){
      const workspace=getTaskWorkspace(groupKey);
      const procurementFolder=clProcurementFolder(workspace);
      if(!procurementFolder)continue;
      for(const item of workspace.files||[]){
        if(item.itemType!=='file'||item.id===procurementFolder.id)continue;
        let uploaderDept='';
        try{uploaderDept=(typeof getUserRecord==='function'?getUserRecord(item.by)?.dept:'')||'';}catch(_){ }
        const procurementTagged=item.sourceTag==='procurementDocument'||item.sourceTag==='purchaseOrderDocument'||item.sourceTag==='deliveryOrderDocument'||/purchase order|delivery order|procurement/i.test(String(item.kind||''));
        if((uploaderDept==='Procurement'||procurementTagged)&&!clFolderInside(workspace,item.parentId||'root',procurementFolder.id)){
          item.parentId=procurementFolder.id;
          item.departmentFolder='Procurement';
          changed=true;
        }
      }
    }
    if(changed&&typeof save==='function')save();
  }

  /* Latest render wrapper: keep Admin selector correct and reapply Procurement upload routing. */
  if(typeof renderAdmin==='function'){
    const clBaseRenderAdminAdminProcurement=renderAdmin;
    renderAdmin=function(...args){
      const result=clBaseRenderAdminAdminProcurement.apply(this,args);
      clFixAdminDepartmentSelector();
      clBindProcurementWorkspaceUploads();
      return result;
    };
  }

  /* Account page can also be reached by live-sync redraws. */
  document.addEventListener('change',event=>{
    if(event.target?.closest?.('#accForm')&&event.target?.name==='d')clFixAdminDepartmentSelector();
  },true);

  setTimeout(()=>{
    clMigrateProcurementFolders();
    clFixAdminDepartmentSelector();
    clBindProcurementWorkspaceUploads();
  },0);
})();

;
/* cargoLinkQaQcWorkflowV1 */
(()=>{
  if(window.__cargoLinkQaQcWorkflowV1)return;
  window.__cargoLinkQaQcWorkflowV1=true;

  Object.assign(T.en,{
    qualityTitle:'QA/QC Dashboard',
    qualitySub:'Schedule inspections, upload inspection evidence and hand completed projects to Logistics.',
    qaQcStage:'QA/QC',qaQcReady:'Ready for QA/QC',qaQcAwaitingSchedule:'Awaiting Inspection Date',qaQcScheduled:'Inspection Scheduled',qaQcCompleted:'QA/QC Completed',
    qaQcDashboardSub:'Manufacturing-completed projects waiting for quality inspection.',qaQcInspectionQueue:'Inspection Queue',qaQcCompletedInspections:'Completed Inspections',
    qaQcManufacturingEta:'Manufacturing Completion ETA',qaQcManufacturingCompletedAt:'Manufacturing Completed At',qaQcInspectionDate:'Inspection Date',qaQcInspectionLocation:'Inspection Location',
    qaQcInspectionLocationPh:'Factory / inspection location',qaQcScheduleInspection:'Save Inspection Date',qaQcScheduleSaved:'QA/QC inspection date saved.',
    qaQcEvidence:'Inspection Evidence',qaQcEvidenceSub:'Upload at least one inspection file and one inspection report. All file formats are supported.',qaQcPhotos:'Inspection Files',qaQcReports:'Inspection Reports',
    qaQcUploadEvidence:'Upload Evidence',qaQcEvidenceSaved:'QA/QC evidence uploaded.',qaQcRemarks:'Inspection Remarks',qaQcRemarksPh:'Add inspection findings or notes',
    qaQcCompleteHandover:'Complete QA/QC & Hand Over to Logistics',qaQcCompleteConfirm:'Confirm that the QA/QC inspection has passed and hand this project to Logistics?',
    qaQcHandoverDone:'QA/QC completed. Project handed over to Logistics.',qaQcNeedSchedule:'Set the inspection date before completing QA/QC.',qaQcNeedPhoto:'Upload at least one inspection file (any file type).',qaQcNeedReport:'Upload at least one inspection report.',
    qaQcReadyNotification:'Project ready for QA/QC inspection',qaQcScheduledNotification:'QA/QC inspection scheduled',qaQcLogisticsNotification:'QA/QC passed · Ready for Logistics',
    qaQcReadyUpdate:'Ready for QA/QC inspection',qaQcScheduledUpdate:'QA/QC inspection scheduled',qaQcEvidenceUpdate:'QA/QC evidence uploaded',qaQcCompletedUpdate:'QA/QC inspection completed',
    qaQcInspectionCalendar:'QA/QC Inspection',qaQcEtaCalendar:'Manufacturing Completion ETA',qaQcNoProjects:'No QA/QC projects in this section.',qaQcOpenProject:'Open Inspection',
    qaQcPhotosCount:'Inspection Files',qaQcReportsCount:'Reports',qaQcHandoverStatus:'Handover Status',qaQcHandedToLogistics:'Handed over to Logistics',clientQualityInspection:'Quality Inspection'
  });
  Object.assign(T.zh,{
    qualityTitle:'质量检验仪表板',qualitySub:'安排检验、上传检验证据，并在完成后移交物流部。',qaQcStage:'质量检验',qaQcReady:'待质量检验',qaQcAwaitingSchedule:'等待安排检验日期',qaQcScheduled:'已安排检验',qaQcCompleted:'质量检验已完成',
    qaQcDashboardSub:'查看生产完成后等待质量检验的项目。',qaQcInspectionQueue:'检验队列',qaQcCompletedInspections:'已完成检验',qaQcManufacturingEta:'生产预计完成日期',qaQcManufacturingCompletedAt:'生产完成时间',qaQcInspectionDate:'检验日期',qaQcInspectionLocation:'检验地点',qaQcInspectionLocationPh:'工厂／检验地点',qaQcScheduleInspection:'保存检验日期',qaQcScheduleSaved:'质量检验日期已保存。',
    qaQcEvidence:'检验证据',qaQcEvidenceSub:'完成质检前，请至少上传一份检验文件及一份检验报告，支持所有文件格式。',qaQcPhotos:'检验文件',qaQcReports:'检验报告',qaQcUploadEvidence:'上传证据',qaQcEvidenceSaved:'质量检验证据已上传。',qaQcRemarks:'检验备注',qaQcRemarksPh:'填写检验结果或备注',qaQcCompleteHandover:'完成质量检验并移交物流',qaQcCompleteConfirm:'确认质量检验合格并将项目移交物流部？',qaQcHandoverDone:'质量检验已完成，项目已移交物流部。',qaQcNeedSchedule:'请先设置检验日期。',qaQcNeedPhoto:'请至少上传一份检验文件（不限格式）。',qaQcNeedReport:'请至少上传一份检验报告。',qaQcReadyNotification:'项目已准备进行质量检验',qaQcScheduledNotification:'质量检验已安排',qaQcLogisticsNotification:'质量检验合格 · 可进行物流作业',qaQcReadyUpdate:'项目已准备质量检验',qaQcScheduledUpdate:'已安排质量检验',qaQcEvidenceUpdate:'已上传质量检验证据',qaQcCompletedUpdate:'质量检验已完成',qaQcInspectionCalendar:'质量检验',qaQcEtaCalendar:'生产预计完成日期',qaQcNoProjects:'此分类暂无质量检验项目。',qaQcOpenProject:'打开检验',qaQcPhotosCount:'检验文件',qaQcReportsCount:'报告',qaQcHandoverStatus:'移交状态',qaQcHandedToLogistics:'已移交物流部',clientQualityInspection:'质量检验'
  });

  const qaGroupKey=task=>typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');
  const qaRep=task=>typeof representativeTask==='function'?(representativeTask(task)||task):task;
  const qaOfficeBase=value=>typeof officeBase==='function'?officeBase(value):String(value||'').toUpperCase();
  function qaGroupEntries(task){const key=qaGroupKey(task);return (salesProjectTasks||[]).filter(entry=>(entry.groupId||entry.id)===key);}
  function qaProjectOffice(task){
    const update=currentQaQcUpdate(task);if(update?.qaOffice)return update.qaOffice;
    const group=qaGroupEntries(task);const manufacturing=group.find(entry=>entry.assignedDept==='Manufacturing'&&entry.assignedOffice);
    return manufacturing?.assignedOffice||task?.assignedOffice||task?.targetOffices?.[0]||me?.office||'';
  }
  function qaQualityUsers(task){const office=qaOfficeBase(qaProjectOffice(task));return (users||[]).filter(user=>user.dept==='Quality Assurance'&&qaOfficeBase(user.office)===office);}
  window.currentQaQcUpdate=function(task){return qaRep(task)?.qaQcUpdate||{};};
  function qaSetUpdate(task,patch){
    const key=qaGroupKey(task);let merged={...currentQaQcUpdate(task),...patch};
    (salesProjectTasks||[]).forEach(entry=>{if((entry.groupId||entry.id)!==key)return;entry.qaQcUpdate={...merged};entry.cargoUpdatedAt=patch.cargoUpdatedAt||entry.cargoUpdatedAt||nowStamp();});
    return merged;
  }
  function qaEnsureFolder(task){
    if(typeof getTaskWorkspace!=='function'||typeof ensureWorkspaceFolder!=='function')return null;
    const workspace=getTaskWorkspace(qaGroupKey(task));return ensureWorkspaceFolder(workspace,'QAQC');
  }
  function qaAddParticipants(task){
    if(typeof getTaskWorkspace!=='function')return;
    const workspace=getTaskWorkspace(qaGroupKey(task));workspace.extraParticipants=Array.isArray(workspace.extraParticipants)?workspace.extraParticipants:[];
    qaQualityUsers(task).forEach(user=>{if(!workspace.extraParticipants.includes(user.u))workspace.extraParticipants.push(user.u);});
  }
  function qaAddUpdate(task,entry={}){
    const stamp=entry.time||nowStamp();const activity={id:`QA-UPD-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,time:stamp,by:entry.by||me?.u||'System',stage:entry.stage||taskCargoStatus(task),...entry};
    cargoUpdateStore(qaGroupKey(task)).push(activity);if(typeof recordRecentActivity==='function')recordRecentActivity(task,activity);return activity;
  }
  function qaRemoveCalendarSource(task,source){const key=qaGroupKey(task);calItems=calItems.filter(item=>!(item.source===source&&item.projectGroupId===key));}
  function qaSyncManufacturingEtaCalendar(task){
    const key=qaGroupKey(task),eta=typeof taskEstimatedCompletionDate==='function'?taskEstimatedCompletionDate(task):'';qaRemoveCalendarSource(task,'qaManufacturingEta');if(!eta)return;
    qaQualityUsers(task).forEach(user=>calItems.push({title:`${task.projectId} · ${tr('qaQcEtaCalendar')}`,date:eta,time:'',location:qaProjectOffice(task)||'',person:'',reminder:'',remarks:`${tr('progress')}: ${typeof cargoProgressPercent==='function'?cargoProgressPercent(task):''}%`,owner:user.u,source:'qaManufacturingEta',projectGroupId:key}));
  }
  function qaSyncInspectionCalendar(task,update=currentQaQcUpdate(task)){
    const key=qaGroupKey(task);qaRemoveCalendarSource(task,'qaInspection');if(!update?.inspectionDate)return;
    qaQualityUsers(task).forEach(user=>calItems.push({title:`${task.projectId} · ${tr('qaQcInspectionCalendar')}`,date:update.inspectionDate,time:update.inspectionTime||'',location:update.inspectionLocation||qaProjectOffice(task)||'',person:'',reminder:'',remarks:update.remarks||'',owner:user.u,source:'qaInspection',projectGroupId:key}));
  }
  function qaRemovePrematureLogisticsAutomation(task){
    const key=qaGroupKey(task);calItems=calItems.filter(item=>!(item.source==='logisticsEta'&&item.projectGroupId===key));
    try{logisticsMilestoneNotifications=logisticsMilestoneNotifications.filter(item=>item.projectGroupId!==key);}catch(_e){}
  }

  // Cargo stage and visual tracker.
  cargoStages=function(){return [
    {value:'Inquiry',label:'inquiry'},{value:'Manufacturing',label:'manufacturingStage'},{value:'QA/QC',label:'qualityCheckStageDisplay'},
    {value:'Vessel and Container Booking',label:'bookingStage'},{value:'Ready for Pickup',label:'readyPickup'},{value:'In Transit',label:'inTransit'},
    {value:'Customs Clearance',label:'customsClearance'},{value:'Delivered',label:'deliveredStage'}
  ];};
  trackerStages=function(){return [{label:'inquiry'},{label:'manufacturingStage'},{label:'qualityCheckStageDisplay'},{label:'logisticsStageDisplay'},{label:'customClearanceStageDisplay'},{label:'shippedDestinationStageDisplay'}];};
  taskTrackerStageIndex=function(task){const stage=taskCargoStatus(task);if(stage==='Inquiry')return 0;if(stage==='Procurement'||stage==='Manufacturing')return 1;if(stage==='QA/QC')return 2;if(['Vessel and Container Booking','Ready for Pickup','In Transit'].includes(stage))return 3;if(stage==='Customs Clearance')return 4;if(stage==='Delivered')return 5;return 0;};
  const qaBaseProjectStageTone=projectStageTone;
  projectStageTone=function(task,showCompleted=false){if(!showCompleted&&taskCargoStatus(task)==='QA/QC')return 'stage-qa';return qaBaseProjectStageTone(task,showCompleted);};
  const qaBaseDashboardStatusColor=dashboardStatusColor;
  dashboardStatusColor=function(stage){if(stage==='QA/QC')return '#a855f7';return qaBaseDashboardStatusColor(stage);};
  const qaBaseDashboardStageTone=dashboardStageTone;
  dashboardStageTone=function(stage){if(stage==='QA/QC')return 'qa';return qaBaseDashboardStageTone(stage);};
  dashboardStatusCounts=function(){const order=['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];const counts=Object.fromEntries(order.map(stage=>[stage,0]));dashboardVisibleProjectTasks().forEach(task=>{const stage=taskCargoStatus(task);counts[stage]=(counts[stage]||0)+1;});return counts;};

  // QA/QC activity titles and metadata.
  const qaBaseCargoUpdateTitle=cargoUpdateTitle;
  cargoUpdateTitle=function(entry){if(entry?.type==='qaQcReady')return tr('qaQcReadyUpdate');if(entry?.type==='qaQcScheduled')return tr('qaQcScheduledUpdate');if(entry?.type==='qaQcEvidence')return tr('qaQcEvidenceUpdate');if(entry?.type==='qaQcCompleted')return tr('qaQcCompletedUpdate');return qaBaseCargoUpdateTitle(entry);};
  const qaBaseCargoUpdateMeta=cargoUpdateMeta;
  cargoUpdateMeta=function(entry){
    if(entry?.type&&String(entry.type).startsWith('qaQc')){
      const lines=[`${tr('updatedBy')}: ${entry.by||'-'} · ${entry.time||'-'}`];
      if(entry.manufacturingEta)lines.push(`${tr('qaQcManufacturingEta')}: ${entry.manufacturingEta}`);
      if(entry.inspectionDate)lines.push(`${tr('qaQcInspectionDate')}: ${entry.inspectionDate}${entry.inspectionTime?' '+entry.inspectionTime:''}`);
      if(entry.inspectionLocation)lines.push(`${tr('qaQcInspectionLocation')}: ${entry.inspectionLocation}`);
      if(entry.photoCount!==undefined)lines.push(`${tr('qaQcPhotosCount')}: ${entry.photoCount}`);
      if(entry.reportCount!==undefined)lines.push(`${tr('qaQcReportsCount')}: ${entry.reportCount}`);
      if(entry.remarks)lines.push(entry.remarks);
      return lines.map(escapeHtml).join('<br>');
    }
    return qaBaseCargoUpdateMeta(entry);
  };
  const qaBaseActivityIcon=recentActivityIconForEntryType;
  recentActivityIconForEntryType=function(type=''){if(String(type).startsWith('qaQc'))return '🧪';return qaBaseActivityIcon(type);};
  const qaBaseActivityTitle=recentActivityDisplayTitle;
  recentActivityDisplayTitle=function(item={}){if(item.projectId&&String(item.titleKey||'').startsWith('qaQc')){const map={qaQcReady:'qaQcReadyUpdate',qaQcScheduled:'qaQcScheduledUpdate',qaQcEvidence:'qaQcEvidenceUpdate',qaQcCompleted:'qaQcCompletedUpdate'};return `${item.projectId} · ${tr(map[item.titleKey]||'qaQcStage')}`;}return qaBaseActivityTitle(item);};

  // QA/QC now owns the handover point. Logistics cannot work during Manufacturing or QA/QC.
  const qaBaseCanAccessSalesTask=canAccessSalesTask;
  canAccessSalesTask=function(task){
    if(isQualityUser()){
      if(!task?.projectConfirmed||isClientUser())return false;
      const qa=currentQaQcUpdate(task),office=qaOfficeBase(me?.office),projectOffice=qaOfficeBase(qa.qaOffice||qaProjectOffice(task));
      return !!qa.status&&office===projectOffice;
    }
    if(isLogisticsUser()&&['Manufacturing','QA/QC'].includes(taskCargoStatus(task)))return false;
    return qaBaseCanAccessSalesTask(task);
  };
  const qaBaseCanUpdateLogisticsWork=canUpdateLogisticsWork;
  canUpdateLogisticsWork=function(task){const qa=currentQaQcUpdate(task);if(taskCargoStatus(task)==='QA/QC')return false;if(qa.status&&qa.status!=='Completed')return false;return qaBaseCanUpdateLogisticsWork(task);};
  const qaBaseDepartmentStageRequiresWork=departmentStageRequiresWork;
  departmentStageRequiresWork=function(task,dept){if(dept==='Quality Assurance')return task?.status==='Ongoing'&&taskCargoStatus(task)==='QA/QC'&&currentQaQcUpdate(task).status!=='Completed';if(dept==='Logistics'&&['Manufacturing','QA/QC'].includes(taskCargoStatus(task)))return false;return qaBaseDepartmentStageRequiresWork(task,dept);};
  const qaBaseTaskRequiresCurrentUserWork=taskRequiresCurrentUserWork;
  taskRequiresCurrentUserWork=function(task){if(isQualityUser())return departmentStageRequiresWork(task,'Quality Assurance');return qaBaseTaskRequiresCurrentUserWork(task);};
  const qaBaseOngoingJobs=ongoingSalesJobsForCurrentManager;
  ongoingSalesJobsForCurrentManager=function(){const rows=qaBaseOngoingJobs();if(isLogisticsManager())return rows.filter(task=>!['Manufacturing','QA/QC'].includes(taskCargoStatus(task)));return rows;};

  // During manufacturing, ETA goes to QA/QC rather than unlocking Logistics at 90%.
  syncLogisticsProgressAutomation=function(task,previousProgress=0,completedNow=false){qaSyncManufacturingEtaCalendar(task);if(completedNow)qaRemovePrematureLogisticsAutomation(task);if(typeof updateNotificationBadge==='function')updateNotificationBadge();};

  // Convert a Manufacturing completion into a QA/QC handover.
  const qaBaseUpdateManufacturingWork=updateManufacturingWork;
  updateManufacturingWork=function(taskId){
    const before=(salesProjectTasks||[]).find(entry=>entry.id===taskId);const beforeStage=before?taskCargoStatus(before):'';const qaOffice=before?.assignedOffice||me?.office||'';
    const result=qaBaseUpdateManufacturingWork.apply(this,arguments);
    const current=(salesProjectTasks||[]).find(entry=>entry.id===taskId)||(before?qaRep(before):null);if(!current)return result;
    const afterStage=taskCargoStatus(current);
    if(beforeStage==='Manufacturing'&&afterStage==='Vessel and Container Booking'&&Number(cargoProgressPercent(current))>=100){
      const stamp=nowStamp(),eta=typeof taskEstimatedCompletionDate==='function'?taskEstimatedCompletionDate(current):'';
      const update={...currentQaQcUpdate(current),status:'Awaiting Scheduling',qaOffice,manufacturingEta:eta||'',manufacturingCompletedAt:stamp,manufacturingCompletedBy:me?.u||'',inspectionDate:'',inspectionTime:'',inspectionLocation:'China',remarks:'',photoFileIds:[],photoNames:[],reportFileIds:[],reportNames:[],readyAt:stamp,completedAt:'',completedBy:''};
      (salesProjectTasks||[]).forEach(entry=>{if((entry.groupId||entry.id)!==qaGroupKey(current))return;entry.cargoStatus='QA/QC';entry.qaQcUpdate={...update};entry.cargoUpdatedAt=stamp;});
      const updated=qaRep(current);qaEnsureFolder(updated);qaAddParticipants(updated);qaRemovePrematureLogisticsAutomation(updated);qaSyncManufacturingEtaCalendar(updated);
      try{const entries=cargoUpdateStore(qaGroupKey(updated));const m=[...entries].reverse().find(e=>e.type==='manufacturingCompleted');if(m)m.stage='QA/QC';}catch(_e){}
      qaAddUpdate(updated,{type:'qaQcReady',stage:'QA/QC',manufacturingEta:eta,qaOffice,time:stamp,by:me?.u||'Manufacturing'});
      save();showSuccessToast(L==='zh'?'生产已完成，QA/QC 团队已收到通知。':'Manufacturing completed. QA/QC has been notified.');
      if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    }
    return result;
  };

  function qaStatusClass(status){return status==='Completed'?'done':status==='Scheduled'?'scheduled':'waiting';}
  function qaStatusLabel(update){if(update?.status==='Completed')return tr('qaQcCompleted');if(update?.status==='Scheduled')return tr('qaQcScheduled');return tr('qaQcAwaitingSchedule');}
  function qaEvidenceFiles(task){const workspace=getTaskWorkspace(qaGroupKey(task));return (workspace.files||[]).filter(file=>file.itemType==='file'&&['qaQcPhoto','qaQcReport'].includes(file.sourceTag));}
  function qaEvidenceCounts(task){const files=qaEvidenceFiles(task);return {photos:files.filter(f=>f.sourceTag==='qaQcPhoto').length,reports:files.filter(f=>f.sourceTag==='qaQcReport').length};}
  function qaQcWorkCardHTML(task){
    const update=currentQaQcUpdate(task),counts=qaEvidenceCounts(task),editable=(isQualityUser()||isAdminUser())&&taskCargoStatus(task)==='QA/QC'&&update.status!=='Completed';
    const evidence=qaEvidenceFiles(task);
    const summary=`<div class="taskRequirements"><div class="requirementCard"><div class="requirementMetrics"><span>${tr('qaQcManufacturingEta')}: ${escapeHtml(update.manufacturingEta||'-')}</span><span>${tr('qaQcManufacturingCompletedAt')}: ${escapeHtml(update.manufacturingCompletedAt||'-')}</span><span>${tr('qaQcInspectionDate')}: ${escapeHtml(update.inspectionDate||'-')}</span><span>${tr('qaQcInspectionLocation')}: ${escapeHtml(update.inspectionLocation||'-')}</span><span>${tr('qaQcPhotosCount')}: ${counts.photos}</span><span>${tr('qaQcReportsCount')}: ${counts.reports}</span></div>${update.remarks?`<div class="requirementNote">${escapeHtml(update.remarks)}</div>`:''}</div></div>`;
    if(!editable)return `<div class="workspaceSummarySide"><div class="workUpdateCard"><div class="projectCardTop"><h4>${tr('qaQcStage')}</h4><span class="qaStatus ${qaStatusClass(update.status)}">${qaStatusLabel(update)}</span></div>${summary}${update.status==='Completed'?`<div class="qaHandoverBanner">✓ ${tr('qaQcHandedToLogistics')} · ${escapeHtml(update.completedBy||'-')} · ${escapeHtml(update.completedAt||'-')}</div>`:''}${evidence.length?`<div class="qaEvidenceList">${evidence.map(f=>`<div class="qaEvidenceItem">${f.sourceTag==='qaQcPhoto'?'📎':'📄'} ${escapeHtml(f.name)}</div>`).join('')}</div>`:''}</div></div>`;
    const scheduled=!!update.inspectionDate;
    return `<div class="workspaceSummarySide multiCards"><div class="workUpdateCard"><div class="projectCardTop"><h4>${tr('qaQcStage')}</h4><span class="qaStatus ${qaStatusClass(update.status)}">${qaStatusLabel(update)}</span></div><p>${tr('qaQcDashboardSub')}</p>${summary}<div id="qaQcMsg" class="msg"></div><form id="qaScheduleForm" class="workUpdateForm"><div class="group"><label>${tr('qaQcInspectionDate')}</label><input id="qaInspectionDate" type="date" value="${escapeHtml(update.inspectionDate||'')}" required></div><div class="group"><label>${tr('qaQcInspectionLocation')}</label><input id="qaInspectionLocation" value="China" readonly aria-readonly="true" title="Inspection location is fixed to China" required></div><div class="group full"><label>${tr('qaQcRemarks')}</label><textarea id="qaInspectionRemarks" placeholder="${escapeHtml(tr('qaQcRemarksPh'))}">${escapeHtml(update.remarks||'')}</textarea></div><button class="btn full" type="submit">${tr('qaQcScheduleInspection')}</button></form></div>${scheduled?`<div class="workUpdateCard"><h4>${tr('qaQcEvidence')}</h4><p>${tr('qaQcEvidenceSub')}</p><form id="qaEvidenceForm" class="workUpdateForm"><div class="group full"><label>${tr('qaQcPhotos')} *</label><input id="qaPhotoFiles" type="file" multiple></div><div class="group full"><label>${tr('qaQcReports')} *</label><input id="qaReportFiles" type="file" multiple></div><button class="btn full" type="submit">${tr('qaQcUploadEvidence')}</button></form><div class="qaEvidenceList">${evidence.length?evidence.map(f=>`<div class="qaEvidenceItem">${f.sourceTag==='qaQcPhoto'?'📎':'📄'} ${escapeHtml(f.name)} · ${escapeHtml(f.by||'-')}</div>`).join(''):`<div class="qaEvidenceItem">${tr('noData')}</div>`}</div></div><div class="workUpdateCard"><h4>${tr('qaQcCompleteHandover')}</h4><p>${tr('qaQcEvidenceSub')}</p><form id="qaCompleteForm"><button class="btn" type="submit">✓ ${tr('qaQcCompleteHandover')}</button></form></div>`:''}</div>`;
  }
  const qaBaseWorkspaceSummary=taskWorkspaceSummarySideHTML;
  taskWorkspaceSummarySideHTML=function(task){const update=currentQaQcUpdate(task);if((isQualityUser()||isAdminUser())&&(taskCargoStatus(task)==='QA/QC'||update.status))return qaQcWorkCardHTML(task);return qaBaseWorkspaceSummary(task);};

  window.qaScheduleInspection=function(taskId){
    const task=(salesProjectTasks||[]).find(entry=>entry.id===taskId);if(!task||!(isQualityUser()||isAdminUser()))return;
    const inspectionDate=$('#qaInspectionDate')?.value||'',inspectionTime=$('#qaInspectionTime')?.value||'',inspectionLocation='China',remarks=$('#qaInspectionRemarks')?.value.trim()||'';
    if(!inspectionDate){showRequirementToast(tr('qaQcNeedSchedule'));return;}
    const wasScheduled=!!currentQaQcUpdate(task).inspectionDate;const update=qaSetUpdate(task,{status:'Scheduled',inspectionDate,inspectionTime,inspectionLocation,remarks,scheduledAt:nowStamp(),scheduledBy:me?.u||'',qaOffice:currentQaQcUpdate(task).qaOffice||qaProjectOffice(task)});
    qaSyncInspectionCalendar(task,update);qaAddUpdate(task,{type:'qaQcScheduled',stage:'QA/QC',round:Math.max(1,Number(update.attempt)||1),inspectionDate,inspectionTime,inspectionLocation,remarks,rescheduled:wasScheduled});save();showSuccessToast(wasScheduled?tr('qaInspectionUpdated'):tr('qaQcScheduleSaved'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  async function qaReadAndStoreFiles(task,files,sourceTag,kind){
    const workspace=getTaskWorkspace(qaGroupKey(task)),folder=qaEnsureFolder(task);const records=[];
    for(const file of files){const dataUrl=await readFileAsDataUrl(file);const record={id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:file.name,itemType:'file',parentId:folder?.id||'root',by:me?.u||'QA/QC',time:nowStamp(),kind,dataUrl,text:'',sourceTag};workspace.files.push(record);records.push(record);}
    return records;
  }
  window.qaUploadEvidence=async function(taskId){
    const task=(salesProjectTasks||[]).find(entry=>entry.id===taskId);if(!task||!(isQualityUser()||isAdminUser()))return;
    const photos=[...($('#qaPhotoFiles')?.files||[])],reports=[...($('#qaReportFiles')?.files||[])];if(!photos.length&&!reports.length){showRequirementToast(`${tr('qaQcNeedPhoto')} / ${tr('qaQcNeedReport')}`);return;}
    if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(30000);
    try{const photoRecords=await qaReadAndStoreFiles(task,photos,'qaQcPhoto','QA/QC Inspection File');const reportRecords=await qaReadAndStoreFiles(task,reports,'qaQcReport','QA/QC Inspection Report');const current=currentQaQcUpdate(task);qaSetUpdate(task,{photoFileIds:[...(current.photoFileIds||[]),...photoRecords.map(r=>r.id)],photoNames:[...(current.photoNames||[]),...photoRecords.map(r=>r.name)],reportFileIds:[...(current.reportFileIds||[]),...reportRecords.map(r=>r.id)],reportNames:[...(current.reportNames||[]),...reportRecords.map(r=>r.name)],evidenceUpdatedAt:nowStamp(),evidenceUpdatedBy:me?.u||''});const counts=qaEvidenceCounts(task);qaAddUpdate(task,{type:'qaQcEvidence',stage:'QA/QC',photoCount:counts.photos,reportCount:counts.reports,inspectionDate:current.inspectionDate});save();showSuccessToast(tr('qaQcEvidenceSaved'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});}finally{if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(1200);}
  };
  window.qaCompleteInspection=function(taskId){
    const task=(salesProjectTasks||[]).find(entry=>entry.id===taskId);if(!task||!(isQualityUser()||isAdminUser()))return;const current=currentQaQcUpdate(task),counts=qaEvidenceCounts(task);
    if(!current.inspectionDate){showRequirementToast(tr('qaQcNeedSchedule'));return;}if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&counts.photos<1){showRequirementToast(tr('qaQcNeedPhoto'));return;}if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&counts.reports<1){showRequirementToast(tr('qaQcNeedReport'));return;}
    const doComplete=()=>{const stamp=nowStamp();qaSetUpdate(task,{status:'Completed',completedAt:stamp,completedBy:me?.u||'',handoverAt:stamp,handoverTo:'Logistics'});(salesProjectTasks||[]).forEach(entry=>{if((entry.groupId||entry.id)!==qaGroupKey(task))return;if(taskCargoStatus(entry)==='QA/QC')entry.cargoStatus='Vessel and Container Booking';entry.cargoUpdatedAt=stamp;});const updated=qaRep(task);qaAddUpdate(updated,{type:'qaQcCompleted',stage:'Vessel and Container Booking',inspectionDate:current.inspectionDate,inspectionLocation:current.inspectionLocation,photoCount:counts.photos,reportCount:counts.reports,remarks:current.remarks});qaRemoveCalendarSource(updated,'qaManufacturingEta');save();showSuccessToast(tr('qaQcHandoverDone'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});};
    if(typeof openConfirm==='function')openConfirm(tr('qaQcCompleteConfirm'),doComplete);else if(confirm(tr('qaQcCompleteConfirm')))doComplete();
  };

  const qaBaseBindTaskWorkspaceForms=bindTaskWorkspaceForms;
  bindTaskWorkspaceForms=function(){const result=qaBaseBindTaskWorkspaceForms.apply(this,arguments);const task=currentTaskRoom();if(!task)return result;const schedule=$('#qaScheduleForm');if(schedule)schedule.onsubmit=e=>{e.preventDefault();qaScheduleInspection(task.id);};const evidence=$('#qaEvidenceForm');if(evidence)evidence.onsubmit=async e=>{e.preventDefault();await qaUploadEvidence(task.id);};const complete=$('#qaCompleteForm');if(complete)complete.onsubmit=e=>{e.preventDefault();qaCompleteInspection(task.id);};return result;};

  // QA/QC account navigation and compact inspection workspace.
  let qaSearch='';
  function qaRelatedProjects(completed=false){
    const office=qaOfficeBase(me?.office),seen=new Set(),rows=[];
    (salesProjectTasks||[]).forEach(task=>{const key=qaGroupKey(task);if(seen.has(key))return;const rep=qaRep(task),update=currentQaQcUpdate(rep);if(!update.status||qaOfficeBase(update.qaOffice||qaProjectOffice(rep))!==office)return;if(completed?(update.status!=='Completed'):(update.status==='Completed'))return;seen.add(key);rows.push(rep);});
    return rows.sort((a,b)=>{const au=currentQaQcUpdate(a),bu=currentQaQcUpdate(b);if(completed)return String(bu.completedAt||'').localeCompare(String(au.completedAt||''));return String(au.inspectionDate||au.manufacturingEta||'9999-12-31').localeCompare(String(bu.inspectionDate||bu.manufacturingEta||'9999-12-31'));});
  }
  function qaProjectCard(task){const u=currentQaQcUpdate(task),counts=qaEvidenceCounts(task);return `<div class="qaProjectCard" onclick="openTaskWorkspace('${escapeHtml(task.id)}')"><div class="qaProjectCardTop"><div style="min-width:0"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b></div><span class="qaStatus ${qaStatusClass(u.status)}">${qaStatusLabel(u)}</span></div><div class="qaMeta"><span>${tr('qaQcManufacturingEta')}: ${escapeHtml(u.manufacturingEta||'-')}</span><span>${tr('qaQcInspectionDate')}: ${escapeHtml(u.inspectionDate||'-')}</span><span>${tr('qaQcPhotosCount')}: ${counts.photos} · ${tr('qaQcReportsCount')}: ${counts.reports}</span></div><div class="qaCardActions"><button class="btn mini" type="button" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${tr('qaQcOpenProject')}</button></div></div>`;}
  function qaInspectionListHTML(completed=false){const q=qaSearch.trim().toLowerCase();const rows=qaRelatedProjects(completed).filter(task=>`${task.projectId||''} ${task.title||''} ${currentQaQcUpdate(task).inspectionDate||''}`.toLowerCase().includes(q));return `<div class="projectBoardShell"><div class="projectBoardHeader"><div class="projectBoardTitle"><h3>${completed?tr('qaQcCompletedInspections'):tr('qaQcInspectionQueue')}</h3>${completed?'':`<p>${rows.length} ${L==='zh'?'个项目':'projects'}</p>`}</div></div><div class="projectBoardActions"><div class="projectSearchWide"><span class="searchMiniIcon">🔎</span><input id="qaSearchInput" placeholder="${tr('projectSearchPh')}" value="${escapeHtml(qaSearch)}"></div></div><div class="qaQueue">${rows.length?rows.map(qaProjectCard).join(''):`<div class="card"><p class="muted">${tr('qaQcNoProjects')}</p></div>`}</div></div>`;}
  function qaDashboardHTML(){const waiting=qaRelatedProjects(false),done=qaRelatedProjects(true),scheduled=waiting.filter(t=>currentQaQcUpdate(t).status==='Scheduled'),unscheduled=waiting.filter(t=>currentQaQcUpdate(t).status!=='Scheduled');return `<div class="qaStats"><div class="qaStat"><span>${tr('qaQcAwaitingSchedule')}</span><b>${unscheduled.length}</b></div><div class="qaStat"><span>${tr('qaQcScheduled')}</span><b>${scheduled.length}</b></div></div><div class="card"><div class="panelTitle"><h3>${tr('qaQcInspectionQueue')}</h3><p>${tr('qaQcDashboardSub')}</p></div><div class="qaQueue">${waiting.length?waiting.slice(0,9).map(qaProjectCard).join(''):`<p class="muted">${tr('qaQcNoProjects')}</p>`}</div></div><div id="calendarCard" class="card">${calendarHTML()}</div><div class="card qaDashboardOrgCard"><div class="panelTitle"><h3>${tr('orgChart')}</h3><p>${displayDept(me?.dept||'Quality Assurance')} · ${displayOffice(me?.office||'')}</p></div>${orgHTML()}</div>`;}
  window.setQaQcSearch=function(value){qaSearch=value||'';const target=page==='completed';const content=$('#content');if(content)content.innerHTML=qaInspectionListHTML(target);const input=$('#qaSearchInput');if(input){input.value=qaSearch;input.focus();input.setSelectionRange(input.value.length,input.value.length);input.oninput=e=>setQaQcSearch(e.target.value);}};
  function qaBindSearch(){const input=$('#qaSearchInput');if(input)input.oninput=e=>setQaQcSearch(e.target.value);}

  const qaBaseNormalizePage=normalizePage;
  normalizePage=function(p){if(isQualityUser()&&['dash','ongoing','completed','taskRoom','recentActivity'].includes(p))return p;return qaBaseNormalizePage(p);};
  const qaBaseConfigureNav=configureNav;
  configureNav=function(){qaBaseConfigureNav();if(!isQualityUser())return;$('#tasksDropdown')?.classList.remove('hide');$('#projectCreateBtn')?.classList.add('hide');$('#procurementItemsBtn')?.classList.add('hide');$('#inventoryBtn')?.classList.add('hide');$('#manageAssignDropdown')?.classList.add('hide');$('#accBtn')?.classList.add('hide');$('#reqBtn')?.classList.add('hide');};
  const qaBaseSalesRelevantTasks=salesRelevantTasks;
  salesRelevantTasks=function(showCompleted=false){if(!isQualityUser())return qaBaseSalesRelevantTasks(showCompleted);return qaRelatedProjects(false).concat(qaRelatedProjects(true)).filter(task=>showCompleted?currentQaQcUpdate(task).status==='Completed':currentQaQcUpdate(task).status!=='Completed');};
  const qaBaseRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    if(!isQualityUser()||!['dash','ongoing','completed'].includes(p))return qaBaseRenderAdmin(p,options);
    qaBaseRenderAdmin('dash',{...options,animate:false});page=p;setActive(page);$('#adminTitle').textContent=tr('qualityTitle');$('#adminSub').textContent=tr('qualitySub');$('#calendarSub').textContent=tr('qualitySub');updateTopActions();updateNotificationBadge();const c=$('#content');c.innerHTML=p==='dash'?qaDashboardHTML():qaInspectionListHTML(p==='completed');qaBindSearch();applyDateMinimums(c);persistViewState();if(options.animate!==false)animateViewMount();return;
  };

  // Notifications: QA/QC receives Manufacturing handover; Logistics receives QA/QC handover.
  const qaBaseSystemNotifications=systemNotifications;
  systemNotifications=function(){const items=qaBaseSystemNotifications();const dismissed=typeof s7v2DismissedSet==='function'?s7v2DismissedSet():new Set();
    if(isQualityUser())qaRelatedProjects(false).slice(0,12).forEach(task=>{const u=currentQaQcUpdate(task),key=`qaqc|${qaGroupKey(task)}|${u.status}|${u.inspectionDate||u.readyAt||''}`;if(dismissed.has(key))return;items.unshift({icon:'🧪',title:`${task.projectId||'-'} · ${u.status==='Scheduled'?tr('qaQcScheduledNotification'):tr('qaQcReadyNotification')}`,meta:u.status==='Scheduled'?`${tr('qaQcInspectionDate')}: ${u.inspectionDate||'-'} · ${tr('qaQcInspectionLocation')}: ${u.inspectionLocation||'-'}`:`${tr('qaQcManufacturingEta')}: ${u.manufacturingEta||'-'} · ${tr('qaQcNeedSchedule')}`,_dismissKey:key,clearable:true});});
    if(isLogisticsUser()){const seen=new Set();(salesProjectTasks||[]).forEach(task=>{const key=qaGroupKey(task);if(seen.has(key))return;seen.add(key);const u=currentQaQcUpdate(task);if(u.status!=='Completed'||!u.completedAt)return;if(!qaBaseCanAccessSalesTask(task)&&!['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'].includes(taskCargoStatus(task)))return;const nKey=`qaqc-handover|${key}|${u.completedAt}`;if(dismissed.has(nKey))return;items.unshift({icon:'✅',title:`${task.projectId||'-'} · ${tr('qaQcLogisticsNotification')}`,meta:`${tr('qaQcInspectionDate')}: ${u.inspectionDate||'-'} · ${tr('updatedBy')}: ${u.completedBy||'-'}`,_dismissKey:nKey,clearable:true});});}
    return items;};

  // Client milestone now reflects QA/QC while the inspection is pending.
  if(typeof clientNextMilestone==='function'){
    const qaBaseClientNextMilestone=clientNextMilestone;
    clientNextMilestone=function(task){if(taskCargoStatus(task)==='QA/QC'){const u=currentQaQcUpdate(task);return {label:tr('clientQualityInspection'),date:u.inspectionDate||u.manufacturingEta||task.deadline||''};}return qaBaseClientNextMilestone(task);};
  }

  // Ensure QA/QC folders exist on existing projects too.
  function qaMigrateFolders(){const seen=new Set();(salesProjectTasks||[]).forEach(task=>{const key=qaGroupKey(task);if(seen.has(key))return;seen.add(key);try{qaEnsureFolder(task);}catch(_e){}});}
  setTimeout(()=>{qaMigrateFolders();if(me&&isQualityUser()&&$('#systemPage')&&!$('#systemPage').classList.contains('hide')){configureNav();renderAdmin(page||'dash',{preserveScroll:true,animate:false});}},0);
})();

;
/* cargoLinkDepartmentTaskTabsScript */
(function(){
  if(typeof T==='undefined')return;
  Object.assign(T.en,{
    requiresAttentionTab:'Requires Attention',ongoingTaskTab:'Ongoing Task',completedTaskTab:'Completed Task',
    departmentTaskCenter:'Department Task Centre',departmentTaskCenterSub:'Every confirmed project is visible here. Assign workers early; projects that reach your department without an assignee move to Requires Attention.',
    requiresWorkerAssignment:'Worker Assignment Required',departmentActive:'Department Active',workerPrepared:'Worker Assigned',waitingForDepartment:'Waiting for Department',departmentCompleted:'Department Completed',procurementNotRequired:'No Procurement Required',
    assignWorkers:'Assign Worker',editWorkers:'Edit Workers',assignedWorkers:'Assigned Workers',noAssignedWorkers:'No worker assigned',
    attentionEmpty:'No projects currently require manager attention.',ongoingEmpty:'No ongoing projects for this department.',completedEmpty:'No completed department tasks yet.',
    qaAssignedProjects:'My Assigned QA/QC Projects',qaAssignedProjectsSub:'Only QA/QC projects assigned to you are shown here.',assignmentRequiredBeforeWork:'Assign at least one worker before department work begins.'
  });
  Object.assign(T.zh,{
    requiresAttentionTab:'需要处理',ongoingTaskTab:'进行中任务',completedTaskTab:'已完成任务',
    departmentTaskCenter:'部门任务中心',departmentTaskCenterSub:'所有已确认项目都会显示在这里。经理可提前分配员工；项目到达本部门而尚未分配时会进入“需要处理”。',
    requiresWorkerAssignment:'需要分配员工',departmentActive:'部门处理中',workerPrepared:'员工已分配',waitingForDepartment:'等待到达本部门',departmentCompleted:'本部门已完成',procurementNotRequired:'无需采购',
    assignWorkers:'分配员工',editWorkers:'编辑员工',assignedWorkers:'已分配员工',noAssignedWorkers:'尚未分配员工',
    attentionEmpty:'目前没有需要经理处理的项目。',ongoingEmpty:'本部门暂无进行中项目。',completedEmpty:'暂无已完成的部门任务。',
    qaAssignedProjects:'我的 QA/QC 项目',qaAssignedProjectsSub:'这里只显示已分配给你的 QA/QC 项目。',assignmentRequiredBeforeWork:'开始部门工作前，请至少分配一名员工。'
  });

  let deptManagerTab='ongoing';
  const deptStageOrder=['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];
  const deptGroupKey=task=>typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');
  const deptRep=task=>typeof representativeTask==='function'?(representativeTask(task)||task):task;
  const deptOffice=value=>typeof officeBase==='function'?officeBase(value):String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();
  const isQaManager=()=>typeof isQualityUser==='function'&&isQualityUser()&&(me?.position||'')==='Manager';
  const isDeptManager=()=>typeof isManufacturingManager==='function'&&isManufacturingManager()||typeof isProcurementManager==='function'&&isProcurementManager()||typeof isLogisticsManager==='function'&&isLogisticsManager()||isQaManager();
  function managerDept(){if(typeof isManufacturingManager==='function'&&isManufacturingManager())return 'Manufacturing';if(typeof isProcurementManager==='function'&&isProcurementManager())return 'Procurement';if(typeof isLogisticsManager==='function'&&isLogisticsManager())return 'Logistics';if(isQaManager())return 'Quality Assurance';return '';}
  function projectMatchesManagerOffice(task){const mine=deptOffice(me?.office);if(!mine)return true;const group=(salesProjectTasks||[]).filter(e=>deptGroupKey(e)===deptGroupKey(task));const offices=[...(task?.targetOffices||[]),task?.assignedOffice,...group.map(e=>e.assignedOffice),...group.map(e=>e.office)].filter(Boolean).map(deptOffice);return offices.includes(mine);}
  function groupedConfirmedProjects(){const seen=new Set(),rows=[];(salesProjectTasks||[]).forEach(entry=>{const key=deptGroupKey(entry);if(seen.has(key))return;const group=(salesProjectTasks||[]).filter(x=>deptGroupKey(x)===key);const confirmed=group.some(x=>x.projectConfirmed);if(!confirmed)return;const rep=deptRep(entry);if(!projectMatchesManagerOffice(rep))return;seen.add(key);rows.push(rep);});return rows;}
  function deptAssignments(task,dept=managerDept()){
    const key=deptGroupKey(task),office=deptOffice(me?.office);
    if(dept==='Quality Assurance')return [...new Set((deptRep(task)?.qaQcAssignees||[]).filter(Boolean))];
    const source=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:dept==='Logistics'?logisticsTasks:[];
    return [...new Set((source||[]).filter(t=>deptOffice(t.office)===office&&((t.linkedSalesGroupId||'')===key||(t.linkedSalesTaskId||'')===task.id||(t.linkedSalesTaskId||'')===key)).map(t=>t.assignedTo).filter(Boolean))];
  }
  function procurementRequestFor(task){try{if(typeof s7MaterialRequestForTask==='function')return s7MaterialRequestForTask(task)||null;}catch(_e){}return null;}
  function procurementUsed(task){const req=procurementRequestFor(task);if(req){try{if(typeof s7RequestHasShortage==='function')return !!s7RequestHasShortage(req);}catch(_e){}return !!(req.submittedAt||req.procurementUpdate?.orderId||req.status==='Received'||req.status==='Delivered');}const u=typeof currentProcurementUpdate==='function'?currentProcurementUpdate(task):{};return !!(u?.orderId||u?.documentName||u?.deliveryOrderName||u?.goodsReceivedAt);}
  function stageIndex(task){return deptStageOrder.indexOf(typeof taskCargoStatus==='function'?taskCargoStatus(task):task?.cargoStatus||'Inquiry');}
  function deptReached(task,dept=managerDept()){
    const stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):task?.cargoStatus;
    if(dept==='Manufacturing')return stage==='Manufacturing';
    if(dept==='Procurement')return stage==='Procurement';
    if(dept==='Quality Assurance')return stage==='QA/QC';
    if(dept==='Logistics')return ['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage);
    return false;
  }
  function deptCompleted(task,dept=managerDept()){
    return cl37ProjectDelivered(task); // Completion is project-wide, not a departmental handoff.
    if(task?.status==='Completed'||(typeof taskCargoStatus==='function'&&taskCargoStatus(task)==='Delivered'))return true;
    const idx=stageIndex(task);
    if(dept==='Manufacturing')return idx>deptStageOrder.indexOf('Manufacturing');
    if(dept==='Quality Assurance'){const u=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):{};return u?.status==='Completed'||idx>deptStageOrder.indexOf('QA/QC');}
    if(dept==='Logistics')return idx>=deptStageOrder.indexOf('Delivered');
    if(dept==='Procurement'){
      const req=procurementRequestFor(task);
      if(req){if(!procurementUsed(task))return true;return ['Received','Delivered','Completed'].includes(req.status)||idx>deptStageOrder.indexOf('Procurement');}
      return idx>deptStageOrder.indexOf('Manufacturing');
    }
    return false;
  }
  function deptState(task,dept=managerDept()){
    const assigned=deptAssignments(task,dept),reached=deptReached(task,dept),done=deptCompleted(task,dept);
    if(done){if(dept==='Procurement'&&!procurementUsed(task))return {label:tr('procurementNotRequired'),tone:'done'};return {label:tr('departmentCompleted'),tone:'done'};}
    if(cl37NeedsAction(task,dept,'Manager'))return {label:tr('requiresAttentionTab'),tone:'attention'};
    if(reached)return {label:tr('departmentActive'),tone:'active'};
    if(assigned.length)return {label:tr('workerPrepared'),tone:'ready'};
    return {label:tr('waitingForDepartment'),tone:''};
  }
  function managerProjectsFor(tab){const dept=managerDept();let rows=groupedConfirmedProjects();if(tab==='attention')rows=rows.filter(t=>!cl37ProjectDelivered(t)&&cl37NeedsAction(t,dept,'Manager'));else if(tab==='completed')rows=rows.filter(cl37ProjectDelivered);else rows=rows.filter(t=>!cl37ProjectDelivered(t)&&!cl37NeedsAction(t,dept,'Manager'));return rows.sort((a,b)=>String(a.deadline||'9999-12-31').localeCompare(String(b.deadline||'9999-12-31'))||String(a.projectId||'').localeCompare(String(b.projectId||'')));}
  function deptCard(task,tab){const dept=managerDept(),state=deptState(task,dept),workers=deptAssignments(task,dept),stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):task?.cargoStatus||'Inquiry',progress=typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0;return `<div class="deptTaskCard ${state.tone==='attention'?'needsAttention':''}" role="button" tabindex="0" aria-label="${escapeHtml(`${task.projectId||''} ${task.title||''}`)}" onclick="openTaskWorkspace('${escapeHtml(task.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTaskWorkspace('${escapeHtml(task.id)}')}"><div class="deptTaskCardTop"><div class="deptTaskCardTitle"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${escapeHtml(displayDept(dept))} · ${escapeHtml(displayOffice(me?.office||''))}</small></div><span class="deptTaskState ${state.tone}">${escapeHtml(state.label)}</span></div><div class="deptTaskMeta"><span>${tr('currentCargoStage')}: ${escapeHtml(tr(taskCargoStageKey(stage)))}</span><span>${tr('taskDeadline')}: ${escapeHtml(task.deadline||'-')}</span><span>${tr('progress')}: ${progress}%</span><span>${tr('assignedOffice')}: ${escapeHtml(displayOffice(task.assignedOffice||task.targetOffices?.[0]||me?.office||'-'))}</span></div><div><small class="muted">${tr('assignedWorkers')}</small><div class="deptWorkerRow">${workers.length?workers.map(u=>`<span class="deptWorkerChip">${escapeHtml(u)}</span>`).join(''):`<span class="deptWorkerEmpty">${tr('noAssignedWorkers')}</span>`}</div></div><div class="deptTaskActions">${tab!=='completed'?`<button class="btn mini ${workers.length?'alt':''}" type="button" onclick="event.stopPropagation();openManagerTaskModalForTask('${escapeHtml(task.id)}')">${workers.length?tr('editWorkers'):tr('assignWorkers')}</button><button class="btn mini alt managerHandlePersonallyBtn" type="button" onclick="event.stopPropagation();managerHandlePersonally('${escapeHtml(task.id)}',false)">${workers.length===1&&workers[0]===me?.u?`✓ ${tr('handlingPersonally')}`:tr('handlePersonally')}</button>`:''}<button class="btn mini alt" type="button" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${tr('openTask')}</button></div></div>`;}
  function managerTaskCenterHTML(){const attention=managerProjectsFor('attention'),ongoing=managerProjectsFor('ongoing'),completed=managerProjectsFor('completed');const rows=deptManagerTab==='attention'?attention:deptManagerTab==='completed'?completed:ongoing;const empty=deptManagerTab==='attention'?tr('attentionEmpty'):deptManagerTab==='completed'?tr('completedEmpty'):tr('ongoingEmpty');return `<div class="deptTaskCenter"><div class="card"><div class="deptTaskHero"><div><h3>${tr('departmentTaskCenter')}</h3><p>${tr('departmentTaskCenterSub')}</p></div><span class="role">${escapeHtml(displayDept(managerDept()))}</span></div><div class="deptTaskTabs"><button class="deptTaskTab attention ${deptManagerTab==='attention'?'active':''}" onclick="setDepartmentManagerTaskTab('attention')">${tr('requiresAttentionTab')} <span class="count ${attention.length?'hot':''}">${attention.length}</span></button><button class="deptTaskTab ${deptManagerTab==='ongoing'?'active':''}" onclick="setDepartmentManagerTaskTab('ongoing')">${tr('ongoingTaskTab')} <span class="count">${ongoing.length}</span></button><button class="deptTaskTab ${deptManagerTab==='completed'?'active':''}" onclick="setDepartmentManagerTaskTab('completed')">${tr('completedTaskTab')} <span class="count">${completed.length}</span></button></div></div><div class="deptTaskGrid">${rows.length?rows.map(t=>deptCard(t,deptManagerTab)).join(''):`<div class="card"><p class="muted">${empty}</p></div>`}</div></div>`;}
  window.setDepartmentManagerTaskTab=function(tab){deptManagerTab=['attention','ongoing','completed'].includes(tab)?tab:'ongoing';renderAdmin(deptManagerTab==='completed'?'completed':'ongoing');};

  // QA/QC Managers are department assignment managers too.
  const prevIsDepartmentAssignmentManager=isDepartmentAssignmentManager;
  isDepartmentAssignmentManager=function(){return prevIsDepartmentAssignmentManager()||isQaManager();};
  const prevCurrentManagerAssignmentDept=currentManagerAssignmentDept;
  currentManagerAssignmentDept=function(){if(isQaManager())return 'Quality Assurance';return prevCurrentManagerAssignmentDept();};
  const prevCurrentManagerAssignableUsers=currentManagerAssignableUsers;
  currentManagerAssignableUsers=function(){if(isQaManager())return (users||[]).filter(u=>u.dept==='Quality Assurance'&&deptOffice(u.office)===deptOffice(me?.office)&&u.u!==me.u&&['Supervisor','Worker'].includes(u.position||'Worker'));return prevCurrentManagerAssignableUsers();};
  const prevLinkedDepartmentTasksForSalesTask=linkedDepartmentTasksForSalesTask;
  linkedDepartmentTasksForSalesTask=function(salesTaskId){if(isQaManager()){const task=(salesProjectTasks||[]).find(t=>t.id===salesTaskId)||deptRep((salesProjectTasks||[]).find(t=>deptGroupKey(t)===salesTaskId));return task?deptAssignments(task,'Quality Assurance').map((u,i)=>({id:`QA-ASG-${i}`,assignedTo:u,linkedSalesTaskId:task.id,linkedSalesGroupId:deptGroupKey(task),office:me?.office,status:'Ongoing'})):[];}return prevLinkedDepartmentTasksForSalesTask(salesTaskId);};
  const prevOngoingJobs=ongoingSalesJobsForCurrentManager;
  ongoingSalesJobsForCurrentManager=function(){if(isDeptManager())return groupedConfirmedProjects().filter(t=>t.status!=='Completed'&&!deptCompleted(t,managerDept()));return prevOngoingJobs();};

  // Assignment submit: supports QA/QC and uses the whole project group as the link.
  if(typeof managerTaskFormEl!=='undefined'&&managerTaskFormEl){managerTaskFormEl.onsubmit=e=>{
    e.preventDefault();const salesTaskId=$('#managerTaskSalesJob')?.value||'';const selected=[...$$('#managerTaskAssignList input:checked')].map(input=>input.value);if(!salesTaskId)return;if(!selected.length){showMsg($('#managerTaskMsg'),tr('selectAtLeastOneStaff'));return;}const salesTask=(salesProjectTasks||[]).find(t=>t.id===salesTaskId);if(!salesTask)return;const dept=currentManagerAssignmentDept(),key=deptGroupKey(salesTask),office=deptOffice(me?.office);
    if(dept==='Quality Assurance'){
      (salesProjectTasks||[]).forEach(entry=>{if(deptGroupKey(entry)!==key)return;entry.qaQcAssignees=[...new Set(selected)];});
      try{const workspace=getTaskWorkspace(key);workspace.extraParticipants=Array.isArray(workspace.extraParticipants)?workspace.extraParticipants:[];selected.forEach(u=>{if(!workspace.extraParticipants.includes(u))workspace.extraParticipants.push(u);});}catch(_e){}
    }else{
      let source=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:logisticsTasks;
      source=source.filter(t=>!(deptOffice(t.office)===office&&(((t.linkedSalesGroupId||'')===key)||((t.linkedSalesTaskId||'')===salesTask.id)||((t.linkedSalesTaskId||'')===key))));
      selected.forEach(username=>{const worker=(users||[]).find(u=>u.u===username&&u.dept===dept&&deptOffice(u.office)===office);if(!worker)return;source.push({id:`${dept==='Manufacturing'?'MFG':dept==='Procurement'?'PRC':'LOG'}-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,title:salesTask.title,salesProjectId:salesTask.projectId,linkedSalesTaskId:salesTask.id,linkedSalesGroupId:key,assignedTo:worker.u,createdBy:me.u,createdAt:nowStamp(),office:worker.office,deadline:salesTask.deadline,details:salesTask.details,status:'Ongoing',projectConfirmed:true});});
      if(dept==='Manufacturing')manufacturingTasks=source;else if(dept==='Procurement')procurementTasks=source;else logisticsTasks=source;
    }
    save();showMsg($('#managerTaskMsg'),tr('managerTaskCreated'));try{showSuccessToast(tr('managerTaskCreated'));}catch(_e){}setTimeout(()=>{closeManagerTaskModal();renderAdmin(deptManagerTab==='completed'?'completed':'ongoing');},250);
  };}

  // QA/QC workers only see projects assigned to them; manager sees every confirmed project in the office.
  const prevCanAccessSalesTask=canAccessSalesTask;
  canAccessSalesTask=function(task){if(typeof isQualityUser==='function'&&isQualityUser()){
    if(!task?.projectConfirmed)return false;const officeOk=projectMatchesManagerOffice(task);if(!officeOk)return false;if(isQaManager())return true;const update=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):{};return !!update?.status&&deptAssignments(task,'Quality Assurance').includes(me?.u||'');
  }return prevCanAccessSalesTask(task);};

  function qaWorkerProjects(done=false){const seen=new Set(),rows=[];(salesProjectTasks||[]).forEach(entry=>{const key=deptGroupKey(entry);if(seen.has(key))return;const rep=deptRep(entry),u=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(rep):{};if(!u?.status||!deptAssignments(rep,'Quality Assurance').includes(me?.u||''))return;const isDone=u.status==='Completed';if(done!==isDone)return;seen.add(key);rows.push(rep);});return rows.sort((a,b)=>String((currentQaQcUpdate(a)||{}).inspectionDate||a.deadline||'9999-12-31').localeCompare(String((currentQaQcUpdate(b)||{}).inspectionDate||b.deadline||'9999-12-31')));}
  function qaWorkerCards(done=false){const rows=qaWorkerProjects(done);return `<div class="deptTaskCenter"><div class="card"><div class="deptTaskHero"><div><h3>${tr('qaAssignedProjects')}</h3><p>${tr('qaAssignedProjectsSub')}</p></div><span class="role">${escapeHtml(me?.u||'')}</span></div><div class="deptTaskTabs"><button class="deptTaskTab ${!done?'active':''}" onclick="renderAdmin('ongoing')">${tr('ongoingTaskTab')} <span class="count">${qaWorkerProjects(false).length}</span></button><button class="deptTaskTab ${done?'active':''}" onclick="renderAdmin('completed')">${tr('completedTaskTab')}</button></div></div><div class="qaWorkerGrid">${rows.length?rows.map(task=>{const u=currentQaQcUpdate(task);return `<div class="deptTaskCard" role="button" tabindex="0" onclick="openTaskWorkspace('${escapeHtml(task.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTaskWorkspace('${escapeHtml(task.id)}')}"><div class="deptTaskCardTop"><div class="deptTaskCardTitle"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${escapeHtml(u.inspectionDate||u.manufacturingEta||task.deadline||'-')}</small></div><span class="deptTaskState ${done?'done':'active'}">${done?tr('departmentCompleted'):tr('departmentActive')}</span></div><div class="deptTaskMeta"><span>${tr('qaQcInspectionDate')}: ${escapeHtml(u.inspectionDate||'-')}</span><span>${tr('qaQcInspectionLocation')}: ${escapeHtml(u.inspectionLocation||'-')}</span></div><div class="deptTaskActions"><button class="btn mini" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${tr('openTask')}</button></div></div>`;}).join(''):`<div class="card"><p class="muted">${tr('noData')}</p></div>`}</div></div>`;}
  function qaWorkerDashboard(){return `<div class="qaStats"><div class="qaStat"><span>${tr('ongoingTaskTab')}</span><b>${qaWorkerProjects(false).length}</b></div></div><div class="card"><div class="panelTitle"><h3>${tr('qaAssignedProjects')}</h3><p>${tr('qaAssignedProjectsSub')}</p></div><div class="qaWorkerGrid">${qaWorkerProjects(false).slice(0,9).map(task=>`<div class="deptTaskCard" role="button" tabindex="0" onclick="openTaskWorkspace('${escapeHtml(task.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTaskWorkspace('${escapeHtml(task.id)}')}"><div class="deptTaskCardTitle"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${escapeHtml((currentQaQcUpdate(task)||{}).inspectionDate||(currentQaQcUpdate(task)||{}).manufacturingEta||'-')}</small></div><div class="deptTaskActions"><button class="btn mini" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${tr('openTask')}</button></div></div>`).join('')||`<p class="muted">${tr('noData')}</p>`}</div></div><div id="calendarCard" class="card">${calendarHTML()}</div><div class="card qaDashboardOrgCard"><div class="panelTitle"><h3>${tr('orgChart')}</h3><p>${displayDept(me?.dept||'Quality Assurance')} · ${displayOffice(me?.office||'')}</p></div>${orgHTML()}</div>`;}

  // Department managers use one direct Tasks button. The badge mirrors the Requires Attention tab.
  function installManagerTaskNav(){
    if(!isDeptManager())return;
    const wrap=$('#tasksDropdown'),btn=$('#tasksMenuBtn'),menu=$('#tasksDropdownMenu');
    if(!wrap||!btn)return;
    wrap.classList.remove('hide','open');
    wrap.classList.add('managerDirectTasks');
    btn.classList.add('managerTasksDirectBtn');
    btn.setAttribute('aria-haspopup','false');
    btn.setAttribute('aria-expanded','false');
    const chevron=btn.querySelector('.dropdownChevron');
    if(chevron)chevron.classList.add('hide');
    if(menu)menu.classList.add('hide');
    let badge=$('#tasksAttentionBadge');
    if(!badge){
      badge=document.createElement('span');
      badge.id='tasksAttentionBadge';
      badge.className='navBadge hide';
      btn.appendChild(badge);
    }
    const attentionCount=managerProjectsFor('attention').length;
    badge.textContent=attentionCount>99?'99+':String(attentionCount);
    badge.classList.toggle('hide',attentionCount===0);
    btn.title=attentionCount?`${tr('requiresAttentionTab')}: ${attentionCount}`:tr('tasksTab');
    btn.onclick=e=>{
      e.preventDefault();
      e.stopPropagation();
      wrap.classList.remove('open');
      // Open Requires Attention first when action is needed; otherwise open Ongoing Task.
      deptManagerTab=managerProjectsFor('attention').length?'attention':'ongoing';
      renderAdmin('ongoing');
    };
    $('#manageAssignDropdown')?.classList.add('hide');
  }
  const prevConfigureNav2=configureNav;
  configureNav=function(){prevConfigureNav2();if(isDeptManager()){const td=$('#tasksDropdown');td?.classList.remove('hide');$('#manageAssignDropdown')?.classList.add('hide');installManagerTaskNav();}};
  const prevUpdateNotificationBadgeDeptTabs=updateNotificationBadge;
  updateNotificationBadge=function(){const result=prevUpdateNotificationBadgeDeptTabs.apply(this,arguments);if(isDeptManager())installManagerTaskNav();return result;};

  const prevRenderAdmin2=renderAdmin;
  renderAdmin=function(p,options={}){
    if(isDeptManager()&&['ongoing','completed','manageAssign'].includes(p)){
      if(p==='completed')deptManagerTab='completed';if(p==='manageAssign')deptManagerTab='attention';
      const basePage=deptManagerTab==='completed'?'completed':'ongoing';prevRenderAdmin2(basePage,{...options,animate:false});page=basePage;setActive(basePage);installManagerTaskNav();const c=$('#content');if(c)c.innerHTML=managerTaskCenterHTML();persistViewState();if(options.animate!==false)animateViewMount();return;
    }
    if(typeof isQualityUser==='function'&&isQualityUser()&&!isQaManager()&&['dash','ongoing','completed'].includes(p)){
      prevRenderAdmin2('dash',{...options,animate:false});page=p;setActive(p==='completed'?'completed':p==='ongoing'?'ongoing':'dash');$('#adminTitle').textContent=tr('qualityTitle');$('#adminSub').textContent=tr('qualitySub');const c=$('#content');if(c)c.innerHTML=p==='dash'?qaWorkerDashboard():qaWorkerCards(p==='completed');persistViewState();if(options.animate!==false)animateViewMount();return;
    }
    return prevRenderAdmin2(p,options);
  };

  // Quality manager cannot perform the inspection itself until a worker/supervisor has been assigned.
  const prevWorkspaceSide=taskWorkspaceSummarySideHTML;
  taskWorkspaceSummarySideHTML=function(task){if(isQaManager()&&taskCargoStatus(task)==='QA/QC'&&!deptAssignments(task,'Quality Assurance').length){return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('requiresWorkerAssignment')}</h4><p>${tr('assignmentRequiredBeforeWork')}</p><button class="btn" type="button" onclick="openManagerTaskModalForTask('${escapeHtml(task.id)}')">${tr('assignWorkers')}</button></div></div>`;}return prevWorkspaceSide(task);};

  // Filter QA/QC-specific notifications for workers who were not assigned.
  const prevSystemNotifications2=systemNotifications;
  systemNotifications=function(){const items=prevSystemNotifications2();if(typeof isQualityUser==='function'&&isQualityUser()&&!isQaManager()){const allowed=new Set(qaWorkerProjects(false).concat(qaWorkerProjects(true)).map(t=>String(t.projectId||'')));return items.filter(item=>item?.icon!=='🧪'||[...allowed].some(id=>id&&String(item.title||'').includes(id)));}return items;};

  setTimeout(()=>{if(me&&$('#systemPage')&&!$('#systemPage').classList.contains('hide')){configureNav();if(isDeptManager()&&['ongoing','completed','manageAssign'].includes(page))renderAdmin(page,{preserveScroll:true,animate:false});}},0);
})();

;
/* cargoLinkDepartmentManagerWorkspaceAccessFix */
(function(){
  if(typeof canAccessSalesTask!=='function')return;
  const previousCanAccessSalesTask=canAccessSalesTask;

  function normalizedOffice(value){
    try{return typeof officeBase==='function'?officeBase(value):String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}
    catch(_e){return String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}
  }
  function projectGroupKey(task){
    if(!task)return '';
    try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task.groupId||task.id||'');}
    catch(_e){return task.groupId||task.id||'';}
  }
  function isOperationalDepartmentManager(){
    if(!me || me.position!=='Manager')return false;
    return ['Manufacturing','Procurement','Logistics','Quality Assurance'].includes(me.dept||'');
  }
  function managerOfficeMatchesProject(task){
    const mine=normalizedOffice(me?.office);
    if(!mine)return true;
    const key=projectGroupKey(task);
    const group=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(entry=>projectGroupKey(entry)===key);
    const offices=[];
    [task,...group].forEach(entry=>{
      if(!entry)return;
      if(entry.assignedOffice)offices.push(entry.assignedOffice);
      if(entry.office)offices.push(entry.office);
      if(Array.isArray(entry.targetOffices))offices.push(...entry.targetOffices);
    });
    return offices.some(value=>normalizedOffice(value)===mine);
  }
  function managerCanOpenConfirmedProject(task){
    return !!(task && task.projectConfirmed && isOperationalDepartmentManager() && managerOfficeMatchesProject(task));
  }

  canAccessSalesTask=function(task){
    if(previousCanAccessSalesTask(task))return true;
    return managerCanOpenConfirmedProject(task);
  };

  // Make card navigation resolve the exact saved Sales task before entering the workspace.
  const previousOpenTaskWorkspace=window.openTaskWorkspace||openTaskWorkspace;
  window.openTaskWorkspace=openTaskWorkspace=function(taskId){
    let task=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(entry=>entry.id===taskId)||null;
    if(!task && typeof salesProjectTasks!=='undefined'){
      task=salesProjectTasks.find(entry=>(entry.groupId||entry.id)===taskId)||null;
    }
    if(task && managerCanOpenConfirmedProject(task)){
      currentTaskRoomId=task.id;
      currentWorkspaceFolderId='root';
      currentTaskSearch='';
      if(typeof workspaceFileSearch!=='undefined')workspaceFileSearch='';
      if(typeof workspaceSortMode!=='undefined')workspaceSortMode='name';
      if(typeof workspaceNavHistory!=='undefined')workspaceNavHistory=['root'];
      if(typeof workspaceNavIndex!=='undefined')workspaceNavIndex=0;
      if(typeof workspaceNewFolderOpen!=='undefined')workspaceNewFolderOpen=false;
      page='taskRoom';
      try{persistViewState();}catch(_e){}
      renderAdmin('taskRoom');
      return;
    }
    return previousOpenTaskWorkspace(taskId);
  };
})();

;
/* cargoLinkAdminDirectTaskButtonPatch */
(function(){
  function adminTaskGroupKey(task){
    try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}
  }
  function adminRepresentative(task){
    try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}
  }
  function adminCurrentDepartment(task){
    let stage='';
    try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){stage=task?.cargoStatus||'Inquiry';}
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='Procurement')return 'Procurement';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage))return 'Logistics';
    return '';
  }
  function adminDepartmentAssignments(task,dept){
    const key=adminTaskGroupKey(task);
    if(!key||!dept)return [];
    if(dept==='Quality Assurance'){
      const rep=adminRepresentative(task);
      return [...new Set((rep?.qaQcAssignees||[]).filter(Boolean))];
    }
    let source=[];
    if(dept==='Manufacturing')source=typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    else if(dept==='Procurement')source=typeof procurementTasks!=='undefined'?procurementTasks:[];
    else if(dept==='Logistics')source=typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    return [...new Set((source||[]).filter(row=>{
      const linkedGroup=row?.linkedSalesGroupId||'';
      const linkedTask=row?.linkedSalesTaskId||'';
      return linkedGroup===key||linkedTask===task?.id||linkedTask===key;
    }).map(row=>row?.assignedTo).filter(Boolean))];
  }
  function adminAttentionProjects(){
    const rows=[],seen=new Set();
    (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(entry=>{
      const key=adminTaskGroupKey(entry);
      if(!key||seen.has(key))return;
      const group=(salesProjectTasks||[]).filter(x=>adminTaskGroupKey(x)===key);
      if(!group.some(x=>x?.projectConfirmed))return;
      const task=adminRepresentative(entry);
      if(!task||task.status==='Completed')return;
      let stage='';
      try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'Inquiry');}catch(_e){stage=task.cargoStatus||'Inquiry';}
      if(stage==='Delivered')return;
      const dept=adminCurrentDepartment(task);
      if(!dept)return;
      if(adminDepartmentAssignments(task,dept).length)return;
      seen.add(key);
      rows.push({task,dept});
    });
    return rows;
  }
  function installAdminDirectTasks(){
    if(typeof isAdminUser!=='function'||!isAdminUser())return;
    const wrap=document.querySelector('#tasksDropdown');
    const btn=document.querySelector('#tasksMenuBtn');
    const menu=document.querySelector('#tasksDropdownMenu');
    if(!wrap||!btn)return;
    wrap.classList.remove('hide','open');
    wrap.classList.add('managerDirectTasks','adminDirectTasks');
    btn.classList.add('managerTasksDirectBtn');
    btn.setAttribute('aria-haspopup','false');
    btn.setAttribute('aria-expanded','false');
    const chevron=btn.querySelector('.dropdownChevron');
    if(chevron)chevron.classList.add('hide');
    if(menu)menu.classList.add('hide');
    let badge=document.querySelector('#adminTasksAttentionBadge');
    if(!badge){
      badge=document.createElement('span');
      badge.id='adminTasksAttentionBadge';
      badge.className='navBadge hide';
      btn.appendChild(badge);
    }
    const count=adminAttentionProjects().length;
    badge.textContent=count>99?'99+':String(count);
    badge.classList.toggle('hide',count===0);
    const label=typeof tr==='function'?tr('requiresAttentionTab'):'Requires Attention';
    btn.title=count?`${label}: ${count}`:(typeof tr==='function'?tr('tasksTab'):'Tasks');
    btn.onclick=function(e){
      e.preventDefault();
      e.stopPropagation();
      wrap.classList.remove('open');
      if(typeof renderAdmin==='function')renderAdmin('ongoing');
    };
  }
  const previousConfigureNav=configureNav;
  configureNav=function(){
    const result=previousConfigureNav.apply(this,arguments);
    if(typeof isAdminUser==='function'&&isAdminUser())installAdminDirectTasks();
    return result;
  };
  const previousUpdateNotificationBadge=updateNotificationBadge;
  updateNotificationBadge=function(){
    const result=previousUpdateNotificationBadge.apply(this,arguments);
    if(typeof isAdminUser==='function'&&isAdminUser())installAdminDirectTasks();
    return result;
  };
  const previousSave=save;
  save=function(){
    const result=previousSave.apply(this,arguments);
    setTimeout(()=>{try{installAdminDirectTasks();}catch(_e){}},0);
    return result;
  };
  window.refreshAdminTaskAttentionBadge=installAdminDirectTasks;
  setTimeout(()=>{try{installAdminDirectTasks();}catch(_e){}},0);
})();

;
/* cargoLinkAdminTasksTrueButtonFix */
(function(){
  function adminNow(){
    if(!window.me)return false;
    try{if(typeof isAdminUser==='function'&&isAdminUser())return true;}catch(_e){}
    const dept=String(me?.dept||me?.department||'').trim().toLowerCase();
    const role=String(me?.role||'').trim().toLowerCase();
    const user=String(me?.u||'').trim().toLowerCase();
    return dept==='admin'||role==='admin'||user==='admin';
  }
  function ensureAdminButton(){
    let btn=document.getElementById('adminDirectTasksBtn');
    if(btn)return btn;
    const nav=document.querySelector('.nav');
    const legacy=document.getElementById('tasksDropdown');
    if(!nav)return null;
    btn=document.createElement('button');
    btn.id='adminDirectTasksBtn';
    btn.type='button';
    btn.innerHTML='<span class="tasksLabel" data-k="tasksTab">Tasks</span><span id="adminDirectTasksBadge" class="navBadge hide">0</span>';
    if(legacy&&legacy.parentNode===nav)nav.insertBefore(btn,legacy.nextSibling);
    else nav.appendChild(btn);
    btn.addEventListener('click',function(e){
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
      try{document.getElementById('tasksDropdown')?.classList.remove('open');}catch(_e){}
      if(typeof renderAdmin==='function')renderAdmin('ongoing');
    },true);
    return btn;
  }
  function copyAttentionCount(){
    const target=document.getElementById('adminDirectTasksBadge');
    if(!target)return;
    // Let the previous company-wide attention counter calculate the latest value,
    // then mirror it onto the true Admin Tasks button.
    try{if(typeof window.refreshAdminTaskAttentionBadge==='function')window.refreshAdminTaskAttentionBadge();}catch(_e){}
    const old=document.getElementById('adminTasksAttentionBadge');
    let count=0;
    if(old&&!old.classList.contains('hide')){
      const raw=String(old.textContent||'0').trim();
      count=raw==='99+'?100:(parseInt(raw,10)||0);
    }
    target.textContent=count>99?'99+':String(count);
    target.classList.toggle('hide',count===0);
    const label=(typeof tr==='function'?tr('requiresAttentionTab'):'Requires Attention');
    const btn=document.getElementById('adminDirectTasksBtn');
    if(btn)btn.title=count?`${label}: ${count}`:(typeof tr==='function'?tr('tasksTab'):'Tasks');
  }
  function applyAdminTasksButton(){
    const active=adminNow();
    document.documentElement.classList.toggle('adminTrueTasksMode',active);
    const btn=ensureAdminButton();
    if(btn)btn.style.display=active?'inline-flex':'none';
    const legacy=document.getElementById('tasksDropdown');
    if(active&&legacy){legacy.classList.add('hide');legacy.classList.remove('open');legacy.style.display='none';}
    else if(legacy){legacy.style.removeProperty('display');}
    if(active)copyAttentionCount();
    const pageName=typeof page!=='undefined'?page:'';
    btn?.classList.toggle('active',active&&['ongoing','completed','taskRoom'].includes(pageName));
  }

  if(typeof configureNav==='function'){
    const previous=configureNav;
    configureNav=function(){const result=previous.apply(this,arguments);applyAdminTasksButton();return result;};
  }
  if(typeof updateNotificationBadge==='function'){
    const previous=updateNotificationBadge;
    updateNotificationBadge=function(){const result=previous.apply(this,arguments);applyAdminTasksButton();return result;};
  }
  if(typeof save==='function'){
    const previous=save;
    save=function(){const result=previous.apply(this,arguments);setTimeout(applyAdminTasksButton,0);return result;};
  }
  if(typeof renderAdmin==='function'){
    const previous=renderAdmin;
    renderAdmin=function(){const result=previous.apply(this,arguments);setTimeout(applyAdminTasksButton,0);return result;};
  }
  // Older code may try to unhide the legacy dropdown asynchronously. Keep the Admin
  // navigation deterministic without affecting other account types.
  const observer=new MutationObserver(function(){
    if(!adminNow())return;
    const legacy=document.getElementById('tasksDropdown');
    if(legacy&&(legacy.style.display!=='none'||!legacy.classList.contains('hide'))){legacy.classList.add('hide');legacy.classList.remove('open');legacy.style.display='none';}
  });
  const nav=document.querySelector('.nav');if(nav)observer.observe(nav,{attributes:true,subtree:true,attributeFilter:['class','style']});
  setTimeout(applyAdminTasksButton,0);
  window.refreshAdminDirectTasksButton=applyAdminTasksButton;
})();

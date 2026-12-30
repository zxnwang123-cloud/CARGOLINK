/* cargoLinkAdminTaskCentrePatch */
(function(){
  if(typeof T==='undefined')return;
  Object.assign(T.en,{
    adminTaskCenter:'Company Task Centre',
    adminTaskCenterSub:'Monitor every confirmed project across both offices. Projects that reach a department without an assigned worker appear under Requires Attention.',
    adminAllDepartments:'All Departments',
    adminAllOffices:'Singapore & China',
    currentDepartment:'Current Department',
    assignForDepartment:'Assign Worker',
    saveAssignment:'Save Assignment',
    assignmentSaved:'Worker assignment updated successfully.',
    adminNoDepartment:'Waiting for Department',
    adminAssignmentNoStaff:'No Supervisor or Worker accounts are available for this department and project office.'
  });
  Object.assign(T.zh,{
    adminTaskCenter:'公司任务中心',
    adminTaskCenterSub:'查看新加坡和中国办公室的所有已确认项目。项目到达部门而尚未分配员工时，会显示在“需要处理”。',
    adminAllDepartments:'所有部门',
    adminAllOffices:'新加坡及中国',
    currentDepartment:'当前部门',
    assignForDepartment:'分配员工',
    saveAssignment:'保存分配',
    assignmentSaved:'员工分配已成功更新。',
    adminNoDepartment:'等待进入部门',
    adminAssignmentNoStaff:'此部门及项目办公室暂无可分配的主管或员工。'
  });

  let adminTaskCentreTab='ongoing';
  let adminAssignmentTaskId='';

  const groupKey=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const rep=task=>{try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}};
  const off=value=>{try{return typeof officeBase==='function'?officeBase(value):String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const cargoStage=task=>{try{return typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){return task?.cargoStatus||'Inquiry';}};

  function groupedProjects(){
    const rows=[],seen=new Set();
    (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(entry=>{
      const key=groupKey(entry);if(!key||seen.has(key))return;
      const group=(salesProjectTasks||[]).filter(x=>groupKey(x)===key);
      if(!group.some(x=>x?.projectConfirmed))return;
      seen.add(key);rows.push(rep(entry));
    });
    return rows;
  }
  function currentDept(task){
    const stage=cargoStage(task);
    if(stage==='Procurement')return 'Procurement';
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'].includes(stage))return 'Logistics';
    return '';
  }
  function taskOffices(task){
    const key=groupKey(task),set=new Set();
    const group=(salesProjectTasks||[]).filter(x=>groupKey(x)===key);
    [task,...group].forEach(entry=>{
      if(!entry)return;
      (entry.targetOffices||[]).forEach(v=>v&&set.add(off(v)));
      if(entry.assignedOffice)set.add(off(entry.assignedOffice));
      if(entry.office)set.add(off(entry.office));
    });
    set.delete('');
    return [...set];
  }
  function assignments(task,dept=currentDept(task)){
    const key=groupKey(task);if(!key||!dept)return [];
    if(dept==='Quality Assurance')return [...new Set((rep(task)?.qaQcAssignees||[]).filter(Boolean))];
    let source=[];
    if(dept==='Manufacturing')source=typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    if(dept==='Procurement')source=typeof procurementTasks!=='undefined'?procurementTasks:[];
    if(dept==='Logistics')source=typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    const ids=new Set((salesProjectTasks||[]).filter(x=>groupKey(x)===key).map(x=>x.id));ids.add(key);
    return [...new Set((source||[]).filter(row=>(row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||'')).map(row=>row?.assignedTo).filter(Boolean))];
  }
  function isDone(task){return cl37ProjectDelivered(task);}
  function needsAttention(task){const dept=currentDept(task);return !!dept&&!isDone(task)&&assignments(task,dept).length===0;}
  function projectsFor(tab){
    let rows=groupedProjects();
    if(tab==='attention')rows=rows.filter(needsAttention);
    else if(tab==='completed')rows=rows.filter(isDone);
    else rows=rows.filter(t=>!isDone(t)&&!needsAttention(t));
    return rows.sort((a,b)=>String(a.deadline||'9999-12-31').localeCompare(String(b.deadline||'9999-12-31'))||String(a.projectId||'').localeCompare(String(b.projectId||'')));
  }
  // Expose a read-only summary so the dashboard and Task Centre always agree.
  window.clAdminWorkflowStats=function(){
    const attention=projectsFor('attention');
    const ongoing=projectsFor('ongoing');
    const completed=projectsFor('completed');
    return {
      attention:attention.length,
      ongoing:ongoing.length,
      completed:completed.length,
      attentionProjects:attention.slice(0,3).map(task=>({id:String(task.projectId||task.title||'-'),department:String(currentDept(task)||'-')}))
    };
  };
  function workerChip(username){
    const u=(typeof users!=='undefined'?users:[]).find(x=>x.u===username);
    const office=u?.office?` · ${displayOffice(u.office)}`:'';
    return `<span class="deptWorkerChip">${escapeHtml(username)}${escapeHtml(office)}</span>`;
  }
  function card(task,tab){
    const dept=currentDept(task),workers=assignments(task,dept),stage=cargoStage(task),done=isDone(task),attention=needsAttention(task);
    const progress=typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0;
    const state=done?{label:tr('departmentCompleted'),tone:'done'}:attention?{label:tr('requiresWorkerAssignment'),tone:'attention'}:dept?{label:tr('departmentActive'),tone:'active'}:{label:tr('adminNoDepartment'),tone:''};
    const offices=taskOffices(task).map(code=>code==='CN'?tr('cnOffice'):code==='SG'?tr('sgOffice'):code).join(' / ')||'-';
    return `<div class="deptTaskCard ${attention?'needsAttention':''}" role="button" tabindex="0" onclick="openTaskWorkspace('${escapeHtml(task.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTaskWorkspace('${escapeHtml(task.id)}')}">
      <div class="deptTaskCardTop"><div class="deptTaskCardTitle"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${escapeHtml(offices)}</small></div><span class="deptTaskState ${state.tone}">${escapeHtml(state.label)}</span></div>
      <div class="deptTaskMeta"><span>${tr('currentCargoStage')}: ${escapeHtml(typeof taskCargoStageKey==='function'?tr(taskCargoStageKey(stage)):stage)}</span><span>${tr('taskDeadline')}: ${escapeHtml(task.deadline||'-')}</span><span>${tr('progress')}: ${progress}%</span><span>${tr('currentDepartment')}: ${escapeHtml(dept?displayDept(dept):'-')}</span></div>
      <div><small class="muted">${tr('assignedWorkers')}</small><div class="deptWorkerRow">${workers.length?workers.map(workerChip).join(''):`<span class="deptWorkerEmpty">${dept?tr('noAssignedWorkers'):'-'}</span>`}</div></div>
      <div class="deptTaskActions">${tab!=='completed'&&dept?`<button class="btn mini ${workers.length?'alt':''}" type="button" onclick="event.stopPropagation();adminOpenTaskAssignment('${escapeHtml(task.id)}')">${workers.length?tr('editWorkers'):tr('assignWorkers')}</button>`:''}<button class="btn mini alt" type="button" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${tr('openTask')}</button></div>
    </div>`;
  }
  function taskCenterHTML(){
    const attention=projectsFor('attention'),ongoing=projectsFor('ongoing'),completed=projectsFor('completed');
    const rows=adminTaskCentreTab==='attention'?attention:adminTaskCentreTab==='completed'?completed:ongoing;
    const empty=adminTaskCentreTab==='attention'?tr('attentionEmpty'):adminTaskCentreTab==='completed'?tr('completedEmpty'):tr('ongoingEmpty');
    return `<div class="deptTaskCenter"><div class="card"><div class="deptTaskHero"><div><h3>${tr('adminTaskCenter')}</h3><p>${tr('adminTaskCenterSub')}</p></div><div class="adminTaskScope"><span class="role">${tr('adminAllDepartments')}</span><span class="role">${tr('adminAllOffices')}</span></div></div><div class="deptTaskTabs"><button class="deptTaskTab attention ${adminTaskCentreTab==='attention'?'active':''}" onclick="setAdminTaskCentreTab('attention')">${tr('requiresAttentionTab')} <span class="count ${attention.length?'hot':''}">${attention.length}</span></button><button class="deptTaskTab ${adminTaskCentreTab==='ongoing'?'active':''}" onclick="setAdminTaskCentreTab('ongoing')">${tr('ongoingTaskTab')} <span class="count">${ongoing.length}</span></button><button class="deptTaskTab ${adminTaskCentreTab==='completed'?'active':''}" onclick="setAdminTaskCentreTab('completed')">${tr('completedTaskTab')} <span class="count">${completed.length}</span></button></div></div><div class="deptTaskGrid">${rows.length?rows.map(t=>card(t,adminTaskCentreTab)).join(''):`<div class="card"><p class="muted">${empty}</p></div>`}</div></div>`;
  }

  window.setAdminTaskCentreTab=function(tab){
    adminTaskCentreTab=['attention','ongoing','completed'].includes(tab)?tab:'ongoing';
    if(typeof renderAdmin==='function')renderAdmin(adminTaskCentreTab==='completed'?'completed':'ongoing');
  };

  function assignmentCandidates(task,dept){
    const offices=taskOffices(task);
    return (typeof users!=='undefined'?users:[]).filter(u=>u.dept===dept&&['Supervisor','Worker'].includes(u.position||'Worker')&&(!offices.length||offices.includes(off(u.office))));
  }
  function closeAssignment(){
    document.getElementById('adminTaskAssignmentModal')?.classList.remove('show');
    adminAssignmentTaskId='';
  }
  window.adminOpenTaskAssignment=function(taskId){
    const task=(salesProjectTasks||[]).find(x=>x.id===taskId)||(salesProjectTasks||[]).find(x=>groupKey(x)===taskId);if(!task)return;
    const dept=currentDept(task);if(!dept)return;
    adminAssignmentTaskId=task.id;
    const current=new Set(assignments(task,dept));
    const candidates=assignmentCandidates(task,dept);
    const title=document.getElementById('adminTaskAssignmentTitle');if(title)title.textContent=`${tr(current.size?'editWorkers':'assignWorkers')} · ${displayDept(dept)}`;
    const meta=document.getElementById('adminTaskAssignmentMeta');if(meta)meta.textContent=`${task.projectId||'-'} · ${task.title||''}`;
    const list=document.getElementById('adminTaskAssignmentList');if(list)list.innerHTML=candidates.length?candidates.map(u=>`<label class="adminTaskAssignmentOption"><input type="checkbox" value="${escapeHtml(u.u)}" ${current.has(u.u)?'checked':''}><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(u.position||'Worker')} · ${escapeHtml(displayOffice(u.office||''))}</small></span></label>`).join(''):`<p class="muted">${tr('adminAssignmentNoStaff')}</p>`;
    const msg=document.getElementById('adminTaskAssignmentMsg');if(msg){msg.style.display='none';msg.textContent='';}
    const saveBtn=document.getElementById('adminTaskAssignmentSave');if(saveBtn)saveBtn.disabled=!candidates.length;
    document.getElementById('adminTaskAssignmentModal')?.classList.add('show');
  };
  function persistAssignment(){
    const task=(salesProjectTasks||[]).find(x=>x.id===adminAssignmentTaskId);if(!task)return;
    const dept=currentDept(task);if(!dept)return;
    const selected=[...document.querySelectorAll('#adminTaskAssignmentList input:checked')].map(i=>i.value);
    if(!selected.length){const msg=document.getElementById('adminTaskAssignmentMsg');if(msg){msg.style.display='block';msg.textContent=tr('selectAtLeastOneStaff');}return;}
    const key=groupKey(task);
    if(dept==='Quality Assurance'){
      (salesProjectTasks||[]).forEach(entry=>{if(groupKey(entry)===key)entry.qaQcAssignees=[...new Set(selected)];});
    }else{
      let source=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:logisticsTasks;
      const ids=new Set((salesProjectTasks||[]).filter(x=>groupKey(x)===key).map(x=>x.id));ids.add(key);
      source=(source||[]).filter(row=>!((row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||'')));
      selected.forEach(username=>{
        const worker=(users||[]).find(u=>u.u===username&&u.dept===dept);if(!worker)return;
        source.push({id:`${dept==='Manufacturing'?'MFG':dept==='Procurement'?'PRC':'LOG'}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,title:task.title,salesProjectId:task.projectId,linkedSalesTaskId:task.id,linkedSalesGroupId:key,assignedTo:worker.u,createdBy:me?.u||'Admin',createdAt:nowStamp(),office:worker.office,deadline:task.deadline,details:task.details,status:'Ongoing',projectConfirmed:true});
      });
      if(dept==='Manufacturing')manufacturingTasks=source;else if(dept==='Procurement')procurementTasks=source;else logisticsTasks=source;
    }
    try{const workspace=getTaskWorkspace(key);workspace.extraParticipants=Array.isArray(workspace.extraParticipants)?workspace.extraParticipants:[];selected.forEach(u=>{if(!workspace.extraParticipants.includes(u))workspace.extraParticipants.push(u);});}catch(_e){}
    const result=save();
    if(result?.ok===false){const msg=document.getElementById('adminTaskAssignmentMsg');if(msg){msg.style.display='block';msg.textContent=L==='zh'?'分配无法保存，请重试。':'Assignment could not be saved. Please try again.';}return;}
    try{showSuccessToast(tr('assignmentSaved'));}catch(_e){}
    closeAssignment();
    if(typeof window.refreshAdminDirectTasksButton==='function')window.refreshAdminDirectTasksButton();
    renderAdmin(adminTaskCentreTab==='completed'?'completed':'ongoing');
  }
  document.getElementById('adminTaskAssignmentClose')?.addEventListener('click',closeAssignment);
  document.getElementById('adminTaskAssignmentCancel')?.addEventListener('click',closeAssignment);
  document.getElementById('adminTaskAssignmentSave')?.addEventListener('click',persistAssignment);
  document.getElementById('adminTaskAssignmentModal')?.addEventListener('click',e=>{if(e.target?.id==='adminTaskAssignmentModal')closeAssignment();});

  if(typeof renderAdmin==='function'){
    const previousRenderAdmin=renderAdmin;
    renderAdmin=function(p,options={}){
      const admin=typeof isAdminUser==='function'&&isAdminUser();
      if(admin&&['ongoing','completed'].includes(p)){
        if(p==='completed')adminTaskCentreTab='completed';
        else if(adminTaskCentreTab==='completed')adminTaskCentreTab=projectsFor('attention').length?'attention':'ongoing';
        previousRenderAdmin(p,{...options,animate:false});
        page=p;setActive(p);const c=$('#content');if(c)c.innerHTML=taskCenterHTML();
        try{persistViewState();}catch(_e){}
        try{if(typeof window.refreshAdminDirectTasksButton==='function')window.refreshAdminDirectTasksButton();}catch(_e){}
        if(options.animate!==false)animateViewMount();
        return;
      }
      return previousRenderAdmin(p,options);
    };
  }

  // Make the standalone Admin Tasks button open the same 3-tab centre.
  function wireAdminButton(){
    if(!(typeof isAdminUser==='function'&&isAdminUser()))return;
    const btn=document.getElementById('adminDirectTasksBtn');if(!btn)return;
    btn.onclick=function(e){e.preventDefault();e.stopPropagation();adminTaskCentreTab=projectsFor('attention').length?'attention':'ongoing';renderAdmin('ongoing');};
  }
  if(typeof configureNav==='function'){
    const previousConfigure=configureNav;
    configureNav=function(){const r=previousConfigure.apply(this,arguments);setTimeout(wireAdminButton,0);return r;};
  }
  setTimeout(wireAdminButton,0);
})();

;
/* cargoLinkAdminOverrideAttentionCounterFix */
(function(){
  Object.assign(T.en,{
    adminOverride:'Admin Override',adminOverrideCurrentStage:'Current Stage',adminOverrideTargetStage:'Override / Return To Stage',
    adminOverrideReason:'Reason for Override',adminOverrideReasonPh:'Explain why this override or correction is required',
    adminOverrideKeepData:'Existing project data will be kept. After applying the override, Admin can use that department\'s work form to correct or complete the information.',
    adminOverrideApply:'Apply Admin Override',adminOverrideReasonRequired:'Enter a reason before applying an Admin override.',
    adminOverrideConfirm:'Apply this Admin override? The change will be recorded in the project audit log.',
    adminOverrideSaved:'Admin override applied.',adminOverrideLogTitle:'Admin Override',adminOverrideReasonLog:'Override Reason',
    adminOverrideFromStage:'Previous Stage',adminOverrideToStage:'New Stage',adminOverrideModeActive:'Admin Override Active'
  });
  Object.assign(T.zh,{
    adminOverride:'管理员覆盖',adminOverrideCurrentStage:'当前阶段',adminOverrideTargetStage:'覆盖／返回阶段',
    adminOverrideReason:'覆盖原因',adminOverrideReasonPh:'说明为什么需要进行覆盖或资料更正',
    adminOverrideKeepData:'现有项目资料会保留。应用覆盖后，管理员可使用该部门的工作表格更正或补充资料。',
    adminOverrideApply:'应用管理员覆盖',adminOverrideReasonRequired:'请先填写管理员覆盖原因。',
    adminOverrideConfirm:'确定应用此管理员覆盖吗？此更改会记录在项目审核日志中。',
    adminOverrideSaved:'管理员覆盖已应用。',adminOverrideLogTitle:'管理员覆盖',adminOverrideReasonLog:'覆盖原因',
    adminOverrideFromStage:'原阶段',adminOverrideToStage:'新阶段',adminOverrideModeActive:'管理员覆盖已启用'
  });

  const adminOverrideState={groupId:'',dept:'',reason:''};
  window.adminOverrideState=adminOverrideState;
  const isAdmin=()=>{try{return typeof isAdminUser==='function'&&isAdminUser();}catch(_e){return false;}};
  const gkey=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const rep=task=>{try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}};
  const stageOf=task=>{try{return typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){return task?.cargoStatus||'Inquiry';}};
  const deptForStage=stage=>stage==='Procurement'?'Procurement':stage==='Manufacturing'?'Manufacturing':stage==='QA/QC'?'Quality Assurance':['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage)?'Logistics':'';
  const stageLabel=stage=>{try{return tr(taskCargoStageKey(stage));}catch(_e){return stage||'-';}};

  function groupedConfirmedProjects(){
    const rows=[],seen=new Set();
    (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(entry=>{
      const key=gkey(entry);if(!key||seen.has(key))return;
      const group=(salesProjectTasks||[]).filter(x=>gkey(x)===key);
      if(!group.some(x=>x?.projectConfirmed))return;
      seen.add(key);rows.push(rep(entry));
    });
    return rows;
  }
  function departmentAssignments(task,dept){
    const key=gkey(task);if(!key||!dept)return [];
    if(dept==='Quality Assurance')return [...new Set((rep(task)?.qaQcAssignees||[]).filter(Boolean))];
    let source=[];
    if(dept==='Manufacturing')source=typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    else if(dept==='Procurement')source=typeof procurementTasks!=='undefined'?procurementTasks:[];
    else if(dept==='Logistics')source=typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    const ids=new Set((salesProjectTasks||[]).filter(x=>gkey(x)===key).map(x=>x.id));ids.add(key);
    return [...new Set((source||[]).filter(row=>(row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||'')).map(row=>row?.assignedTo).filter(Boolean))];
  }
  function strictlyRequiresAttention(task){
    if(!task||task.status==='Completed')return false;
    const stage=stageOf(task);if(stage==='Delivered')return false;
    const dept=deptForStage(stage);if(!dept)return false;
    return departmentAssignments(task,dept).length===0;
  }
  function strictAttentionCount(){return groupedConfirmedProjects().filter(strictlyRequiresAttention).length;}

  function refreshStrictAdminAttentionCounter(){
    if(!isAdmin())return;
    const count=strictAttentionCount();
    const nextText=count>99?'99+':String(count);
    ['adminDirectTasksBadge','adminTasksAttentionBadge'].forEach(id=>{
      const badge=document.getElementById(id);if(!badge)return;
      // Important: only mutate the DOM when the value actually changed.
      // The navigation is observed by a MutationObserver, so repeatedly assigning
      // the same text would otherwise create an endless observer/update loop.
      if(badge.textContent!==nextText)badge.textContent=nextText;
      const shouldHide=count===0;
      if(badge.classList.contains('hide')!==shouldHide)badge.classList.toggle('hide',shouldHide);
    });
    const button=document.getElementById('adminDirectTasksBtn');
    if(button){
      const nextTitle=count?`${tr('requiresAttentionTab')}: ${count}`:tr('tasksTab');
      if(button.title!==nextTitle)button.title=nextTitle;
      const nextCount=String(count);
      if(button.dataset.attentionCount!==nextCount)button.dataset.attentionCount=nextCount;
    }
  }
  window.refreshStrictAdminAttentionCounter=refreshStrictAdminAttentionCounter;

  // Keep the Admin nav badge tied ONLY to Requires Attention, never Ongoing Task.
  ['configureNav','updateNotificationBadge','save','renderAdmin'].forEach(name=>{
    const original=window[name];if(typeof original!=='function')return;
    window[name]=function(){const result=original.apply(this,arguments);setTimeout(refreshStrictAdminAttentionCounter,0);return result;};
  });
  const navObserver=new MutationObserver(()=>{if(isAdmin())refreshStrictAdminAttentionCounter();});
  setTimeout(()=>{const nav=document.querySelector('.nav');if(nav)navObserver.observe(nav,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});refreshStrictAdminAttentionCounter();},0);

  function overrideActive(task,dept){return isAdmin()&&!!task&&adminOverrideState.groupId===gkey(task)&&adminOverrideState.dept===dept;}

  // Permit Admin to use the relevant departmental form only while an explicit override session is active.
  if(typeof canUpdateManufacturingWork==='function'){
    const base=canUpdateManufacturingWork;
    canUpdateManufacturingWork=function(task){if(overrideActive(task,'Manufacturing')&&stageOf(task)==='Manufacturing'&&task?.status!=='Completed')return true;return base.apply(this,arguments);};
  }
  if(typeof canUpdateProcurementWork==='function'){
    const base=canUpdateProcurementWork;
    canUpdateProcurementWork=function(task){if(overrideActive(task,'Procurement')&&stageOf(task)==='Procurement'&&task?.status!=='Completed')return true;return base.apply(this,arguments);};
  }
  if(typeof canUpdateLogisticsWork==='function'){
    const base=canUpdateLogisticsWork;
    canUpdateLogisticsWork=function(task){if(overrideActive(task,'Logistics')&&['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stageOf(task))&&task?.status!=='Completed')return true;return base.apply(this,arguments);};
  }

  // Render the department form for Admin without globally turning Admin into that department.
  if(typeof taskWorkspaceSummarySideHTML==='function'){
    const baseSummary=taskWorkspaceSummarySideHTML;
    taskWorkspaceSummarySideHTML=function(task){
      const dept=adminOverrideState.groupId===gkey(task)?adminOverrideState.dept:'';
      if(!isAdmin()||!dept)return baseSummary.apply(this,arguments);
      if(dept==='Quality Assurance')return baseSummary.apply(this,arguments);
      const oldProc=window.isProcurementUser,oldMfg=window.isManufacturingUser,oldLog=window.isLogisticsUser,oldQuality=window.isQualityUser;
      try{
        if(typeof oldProc==='function')window.isProcurementUser=()=>dept==='Procurement';
        if(typeof oldMfg==='function')window.isManufacturingUser=()=>dept==='Manufacturing';
        if(typeof oldLog==='function')window.isLogisticsUser=()=>dept==='Logistics';
        if(typeof oldQuality==='function')window.isQualityUser=()=>dept==='Quality Assurance';
        return baseSummary.call(this,task);
      }finally{
        if(oldProc)window.isProcurementUser=oldProc;if(oldMfg)window.isManufacturingUser=oldMfg;if(oldLog)window.isLogisticsUser=oldLog;if(oldQuality)window.isQualityUser=oldQuality;
      }
    };
  }

  // Attach override reason to every update made during the active Admin override session.
  if(typeof addCargoUpdate==='function'){
    const baseAdd=addCargoUpdate;
    addCargoUpdate=function(task,entry={}){
      if(isAdmin()&&adminOverrideState.groupId&&gkey(task)===adminOverrideState.groupId&&entry?.type!=='adminOverride'){
        entry={...entry,adminOverride:true,adminOverrideReason:adminOverrideState.reason||'',adminOverrideDepartment:adminOverrideState.dept||''};
      }
      return baseAdd.call(this,task,entry);
    };
  }
  if(typeof cargoUpdateTitle==='function'){
    const baseTitle=cargoUpdateTitle;
    cargoUpdateTitle=function(entry){
      if(entry?.type==='adminOverride')return tr('adminOverrideLogTitle');
      const title=baseTitle.call(this,entry);
      return entry?.adminOverride?`${tr('adminOverrideLogTitle')} · ${title}`:title;
    };
  }
  if(typeof cargoUpdateMeta==='function'){
    const baseMeta=cargoUpdateMeta;
    cargoUpdateMeta=function(entry){
      const base=baseMeta.call(this,entry);
      if(entry?.type==='adminOverride'){
        const extra=[`${tr('adminOverrideFromStage')}: ${stageLabel(entry.fromStage||'')}`,`${tr('adminOverrideToStage')}: ${stageLabel(entry.toStage||entry.stage||'')}`,`${tr('adminOverrideReasonLog')}: ${entry.reason||'-'}`];
        return `${base}${base?'<br>':''}${extra.map(x=>escapeHtml(x)).join('<br>')}`;
      }
      if(entry?.adminOverride&&entry.adminOverrideReason)return `${base}${base?'<br>':''}${escapeHtml(`${tr('adminOverrideReasonLog')}: ${entry.adminOverrideReason}`)}`;
      return base;
    };
  }

  function populateOverrideModal(task){
    const current=stageOf(task);const select=document.getElementById('adminOverrideTargetStage');
    const stages=(typeof cargoStages==='function'?cargoStages():[]).filter(s=>s?.value);
    if(select)select.innerHTML=stages.map(s=>`<option value="${escapeHtml(s.value)}" ${s.value===current?'selected':''}>${escapeHtml(stageLabel(s.value))}</option>`).join('');
    const map={adminOverrideTitle:'adminOverride',adminOverrideCurrentLabel:'adminOverrideCurrentStage',adminOverrideTargetLabel:'adminOverrideTargetStage',adminOverrideReasonLabel:'adminOverrideReason',adminOverrideWarning:'adminOverrideKeepData',adminOverrideApply:'adminOverrideApply'};
    Object.entries(map).forEach(([id,key])=>{const el=document.getElementById(id);if(el)el.textContent=tr(key);});
    const reason=document.getElementById('adminOverrideReason');if(reason){reason.value='';reason.placeholder=tr('adminOverrideReasonPh');}
    const stageEl=document.getElementById('adminOverrideCurrentStage');if(stageEl)stageEl.textContent=stageLabel(current);
    const meta=document.getElementById('adminOverrideProjectMeta');if(meta)meta.textContent=`${task.projectId||'-'} · ${task.title||''}`;
    const msg=document.getElementById('adminOverrideMsg');if(msg){msg.style.display='none';msg.textContent='';}
  }
  window.openAdminOverrideModal=function(){
    if(!isAdmin())return;const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;if(!task)return;
    populateOverrideModal(task);document.getElementById('adminOverrideModal')?.classList.add('show');
  };
  function closeOverrideModal(){document.getElementById('adminOverrideModal')?.classList.remove('show');}
  function applyOverride(){
    if(!isAdmin())return;const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;if(!task)return;
    const target=document.getElementById('adminOverrideTargetStage')?.value||stageOf(task);
    const reason=(document.getElementById('adminOverrideReason')?.value||'').trim();
    const msg=document.getElementById('adminOverrideMsg');
    if(!reason){if(msg){msg.style.display='block';msg.textContent=tr('adminOverrideReasonRequired');}return;}
    const execute=()=>{
      const key=gkey(task),from=stageOf(task),stamp=nowStamp();
      (salesProjectTasks||[]).forEach(entry=>{if(gkey(entry)!==key)return;entry.cargoStatus=target;entry.cargoUpdatedAt=stamp;if(target==='Delivered')entry.status='Completed';else if(entry.status==='Completed')entry.status='Ongoing';});
      adminOverrideState.groupId=key;adminOverrideState.dept=deptForStage(target);adminOverrideState.reason=reason;
      const updated=rep(task);
      addCargoUpdate(updated,{type:'adminOverride',stage:target,fromStage:from,toStage:target,reason,overrideDepartment:adminOverrideState.dept||''});
      const result=save();
      if(result?.ok===false){if(msg){msg.style.display='block';msg.textContent=L==='zh'?'管理员覆盖无法保存，请重试。':'Admin override could not be saved. Please try again.';}return;}
      closeOverrideModal();try{showSuccessToast(tr('adminOverrideSaved'));}catch(_e){}
      refreshStrictAdminAttentionCounter();renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    };
    if(typeof openConfirm==='function')openConfirm(tr('adminOverrideConfirm'),execute);else if(confirm(tr('adminOverrideConfirm')))execute();
  }
  document.getElementById('adminOverrideClose')?.addEventListener('click',closeOverrideModal);
  document.getElementById('adminOverrideCancel')?.addEventListener('click',closeOverrideModal);
  document.getElementById('adminOverrideApply')?.addEventListener('click',applyOverride);
  document.getElementById('adminOverrideModal')?.addEventListener('click',e=>{if(e.target?.id==='adminOverrideModal')closeOverrideModal();});

  // Add an Admin Override button to every Admin project workspace header.
  if(typeof taskWorkspaceHTML==='function'){
    const baseWorkspace=taskWorkspaceHTML;
    taskWorkspaceHTML=function(){
      let html=baseWorkspace.apply(this,arguments);if(!isAdmin())return html;
      const marker='<button class="btn mini" onclick="backToTasksPage()">';
      const index=html.indexOf(marker);
      if(index>=0){
        const label=escapeHtml(tr('adminOverride'));
        html=html.slice(0,index)+`<button class="btn mini alt adminOverrideBtn" type="button" onclick="openAdminOverrideModal()">⚙ ${label}</button>`+html.slice(index);
      }
      return html;
    };
  }
  if(typeof backToTasksPage==='function'){
    const baseBack=backToTasksPage;
    backToTasksPage=function(){adminOverrideState.groupId='';adminOverrideState.dept='';adminOverrideState.reason='';return baseBack.apply(this,arguments);};
  }

  // Ensure the Admin Tasks button opens Requires Attention when, and only when, the strict counter is non-zero.
  function wireStrictAdminTasksButton(){
    if(!isAdmin())return;const btn=document.getElementById('adminDirectTasksBtn');if(!btn)return;
    btn.onclick=function(e){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const count=strictAttentionCount();try{if(typeof adminTaskCentreTab!=='undefined')adminTaskCentreTab=count?'attention':'ongoing';}catch(_e){}renderAdmin('ongoing');};
    refreshStrictAdminAttentionCounter();
  }
  setTimeout(wireStrictAdminTasksButton,0);
  document.addEventListener('click',e=>{if(e.target?.closest?.('#adminDirectTasksBtn'))setTimeout(refreshStrictAdminAttentionCounter,0);},true);
})();

;
/* cargoLinkAdminBacktrackCorrectionFix */
(function(){
  if(window.__cargoLinkAdminBacktrackCorrectionFix)return;
  window.__cargoLinkAdminBacktrackCorrectionFix=true;

  Object.assign(T.en,{
    adminOverride:'Admin Backtrack',
    adminOverrideCurrentStage:'Current Stage',
    adminOverrideTargetStage:'Return Project To',
    adminOverrideReason:'Reason for Backtrack',
    adminOverrideReasonPh:'Explain what information needs to be corrected',
    adminOverrideKeepData:'This does not let Admin take over the department task. It returns the project to an earlier workflow step so the responsible department can correct the existing information and continue normally.',
    adminOverrideApply:'Continue',
    adminOverrideReasonRequired:'Enter a reason for the backtrack.',
    adminOverrideConfirm:'Confirm this backtrack? The project will return to the selected earlier stage and the change will be recorded in the audit log.',
    adminOverrideSaved:'Project moved back for correction.',
    adminOverrideLogTitle:'Admin Backtrack',
    adminOverrideReasonLog:'Backtrack Reason',
    adminOverrideFromStage:'Previous Stage',
    adminOverrideToStage:'Returned To',
    adminBacktrackNoEarlier:'This project is already at the first workflow stage and cannot be moved back further.',
    adminBacktrackConfirmPrefix:'Return project',
    adminBacktrackConfirmMiddle:'from',
    adminBacktrackConfirmTo:'to',
    adminBacktrackConfirmSuffix:'The responsible department will correct the existing information. This action will be recorded in the project log.'
  });
  Object.assign(T.zh,{
    adminOverride:'管理员回退',
    adminOverrideCurrentStage:'当前阶段',
    adminOverrideTargetStage:'将项目返回至',
    adminOverrideReason:'回退原因',
    adminOverrideReasonPh:'说明需要更正哪些错误资料',
    adminOverrideKeepData:'此功能不会让管理员接管部门任务。项目只会返回到较早的流程步骤，由负责部门更正现有资料后继续正常流程。',
    adminOverrideApply:'继续',
    adminOverrideReasonRequired:'请填写回退原因。',
    adminOverrideConfirm:'确认回退项目吗？项目会返回所选的较早阶段，并记录在项目审核日志中。',
    adminOverrideSaved:'项目已返回较早阶段进行更正。',
    adminOverrideLogTitle:'管理员回退',
    adminOverrideReasonLog:'回退原因',
    adminOverrideFromStage:'原阶段',
    adminOverrideToStage:'返回阶段',
    adminBacktrackNoEarlier:'项目已处于第一个流程阶段，无法继续回退。',
    adminBacktrackConfirmPrefix:'将项目',
    adminBacktrackConfirmMiddle:'从',
    adminBacktrackConfirmTo:'返回',
    adminBacktrackConfirmSuffix:'负责部门将更正现有资料。此操作会记录在项目日志中。'
  });

  const STAGES=[
    'Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking',
    'Ready for Pickup','In Transit','Customs Clearance','Delivered'
  ];
  const isAdmin=()=>{try{return typeof isAdminUser==='function'&&isAdminUser();}catch(_e){return false;}};
  const keyOf=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const stageOf=task=>{try{return typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){return task?.cargoStatus||'Inquiry';}};
  const repOf=task=>{try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}};
  const stageIndex=stage=>Math.max(0,STAGES.indexOf(stage));
  function stageText(stage){
    try{
      if(stage==='QA/QC')return tr('qaQcStage');
      return tr(taskCargoStageKey(stage));
    }catch(_e){return stage||'-';}
  }
  function deptFor(stage){
    if(stage==='Procurement')return 'Procurement';
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage))return 'Logistics';
    if(stage==='Inquiry')return 'Sales';
    return '';
  }
  function clearOldTakeoverState(){
    const s=window.adminOverrideState;
    if(!s)return;
    s.groupId='';s.dept='';s.reason='';
  }
  function correctionStage(task){
    const r=repOf(task);
    return r?.adminBacktrackCorrectionStage===stageOf(task)?r.adminBacktrackCorrectionStage:'';
  }
  window.adminBacktrackCorrectionStage=correctionStage;

  function groupEntries(task){
    const key=keyOf(task);
    return (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(row=>keyOf(row)===key);
  }
  function linkedRows(source,key){
    if(!Array.isArray(source))return [];
    const salesIds=new Set((salesProjectTasks||[]).filter(row=>keyOf(row)===key).map(row=>row.id));
    salesIds.add(key);
    return source.filter(row=>(row?.linkedSalesGroupId||'')===key||salesIds.has(row?.linkedSalesTaskId||''));
  }

  function prepareStageForCorrection(task,target,reason){
    const key=keyOf(task),stamp=typeof nowStamp==='function'?nowStamp():new Date().toISOString(),actor=me?.u||'Admin';
    const targetIdx=stageIndex(target);
    groupEntries(task).forEach(entry=>{
      entry.cargoStatus=target;
      entry.cargoUpdatedAt=stamp;
      entry.status='Ongoing';
      entry.projectConfirmed=target!=='Inquiry';
      entry.adminBacktrackCorrectionStage=target;
      entry.adminBacktrackReason=reason;
      entry.adminBacktrackAt=stamp;
      entry.adminBacktrackBy=actor;

      // Re-open completed QA/QC work only when QA/QC (or an earlier stage) is selected.
      if(targetIdx<=stageIndex('QA/QC')&&entry.qaQcUpdate){
        const q={...entry.qaQcUpdate};
        q.completedAt='';q.completedBy='';q.handoverAt='';q.handoverTo='';
        if(target==='QA/QC')q.status=q.inspectionDate?'Scheduled':'Awaiting Scheduling';
        else q.status='';
        entry.qaQcUpdate=q;
      }

      // Preserve the entered pickup information but unlock it for Logistics correction.
      if(targetIdx<=stageIndex('Ready for Pickup')&&entry.pickupUpdate){
        entry.pickupUpdate={...entry.pickupUpdate,confirmedByLogistics:false,confirmedByManufacturing:false,confirmedBy:'',confirmedAt:''};
      }
    });

    // Re-open the relevant department's internal task records without changing assignees.
    if(typeof procurementTasks!=='undefined'&&targetIdx<=stageIndex('Procurement'))linkedRows(procurementTasks,key).forEach(row=>row.status='Ongoing');
    if(typeof manufacturingTasks!=='undefined'&&targetIdx<=stageIndex('Manufacturing'))linkedRows(manufacturingTasks,key).forEach(row=>row.status='Ongoing');
    if(typeof logisticsTasks!=='undefined'&&targetIdx<=stageIndex('Customs Clearance'))linkedRows(logisticsTasks,key).forEach(row=>row.status='Ongoing');

    // If Procurement itself is selected, re-open the purchase request UI. Existing
    // inventory-posting markers are deliberately preserved so stock cannot be added twice.
    if(target==='Procurement'&&typeof s7MaterialRequests!=='undefined'){
      s7MaterialRequests.forEach(request=>{
        if(request?.groupId!==key&&!groupEntries(task).some(row=>row.id===request?.taskId))return;
        const u=request.procurementUpdate||{};
        request.status=(u.orderId||u.poDocumentName||u.poDocumentDataUrl)?'Ordered':'Submitted';
        request.urgent=false;
        request.receivedByProcurement=false;
      });
    }

    // Remove only future-facing calendar entries that are no longer valid after the backtrack.
    if(typeof calItems!=='undefined'){
      calItems=calItems.filter(item=>{
        if(item?.projectGroupId!==key)return true;
        const source=String(item.source||'');
        if(targetIdx<stageIndex('QA/QC')&&['qaInspection'].includes(source))return false;
        if(targetIdx<stageIndex('Vessel and Container Booking')&&['projectEtd'].includes(source))return false;
        if(targetIdx<stageIndex('Ready for Pickup')&&['projectPickup'].includes(source))return false;
        return true;
      });
    }
  }

  function populateBacktrackModal(task){
    clearOldTakeoverState();
    const current=stageOf(task),currentIdx=STAGES.indexOf(current);
    const earlier=currentIdx>0?STAGES.slice(0,currentIdx):[];
    const modal=document.getElementById('adminOverrideModal');
    const title=document.getElementById('adminOverrideTitle');if(title)title.textContent=tr('adminOverride');
    const meta=document.getElementById('adminOverrideProjectMeta');if(meta)meta.textContent=`${task.projectId||'-'} · ${task.title||''}`;
    const currentLabel=document.getElementById('adminOverrideCurrentLabel');if(currentLabel)currentLabel.textContent=tr('adminOverrideCurrentStage');
    const currentStage=document.getElementById('adminOverrideCurrentStage');if(currentStage)currentStage.textContent=stageText(current);
    const targetLabel=document.getElementById('adminOverrideTargetLabel');if(targetLabel)targetLabel.textContent=tr('adminOverrideTargetStage');
    const reasonLabel=document.getElementById('adminOverrideReasonLabel');if(reasonLabel)reasonLabel.textContent=tr('adminOverrideReason');
    const reason=document.getElementById('adminOverrideReason');if(reason){reason.value='';reason.placeholder=tr('adminOverrideReasonPh');}
    const warning=document.getElementById('adminOverrideWarning');if(warning){warning.textContent=tr('adminOverrideKeepData');warning.className='adminBacktrackNotice';}
    const msg=document.getElementById('adminOverrideMsg');if(msg){msg.style.display='none';msg.textContent='';}
    const select=document.getElementById('adminOverrideTargetStage');
    if(select){
      select.disabled=!earlier.length;
      select.innerHTML=earlier.length?earlier.slice().reverse().map(stage=>`<option value="${escapeHtml(stage)}">${escapeHtml(stageText(stage))}</option>`).join(''):`<option value="">${escapeHtml(tr('adminBacktrackNoEarlier'))}</option>`;
    }
    const apply=document.getElementById('adminOverrideApply');
    if(apply){apply.textContent=tr('adminOverrideApply');apply.disabled=!earlier.length;}
    if(modal)modal.classList.add('show');
  }

  window.openAdminOverrideModal=function(){
    if(!isAdmin())return;
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task)return;
    populateBacktrackModal(task);
  };

  function closeBacktrackModal(){document.getElementById('adminOverrideModal')?.classList.remove('show');}
  function scrollTaskToTop(){
    requestAnimationFrame(()=>{
      try{window.scrollTo({top:0,left:0,behavior:'auto'});}catch(_e){window.scrollTo(0,0);}
      const main=document.querySelector('.adminMain');if(main&&typeof main.scrollTo==='function')main.scrollTo({top:0,left:0,behavior:'auto'});
      const content=document.getElementById('content');if(content&&typeof content.scrollTo==='function')content.scrollTo({top:0,left:0,behavior:'auto'});
    });
  }

  function runBacktrack(task,target,reason){
    const from=stageOf(task),fromIdx=STAGES.indexOf(from),toIdx=STAGES.indexOf(target);
    if(toIdx<0||fromIdx<0||toIdx>=fromIdx){
      if(typeof showRequirementToast==='function')showRequirementToast(L==='zh'?'只能返回较早的流程阶段。':'You can only return the project to an earlier workflow stage.');
      return;
    }
    prepareStageForCorrection(task,target,reason);
    clearOldTakeoverState();
    const updated=repOf(task);
    if(typeof addCargoUpdate==='function'){
      addCargoUpdate(updated,{
        type:'adminOverride',backtrack:true,stage:target,fromStage:from,toStage:target,reason,
        overrideDepartment:deptFor(target),by:me?.u||'Admin',time:typeof nowStamp==='function'?nowStamp():new Date().toISOString()
      });
    }
    const result=typeof save==='function'?save():{ok:true};
    if(result?.ok===false){
      if(typeof showRequirementToast==='function')showRequirementToast(L==='zh'?'项目回退无法保存，请重试。':'The project backtrack could not be saved. Please try again.');
      return;
    }
    try{if(typeof refreshStrictAdminAttentionCounter==='function')refreshStrictAdminAttentionCounter();}catch(_e){}
    if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:false,animate:false});
    scrollTaskToTop();
    if(typeof showSuccessToast==='function')showSuccessToast(tr('adminOverrideSaved'));
  }

  function submitBacktrack(){
    if(!isAdmin())return;
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;if(!task)return;
    const target=document.getElementById('adminOverrideTargetStage')?.value||'';
    const reason=(document.getElementById('adminOverrideReason')?.value||'').trim();
    const msg=document.getElementById('adminOverrideMsg');
    if(!reason){if(msg){msg.style.display='block';msg.textContent=tr('adminOverrideReasonRequired');}return;}
    const from=stageOf(task),fromIdx=STAGES.indexOf(from),toIdx=STAGES.indexOf(target);
    if(!target||toIdx<0||fromIdx<0||toIdx>=fromIdx){if(msg){msg.style.display='block';msg.textContent=L==='zh'?'请选择较早的流程阶段。':'Select an earlier workflow stage.';}return;}

    // Close the backtrack panel BEFORE opening the confirmation dialog. This keeps
    // the confirmation on top and prevents two large modal cards from stacking.
    closeBacktrackModal();
    clearOldTakeoverState();
    const confirmText=L==='zh'
      ?`${tr('adminBacktrackConfirmPrefix')} ${task.projectId||''} ${tr('adminBacktrackConfirmMiddle')} ${stageText(from)} ${tr('adminBacktrackConfirmTo')} ${stageText(target)}？ ${tr('adminBacktrackConfirmSuffix')}`
      :`${tr('adminBacktrackConfirmPrefix')} ${task.projectId||''} ${tr('adminBacktrackConfirmMiddle')} ${stageText(from)} ${tr('adminBacktrackConfirmTo')} ${stageText(target)}? ${tr('adminBacktrackConfirmSuffix')}`;
    const execute=()=>runBacktrack(task,target,reason);
    if(typeof openConfirm==='function')openConfirm(confirmText,execute);else if(confirm(confirmText))execute();
  }

  // Replace the Apply button node to remove the old Admin-takeover click listener.
  const oldApply=document.getElementById('adminOverrideApply');
  if(oldApply){
    const fresh=oldApply.cloneNode(true);oldApply.replaceWith(fresh);fresh.addEventListener('click',submitBacktrack);
  }

  // Make the close control large and explicit; retain the existing close behaviour.
  document.getElementById('adminOverrideClose')?.setAttribute('aria-label',L==='zh'?'关闭':'Close');

  // Existing booking data normally advances the UI straight to Pickup. During a
  // Booking correction, force the Booking form to reopen with the saved values.
  if(typeof shouldShowLogisticsBookingForm==='function'){
    const base=shouldShowLogisticsBookingForm;
    shouldShowLogisticsBookingForm=function(task){
      if(correctionStage(task)==='Vessel and Container Booking'&&stageOf(task)==='Vessel and Container Booking')return true;
      return base.apply(this,arguments);
    };
  }
  if(typeof shouldShowPickupUpdateForm==='function'){
    const base=shouldShowPickupUpdateForm;
    shouldShowPickupUpdateForm=function(task){
      if(correctionStage(task)==='Vessel and Container Booking'&&stageOf(task)==='Vessel and Container Booking')return false;
      if(correctionStage(task)==='Ready for Pickup'&&stageOf(task)==='Ready for Pickup')return true;
      return base.apply(this,arguments);
    };
  }

  function clearCorrectionFlag(taskId,stage){
    const task=(salesProjectTasks||[]).find(row=>row.id===taskId);if(!task)return;
    const key=keyOf(task);
    (salesProjectTasks||[]).forEach(row=>{
      if(keyOf(row)!==key||row.adminBacktrackCorrectionStage!==stage)return;
      row.adminBacktrackCorrectionStage='';
    });
    if(typeof save==='function')save();
  }
  if(typeof updateLogisticsWork==='function'){
    const base=updateLogisticsWork;
    updateLogisticsWork=async function(taskId){
      const task=(salesProjectTasks||[]).find(row=>row.id===taskId),correcting=task&&correctionStage(task)==='Vessel and Container Booking';
      const result=await base.apply(this,arguments);
      if(correcting){clearCorrectionFlag(taskId,'Vessel and Container Booking');if(typeof renderAdmin==='function')renderAdmin('taskRoom',{preserveScroll:true,animate:false});}
      return result;
    };
  }
  if(typeof updatePickupWork==='function'){
    const base=updatePickupWork;
    updatePickupWork=function(taskId){
      const task=(salesProjectTasks||[]).find(row=>row.id===taskId),correcting=task&&correctionStage(task)==='Ready for Pickup';
      const result=base.apply(this,arguments);
      if(correcting&&result===true){clearCorrectionFlag(taskId,'Ready for Pickup');}
      return result;
    };
  }

  // Keep audit-log/report wording aligned with the new backtrack semantics.
  if(typeof cargoUpdateTitle==='function'){
    const base=cargoUpdateTitle;
    cargoUpdateTitle=function(entry){if(entry?.type==='adminOverride'&&entry?.backtrack)return tr('adminOverrideLogTitle');return base.call(this,entry);};
  }

  clearOldTakeoverState();
})();

;
/* cargoLinkTaskSearchAttentionFixScript */
(function(){
  if(window.__cargoLinkTaskSearchAttentionFix)return;
  window.__cargoLinkTaskSearchAttentionFix=true;

  Object.assign(T.en,{taskSearch:'Search tasks',taskSearchPh:'Search project ID, name, stage, office or worker',taskSearchNoMatch:'No tasks match your search.'});
  Object.assign(T.zh,{taskSearch:'搜索任务',taskSearchPh:'搜索项目编号、名称、阶段、办公室或员工',taskSearchNoMatch:'没有符合搜索条件的任务。'});

  const keyOf=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const repOf=task=>{try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}};
  const officeOf=value=>{try{return typeof officeBase==='function'?officeBase(value):String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const stageOf=task=>{try{return typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){return task?.cargoStatus||'Inquiry';}};
  const isAdmin=()=>{try{return typeof isAdminUser==='function'&&isAdminUser();}catch(_e){return false;}};
  const isManager=()=>String(me?.position||'').toLowerCase()==='manager';

  function normalizedDept(value){
    const v=String(value||'').trim().toLowerCase();
    if(v==='manufacturing')return 'Manufacturing';
    if(v==='procurement')return 'Procurement';
    if(v==='logistics')return 'Logistics';
    if(v==='quality assurance'||v==='qa/qc'||v==='quality assurance & quality control'||v==='quality control')return 'Quality Assurance';
    return '';
  }
  function currentStageDept(task){
    const stage=stageOf(task);
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='Procurement')return 'Procurement';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage))return 'Logistics';
    return '';
  }
  function groupedProjects(){
    const seen=new Set(),rows=[];
    (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(entry=>{
      const key=keyOf(entry);if(!key||seen.has(key))return;
      const group=(salesProjectTasks||[]).filter(x=>keyOf(x)===key);
      if(!group.some(x=>x?.projectConfirmed))return;
      seen.add(key);rows.push(repOf(entry));
    });
    return rows;
  }
  function taskOffices(task){
    const key=keyOf(task),set=new Set();
    const group=(salesProjectTasks||[]).filter(x=>keyOf(x)===key);
    [task,...group].forEach(row=>{
      if(!row)return;
      (row.targetOffices||[]).forEach(v=>v&&set.add(officeOf(v)));
      if(row.assignedOffice)set.add(officeOf(row.assignedOffice));
      if(row.office)set.add(officeOf(row.office));
    });
    set.delete('');return [...set];
  }
  function assignments(task,dept){
    const key=keyOf(task);if(!key||!dept)return [];
    if(dept==='Quality Assurance')return [...new Set((repOf(task)?.qaQcAssignees||[]).filter(Boolean))];
    let source=[];
    if(dept==='Manufacturing')source=typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    else if(dept==='Procurement')source=typeof procurementTasks!=='undefined'?procurementTasks:[];
    else if(dept==='Logistics')source=typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    const ids=new Set((salesProjectTasks||[]).filter(x=>keyOf(x)===key).map(x=>x.id));ids.add(key);
    return [...new Set((source||[]).filter(row=>(row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||'')).map(row=>row?.assignedTo).filter(Boolean))];
  }
  function done(task){return task?.status==='Completed'||stageOf(task)==='Delivered';}
  function officeMatch(task){
    if(isAdmin())return true;
    const mine=officeOf(me?.office);if(!mine)return true;
    const offices=taskOffices(task);return !offices.length||offices.includes(mine);
  }
  function attentionCount(){
    if(!me)return 0;
    const ownDept=normalizedDept(me?.dept||me?.department);
    let count=0;
    groupedProjects().forEach(task=>{
      if(done(task)||!officeMatch(task))return;
      const dept=currentStageDept(task);if(!dept)return;
      const assigned=assignments(task,dept);
      if(isAdmin()){
        if(!assigned.length)count++;
        return;
      }
      if(!ownDept||dept!==ownDept)return;
      if(isManager()){
        if(!assigned.length)count++;
      }else if(assigned.includes(me?.u||'')){
        // For Supervisor/Worker accounts, an assigned project that has reached their
        // department is the work that currently requires their attention.
        count++;
      }
    });
    return count;
  }
  window.cargoLinkRequiresAttentionCount=attentionCount;

  function setBadge(el,count){
    if(!el)return;
    el.textContent=count>99?'99+':String(count);
    el.classList.toggle('hide',count===0);
  }
  function refreshTaskAttentionBadges(){
    if(!me)return;
    const count=attentionCount();
    if(isAdmin()){
      setBadge(document.getElementById('adminDirectTasksBadge'),count);
      setBadge(document.getElementById('adminTasksAttentionBadge'),count);
      return;
    }
    const dept=normalizedDept(me?.dept||me?.department);if(!dept)return;
    const btn=document.getElementById('tasksMenuBtn');if(!btn)return;
    let badge=document.getElementById('tasksAttentionBadge')||document.getElementById('unifiedTasksAttentionBadge');
    if(!badge){badge=document.createElement('span');badge.id='unifiedTasksAttentionBadge';badge.className='navBadge hide';btn.appendChild(badge);}
    setBadge(badge,count);
    // Hide any legacy counter attached to the assignment menu so the Tasks counter
    // has one clear meaning: Requires Attention only.
    const legacy=document.getElementById('manageAssignBadge');if(legacy)legacy.classList.add('hide');
    btn.title=count?`${tr('requiresAttentionTab')}: ${count}`:tr('tasksTab');
  }
  window.refreshUnifiedTaskAttentionBadges=refreshTaskAttentionBadges;

  let searchQuery='';
  function applyTaskSearch(root){
    if(!root)return;
    const q=String(searchQuery||'').trim().toLowerCase();
    const cards=[...root.querySelectorAll('.deptTaskGrid > .deptTaskCard,.qaWorkerGrid > .deptTaskCard')];
    let shown=0;
    cards.forEach(card=>{const match=!q||String(card.textContent||'').toLowerCase().includes(q);card.style.display=match?'':'none';if(match)shown++;});
    let empty=root.querySelector('.taskCentreSearchEmpty');
    if(!empty){empty=document.createElement('div');empty.className='taskCentreSearchEmpty';empty.textContent=tr('taskSearchNoMatch');const grid=root.querySelector('.deptTaskGrid,.qaWorkerGrid');grid?.appendChild(empty);}
    if(empty){empty.textContent=tr('taskSearchNoMatch');empty.classList.toggle('show',!!q&&shown===0);}
  }
  function installTaskSearch(){
    const roots=[...document.querySelectorAll('#content .deptTaskCenter')];
    roots.forEach(root=>{
      const headerCard=root.querySelector(':scope > .card');if(!headerCard)return;
      let search=headerCard.querySelector('.taskCentreSearch');
      if(!search){
        const row=document.createElement('div');row.className='taskCentreUtilityRow';
        row.innerHTML=`<div class="taskCentreSearch ${searchQuery?'open':''}"><button class="taskCentreSearchToggle" type="button" title="${escapeHtml(tr('taskSearch'))}" aria-label="${escapeHtml(tr('taskSearch'))}">🔎</button><div class="taskCentreSearchField"><input type="search" value="${escapeHtml(searchQuery)}" placeholder="${escapeHtml(tr('taskSearchPh'))}" aria-label="${escapeHtml(tr('taskSearch'))}"><button class="taskCentreSearchClear" type="button" title="${escapeHtml(tr('clearSearch')||'Clear')}">×</button></div></div>`;
        const tabs=headerCard.querySelector('.deptTaskTabs');headerCard.insertBefore(row,tabs||null);search=row.querySelector('.taskCentreSearch');
        const toggle=search.querySelector('.taskCentreSearchToggle'),input=search.querySelector('input'),clear=search.querySelector('.taskCentreSearchClear');
        toggle.onclick=()=>{search.classList.toggle('open');if(search.classList.contains('open'))setTimeout(()=>input.focus(),0);};
        input.oninput=()=>{searchQuery=input.value;applyTaskSearch(root);};
        input.onkeydown=e=>{if(e.key==='Escape'){if(input.value){input.value='';searchQuery='';applyTaskSearch(root);}else search.classList.remove('open');}};
        clear.onclick=()=>{input.value='';searchQuery='';applyTaskSearch(root);input.focus();};
      }
      const input=search.querySelector('input');if(input&&input.value!==searchQuery)input.value=searchQuery;
      if(searchQuery)search.classList.add('open');
      applyTaskSearch(root);
    });
  }
  window.installCargoLinkTaskSearch=installTaskSearch;

  function fixBacktrackStageOptions(){
    const select=document.getElementById('adminOverrideTargetStage');if(!select)return;
    const labels={
      'Inquiry':L==='zh'?'询价':'Inquiry',
      'Procurement':L==='zh'?'采购':'Procurement',
      'Manufacturing':L==='zh'?'生产':'Manufacturing',
      'QA/QC':L==='zh'?'质量检验':'QA/QC',
      'Vessel and Container Booking':L==='zh'?'船舶与集装箱订舱':'Vessel and Container Booking',
      'Ready for Pickup':L==='zh'?'待提货':'Ready for Pickup',
      'In Transit':L==='zh'?'运输中':'In Transit',
      'Customs Clearance':L==='zh'?'清关':'Customs Clearance',
      'Delivered':L==='zh'?'已交付':'Delivered'
    };
    const seen=new Set();
    [...select.options].forEach(option=>{
      if(seen.has(option.value)){option.remove();return;}
      seen.add(option.value);option.textContent=labels[option.value]||option.textContent;
    });
  }
  if(typeof window.openAdminOverrideModal==='function'){
    const baseOpen=window.openAdminOverrideModal;
    window.openAdminOverrideModal=function(){const result=baseOpen.apply(this,arguments);fixBacktrackStageOptions();setTimeout(fixBacktrackStageOptions,0);return result;};
  }

  if(typeof renderAdmin==='function'){
    const baseRender=renderAdmin;
    renderAdmin=function(){const result=baseRender.apply(this,arguments);setTimeout(()=>{installTaskSearch();refreshTaskAttentionBadges();},0);return result;};
  }
  if(typeof configureNav==='function'){
    const baseConfigure=configureNav;
    configureNav=function(){const result=baseConfigure.apply(this,arguments);setTimeout(refreshTaskAttentionBadges,0);return result;};
  }
  if(typeof updateNotificationBadge==='function'){
    const baseUpdate=updateNotificationBadge;
    updateNotificationBadge=function(){const result=baseUpdate.apply(this,arguments);setTimeout(refreshTaskAttentionBadges,0);return result;};
  }
  if(typeof save==='function'){
    const baseSave=save;
    save=function(){const result=baseSave.apply(this,arguments);setTimeout(refreshTaskAttentionBadges,0);return result;};
  }

  setTimeout(()=>{fixBacktrackStageOptions();installTaskSearch();refreshTaskAttentionBadges();},0);
})();

;
/* cargoLinkSalesDirectTasksPatch */
(function(){
  function salesNow(){
    try{return typeof isSalesUser==='function'&&isSalesUser()&&!(typeof isAdminUser==='function'&&isAdminUser());}catch(_e){return String(window.me?.dept||'').trim()==='Sales';}
  }
  function ensureSalesTasksButton(){
    let btn=document.getElementById('salesDirectTasksBtn');
    if(btn)return btn;
    const nav=document.querySelector('.nav');
    const legacy=document.getElementById('tasksDropdown');
    if(!nav)return null;
    btn=document.createElement('button');
    btn.id='salesDirectTasksBtn';
    btn.type='button';
    btn.innerHTML='<span class="tasksLabel" data-k="tasksTab">'+(typeof tr==='function'?tr('tasksTab'):'Tasks')+'</span>';
    if(legacy&&legacy.parentNode===nav)nav.insertBefore(btn,legacy.nextSibling);else nav.appendChild(btn);
    btn.addEventListener('click',function(e){
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
      try{document.getElementById('tasksDropdown')?.classList.remove('open');}catch(_e){}
      if(typeof renderAdmin==='function')renderAdmin('ongoing');
    },true);
    return btn;
  }
  function taskCounts(){
    try{
      const ongoing=typeof salesRelevantTasks==='function'?salesRelevantTasks(false).length:0;
      const completed=typeof salesRelevantTasks==='function'?salesRelevantTasks(true).length:0;
      return {ongoing,completed};
    }catch(_e){return {ongoing:0,completed:0};}
  }
  function addSalesTaskSelector(targetPage){
    if(!salesNow()||!['ongoing','completed'].includes(targetPage))return;
    const content=document.getElementById('content');
    if(!content)return;
    content.querySelector('.salesTaskSelectBar')?.remove();
    const counts=taskCounts();
    const bar=document.createElement('div');
    bar.className='salesTaskSelectBar';
    const ongoingLabel=typeof tr==='function'?tr('ongoingTab'):'Ongoing Tasks';
    const completedLabel=typeof tr==='function'?tr('completedTab'):'Completed Tasks';
    bar.innerHTML=`<button type="button" class="${targetPage==='ongoing'?'active':''}" data-sales-task-page="ongoing">${ongoingLabel}<span class="count">${counts.ongoing}</span></button><button type="button" class="${targetPage==='completed'?'active':''}" data-sales-task-page="completed">${completedLabel}<span class="count">${counts.completed}</span></button>`;
    bar.querySelectorAll('[data-sales-task-page]').forEach(button=>button.addEventListener('click',()=>renderAdmin(button.dataset.salesTaskPage)));
    content.prepend(bar);
  }
  function applySalesTasksNav(){
    const active=salesNow();
    document.documentElement.classList.toggle('salesDirectTasksMode',active);
    const btn=ensureSalesTasksButton();
    if(btn){
      btn.style.display=active?'inline-flex':'none';
      // Dynamic Sales navigation must always use the currently selected language.
      const tasksText=btn.querySelector('.tasksLabel');
      if(tasksText&&typeof tr==='function')tasksText.textContent=tr('tasksTab');
      if(typeof tr==='function')btn.setAttribute('aria-label',tr('tasksTab'));
    }
    const legacy=document.getElementById('tasksDropdown');
    if(active&&legacy){legacy.classList.add('hide');legacy.classList.remove('open');legacy.style.display='none';}
    else if(legacy&&!document.documentElement.classList.contains('adminTrueTasksMode'))legacy.style.removeProperty('display');
    const current=typeof page!=='undefined'?page:'';
    btn?.classList.toggle('active',active&&['ongoing','completed','taskRoom'].includes(current));
  }
  if(typeof configureNav==='function'){
    const previous=configureNav;
    configureNav=function(){const result=previous.apply(this,arguments);applySalesTasksNav();return result;};
  }
  if(typeof renderAdmin==='function'){
    const previous=renderAdmin;
    renderAdmin=function(p,options={}){
      const result=previous.apply(this,arguments);
      if(salesNow()){
        applySalesTasksNav();
        const actual=(p==='completed')?'completed':(p==='ongoing'?'ongoing':'');
        if(actual)requestAnimationFrame(()=>addSalesTaskSelector(actual));
      }
      return result;
    };
  }
  if(typeof setActive==='function'){
    const previous=setActive;
    setActive=function(id){const result=previous.apply(this,arguments);if(salesNow()){const btn=ensureSalesTasksButton();btn?.classList.toggle('active',['ongoing','completed','taskRoom'].includes(id));}return result;};
  }
  setTimeout(()=>{try{applySalesTasksNav();if(salesNow()&&['ongoing','completed'].includes(typeof page!=='undefined'?page:''))addSalesTaskSelector(page);}catch(_e){}},0);
})();

;
/* cargoLinkStrictAttentionOnlyBadgeScript */
(function(){
  if(window.__cargoLinkStrictAttentionOnlyBadgeScript)return;
  window.__cargoLinkStrictAttentionOnlyBadgeScript=true;

  const keyOf=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const repOf=task=>{try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}};
  const officeOf=value=>{try{return typeof officeBase==='function'?officeBase(value):String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(value||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const stageOf=task=>{try{return typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){return task?.cargoStatus||'Inquiry';}};
  const isAdmin=()=>{try{return typeof isAdminUser==='function'&&isAdminUser();}catch(_e){return false;}};

  function normalizedDept(value){
    const v=String(value||'').trim().toLowerCase();
    if(v==='manufacturing')return 'Manufacturing';
    if(v==='procurement')return 'Procurement';
    if(v==='logistics')return 'Logistics';
    if(['quality assurance','qa/qc','quality assurance & quality control','quality control','quality assurance and quality control'].includes(v))return 'Quality Assurance';
    return '';
  }
  function currentStageDept(task){
    const stage=stageOf(task);
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='Procurement')return 'Procurement';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage))return 'Logistics';
    return '';
  }
  function groupedConfirmedProjects(){
    const seen=new Set(),rows=[];
    const source=typeof salesProjectTasks!=='undefined'?(salesProjectTasks||[]):[];
    source.forEach(entry=>{
      const key=keyOf(entry);if(!key||seen.has(key))return;
      const group=source.filter(x=>keyOf(x)===key);
      if(!group.some(x=>x?.projectConfirmed))return;
      seen.add(key);rows.push(repOf(entry));
    });
    return rows;
  }
  function projectOffices(task){
    const source=typeof salesProjectTasks!=='undefined'?(salesProjectTasks||[]):[];
    const group=source.filter(x=>keyOf(x)===keyOf(task));
    const values=[];
    [task,...group].forEach(row=>{
      if(!row)return;
      if(Array.isArray(row.targetOffices))values.push(...row.targetOffices);
      if(row.assignedOffice)values.push(row.assignedOffice);
      if(row.office)values.push(row.office);
    });
    return [...new Set(values.map(officeOf).filter(Boolean))];
  }
  function assignments(task,dept){
    const key=keyOf(task);if(!key||!dept)return [];
    if(dept==='Quality Assurance'){
      return [...new Set((repOf(task)?.qaQcAssignees||[]).filter(Boolean))];
    }
    let source=[];
    if(dept==='Manufacturing')source=typeof manufacturingTasks!=='undefined'?(manufacturingTasks||[]):[];
    else if(dept==='Procurement')source=typeof procurementTasks!=='undefined'?(procurementTasks||[]):[];
    else if(dept==='Logistics')source=typeof logisticsTasks!=='undefined'?(logisticsTasks||[]):[];
    const sales=typeof salesProjectTasks!=='undefined'?(salesProjectTasks||[]):[];
    const ids=new Set(sales.filter(x=>keyOf(x)===key).map(x=>x.id).filter(Boolean));
    ids.add(key);
    return [...new Set(source.filter(row=>{
      const linkedGroup=row?.linkedSalesGroupId||'';
      const linkedTask=row?.linkedSalesTaskId||'';
      return linkedGroup===key||ids.has(linkedTask);
    }).map(row=>row?.assignedTo).filter(Boolean))];
  }
  function isCompleted(task){
    return task?.status==='Completed'||stageOf(task)==='Delivered';
  }
  function sameOffice(task){
    const mine=officeOf(me?.office);if(!mine)return true;
    const offices=projectOffices(task);
    return !offices.length||offices.includes(mine);
  }
  function isSupportedDeptManager(){
    if(isAdmin())return false;
    if(String(me?.position||'').trim().toLowerCase()!=='manager')return false;
    return !!normalizedDept(me?.dept||me?.department);
  }

  /*
   * Strict definition used everywhere for the red Tasks badge:
   * - Admin: project has reached a working department and that department has no assignee.
   * - Department Manager: same rule, but only for their own department/office.
   * - Supervisor/Worker/Sales/etc.: 0. Assigned/ongoing work is NOT Requires Attention.
   */
  function strictRequiresAttentionCount(){
    if(!me)return 0;
    const admin=isAdmin();
    const manager=isSupportedDeptManager();
    if(!admin&&!manager)return 0;
    const ownDept=normalizedDept(me?.dept||me?.department);
    let count=0;
    groupedConfirmedProjects().forEach(task=>{
      if(isCompleted(task))return;
      const dept=currentStageDept(task);if(!dept)return;
      if(manager){
        if(dept!==ownDept||!sameOffice(task))return;
      }
      if(assignments(task,dept).length===0)count++;
    });
    return count;
  }
  window.cargoLinkRequiresAttentionCount=strictRequiresAttentionCount;
  window.cargoLinkStrictRequiresAttentionCount=strictRequiresAttentionCount;

  function hideBadge(el){if(!el)return;el.textContent='0';el.classList.add('hide');}
  function setBadge(el,count){
    if(!el)return;
    el.textContent=count>99?'99+':String(count);
    el.classList.toggle('hide',count===0);
  }
  function ensureDeptBadge(btn){
    let badge=document.getElementById('strictTasksAttentionBadge');
    if(!badge){
      badge=document.createElement('span');
      badge.id='strictTasksAttentionBadge';
      badge.className='navBadge hide';
      btn.appendChild(badge);
    }
    return badge;
  }
  function cleanLegacyTaskBadges(keep){
    document.querySelectorAll('#tasksMenuBtn .navBadge,#adminDirectTasksBtn .navBadge,#salesDirectTasksBtn .navBadge').forEach(b=>{
      if(b!==keep)hideBadge(b);
    });
    hideBadge(document.getElementById('manageAssignBadge'));
  }
  function refreshStrictTaskBadges(){
    if(!me)return;
    const count=strictRequiresAttentionCount();
    const label=typeof tr==='function'?tr('requiresAttentionTab'):'Requires Attention';
    const tasksLabel=typeof tr==='function'?tr('tasksTab'):'Tasks';

    if(isAdmin()){
      const btn=document.getElementById('adminDirectTasksBtn')||document.getElementById('tasksMenuBtn');
      if(!btn)return;
      const badge=document.getElementById('adminDirectTasksBadge')||document.getElementById('adminTasksAttentionBadge')||ensureDeptBadge(btn);
      cleanLegacyTaskBadges(badge);
      setBadge(badge,count);
      btn.title=count?`${label}: ${count}`:tasksLabel;
      return;
    }

    if(isSupportedDeptManager()){
      const btn=document.getElementById('tasksMenuBtn');if(!btn)return;
      const badge=ensureDeptBadge(btn);
      cleanLegacyTaskBadges(badge);
      setBadge(badge,count);
      btn.title=count?`${label}: ${count}`:tasksLabel;
      return;
    }

    // Sales, Supervisor and Worker accounts must never use normal Ongoing Task
    // totals as the red Tasks badge. They have no manager assignment alert here.
    cleanLegacyTaskBadges(null);
    const taskBtn=document.getElementById('tasksMenuBtn');if(taskBtn)taskBtn.title=tasksLabel;
    const salesBtn=document.getElementById('salesDirectTasksBtn');if(salesBtn)salesBtn.title=tasksLabel;
  }
  window.refreshStrictTaskAttentionBadges=refreshStrictTaskBadges;

  function wrapAfter(name){
    const original=window[name];
    if(typeof original!=='function'||original.__strictAttentionWrapped)return;
    const wrapped=function(){
      const result=original.apply(this,arguments);
      requestAnimationFrame(refreshStrictTaskBadges);
      return result;
    };
    wrapped.__strictAttentionWrapped=true;
    window[name]=wrapped;
  }
  ['configureNav','updateNotificationBadge','renderAdmin','save'].forEach(wrapAfter);

  document.addEventListener('click',e=>{
    if(e.target?.closest?.('#tasksMenuBtn,#adminDirectTasksBtn,#salesDirectTasksBtn,#managerTaskSave,#adminTaskAssignmentSave')){
      setTimeout(refreshStrictTaskBadges,0);
      setTimeout(refreshStrictTaskBadges,180);
    }
  },true);

  // No MutationObserver: avoids the navigation refresh loop seen in an earlier patch.
  setTimeout(refreshStrictTaskBadges,0);
  setTimeout(refreshStrictTaskBadges,250);
})();

;
/* cargoLinkManagerHandlingChoiceScript */
(function(){
  if(typeof T==='undefined')return;
  Object.assign(T.en,{
    manageWorker:'Manage Worker',handlePersonally:'Handle Personally',handlingPersonally:'Handling Personally',
    chooseTaskHandling:'Choose How to Handle This Task',chooseTaskHandlingSub:'No handling method has been selected. Choose whether to manage worker assignment or handle the task personally before opening it.',
    manageWorkerSub:'Assign one or more supervisors/workers to handle this department task.',handlePersonallySub:'You will become the person responsible for this department task.',
    personalHandlingSaved:'You are now handling this task personally.',replaceWorkerAssignment:'This will replace the existing worker assignment and make you the sole person handling this department task. Continue?'
  });
  Object.assign(T.zh,{
    manageWorker:'管理员工',handlePersonally:'亲自处理',handlingPersonally:'经理亲自处理',
    chooseTaskHandling:'选择任务处理方式',chooseTaskHandlingSub:'尚未选择处理方式。打开任务前，请选择分配员工或由经理亲自处理。',
    manageWorkerSub:'分配一名或多名主管／员工处理本部门任务。',handlePersonallySub:'你将成为本部门任务的负责人。',
    personalHandlingSaved:'你现在将亲自处理此任务。',replaceWorkerAssignment:'此操作会替换现有员工分配，并由你独自负责本部门任务。是否继续？'
  });

  function isOperationalManager(){
    return !!(typeof me!=='undefined' && me && me.position==='Manager' && ['Manufacturing','Procurement','Logistics','Quality Assurance'].includes(me.dept||''));
  }
  function managerDepartment(){return isOperationalManager()?me.dept:'';}
  function gkey(task){try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}}
  function rep(task){try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}}
  function normOffice(v){try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}}
  function resolveTask(id){
    if(!id||typeof salesProjectTasks==='undefined')return null;
    return salesProjectTasks.find(t=>t.id===id)||salesProjectTasks.find(t=>(t.groupId||t.id)===id)||null;
  }
  function departmentAssignments(task,dept=managerDepartment()){
    if(!task||!dept)return [];
    const key=gkey(task),office=normOffice(me?.office),r=rep(task);
    if(dept==='Quality Assurance')return [...new Set((r?.qaQcAssignees||[]).filter(Boolean))];
    let source=dept==='Manufacturing'?(typeof manufacturingTasks!=='undefined'?manufacturingTasks:[]):dept==='Procurement'?(typeof procurementTasks!=='undefined'?procurementTasks:[]):dept==='Logistics'?(typeof logisticsTasks!=='undefined'?logisticsTasks:[]):[];
    return [...new Set((source||[]).filter(row=>{
      const sameLink=(row?.linkedSalesGroupId||'')===key||(row?.linkedSalesTaskId||'')===task.id||(row?.linkedSalesTaskId||'')===key;
      return sameLink&&(!office||normOffice(row?.office)===office);
    }).map(row=>row?.assignedTo).filter(Boolean))];
  }
  function isPersonal(task){const a=departmentAssignments(task);return a.length===1&&a[0]===me?.u;}
  function taskIsCompletedForManager(task){
    if(!task||task.status==='Completed')return true;
    let stage='';try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||'Inquiry');}catch(_e){stage=task.cargoStatus||'Inquiry';}
    if(stage==='Delivered')return true;
    const dept=managerDepartment();
    const order=['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];
    const idx=order.indexOf(stage);
    if(dept==='Manufacturing')return idx>order.indexOf('Manufacturing');
    if(dept==='Quality Assurance'){
      try{const u=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):{};if(u?.status==='Completed')return true;}catch(_e){}
      return idx>order.indexOf('QA/QC');
    }
    if(dept==='Logistics')return stage==='Delivered';
    if(dept==='Procurement'){
      try{
        const req=typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null;
        if(req&&['Received','Delivered','Completed'].includes(req.status))return true;
      }catch(_e){}
      return idx>order.indexOf('Procurement')&&stage!=='Manufacturing';
    }
    return false;
  }
  function projectMatchesManagerOffice(task){
    const mine=normOffice(me?.office);if(!mine)return true;const key=gkey(task);
    const group=(salesProjectTasks||[]).filter(x=>gkey(x)===key);const offices=[];
    [task,...group].forEach(x=>{if(!x)return;if(x.assignedOffice)offices.push(x.assignedOffice);if(x.office)offices.push(x.office);if(Array.isArray(x.targetOffices))offices.push(...x.targetOffices);});
    return offices.some(v=>normOffice(v)===mine);
  }
  function needsHandlingChoice(task){
    return !!(isOperationalManager()&&task?.projectConfirmed&&projectMatchesManagerOffice(task)&&!taskIsCompletedForManager(task)&&departmentAssignments(task).length===0);
  }

  function ensureChoiceModal(){
    let modal=document.getElementById('managerHandlingChoiceModal');if(modal)return modal;
    modal=document.createElement('div');modal.id='managerHandlingChoiceModal';modal.className='modal';
    modal.innerHTML=`<div class="modalCard"><div class="modalTop"><div><h2 id="managerHandlingChoiceTitle"></h2><p id="managerHandlingChoiceProject" class="muted"></p></div><button id="managerHandlingChoiceClose" class="close" type="button">×</button></div><p id="managerHandlingChoiceSub" class="muted"></p><div class="managerHandlingChoiceGrid"><button id="managerChoiceWorkers" class="managerHandlingChoiceBtn" type="button"><b></b><small></small></button><button id="managerChoicePersonal" class="managerHandlingChoiceBtn" type="button"><b></b><small></small></button></div></div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click',e=>{if(e.target===modal)closeChoiceModal();});
    document.getElementById('managerHandlingChoiceClose').onclick=closeChoiceModal;
    return modal;
  }
  let pendingTaskId='';
  let openAfterPersonal=false;
  function closeChoiceModal(){const m=document.getElementById('managerHandlingChoiceModal');if(m)m.classList.remove('show');pendingTaskId='';openAfterPersonal=false;}
  function openChoiceModal(task,openAfter=true){
    const modal=ensureChoiceModal();pendingTaskId=task.id;openAfterPersonal=!!openAfter;
    document.getElementById('managerHandlingChoiceTitle').textContent=tr('chooseTaskHandling');
    document.getElementById('managerHandlingChoiceProject').textContent=`${task.projectId||'-'} · ${task.title||''}`;
    document.getElementById('managerHandlingChoiceSub').textContent=tr('chooseTaskHandlingSub');
    const w=document.getElementById('managerChoiceWorkers'),p=document.getElementById('managerChoicePersonal');
    w.querySelector('b').textContent=tr('manageWorker');w.querySelector('small').textContent=tr('manageWorkerSub');
    p.querySelector('b').textContent=tr('handlePersonally');p.querySelector('small').textContent=tr('handlePersonallySub');
    w.onclick=()=>{const id=pendingTaskId;closeChoiceModal();if(id&&typeof openManagerTaskModalForTask==='function')openManagerTaskModalForTask(id);};
    p.onclick=()=>{const id=pendingTaskId,shouldOpen=openAfterPersonal;closeChoiceModal();if(id)window.managerHandlePersonally(id,shouldOpen);};
    modal.classList.add('show');
  }

  function replaceDepartmentAssignmentsWithManager(task){
    const dept=managerDepartment(),key=gkey(task),office=normOffice(me?.office),r=rep(task);if(!dept||!key)return false;
    if(dept==='Quality Assurance'){
      (salesProjectTasks||[]).forEach(entry=>{if(gkey(entry)===key)entry.qaQcAssignees=[me.u];});
      try{const ws=getTaskWorkspace(key);ws.extraParticipants=Array.isArray(ws.extraParticipants)?ws.extraParticipants:[];if(!ws.extraParticipants.includes(me.u))ws.extraParticipants.push(me.u);}catch(_e){}
    }else{
      let source=dept==='Manufacturing'?manufacturingTasks:dept==='Procurement'?procurementTasks:logisticsTasks;
      source=(source||[]).filter(row=>{
        const sameLink=(row?.linkedSalesGroupId||'')===key||(row?.linkedSalesTaskId||'')===task.id||(row?.linkedSalesTaskId||'')===key;
        return !(sameLink&&(!office||normOffice(row?.office)===office));
      });
      const prefix=dept==='Manufacturing'?'MFG':dept==='Procurement'?'PRC':'LOG';
      source.push({id:`${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,title:task.title,salesProjectId:task.projectId,linkedSalesTaskId:task.id,linkedSalesGroupId:key,assignedTo:me.u,createdBy:me.u,createdAt:typeof nowStamp==='function'?nowStamp():new Date().toISOString(),office:me.office,deadline:task.deadline,details:task.details,status:'Ongoing',projectConfirmed:true,handledPersonally:true});
      if(dept==='Manufacturing')manufacturingTasks=source;else if(dept==='Procurement')procurementTasks=source;else logisticsTasks=source;
    }
    try{
      if(typeof addCargoUpdate==='function')addCargoUpdate(task,{type:'managerHandling',stage:typeof taskCargoStatus==='function'?taskCargoStatus(task):(task.cargoStatus||''),handling:'Personally',manager:me.u,department:dept});
    }catch(_e){}
    const result=save();
    return result?.ok!==false;
  }

  const previousOpenTaskWorkspace=window.openTaskWorkspace||openTaskWorkspace;
  let bypassChoiceOnce=false;
  window.managerHandlePersonally=function(taskId,openTaskAfter=false){
    const task=resolveTask(taskId);if(!task||!isOperationalManager())return;
    const current=departmentAssignments(task);
    const execute=()=>{
      if(!replaceDepartmentAssignmentsWithManager(task)){try{showRequirementToast(L==='zh'?'无法保存，请重试。':'Could not save the assignment. Please try again.');}catch(_e){}return;}
      try{showSuccessToast(tr('personalHandlingSaved'));}catch(_e){}
      if(typeof refreshStrictTaskAttentionBadges==='function')refreshStrictTaskAttentionBadges();
      if(openTaskAfter){bypassChoiceOnce=true;previousOpenTaskWorkspace(task.id);}
      else if(typeof renderAdmin==='function')renderAdmin('ongoing',{preserveScroll:true,animate:false});
    };
    if(current.length&&!(current.length===1&&current[0]===me.u)){
      if(typeof openConfirm==='function')openConfirm(tr('replaceWorkerAssignment'),execute);else if(confirm(tr('replaceWorkerAssignment')))execute();
    }else execute();
  };
  window.managerManageWorkers=function(taskId){if(typeof openManagerTaskModalForTask==='function')openManagerTaskModalForTask(taskId);};
  window.openManagerHandlingChoice=function(taskId){const task=resolveTask(taskId);if(task)openChoiceModal(task,true);};

  window.openTaskWorkspace=openTaskWorkspace=function(taskId){
    const task=resolveTask(taskId);
    if(bypassChoiceOnce){bypassChoiceOnce=false;return previousOpenTaskWorkspace(taskId);}
    if(task&&needsHandlingChoice(task)){openChoiceModal(task,true);return;}
    return previousOpenTaskWorkspace(taskId);
  };

  function enhanceManagerTaskCards(){
    if(!isOperationalManager())return;
    document.querySelectorAll('.deptTaskCard').forEach(card=>{
      const raw=card.getAttribute('onclick')||'';const m=raw.match(/openTaskWorkspace\('([^']+)'\)/);if(!m)return;
      const task=resolveTask(m[1]);if(!task||taskIsCompletedForManager(task))return;
      const actions=card.querySelector('.deptTaskActions');if(!actions)return;
      let manage=actions.querySelector('button:not(.managerHandlePersonallyBtn)');
      const buttons=[...actions.querySelectorAll('button')];
      manage=buttons.find(b=>/openManagerTaskModalForTask/.test(b.getAttribute('onclick')||''))||null;
      if(manage){manage.setAttribute('onclick',`event.stopPropagation();managerManageWorkers('${task.id}')`);}
      if(!actions.querySelector('.managerHandlePersonallyBtn')){
        const btn=document.createElement('button');btn.type='button';btn.className='btn mini alt managerHandlePersonallyBtn';btn.setAttribute('onclick',`event.stopPropagation();managerHandlePersonally('${task.id}',true)`);actions.insertBefore(btn,actions.lastElementChild||null);
      }
      const personalBtn=actions.querySelector('.managerHandlePersonallyBtn');
      if(personalBtn){const personal=isPersonal(task);personalBtn.textContent=personal?`✓ ${tr('handlingPersonally')}`:tr('handlePersonally');personalBtn.classList.toggle('activePersonal',personal);}
      const workers=departmentAssignments(task);
      const workerRow=card.querySelector('.deptWorkerRow');
      if(workerRow&&isPersonal(task)&&!workerRow.querySelector('.managerHandlingStatus')){workerRow.innerHTML=`<span class="managerHandlingStatus">✓ ${escapeHtml(tr('handlingPersonally'))} · ${escapeHtml(me.u||'')}</span>`;}
    });
  }

  const prevRenderAdmin=window.renderAdmin||renderAdmin;
  window.renderAdmin=renderAdmin=function(){const result=prevRenderAdmin.apply(this,arguments);requestAnimationFrame(enhanceManagerTaskCards);return result;};
  document.addEventListener('click',e=>{if(e.target?.closest?.('#managerTaskSubmit,#confirmYes'))setTimeout(enhanceManagerTaskCards,100);},true);
  setTimeout(enhanceManagerTaskCards,0);
})();

;
/* cargoLinkProjectTeamOrgChartScript */
(function(){
  if(typeof T==='undefined')return;
  Object.assign(T.en,{
    projectTeamInCharge:'Project Team · Persons in Charge',
    projectTeamInChargeSub:'Department responsibility and assigned project personnel.',
    noManagerAvailable:'No manager available',
    handlingPersonallyTeam:'Handling personally',
    salesDepartmentLabel:'Sales',
    qaQcDepartmentLabel:'QA/QC'
  });
  Object.assign(T.zh,{
    projectTeamInCharge:'项目团队 · 负责人',
    projectTeamInChargeSub:'查看各部门项目负责人及已分配人员。',
    noManagerAvailable:'暂无经理',
    handlingPersonallyTeam:'经理亲自处理',
    salesDepartmentLabel:'销售',
    qaQcDepartmentLabel:'质量检验'
  });

  function teamKey(task){
    try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}
    catch(_e){return task?.groupId||task?.id||'';}
  }
  function teamRep(task){
    try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}
    catch(_e){return task;}
  }
  function teamOffice(v){
    try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}
    catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}
  }
  function userRec(username){return (typeof users!=='undefined'?users:[]).find(u=>u.u===username)||null;}
  function uniq(list){return [...new Set((list||[]).filter(Boolean))];}
  function groupEntries(task){const key=teamKey(task);return (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(x=>teamKey(x)===key);}
  function deptSource(dept){
    if(dept==='Manufacturing')return typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    if(dept==='Procurement')return typeof procurementTasks!=='undefined'?procurementTasks:[];
    if(dept==='Logistics')return typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    return [];
  }
  function rowsFor(task,dept){
    const key=teamKey(task),ids=new Set(groupEntries(task).map(x=>x.id));ids.add(task?.id);ids.add(key);
    return deptSource(dept).filter(row=>{
      const groupLink=row?.linkedSalesGroupId||'';const taskLink=row?.linkedSalesTaskId||'';
      return groupLink===key||ids.has(taskLink);
    });
  }
  function procurementRelevant(task){
    try{if(typeof s7MaterialRequestForTask==='function'&&s7MaterialRequestForTask(task))return true;}catch(_e){}
    try{const u=typeof currentProcurementUpdate==='function'?currentProcurementUpdate(task):{};if(u&&(u.orderId||u.purchaseOrderNumber||u.deliveryOrderName||u.goodsReceivedAt))return true;}catch(_e){}
    return rowsFor(task,'Procurement').length>0;
  }
  function qaAssigned(task){const r=teamRep(task);return uniq(r?.qaQcAssignees||[]);}
  function assignedNames(task,dept){
    if(dept==='Sales')return task?.createdBy?[task.createdBy]:[];
    if(dept==='Quality Assurance')return qaAssigned(task);
    return uniq(rowsFor(task,dept).map(row=>row.assignedTo));
  }
  function inferredOffice(task,dept){
    const group=groupEntries(task);
    if(dept==='Sales'){
      const creator=userRec(task?.createdBy);if(creator?.office)return creator.office;
    }
    if(dept==='Quality Assurance'){
      try{const q=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):{};if(q?.qaOffice)return q.qaOffice;}catch(_e){}
    }
    const rows=rowsFor(task,dept);if(rows.find(r=>r.office)?.office)return rows.find(r=>r.office).office;
    const deptEntry=group.find(entry=>entry.assignedDept===dept&&entry.assignedOffice);if(deptEntry?.assignedOffice)return deptEntry.assignedOffice;
    if(dept==='Procurement'){
      try{const req=typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null;if(req?.office)return req.office;}catch(_e){}
    }
    const targets=uniq([...(task?.targetOffices||[]),task?.assignedOffice,...group.map(x=>x.assignedOffice)]);
    return targets[0]||task?.office||'';
  }
  function managerNames(task,dept,office,assigned){
    const names=[];
    // A manager explicitly handling the task personally is the strongest signal.
    assigned.forEach(name=>{const u=userRec(name);if(u?.position==='Manager'&&u?.dept===dept)names.push(name);});
    // The manager who created the department assignment is the next-best project owner signal.
    rowsFor(task,dept).forEach(row=>{const u=userRec(row?.createdBy);if(u?.position==='Manager'&&u?.dept===dept)names.push(u.u);});
    // Manufacturing project groups may already carry the responsible manager directly.
    groupEntries(task).filter(entry=>entry.assignedDept===dept&&entry.assignedTo).forEach(entry=>{const u=userRec(entry.assignedTo);if(u?.position==='Manager'&&u?.dept===dept)names.push(u.u);});
    // Sales owner / manager.
    if(dept==='Sales'){
      const creator=userRec(task?.createdBy);if(creator?.position==='Manager'&&creator?.dept==='Sales')names.push(creator.u);
    }
    let result=uniq(names);
    if(!result.length){
      const officeKey=teamOffice(office);
      result=(typeof users!=='undefined'?users:[]).filter(u=>u.dept===dept&&u.position==='Manager'&&(!officeKey||teamOffice(u.office)===officeKey)).map(u=>u.u).sort();
      // Project cards should remain compact. Most offices have one manager; if there are several, show all actual office managers.
      result=uniq(result);
    }
    return result;
  }
  function splitAssigned(assigned){
    const supervisors=[],workers=[];
    assigned.forEach(name=>{
      const u=userRec(name);
      if(u?.position==='Manager')return;
      if(u?.position==='Supervisor')supervisors.push(name);else workers.push(name);
    });
    return {supervisors:uniq(supervisors),workers:uniq(workers)};
  }
  function personHTML(name){
    const u=userRec(name);const display=name||'-';
    return `<span class="projectTeamPerson" title="${escapeHtml(display)}"><span class="projectTeamInitial">${escapeHtml(String(display).slice(0,1).toUpperCase())}</span><span class="projectTeamPersonName">${escapeHtml(display)}</span></span>`;
  }
  function nodeHTML(role,names,cls=''){
    return `<div class="projectTeamNode ${cls}"><span class="projectTeamRole">${escapeHtml(role)}</span>${names.length?`<div class="projectTeamNames">${names.map(personHTML).join('')}</div>`:`<span class="projectTeamMissing">${escapeHtml(tr('noManagerAvailable'))}</span>`}</div>`;
  }
  function currentDept(stage){
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='Procurement')return 'Procurement';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'].includes(stage))return 'Logistics';
    return stage==='Inquiry'?'Sales':'';
  }
  function deptLabel(dept){
    if(dept==='Quality Assurance')return tr('qaQcDepartmentLabel');
    if(dept==='Sales')return tr('salesDepartmentLabel');
    try{return typeof displayDept==='function'?displayDept(dept):dept;}catch(_e){return dept;}
  }
  function departmentCard(task,dept){
    const office=inferredOffice(task,dept);const assigned=assignedNames(task,dept);const managers=managerNames(task,dept,office,assigned);const split=splitAssigned(assigned);
    const personal=assigned.some(name=>{const u=userRec(name);return u?.position==='Manager'&&managers.includes(name);});
    let hierarchy=nodeHTML(tr('manager'),managers,'managerNode');
    if(split.supervisors.length)hierarchy+=`<div class="projectTeamArrow">↓</div>${nodeHTML(tr('supervisor'),split.supervisors)}`;
    if(split.workers.length)hierarchy+=`<div class="projectTeamArrow">↓</div>${nodeHTML(tr('worker'),split.workers)}`;
    if(personal)hierarchy+=`<span class="projectTeamPersonal">✓ ${escapeHtml(tr('handlingPersonallyTeam'))}</span>`;
    let stage='';try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){stage=task?.cargoStatus||'Inquiry';}
    const active=currentDept(stage)===dept;
    return `<div class="projectTeamDept ${active?'current':''}"><div class="projectTeamDeptHead"><b>${escapeHtml(deptLabel(dept))}</b>${office?`<span class="projectTeamOffice">${escapeHtml(typeof displayOffice==='function'?displayOffice(office):office)}</span>`:''}</div><div class="projectTeamHierarchy">${hierarchy}</div></div>`;
  }
  function projectTeamHTML(task){
    if(!task)return '';
    const departments=['Sales','Manufacturing'];
    if(procurementRelevant(task))departments.push('Procurement');
    departments.push('Quality Assurance','Logistics');
    return `<section class="projectTeamSection"><div class="projectTeamSectionHead"><div><h4>${escapeHtml(tr('projectTeamInCharge'))}</h4><p>${escapeHtml(tr('projectTeamInChargeSub'))}</p></div></div><div class="projectTeamGrid">${departments.map(dept=>departmentCard(task,dept)).join('')}</div></section>`;
  }
  window.projectTeamResponsibilityHTML=projectTeamHTML;

  const baseRender=window.renderTaskKeyInfoModal||renderTaskKeyInfoModal;
  window.renderTaskKeyInfoModal=renderTaskKeyInfoModal=function(){
    const result=baseRender.apply(this,arguments);
    try{
      const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;const body=document.getElementById('keyInfoBody');
      if(task&&body&&!body.querySelector('.projectTeamSection'))body.insertAdjacentHTML('beforeend',projectTeamHTML(task));
    }catch(err){console.warn('Project team chart could not render',err);}
    return result;
  };
})();

;
/* cargoLinkPurchaseAndReceiptReliabilityV1 */
/* One-submit Manufacturing purchase requests and one-upload Procurement receipts.
   Only acknowledge success after persistence; keep the same submission IDs for retries;
   do not commit against stale request references after asynchronous file reads. */
(()=>{
  if(window.__cargoLinkPurchaseAndReceiptReliabilityV1)return;
  window.__cargoLinkPurchaseAndReceiptReliabilityV1=true;
  const inProgress=new Set();
  const deliveryFiles=new Map();
  const lastPurchase={signature:'',at:0,id:''};
  const zh=()=>typeof L!=='undefined'&&L==='zh';
  const text=(en,cn)=>zh()?cn:en;
  const warn=message=>typeof showRequirementToast==='function'?showRequirementToast(message):alert(message);
  const success=message=>typeof showSuccessToast==='function'?showSuccessToast(message):alert(message);
  const getStored=(key,defaultValue=[])=>{try{return JSON.parse(clStore.getItem(key)||'null')??defaultValue;}catch(_){return defaultValue;}};
  const storedRequest=id=>getStored('clMaterialRequests').find(r=>r&&r.id===id)||null;
  const actor=()=>me?.u||'System';
  const stamp=()=>typeof nowStamp==='function'?nowStamp():new Date().toISOString();
  const isTonnage=u=>typeof clQuantityIsTonnage==='function'?clQuantityIsTonnage(u):/^(?:mt|t|ton|tons|tonne|tonnes|tonnage)$/i.test(String(u||'').trim());
  const qty=(v,u)=>typeof clQuantityNormalise==='function'?clQuantityNormalise(v,u):Number(v);
  const pause=()=>{if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(60000);};
  const finish=()=>{
    try{if(typeof readPersistedState==='function')liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){ }
    if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(2500);
  };
  function busy(formOrId,on,label){
    const el=typeof formOrId==='string'?document.querySelector(formOrId):formOrId;
    if(!el)return;
    el.querySelectorAll('button[type="submit"],button[onclick*="procEasyMarkArrived"]').forEach(button=>{
      if(on){if(button.dataset.clReliablePreviousLabel===undefined)button.dataset.clReliablePreviousLabel=button.textContent;button.disabled=true;if(label)button.textContent=label;}
      else{button.disabled=false;if(button.dataset.clReliablePreviousLabel!==undefined){button.textContent=button.dataset.clReliablePreviousLabel;delete button.dataset.clReliablePreviousLabel;}}
    });
  }
  function verifyPurchase(id,groupId){
    const request=storedRequest(id);
    const groups=getStored('clSalesProjectTasks');
    return !!request&&request.status==='Submitted'&&request.groupId===groupId&&groups.some(task=>(task.groupId||task.id)===groupId&&Array.isArray(task.purchaseRequestIds)&&task.purchaseRequestIds.includes(id));
  }
  function ensureSnapshotAfterSave(){
    try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){ }
  }
  const originalSync=typeof handleLiveSync==='function'?handleLiveSync:null;
  if(originalSync){
    handleLiveSync=function(force=false){
      /* A local transaction must not load its own partially saved IndexedDB-ref state. */
      if(inProgress.size)return;
      return originalSync.apply(this,arguments);
    };
  }
  // The original form used to reset and show "Submitted" without checking the save result.
  s7v2SubmitPurchaseRequest=function(){
    if(inProgress.has('purchase'))return;
    const draft=typeof s7v2CollectPurchaseDraft==='function'?s7v2CollectPurchaseDraft():s7v2PurchaseDraft;
    const task=salesProjectTasks.find(t=>t.id===draft.taskId);
    if(!task||!(typeof s7v2CanSubmitPurchaseRequest==='function'&&s7v2CanSubmitPurchaseRequest())){
      warn(text('Select a Manufacturing project before submitting.','提交前请选择生产项目。'));return;
    }
    const items=[];
    for(const row of (draft.items||[])){
      const name=String(row.name||'').trim();const unit=String(row.unit||'pcs').trim()||'pcs';
      const raw=Number(row.quantity);
      if(!name&&!String(row.quantity||'').trim())continue;
      if(!name||!Number.isFinite(raw)||raw<=0||(!isTonnage(unit)&&!Number.isInteger(raw))){
        warn(text('Enter a valid item and quantity. Pieces must be whole numbers.','请输入有效的物料及数量，件数必须是整数。'));return;
      }
      const n=qty(raw,unit);
      items.push({name,unit,requestedQty:n,requiredQty:n});
    }
    if(!items.length){warn(typeof tr==='function'?tr('requirementsRequired'):'Enter at least one material.');return;}
    const group=typeof s7v2TaskKey==='function'?s7v2TaskKey(task):(task.groupId||task.id);
    const office=me?.office||task.assignedOffice;
    const signature=JSON.stringify([group,office,draft.requiredBy,draft.remarks,items]);
    const now=Date.now();
    if(signature===lastPurchase.signature&&now-lastPurchase.at<5000&&verifyPurchase(lastPurchase.id,group)){
      success(text('Purchase request already submitted successfully.','采购申请已成功提交。'));return;
    }
    inProgress.add('purchase');busy('#s7v2PurchaseRequestForm',true,text('Submitting…','正在提交…'));pause();
    try{
      const requestId=`PUR-REQ-${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
      items.forEach((item,i)=>{
        item.id=`REQ-ITEM-${Date.now()}-${i}-${Math.random().toString(36).slice(2,6)}`;
        const inventory=s7InventoryForOffice(office).find(stock=>String(stock.name||'').trim().toLowerCase()===item.name.toLowerCase());
        item.inventoryItemId=inventory?.id||'';
      });
      const time=stamp();
      const request={id:requestId,workflowVersion:2,isPurchaseRequest:true,groupId:group,projectId:task.projectId,
        office,requestedBy:actor(),requestedAt:time,submittedAt:time,submittedBy:actor(),
        requiredBy:draft.requiredBy||task.deadline||'',remarks:draft.remarks||'',status:'Submitted',urgent:true,items,
        procurementUpdate:{status:'Submitted',items:[]},receivedByManufacturing:false,receivedBy:'',receivedAt:''};
      s7MaterialRequests.push(request);
      salesProjectTasks.forEach(entry=>{
        if((typeof s7v2TaskKey==='function'?s7v2TaskKey(entry):entry.groupId||entry.id)!==group)return;
        entry.inventoryWorkflowEnabled=true;
        entry.purchaseRequestIds=[...new Set([...(Array.isArray(entry.purchaseRequestIds)?entry.purchaseRequestIds:[]),requestId])];
        entry.cargoUpdatedAt=time;
      });
      if(typeof s7ProjectUpdate==='function')s7ProjectUpdate(task,{type:'procurementRequested',requiredBy:request.requiredBy,
        items:items.map(item=>({name:item.name,requiredQty:item.requestedQty,shortageQty:item.requestedQty}))});
      const result=save();
      if(result?.ok===false||!verifyPurchase(requestId,group)){
        /* Do not reset the form: the user can retry without retyping. */
        if(typeof applyAppState==='function'&&typeof readPersistedState==='function')applyAppState(readPersistedState());
        warn(text('The purchase request was not saved. Please check your connection and try again.','采购申请未成功保存，请检查网络连接后重试。'));
        return;
      }
      lastPurchase.signature=signature;lastPurchase.at=Date.now();lastPurchase.id=requestId;
      ensureSnapshotAfterSave();
      s7v2PurchaseDraft={taskId:'',requiredBy:'',remarks:'',items:[{name:'',quantity:'',unit:'pcs'}]};
      if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
      success(text('Purchase request submitted successfully.','采购申请已成功提交。'));
    }catch(error){
      console.error('CargoLink purchase request submission failed:',error);
      warn(text('Purchase request could not be completed. Your entries have been kept; please retry.','采购申请未完成，已保留填写内容，请重试。'));
    }finally{inProgress.delete('purchase');busy('#s7v2PurchaseRequestForm',false);finish();}
  };

  // Capture the selected DO before an async file operation or a popup refresh can clear it.
  if(typeof procEasyOpen==='function'){
    const priorOpen=procEasyOpen;
    window.procEasyOpen=function(id,mode){
      const r=priorOpen.apply(this,arguments);
      if(mode==='arrival'){
        const input=document.querySelector('#procEasyDoFile');
        if(input){
          input.addEventListener('change',()=>{
            const file=input.files?.[0];
            if(file)deliveryFiles.set(id,{file,name:file.name});
          });
          const old=deliveryFiles.get(id);
          if(old?.name&&!input.files?.length){
            const label=document.querySelector('#procEasyDoFileName');
            if(label)label.textContent=old.name;
          }
        }
      }
      return r;
    };
  }
  function verifyReceipt(id,request){
    const saved=storedRequest(id);if(!saved||saved.status!=='Received'||!saved.inventoryPostedAt||!saved.procurementUpdate?.doDocumentName)return false;
    const inventory=getStored('clInventoryItems');
    const savedMovements=getStored('clInventoryMovements');
    for(const item of (saved.items||[])){
      const quantity=Number(item.receivedQty||0);
      if(quantity<=0)continue;
      if(!inventory.some(stock=>stock.id===item.inventoryItemId))return false;
      if(!savedMovements.some(move=>String(move.itemId||move.inventoryItemId||'')===String(item.inventoryItemId)&&
          String(move.remarks||'').includes(String(saved.projectId||'')))){
        // Earlier versions may record movement under a different field name.
        if(!savedMovements.some(move=>String(move.remarks||'').includes(String(saved.procurementUpdate?.orderId||saved.id))))return false;
      }
    }
    return true;
  }
  async function getDeliveryData(id,previous){
    const liveFile=document.querySelector('#procEasyDoFile')?.files?.[0]||null;
    if(liveFile)deliveryFiles.set(id,{file:liveFile,name:liveFile.name});
    const cached=deliveryFiles.get(id);
    if(!cached?.file)return {name:previous.doDocumentName||'',dataUrl:previous.doDocumentDataUrl||''};
    if(cached.dataUrl)return {name:cached.name,dataUrl:cached.dataUrl};
    const data=await readFileAsDataUrl(cached.file);
    cached.dataUrl=data;
    return {name:cached.name,dataUrl:data};
  }
  function gatherDeliveredItems(request){
    const rows=[...document.querySelectorAll('.procEasyQtyRow')];
    const source=Array.isArray(request.items)?request.items:[];
    if(!rows.length)return source.map(item=>({itemId:item.id,deliveredQty:qty(item.requestedQty??item.requiredQty??0,item.unit||'pcs')}));
    const items=[];
    for(const row of rows){
      const item=source.find(entry=>String(entry.id)===String(row.dataset.itemId));
      const input=row.querySelector('.procEasyArrivalQty');
      const unit=item?.unit||input?.dataset?.unit||'pcs';
      const raw=Number(input?.value);
      if(!Number.isFinite(raw)||raw<=0||(!isTonnage(unit)&&!Number.isInteger(raw))){
        if(input)input.focus();
        warn(text('Enter a valid delivered quantity. Pieces must be whole numbers.','请输入有效到货数量，件数必须是整数。'));
        return null;
      }
      items.push({itemId:row.dataset.itemId,deliveredQty:qty(raw,unit)});
    }
    return items;
  }
  function findStock(request,item){
    return (typeof s7InventoryItem==='function'?s7InventoryItem(item.inventoryItemId):null)||
      s7InventoryForOffice(request.office).find(stock=>String(stock.name||'').trim().toLowerCase()===String(item.name||'').trim().toLowerCase())||null;
  }
  function applyReceipt(request,update,time,by){
    request.procurementUpdate={...update,status:'Received',updatedAt:time,updatedBy:by};
    request.status='Received';request.urgent=false;
    request.arrivedAt=request.arrivedAt||time;request.arrivedBy=request.arrivedBy||by;
    request.receivedAt=time;request.receivedBy=by;request.receivedByProcurement=true;request.receivedByManufacturing=true;
    if(!request.inventoryPostedAt&&!request.inventoryPreviouslyUpdated){
      const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(request):null;
      for(const item of request.items||[]){
        const entry=update.items.find(row=>String(row.itemId)===String(item.id));
        const quantity=qty(entry?.deliveredQty??item.requestedQty??0,item.unit||'pcs');
        if(!(quantity>0))continue;
        let stock=findStock(request,item);
        if(!stock){
          stock={id:`INV-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
            code:typeof s7v2AutoInventoryCode==='function'?s7v2AutoInventoryCode(request.office):`INV-${Date.now()}`,
            name:item.name,unit:item.unit||'pcs',office:request.office,totalStock:0,reservedStock:0,reorderLevel:0,createdAt:time,createdBy:by};
          s7InventoryItems.push(stock);
        }
        stock.totalStock=qty(Number(stock.totalStock||0)+quantity,stock.unit||item.unit||'pcs');
        stock.updatedAt=time;stock.updatedBy=by;
        item.inventoryItemId=stock.id;item.receivedQty=quantity;
        if(typeof s7AddMovement==='function')s7AddMovement(stock,{type:typeof tr==='function'?tr('purchaseReceipt'):'Procurement Receipt',totalDelta:quantity,
          task,remarks:`${request.projectId||'-'} · ${update.orderId||request.id}`,by});
      }
      request.inventoryPostedAt=time;request.inventoryPostedBy=by;
    }
    salesProjectTasks.forEach(entry=>{
      const group=typeof s7v2TaskKey==='function'?s7v2TaskKey(entry):(entry.groupId||entry.id);
      if(group!==request.groupId)return;
      entry.procurementUpdate={...(entry.procurementUpdate||{}),...request.procurementUpdate,
        itemsReceivedByManufacturing:true,itemsReceivedBy:by,itemsReceivedAt:time,
        goodsReceiptConfirmedByProcurement:true,goodsReceiptConfirmedBy:by,goodsReceiptConfirmedAt:time,purchaseRequestId:request.id};
      entry.cargoUpdatedAt=time;
    });
    procurementTasks.forEach(entry=>{
      if((entry.linkedSalesGroupId||entry.linkedSalesTaskId)===request.groupId&&s7Office(entry.office)===s7Office(request.office))entry.status='Completed';
    });
    calItems=calItems.filter(item=>!(item.source==='procurementDelivery'&&item.purchaseRequestId===request.id));
  }
  window.procEasyMarkArrived=async function(id){
    const lock=`receipt:${id}`;
    if(inProgress.has(lock))return;
    let current=typeof s7v2RequestById==='function'?s7v2RequestById(id):null;
    if(!current)return;
    if(current.status==='Received'){
      if(typeof procEasyClose==='function')procEasyClose();
      try{procEasyTab='history';}catch(_){ }
      if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
      return;
    }
    if(typeof s7v2CanProcessRequest==='function'&&!s7v2CanProcessRequest(current))return;
    if(!['Ordered','InTransit'].includes(String(current.status||'')))return;
    if(!current.procurementUpdate?.orderId||!current.procurementUpdate?.eta||(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!current.procurementUpdate?.poDocumentDataUrl)){
      warn(text('Save the Purchase Order first.','请先保存采购订单。'));return;
    }
    const receivedItems=gatherDeliveredItems(current);if(!receivedItems)return;
    inProgress.add(lock);pause();busy('#procEasyModalBody',true,text('Confirming receipt…','正在确认收货…'));
    try{
      const delivery=await getDeliveryData(id,current.procurementUpdate||{});
      if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!delivery.dataUrl){warn(text('Please upload the Delivery Order.','请先上传送货单。'));return;}
      /* The async read may let IndexedDB hydration replace live arrays.
         Never commit to an obsolete request object. */
      current=s7v2RequestById(id);
      if(!current){warn(text('The purchase request is no longer available.','采购申请已不存在。'));return;}
      if(current.status==='Received'&&verifyReceipt(id,current)){
        if(typeof procEasyClose==='function')procEasyClose();
        try{procEasyTab='history';}catch(_){ }
        if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
        deliveryFiles.delete(id);return;
      }
      const prev=current.procurementUpdate||{};
      const when=stamp(),by=actor();
      const updated={...prev,doDocumentName:delivery.name,doDocumentDataUrl:delivery.dataUrl,
        items:receivedItems,status:'Received',updatedAt:when,updatedBy:by};
      applyReceipt(current,updated,when,by);
      if(typeof s7v2SyncRequestFile==='function')s7v2SyncRequestFile(current,updated.doDocumentName,updated.doDocumentDataUrl,'Delivery Order','deliveryOrderDocument');
      const task=typeof s7v2ProjectForRequest==='function'?s7v2ProjectForRequest(current):null;
      if(task&&typeof s7v2SyncProcurementCalendar==='function')s7v2SyncProcurementCalendar(current,task);
      if(task&&typeof s7ProjectUpdate==='function'&&!current.receiptProjectUpdateLoggedAt){
        s7ProjectUpdate(task,{type:'procurementItemsReceived',stage:'Manufacturing',deliveryDate:updated.eta||updated.deliveryDate||'',
          procurementItems:(current.items||[]).map(item=>({name:item.name,quantity:item.receivedQty||item.requestedQty})),receivedByDepartment:'Procurement'});
        current.receiptProjectUpdateLoggedAt=when;
      }
      const result=save();
      if(result?.ok===false||!verifyReceipt(id,current)){
        /* Keep the file in the in-memory draft so the user need not upload it again. */
        if(typeof applyAppState==='function'&&typeof readPersistedState==='function')applyAppState(readPersistedState());
        warn(text('Goods receipt could not be verified as saved. The selected DO is retained; please try again.','无法确认收货资料已保存，送货单已保留，请重试。'));
        return;
      }
      ensureSnapshotAfterSave();deliveryFiles.delete(id);
      if(typeof procEasyClose==='function')procEasyClose();
      try{procEasyTab='history';}catch(_){ }
      if(typeof renderAdmin==='function')renderAdmin('inventory',{preserveScroll:false,animate:false});
      success(text('Goods received. Inventory updated successfully.','货物已收货，库存已成功更新。'));
    }catch(error){
      console.error('CargoLink reliable goods receipt failed:',error);
      warn(text('Goods receipt could not be completed. The selected DO is kept for retry.','收货未完成，已保留送货单供重试。'));
    }finally{inProgress.delete(lock);busy('#procEasyModalBody',false);finish();}
  };
})();

;
/* cargoLinkQaQcReinspectionV2 */
/* CargoLink QA/QC iterative inspection + Manufacturing rework, 2026-10-12 */
(function(){
  'use strict';
  if(window.__clQaReinspectionV2)return;
  window.__clQaReinspectionV2=true;

  Object.assign(T.en,{
    qaRound:'Inspection Round',qaFirstRound:'QAQC',qaQcPassedButton:'✓ Passed · Hand Over to Logistics',
    qaQcRejectedButton:'✕ Rejected · Return to Manufacturing',qaQcFailureReason:'Mandatory Rejection Remark / Defects Found',
    qaQcFailureReasonHelp:'Required when rejecting: describe the defects and what Manufacturing must rectify.',
    qaQcFailureReasonRequired:'QA/QC rejection remark is required. Describe the defects before rejecting this inspection.',
    qaQcFailureRemarkNotice:'Required if QA/QC fails. Manufacturing can read this remark, and it will be included in the inspection history and PDF report.',
    qaQcRejectedConfirm:'Reject this inspection and return the project to Manufacturing for rework?',
    qaQcRejectedSuccess:'QA/QC rejected. Manufacturing has been notified to rework and provide a new ETA.',
    qaQcReworkTitle:'Manufacturing Rework Required',qaQcReworkNote:'QA/QC found defects. Record a new completion ETA, rectify the items, and then return the project for another inspection.',
    qaQcNewEta:'New Manufacturing Completion ETA',qaQcReworkRemarks:'Rework / Correction Notes',
    qaQcSaveEta:'Save New ETA',qaQcReturnToInspection:'Rework Completed · Return to QA/QC',
    qaQcReworkEtaRequired:'Enter and save a new Manufacturing completion ETA before completing rework.',
    qaQcReworkEtaSaved:'Rework completion ETA saved and calendar updated.',
    qaQcReworkReturned:'Rework completed. QA/QC has been notified to arrange another inspection.',
    qaQcReworkConfirm:'Confirm that rework is completed and hand the project back to QA/QC for inspection?',
    qaQcReworkAlert:'QA/QC Rejected · Manufacturing Rework Required',
    qaQcReworkEtaNotification:'Manufacturing Rework ETA Updated',
    qaQcInspectionHistory:'Previous Inspection Results',qaQcRoundEvidence:'Inspection files and reports for this round',
    qaQcInspectionResult:'Inspection Result',qaQcNewQaFolder:'New QA/QC Inspection Folder',
    qaQcReworkDue:'Rework Completion ETA',qaQcReworkForRound:'Rework for Inspection',
    qaQcEvidenceSaveFailed:'The inspection files could not be saved. Please retry.',
    qaQcCannotFinish:'Set the inspection date and upload at least one inspection file and one report for this round. Files may be of any type.'
  });
  Object.assign(T.zh,{
    qaRound:'检验轮次',qaFirstRound:'QAQC',qaQcPassedButton:'✓ 检验通过 · 移交物流',
    qaQcRejectedButton:'✕ 检验不合格 · 退回生产',qaQcFailureReason:'不合格备注（必填）／缺陷描述',
    qaQcFailureReasonHelp:'检验不合格时必须填写备注，说明生产部门需要整改的问题。',qaQcFailureReasonRequired:'QAQC 检验不合格时必须填写备注及缺陷原因，才能退回生产。',
    qaQcFailureRemarkNotice:'若检验不合格，必须填写拒绝备注。生产部门可查看，且备注会保留在历次检验记录及 PDF 报告中。',
    qaQcRejectedConfirm:'确认检验不合格，将项目退回生产部门整改并重新安排检验？',
    qaQcRejectedSuccess:'QA/QC 检验不合格。已通知生产部门整改并提交新的预计完成日期。',
    qaQcReworkTitle:'生产返工任务',qaQcReworkNote:'QA/QC 发现问题。请提供新的生产完成日期，整改完成后重新提交检验。',
    qaQcNewEta:'新的生产预计完成日期',qaQcReworkRemarks:'返工／整改说明',
    qaQcSaveEta:'保存新完成日期',qaQcReturnToInspection:'返工完成 · 重新提交QA/QC',
    qaQcReworkEtaRequired:'请先填写并保存新的生产完成日期。',
    qaQcReworkEtaSaved:'返工预计完成日期已保存，并已更新日历。',
    qaQcReworkReturned:'返工完成，已通知 QA/QC 安排重新检验。',
    qaQcReworkConfirm:'确认返工完成，将项目重新移交 QA/QC 检验？',
    qaQcReworkAlert:'QA/QC 不合格 · 需要生产返工',
    qaQcReworkEtaNotification:'生产返工预计完成日期已更新',
    qaQcInspectionHistory:'历次检验记录',qaQcRoundEvidence:'本轮检验文件及报告',
    qaQcInspectionResult:'检验结果',qaQcNewQaFolder:'新的质检文件夹',
    qaQcReworkDue:'返工预计完成日期',qaQcReworkForRound:'返工对应检验',
    qaQcEvidenceSaveFailed:'检验文件未能保存，请重试。',
    qaQcCannotFinish:'请填写检验日期并上传至少一份检验文件和一份报告，支持所有文件类型。'
  });
  Object.assign(T.en,{qaChooseFiles:'Choose Files',qaNoneSelected:'No files selected',qaFilesSelected:'files selected',qaEvidenceComplete:'Evidence uploaded successfully',qaAddMoreFiles:'Add More Files',qaHideUpload:'Hide Upload Form'});
  Object.assign(T.zh,{qaChooseFiles:'选择文件',qaNoneSelected:'未选择文件',qaFilesSelected:'个文件已选择',qaEvidenceComplete:'检验文件上传成功',qaAddMoreFiles:'添加更多文件',qaHideUpload:'收起上传表单'});
  Object.assign(T.en,{
    qaInspectionSaved:'Inspection Schedule Saved',qaEditInspectionTime:'Edit Inspection Time',
    qaInspectionTime:'Inspection Time',qaInspectionTimeOptional:'Optional – select a time if known',
    qaSaveInspectionChanges:'Save Inspection Changes',qaCancelScheduleEdit:'Cancel',
    qaScheduledAt:'Saved By',qaUnspecifiedInspectionTime:'Not specified',
    qaInspectionUpdated:'Inspection date/time updated successfully.'
  });
  Object.assign(T.zh,{
    qaInspectionSaved:'检验时间已保存',qaEditInspectionTime:'编辑检验时间',
    qaInspectionTime:'检验时间',qaInspectionTimeOptional:'可选：如已确定，请选择具体时间',
    qaSaveInspectionChanges:'保存检验时间修改',qaCancelScheduleEdit:'取消',
    qaScheduledAt:'保存人',qaUnspecifiedInspectionTime:'未指定',
    qaInspectionUpdated:'检验日期／时间已更新。'
  });
  const gkey=t=>typeof taskGroupKey==='function'?taskGroupKey(t):(t?.groupId||t?.id||'');
  const getTask=id=>salesProjectTasks.find(t=>String(t.id)===String(id));
  const rep=t=>typeof representativeTask==='function'?representativeTask(t):t;
  const qa=t=>typeof currentQaQcUpdate==='function'?(currentQaQcUpdate(t)||{}):(rep(t)?.qaQcUpdate||{});
  const currentRound=t=>Math.max(1,Math.floor(Number(qa(t).attempt)||1));
  function folderLabel(n){const suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th');return n===1?'QAQC':`${n}${suffix} QAQC`;}
  function folder(t,n){return ensureWorkspaceFolder(getTaskWorkspace(gkey(t)),folderLabel(n));}
  function qaOffice(t){return qa(t).qaOffice||(salesProjectTasks.find(x=>gkey(x)===gkey(t)&&x.assignedDept==='Manufacturing')?.assignedOffice)||t.assignedOffice||me?.office||'';}
  function group(t){return salesProjectTasks.filter(x=>gkey(x)===gkey(t));}
  function stage(t,s){group(t).forEach(x=>{x.cargoStatus=s;x.cargoUpdatedAt=nowStamp();});}
  function updateQa(t,patch){const updated={...qa(t),...patch};group(t).forEach(x=>{x.qaQcUpdate={...updated};x.cargoUpdatedAt=nowStamp();});return updated;}
  function roundFiles(t,n=currentRound(t)){
    const u=qa(t);const ws=getTaskWorkspace(gkey(t));
    const ids=new Set((n===currentRound(t)?[...(u.photoFileIds||[]),...(u.reportFileIds||[])]:[]).map(String));
    return (ws.files||[]).filter(f=>f.itemType==='file'&&['qaQcPhoto','qaQcReport'].includes(f.sourceTag)&&(
      Number(f.qaQcRound||1)===n&&(f.qaQcRound!==undefined||n===1)
      ||ids.has(String(f.id))
    ));
  }
  function roundCount(t,n=currentRound(t)){
    const rows=roundFiles(t,n);return {photos:rows.filter(f=>f.sourceTag==='qaQcPhoto').length,reports:rows.filter(f=>f.sourceTag==='qaQcReport').length};
  }
  function log(t,type,patch={}){
    const a={id:`QA-ROUND-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,type,time:nowStamp(),by:me?.u||'System',stage:taskCargoStatus(t),round:currentRound(t),...patch};
    cargoUpdateStore(gkey(t)).push(a);
    if(typeof recordRecentActivity==='function')recordRecentActivity(t,a);
  }
  function calendarRemove(t,sources){const key=gkey(t);const sourceSet=new Set(sources);calItems=calItems.filter(x=>!(x.projectGroupId===key&&sourceSet.has(x.source)));}
  function audience(t){const office=typeof officeBase==='function'?officeBase(qaOffice(t)):qaOffice(t);return users.filter(u=>['Manufacturing','Quality Assurance'].includes(u.dept)&&(typeof officeBase==='function'?officeBase(u.office):u.office)===office);}
  function addDate(t,date,source,title,owners){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return;
    const people=owners||audience(t);for(const u of people){calItems.push({title:`${t.projectId||'-'} · ${title}`,date,time:'',location:qaOffice(t),person:'',reminder:'',remarks:t.title||'',owner:u.u,source,projectGroupId:gkey(t)});}
  }
  function reworkEtaCalendar(t,eta){calendarRemove(t,['qaReworkEta','qaManufacturingEta']);addDate(t,eta,'qaReworkEta',tr('qaQcReworkDue'));}
  const info=(t,notes)=>{const u=qa(t);return `<div class="qaRoundInfo">${escapeHtml(tr('qaRound'))} <strong>${currentRound(t)}</strong> · ${escapeHtml(folderLabel(currentRound(t)))}${notes?' · '+escapeHtml(notes):''}${u.rejectionReason?`<div class="qaReworkDefect"><b>${escapeHtml(tr('qaQcFailureReason'))}:</b> ${escapeHtml(u.rejectionReason)}</div>`:''}</div>`;};
  function historyHTML(t){const hist=Array.isArray(qa(t).inspectionHistory)?qa(t).inspectionHistory:[];if(!hist.length)return '';
    return `<div class="workUpdateCard qaHistoryCard"><h4>${escapeHtml(tr('qaQcInspectionHistory'))}</h4>${hist.map(h=>`<div class="qaHistoryRow"><b>${escapeHtml(folderLabel(Number(h.attempt)||1))} — ${escapeHtml(h.result==='Passed'?(L==='zh'?'通过':'Passed'):(L==='zh'?'不合格':'Rejected'))}</b><small>${escapeHtml(h.inspectionDate||'')}${h.inspectionTime?' · '+escapeHtml(h.inspectionTime):''} · ${escapeHtml(h.decidedBy||'')}</small>${h.rejectionReason?`<p><b>${escapeHtml(tr('qaQcFailureReason'))}:</b> ${escapeHtml(h.rejectionReason)}</p>`:''}<small>📎 ${Number(h.photoCount)||0} · 📄 ${Number(h.reportCount)||0}</small></div>`).join('')}</div>`;
  }
  // Show the filename(s) on a centered, styled label while retaining the native
  // file picker, keyboard access, multiple selection and all MIME types.
  function evidencePicker(id,title){
    return `<div class="group full"><label for="${id}">${title} *</label><div class="qaEvidencePicker"><input id="${id}" class="qaEvidenceNativeInput" type="file" multiple onchange="qaEvidenceFileSelection(this)" aria-describedby="${id}Chosen"><label class="qaEvidenceChooseRow" for="${id}"><span class="qaEvidenceChooseBtn">${tr('qaChooseFiles')}</span><span class="qaEvidenceFilename" id="${id}Chosen">${tr('qaNoneSelected')}</span></label></div></div>`;
  }
  window.qaEvidenceFileSelection=function(input){
    const label=document.getElementById(input.id+'Chosen');if(!label)return;
    const files=Array.from(input.files||[]);
    label.textContent=files.length===0?tr('qaNoneSelected'):files.length<=2?files.map(f=>f.name).join(' · '):`${files.length} ${tr('qaFilesSelected')}`;
  };
  window.qaEvidenceToggleForm=function(button){
    const form=document.getElementById('qaEvidenceForm');if(!form)return;
    const show=form.classList.contains('hide');form.classList.toggle('hide',!show);
    button.setAttribute('aria-expanded',String(show));button.textContent=show?tr('qaHideUpload'):tr('qaAddMoreFiles');
    if(show){const first=form.querySelector('input[type="file"]');first?.focus();}
  };
  function evidenceHTML(t){const evidence=roundFiles(t);return `<div class="qaCurrentEvidence">${evidence.length?evidence.map(f=>`<div class="qaEvidenceItem">${f.sourceTag==='qaQcPhoto'?'📎':'📄'} ${escapeHtml(f.name)} · ${escapeHtml(f.by||'-')}</div>`).join(''):`<div class="qaEvidenceItem">${escapeHtml(tr('noData'))}</div>`}</div>`;}
  function qaForm(t){const u=qa(t),counts=roundCount(t),canEdit=(isQualityUser()||isAdminUser())&&taskCargoStatus(t)==='QA/QC';
    const readonly=!canEdit||u.status==='Completed';
    const header=`<div class="workspaceSummarySide multiCards"><div class="workUpdateCard"><h4>🧪 ${tr('qaQcStage')} · ${escapeHtml(folderLabel(currentRound(t)))}</h4>${info(t)}<div class="requirementMetrics"><span>${tr('qaQcManufacturingEta')}: ${escapeHtml(u.manufacturingEta||'-')}</span><span>${tr('qaQcInspectionDate')}: ${escapeHtml(u.inspectionDate||'-')}</span>${u.inspectionTime?`<span>${tr('qaInspectionTime')}: ${escapeHtml(u.inspectionTime)}</span>`:''}<span>📎 ${counts.photos} · 📄 ${counts.reports}</span></div></div>`;
    if(readonly)return header+historyHTML(t)+'</div>';
    return `${header}<div class="workUpdateCard qaScheduleCard">
      ${u.inspectionDate?`<div id="qaSavedSchedule" class="qaSavedSchedule"><div class="qaSavedScheduleHead"><span class="qaSavedScheduleCheck" aria-hidden="true">✓</span><h4>${tr('qaInspectionSaved')}</h4></div><div class="qaSavedScheduleData"><div><small>${tr('qaQcInspectionDate')}</small><b>${escapeHtml(u.inspectionDate)}</b></div><div><small>${tr('qaInspectionTime')}</small><b>${escapeHtml(u.inspectionTime||tr('qaUnspecifiedInspectionTime'))}</b></div><div><small>${tr('qaQcInspectionLocation')}</small><b>China</b></div></div>${u.remarks?`<p class="qaSavedScheduleRemarks">${escapeHtml(u.remarks)}</p>`:''}<button type="button" class="btn mini qaScheduleEditButton" onclick="qaQcToggleInspectionEdit(true)" aria-controls="qaScheduleForm" aria-expanded="false">✎ ${tr('qaEditInspectionTime')}</button></div>`:`<h4>${tr('qaQcScheduleInspection')}</h4>`}
      <form id="qaScheduleForm" class="workUpdateForm qaScheduleEditForm${u.inspectionDate?' hide':''}">
        <div class="group"><label for="qaInspectionDate">${tr('qaQcInspectionDate')} *</label><input id="qaInspectionDate" type="date" value="${escapeHtml(u.inspectionDate||'')}" required></div>
        <div class="group"><label for="qaInspectionTime">${tr('qaInspectionTime')}</label><input id="qaInspectionTime" type="time" value="${escapeHtml(u.inspectionTime||'')}" aria-label="${escapeHtml(tr('qaInspectionTime'))}"><small class="qaScheduleTimeHint">${tr('qaInspectionTimeOptional')}</small></div>
        <div class="group full"><label for="qaInspectionLocation">${tr('qaQcInspectionLocation')} *</label><input id="qaInspectionLocation" value="China" readonly aria-readonly="true" title="Inspection location is fixed to China" required></div>
        <div class="group full"><label for="qaInspectionRemarks">${tr('qaQcRemarks')}</label><textarea id="qaInspectionRemarks">${escapeHtml(u.remarks||'')}</textarea></div>
        <button class="btn full" type="submit">${u.inspectionDate?tr('qaSaveInspectionChanges'):tr('qaQcScheduleInspection')}</button>
        ${u.inspectionDate?`<button type="button" class="btn alt full qaScheduleCancelButton" onclick="qaQcToggleInspectionEdit(false)">${tr('qaCancelScheduleEdit')}</button>`:''}
      </form></div>`+
      (u.inspectionDate?`<div class="workUpdateCard qaEvidenceCard"><h4>${tr('qaQcRoundEvidence')}</h4><p>${tr('qaQcEvidenceSub')}</p>
      ${counts.photos>0&&counts.reports>0?`<div class="qaEvidenceUploaded"><span class="qaEvidenceUploadedMessage">✓ ${tr('qaEvidenceComplete')}</span><button type="button" class="btn mini qaEvidenceMoreBtn" onclick="qaEvidenceToggleForm(this)" aria-expanded="false">${tr('qaAddMoreFiles')}</button></div>`:''}
      <form id="qaEvidenceForm" class="workUpdateForm qaEvidenceUploadForm${counts.photos>0&&counts.reports>0?' hide':''}">
        ${evidencePicker('qaPhotoFiles',tr('qaQcPhotos'))}
        ${evidencePicker('qaReportFiles',tr('qaQcReports'))}
        <button class="btn full" type="submit">${tr('qaQcUploadEvidence')}</button>
      </form>${evidenceHTML(t)}</div><div class="workUpdateCard"><h4>${tr('qaQcInspectionResult')}</h4><div class="group full qaRejectionRemarkGroup"><label for="qaRejectReason">${tr('qaQcFailureReason')} <span class="qaRejectRequired">*</span></label><textarea id="qaRejectReason" rows="3" aria-describedby="qaRejectReasonHelp" oninput="this.removeAttribute('aria-invalid');this.classList.remove('qaRejectInvalid');document.getElementById('qaRejectReasonError')?.classList.add('hide')" placeholder="${escapeHtml(tr('qaQcFailureReasonHelp'))}"></textarea><small class="qaRejectHint" id="qaRejectReasonHelp">${tr('qaQcFailureRemarkNotice')}</small><p class="qaRejectError hide" id="qaRejectReasonError" role="alert">${tr('qaQcFailureReasonRequired')}</p></div><div class="qaDecisionButtons"><button type="button" class="btn qaPassBtn" onclick="qaQcRecordDecision('${escapeHtml(t.id)}','Passed')">${tr('qaQcPassedButton')}</button><button type="button" class="btn qaRejectBtn" onclick="qaQcRecordDecision('${escapeHtml(t.id)}','Rejected')">${tr('qaQcRejectedButton')}</button></div></div>`:'')+historyHTML(t)+'</div>';
  }
  window.qaQcToggleInspectionEdit=function(open){
    const saved=document.getElementById('qaSavedSchedule'),form=document.getElementById('qaScheduleForm');
    if(!saved||!form)return;
    saved.classList.toggle('hide',!!open);
    form.classList.toggle('hide',!open);
    const button=saved.querySelector('.qaScheduleEditButton');
    if(button)button.setAttribute('aria-expanded',String(!!open));
    if(open){document.getElementById('qaInspectionDate')?.focus();}
    else{form.reset();} // Restore the saved date, time and remarks, discarding unsaved edits.
  };
  function manufacturingForm(t){const u=qa(t);return `<div class="workspaceSummarySide multiCards"><div class="workUpdateCard qaReworkCard"><h4>🔧 ${tr('qaQcReworkTitle')}</h4>${info(t)}<p>${tr('qaQcReworkNote')}</p><form id="qaReworkForm" class="workUpdateForm"><div class="group"><label>${tr('qaQcNewEta')} *</label><input id="qaReworkEta" type="date" value="${escapeHtml(u.reworkEta||'')}" required></div><div class="group full"><label>${tr('qaQcReworkRemarks')}</label><textarea id="qaReworkNote">${escapeHtml(u.reworkRemarks||'')}</textarea></div><button type="submit" class="btn full">${tr('qaQcSaveEta')}</button></form>${u.reworkEta?`<div class="qaReworkEtaSaved">📅 ${tr('qaQcReworkDue')}: <b>${escapeHtml(u.reworkEta)}</b></div>`:''}<button type="button" class="btn full qaReworkDone" onclick="qaQcFinishRework('${escapeHtml(t.id)}')">${tr('qaQcReturnToInspection')}</button></div>${historyHTML(t)}</div>`;}

  // QA/QC must be able to inspect only once the project is in its department.
  const prevSummary=taskWorkspaceSummarySideHTML;
  taskWorkspaceSummarySideHTML=function(t){
    const u=qa(t),st=taskCargoStatus(t);
    if(st==='Manufacturing'&&['Rework Required','Rework Scheduled'].includes(u.status)&&(isManufacturingUser()||isAdminUser())){
      if(isManufacturingUser()&&!canAccessSalesTask(t))return prevSummary.call(this,t);
      return manufacturingForm(t);
    }
    if((isQualityUser()||isAdminUser())&&(st==='QA/QC'||(u.status&&st!=='Manufacturing'))){
      // Preserve the existing rule requiring QA/QC managers to assign workers / handle personally first.
      const earlier=prevSummary.call(this,t);
      if(st==='QA/QC'&&typeof isQaManager==='function'&&isQaManager()&&earlier?.includes('openManagerTaskModalForTask'))return earlier;
      return qaForm(t);
    }
    return prevSummary.call(this,t);
  };

  window.qaQcRecordDecision=function(taskId,result){
    const t=getTask(taskId);if(!t||taskCargoStatus(t)!=='QA/QC'||!(isQualityUser()||isAdminUser()))return;
    const u=qa(t),c=roundCount(t),n=currentRound(t);
    if(!u.inspectionDate){showRequirementToast(tr('qaQcNeedSchedule'));return;}
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&(c.photos<1||c.reports<1)){showRequirementToast(tr('qaQcCannotFinish'));return;}
    const reason=$('#qaRejectReason')?.value.trim()||'';
    if(result==='Rejected'&&!reason){const box=$('#qaRejectReason');box?.setAttribute('aria-invalid','true');box?.classList.add('qaRejectInvalid');$('#qaRejectReasonError')?.classList.remove('hide');showRequirementToast(tr('qaQcFailureReasonRequired'));box?.focus();return;}
    const apply=()=>{
      if(taskCargoStatus(t)!=='QA/QC'||currentRound(t)!==n)return;
      const stamp=nowStamp(),snapshot={attempt:n,result,inspectionDate:u.inspectionDate,inspectionTime:u.inspectionTime||'',inspectionLocation:'China',remarks:u.remarks||'',manufacturingEta:u.manufacturingEta||'',photoFileIds:[...new Set(roundFiles(t,n).filter(f=>f.sourceTag==='qaQcPhoto').map(f=>f.id))],reportFileIds:[...new Set(roundFiles(t,n).filter(f=>f.sourceTag==='qaQcReport').map(f=>f.id))],photoCount:c.photos,reportCount:c.reports,decidedAt:stamp,decidedBy:me?.u||'',rejectionReason:result==='Rejected'?reason:''};
      const history=[...(Array.isArray(u.inspectionHistory)?u.inspectionHistory:[]),snapshot];
      calendarRemove(t,['qaInspection','qaManufacturingEta']);
      if(result==='Rejected'){
        updateQa(t,{inspectionHistory:history,attempt:n+1,status:'Rework Required',rejectionReason:reason,rejectedAt:stamp,rejectedBy:me?.u||'',reworkRequestedAt:stamp,reworkEta:'',reworkRemarks:'',inspectionDate:'',inspectionTime:'',inspectionLocation:'China',remarks:'',photoFileIds:[],photoNames:[],reportFileIds:[],reportNames:[],completedAt:'',completedBy:''});
        stage(t,'Manufacturing');folder(t,n+1);
        if(typeof manufacturingTasks!=='undefined')manufacturingTasks.forEach(x=>{if((x.linkedSalesGroupId||x.linkedSalesTaskId)===gkey(t))x.status='Ongoing';});
        addDate(t,snapshot.inspectionDate,`qaRejected-${n}`,L==='zh'?`第${n}次检验不合格`:`QA/QC Round ${n} Rejected`);
        log(t,'qaQcRejected',{round:n,fromStage:'QA/QC',toStage:'Manufacturing',inspectionDate:snapshot.inspectionDate,inspectionTime:snapshot.inspectionTime,rejectionReason:reason,photoCount:c.photos,reportCount:c.reports,folderName:folderLabel(n+1)});
      }else{
        updateQa(t,{inspectionHistory:history,status:'Completed',completedAt:stamp,completedBy:me?.u||'',handoverAt:stamp,handoverTo:'Logistics',rejectionReason:'',reworkRequestedAt:''});
        stage(t,'Vessel and Container Booking');
        log(t,'qaQcPassed',{round:n,fromStage:'QA/QC',toStage:'Vessel and Container Booking',inspectionDate:snapshot.inspectionDate,inspectionTime:snapshot.inspectionTime,photoCount:c.photos,reportCount:c.reports});
      }
      const resultSave=save();
      if(resultSave?.ok===false){showRequirementToast(L==='zh'?'无法保存质检结果，请重试。':'Inspection decision could not be saved. Please retry.');return;}
      showSuccessToast(result==='Rejected'?tr('qaQcRejectedSuccess'):tr('qaQcHandoverDone'));
      renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    };
    const prompt=result==='Rejected'?tr('qaQcRejectedConfirm'):tr('qaQcCompleteConfirm');
    if(typeof openConfirm==='function')openConfirm(prompt,apply);else if(confirm(prompt))apply();
  };
  window.qaCompleteInspection=function(taskId){window.qaQcRecordDecision(taskId,'Passed');};
  window.qaUploadEvidence=async function(taskId){
    const t=getTask(taskId);if(!t||taskCargoStatus(t)!=='QA/QC'||!(isQualityUser()||isAdminUser()))return;
    const pictures=[...($('#qaPhotoFiles')?.files||[])],reports=[...($('#qaReportFiles')?.files||[])];
    if(!pictures.length&&!reports.length){showRequirementToast(`${tr('qaQcNeedPhoto')} / ${tr('qaQcNeedReport')}`);return;}
    if(typeof armFilePickerSyncPause==='function')armFilePickerSyncPause(30000);
    const ws=getTaskWorkspace(gkey(t)),added=[],n=currentRound(t);
    try{
      const f=folder(t,n);
      for(const [files,tag,kind] of [[pictures,'qaQcPhoto','QA/QC Inspection File'],[reports,'qaQcReport','QA/QC Inspection Report']]){
        for(const file of files){const dataUrl=await readFileAsDataUrl(file);const record={id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,9)}`,name:file.name,itemType:'file',parentId:f.id,by:me?.u||'QA/QC',time:nowStamp(),kind,dataUrl,text:'',sourceTag:tag,qaQcRound:n};ws.files.push(record);added.push(record);}
      }
      const previous=qa(t);const photos=added.filter(r=>r.sourceTag==='qaQcPhoto'),files=added.filter(r=>r.sourceTag==='qaQcReport');
      updateQa(t,{photoFileIds:[...(previous.photoFileIds||[]),...photos.map(r=>r.id)],photoNames:[...(previous.photoNames||[]),...photos.map(r=>r.name)],reportFileIds:[...(previous.reportFileIds||[]),...files.map(r=>r.id)],reportNames:[...(previous.reportNames||[]),...files.map(r=>r.name)],evidenceUpdatedAt:nowStamp(),evidenceUpdatedBy:me?.u||''});
      const counts=roundCount(t);log(t,'qaQcEvidence',{round:n,inspectionDate:previous.inspectionDate,photoCount:counts.photos,reportCount:counts.reports});
      const saved=save();if(saved?.ok===false)throw saved.error||new Error('Unable to save inspection documents');
      showSuccessToast(tr('qaQcEvidenceSaved'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    }catch(error){console.error('QA/QC evidence save failed',error);const addedIds=new Set(added.map(r=>r.id));ws.files=ws.files.filter(f=>!addedIds.has(f.id));showRequirementToast(tr('qaQcEvidenceSaveFailed'));}
    finally{if(typeof releaseFilePickerSyncPause==='function')releaseFilePickerSyncPause(1200);}
  };

  function canManufacture(t){return t&&taskCargoStatus(t)==='Manufacturing'&&['Rework Required','Rework Scheduled'].includes(qa(t).status)&&(isManufacturingUser()&&canAccessSalesTask(t));}
  window.qaQcSaveReworkEta=function(taskId){
    const t=getTask(taskId);if(!canManufacture(t))return;
    const eta=$('#qaReworkEta')?.value||'',remarks=$('#qaReworkNote')?.value.trim()||'';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(eta)){showRequirementToast(tr('qaQcReworkEtaRequired'));return;}
    updateQa(t,{status:'Rework Scheduled',reworkEta:eta,reworkRemarks:remarks,reworkEtaUpdatedAt:nowStamp(),reworkEtaUpdatedBy:me?.u||''});
    reworkEtaCalendar(t,eta);
    log(t,'qaQcReworkEta',{round:currentRound(t),eta,remarks,manufacturingEta:eta});
    const saved=save();if(saved?.ok===false){showRequirementToast(L==='zh'?'保存失败，请重试。':'Unable to save the revised ETA. Please retry.');return;}
    showSuccessToast(tr('qaQcReworkEtaSaved'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  window.qaQcFinishRework=function(taskId){
    const t=getTask(taskId);if(!canManufacture(t))return;
    const u=qa(t),date=$('#qaReworkEta')?.value||u.reworkEta||'';
    if(!u.reworkEta||date!==u.reworkEta){showRequirementToast(tr('qaQcReworkEtaRequired'));return;}
    const apply=()=>{
      const stamp=nowStamp();updateQa(t,{status:'Awaiting Scheduling',manufacturingEta:u.reworkEta,manufacturingCompletedAt:stamp,manufacturingCompletedBy:me?.u||'',reworkCompletedAt:stamp,reworkCompletedBy:me?.u||'',rejectionReason:'',readyAt:stamp,inspectionDate:'',inspectionTime:'',inspectionLocation:'China',remarks:'',photoFileIds:[],photoNames:[],reportFileIds:[],reportNames:[]});
      stage(t,'QA/QC');calendarRemove(t,['qaReworkEta','qaManufacturingEta']);addDate(t,u.reworkEta,'qaManufacturingEta',tr('qaQcEtaCalendar'),audience(t).filter(p=>p.dept==='Quality Assurance'));
      folder(t,currentRound(t));log(t,'qaQcReworkCompleted',{round:currentRound(t),fromStage:'Manufacturing',toStage:'QA/QC',eta:u.reworkEta});
      const saved=save();if(saved?.ok===false){showRequirementToast(L==='zh'?'保存失败，请重试。':'Unable to return the project to QA/QC. Please retry.');return;}
      showSuccessToast(tr('qaQcReworkReturned'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    };
    if(typeof openConfirm==='function')openConfirm(tr('qaQcReworkConfirm'),apply);else if(confirm(tr('qaQcReworkConfirm')))apply();
  };

  const prevBind=bindTaskWorkspaceForms;
  bindTaskWorkspaceForms=function(){const result=prevBind.apply(this,arguments);const t=currentTaskRoom();const form=$('#qaReworkForm');if(form&&t){form.onsubmit=e=>{e.preventDefault();window.qaQcSaveReworkEta(t.id);};}return result;};

  const priorNotifications=systemNotifications;
  systemNotifications=function(){const notifications=priorNotifications.apply(this,arguments);if(!isManufacturingUser()&&!isQualityUser())return notifications;
    const office=typeof officeBase==='function'?officeBase(me?.office):me?.office;const seen=new Set();
    salesProjectTasks.forEach(t=>{const key=gkey(t);if(seen.has(key))return;seen.add(key);const u=qa(t),projectOffice=typeof officeBase==='function'?officeBase(qaOffice(t)):qaOffice(t);if(projectOffice!==office)return;
      if(isManufacturingUser()&&taskCargoStatus(t)==='Manufacturing'&&['Rework Required','Rework Scheduled'].includes(u.status)){
        notifications.unshift({icon:'🔧',title:`${t.projectId||'-'} · ${tr('qaQcReworkAlert')}`,meta:u.reworkEta?`${tr('qaQcReworkDue')}: ${u.reworkEta}`:tr('qaQcReworkEtaRequired'),_dismissKey:`qaRework|${key}|${u.rejectedAt}`,clearable:true});
      }
      if(isQualityUser()&&u.reworkEta&&['Rework Scheduled','Awaiting Scheduling','Scheduled'].includes(u.status)&&u.reworkEtaUpdatedAt){
        notifications.unshift({icon:'📅',title:`${t.projectId||'-'} · ${tr('qaQcReworkEtaNotification')}`,meta:`${tr('qaQcNewEta')}: ${u.reworkEta}`,_dismissKey:`qaReworkEta|${key}|${u.reworkEtaUpdatedAt}`,clearable:true});
      }
    });return notifications;
  };

  // Customer-facing milestone reflects the new rework ETA without exposing inspection defect details.
  if(typeof clientNextMilestone==='function'){
    const previousClientMilestone=clientNextMilestone;
    clientNextMilestone=function(t){const u=qa(t);if(taskCargoStatus(t)==='Manufacturing'&&['Rework Required','Rework Scheduled'].includes(u.status))return {label:tr('qaQcReworkDue'),date:u.reworkEta||''};return previousClientMilestone.apply(this,arguments);};
  }

  const prevCargoTitle=cargoUpdateTitle;
  cargoUpdateTitle=function(item){const names={qaQcRejected:L==='zh'?'检验不合格 · 退回生产':'QA/QC rejected · Returned for rework',qaQcPassed:L==='zh'?'检验通过 · 移交物流':'QA/QC passed · Handed to Logistics',qaQcReworkEta:L==='zh'?'生产返工预计完成日期':'Manufacturing revised rework ETA',qaQcReworkCompleted:L==='zh'?'生产返工完成 · 重新检验':'Rework completed · Returned to QA/QC'};return names[item?.type]||prevCargoTitle.call(this,item);};
  const prevCargoMeta=cargoUpdateMeta;
  cargoUpdateMeta=function(e){if(['qaQcRejected','qaQcPassed','qaQcReworkEta','qaQcReworkCompleted'].includes(e?.type)){
    const rows=[`${tr('updatedBy')}: ${e.by||'-'} · ${e.time||'-'}`,`${tr('qaRound')}: ${e.round||'-'}`];
    if(e.fromStage)rows.push(`${L==='zh'?'原阶段':'From'}: ${e.fromStage}`);
    if(e.toStage)rows.push(`${L==='zh'?'新阶段':'To'}: ${e.toStage}`);
    if(e.inspectionDate)rows.push(`${tr('qaQcInspectionDate')}: ${e.inspectionDate}${e.inspectionTime?' '+e.inspectionTime:''}`);
    if(e.eta)rows.push(`${tr('qaQcNewEta')}: ${e.eta}`);
    if(e.rejectionReason)rows.push(`${tr('qaQcFailureReason')}: ${e.rejectionReason}`);
    if(e.remarks)rows.push(`${tr('qaQcReworkRemarks')}: ${e.remarks}`);
    if(e.folderName)rows.push(`${tr('qaQcNewQaFolder')}: ${e.folderName}`);
    if(e.photoCount!==undefined)rows.push(`${tr('qaQcPhotosCount')}: ${e.photoCount}`);
    if(e.reportCount!==undefined)rows.push(`${tr('qaQcReportsCount')}: ${e.reportCount}`);
    return rows.map(escapeHtml).join('<br>');
  }return prevCargoMeta.call(this,e);};
})();

;
/* cargoLinkClonedTabLogoutSync */
(function(){
  if(window.__cargoLinkClonedTabSyncReady)return;
  window.__cargoLinkClonedTabSyncReady=true;
  const applyRemoteLogout=signal=>{
    if(!signal||signal.type!=='logout'||!signal.username||signal.sourceId===liveSyncId)return;
    if(sessionState?.username===signal.username && Number(signal.at||0)>=Number(sessionState.loggedInAt||0)){
      logoutToLogin(false);
    }else if(typeof syncCargoLinkTabTitle==='function'){
      syncCargoLinkTabTitle();
    }
  };
  try{
    if('BroadcastChannel' in window){
      window.cargoLinkAuthChannel=new BroadcastChannel('cargo-link-auth-sync-cloud');
      window.cargoLinkAuthChannel.onmessage=event=>applyRemoteLogout(event.data);
    }
  }catch(_error){}
  window.addEventListener('cargo-cloud-compat',event=>{
    if(event.key==='clV2LogoutSignal'&&event.newValue){
      try{applyRemoteLogout(JSON.parse(event.newValue));}catch(_error){}
    }
  });
  window.addEventListener('pageshow',()=>{
    if(sessionState&&cargoLinkSessionRevoked(sessionState))logoutToLogin(false);
    else syncCargoLinkTabTitle();
  });
  window.addEventListener('focus',()=>{
    if(sessionState&&cargoLinkSessionRevoked(sessionState))logoutToLogin(false);
    else syncCargoLinkTabTitle();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){
      if(sessionState&&cargoLinkSessionRevoked(sessionState))logoutToLogin(false);
      else syncCargoLinkTabTitle();
    }
  });
  syncCargoLinkTabTitle();
})();

;
/* cargoLinkFullTitleGuard */
// Safari and duplicated tabs: protect the title against any other script assigning just CNM/CNQAQC.
(function(){
  const titleNode=document.head.querySelector('title');
  if(!titleNode||!('MutationObserver' in window))return;
  const titleGuard=new MutationObserver(()=>{
    if(typeof expectedCargoLinkTabTitle==='function' && document.title!==expectedCargoLinkTabTitle()){
      syncCargoLinkTabTitle();
    }
  });
  titleGuard.observe(titleNode,{childList:true,characterData:true,subtree:true});
  window.addEventListener('pageshow',()=>syncCargoLinkTabTitle());
  syncCargoLinkTabTitle();
})();

;
/* cargoLinkSupervisorHierarchyScript */
(function(){
  if(window.__cargoLinkSupervisorHierarchyReady)return;
  window.__cargoLinkSupervisorHierarchyReady=true;
  if(typeof T==='undefined')return;

  Object.assign(T.en,{
    assignSupervisor:'Assign Supervisor',editSupervisor:'Edit Supervisor',assignedSupervisor:'Assigned Supervisor',noSupervisorAssigned:'No supervisor assigned',
    supervisorOnlyAssignment:'Managers assign department work to Supervisors. Supervisors then assign Workers.',
    supervisorTaskAssigned:'Supervisor Assignment Required',supervisorMustAssignWorker:'Worker Assignment Required',
    assignWorkerFromSupervisor:'Assign Worker',editWorkerAssignment:'Edit Worker Assignment',assignedWorkersBySupervisor:'Assigned Workers',
    supervisorAssignmentSub:'Choose the Worker(s) who will carry out this department task.',
    supervisorOversightOnly:'Supervisor role: assign and oversee Workers. Once assigned, both the Supervisor and assigned Worker can update this department task.',
    workerAssignmentSaved:'Worker assignment saved.',noWorkersAvailable:'No Worker accounts are available in your department and office.',
    supervisorPendingNotification:'task(s) are waiting for you to assign a Worker',pendingAssignmentNote:'tasks awaiting Supervisor assignment',
    workerRequiredBeforeExecution:'Assign at least one Worker so the Worker can also update this task. The Supervisor may begin making updates immediately.',
    managerToSupervisorFlow:'Manager → Supervisor → Worker',
    workerExecutionOnly:'This work action is available to the assigned Supervisor and assigned Worker.',
    supervisorPersonalSaved:'You are now handling this task personally. A Worker is no longer required.',
    supervisorReplaceWorkers:'This will remove the current Worker assignment and make you personally responsible for this task. Continue?',
    supervisorPersonalSub:'Handle this task yourself without assigning a Worker. You can still assign a Worker later if needed.',
    supervisorPersonalLog:'Supervisor handling personally'
  });
  Object.assign(T.zh,{
    assignSupervisor:'分配主管',editSupervisor:'编辑主管',assignedSupervisor:'已分配主管',noSupervisorAssigned:'尚未分配主管',
    supervisorOnlyAssignment:'经理先把部门工作分配给主管，再由主管分配给员工。',
    supervisorTaskAssigned:'需要分配主管',supervisorMustAssignWorker:'需要分配员工',
    assignWorkerFromSupervisor:'分配员工',editWorkerAssignment:'编辑员工分配',assignedWorkersBySupervisor:'已分配员工',
    supervisorAssignmentSub:'选择实际执行本部门任务的员工。',
    supervisorOversightOnly:'主管负责分配及监督员工。分配后，主管和已分配员工都可以更新此部门任务。',
    workerAssignmentSaved:'员工分配已保存。',noWorkersAvailable:'你的部门和办公室没有可用的员工账号。',
    supervisorPendingNotification:'个任务正在等待你分配员工',pendingAssignmentNote:'个任务等待分配主管',
    workerRequiredBeforeExecution:'请至少分配一名员工，让员工也能更新此任务。主管被分配后可立即开始更新。',
    managerToSupervisorFlow:'经理 → 主管 → 员工',
    workerExecutionOnly:'此工作操作开放给已分配的主管和已分配员工。',
    supervisorPersonalSaved:'你现在将亲自处理此任务，不再需要分配员工。',
    supervisorReplaceWorkers:'此操作会移除当前员工分配，并由你亲自负责此任务。是否继续？',
    supervisorPersonalSub:'你可以不分配员工，直接亲自处理此任务。如有需要，之后仍可再分配员工。',
    supervisorPersonalLog:'主管亲自处理'
  });

  const operationalDepts=['Manufacturing','Procurement','Quality Assurance','Logistics'];
  const normalizeDept=d=>String(d||'').trim();
  const officeKey=v=>{try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const groupKey=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const groupEntries=task=>{const key=groupKey(task);return (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(x=>groupKey(x)===key);};
  const userByName=name=>(typeof users!=='undefined'?users:[]).find(u=>u.u===name)||null;
  const uniq=list=>[...new Set((list||[]).filter(Boolean))];
  const isSupervisor=()=>!!me&&me.position==='Supervisor'&&operationalDepts.includes(normalizeDept(me.dept));
  const isWorker=()=>!!me&&me.position==='Worker'&&operationalDepts.includes(normalizeDept(me.dept));
  const isOperationalManager=()=>!!me&&me.position==='Manager'&&operationalDepts.includes(normalizeDept(me.dept));
  const currentDept=()=>normalizeDept(me?.dept);
  function sourceForDept(dept){
    if(dept==='Manufacturing')return typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    if(dept==='Procurement')return typeof procurementTasks!=='undefined'?procurementTasks:[];
    if(dept==='Logistics')return typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    return [];
  }
  function linkedRows(task,dept=currentDept()){
    if(!task||dept==='Quality Assurance')return [];
    const key=groupKey(task),ids=new Set(groupEntries(task).map(x=>x.id).filter(Boolean));ids.add(task.id);ids.add(key);
    const mine=officeKey(me?.office);
    return sourceForDept(dept).filter(row=>{
      const linked=(row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||'');
      const officeOk=!mine||officeKey(row?.office)===mine;
      return linked&&officeOk;
    });
  }
  function supervisorForTask(task,dept=currentDept()){
    if(!task||!dept)return '';
    if(dept==='Quality Assurance'){
      const rep=typeof representativeTask==='function'?(representativeTask(task)||task):task;
      if(rep?.qaQcSupervisor)return rep.qaQcSupervisor;
      return (rep?.qaQcAssignees||[]).find(name=>userByName(name)?.position==='Supervisor')||'';
    }
    const rows=linkedRows(task,dept);
    const explicit=rows.find(r=>r.supervisorAssignedTo)?.supervisorAssignedTo;
    if(explicit)return explicit;
    return rows.map(r=>r.assignedTo).find(name=>userByName(name)?.position==='Supervisor')||'';
  }
  function workersForTask(task,dept=currentDept()){
    if(!task||!dept)return [];
    if(dept==='Quality Assurance'){
      const rep=typeof representativeTask==='function'?(representativeTask(task)||task):task;
      if(Array.isArray(rep?.qaQcWorkers))return uniq(rep.qaQcWorkers);
      return uniq((rep?.qaQcAssignees||[]).filter(name=>userByName(name)?.position==='Worker'));
    }
    const rows=linkedRows(task,dept);
    return uniq(rows.flatMap(r=>Array.isArray(r.workerAssignees)?r.workerAssignees:[]));
  }
  function supervisorHandlesPersonally(task,dept=currentDept()){
    if(!task||!dept)return false;
    const supervisor=supervisorForTask(task,dept);
    if(!supervisor)return false;
    if(dept==='Quality Assurance'){
      const rep=typeof representativeTask==='function'?(representativeTask(task)||task):task;
      return !!rep?.qaQcSupervisorHandlingPersonally && (rep?.qaQcSupervisor===supervisor||(rep?.qaQcAssignees||[]).includes(supervisor));
    }
    return linkedRows(task,dept).some(row=>!!row.supervisorHandlingPersonally&&(row.supervisorAssignedTo===supervisor||row.assignedTo===supervisor));
  }
  function userAssignedToTask(task,username=me?.u,dept=currentDept()){
    if(!task||!username||!dept)return false;
    if(dept==='Quality Assurance'){
      const rep=typeof representativeTask==='function'?(representativeTask(task)||task):task;
      return supervisorForTask(rep,dept)===username||workersForTask(rep,dept).includes(username)||(rep?.qaQcAssignees||[]).includes(username);
    }
    return linkedRows(task,dept).some(row=>row.assignedTo===username||row.supervisorAssignedTo===username||(Array.isArray(row.workerAssignees)&&row.workerAssignees.includes(username)));
  }
  function supervisorOwnsTask(task){return isSupervisor()&&supervisorForTask(task,currentDept())===me.u;}
  function stageDepartment(task){
    let stage='';try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'');}catch(_e){stage=task?.cargoStatus||'';}
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='Procurement')return 'Procurement';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage))return 'Logistics';
    return '';
  }
  function taskMatchesOffice(task){
    const mine=officeKey(me?.office);if(!mine)return true;
    const values=[];[task,...groupEntries(task)].forEach(row=>{if(!row)return;if(row.assignedOffice)values.push(row.assignedOffice);if(row.office)values.push(row.office);if(Array.isArray(row.targetOffices))values.push(...row.targetOffices);});
    return !values.length||values.some(v=>officeKey(v)===mine);
  }
  function resolveTask(id){
    const all=typeof salesProjectTasks!=='undefined'?salesProjectTasks:[];
    return all.find(t=>t.id===id)||all.find(t=>groupKey(t)===id)||null;
  }

  // Managers may select Supervisors only. The existing assignment save logic remains intact.
  if(typeof currentManagerAssignableUsers==='function'){
    const previousAssignable=currentManagerAssignableUsers;
    currentManagerAssignableUsers=function(){return (previousAssignable.apply(this,arguments)||[]).filter(u=>u.position==='Supervisor');};
  }
  if(typeof renderManagerTaskAssignees==='function'){
    renderManagerTaskAssignees=function(){
      const assignees=typeof currentManagerAssignableUsers==='function'?currentManagerAssignableUsers():[];
      const salesTaskId=document.getElementById('managerTaskSalesJob')?.value||'';
      const existing=new Set((typeof linkedDepartmentTasksForSalesTask==='function'?linkedDepartmentTasksForSalesTask(salesTaskId):[]).map(t=>t.assignedTo));
      const list=document.getElementById('managerTaskAssignList');if(!list)return;
      list.innerHTML=assignees.length?assignees.map((u,index)=>`<label class="managerOption"><input type="radio" name="managerSupervisorChoice" value="${escapeHtml(u.u)}" ${existing.has(u.u)||(!existing.size&&index===0)?'checked':''}><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(tr('supervisor'))} · ${escapeHtml(typeof displayOffice==='function'?displayOffice(u.office):u.office)}</small></span></label>`).join(''):`<p class="muted">${escapeHtml(tr('noAssignableUsers'))}</p>`;
      if(!list.nextElementSibling?.classList?.contains('managerSupervisorOnlyHint'))list.insertAdjacentHTML('afterend',`<div class="managerSupervisorOnlyHint">${escapeHtml(tr('supervisorOnlyAssignment'))}</div>`);
    };
  }
  if(typeof openManagerTaskModal==='function'){
    const previousOpenManagerTaskModal=openManagerTaskModal;
    openManagerTaskModal=function(){const result=previousOpenManagerTaskModal.apply(this,arguments);const title=document.querySelector('#managerTaskModal [data-k="addNewTask"]');if(title)title.textContent=tr('assignSupervisor');const btn=document.getElementById('managerTaskSubmit');if(btn)btn.textContent=tr('assignSupervisor');return result;};
  }

  // Keep QA/QC delegation metadata clean when a Manager changes the Supervisor, and log
  // Manager → Supervisor handovers for the project report/update history.
  const hierarchyManagerForm=document.getElementById('managerTaskForm');
  if(hierarchyManagerForm){
    hierarchyManagerForm.addEventListener('submit',function(){
      if(!isOperationalManager())return;
      const taskId=document.getElementById('managerTaskSalesJob')?.value||'';
      const supervisor=document.querySelector('#managerTaskAssignList input:checked')?.value||'';
      const task=resolveTask(taskId);if(!task||!supervisor)return;
      const dept=currentDept(),key=groupKey(task);
      if(dept==='Quality Assurance'){
        (salesProjectTasks||[]).forEach(entry=>{if(groupKey(entry)!==key)return;entry.qaQcSupervisor=supervisor;entry.qaQcWorkers=[];entry.qaQcWorkerAssignedAt='';entry.qaQcWorkerAssignedBy='';entry.qaQcSupervisorHandlingPersonally=false;entry.qaQcSupervisorHandlingPersonallyAt='';entry.qaQcSupervisorHandlingPersonallyBy='';});
      }
      setTimeout(()=>{
        if(dept!=='Quality Assurance')linkedRows(task,dept).filter(row=>row.assignedTo===supervisor).forEach(row=>{row.supervisorAssignedTo=supervisor;row.workerAssignees=[];row.supervisorHandlingPersonally=false;row.supervisorHandlingPersonallyAt='';row.supervisorHandlingPersonallyBy='';});
        try{if(typeof addCargoUpdate==='function')addCargoUpdate(task,{type:'managerSupervisorAssignment',stage:typeof taskCargoStatus==='function'?taskCargoStatus(task):task.cargoStatus||'',manager:me?.u||'',supervisor,department:dept});}catch(_e){}
        try{if(typeof save==='function')save();}catch(_e){}
      },0);
    },true);
  }

  function ensureSupervisorModal(){
    let modal=document.getElementById('supervisorWorkerModal');if(modal)return modal;
    modal=document.createElement('div');modal.id='supervisorWorkerModal';modal.className='modal';
    modal.innerHTML=`<div class="modalCard"><div class="modalTop"><div><h3 id="supervisorWorkerTitle">${escapeHtml(tr('assignWorkerFromSupervisor'))}</h3><p class="muted" id="supervisorWorkerSub">${escapeHtml(tr('supervisorAssignmentSub'))}</p></div><button class="close" type="button" onclick="closeSupervisorWorkerModal()">×</button></div><div id="supervisorAssignmentSummary" class="supervisorAssignmentSummary"></div><form id="supervisorWorkerForm"><div id="supervisorWorkerList" class="supervisorWorkerList"></div><div id="supervisorWorkerMsg" class="msg"></div><div class="confirmActions"><button class="btn alt" type="button" onclick="closeSupervisorWorkerModal()">${escapeHtml(tr('cancelEdit'))}</button><button class="btn" id="supervisorWorkerSave" type="submit">${escapeHtml(tr('assignWorkerFromSupervisor'))}</button></div></form></div>`;
    document.body.appendChild(modal);
    document.getElementById('supervisorWorkerForm').onsubmit=e=>{e.preventDefault();saveSupervisorWorkerAssignment();};
    return modal;
  }
  let supervisorAssignmentTaskId='';
  function availableWorkers(){return (typeof users!=='undefined'?users:[]).filter(u=>u.dept===currentDept()&&officeKey(u.office)===officeKey(me?.office)&&u.position==='Worker'&&u.u!==me.u);}
  window.openSupervisorWorkerModal=function(taskId){
    const task=resolveTask(taskId);if(!task||!supervisorOwnsTask(task))return;
    const modal=ensureSupervisorModal();supervisorAssignmentTaskId=task.id;
    const existing=new Set(workersForTask(task,currentDept()));const workers=availableWorkers();
    document.getElementById('supervisorWorkerTitle').textContent=existing.size?tr('editWorkerAssignment'):tr('assignWorkerFromSupervisor');
    document.getElementById('supervisorWorkerSub').textContent=tr('supervisorAssignmentSub');
    document.getElementById('supervisorAssignmentSummary').innerHTML=`<b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${escapeHtml(tr('managerToSupervisorFlow'))}<br>${escapeHtml(tr('supervisorOversightOnly'))}</small>`;
    const list=document.getElementById('supervisorWorkerList');
    list.innerHTML=workers.length?workers.map(u=>`<label class="supervisorWorkerOption"><input type="checkbox" value="${escapeHtml(u.u)}" ${existing.has(u.u)?'checked':''}><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(typeof displayUserMeta==='function'?displayUserMeta(u):`${u.dept} · ${u.office}`)}</small></span></label>`).join(''):`<p class="muted">${escapeHtml(tr('noWorkersAvailable'))}</p>`;
    const saveBtn=document.getElementById('supervisorWorkerSave');saveBtn.disabled=!workers.length;saveBtn.textContent=existing.size?tr('editWorkerAssignment'):tr('assignWorkerFromSupervisor');
    const msg=document.getElementById('supervisorWorkerMsg');if(msg)msg.style.display='none';
    modal.classList.add('show');
  };
  window.closeSupervisorWorkerModal=function(){document.getElementById('supervisorWorkerModal')?.classList.remove('show');supervisorAssignmentTaskId='';};
  window.saveSupervisorWorkerAssignment=function(){
    const task=resolveTask(supervisorAssignmentTaskId);if(!task||!supervisorOwnsTask(task))return;
    const selected=[...document.querySelectorAll('#supervisorWorkerList input:checked')].map(x=>x.value);
    if(!selected.length){const msg=document.getElementById('supervisorWorkerMsg');if(typeof showMsg==='function'&&msg)showMsg(msg,tr('selectAtLeastOneStaff'));else if(typeof showRequirementToast==='function')showRequirementToast(tr('selectAtLeastOneStaff'));return;}
    const dept=currentDept(),key=groupKey(task),stamp=typeof nowStamp==='function'?nowStamp():new Date().toISOString();
    if(dept==='Quality Assurance'){
      (salesProjectTasks||[]).forEach(entry=>{if(groupKey(entry)!==key)return;entry.qaQcSupervisor=me.u;entry.qaQcWorkers=[...selected];entry.qaQcAssignees=uniq([me.u,...selected]);entry.qaQcWorkerAssignedAt=stamp;entry.qaQcWorkerAssignedBy=me.u;entry.qaQcSupervisorHandlingPersonally=false;entry.qaQcSupervisorHandlingPersonallyAt='';entry.qaQcSupervisorHandlingPersonallyBy='';});
    }else{
      const rows=linkedRows(task,dept).filter(row=>row.assignedTo===me.u||row.supervisorAssignedTo===me.u);
      rows.forEach(row=>{row.supervisorAssignedTo=me.u;row.workerAssignees=[...selected];row.workerAssignedAt=stamp;row.workerAssignedBy=me.u;row.assignmentTier='SupervisorToWorker';row.supervisorHandlingPersonally=false;row.supervisorHandlingPersonallyAt='';row.supervisorHandlingPersonallyBy='';});
      if(!rows.length){if(typeof showRequirementToast==='function')showRequirementToast(tr('supervisorTaskAssigned'));return;}
    }
    try{const ws=typeof getTaskWorkspace==='function'?getTaskWorkspace(key):null;if(ws){ws.extraParticipants=Array.isArray(ws.extraParticipants)?ws.extraParticipants:[];selected.forEach(name=>{if(!ws.extraParticipants.includes(name))ws.extraParticipants.push(name);});}}catch(_e){}
    try{if(typeof addCargoUpdate==='function')addCargoUpdate(task,{type:'supervisorWorkerAssignment',stage:typeof taskCargoStatus==='function'?taskCargoStatus(task):task.cargoStatus||'',supervisor:me.u,workers:[...selected],department:dept});}catch(_e){}
    const saved=typeof save==='function'?save():{ok:true};if(saved?.ok===false){if(typeof showRequirementToast==='function')showRequirementToast(L==='zh'?'保存失败，请重试。':'Unable to save worker assignment. Please retry.');return;}
    if(typeof showSuccessToast==='function')showSuccessToast(tr('workerAssignmentSaved'));
    closeSupervisorWorkerModal();if(typeof renderAdmin==='function')renderAdmin(page||'ongoing',{preserveScroll:true,animate:false});
  };

  window.supervisorHandlePersonally=function(taskId,openTaskAfter=false){
    const task=resolveTask(taskId);if(!task||!supervisorOwnsTask(task))return;
    const dept=currentDept(),key=groupKey(task),existing=workersForTask(task,dept),stamp=typeof nowStamp==='function'?nowStamp():new Date().toISOString();
    const applyPersonal=()=>{
      if(dept==='Quality Assurance'){
        (salesProjectTasks||[]).forEach(entry=>{if(groupKey(entry)!==key)return;entry.qaQcSupervisor=me.u;entry.qaQcWorkers=[];entry.qaQcAssignees=uniq([me.u]);entry.qaQcWorkerAssignedAt='';entry.qaQcWorkerAssignedBy='';entry.qaQcSupervisorHandlingPersonally=true;entry.qaQcSupervisorHandlingPersonallyAt=stamp;entry.qaQcSupervisorHandlingPersonallyBy=me.u;});
      }else{
        const rows=linkedRows(task,dept).filter(row=>row.assignedTo===me.u||row.supervisorAssignedTo===me.u);
        if(!rows.length){if(typeof showRequirementToast==='function')showRequirementToast(tr('supervisorTaskAssigned'));return;}
        rows.forEach(row=>{row.supervisorAssignedTo=me.u;row.workerAssignees=[];row.workerAssignedAt='';row.workerAssignedBy='';row.assignmentTier='SupervisorPersonal';row.supervisorHandlingPersonally=true;row.supervisorHandlingPersonallyAt=stamp;row.supervisorHandlingPersonallyBy=me.u;});
      }
      try{if(typeof addCargoUpdate==='function')addCargoUpdate(task,{type:'supervisorHandling',stage:typeof taskCargoStatus==='function'?taskCargoStatus(task):task.cargoStatus||'',supervisor:me.u,department:dept,handling:'Personally'});}catch(_e){}
      const saved=typeof save==='function'?save():{ok:true};if(saved?.ok===false){if(typeof showRequirementToast==='function')showRequirementToast(L==='zh'?'保存失败，请重试。':'Unable to save personal handling. Please retry.');return;}
      if(typeof showSuccessToast==='function')showSuccessToast(tr('supervisorPersonalSaved'));
      if(typeof updateNotificationBell==='function')updateNotificationBell();
      if(openTaskAfter&&typeof openTaskWorkspace==='function')openTaskWorkspace(task.id);else if(typeof renderAdmin==='function')renderAdmin(page||'ongoing',{preserveScroll:true,animate:false});
    };
    if(existing.length){if(typeof openConfirm==='function')openConfirm(tr('supervisorReplaceWorkers'),applyPersonal);else if(confirm(tr('supervisorReplaceWorkers')))applyPersonal();}
    else applyPersonal();
  };

  // Add hierarchical users to the project access list and calendar/chat participant calculations.
  if(typeof departmentProjectUsers==='function'){
    const previousDepartmentProjectUsers=departmentProjectUsers;
    departmentProjectUsers=function(task){const names=new Set(previousDepartmentProjectUsers.apply(this,arguments)||[]);if(!task?.projectConfirmed)return [...names];operationalDepts.forEach(dept=>{if(dept==='Quality Assurance'){const rep=typeof representativeTask==='function'?(representativeTask(task)||task):task;const sup=rep?.qaQcSupervisor||(rep?.qaQcAssignees||[]).find(n=>userByName(n)?.position==='Supervisor');if(sup)names.add(sup);(rep?.qaQcWorkers||[]).forEach(n=>names.add(n));return;}const key=groupKey(task);const ids=new Set(groupEntries(task).map(x=>x.id));ids.add(task.id);ids.add(key);sourceForDept(dept).filter(row=>(row.linkedSalesGroupId||'')===key||ids.has(row.linkedSalesTaskId||'')).forEach(row=>{if(row.assignedTo)names.add(row.assignedTo);if(row.supervisorAssignedTo)names.add(row.supervisorAssignedTo);(row.workerAssignees||[]).forEach(n=>names.add(n));});});return [...names];};
  }
  if(typeof canAccessSalesTask==='function'){
    const previousCanAccessSalesTask=canAccessSalesTask;
    canAccessSalesTask=function(task){
      // For Supervisor/Worker accounts, hierarchy assignment is authoritative. This prevents
      // old chat-participant or previous-assignee records from accidentally retaining work access.
      if((isSupervisor()||isWorker())&&operationalDepts.includes(currentDept())){
        if(!task?.projectConfirmed||!taskMatchesOffice(task))return false;
        return userAssignedToTask(task,me.u,currentDept());
      }
      if(previousCanAccessSalesTask.apply(this,arguments))return true;
      if(!task?.projectConfirmed||!me||!operationalDepts.includes(currentDept())||!taskMatchesOffice(task))return false;
      return userAssignedToTask(task,me.u,currentDept());
    };
  }
  if(typeof taskRequiresCurrentUserWork==='function'){
    const previousTaskRequiresCurrentUserWork=taskRequiresCurrentUserWork;
    taskRequiresCurrentUserWork=function(task){if((isSupervisor()||isWorker())&&userAssignedToTask(task,me.u,currentDept()))return true;return previousTaskRequiresCurrentUserWork.apply(this,arguments);};
  }
  if(typeof manufacturingVisibleTasks==='function'){
    manufacturingVisibleTasks=function(showCompleted=false){const office=officeKey(me?.office);const rows=(manufacturingTasks||[]).filter(t=>officeKey(t.office)===office&&(showCompleted?(typeof departmentTaskIsCompleted==='function'?departmentTaskIsCompleted(t):t.status==='Completed'):!(typeof departmentTaskIsCompleted==='function'?departmentTaskIsCompleted(t):t.status==='Completed')));if(typeof isManufacturingManager==='function'&&isManufacturingManager())return rows;return rows.filter(t=>t.assignedTo===me?.u||t.supervisorAssignedTo===me?.u||(Array.isArray(t.workerAssignees)&&t.workerAssignees.includes(me?.u)));};
  }

  // Assigned Supervisors and assigned Workers share department editing rights. Supervisors also retain delegation controls.
  if(typeof canUpdateManufacturingWork==='function'){
    const previousCanUpdateManufacturingWork=canUpdateManufacturingWork;
    canUpdateManufacturingWork=function(task){if((isSupervisor()||isWorker())&&currentDept()==='Manufacturing'){const assigned=isSupervisor()?supervisorForTask(task,'Manufacturing')===me.u:workersForTask(task,'Manufacturing').includes(me.u);if(!assigned||!task||!canAccessSalesTask(task)||task.status!=='Ongoing'||taskCargoStatus(task)!=='Manufacturing')return false;if(!task.inventoryWorkflowEnabled&&typeof procurementReceiptRequired==='function'&&typeof procurementItemsReceived==='function'&&procurementReceiptRequired(task)&&!procurementItemsReceived(task))return false;return true;}return previousCanUpdateManufacturingWork.apply(this,arguments);};
  }
  if(typeof canUpdateProcurementWork==='function'){
    const previousCanUpdateProcurementWork=canUpdateProcurementWork;
    canUpdateProcurementWork=function(task){if((isSupervisor()||isWorker())&&currentDept()==='Procurement'){const assigned=isSupervisor()?supervisorForTask(task,'Procurement')===me.u:workersForTask(task,'Procurement').includes(me.u);if(!assigned||!task||!canAccessSalesTask(task)||task.status!=='Ongoing')return false;const request=typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null;if(request&&typeof s7Office==='function'){return ['Submitted','Sourcing','Ordered','InTransit'].includes(request.status)&&s7Office(request.office)===s7Office(me?.office);}return taskCargoStatus(task)==='Procurement';}return previousCanUpdateProcurementWork.apply(this,arguments);};
  }
  if(typeof canUpdateLogisticsWork==='function'){
    const previousCanUpdateLogisticsWork=canUpdateLogisticsWork;
    canUpdateLogisticsWork=function(task){if((isSupervisor()||isWorker())&&currentDept()==='Logistics'){const assigned=isSupervisor()?supervisorForTask(task,'Logistics')===me.u:workersForTask(task,'Logistics').includes(me.u);if(!assigned||!task||!canAccessSalesTask(task)||task.status!=='Ongoing')return false;const stage=taskCargoStatus(task);if(stage==='QA/QC')return false;try{const qa=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):{};if(qa?.status&&qa.status!=='Completed')return false;}catch(_e){}return stage!=='Manufacturing'||cargoProgressPercent(task)>=90;}return previousCanUpdateLogisticsWork.apply(this,arguments);};
  }
  if(typeof canUpdateCargoStage==='function'){
    const previousCanUpdateCargoStage=canUpdateCargoStage;
    canUpdateCargoStage=function(task){if((isSupervisor()||isWorker())&&currentDept()==='Logistics'){const assigned=isSupervisor()?supervisorForTask(task,'Logistics')===me.u:workersForTask(task,'Logistics').includes(me.u);if(assigned&&task&&canAccessSalesTask(task))return true;}return previousCanUpdateCargoStage.apply(this,arguments);};
  }
  if(typeof canConfirmPickupByManufacturing==='function'){
    const previousCanConfirmPickup=canConfirmPickupByManufacturing;
    canConfirmPickupByManufacturing=function(task){if((isSupervisor()||isWorker())&&currentDept()==='Manufacturing'){const assigned=isSupervisor()?supervisorForTask(task,'Manufacturing')===me.u:workersForTask(task,'Manufacturing').includes(me.u);if(!assigned)return false;}return previousCanConfirmPickup.apply(this,arguments);};
  }
  if(typeof s7v2CanProcessRequest==='function'){
    const previousCanProcessRequest=s7v2CanProcessRequest;
    s7v2CanProcessRequest=function(request){if(!request)return false;if((isSupervisor()||isWorker())&&currentDept()==='Procurement'){const task=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(t=>groupKey(t)===request.groupId);if(!task)return false;return isSupervisor()?supervisorForTask(task,'Procurement')===me.u:workersForTask(task,'Procurement').includes(me.u);}return previousCanProcessRequest.apply(this,arguments);};
  }
  if(typeof markManufacturingTaskCompleted==='function'){
    markManufacturingTaskCompleted=function(id){const task=(manufacturingTasks||[]).find(t=>t.id===id&&(t.assignedTo===me?.u||t.supervisorAssignedTo===me?.u||(Array.isArray(t.workerAssignees)&&t.workerAssignees.includes(me?.u))));if(!task)return;task.status='Completed';if(typeof save==='function')save();if(typeof renderAdmin==='function')renderAdmin(page);};
  }

  // Supervisor workspace contains both delegation controls and the same operational form available to assigned Workers.
  if(typeof taskWorkspaceSummarySideHTML==='function'){
    const previousSummary=taskWorkspaceSummarySideHTML;
    taskWorkspaceSummarySideHTML=function(task){
      if(isOperationalManager()&&stageDepartment(task)===currentDept()){
        const supervisor=supervisorForTask(task,currentDept());
        if(supervisor){
          const workers=workersForTask(task,currentDept());
          return `<div class="workspaceSummarySide multiCards"><div class="workUpdateCard supervisorAssignCard"><h4>👥 ${escapeHtml(tr('managerToSupervisorFlow'))}</h4><p>${escapeHtml(tr('supervisorOnlyAssignment'))}</p><div class="supervisorAssignStatus"><span>${escapeHtml(tr('supervisor'))}: ${escapeHtml(supervisor)}</span>${workers.length?workers.map(name=>`<span>👤 ${escapeHtml(name)}</span>`).join(''):`<span class="pending">${escapeHtml(tr('workerRequiredBeforeExecution'))}</span>`}</div><button type="button" class="btn" onclick="openManagerTaskModalForTask('${escapeHtml(task.id)}')">${escapeHtml(tr('editSupervisor'))}</button></div></div>`;
        }
      }
      if(supervisorOwnsTask(task)&&stageDepartment(task)===currentDept()){
        const workers=workersForTask(task,currentDept());
        const personal=supervisorHandlesPersonally(task,currentDept());
        const assignmentCard=`<div class="workUpdateCard supervisorAssignCard"><h4>👥 ${escapeHtml(personal?tr('handlingPersonally'):(workers.length?tr('editWorkerAssignment'):tr('supervisorMustAssignWorker')))}</h4><p>${escapeHtml(personal?tr('supervisorPersonalSub'):tr('supervisorOversightOnly'))}</p><div class="supervisorAssignStatus">${personal?`<span>✓ ${escapeHtml(tr('handlingPersonally'))} · ${escapeHtml(me.u||'')}</span>`:(workers.length?workers.map(name=>`<span>👤 ${escapeHtml(name)}</span>`).join(''):`<span class="pending">${escapeHtml(tr('workerRequiredBeforeExecution'))}</span>`)}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" style="flex:1 1 180px" onclick="openSupervisorWorkerModal('${escapeHtml(task.id)}')">${escapeHtml(workers.length?tr('editWorkerAssignment'):tr('assignWorkerFromSupervisor'))}</button><button type="button" class="btn alt managerHandlePersonallyBtn ${personal?'activePersonal':''}" style="flex:1 1 180px" onclick="supervisorHandlePersonally('${escapeHtml(task.id)}',false)">${escapeHtml(personal?`✓ ${tr('handlingPersonally')}`:tr('handlePersonally'))}</button></div></div>`;
        const operational=previousSummary.apply(this,arguments)||'';
        const operationalInner=operational.replace(/^<div class="workspaceSummarySide(?: multiCards)?">/,'').replace(/<\/div>\s*$/,'');
        return `<div class="workspaceSummarySide multiCards">${assignmentCard}${operationalInner}</div>`;
      }
      return previousSummary.apply(this,arguments);
    };
  }
  if(typeof window.qaQcRecordDecision==='function'){
    const previousQaDecision=window.qaQcRecordDecision;
    window.qaQcRecordDecision=function(){return previousQaDecision.apply(this,arguments);};
  }
  if(typeof window.qaQcSaveReworkEta==='function'){
    const previousQaReworkEta=window.qaQcSaveReworkEta;
    window.qaQcSaveReworkEta=function(){return previousQaReworkEta.apply(this,arguments);};
  }
  if(typeof window.qaQcFinishRework==='function'){
    const previousQaFinishRework=window.qaQcFinishRework;
    window.qaQcFinishRework=function(){return previousQaFinishRework.apply(this,arguments);};
  }

  function supervisorPendingTasks(){
    if(!isSupervisor())return [];
    const seen=new Set(),out=[];(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(entry=>{const key=groupKey(entry);if(seen.has(key))return;seen.add(key);const rep=typeof representativeTask==='function'?(representativeTask(entry)||entry):entry;if(rep.status==='Completed'||!taskMatchesOffice(rep))return;if(supervisorForTask(rep,currentDept())!==me.u)return;if(workersForTask(rep,currentDept()).length||supervisorHandlesPersonally(rep,currentDept()))return;if(stageDepartment(rep)!==currentDept())return;out.push(rep);});return out;
  }
  function workerAssignmentNoticeKey(task){const dept=currentDept();if(dept==='Quality Assurance'){const rep=typeof representativeTask==='function'?(representativeTask(task)||task):task;return `hierarchyWorker|${dept}|${groupKey(task)}|${rep?.qaQcWorkerAssignedAt||''}|${me?.u||''}`;}const row=linkedRows(task,dept).find(r=>Array.isArray(r.workerAssignees)&&r.workerAssignees.includes(me?.u));return `hierarchyWorker|${dept}|${groupKey(task)}|${row?.workerAssignedAt||''}|${me?.u||''}`;}
  function workerAssignmentNoticeTasks(){if(!isWorker())return [];const seen=new Set(),out=[];(salesProjectTasks||[]).forEach(entry=>{const key=groupKey(entry);if(seen.has(key))return;seen.add(key);const rep=typeof representativeTask==='function'?(representativeTask(entry)||entry):entry;if(rep.status==='Completed'||!taskMatchesOffice(rep)||!userAssignedToTask(rep,me.u,currentDept()))return;const nkey=workerAssignmentNoticeKey(rep);if(!nkey||nkey.endsWith(`||${me.u}`)||(typeof clearedAssignedManufacturingNotifications!=='undefined'&&clearedAssignedManufacturingNotifications.includes(nkey)))return;out.push(rep);});return out;}
  window.clearHierarchyWorkerAssignmentNotifications=function(){const tasks=workerAssignmentNoticeTasks();if(typeof clearedAssignedManufacturingNotifications==='undefined')return;clearedAssignedManufacturingNotifications=uniq([...(clearedAssignedManufacturingNotifications||[]),...tasks.map(workerAssignmentNoticeKey)]);if(typeof save==='function')save();if(typeof updateNotificationBell==='function')updateNotificationBell();if(document.getElementById('notificationsModal')?.classList.contains('show')&&typeof openNotifications==='function')openNotifications();};
  if(typeof systemNotifications==='function'){
    const previousNotifications=systemNotifications;
    systemNotifications=function(){const items=previousNotifications.apply(this,arguments)||[];const pending=supervisorPendingTasks();if(pending.length)items.unshift({icon:'👥',title:`${pending.length} ${tr('supervisorPendingNotification')}`,meta:pending.slice(0,3).map(t=>`${t.projectId||'-'} · ${t.title||''}`).join(' / '),persistent:true,clearable:false});const assigned=workerAssignmentNoticeTasks();if(assigned.length){const assignedKey=`hierarchyWorkerAssigned|${me?.u||''}|${assigned.map(workerAssignmentNoticeKey).sort().join('|')}`;const dismissed=typeof s7v2DismissedSet==='function'?s7v2DismissedSet():new Set();if(!dismissed.has(assignedKey))items.unshift({icon:'🧑‍🏭',title:`${assigned.length} ${tr('assignedToYouNote')}`,meta:assigned.slice(0,3).map(t=>`${t.projectId||'-'} · ${t.title||''}`).join(' / '),_dismissKey:assignedKey,clearable:true,clearHandler:`s7v2DismissNotification('${assignedKey}')`});}return items;};
  }

  function addSupervisorButtons(){
    if(isOperationalManager()){
      const hero=document.querySelector('.deptTaskHero p');if(hero)hero.textContent=tr('supervisorOnlyAssignment');
      document.querySelectorAll('.deptTaskCard').forEach(card=>{
        const raw=card.getAttribute('onclick')||'';const match=raw.match(/openTaskWorkspace\('([^']+)'\)/);const task=match?resolveTask(match[1]):null;
        const small=card.querySelector('small.muted');if(small)small.textContent=tr('assignedSupervisor');
        const state=card.querySelector('.deptTaskState.attention');if(state)state.textContent=tr('supervisorTaskAssigned');
        const row=card.querySelector('.deptWorkerRow');
        if(task&&row){const sup=supervisorForTask(task,currentDept());if(sup)row.innerHTML=`<span class="deptWorkerChip">${escapeHtml(sup)}</span>`;else if(!row.querySelector('.managerHandlingStatus'))row.innerHTML=`<span class="deptWorkerEmpty">${escapeHtml(tr('noSupervisorAssigned'))}</span>`;}
        const buttons=[...card.querySelectorAll('.deptTaskActions button')];
        const assign=buttons.find(b=>/openManagerTaskModalForTask|managerManageWorkers/.test(b.getAttribute('onclick')||''));if(assign&&!assign.classList.contains('managerHandlePersonallyBtn')){const hasSupervisor=!!(task&&supervisorForTask(task,currentDept()));assign.textContent=hasSupervisor?tr('editSupervisor'):tr('assignSupervisor');}
      });
      const choice=document.getElementById('managerChoiceWorkers');if(choice){const b=choice.querySelector('b'),s=choice.querySelector('small');if(b)b.textContent=tr('assignSupervisor');if(s)s.textContent=tr('supervisorOnlyAssignment');}
    }
    if(!isSupervisor())return;
    const candidates=document.querySelectorAll('.projectCardLite.clickableTask,.deptTaskCard,.row.clickableTask');
    candidates.forEach(card=>{
      const onclick=card.getAttribute('onclick')||'';const match=onclick.match(/openTaskWorkspace\('([^']+)'\)/);if(!match)return;const task=resolveTask(match[1]);if(!task||!supervisorOwnsTask(task))return;
      let actions=card.querySelector('.projectCardActionBtns,.deptTaskActions');if(!actions){actions=card.querySelector('[style*="display:flex"]');}
      if(!actions||actions.querySelector('.supervisorCardAction,[onclick*="openSupervisorWorkerModal"],.supervisorPersonalAction,.managerHandlePersonallyBtn'))return;
      const workers=workersForTask(task,currentDept());const btn=document.createElement('button');btn.type='button';btn.className='btn mini supervisorCardAction';btn.textContent=workers.length?tr('editWorkerAssignment'):tr('assignWorkerFromSupervisor');btn.onclick=e=>{e.preventDefault();e.stopPropagation();openSupervisorWorkerModal(task.id);};actions.insertBefore(btn,actions.firstChild);const personal=supervisorHandlesPersonally(task,currentDept());const personalBtn=document.createElement('button');personalBtn.type='button';personalBtn.className=`btn mini alt managerHandlePersonallyBtn supervisorPersonalAction ${personal?'activePersonal':''}`;personalBtn.textContent=personal?`✓ ${tr('handlingPersonally')}`:tr('handlePersonally');personalBtn.onclick=e=>{e.preventDefault();e.stopPropagation();supervisorHandlePersonally(task.id,false);};actions.insertBefore(personalBtn,btn.nextSibling);
    });
  }
  if(typeof renderAdmin==='function'){
    const previousRenderAdmin=renderAdmin;
    renderAdmin=function(){const result=previousRenderAdmin.apply(this,arguments);requestAnimationFrame(addSupervisorButtons);return result;};
  }
  if(typeof configureNav==='function'){
    const previousConfigureNav=configureNav;
    configureNav=function(){const result=previousConfigureNav.apply(this,arguments);requestAnimationFrame(addSupervisorButtons);return result;};
  }

  // Include Supervisor→Worker delegation in update logs and downloaded reports.
  if(typeof cargoUpdateTitle==='function'){
    const previousCargoTitle=cargoUpdateTitle;
    cargoUpdateTitle=function(entry){if(entry?.type==='managerSupervisorAssignment')return L==='zh'?'经理分配主管':'Manager assigned Supervisor';if(entry?.type==='supervisorWorkerAssignment')return L==='zh'?'主管分配员工':'Supervisor assigned Worker';if(entry?.type==='supervisorHandling')return L==='zh'?'主管亲自处理':'Supervisor handling personally';return previousCargoTitle.apply(this,arguments);};
  }
  if(typeof cargoUpdateMeta==='function'){
    const previousCargoMeta=cargoUpdateMeta;
    cargoUpdateMeta=function(entry){if(entry?.type==='managerSupervisorAssignment'){const rows=[`${tr('manager')}: ${entry.manager||'-'}`,`${tr('supervisor')}: ${entry.supervisor||'-'}`,`${tr('dept')}: ${typeof displayDept==='function'?displayDept(entry.department||''):entry.department||'-'}`];return rows.map(escapeHtml).join('<br>');}if(entry?.type==='supervisorWorkerAssignment'){const rows=[`${tr('supervisor')}: ${entry.supervisor||'-'}`,`${tr('worker')}: ${(entry.workers||[]).join(' / ')||'-'}`,`${tr('dept')}: ${typeof displayDept==='function'?displayDept(entry.department||''):entry.department||'-'}`];return rows.map(escapeHtml).join('<br>');}if(entry?.type==='supervisorHandling'){const rows=[`${tr('supervisor')}: ${entry.supervisor||'-'}`,`${tr('dept')}: ${typeof displayDept==='function'?displayDept(entry.department||''):entry.department||'-'}`,`${tr('handlePersonally')}`];return rows.map(escapeHtml).join('<br>');}return previousCargoMeta.apply(this,arguments);};
  }

  // Public helpers for the project team chart and future report/UI patches.
  window.cargoLinkHierarchySupervisorForTask=supervisorForTask;
  window.cargoLinkHierarchyWorkersForTask=workersForTask;
  window.cargoLinkSupervisorHandlesPersonally=supervisorHandlesPersonally;
  window.cargoLinkHierarchyUserAssignedToTask=userAssignedToTask;
  window.cargoLinkSupervisorPendingTasks=supervisorPendingTasks;

  setTimeout(()=>{ensureSupervisorModal();addSupervisorButtons();if(typeof updateNotificationBell==='function')updateNotificationBell();},0);
})();

;
/* cargoLinkStep16ManagerOnlyAutoInvolvement */
(function(){
  /* Step 16: Sales automatically involves Managers only.
     Supervisors enter the project only after their own department Manager assigns them. */
  Object.assign(T.en,{
    autoAssignedManagers:'Managers Automatically Involved',
    autoAssignedManagersSub:'All relevant department managers in the selected office(s) are included automatically. Supervisors are not added here; each department manager assigns their own supervisor after the project is created.'
  });
  Object.assign(T.zh,{
    autoAssignedManagers:'自动加入相关经理',
    autoAssignedManagersSub:'系统会自动加入所选办公室内相关部门的经理。主管不会在这里自动加入；项目创建后，由各部门经理自行分配本部门主管。'
  });

  salesAssignableManagers=function(selectedOffices){
    const officeKeys=(Array.isArray(selectedOffices)?selectedOffices:[]).map(office=>officeBase(office)).filter(Boolean);
    return users
      .filter(user=>{
        const dept=String(user.dept||'').trim();
        const position=String(user.position||'').trim();
        const excluded=['HR','General Manager','Admin','Sales'];
        return !user.role?.includes?.('Client') && user.role!=='Client' && !excluded.includes(dept) && position==='Manager' && officeKeys.includes(officeBase(user.office));
      })
      .sort((a,b)=>`${officeBase(a.office)} ${a.dept} ${a.u}`.localeCompare(`${officeBase(b.office)} ${b.dept} ${b.u}`));
  };

  renderSalesManagerPicker=function(){
    const picker=$('#salesManagerPicker');
    if(!picker)return;
    const officesSelected=selectedSalesOffices();
    const managers=salesAssignableManagers(officesSelected);
    const group=picker.closest('.group');
    const label=group?.querySelector(':scope > label');
    if(label)label.textContent=tr('autoAssignedManagers');
    picker.innerHTML=!officesSelected.length
      ? `<p class="muted">${tr('selectTargetOffice')}</p>`
      : managers.length
        ? `<div class="s7v4AutoAssignNote">${tr('autoAssignedManagersSub')}</div><div class="s7v4AutoAssignedList">${managers.map(user=>`<div class="s7v4AutoAssignedUser"><input class="s7v4AutoManagerCheckbox" type="checkbox" value="${escapeHtml(user.u)}" checked hidden><span class="s7v4AutoAssignedIcon">✓</span><span><b>${escapeHtml(user.u)}</b><small>${escapeHtml(displayDept(user.dept||user.role||'-'))} · ${escapeHtml(displayPosition(user.position||'-'))} · ${escapeHtml(displayOffice(user.office||'-'))}</small></span></div>`).join('')}</div>`
        : `<p class="muted">${tr('noManagersAvailable')}</p>`;
  };

  // Refresh an already-open Sales project form immediately after this patch loads.
  requestAnimationFrame(()=>{
    try{ if($('#salesManagerPicker')) renderSalesManagerPicker(); }catch(_e){}
  });
})();

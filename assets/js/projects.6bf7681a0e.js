/* cargoLinkStep17UnifiedStaffTaskCentre */
(function(){
  if(typeof T==='undefined')return;
  Object.assign(T.en,{
    staffTaskCentreSubSupervisor:'Tasks assigned to you by your Manager. Assign Workers, oversee progress, and continue editing the task together with your assigned Workers.',
    staffTaskCentreSubWorker:'Tasks assigned to you by your Supervisor. Open the task to carry out and update your department work.',
    staffNoAttention:'No tasks currently require your immediate attention.',
    staffNoOngoing:'No ongoing tasks are assigned to you.',
    staffNoCompleted:'No completed tasks are assigned to you yet.',
    assignedTeam:'Assigned Team',assignedSupervisorLabel:'Supervisor',assignedWorkersLabel:'Workers',
    waitingForYourDepartment:'Waiting for Department',yourDepartmentActive:'Department Active',
    taskNeedsWorker:'Worker Assignment Required',staffTaskRoleSupervisor:'Supervisor Task View',staffTaskRoleWorker:'Worker Task View'
  });
  Object.assign(T.zh,{
    staffTaskCentreSubSupervisor:'这里显示经理分配给你的任务。你可以分配员工、监督进度，并与已分配员工一起继续编辑任务。',
    staffTaskCentreSubWorker:'这里显示主管分配给你的任务。打开任务即可执行并更新本部门工作。',
    staffNoAttention:'目前没有需要你立即处理的任务。',
    staffNoOngoing:'目前没有分配给你的进行中任务。',
    staffNoCompleted:'目前没有分配给你的已完成任务。',
    assignedTeam:'已分配团队',assignedSupervisorLabel:'主管',assignedWorkersLabel:'员工',
    waitingForYourDepartment:'等待到达本部门',yourDepartmentActive:'本部门处理中',
    taskNeedsWorker:'需要分配员工',staffTaskRoleSupervisor:'主管任务视图',staffTaskRoleWorker:'员工任务视图'
  });

  const staffOperationalDepts=['Manufacturing','Procurement','Quality Assurance','Logistics'];
  const stageOrder=['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];
  let staffTaskTab='ongoing';

  function isStaffRole(){
    if(typeof me==='undefined'||!me)return false;
    const position=String(me.position||'').trim();
    let dept=String(me.dept||me.department||'').trim();
    if(['QA/QC','Quality Control','Quality Assurance & Quality Control'].includes(dept))dept='Quality Assurance';
    return ['Supervisor','Worker'].includes(position)&&staffOperationalDepts.includes(dept);
  }
  function isSupervisorRole(){return isStaffRole()&&me.position==='Supervisor';}
  function currentDeptName(){return String(me?.dept||'').trim();}
  function keyFor(task){try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}}
  function representative(task){try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}}
  function stageFor(task){try{return typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){return task?.cargoStatus||'Inquiry';}}
  function progressFor(task){try{return typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0;}catch(_e){return 0;}}
  function supervisorFor(task){try{return typeof window.cargoLinkHierarchySupervisorForTask==='function'?window.cargoLinkHierarchySupervisorForTask(task,currentDeptName()):'';}catch(_e){return '';}}
  function workersFor(task){try{return typeof window.cargoLinkHierarchyWorkersForTask==='function'?window.cargoLinkHierarchyWorkersForTask(task,currentDeptName()):[];}catch(_e){return [];}}
  function supervisorPersonal(task){try{return isSupervisorRole()&&typeof window.cargoLinkSupervisorHandlesPersonally==='function'&&window.cargoLinkSupervisorHandlesPersonally(task,currentDeptName());}catch(_e){return false;}}
  function assignedToMe(task){try{return typeof window.cargoLinkHierarchyUserAssignedToTask==='function'&&window.cargoLinkHierarchyUserAssignedToTask(task,me?.u,currentDeptName());}catch(_e){return false;}}
  function departmentStartIndex(dept){if(dept==='Procurement')return stageOrder.indexOf('Procurement');if(dept==='Manufacturing')return stageOrder.indexOf('Manufacturing');if(dept==='Quality Assurance')return stageOrder.indexOf('QA/QC');if(dept==='Logistics')return stageOrder.indexOf('Vessel and Container Booking');return -1;}
  function departmentEndIndex(dept){if(dept==='Procurement')return stageOrder.indexOf('Manufacturing');if(dept==='Manufacturing')return stageOrder.indexOf('QA/QC');if(dept==='Quality Assurance')return stageOrder.indexOf('Vessel and Container Booking');if(dept==='Logistics')return stageOrder.indexOf('Delivered');return 999;}
  function departmentActive(task){
    const dept=currentDeptName(),stage=stageFor(task);
    if(dept==='Logistics')return ['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage);
    if(dept==='Quality Assurance')return stage==='QA/QC';
    return stage===dept;
  }
  function departmentCompletedForStaff(task){
    if(!task)return false;
    return cl37ProjectDelivered(task);
    if(task.status==='Completed'||stageFor(task)==='Delivered')return true;
    const dept=currentDeptName(),stage=stageFor(task),idx=stageOrder.indexOf(stage);
    if(idx<0)return false;
    if(dept==='Logistics')return stage==='Delivered';
    // If QA/QC rejected an item and sent it back to Manufacturing, the stage moves
    // backwards and Manufacturing becomes ongoing again automatically.
    return idx>=departmentEndIndex(dept);
  }
  function groupedAssignedTasks(){
    const seen=new Set(),out=[];
    (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(entry=>{
      const key=keyFor(entry);if(!key||seen.has(key))return;
      const group=(salesProjectTasks||[]).filter(x=>keyFor(x)===key);
      if(!group.some(x=>x?.projectConfirmed))return;
      const task=representative(entry);if(!task||!assignedToMe(task))return;
      seen.add(key);out.push(task);
    });
    return out.sort((a,b)=>String(a.deadline||'9999-12-31').localeCompare(String(b.deadline||'9999-12-31'))||String(a.projectId||'').localeCompare(String(b.projectId||'')));
  }
  function attentionTasks(){
    return groupedAssignedTasks().filter(task=>!cl37ProjectDelivered(task)&&cl37NeedsAction(task,currentDeptName(),me?.position||'Worker'));
  }
  function ongoingTasks(){return groupedAssignedTasks().filter(task=>!cl37ProjectDelivered(task)&&!cl37NeedsAction(task,currentDeptName(),me?.position||'Worker'));}
  function completedTasks(){return groupedAssignedTasks().filter(task=>departmentCompletedForStaff(task));}
  function stateFor(task){
    if(departmentCompletedForStaff(task))return {tone:'done',label:tr('departmentCompleted')};
    if(cl37NeedsAction(task,currentDeptName(),me?.position||'Worker'))return {tone:'attention',label:tr('requiresAttentionTab')};
    if(departmentActive(task))return {tone:'active',label:tr('yourDepartmentActive')};
    return {tone:'ready',label:tr('waitingForYourDepartment')};
  }
  function taskCard(task,tab){
    const state=stateFor(task),sup=supervisorFor(task),workers=workersFor(task),stage=stageFor(task),progress=progressFor(task);
    const office=task.assignedOffice||task.targetOffices?.[0]||me?.office||'-';
    const personal=supervisorPersonal(task);
    const workerButtons=isSupervisorRole()&&tab!=='completed'?`<button class="btn mini supervisorCardAction ${workers.length?'alt':''}" type="button" onclick="event.stopPropagation();openSupervisorWorkerModal('${escapeHtml(task.id)}')">${escapeHtml(workers.length?tr('editWorkerAssignment'):tr('assignWorkerFromSupervisor'))}</button><button class="btn mini alt managerHandlePersonallyBtn ${personal?'activePersonal':''}" type="button" onclick="event.stopPropagation();supervisorHandlePersonally('${escapeHtml(task.id)}',false)">${escapeHtml(personal?`✓ ${tr('handlingPersonally')}`:tr('handlePersonally'))}</button>`:'';
    return `<div class="deptTaskCard ${state.tone==='attention'?'needsAttention':''}" role="button" tabindex="0" aria-label="${escapeHtml(`${task.projectId||''} ${task.title||''}`)}" onclick="openTaskWorkspace('${escapeHtml(task.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTaskWorkspace('${escapeHtml(task.id)}')}">
      <div class="deptTaskCardTop"><div class="deptTaskCardTitle"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${escapeHtml(typeof displayDept==='function'?displayDept(currentDeptName()):currentDeptName())} · ${escapeHtml(typeof displayOffice==='function'?displayOffice(me?.office||''):me?.office||'')}</small></div><span class="deptTaskState ${state.tone}">${escapeHtml(state.label)}</span></div>
      <div class="deptTaskMeta"><span>${tr('currentCargoStage')}: ${escapeHtml(typeof taskCargoStageKey==='function'?tr(taskCargoStageKey(stage)):stage)}</span><span>${tr('taskDeadline')}: ${escapeHtml(task.deadline||'-')}</span><span>${tr('progress')}: ${progress}%</span><span>${tr('assignedOffice')}: ${escapeHtml(typeof displayOffice==='function'?displayOffice(office):office)}</span></div>
      <div class="staffTaskTeamBlock"><small class="staffTaskTeamLabel">${escapeHtml(tr('assignedTeam'))}</small><div class="staffTaskTeamLine"><small>${escapeHtml(tr('assignedSupervisorLabel'))}</small>${sup?`<span class="deptWorkerChip">${escapeHtml(sup)}</span>`:`<span class="deptWorkerEmpty">${escapeHtml(tr('noSupervisorAssigned'))}</span>`}</div><div class="staffTaskTeamLine"><small>${escapeHtml(tr('assignedWorkersLabel'))}</small>${personal?`<span class="managerHandlingStatus">✓ ${escapeHtml(tr('handlingPersonally'))}</span>`:(workers.length?workers.map(name=>`<span class="deptWorkerChip">${escapeHtml(name)}</span>`).join(''):`<span class="deptWorkerEmpty">${escapeHtml(tr('noAssignedWorkers'))}</span>`)}</div></div>
      <div class="deptTaskActions">${workerButtons}<button class="btn mini alt" type="button" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${escapeHtml(tr('openTask'))}</button></div>
    </div>`;
  }
  function staffTaskCenterHTML(){
    const attention=attentionTasks(),ongoing=ongoingTasks(),completed=completedTasks();
    const rows=staffTaskTab==='attention'?attention:staffTaskTab==='completed'?completed:ongoing;
    const empty=staffTaskTab==='attention'?tr('staffNoAttention'):staffTaskTab==='completed'?tr('staffNoCompleted'):tr('staffNoOngoing');
    const subtitle=isSupervisorRole()?tr('staffTaskCentreSubSupervisor'):tr('staffTaskCentreSubWorker');
    const roleLabel=isSupervisorRole()?tr('staffTaskRoleSupervisor'):tr('staffTaskRoleWorker');
    return `<div class="deptTaskCenter"><div class="card"><div class="deptTaskHero"><div><h3>${escapeHtml(tr('departmentTaskCenter'))}</h3><p>${escapeHtml(subtitle)}</p></div><span class="role">${escapeHtml(roleLabel)}</span></div><div class="deptTaskTabs"><button class="deptTaskTab attention ${staffTaskTab==='attention'?'active':''}" onclick="setCargoLinkStaffTaskTab('attention')">${escapeHtml(tr('requiresAttentionTab'))} <span class="count ${attention.length?'hot':''}">${attention.length}</span></button><button class="deptTaskTab ${staffTaskTab==='ongoing'?'active':''}" onclick="setCargoLinkStaffTaskTab('ongoing')">${escapeHtml(tr('ongoingTaskTab'))} <span class="count">${ongoing.length}</span></button><button class="deptTaskTab ${staffTaskTab==='completed'?'active':''}" onclick="setCargoLinkStaffTaskTab('completed')">${escapeHtml(tr('completedTaskTab'))} <span class="count">${completed.length}</span></button></div></div><div class="deptTaskGrid">${rows.length?rows.map(task=>taskCard(task,staffTaskTab)).join(''):`<div class="card"><p class="muted">${escapeHtml(empty)}</p></div>`}</div></div>`;
  }
  window.setCargoLinkStaffTaskTab=function(tab){staffTaskTab=['attention','ongoing','completed'].includes(tab)?tab:'ongoing';if(typeof renderAdmin==='function')renderAdmin(staffTaskTab==='completed'?'completed':'ongoing');};
  window.cargoLinkIsStaffTaskRole=isStaffRole;
  window.cargoLinkStaffTaskCentreHTML=function(tab){staffTaskTab=['attention','ongoing','completed'].includes(tab)?tab:'ongoing';return staffTaskCenterHTML();};

  function installStaffDirectTasksNav(){
    if(!isStaffRole())return;
    const wrap=document.getElementById('tasksDropdown'),btn=document.getElementById('tasksMenuBtn'),menu=document.getElementById('tasksDropdownMenu');
    if(!wrap||!btn)return;
    wrap.classList.remove('hide','open');wrap.style.removeProperty('display');wrap.classList.add('staffDirectTasks');
    btn.setAttribute('aria-haspopup','false');btn.setAttribute('aria-expanded','false');
    const chevron=btn.querySelector('.dropdownChevron');if(chevron)chevron.classList.add('hide');if(menu)menu.classList.add('hide');
    let badge=document.getElementById('staffTasksAttentionBadge');if(!badge){badge=document.createElement('span');badge.id='staffTasksAttentionBadge';badge.className='navBadge hide';btn.appendChild(badge);}
    const count=attentionTasks().length;badge.textContent=count>99?'99+':String(count);badge.classList.toggle('hide',count===0);
    btn.title=count?`${tr('requiresAttentionTab')}: ${count}`:tr('tasksTab');
    btn.onclick=function(e){e.preventDefault();e.stopPropagation();wrap.classList.remove('open');staffTaskTab=attentionTasks().length?'attention':'ongoing';renderAdmin('ongoing');};
    document.getElementById('manageAssignDropdown')?.classList.add('hide');
  }

  if(typeof configureNav==='function'){
    const previousConfigure=configureNav;
    configureNav=function(){const result=previousConfigure.apply(this,arguments);if(isStaffRole())installStaffDirectTasksNav();return result;};
  }
  if(typeof updateNotificationBadge==='function'){
    const previousBadge=updateNotificationBadge;
    updateNotificationBadge=function(){const result=previousBadge.apply(this,arguments);if(isStaffRole())installStaffDirectTasksNav();return result;};
  }
  if(typeof renderAdmin==='function'){
    const previousRender=renderAdmin;
    renderAdmin=function(p,options={}){
      if(isStaffRole()&&['ongoing','completed','manageAssign'].includes((typeof normalizePage==='function'?normalizePage(p):p))){
        p=(typeof normalizePage==='function'?normalizePage(p):p);
        if(p==='completed')staffTaskTab='completed';else if(p==='manageAssign')staffTaskTab='attention';
        const basePage=staffTaskTab==='completed'?'completed':'ongoing';
        previousRender(basePage,{...options,animate:false});
        if(typeof page!=='undefined')page=basePage;
        try{if(typeof setActive==='function')setActive(basePage);}catch(_e){}
        installStaffDirectTasksNav();
        const content=document.getElementById('content');if(content)content.innerHTML=staffTaskCenterHTML();
        try{if(typeof persistViewState==='function')persistViewState();}catch(_e){}
        try{if(options.animate!==false&&typeof animateViewMount==='function')animateViewMount();}catch(_e){}
        // Earlier task-search code runs on a timeout too, but call it explicitly so
        // the search control appears immediately on the newly replaced content.
        setTimeout(()=>{try{if(typeof window.installCargoLinkTaskSearch==='function')window.installCargoLinkTaskSearch();}catch(_e){}},0);
        return;
      }
      const result=previousRender.apply(this,arguments);if(isStaffRole())setTimeout(installStaffDirectTasksNav,0);return result;
    };
  }
  if(typeof save==='function'){
    const previousSave=save;
    save=function(){const result=previousSave.apply(this,arguments);if(isStaffRole())setTimeout(installStaffDirectTasksNav,0);return result;};
  }
  setTimeout(()=>{if(isStaffRole()){installStaffDirectTasksNav();if(['ongoing','completed','manageAssign'].includes(typeof page!=='undefined'?page:''))renderAdmin(page,{preserveScroll:true,animate:false});}},0);
})();

;
/* cargoLinkStep18AllStaffTaskCentreFallback */
(function(){
  /* Step 18 fallback: operational Supervisors and Workers must never receive the legacy Projects card board. */
  if(typeof projectTaskListHTML==='function'){
    const legacyProjectTaskListHTML=projectTaskListHTML;
    projectTaskListHTML=function(showCompleted){
      try{
        if(typeof window.cargoLinkIsStaffTaskRole==='function'&&window.cargoLinkIsStaffTaskRole()&&typeof window.cargoLinkStaffTaskCentreHTML==='function'){
          return window.cargoLinkStaffTaskCentreHTML(showCompleted?'completed':'ongoing');
        }
      }catch(_e){}
      return legacyProjectTaskListHTML.apply(this,arguments);
    };
  }
  function refreshCurrentStaffTaskPage(){
    try{
      if(typeof window.cargoLinkIsStaffTaskRole!=='function'||!window.cargoLinkIsStaffTaskRole())return;
      if(typeof page!=='undefined'&&['ongoing','completed','manageAssign'].includes(page)&&typeof renderAdmin==='function'){
        renderAdmin(page,{preserveScroll:true,animate:false});
      }
    }catch(_e){}
  }
  setTimeout(refreshCurrentStaffTaskPage,0);
})();

;
/* cargoLinkStep21SalesTaskCentrePatch */
(function(){
  if(window.__cargoLinkStep21SalesTaskCentrePatch)return;
  window.__cargoLinkStep21SalesTaskCentrePatch=true;
  if(typeof T!=='undefined'){
    Object.assign(T.en,{
      salesTaskCenter:'Sales Task Centre',
      salesTaskCenterSub:'Create and monitor your projects from confirmation through delivery.',
      salesAwaitingConfirmation:'Awaiting Confirmation',
      salesProjectActive:'Project Active',
      salesNoAttention:'No projects are waiting for confirmation.',
      salesNoOngoing:'No confirmed ongoing projects.',
      salesNoCompleted:'No completed projects.',
      salesClient:'Client',
      salesAssignedOffices:'Assigned Offices'
    });
    Object.assign(T.zh,{
      salesTaskCenter:'销售任务中心',
      salesTaskCenterSub:'从项目确认到交付，在同一页面创建及跟踪你的项目。',
      salesAwaitingConfirmation:'等待确认',
      salesProjectActive:'项目进行中',
      salesNoAttention:'暂无等待确认的项目。',
      salesNoOngoing:'暂无已确认的进行中项目。',
      salesNoCompleted:'暂无已完成项目。',
      salesClient:'客户',
      salesAssignedOffices:'分配办公室'
    });
  }

  let salesUnifiedTaskTab='ongoing';
  let salesUnifiedTaskInitialised=false;

  function isSalesAccount(){
    try{return typeof isSalesUser==='function'&&isSalesUser()&&!(typeof isAdminUser==='function'&&isAdminUser());}
    catch(_e){return String(window.me?.dept||'').trim()==='Sales';}
  }
  function allOngoing(){
    try{return typeof salesRelevantTasks==='function'?(salesRelevantTasks(false)||[]):[];}catch(_e){return [];}
  }
  function attentionTasks(){return allOngoing().filter(task=>!cl37ProjectDelivered(task)&&!task?.projectConfirmed);}
  function ongoingTasks(){return allOngoing().filter(task=>!cl37ProjectDelivered(task)&&!!task?.projectConfirmed);}
  function completedTasks(){
    try{return typeof salesRelevantTasks==='function'?(salesRelevantTasks(true)||[]):[];}catch(_e){return [];}
  }
  function rowsFor(tab){return tab==='attention'?attentionTasks():tab==='completed'?completedTasks():ongoingTasks();}
  function displayOffices(task){
    try{
      if(typeof displayOfficeList==='function')return displayOfficeList(task?.assignedOffice||task?.targetOffices||'-');
      const v=task?.assignedOffice||(Array.isArray(task?.targetOffices)?task.targetOffices.join(' / '):task?.targetOffices)||'-';
      return String(v||'-');
    }catch(_e){return '-';}
  }
  function stageLabel(task){
    try{const stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');return typeof taskCargoStageKey==='function'?tr(taskCargoStageKey(stage)):stage;}
    catch(_e){return task?.cargoStatus||'Inquiry';}
  }
  function progressOf(task){try{return typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0;}catch(_e){return 0;}}
  function stateFor(task,tab){
    if(cl37ProjectDelivered(task))return {label:typeof tr==='function'?tr('departmentCompleted'):'Completed',tone:'done'};
    if(!task?.projectConfirmed)return {label:typeof tr==='function'?tr('salesAwaitingConfirmation'):'Awaiting Confirmation',tone:'attention'};
    return {label:typeof tr==='function'?tr('salesProjectActive'):'Project Active',tone:'active'};
  }
  function actionButton(task,tab){
    const confirm=tab!=='completed'&&typeof canConfirmProject==='function'&&canConfirmProject(task)?`<button class="btn mini" type="button" onclick="event.stopPropagation();confirmProjectTask('${escapeHtml(task.id)}')">${escapeHtml(tr('confirmProject'))}</button>`:'';
    const edit=tab!=='completed'&&typeof canEditSalesTask==='function'&&canEditSalesTask(task)?`<button class="btn mini alt" type="button" onclick="event.stopPropagation();startEditSalesTask('${escapeHtml(task.id)}')">${escapeHtml(tr('edit'))}</button>`:'';
    const canDelete=(tab==='completed'?(typeof canDeleteCompletedSalesTask==='function'&&canDeleteCompletedSalesTask(task)):(typeof canDeleteSalesTask==='function'&&canDeleteSalesTask(task)));
    const del=canDelete?`<button class="btn mini alt" type="button" onclick="event.stopPropagation();deleteSalesProjectTask('${escapeHtml(task.id)}')">${escapeHtml(tr('deleteTask'))}</button>`:'';
    return `<button class="btn mini alt" type="button" onclick="event.stopPropagation();downloadProjectReportPDF('${escapeHtml(task.id)}')">${escapeHtml(tr('downloadReport'))}</button><button class="btn mini" type="button" onclick="event.stopPropagation();openTaskWorkspace('${escapeHtml(task.id)}')">${escapeHtml(tr('openTask'))}</button>${confirm}${edit}${del}`;
  }
  function salesCard(task,tab){
    const state=stateFor(task,tab),progress=progressOf(task),client=task?.clientAccount||'',offices=displayOffices(task);
    return `<div class="deptTaskCard ${state.tone==='attention'?'needsAttention':''}" role="button" tabindex="0" aria-label="${escapeHtml(`${task?.projectId||''} ${task?.title||''}`)}" onclick="openTaskWorkspace('${escapeHtml(task.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTaskWorkspace('${escapeHtml(task.id)}')}">
      <div class="deptTaskCardTop"><div class="deptTaskCardTitle"><b>${escapeHtml(task?.projectId||'-')} · ${escapeHtml(task?.title||'')}</b><small>${escapeHtml(typeof tr==='function'?tr('salesAssignedOffices'):'Assigned Offices')}: ${escapeHtml(offices)}</small></div><span class="deptTaskState ${state.tone}">${escapeHtml(state.label)}</span></div>
      <div class="deptTaskMeta"><span>${escapeHtml(tr('currentCargoStage'))}: ${escapeHtml(stageLabel(task))}</span><span>${escapeHtml(tr('taskDeadline'))}: ${escapeHtml(task?.deadline||'-')}</span><span>${escapeHtml(tr('progress'))}: ${progress}%</span><span>${escapeHtml(tr('createdAt'))}: ${escapeHtml(task?.createdAt||'-')}</span></div>
      <div><small class="muted">${escapeHtml(typeof tr==='function'?tr('salesClient'):'Client')}</small><div class="salesTaskClientRow">${client?`<span class="salesTaskClientChip">${escapeHtml(client)}</span>`:`<span class="salesTaskClientEmpty">${escapeHtml(tr('noClientAccount'))}</span>`}</div></div>
      <div class="deptTaskActions">${actionButton(task,tab)}</div>
    </div>`;
  }
  function taskCenterHTML(){
    const attention=attentionTasks(),ongoing=ongoingTasks(),completed=completedTasks();
    const rows=rowsFor(salesUnifiedTaskTab);
    const empty=salesUnifiedTaskTab==='attention'?tr('salesNoAttention'):salesUnifiedTaskTab==='completed'?tr('salesNoCompleted'):tr('salesNoOngoing');
    return `<div class="deptTaskCenter salesUnifiedTaskCentre"><div class="card"><div class="deptTaskHero"><div><h3>${escapeHtml(tr('salesTaskCenter'))}</h3><p>${escapeHtml(tr('salesTaskCenterSub'))}</p></div><div class="salesTaskHeroActions"><span class="role">${escapeHtml(typeof displayDept==='function'?displayDept('Sales'):'Sales')}</span><button class="btn mini" type="button" onclick="renderAdmin('projectCreate')">${L==='zh'?'＋ 新建项目':'＋ New Project'}</button></div></div><div class="deptTaskTabs"><button class="deptTaskTab attention ${salesUnifiedTaskTab==='attention'?'active':''}" onclick="setCargoLinkSalesTaskTab('attention')">${escapeHtml(tr('requiresAttentionTab'))} <span class="count ${attention.length?'hot':''}">${attention.length}</span></button><button class="deptTaskTab ${salesUnifiedTaskTab==='ongoing'?'active':''}" onclick="setCargoLinkSalesTaskTab('ongoing')">${escapeHtml(tr('ongoingTaskTab'))} <span class="count">${ongoing.length}</span></button><button class="deptTaskTab ${salesUnifiedTaskTab==='completed'?'active':''}" onclick="setCargoLinkSalesTaskTab('completed')">${escapeHtml(tr('completedTaskTab'))} <span class="count">${completed.length}</span></button></div></div><div class="deptTaskGrid">${rows.length?rows.map(task=>salesCard(task,salesUnifiedTaskTab)).join(''):`<div class="card"><p class="muted">${escapeHtml(empty)}</p></div>`}</div></div>`;
  }
  window.setCargoLinkSalesTaskTab=function(tab){
    salesUnifiedTaskTab=['attention','ongoing','completed'].includes(tab)?tab:'ongoing';
    salesUnifiedTaskInitialised=true;
    if(typeof renderAdmin==='function')renderAdmin(salesUnifiedTaskTab==='completed'?'completed':'ongoing');
  };
  window.cargoLinkSalesTaskCentreHTML=taskCenterHTML;

  function refreshSalesTaskNav(){
    document.documentElement.classList.toggle('salesUnifiedTaskCentreMode',isSalesAccount());
    if(!isSalesAccount())return;
    const btn=document.getElementById('salesDirectTasksBtn');
    if(btn){
      const tasksLabel=btn.querySelector('.tasksLabel');
      if(tasksLabel)tasksLabel.textContent=tr('tasksTab');
      btn.setAttribute('aria-label',tr('tasksTab'));
      const count=attentionTasks().length;
      let badge=document.getElementById('salesUnifiedAttentionBadge');
      if(!badge){badge=document.createElement('span');badge.id='salesUnifiedAttentionBadge';badge.className='navBadge hide';btn.appendChild(badge);}
      badge.textContent=count>99?'99+':String(count);badge.classList.toggle('hide',count===0);
      btn.title=count?`${tr('requiresAttentionTab')}: ${count}`:tr('tasksTab');
      btn.onclick=function(e){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();salesUnifiedTaskTab=attentionTasks().length?'attention':'ongoing';salesUnifiedTaskInitialised=true;renderAdmin('ongoing');};
    }
  }

  if(typeof configureNav==='function'){
    const previousConfigure=configureNav;
    configureNav=function(){const result=previousConfigure.apply(this,arguments);setTimeout(refreshSalesTaskNav,0);return result;};
  }
  if(typeof updateNotificationBadge==='function'){
    const previousBadge=updateNotificationBadge;
    updateNotificationBadge=function(){const result=previousBadge.apply(this,arguments);setTimeout(refreshSalesTaskNav,0);return result;};
  }
  if(typeof renderAdmin==='function'){
    const previousRender=renderAdmin;
    window.renderAdmin=renderAdmin=function(p,options={}){
      const normalized=typeof normalizePage==='function'?normalizePage(p):p;
      if(isSalesAccount()&&['ongoing','completed'].includes(normalized)){
        if(!salesUnifiedTaskInitialised){salesUnifiedTaskTab=normalized==='completed'?'completed':(attentionTasks().length?'attention':'ongoing');salesUnifiedTaskInitialised=true;}
        else if(normalized==='completed')salesUnifiedTaskTab='completed';
        const basePage=salesUnifiedTaskTab==='completed'?'completed':'ongoing';
        const result=previousRender(basePage,{...options,animate:false});
        if(typeof page!=='undefined')page=basePage;
        try{if(typeof setActive==='function')setActive(basePage);}catch(_e){}
        refreshSalesTaskNav();
        const content=document.getElementById('content');if(content)content.innerHTML=taskCenterHTML();
        try{if(typeof persistViewState==='function')persistViewState();}catch(_e){}
        requestAnimationFrame(()=>{document.querySelector('.salesTaskSelectBar')?.remove();try{if(typeof window.installCargoLinkTaskSearch==='function')window.installCargoLinkTaskSearch();}catch(_e){}});
        try{if(options.animate!==false&&typeof animateViewMount==='function')animateViewMount();}catch(_e){}
        return result;
      }
      const result=previousRender.apply(this,arguments);setTimeout(refreshSalesTaskNav,0);return result;
    };
  }
  if(typeof save==='function'){
    const previousSave=save;
    save=function(){const result=previousSave.apply(this,arguments);setTimeout(refreshSalesTaskNav,0);return result;};
  }
  setTimeout(()=>{refreshSalesTaskNav();if(isSalesAccount()&&typeof page!=='undefined'&&['ongoing','completed'].includes(page))renderAdmin(page,{preserveScroll:true,animate:false});},0);
})();

;
/* cargoLinkStep22ProjectTeamTabsAndWorkload */
(function(){
  if(window.__cargoLinkStep22Installed)return;
  window.__cargoLinkStep22Installed=true;

  if(typeof T!=='undefined'){
    Object.assign(T.en,{
      ongoingTaskCountSingular:'ongoing task',
      ongoingTaskCountPlural:'ongoing tasks'
    });
    Object.assign(T.zh,{
      ongoingTaskCountSingular:'个进行中任务',
      ongoingTaskCountPlural:'个进行中任务'
    });
  }

  const operationalDepts=['Manufacturing','Procurement','Quality Assurance','Logistics'];
  const groupKey=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const officeKey=v=>{try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const uniq=list=>[...new Set((list||[]).filter(Boolean))];
  function sourceForDept(dept){
    if(dept==='Manufacturing')return typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    if(dept==='Procurement')return typeof procurementTasks!=='undefined'?procurementTasks:[];
    if(dept==='Logistics')return typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    return [];
  }
  function allGroupEntries(task){const key=groupKey(task);return (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(x=>groupKey(x)===key);}
  function linkedRowsAnyOffice(task,dept){
    if(!task||dept==='Quality Assurance')return [];
    const key=groupKey(task),ids=new Set(allGroupEntries(task).map(x=>x.id).filter(Boolean));ids.add(task.id);ids.add(key);
    return sourceForDept(dept).filter(row=>(row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||''));
  }
  function hierarchySupervisor(task,dept){
    if(!task||!dept)return '';
    if(dept==='Quality Assurance'){
      let rep=task;try{if(typeof representativeTask==='function')rep=representativeTask(task)||task;}catch(_e){}
      if(rep?.qaQcSupervisor)return rep.qaQcSupervisor;
      return (rep?.qaQcAssignees||[]).find(name=>(typeof users!=='undefined'?users:[]).find(u=>u.u===name)?.position==='Supervisor')||'';
    }
    const rows=linkedRowsAnyOffice(task,dept);
    const explicit=rows.find(r=>r.supervisorAssignedTo)?.supervisorAssignedTo;
    if(explicit)return explicit;
    return rows.map(r=>r.assignedTo).find(name=>(typeof users!=='undefined'?users:[]).find(u=>u.u===name)?.position==='Supervisor')||'';
  }
  function hierarchyWorkers(task,dept){
    if(!task||!dept)return [];
    if(dept==='Quality Assurance'){
      let rep=task;try{if(typeof representativeTask==='function')rep=representativeTask(task)||task;}catch(_e){}
      if(Array.isArray(rep?.qaQcWorkers))return uniq(rep.qaQcWorkers);
      return uniq((rep?.qaQcAssignees||[]).filter(name=>(typeof users!=='undefined'?users:[]).find(u=>u.u===name)?.position==='Worker'));
    }
    return uniq(linkedRowsAnyOffice(task,dept).flatMap(r=>Array.isArray(r.workerAssignees)?r.workerAssignees:[]));
  }

  function projectIsOngoing(task){return !!task&&task.status!=='Completed'&&task.status!=='Cancelled'&&task.projectConfirmed!==false;}
  function representativeProjects(){
    const seen=new Set(),out=[];
    (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).forEach(task=>{
      const key=groupKey(task);if(!key||seen.has(key))return;seen.add(key);
      let rep=task;try{if(typeof representativeTask==='function')rep=representativeTask(task)||task;}catch(_e){}
      out.push(rep);
    });
    return out;
  }
  function staffOngoingCount(username,dept){
    if(!username||!dept)return 0;
    let count=0;
    representativeProjects().forEach(task=>{
      if(!projectIsOngoing(task))return;
      const supervisor=hierarchySupervisor(task,dept),workers=hierarchyWorkers(task,dept);
      if(supervisor===username||workers.includes(username))count++;
    });
    return count;
  }
  window.cargoLinkStaffOngoingCount=staffOngoingCount;
  function countText(count){
    if(typeof L!=='undefined'&&L==='zh')return `${count} ${tr('ongoingTaskCountPlural')}`;
    return `${count} ${tr(count===1?'ongoingTaskCountSingular':'ongoingTaskCountPlural')}`;
  }
  function addBadgeToLabel(label,username,dept){
    if(!label||!username)return;
    const b=label.querySelector('b');if(!b)return;
    b.querySelector('.staffLoadBadge')?.remove();
    const count=staffOngoingCount(username,dept);
    const badge=document.createElement('span');badge.className=`staffLoadBadge ${count>=4?'heavy':count>=2?'busy':''}`;badge.textContent=countText(count);b.appendChild(badge);
  }
  function decorateManagerAssignees(){
    const list=document.getElementById('managerTaskAssignList');if(!list)return;
    const dept=me?.dept||'';
    list.querySelectorAll('label.managerOption').forEach(label=>{const input=label.querySelector('input');if(input)addBadgeToLabel(label,input.value,dept);});
  }
  function decorateSupervisorWorkers(){
    const list=document.getElementById('supervisorWorkerList');if(!list)return;
    const dept=me?.dept||'';
    list.querySelectorAll('label.supervisorWorkerOption').forEach(label=>{const input=label.querySelector('input');if(input)addBadgeToLabel(label,input.value,dept);});
  }

  if(typeof renderManagerTaskAssignees==='function'){
    const previousRenderManagerAssignees=renderManagerTaskAssignees;
    renderManagerTaskAssignees=function(){const result=previousRenderManagerAssignees.apply(this,arguments);decorateManagerAssignees();return result;};
  }
  if(typeof openManagerTaskModal==='function'){
    const previousOpenManagerTaskModal=openManagerTaskModal;
    openManagerTaskModal=function(){const result=previousOpenManagerTaskModal.apply(this,arguments);requestAnimationFrame(decorateManagerAssignees);return result;};
  }
  if(typeof window.openSupervisorWorkerModal==='function'){
    const previousOpenSupervisorWorkerModal=window.openSupervisorWorkerModal;
    window.openSupervisorWorkerModal=function(){const result=previousOpenSupervisorWorkerModal.apply(this,arguments);requestAnimationFrame(decorateSupervisorWorkers);return result;};
  }

  // Make staff Task Centre tabs update the centre directly. This avoids the stacked
  // renderAdmin wrappers that could prevent Manufacturing Supervisors from opening Requires Attention.
  window.setCargoLinkStaffTaskTab=function(tab){
    const normalized=['attention','ongoing','completed'].includes(tab)?tab:'ongoing';
    if(typeof window.cargoLinkStaffTaskCentreHTML!=='function')return;
    const content=document.getElementById('content');if(!content)return;
    content.innerHTML=window.cargoLinkStaffTaskCentreHTML(normalized);
    try{if(typeof page!=='undefined')page=normalized==='completed'?'completed':'ongoing';}catch(_e){}
    try{if(typeof setActive==='function')setActive(normalized==='completed'?'completed':'ongoing');}catch(_e){}
    try{if(typeof persistViewState==='function')persistViewState();}catch(_e){}
    requestAnimationFrame(()=>{try{if(typeof window.installCargoLinkTaskSearch==='function')window.installCargoLinkTaskSearch();}catch(_e){}});
  };

  function deptFromCard(card){
    const text=(card?.querySelector('.projectTeamDeptHead b')?.textContent||'').trim().toLowerCase();
    if(/manufact|生产|制造/.test(text))return 'Manufacturing';
    if(/procure|采购/.test(text))return 'Procurement';
    if(/qa|quality|质检|质量/.test(text))return 'Quality Assurance';
    if(/logistic|物流/.test(text))return 'Logistics';
    if(/sales|销售/.test(text))return 'Sales';
    return '';
  }
  function personHTML(name){
    const display=String(name||'-');
    return `<span class="projectTeamPerson" title="${escapeHtml(display)}"><span class="projectTeamInitial">${escapeHtml(display.slice(0,1).toUpperCase())}</span><span class="projectTeamPersonName">${escapeHtml(display)}</span></span>`;
  }
  function workerNodeHTML(workers){
    return `<div class="projectTeamArrow">↓</div><div class="projectTeamNode projectTeamWorkerNode"><span class="projectTeamRole">${escapeHtml(tr('worker'))}</span><div class="projectTeamNames">${workers.map(personHTML).join('')}</div></div>`;
  }
  function currentKeyInfoTask(){
    try{return typeof currentTaskRoom==='function'?currentTaskRoom():null;}catch(_e){return null;}
  }
  function addWorkersToProjectTeam(){
    const task=currentKeyInfoTask();if(!task)return;
    document.querySelectorAll('.projectTeamDept').forEach(card=>{
      const dept=deptFromCard(card);if(!operationalDepts.includes(dept))return;
      const hierarchy=card.querySelector('.projectTeamHierarchy');if(!hierarchy)return;
      hierarchy.querySelectorAll('.projectTeamWorkerNode').forEach(n=>{const prev=n.previousElementSibling;if(prev?.classList.contains('projectTeamArrow'))prev.remove();n.remove();});
      const workers=hierarchyWorkers(task,dept);if(!workers.length)return;
      hierarchy.insertAdjacentHTML('beforeend',workerNodeHTML(workers));
    });
  }
  if(typeof window.renderTaskKeyInfoModal==='function'){
    const previousKeyInfo=window.renderTaskKeyInfoModal;
    window.renderTaskKeyInfoModal=renderTaskKeyInfoModal=function(){const result=previousKeyInfo.apply(this,arguments);requestAnimationFrame(addWorkersToProjectTeam);return result;};
  }
  document.addEventListener('click',e=>{if(e.target?.closest?.('[onclick*="renderTaskKeyInfoModal"],[onclick*="openTaskKeyInfo"]'))setTimeout(addWorkersToProjectTeam,50);},true);
})();

;
/* cargoLinkStep23ProjectDeletePatch */
(function(){
  if(window.__cargoLinkStep23ProjectDeletePatch)return;
  window.__cargoLinkStep23ProjectDeletePatch=true;

  if(typeof T!=='undefined'){
    Object.assign(T.en,{
      deleteProject:'Delete Project',
      confirmDeleteProject:'Delete this project? This will permanently remove the project and its linked department tasks, calendar entries, project files and project history. This action cannot be undone.'
    });
    Object.assign(T.zh,{
      deleteProject:'删除项目',
      confirmDeleteProject:'确定删除此项目吗？这将永久删除该项目，以及相关部门任务、日历记录、项目文件和项目历史。此操作无法撤销。'
    });
  }

  function privilegedProjectDeleter(){
    try{
      return (typeof isAdminUser==='function'&&isAdminUser()) ||
             (typeof isGeneralManagerUser==='function'&&isGeneralManagerUser()) ||
             (typeof isSalesUser==='function'&&isSalesUser());
    }catch(_e){
      const dept=String(window.me?.dept||'').trim();
      const user=String(window.me?.u||'').trim();
      return user==='Admin'||dept==='Admin'||dept==='General Manager'||dept==='Sales';
    }
  }
  window.canDeleteCargoLinkProject=privilegedProjectDeleter;

  // Admin, General Manager and Sales accounts may delete any project visible to them,
  // regardless of whether the project is ongoing, confirmed or completed.
  window.canDeleteSalesTask=function(task){return !!task&&privilegedProjectDeleter();};
  window.canDeleteCompletedSalesTask=function(task){return !!task&&privilegedProjectDeleter();};
  try{canDeleteSalesTask=window.canDeleteSalesTask;}catch(_e){}
  try{canDeleteCompletedSalesTask=window.canDeleteCompletedSalesTask;}catch(_e){}

  window.deleteSalesProjectTask=function(taskId){
    const task=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(t=>t.id===taskId);
    if(!task||!privilegedProjectDeleter())return;
    const projectLabel=[task.projectId,task.title].filter(Boolean).join(' · ');
    const warning=(typeof tr==='function'?tr('confirmDeleteProject'):'Delete this project? This action cannot be undone.');
    const message=projectLabel?`${projectLabel}\n\n${warning}`:warning;
    if(typeof openConfirm!=='function')return;
    openConfirm(message,()=>{
      const groupKey=task.groupId||task.id;
      salesProjectTasks=salesProjectTasks.filter(t=>(t.groupId||t.id)!==groupKey);
      if(typeof manufacturingTasks!=='undefined')manufacturingTasks=manufacturingTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
      if(typeof procurementTasks!=='undefined')procurementTasks=procurementTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
      if(typeof logisticsTasks!=='undefined')logisticsTasks=logisticsTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
      try{if(typeof clearProjectAutoCalendarEntries==='function')clearProjectAutoCalendarEntries(groupKey);}catch(_e){}
      try{if(typeof calItems!=='undefined')calItems=calItems.filter(item=>item.projectGroupId!==groupKey);}catch(_e){}
      try{if(typeof logisticsMilestoneNotifications!=='undefined')logisticsMilestoneNotifications=logisticsMilestoneNotifications.filter(alert=>alert.projectGroupId!==groupKey);}catch(_e){}
      try{if(typeof taskWorkspaces!=='undefined')delete taskWorkspaces[groupKey];}catch(_e){}
      try{if(typeof clearTaskRoomDraft==='function')clearTaskRoomDraft(groupKey,'all');}catch(_e){}
      try{if(typeof currentTaskRoomId!=='undefined'&&currentTaskRoomId&&salesProjectTasks.every(t=>t.id!==currentTaskRoomId))currentTaskRoomId=null;}catch(_e){}
      try{if(typeof currentBindClientTaskId!=='undefined'&&currentBindClientTaskId&&salesProjectTasks.every(t=>t.id!==currentBindClientTaskId))currentBindClientTaskId=null;}catch(_e){}
      try{if(typeof salesEditId!=='undefined'&&salesEditId&&salesProjectTasks.every(t=>t.id!==salesEditId))salesEditId=null;}catch(_e){}
      if(typeof save==='function')save();
      try{
        if(typeof page!=='undefined'&&page==='taskRoom')renderAdmin((typeof isAdminUser==='function'&&isAdminUser())?'ongoing':'dash');
        else if(typeof renderAdmin==='function')renderAdmin(typeof page!=='undefined'?page:'dash');
      }catch(_e){if(typeof renderAdmin==='function')renderAdmin('dash');}
      try{if(typeof showSuccessToast==='function')showSuccessToast(L==='zh'?'项目已删除。':'Project deleted.');}catch(_e){}
    });
  };
  try{deleteSalesProjectTask=window.deleteSalesProjectTask;}catch(_e){}

  function taskIdFromCard(card){
    const raw=card?.getAttribute?.('onclick')||'';
    const match=raw.match(/openTaskWorkspace\(['\"]([^'\"]+)['\"]\)/);
    return match?match[1]:'';
  }

  function decorateProjectDeleteControls(){
    if(!privilegedProjectDeleter())return;
    const label=(typeof tr==='function'?tr('deleteProject'):(L==='zh'?'删除项目':'Delete Project'));

    // Rename existing project-delete buttons without affecting department task deletion buttons.
    document.querySelectorAll('button[onclick*="deleteSalesProjectTask"]').forEach(btn=>{
      btn.textContent=label;
      btn.classList.add('cargoProjectDeleteBtn');
    });

    // Admin/GM task-centre cards do not natively include a project delete action.
    document.querySelectorAll('.deptTaskCard').forEach(card=>{
      const taskId=taskIdFromCard(card);if(!taskId)return;
      const actions=card.querySelector('.deptTaskActions');if(!actions)return;
      if(actions.querySelector('button[onclick*="deleteSalesProjectTask"]'))return;
      const btn=document.createElement('button');
      btn.type='button';btn.className='btn mini alt cargoProjectDeleteBtn';btn.textContent=label;
      btn.onclick=function(e){e.preventDefault();e.stopPropagation();window.deleteSalesProjectTask(taskId);};
      actions.appendChild(btn);
    });

    // Always provide the action inside an opened project workspace as well.
    try{
      if(typeof page!=='undefined'&&page==='taskRoom'&&typeof currentTaskRoom==='function'){
        const task=currentTaskRoom();
        const actions=document.querySelector('.taskSummaryBar .workspaceSummaryActions');
        if(task&&actions&&!actions.querySelector('.cargoProjectDeleteBtn')){
          const btn=document.createElement('button');
          btn.type='button';btn.className='btn mini alt cargoProjectDeleteBtn';btn.textContent=label;
          btn.onclick=function(e){e.preventDefault();e.stopPropagation();window.deleteSalesProjectTask(task.id);};
          actions.insertBefore(btn,actions.firstChild);
        }
      }
    }catch(_e){}
  }
  window.decorateCargoLinkProjectDeleteControls=decorateProjectDeleteControls;

  if(typeof renderAdmin==='function'){
    const step23RenderAdmin=renderAdmin;
    renderAdmin=function(){
      const result=step23RenderAdmin.apply(this,arguments);
      requestAnimationFrame(decorateProjectDeleteControls);
      setTimeout(decorateProjectDeleteControls,60);
      return result;
    };
    window.renderAdmin=renderAdmin;
  }
  setTimeout(decorateProjectDeleteControls,0);
})();

;
/* cargoLinkStep24OversightPatch */
(function(){
  if(window.__cargoLinkStep24OversightPatch)return;
  window.__cargoLinkStep24OversightPatch=true;
  if(typeof T!=='undefined'){
    Object.assign(T.en,{
      gmOpenProject:'Open Project',gmOversight:'Office Oversight',
      adminEditTeam:'Edit Team Assignment',adminAssignTeam:'Assign Team',
      adminChooseSupervisor:'Supervisor',adminChooseWorkers:'Workers',
      adminWorkersOptional:'Workers are optional. If no Worker is selected, the Supervisor can assign a Worker later or handle the task personally.',
      adminTeamSaved:'Team assignment updated.',adminSupervisorRequired:'Select one Supervisor before saving.'
    });
    Object.assign(T.zh,{
      gmOpenProject:'打开项目',gmOversight:'办公室监督',
      adminEditTeam:'编辑团队分配',adminAssignTeam:'分配团队',
      adminChooseSupervisor:'主管',adminChooseWorkers:'员工',
      adminWorkersOptional:'员工为可选项。如未选择员工，主管之后可再分配员工，或选择亲自处理任务。',
      adminTeamSaved:'团队分配已更新。',adminSupervisorRequired:'保存前请选择一名主管。'
    });
  }

  const operationalDepts=['Manufacturing','Procurement','Quality Assurance','Logistics'];
  const uniq=list=>[...new Set((list||[]).filter(Boolean))];
  const isGM=()=>typeof me!=='undefined'&&!!me&&String(me.dept||'').trim()==='General Manager';
  const isAdmin=()=>{try{return typeof isAdminUser==='function'&&isAdminUser();}catch(_e){return typeof me!=='undefined'&&!!me&&(String(me.dept||'')==='Admin'||String(me.u||'')==='Admin');}};
  const gmNames=(task)=>uniq((typeof users!=='undefined'?users:[]).filter(u=>String(u.dept||'').trim()==='General Manager'&&u.role!=='Client'&&(!task||clGmProjectInOffice(task,u.office))).map(u=>u.u));
  const gkey=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const off=v=>{try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  function rep(task){try{return typeof representativeTask==='function'?(representativeTask(task)||task):task;}catch(_e){return task;}}
  function deptFor(task){
    let stage='';try{stage=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'Inquiry');}catch(_e){stage=task?.cargoStatus||'Inquiry';}
    if(stage==='Manufacturing')return 'Manufacturing';
    if(stage==='Procurement')return 'Procurement';
    if(stage==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage))return 'Logistics';
    return '';
  }
  function projectOffices(task){
    const raw=[];
    if(Array.isArray(task?.targetOffices))raw.push(...task.targetOffices);
    if(task?.assignedOffice)raw.push(task.assignedOffice);
    if(task?.office)raw.push(task.office);
    return uniq(raw.map(off).filter(Boolean));
  }
  function sourceFor(dept){
    if(dept==='Manufacturing')return typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    if(dept==='Procurement')return typeof procurementTasks!=='undefined'?procurementTasks:[];
    if(dept==='Logistics')return typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    return [];
  }
  function setSource(dept,rows){
    if(dept==='Manufacturing')manufacturingTasks=rows;
    else if(dept==='Procurement')procurementTasks=rows;
    else if(dept==='Logistics')logisticsTasks=rows;
  }
  function linkedRows(task,dept){
    const key=gkey(task);const ids=new Set((typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(x=>gkey(x)===key).map(x=>x.id).filter(Boolean));ids.add(task?.id);ids.add(key);
    return sourceFor(dept).filter(row=>(row?.linkedSalesGroupId||'')===key||ids.has(row?.linkedSalesTaskId||''));
  }
  function existingTeam(task,dept){
    const r=rep(task);
    if(dept==='Quality Assurance'){
      const supervisor=r?.qaQcSupervisor||(r?.qaQcAssignees||[]).find(name=>(users||[]).find(u=>u.u===name)?.position==='Supervisor')||'';
      const workers=Array.isArray(r?.qaQcWorkers)?r.qaQcWorkers:(r?.qaQcAssignees||[]).filter(name=>(users||[]).find(u=>u.u===name)?.position==='Worker');
      return {supervisor,workers:uniq(workers),personal:!!r?.qaQcSupervisorHandlingPersonally};
    }
    const rows=linkedRows(task,dept);
    const supervisor=rows.find(x=>x.supervisorAssignedTo)?.supervisorAssignedTo||rows.map(x=>x.assignedTo).find(name=>(users||[]).find(u=>u.u===name)?.position==='Supervisor')||'';
    const workers=uniq(rows.flatMap(x=>Array.isArray(x.workerAssignees)?x.workerAssignees:[]).concat(rows.map(x=>x.assignedTo).filter(name=>(users||[]).find(u=>u.u===name)?.position==='Worker')));
    const personal=rows.some(x=>x.supervisorHandlingPersonally&&(x.supervisorAssignedTo===supervisor||x.assignedTo===supervisor));
    return {supervisor,workers,personal};
  }
  function workload(name,dept){try{return typeof window.cargoLinkStaffOngoingCount==='function'?window.cargoLinkStaffOngoingCount(name,dept):0;}catch(_e){return 0;}}
  function workloadText(count){return (typeof L!=='undefined'&&L==='zh')?`${count} 个进行中任务`:`${count} ongoing task${count===1?'':'s'}`;}
  function candidates(task,dept,position){
    const offices=projectOffices(task);
    return (typeof users!=='undefined'?users:[]).filter(u=>u.role!=='Client'&&u.dept===dept&&(u.position||'Worker')===position&&(!offices.length||offices.includes(off(u.office)))).sort((a,b)=>workload(a.u,dept)-workload(b.u,dept)||String(a.u).localeCompare(String(b.u)));
  }

  // General Manager is a core participant in every project and may open every project workspace.
  if(typeof canAccessSalesTask==='function'){
    const previousCanAccessSalesTask=canAccessSalesTask;
    canAccessSalesTask=function(task){if(isGM()&&task)return true;return previousCanAccessSalesTask.apply(this,arguments);};
  }
  if(typeof taskCoreParticipants==='function'){
    const previousTaskCoreParticipants=taskCoreParticipants;
    taskCoreParticipants=function(task){return uniq([...(previousTaskCoreParticipants.apply(this,arguments)||[]),...gmNames(task)]);};
  }
  if(typeof workspaceParticipants==='function'){
    const previousWorkspaceParticipants=workspaceParticipants;
    workspaceParticipants=function(task){return uniq([...(previousWorkspaceParticipants.apply(this,arguments)||[]),...gmNames(task)]);};
  }
  if(typeof userHandlesProjectTask==='function'){
    const previousUserHandlesProjectTask=userHandlesProjectTask;
    userHandlesProjectTask=function(task,owner){const username=owner||((typeof calendarOwner==='function')?calendarOwner():'');const user=(typeof users!=='undefined'?users:[]).find(u=>u.u===username);if(task&&user?.dept==='General Manager')return true;return previousUserHandlesProjectTask.apply(this,arguments);};
  }

  // Admin hierarchy-aware editor: one Supervisor, zero or more Workers.
  let adminEditTaskId='';
  function findTask(id){return (typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(x=>x.id===id)||(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(x=>gkey(x)===id)||null;}
  function closeAdminEdit(){document.getElementById('adminTaskAssignmentModal')?.classList.remove('show');adminEditTaskId='';}
  window.adminOpenTaskAssignment=function(taskId){
    if(!isAdmin())return;
    const task=findTask(taskId);if(!task)return;
    const dept=deptFor(task);if(!operationalDepts.includes(dept))return;
    adminEditTaskId=task.id;
    const current=existingTeam(task,dept),supervisors=candidates(task,dept,'Supervisor'),workers=candidates(task,dept,'Worker');
    const title=document.getElementById('adminTaskAssignmentTitle');if(title)title.textContent=`${typeof tr==='function'?tr(current.supervisor?'adminEditTeam':'adminAssignTeam'):'Edit Team'} · ${typeof displayDept==='function'?displayDept(dept):dept}`;
    const meta=document.getElementById('adminTaskAssignmentMeta');if(meta)meta.textContent=`${task.projectId||'-'} · ${task.title||''}`;
    const list=document.getElementById('adminTaskAssignmentList');
    if(list){
      const supHtml=supervisors.length?supervisors.map(u=>`<label class="adminTaskAssignmentOption step24AdminRadio"><input type="radio" name="step24AdminSupervisor" value="${escapeHtml(u.u)}" ${current.supervisor===u.u?'checked':''}><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(displayOffice(u.office||''))} · ${escapeHtml(workloadText(workload(u.u,dept)))}</small></span></label>`).join(''):`<p class="muted">${escapeHtml(typeof tr==='function'?tr('noManagersAvailable'):'No Supervisor available.')}</p>`;
      const workerHtml=workers.length?workers.map(u=>`<label class="adminTaskAssignmentOption"><input type="checkbox" data-step24-worker="1" value="${escapeHtml(u.u)}" ${current.workers.includes(u.u)?'checked':''}><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(displayOffice(u.office||''))} · ${escapeHtml(workloadText(workload(u.u,dept)))}</small></span></label>`).join(''):`<p class="muted">${escapeHtml(typeof tr==='function'?tr('noWorkersAvailable'):'No Worker accounts available.')}</p>`;
      list.innerHTML=`<div class="step24AdminSection">${escapeHtml(tr('adminChooseSupervisor'))}</div>${supHtml}<div class="step24AdminSection">${escapeHtml(tr('adminChooseWorkers'))}</div>${workerHtml}<div class="step24AdminHint">${escapeHtml(tr('adminWorkersOptional'))}</div>`;
    }
    const msg=document.getElementById('adminTaskAssignmentMsg');if(msg){msg.style.display='none';msg.textContent='';}
    const oldSave=document.getElementById('adminTaskAssignmentSave');
    if(oldSave){const fresh=oldSave.cloneNode(true);oldSave.replaceWith(fresh);fresh.disabled=!supervisors.length;fresh.textContent=typeof tr==='function'?tr('saveChanges'):'Save Changes';fresh.addEventListener('click',saveAdminTeam);}
    document.getElementById('adminTaskAssignmentModal')?.classList.add('show');
  };
  function saveAdminTeam(){
    if(!isAdmin())return;
    const task=findTask(adminEditTaskId);if(!task)return;
    const dept=deptFor(task);if(!dept)return;
    const supervisor=document.querySelector('#adminTaskAssignmentList input[name="step24AdminSupervisor"]:checked')?.value||'';
    const workers=[...document.querySelectorAll('#adminTaskAssignmentList input[data-step24-worker="1"]:checked')].map(x=>x.value);
    const msg=document.getElementById('adminTaskAssignmentMsg');
    if(!supervisor){if(msg){msg.style.display='block';msg.textContent=tr('adminSupervisorRequired');}return;}
    const current=existingTeam(task,dept),key=gkey(task),stamp=typeof nowStamp==='function'?nowStamp():new Date().toISOString();
    if(dept==='Quality Assurance'){
      (salesProjectTasks||[]).forEach(entry=>{if(gkey(entry)!==key)return;entry.qaQcSupervisor=supervisor;entry.qaQcWorkers=[...workers];entry.qaQcAssignees=uniq([supervisor,...workers]);entry.qaQcWorkerAssignedAt=workers.length?stamp:'';entry.qaQcWorkerAssignedBy=workers.length?(me?.u||'Admin'):'';if(supervisor!==current.supervisor||workers.length){entry.qaQcSupervisorHandlingPersonally=false;entry.qaQcSupervisorHandlingPersonallyAt='';entry.qaQcSupervisorHandlingPersonallyBy='';}});
    }else{
      let rows=linkedRows(task,dept);
      if(!rows.length){
        const supUser=(users||[]).find(u=>u.u===supervisor)||{};
        const row={id:`${dept==='Manufacturing'?'MFG':dept==='Procurement'?'PRC':'LOG'}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,title:task.title,salesProjectId:task.projectId,linkedSalesTaskId:task.id,linkedSalesGroupId:key,assignedTo:supervisor,supervisorAssignedTo:supervisor,workerAssignees:[...workers],workerAssignedAt:workers.length?stamp:'',workerAssignedBy:workers.length?(me?.u||'Admin'):'',assignmentTier:workers.length?'SupervisorToWorker':'ManagerToSupervisor',createdBy:me?.u||'Admin',createdAt:stamp,office:supUser.office||task.assignedOffice||'',deadline:task.deadline,details:task.details,status:'Ongoing',projectConfirmed:true,supervisorHandlingPersonally:false};
        const source=[...sourceFor(dept),row];setSource(dept,source);rows=[row];
      }else{
        rows.forEach(row=>{const assigned=(users||[]).find(u=>u.u===row.assignedTo);if(!row.assignedTo||['Supervisor','Worker'].includes(assigned?.position||''))row.assignedTo=supervisor;row.supervisorAssignedTo=supervisor;row.workerAssignees=[...workers];row.workerAssignedAt=workers.length?stamp:'';row.workerAssignedBy=workers.length?(me?.u||'Admin'):'';row.assignmentTier=workers.length?'SupervisorToWorker':'ManagerToSupervisor';if(supervisor!==current.supervisor||workers.length){row.supervisorHandlingPersonally=false;row.supervisorHandlingPersonallyAt='';row.supervisorHandlingPersonallyBy='';}});
      }
    }
    try{const ws=typeof getTaskWorkspace==='function'?getTaskWorkspace(key):null;if(ws){ws.extraParticipants=Array.isArray(ws.extraParticipants)?ws.extraParticipants:[];[supervisor,...workers].forEach(name=>{if(name&&!ws.extraParticipants.includes(name))ws.extraParticipants.push(name);});}}catch(_e){}
    try{if(typeof addCargoUpdate==='function')addCargoUpdate(task,{type:'adminTeamAssignment',stage:typeof taskCargoStatus==='function'?taskCargoStatus(task):task.cargoStatus||'',admin:me?.u||'Admin',supervisor,workers:[...workers],department:dept});}catch(_e){}
    const result=typeof save==='function'?save():{ok:true};if(result?.ok===false){if(msg){msg.style.display='block';msg.textContent=(typeof L!=='undefined'&&L==='zh')?'分配无法保存，请重试。':'Assignment could not be saved. Please try again.';}return;}
    if(typeof showSuccessToast==='function')showSuccessToast(tr('adminTeamSaved'));
    closeAdminEdit();
    if(typeof renderAdmin==='function')renderAdmin(typeof page!=='undefined'?page:'ongoing',{preserveScroll:true,animate:false});
  }

  if(typeof cargoUpdateTitle==='function'){
    const previousCargoUpdateTitle=cargoUpdateTitle;
    cargoUpdateTitle=function(entry){if(entry?.type==='adminTeamAssignment')return (typeof L!=='undefined'&&L==='zh')?'管理员更新团队分配':'Admin updated team assignment';return previousCargoUpdateTitle.apply(this,arguments);};
  }
  if(typeof cargoUpdateMeta==='function'){
    const previousCargoUpdateMeta=cargoUpdateMeta;
    cargoUpdateMeta=function(entry){if(entry?.type==='adminTeamAssignment'){const rows=[`${typeof tr==='function'?tr('adminTitle'):'Admin'}: ${entry.admin||'-'}`,`${typeof tr==='function'?tr('supervisor'):'Supervisor'}: ${entry.supervisor||'-'}`,`${typeof tr==='function'?tr('worker'):'Worker'}: ${(entry.workers||[]).join(' / ')||'-'}`,`${typeof tr==='function'?tr('dept'):'Department'}: ${typeof displayDept==='function'?displayDept(entry.department||''):entry.department||'-'}`];return rows.map(escapeHtml).join('<br>');}return previousCargoUpdateMeta.apply(this,arguments);};
  }

  function taskIdFromGMCard(card){const btn=card?.querySelector('button[onclick*="downloadProjectReportPDF"]');const raw=btn?.getAttribute('onclick')||'';const m=raw.match(/downloadProjectReportPDF\(['\"]([^'\"]+)['\"]\)/);return m?m[1]:'';}
  function decorateGMProjects(){
    if(!isGM())return;
    const hero=document.querySelector('.gmHero p');if(hero)hero.textContent=(typeof L!=='undefined'&&L==='zh')?'查看并打开分配至本办公室的 CargoLink 项目。':'View and open CargoLink projects assigned to your office.';
    document.querySelectorAll('.gmProjectCard').forEach(card=>{
      const id=taskIdFromGMCard(card);if(!id)return;
      const meta=card.querySelector('.gmProjectMeta');const first=meta?.querySelector('span');if(first){first.textContent=tr('gmOversight');first.classList.add('gmOversightChip');}
      const actions=card.querySelector('.gmProjectActions');if(!actions)return;
      if(!actions.querySelector('.step24GMOpen')){const open=document.createElement('button');open.type='button';open.className='btn mini step24GMOpen';open.textContent=tr('gmOpenProject');open.onclick=e=>{e.preventDefault();e.stopPropagation();if(typeof openTaskWorkspace==='function')openTaskWorkspace(id);};actions.appendChild(open);}
      if(!actions.querySelector('.cargoProjectDeleteBtn')){const del=document.createElement('button');del.type='button';del.className='btn mini alt cargoProjectDeleteBtn';del.textContent=typeof tr==='function'?tr('deleteProject'):'Delete Project';del.onclick=e=>{e.preventDefault();e.stopPropagation();if(typeof window.deleteSalesProjectTask==='function')window.deleteSalesProjectTask(id);};actions.appendChild(del);}
    });
  }
  function dedupeDeleteButtons(){
    document.querySelectorAll('.deptTaskActions,.workspaceSummaryActions,.projectCardActionBtns,.gmProjectActions').forEach(actions=>{
      const buttons=[...actions.querySelectorAll('.cargoProjectDeleteBtn,button[onclick*="deleteSalesProjectTask"]')];
      if(buttons.length<=1)return;
      const keeper=buttons[0];buttons.slice(1).forEach(btn=>{if(btn!==keeper)btn.remove();});
    });
  }
  function decorateAdminWorkspace(){
    if(!isAdmin()||typeof page==='undefined'||page!=='taskRoom'||typeof currentTaskRoom!=='function')return;
    const task=currentTaskRoom();if(!task||!deptFor(task))return;
    const actions=document.querySelector('.taskSummaryBar .workspaceSummaryActions');if(!actions||actions.querySelector('.step24AdminWorkspaceBtn'))return;
    const btn=document.createElement('button');btn.type='button';btn.className='btn mini alt step24AdminWorkspaceBtn';btn.textContent=tr('adminEditTeam');btn.onclick=e=>{e.preventDefault();e.stopPropagation();window.adminOpenTaskAssignment(task.id);};actions.insertBefore(btn,actions.firstChild);
  }
  function postDecorate(){
    decorateGMProjects();decorateAdminWorkspace();dedupeDeleteButtons();
    if(isAdmin())document.querySelectorAll('.deptTaskActions button[onclick*="adminOpenTaskAssignment"]').forEach(btn=>{btn.textContent=tr('adminEditTeam');});
  }

  // GM's original dashboard renderer intentionally blocked taskRoom. Temporarily bypass the
  // GM-only page shell when opening a project, then restore the GM navigation afterwards.
  if(typeof renderAdmin==='function'){
    const previousRenderAdmin=renderAdmin;
    renderAdmin=function(p,options={}){
      let result;
      if(isGM()&&p==='taskRoom'&&typeof window.isGeneralManagerUser==='function'){
        const detector=window.isGeneralManagerUser;
        try{window.isGeneralManagerUser=()=>false;result=previousRenderAdmin(p,options);}finally{window.isGeneralManagerUser=detector;try{if(typeof configureNav==='function')configureNav();}catch(_e){}}
      }else result=previousRenderAdmin(p,options);
      requestAnimationFrame(postDecorate);setTimeout(postDecorate,90);return result;
    };
    window.renderAdmin=renderAdmin;
  }

  // Step 23's decorator can run repeatedly; observe the content area and collapse accidental duplicates.
  const content=document.getElementById('content');
  if(content&&'MutationObserver'in window){let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;postDecorate();});}).observe(content,{childList:true,subtree:true});}
  setTimeout(postDecorate,0);
})();

;
/* cargoLinkStep25AdminTeamPatch */
(function(){
  if(window.__cargoLinkStep25AdminTeamPatch)return;
  window.__cargoLinkStep25AdminTeamPatch=true;

  const depts=['Manufacturing','Procurement','Quality Assurance','Logistics'];
  const uniq=a=>[...new Set((a||[]).filter(Boolean))];
  const isAdmin=()=>{try{if(typeof isAdminUser==='function'&&isAdminUser())return true;}catch(_e){}return !!(typeof me!=='undefined'&&me&&(String(me.dept||'').trim()==='Admin'||String(me.u||'').trim()==='Admin'));};
  const groupKey=t=>{try{return typeof taskGroupKey==='function'?taskGroupKey(t):(t?.groupId||t?.id||'');}catch(_e){return t?.groupId||t?.id||'';}};
  const officeKey=v=>{try{return typeof officeBase==='function'?officeBase(v):String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}catch(_e){return String(v||'').replace(/[^A-Za-z]/g,'').toUpperCase();}};
  const stamp=()=>{try{return typeof nowStamp==='function'?nowStamp():new Date().toISOString();}catch(_e){return new Date().toISOString();}};
  const esc=v=>typeof escapeHtml==='function'?escapeHtml(String(v??'')):String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labelDept=d=>{try{return typeof displayDept==='function'?displayDept(d):d;}catch(_e){return d;}};
  const labelOffice=o=>{try{return typeof displayOffice==='function'?displayOffice(o):o;}catch(_e){return o;}};
  const workload=(name,dept)=>{try{return typeof window.cargoLinkStaffOngoingCount==='function'?window.cargoLinkStaffOngoingCount(name,dept):0;}catch(_e){return 0;}};
  const workloadText=n=>(typeof L!=='undefined'&&L==='zh')?`${n} 个进行中任务`:`${n} ongoing task${n===1?'':'s'}`;

  function activeDept(task){
    let s='';try{s=typeof taskCargoStatus==='function'?taskCargoStatus(task):(task?.cargoStatus||'');}catch(_e){s=task?.cargoStatus||'';}
    if(s==='Manufacturing')return 'Manufacturing';
    if(s==='Procurement')return 'Procurement';
    if(s==='QA/QC')return 'Quality Assurance';
    if(['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'].includes(s))return 'Logistics';
    return '';
  }
  function sources(){return [
    ['Manufacturing',typeof manufacturingTasks!=='undefined'?manufacturingTasks:[]],
    ['Procurement',typeof procurementTasks!=='undefined'?procurementTasks:[]],
    ['Logistics',typeof logisticsTasks!=='undefined'?logisticsTasks:[]]
  ];}
  function resolveSalesTask(ref){
    if(!ref)return null;
    if(typeof ref==='object'&&ref.id){
      const direct=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(x=>x.id===ref.id);
      if(direct)return direct;
      ref=ref.id;
    }
    const sales=typeof salesProjectTasks!=='undefined'?salesProjectTasks:[];
    let task=sales.find(x=>x.id===ref)||sales.find(x=>groupKey(x)===ref);
    if(task)return task;
    for(const [,rows] of sources()){
      const row=(rows||[]).find(x=>x.id===ref);
      if(!row)continue;
      task=sales.find(x=>x.id===row.linkedSalesTaskId)||sales.find(x=>groupKey(x)===(row.linkedSalesGroupId||''));
      if(task)return task;
    }
    try{
      const room=typeof currentTaskRoom==='function'?currentTaskRoom():null;
      if(room&&(room.id===ref||groupKey(room)===ref))return room;
    }catch(_e){}
    return null;
  }
  function projectOffices(task){
    const key=groupKey(task), sales=typeof salesProjectTasks!=='undefined'?salesProjectTasks:[];
    const group=sales.filter(x=>groupKey(x)===key);const all=[task,...group];const set=new Set();
    all.forEach(x=>{if(!x)return;(x.targetOffices||[]).forEach(v=>set.add(officeKey(v)));if(x.assignedOffice)set.add(officeKey(x.assignedOffice));if(x.office)set.add(officeKey(x.office));});
    set.delete('');return [...set];
  }
  function sourceFor(dept){
    if(dept==='Manufacturing')return typeof manufacturingTasks!=='undefined'?manufacturingTasks:[];
    if(dept==='Procurement')return typeof procurementTasks!=='undefined'?procurementTasks:[];
    if(dept==='Logistics')return typeof logisticsTasks!=='undefined'?logisticsTasks:[];
    return [];
  }
  function setSource(dept,rows){
    if(dept==='Manufacturing')manufacturingTasks=rows;
    else if(dept==='Procurement')procurementTasks=rows;
    else if(dept==='Logistics')logisticsTasks=rows;
  }
  function linkedRows(task,dept){
    const key=groupKey(task),sales=typeof salesProjectTasks!=='undefined'?salesProjectTasks:[];
    const ids=new Set(sales.filter(x=>groupKey(x)===key).map(x=>x.id).filter(Boolean));ids.add(task?.id);ids.add(key);
    return sourceFor(dept).filter(r=>(r?.linkedSalesGroupId||'')===key||ids.has(r?.linkedSalesTaskId||''));
  }
  function team(task,dept){
    const sales=typeof salesProjectTasks!=='undefined'?salesProjectTasks:[], us=typeof users!=='undefined'?users:[];
    if(dept==='Quality Assurance'){
      const reps=sales.filter(x=>groupKey(x)===groupKey(task));const r=reps.find(x=>x.qaQcSupervisor||x.qaQcAssignees?.length)||task;
      const supervisor=r?.qaQcSupervisor||(r?.qaQcAssignees||[]).find(n=>us.find(u=>u.u===n)?.position==='Supervisor')||'';
      const workers=uniq(Array.isArray(r?.qaQcWorkers)?r.qaQcWorkers:(r?.qaQcAssignees||[]).filter(n=>us.find(u=>u.u===n)?.position==='Worker'));
      return {supervisor,workers};
    }
    const rows=linkedRows(task,dept);
    const supervisor=rows.find(r=>r.supervisorAssignedTo)?.supervisorAssignedTo||rows.map(r=>r.assignedTo).find(n=>us.find(u=>u.u===n)?.position==='Supervisor')||'';
    const workers=uniq(rows.flatMap(r=>Array.isArray(r.workerAssignees)?r.workerAssignees:[]).concat(rows.map(r=>r.assignedTo).filter(n=>us.find(u=>u.u===n)?.position==='Worker')));
    return {supervisor,workers};
  }
  function staff(task,dept,position){
    const offices=projectOffices(task),us=typeof users!=='undefined'?users:[];
    return us.filter(u=>u.role!=='Client'&&u.dept===dept&&(u.position||'Worker')===position&&(!offices.length||offices.includes(officeKey(u.office))))
      .sort((a,b)=>workload(a.u,dept)-workload(b.u,dept)||String(a.u).localeCompare(String(b.u)));
  }

  let editTaskId='', editDept='';
  function modal(){return document.getElementById('adminTaskAssignmentModal');}
  function close(){modal()?.classList.remove('show');editTaskId='';editDept='';}
  function message(txt){const el=document.getElementById('adminTaskAssignmentMsg');if(el){el.style.display='block';el.textContent=txt;}}
  function hideMessage(){const el=document.getElementById('adminTaskAssignmentMsg');if(el){el.style.display='none';el.textContent='';}}
  function renderEditor(){
    const task=resolveSalesTask(editTaskId);if(!task)return;
    const current=team(task,editDept),supervisors=staff(task,editDept,'Supervisor'),workers=staff(task,editDept,'Worker');
    const title=document.getElementById('adminTaskAssignmentTitle');if(title)title.textContent=`${typeof tr==='function'?tr(current.supervisor?'adminEditTeam':'adminAssignTeam'):'Edit Team Assignment'} · ${labelDept(editDept)}`;
    const meta=document.getElementById('adminTaskAssignmentMeta');
    if(meta)meta.innerHTML=`<div class="step25AdminDeptRow"><div class="step25AdminProjectMeta"><b>${esc(task.projectId||'-')} · ${esc(task.title||'')}</b><small>${esc((typeof L!=='undefined'&&L==='zh')?'管理员可以修改主管及员工分配。':'Admin can change the Supervisor and Worker assignment.')}</small></div><div><label>${esc((typeof L!=='undefined'&&L==='zh')?'部门':'Department')}</label><select id="step25AdminDeptSelect">${depts.map(d=>`<option value="${esc(d)}" ${d===editDept?'selected':''}>${esc(labelDept(d))}</option>`).join('')}</select></div></div>`;
    const list=document.getElementById('adminTaskAssignmentList');
    if(list){
      const sup=supervisors.length?supervisors.map(u=>`<label class="adminTaskAssignmentOption step24AdminRadio"><input type="radio" name="step25AdminSupervisor" value="${esc(u.u)}" ${u.u===current.supervisor?'checked':''}><span><b>${esc(u.u)}</b><small>${esc(labelOffice(u.office||''))} · ${esc(workloadText(workload(u.u,editDept)))}</small></span></label>`).join(''):`<p class="muted">${esc((typeof L!=='undefined'&&L==='zh')?'此部门暂无主管账号。':'No Supervisor account is available for this department.')}</p>`;
      const wrk=workers.length?workers.map(u=>`<label class="adminTaskAssignmentOption"><input type="checkbox" data-step25-worker="1" value="${esc(u.u)}" ${current.workers.includes(u.u)?'checked':''}><span><b>${esc(u.u)}</b><small>${esc(labelOffice(u.office||''))} · ${esc(workloadText(workload(u.u,editDept)))}</small></span></label>`).join(''):`<p class="muted">${esc((typeof L!=='undefined'&&L==='zh')?'此部门暂无员工账号。':'No Worker account is available for this department.')}</p>`;
      list.innerHTML=`<div class="step24AdminSection">${esc((typeof tr==='function'?tr('adminChooseSupervisor'):'Supervisor'))}</div>${sup}<div class="step24AdminSection">${esc((typeof tr==='function'?tr('adminChooseWorkers'):'Workers'))}</div>${wrk}<div class="step24AdminHint">${esc((typeof tr==='function'?tr('adminWorkersOptional'):'Workers are optional.'))}</div>`;
    }
    hideMessage();
    const sel=document.getElementById('step25AdminDeptSelect');if(sel)sel.onchange=()=>{editDept=sel.value;renderEditor();};
    const old=document.getElementById('adminTaskAssignmentSave');if(old){const fresh=old.cloneNode(true);old.replaceWith(fresh);fresh.disabled=!supervisors.length;fresh.textContent=typeof tr==='function'?tr('saveChanges'):'Save Changes';fresh.onclick=saveAdminAssignment;}
  }
  window.adminOpenTaskAssignment=function(ref,forcedDept){
    if(!isAdmin()){return;}
    const task=resolveSalesTask(ref);if(!task){if(typeof showRequirementToast==='function')showRequirementToast((typeof L!=='undefined'&&L==='zh')?'找不到项目。':'Project could not be found.');return;}
    editTaskId=task.id;editDept=depts.includes(forcedDept)?forcedDept:(activeDept(task)||'Manufacturing');
    renderEditor();modal()?.classList.add('show');
  };
  function saveAdminAssignment(){
    if(!isAdmin())return;
    const task=resolveSalesTask(editTaskId);if(!task){message((typeof L!=='undefined'&&L==='zh')?'找不到项目。':'Project could not be found.');return;}
    const supervisor=document.querySelector('#adminTaskAssignmentList input[name="step25AdminSupervisor"]:checked')?.value||'';
    const workers=[...document.querySelectorAll('#adminTaskAssignmentList input[data-step25-worker="1"]:checked')].map(x=>x.value);
    if(!supervisor){message(typeof tr==='function'?tr('adminSupervisorRequired'):'Select one Supervisor before saving.');return;}
    const us=typeof users!=='undefined'?users:[];const supUser=us.find(u=>u.u===supervisor);
    if(!supUser||supUser.dept!==editDept||supUser.position!=='Supervisor'){message((typeof L!=='undefined'&&L==='zh')?'所选主管无效。':'The selected Supervisor is invalid.');return;}
    const validWorkers=workers.filter(n=>{const u=us.find(x=>x.u===n);return u&&u.dept===editDept&&u.position==='Worker';});
    const key=groupKey(task), when=stamp(), current=team(task,editDept), sales=typeof salesProjectTasks!=='undefined'?salesProjectTasks:[];
    if(editDept==='Quality Assurance'){
      sales.forEach(e=>{if(groupKey(e)!==key)return;e.qaQcSupervisor=supervisor;e.qaQcWorkers=[...validWorkers];e.qaQcAssignees=uniq([supervisor,...validWorkers]);e.qaQcWorkerAssignedAt=validWorkers.length?when:'';e.qaQcWorkerAssignedBy=validWorkers.length?(me?.u||'Admin'):'';e.qaQcSupervisorHandlingPersonally=false;e.qaQcSupervisorHandlingPersonallyAt='';e.qaQcSupervisorHandlingPersonallyBy='';});
    }else{
      let rows=linkedRows(task,editDept);
      if(!rows.length){
        const prefix=editDept==='Manufacturing'?'MFG':editDept==='Procurement'?'PRC':'LOG';
        const row={id:`${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,title:task.title,salesProjectId:task.projectId,linkedSalesTaskId:task.id,linkedSalesGroupId:key,assignedTo:supervisor,supervisorAssignedTo:supervisor,workerAssignees:[...validWorkers],workerAssignedAt:validWorkers.length?when:'',workerAssignedBy:validWorkers.length?(me?.u||'Admin'):'',assignmentTier:validWorkers.length?'SupervisorToWorker':'ManagerToSupervisor',createdBy:me?.u||'Admin',createdAt:when,office:supUser.office||task.assignedOffice||'',deadline:task.deadline,details:task.details,status:'Ongoing',projectConfirmed:true,supervisorHandlingPersonally:false,supervisorHandlingPersonallyAt:'',supervisorHandlingPersonallyBy:''};
        setSource(editDept,[...sourceFor(editDept),row]);rows=[row];
      }else rows.forEach(r=>{r.assignedTo=supervisor;r.supervisorAssignedTo=supervisor;r.workerAssignees=[...validWorkers];r.workerAssignedAt=validWorkers.length?when:'';r.workerAssignedBy=validWorkers.length?(me?.u||'Admin'):'';r.assignmentTier=validWorkers.length?'SupervisorToWorker':'ManagerToSupervisor';r.supervisorHandlingPersonally=false;r.supervisorHandlingPersonallyAt='';r.supervisorHandlingPersonallyBy='';});
    }
    try{const ws=typeof getTaskWorkspace==='function'?getTaskWorkspace(key):null;if(ws){ws.extraParticipants=Array.isArray(ws.extraParticipants)?ws.extraParticipants:[];[supervisor,...validWorkers].forEach(n=>{if(n&&!ws.extraParticipants.includes(n))ws.extraParticipants.push(n);});}}catch(_e){}
    try{if(typeof addCargoUpdate==='function')addCargoUpdate(task,{type:'adminTeamAssignment',stage:typeof taskCargoStatus==='function'?taskCargoStatus(task):task.cargoStatus||'',admin:me?.u||'Admin',supervisor,workers:[...validWorkers],department:editDept});}catch(_e){}
    let result={ok:true};try{const persist=window.save;if(typeof persist==='function')result=persist();}catch(_e){result={ok:false};}
    if(result?.ok===false){message((typeof L!=='undefined'&&L==='zh')?'分配无法保存，请重试。':'Assignment could not be saved. Please try again.');return;}
    try{if(typeof showSuccessToast==='function')showSuccessToast(typeof tr==='function'?tr('adminTeamSaved'):'Team assignment updated.');}catch(_e){}
    close();
    try{if(typeof renderAdmin==='function')renderAdmin(typeof page!=='undefined'?page:'ongoing',{preserveScroll:true,animate:false});}catch(_e){}
  }

  document.getElementById('adminTaskAssignmentClose')?.addEventListener('click',close);
  document.getElementById('adminTaskAssignmentCancel')?.addEventListener('click',close);

  function ensureWorkspaceButton(){
    if(!isAdmin()||typeof page==='undefined'||page!=='taskRoom')return;
    let task=null;try{task=typeof currentTaskRoom==='function'?currentTaskRoom():null;}catch(_e){}
    if(!task)return;
    const actions=document.querySelector('.taskSummaryBar .workspaceSummaryActions');if(!actions)return;
    actions.querySelectorAll('.step24AdminWorkspaceBtn,.step25AdminAssignmentBtn').forEach((b,i)=>{if(i>0)b.remove();});
    let btn=actions.querySelector('.step25AdminAssignmentBtn')||actions.querySelector('.step24AdminWorkspaceBtn');
    if(!btn){btn=document.createElement('button');btn.type='button';btn.className='btn mini alt step25AdminAssignmentBtn';actions.insertBefore(btn,actions.firstChild);}else{btn.classList.add('step25AdminAssignmentBtn');}
    btn.textContent=typeof tr==='function'?tr('adminEditTeam'):'Edit Team Assignment';btn.onclick=e=>{e.preventDefault();e.stopPropagation();window.adminOpenTaskAssignment(task.id);};
  }
  function normalizeTaskButtons(){
    if(!isAdmin())return;
    document.querySelectorAll('.deptTaskActions').forEach(actions=>{
      const buttons=[...actions.querySelectorAll('button[onclick*="adminOpenTaskAssignment"],.step25AdminAssignmentBtn')];
      buttons.forEach((btn,i)=>{if(i>0)btn.remove();});
      const btn=buttons[0];if(btn){btn.classList.add('step25AdminAssignmentBtn');btn.textContent=typeof tr==='function'?tr('adminEditTeam'):'Edit Team Assignment';}
    });
  }
  function decorate(){ensureWorkspaceButton();normalizeTaskButtons();}
  if(typeof renderAdmin==='function'){
    const prior=renderAdmin;renderAdmin=function(){const r=prior.apply(this,arguments);requestAnimationFrame(decorate);setTimeout(decorate,70);return r;};window.renderAdmin=renderAdmin;
  }
  const content=document.getElementById('content');if(content&&'MutationObserver'in window){let q=false;new MutationObserver(()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;decorate();});}).observe(content,{childList:true,subtree:true});}
  setTimeout(decorate,0);
})();

;
/* cargoLinkStep26AdminNoTeamEditPatch */
(function(){
  if(window.__cargoLinkStep26AdminNoTeamEditPatch)return;
  window.__cargoLinkStep26AdminNoTeamEditPatch=true;

  function adminNoTeamEditMessage(){
    try{
      const msg=(typeof L!=='undefined'&&L==='zh')
        ? '管理员账号不能修改主管或员工分配。请由相关部门经理和主管进行任务分配。'
        : 'Admin cannot edit Supervisor or Worker assignments. Team assignment is managed by the relevant department Manager and Supervisor.';
      if(typeof showRequirementToast==='function')showRequirementToast(msg);
    }catch(_e){}
  }

  /* Block every legacy/admin assignment entry point left by earlier versions. */
  window.adminOpenTaskAssignment=function(){adminNoTeamEditMessage();return false;};

  function removeAdminTeamControls(){
    document.querySelectorAll('.step24AdminWorkspaceBtn,.step25AdminAssignmentBtn,.deptTaskActions button[onclick*="adminOpenTaskAssignment"]').forEach(btn=>btn.remove());
    const modal=document.getElementById('adminTaskAssignmentModal');
    if(modal)modal.classList.remove('show');
  }

  /* Remove existing controls once without fighting earlier render observers; CSS also
     guarantees that any legacy control injected later never becomes visible. */
  setTimeout(removeAdminTeamControls,0);
  requestAnimationFrame(removeAdminTeamControls);
})();

;
/* cargoLinkProjectStart2FAAnchorFix */
(function(){
  if(window.__cargoLinkProjectStart2FAAnchorFix)return;
  window.__cargoLinkProjectStart2FAAnchorFix=true;
  if(typeof confirmProjectTask!=='function')return;
  const baseConfirmProjectTask=confirmProjectTask;
  confirmProjectTask=function(id){
    const task=(salesProjectTasks||[]).find(item=>item.id===id);
    const canStart=!!task&&!task.projectConfirmed&&(!(typeof canConfirmProject==='function')||canConfirmProject(task));
    let groupId='',startMs=0,startStamp='';
    if(canStart){
      groupId=task.groupId||task.id;
      startMs=Date.now();
      startStamp=typeof nowStamp==='function'?nowStamp():new Date(startMs).toISOString();
      (salesProjectTasks||[]).forEach(item=>{
        if((item.groupId||item.id)!==groupId)return;
        if(!item.projectStartedAtMs)item.projectStartedAtMs=startMs;
        if(!item.projectStartedAt)item.projectStartedAt=startStamp;
        if(!item.projectConfirmedAtMs)item.projectConfirmedAtMs=startMs;
        if(!item.projectConfirmedAt)item.projectConfirmedAt=startStamp;
      });
    }
    const result=baseConfirmProjectTask.apply(this,arguments);
    if(canStart){
      const rep=(salesProjectTasks||[]).find(item=>(item.groupId||item.id)===groupId&&item.projectConfirmed)||task;
      try{if(typeof window.generateInitialClientVerificationCode==='function')window.generateInitialClientVerificationCode(rep.id);}catch(error){console.warn('Initial client verification code generation failed',error);}
      try{if(typeof save==='function')save();}catch(_){ }
    }
    return result;
  };
})();

;
/* cargoLinkSimpleUndoRedoAudit */
(function(){
  if(window.__cargoLinkSimpleUndoRedoAudit)return;
  window.__cargoLinkSimpleUndoRedoAudit=true;

  const HISTORY_KEY='clProjectUndoRedoV1';
  const AUDIT_KEY='clProjectUndoRedoAuditV1';
  const MAX_UNDO=5;
  let historyBusy=false;

  Object.assign(T.en,{
    projectUndoRedo:'Project Undo / Redo',projectUndo:'Undo latest change',projectRedo:'Redo last undo',
    projectUndoNone:'No change available to undo.',projectRedoNone:'No change available to redo.',
    projectUndoHelp:'Use Undo when a department submits the wrong update or document. Redo reapplies the most recently undone change. Every Undo/Redo action is retained in the project audit log and PDF report.',
    projectUndoNote:'Note (optional)',projectUndoNotePh:'Example: Manufacturing uploaded the wrong document',
    projectUndoConfirm:'Undo the latest project change?',projectRedoConfirm:'Redo the most recently undone project change?',
    projectUndoSaved:'Latest project change was undone.',projectRedoSaved:'Project change was redone.',
    projectUndoAudit:'Project Change Undone',projectRedoAudit:'Project Change Redone',
    projectUndoOriginalAction:'Original Change',projectUndoOriginalBy:'Original User',projectUndoOriginalTime:'Original Time',projectUndoReason:'Correction Note',
    projectGenericChange:'Project data changed',projectFileChange:'Project file changed',projectUndoHistory:'Undo / Redo Audit'
  });
  Object.assign(T.zh,{
    projectUndoRedo:'项目撤销 / 重做',projectUndo:'撤销最近更改',projectRedo:'重做上次撤销',
    projectUndoNone:'没有可撤销的更改。',projectRedoNone:'没有可重做的更改。',
    projectUndoHelp:'当部门提交错误更新或文件时使用“撤销”。“重做”会重新应用最近一次被撤销的更改。所有撤销/重做操作都会保留在项目审核记录和 PDF 报告中。',
    projectUndoNote:'备注（可选）',projectUndoNotePh:'例如：生产部门上传了错误文件',
    projectUndoConfirm:'确认撤销最近一次项目更改吗？',projectRedoConfirm:'确认重做最近一次被撤销的项目更改吗？',
    projectUndoSaved:'已撤销最近一次项目更改。',projectRedoSaved:'已重做项目更改。',
    projectUndoAudit:'项目更改已撤销',projectRedoAudit:'项目更改已重做',
    projectUndoOriginalAction:'原更改',projectUndoOriginalBy:'原操作人',projectUndoOriginalTime:'原操作时间',projectUndoReason:'更正备注',
    projectGenericChange:'项目资料已更改',projectFileChange:'项目文件已更改',projectUndoHistory:'撤销 / 重做审核记录'
  });

  const clone=value=>{try{return JSON.parse(JSON.stringify(value));}catch(_e){return value;}};
  const canUndoRedo=()=>{try{return (typeof isAdminUser==='function'&&isAdminUser())||(typeof isGeneralManagerUser==='function'&&isGeneralManagerUser());}catch(_e){return false;}};
  const keyOf=task=>{try{return typeof taskGroupKey==='function'?taskGroupKey(task):(task?.groupId||task?.id||'');}catch(_e){return task?.groupId||task?.id||'';}};
  const rowGroup=row=>row?.groupId||row?.id||'';
  const projectTask=()=>{try{return typeof currentTaskRoom==='function'?currentTaskRoom():null;}catch(_e){return null;}};
  const loadStore=(key,fallback={})=>{try{return JSON.parse(clStore.getItem(key)||JSON.stringify(fallback));}catch(_e){return clone(fallback);}};
  const saveStore=(key,value)=>{try{clStore.setItem(key,JSON.stringify(value));return true;}catch(error){console.warn('CargoLink Undo/Redo storage failed',error);return false;}};
  const currentState=()=>{try{return typeof serializeAppState==='function'?serializeAppState():{};}catch(_e){return {};}};
  const persistedState=()=>{try{return typeof readPersistedState==='function'?readPersistedState():currentState();}catch(_e){return currentState();}};

  function linkedFilter(rows,key,salesIds){
    return (rows||[]).filter(row=>String(row?.linkedSalesGroupId||'')===String(key)||salesIds.has(String(row?.linkedSalesTaskId||'')));
  }
  function calendarFilter(rows,key,salesIds){
    return (rows||[]).filter(row=>String(row?.projectGroupId||row?.groupId||'')===String(key)||salesIds.has(String(row?.taskId||row?.linkedSalesTaskId||'')));
  }
  function captureProject(state,key){
    state=state||{};
    const sales=(state.salesProjectTasks||[]).filter(row=>String(rowGroup(row))===String(key));
    const salesIds=new Set(sales.map(row=>String(row.id||'')));
    const workspace=state.taskWorkspaces&&Object.prototype.hasOwnProperty.call(state.taskWorkspaces,key)?clone(state.taskWorkspaces[key]):null;
    const projectId=sales[0]?.projectId||'';
    return {
      key,projectId,
      salesProjectTasks:clone(sales),
      manufacturingTasks:clone(linkedFilter(state.manufacturingTasks,key,salesIds)),
      procurementTasks:clone(linkedFilter(state.procurementTasks,key,salesIds)),
      logisticsTasks:clone(linkedFilter(state.logisticsTasks,key,salesIds)),
      calItems:clone(calendarFilter(state.calItems,key,salesIds)),
      workspace,
      materialRequests:clone((state.materialRequests||[]).filter(row=>String(row?.groupId||'')===String(key))),
      productionMaterialPlans:clone((state.productionMaterialPlans||[]).filter(row=>String(row?.groupId||row?.projectGroupId||'')===String(key))),
      logisticsMilestoneNotifications:clone((state.logisticsMilestoneNotifications||[]).filter(row=>String(row?.groupId||row?.projectGroupId||'')===String(key)||String(row?.projectId||'')===String(projectId)))
    };
  }
  function snapshotString(snapshot){try{return JSON.stringify(snapshot);}catch(_e){return '';}}
  function currentSalesIds(key,snapshot){
    const ids=new Set();
    (salesProjectTasks||[]).filter(row=>String(rowGroup(row))===String(key)).forEach(row=>ids.add(String(row.id||'')));
    (snapshot?.salesProjectTasks||[]).forEach(row=>ids.add(String(row.id||'')));
    return ids;
  }
  function replaceLinked(current,snapshotRows,key,salesIds){
    return (current||[]).filter(row=>!(String(row?.linkedSalesGroupId||'')===String(key)||salesIds.has(String(row?.linkedSalesTaskId||'')))).concat(clone(snapshotRows||[]));
  }
  function restoreProject(snapshot,restoreInventory){
    if(!snapshot)return false;
    const key=snapshot.key,salesIds=currentSalesIds(key,snapshot);
    salesProjectTasks=(salesProjectTasks||[]).filter(row=>String(rowGroup(row))!==String(key)).concat(clone(snapshot.salesProjectTasks||[]));
    manufacturingTasks=replaceLinked(manufacturingTasks,snapshot.manufacturingTasks,key,salesIds);
    procurementTasks=replaceLinked(procurementTasks,snapshot.procurementTasks,key,salesIds);
    logisticsTasks=replaceLinked(logisticsTasks,snapshot.logisticsTasks,key,salesIds);
    calItems=(calItems||[]).filter(row=>!(String(row?.projectGroupId||row?.groupId||'')===String(key)||salesIds.has(String(row?.taskId||row?.linkedSalesTaskId||'')))).concat(clone(snapshot.calItems||[]));
    if(!taskWorkspaces||typeof taskWorkspaces!=='object')taskWorkspaces={};
    if(snapshot.workspace===null)delete taskWorkspaces[key];else taskWorkspaces[key]=clone(snapshot.workspace);
    try{if(typeof s7MaterialRequests!=='undefined')s7MaterialRequests=(s7MaterialRequests||[]).filter(row=>String(row?.groupId||'')!==String(key)).concat(clone(snapshot.materialRequests||[]));}catch(_e){}
    try{if(typeof s7v2ProductionPlans!=='undefined')s7v2ProductionPlans=(s7v2ProductionPlans||[]).filter(row=>String(row?.groupId||row?.projectGroupId||'')!==String(key)).concat(clone(snapshot.productionMaterialPlans||[]));}catch(_e){}
    try{logisticsMilestoneNotifications=(logisticsMilestoneNotifications||[]).filter(row=>!(String(row?.groupId||row?.projectGroupId||'')===String(key)||String(row?.projectId||'')===String(snapshot.projectId||''))).concat(clone(snapshot.logisticsMilestoneNotifications||[]));}catch(_e){}
    if(restoreInventory){
      try{if(typeof s7InventoryItems!=='undefined')s7InventoryItems=clone(restoreInventory.inventoryItems||[]);}catch(_e){}
      try{if(typeof s7InventoryMovements!=='undefined')s7InventoryMovements=clone(restoreInventory.inventoryMovements||[]);}catch(_e){}
    }
    return true;
  }

  function updateIds(workspace){return new Set((workspace?.cargoUpdates||[]).map(item=>String(item?.id||'')));}
  function detectAction(before,after){
    const beforeIds=updateIds(before?.workspace);
    const additions=(after?.workspace?.cargoUpdates||[]).filter(item=>!beforeIds.has(String(item?.id||'')));
    if(additions.length)return {kind:'update',update:clone(additions[additions.length-1])};
    const beforeFiles=new Map((before?.workspace?.files||[]).map(file=>[String(file?.id||file?.name||''),JSON.stringify([file?.name,file?.dataUrl,file?.folderId,file?.updatedAt,file?.uploadedAt])]));
    const changed=(after?.workspace?.files||[]).find(file=>beforeFiles.get(String(file?.id||file?.name||''))!==JSON.stringify([file?.name,file?.dataUrl,file?.folderId,file?.updatedAt,file?.uploadedAt]));
    if(changed)return {kind:'file',fileName:changed.name||''};
    return {kind:'generic'};
  }
  function actionText(record){
    if(record?.action?.kind==='update'&&record.action.update){try{return cargoUpdateTitle(record.action.update);}catch(_e){return record.action.update.type||tr('projectGenericChange');}}
    if(record?.action?.kind==='file')return `${tr('projectFileChange')}${record.action.fileName?`: ${record.action.fileName}`:''}`;
    return tr('projectGenericChange');
  }

  function historyStore(){const all=loadStore(HISTORY_KEY,{});return all&&typeof all==='object'?all:{};}
  function projectHistory(key){const all=historyStore();const h=all[key]||{undo:[],redo:[]};h.undo=Array.isArray(h.undo)?h.undo:[];h.redo=Array.isArray(h.redo)?h.redo:[];return {all,h};}
  function persistProjectHistory(key,all,h){all[key]={undo:h.undo.slice(-MAX_UNDO),redo:h.redo.slice(-MAX_UNDO)};if(saveStore(HISTORY_KEY,all))return true;while(h.undo.length>1){h.undo.shift();all[key]={undo:h.undo,redo:h.redo.slice(-2)};if(saveStore(HISTORY_KEY,all))return true;}return false;}
  function auditStore(){const all=loadStore(AUDIT_KEY,{});return all&&typeof all==='object'?all:{};}
  function addAudit(key,type,record,note=''){
    const all=auditStore(),list=Array.isArray(all[key])?all[key]:[];
    list.push({id:`UR-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,type,time:typeof nowStamp==='function'?nowStamp():new Date().toISOString(),by:me?.u||'System',projectKey:key,originalAction:clone(record?.action||{}),originalBy:record?.actor||'-',originalTime:record?.time||'-',note:String(note||'').trim()});
    all[key]=list.slice(-80);saveStore(AUDIT_KEY,all);
  }
  function auditsFor(task){const key=keyOf(task);const all=auditStore();return clone(Array.isArray(all[key])?all[key]:[]);}

  const baseSave=save;
  save=function(){
    if(historyBusy)return baseSave.apply(this,arguments);
    const task=projectTask();const key=task?keyOf(task):'';
    let beforeState=null,beforeSnap=null,beforeInventory=null;
    if(key){
      try{beforeState=persistedState();beforeSnap=captureProject(beforeState,key);}catch(_e){}
    }
    const result=baseSave.apply(this,arguments);
    if(result?.ok===false||!key||!beforeSnap)return result;
    try{
      const afterState=currentState(),afterSnap=captureProject(afterState,key);
      const projectChanged=snapshotString(beforeSnap)!==snapshotString(afterSnap);
      if(!projectChanged)return result;
      const inventoryChanged=JSON.stringify(beforeState?.inventoryItems||[])!==JSON.stringify(afterState?.inventoryItems||[])||JSON.stringify(beforeState?.inventoryMovements||[])!==JSON.stringify(afterState?.inventoryMovements||[]);
      if(inventoryChanged)beforeInventory={inventoryItems:clone(beforeState?.inventoryItems||[]),inventoryMovements:clone(beforeState?.inventoryMovements||[])};
      const {all,h}=projectHistory(key);
      h.undo.push({id:`UNDO-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,time:typeof nowStamp==='function'?nowStamp():new Date().toISOString(),actor:me?.u||'System',projectId:afterSnap.projectId||beforeSnap.projectId||'',action:detectAction(beforeSnap,afterSnap),before:beforeSnap,beforeInventory});
      h.redo=[];
      persistProjectHistory(key,all,h);
    }catch(error){console.warn('CargoLink Undo/Redo history capture failed',error);}
    return result;
  };

  function doUndo(){
    if(!canUndoRedo())return;const task=projectTask();if(!task)return;const key=keyOf(task);const {all,h}=projectHistory(key);const record=h.undo.pop();if(!record)return;
    const nowState=currentState(),after=captureProject(nowState,key);let afterInventory=null;
    if(record.beforeInventory){try{afterInventory={inventoryItems:clone(nowState.inventoryItems||[]),inventoryMovements:clone(nowState.inventoryMovements||[])};}catch(_e){}}
    const note=document.getElementById('projectUndoRedoReason')?.value||'';
    const execute=()=>{
      historyBusy=true;
      try{restoreProject(record.before,record.beforeInventory);addAudit(key,'projectUndo',record,note);const saveResult=baseSave();if(saveResult?.ok===false)throw saveResult.error||new Error('Save failed');h.redo.push({...record,after,afterInventory});persistProjectHistory(key,all,h);closeModal();renderAdmin('taskRoom',{preserveScroll:false,animate:false});if(typeof showSuccessToast==='function')showSuccessToast(tr('projectUndoSaved'));}
      catch(error){console.error(error);h.undo.push(record);persistProjectHistory(key,all,h);if(typeof showRequirementToast==='function')showRequirementToast(L==='zh'?'撤销失败，请重试。':'Undo failed. Please try again.');}
      finally{historyBusy=false;}
    };
    // Close the selection panel BEFORE opening the confirmation dialog, so the
    // GM can confirm immediately instead of having to dismiss a covering window.
    closeModal();
    if(typeof openConfirm==='function')openConfirm(`${tr('projectUndoConfirm')}\n${actionText(record)}`,execute);else if(confirm(`${tr('projectUndoConfirm')}\n${actionText(record)}`))execute();else{h.undo.push(record);persistProjectHistory(key,all,h);}
  }
  function doRedo(){
    if(!canUndoRedo())return;const task=projectTask();if(!task)return;const key=keyOf(task);const {all,h}=projectHistory(key);const record=h.redo.pop();if(!record?.after)return;
    const currentBefore=captureProject(currentState(),key);let currentInventory=null;
    if(record.afterInventory){const state=currentState();currentInventory={inventoryItems:clone(state.inventoryItems||[]),inventoryMovements:clone(state.inventoryMovements||[])};}
    const note=document.getElementById('projectUndoRedoReason')?.value||'';
    const execute=()=>{
      historyBusy=true;
      try{restoreProject(record.after,record.afterInventory);addAudit(key,'projectRedo',record,note);const saveResult=baseSave();if(saveResult?.ok===false)throw saveResult.error||new Error('Save failed');h.undo.push({...record,before:currentBefore,beforeInventory:currentInventory});persistProjectHistory(key,all,h);closeModal();renderAdmin('taskRoom',{preserveScroll:false,animate:false});if(typeof showSuccessToast==='function')showSuccessToast(tr('projectRedoSaved'));}
      catch(error){console.error(error);h.redo.push(record);persistProjectHistory(key,all,h);if(typeof showRequirementToast==='function')showRequirementToast(L==='zh'?'重做失败，请重试。':'Redo failed. Please try again.');}
      finally{historyBusy=false;}
    };
    // Mirror Undo: the confirmation must never be hidden behind this panel.
    closeModal();
    if(typeof openConfirm==='function')openConfirm(`${tr('projectRedoConfirm')}\n${actionText(record)}`,execute);else if(confirm(`${tr('projectRedoConfirm')}\n${actionText(record)}`))execute();else{h.redo.push(record);persistProjectHistory(key,all,h);}
  }

  function refreshModal(){
    const task=projectTask();if(!task)return;const key=keyOf(task),{h}=projectHistory(key),undo=h.undo[h.undo.length-1],redo=h.redo[h.redo.length-1];
    const title=document.getElementById('projectUndoRedoTitle');if(title)title.textContent=tr('projectUndoRedo');
    const meta=document.getElementById('projectUndoRedoMeta');if(meta)meta.textContent=`${task.projectId||'-'} · ${task.title||''}`;
    const help=document.getElementById('projectUndoRedoHelp');if(help)help.textContent=tr('projectUndoHelp');
    const undoLabel=document.getElementById('projectUndoLabel');if(undoLabel)undoLabel.textContent=tr('projectUndo');
    const redoLabel=document.getElementById('projectRedoLabel');if(redoLabel)redoLabel.textContent=tr('projectRedo');
    const undoInfo=document.getElementById('projectUndoInfo');if(undoInfo)undoInfo.textContent=undo?`${actionText(undo)} · ${undo.actor||'-'} · ${undo.time||'-'}`:tr('projectUndoNone');
    const redoInfo=document.getElementById('projectRedoInfo');if(redoInfo)redoInfo.textContent=redo?`${actionText(redo)} · ${redo.actor||'-'} · ${redo.time||'-'}`:tr('projectRedoNone');
    const noteLabel=document.getElementById('projectUndoRedoNoteLabel');if(noteLabel)noteLabel.textContent=tr('projectUndoNote');
    const reason=document.getElementById('projectUndoRedoReason');if(reason)reason.placeholder=tr('projectUndoNotePh');
    const undoBtn=document.getElementById('projectUndoBtn');if(undoBtn){undoBtn.textContent=`↶ ${tr('projectUndo')}`;undoBtn.disabled=!undo;}
    const redoBtn=document.getElementById('projectRedoBtn');if(redoBtn){redoBtn.textContent=`↷ ${tr('projectRedo')}`;redoBtn.disabled=!redo;}
    const audit=auditsFor(task).slice().reverse().slice(0,8);const box=document.getElementById('projectUndoRedoHistory');if(box)box.innerHTML=audit.length?`<div class="muted" style="font-size:12px;font-weight:800;margin-bottom:2px">${escapeHtml(tr('projectUndoHistory'))}</div>`+audit.map(item=>`<div class="undoRedoHistoryItem"><b>${escapeHtml(item.type==='projectUndo'?tr('projectUndoAudit'):tr('projectRedoAudit'))}</b><small>${escapeHtml(item.by||'-')} · ${escapeHtml(item.time||'-')}<br>${escapeHtml(auditActionText(item))}${item.note?`<br>${escapeHtml(`${tr('projectUndoReason')}: ${item.note}`)}`:''}</small></div>`).join(''):'';
  }
  function auditActionText(item){
    const action=item?.originalAction||{};
    if(action.kind==='update'&&action.update){try{return `${tr('projectUndoOriginalAction')}: ${cargoUpdateTitle(action.update)}`;}catch(_e){return `${tr('projectUndoOriginalAction')}: ${action.update.type||tr('projectGenericChange')}`;}}
    if(action.kind==='file')return `${tr('projectUndoOriginalAction')}: ${tr('projectFileChange')}${action.fileName?` · ${action.fileName}`:''}`;
    return `${tr('projectUndoOriginalAction')}: ${tr('projectGenericChange')}`;
  }

  window.openProjectUndoRedoModal=function(){if(!canUndoRedo())return;const task=projectTask();if(!task)return;refreshModal();document.getElementById('projectUndoRedoModal')?.classList.add('show');};
  function closeModal(){document.getElementById('projectUndoRedoModal')?.classList.remove('show');}
  document.getElementById('projectUndoRedoClose')?.addEventListener('click',closeModal);
  document.getElementById('projectUndoRedoModal')?.addEventListener('click',e=>{if(e.target?.id==='projectUndoRedoModal')closeModal();});
  document.getElementById('projectUndoBtn')?.addEventListener('click',doUndo);
  document.getElementById('projectRedoBtn')?.addEventListener('click',doRedo);

  // Replace the old multi-step Admin Backtrack button with one simple Undo / Redo button.
  if(typeof taskWorkspaceHTML==='function'){
    const baseWorkspace=taskWorkspaceHTML;
    taskWorkspaceHTML=function(){
      let html=baseWorkspace.apply(this,arguments);
      html=html.replace(/<button[^>]*class="[^"]*adminOverrideBtn[^"]*"[^>]*>[\s\S]*?<\/button>/g,'');
      if(!canUndoRedo())return html;
      if(html.includes('projectUndoRedoBtn'))return html;
      const token='onclick="backToTasksPage()"';const at=html.indexOf(token);if(at<0)return html;const buttonStart=html.lastIndexOf('<button',at);if(buttonStart<0)return html;
      const label=escapeHtml(tr('projectUndoRedo'));
      return html.slice(0,buttonStart)+`<button id="projectUndoRedoWorkspaceBtn" class="btn mini alt projectUndoRedoBtn" type="button" onclick="openProjectUndoRedoModal()">↶↷ ${label}</button>`+html.slice(buttonStart);
    };
  }
  function ensureWorkspaceButton(){
    document.querySelectorAll('.adminOverrideBtn').forEach(btn=>btn.remove());
    if(!canUndoRedo()||page!=='taskRoom')return;
    if(document.getElementById('projectUndoRedoWorkspaceBtn'))return;
    const back=[...document.querySelectorAll('button')].find(btn=>String(btn.getAttribute('onclick')||'').includes('backToTasksPage'));
    if(!back)return;const btn=document.createElement('button');btn.id='projectUndoRedoWorkspaceBtn';btn.className='btn mini alt projectUndoRedoBtn';btn.type='button';btn.textContent=`↶↷ ${tr('projectUndoRedo')}`;btn.onclick=openProjectUndoRedoModal;back.parentNode?.insertBefore(btn,back);
  }
  if(typeof renderAdmin==='function'){
    const baseRender=renderAdmin;
    renderAdmin=function(){const result=baseRender.apply(this,arguments);setTimeout(ensureWorkspaceButton,0);requestAnimationFrame(ensureWorkspaceButton);return result;};
  }

  // The audit is kept outside project snapshots so it remains visible even after Redo.
  if(typeof cargoUpdateEntries==='function'){
    const baseEntries=cargoUpdateEntries;
    cargoUpdateEntries=function(task){
      const normal=baseEntries.call(this,task)||[];const audit=auditsFor(task);const seen=new Set(normal.map(item=>item?.id));return normal.concat(audit.filter(item=>!seen.has(item?.id))).sort((a,b)=>String(b?.time||'').localeCompare(String(a?.time||'')));
    };
  }
  if(typeof cargoUpdateTitle==='function'){
    const baseTitle=cargoUpdateTitle;
    cargoUpdateTitle=function(entry){if(entry?.type==='projectUndo')return tr('projectUndoAudit');if(entry?.type==='projectRedo')return tr('projectRedoAudit');return baseTitle.apply(this,arguments);};
  }
  if(typeof cargoUpdateMeta==='function'){
    const baseMeta=cargoUpdateMeta;
    cargoUpdateMeta=function(entry){
      if(entry?.type==='projectUndo'||entry?.type==='projectRedo'){
        const lines=[`${tr('updatedBy')}: ${entry.by||'-'} · ${entry.time||'-'}`,auditActionText(entry),`${tr('projectUndoOriginalBy')}: ${entry.originalBy||'-'}`,`${tr('projectUndoOriginalTime')}: ${entry.originalTime||'-'}`];if(entry.note)lines.push(`${tr('projectUndoReason')}: ${entry.note}`);return lines.map(line=>escapeHtml(line)).join('<br>');
      }
      return baseMeta.apply(this,arguments);
    };
  }

  setTimeout(ensureWorkspaceButton,0);
})();

;
/* cargoLinkStep29StableProjectDelete */
(function(){
  if(window.__cargoLinkStep29StableDeleteInstalled)return;
  window.__cargoLinkStep29StableDeleteInstalled=true;

  let deleteSyncGuard=false;

  // A delete is a single local transaction. Do not let the live-sync renderer redraw
  // a half-deleted workspace while the project arrays/clStore are being updated.
  if(typeof handleLiveSync==='function'){
    const step29BaseHandleLiveSync=handleLiveSync;
    handleLiveSync=function(){
      if(deleteSyncGuard||window.__cargoLinkProjectDeleteInProgress)return;
      return step29BaseHandleLiveSync.apply(this,arguments);
    };
  }

  function canDeleteProject(){
    try{
      if(typeof window.canDeleteCargoLinkProject==='function')return !!window.canDeleteCargoLinkProject();
      return (typeof isAdminUser==='function'&&isAdminUser()) ||
             (typeof isGeneralManagerUser==='function'&&isGeneralManagerUser()) ||
             (typeof isSalesUser==='function'&&isSalesUser());
    }catch(_e){
      const dept=String(window.me?.dept||'').trim();
      const user=String(window.me?.u||'').trim();
      return user==='Admin'||dept==='Admin'||dept==='General Manager'||dept==='Sales';
    }
  }

  function removeProjectRecords(task){
    const taskId=task.id;
    const groupKey=task.groupId||task.id;

    salesProjectTasks=salesProjectTasks.filter(t=>(t.groupId||t.id)!==groupKey);
    if(typeof manufacturingTasks!=='undefined')manufacturingTasks=manufacturingTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
    if(typeof procurementTasks!=='undefined')procurementTasks=procurementTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
    if(typeof logisticsTasks!=='undefined')logisticsTasks=logisticsTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);

    try{if(typeof clearProjectAutoCalendarEntries==='function')clearProjectAutoCalendarEntries(groupKey);}catch(_e){}
    try{if(typeof calItems!=='undefined')calItems=calItems.filter(item=>item.projectGroupId!==groupKey);}catch(_e){}
    try{if(typeof logisticsMilestoneNotifications!=='undefined')logisticsMilestoneNotifications=logisticsMilestoneNotifications.filter(alert=>alert.projectGroupId!==groupKey);}catch(_e){}
    try{if(typeof taskWorkspaces!=='undefined')delete taskWorkspaces[groupKey];}catch(_e){}
    try{if(typeof clearTaskRoomDraft==='function')clearTaskRoomDraft(groupKey,'all');}catch(_e){}

    // Remove stale pointers before save() runs. This is important because save() also
    // triggers live-sync in the same tab.
    try{if(typeof currentTaskRoomId!=='undefined'&&currentTaskRoomId&&(currentTaskRoomId===taskId||salesProjectTasks.every(t=>t.id!==currentTaskRoomId)))currentTaskRoomId=null;}catch(_e){}
    try{if(typeof currentBindClientTaskId!=='undefined'&&currentBindClientTaskId&&(currentBindClientTaskId===taskId||salesProjectTasks.every(t=>t.id!==currentBindClientTaskId)))currentBindClientTaskId=null;}catch(_e){}
    try{if(typeof salesEditId!=='undefined'&&salesEditId&&(salesEditId===taskId||salesProjectTasks.every(t=>t.id!==salesEditId)))salesEditId=null;}catch(_e){}

    return groupKey;
  }

  window.deleteSalesProjectTask=function(taskId){
    if(deleteSyncGuard||window.__cargoLinkProjectDeleteInProgress)return;
    const task=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(t=>t.id===taskId);
    if(!task||!canDeleteProject())return;

    const projectLabel=[task.projectId,task.title].filter(Boolean).join(' · ');
    const warning=(typeof tr==='function'?tr('confirmDeleteProject'):'Delete this project? This action cannot be undone.');
    const message=projectLabel?`${projectLabel}\n\n${warning}`:warning;
    if(typeof openConfirm!=='function')return;

    openConfirm(message,()=>{
      deleteSyncGuard=true;
      window.__cargoLinkProjectDeleteInProgress=true;
      try{
        removeProjectRecords(task);

        // Move away from the deleted workspace BEFORE save() calls notifyLiveUpdate().
        // Admin/GM/Sales all return to their normal ongoing-project Task Centre.
        try{page='ongoing';}catch(_e){}
        try{if(typeof persistViewState==='function')persistViewState();}catch(_e){}

        const result=typeof save==='function'?save():{ok:true};
        if(result?.ok===false)throw result.error||new Error('Project deletion could not be saved.');

        // The clStore representation is now authoritative. Align the live-sync
        // snapshot immediately so the 500 ms poll does not interpret our own delete as
        // another external change and repaint the Admin page repeatedly.
        try{
          if(typeof readPersistedState==='function'&&typeof liveSyncSnapshot!=='undefined'){
            liveSyncSnapshot=JSON.stringify(readPersistedState());
          }
        }catch(_e){}

        try{if(typeof renderAdmin==='function')renderAdmin('ongoing',{preserveScroll:false,animate:false});}catch(_e){
          try{renderAdmin('dash',{preserveScroll:false,animate:false});}catch(_ignored){}
        }
        try{if(typeof showSuccessToast==='function')showSuccessToast(typeof L!=='undefined'&&L==='zh'?'项目已删除。':'Project deleted.');}catch(_e){}
      }catch(error){
        console.error('CargoLink project deletion failed',error);
        try{if(typeof showRequirementToast==='function')showRequirementToast(typeof L!=='undefined'&&L==='zh'?'项目删除失败，请重试。':'Project deletion failed. Please try again.');}catch(_e){}
      }finally{
        // Release after the current render/microtasks have settled. Any legitimate
        // updates from another tab can then sync normally.
        setTimeout(()=>{
          deleteSyncGuard=false;
          window.__cargoLinkProjectDeleteInProgress=false;
          try{if(typeof readPersistedState==='function'&&typeof liveSyncSnapshot!=='undefined')liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_e){}
        },250);
      }
    });
  };
  try{deleteSalesProjectTask=window.deleteSalesProjectTask;}catch(_e){}
})();

;
/* cargoLinkStep30QaWorkerFix */
/* Step 30: Ensure assigned QA/QC Workers see the inspection evidence step after scheduling. */
(function(){
  'use strict';
  if(window.__cargoLinkQaQcWorkerEvidenceStep30)return;
  window.__cargoLinkQaQcWorkerEvidenceStep30=true;

  const isAssignedQaWorker=(task)=>{
    if(!task||!me||me.dept!=='Quality Assurance'||me.position!=='Worker')return false;
    if(!task.projectConfirmed)return false;
    const key=typeof taskGroupKey==='function'?taskGroupKey(task):(task.groupId||task.id);
    const entries=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[])
      .filter(t=>(typeof taskGroupKey==='function'?taskGroupKey(t):(t.groupId||t.id))===key);
    return entries.some(t=>(Array.isArray(t.qaQcWorkers)&&t.qaQcWorkers.includes(me.u)) ||
      (Array.isArray(t.qaQcAssignees)&&t.qaQcAssignees.includes(me.u)));
  };

  // Some projects created in earlier versions may have QAQC assignment stored
  // on a secondary project entry rather than the representative entry.
  // Assigned Workers must still be able to open those projects.
  if(typeof canAccessSalesTask==='function'){
    const priorAccess=canAccessSalesTask;
    canAccessSalesTask=function(task){
      if(isAssignedQaWorker(task)){
        const group=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(t=>
          (t.groupId||t.id)===(task.groupId||task.id));
        const mine=typeof officeBase==='function'?officeBase(me.office):String(me.office||'');
        const allowed=group.some(t=>[t.assignedOffice,t.office,...(t.targetOffices||[])].some(v=>
          v&&(typeof officeBase==='function'?officeBase(v):String(v))===mine));
        if(allowed)return true;
      }
      return priorAccess.apply(this,arguments);
    };
  }

  // Older linked project rows sometimes disagree about which row stores the
  // saved QAQC appointment. Prefer a saved appointment from the same active
  // inspection round so the Worker does not see an empty schedule again.
  if(typeof window.currentQaQcUpdate==='function'){
    const previousQaUpdate=window.currentQaQcUpdate;
    window.currentQaQcUpdate=function(task){
      const base=previousQaUpdate.apply(this,arguments)||{};
      if(!isAssignedQaWorker(task)||base.inspectionDate||
         (typeof taskCargoStatus==='function'&&taskCargoStatus(task)!=='QA/QC'))return base;
      const key=task.groupId||task.id;
      const round=Math.max(1,Number(base.attempt)||1);
      const other=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[])
        .filter(t=>(t.groupId||t.id)===key).map(t=>t.qaQcUpdate)
        .filter(u=>u?.inspectionDate&&Math.max(1,Number(u.attempt)||1)===round)
        .sort((a,b)=>String(b.scheduledAt||'').localeCompare(String(a.scheduledAt||'')))[0];
      return other||base;
    };
  }

  const locale=(en,zh)=>typeof L!=='undefined'&&L==='zh'?zh:en;
  const e=(text)=>typeof escapeHtml==='function'?escapeHtml(String(text)):String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function qaUpdateFor(task){
    if(!task)return {};
    const original=typeof currentQaQcUpdate==='function'?currentQaQcUpdate(task):(task.qaQcUpdate||{});
    if(original?.inspectionDate)return original;
    // Recovery applies only to the same inspection round and to a project that
    // is currently in QA/QC. Avoid reviving dates from rejected earlier rounds.
    if(typeof taskCargoStatus==='function'&&taskCargoStatus(task)!=='QA/QC')return original||{};
    const key=task.groupId||task.id;
    const entries=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).filter(t=>(t.groupId||t.id)===key);
    const round=Math.max(1,Number(original?.attempt)||1);
    return entries.map(t=>t.qaQcUpdate).filter(u=>u&&u.inspectionDate&&Math.max(1,Number(u.attempt)||1)===round)
      .sort((a,b)=>String(b.scheduledAt||'').localeCompare(String(a.scheduledAt||'')))[0]||original||{};
  }
  function isQaScheduledActive(task){
    if(!isAssignedQaWorker(task))return false;
    if(typeof taskCargoStatus!=='function'||taskCargoStatus(task)!=='QA/QC')return false;
    const u=qaUpdateFor(task);
    return !!u.inspectionDate&&u.status!=='Completed';
  }
  function fallbackEvidenceHTML(task){
    const id=e(task.id);
    return `<div class="workUpdateCard qaEvidenceCard qaWorkerRecoveredEvidence" data-step30="qa-worker-evidence">
      <h4>${locale('Inspection Files & Reports','检验文件与报告')}</h4>
      <p>${locale('Upload at least one inspection file and one report for this QA/QC round. All file formats are accepted.','每次质检至少上传一份检验文件和一份报告，支持所有文件格式。')}</p>
      <form id="qaEvidenceForm" class="workUpdateForm qaEvidenceUploadForm">
        <div class="group full"><label for="qaPhotoFiles">${locale('Inspection Files','检验文件')} *</label><div class="qaEvidencePicker"><input id="qaPhotoFiles" type="file" multiple onchange="qaEvidenceFileSelection(this)"><span class="qaWorkerFileHint">${locale('Choose one or more files','选择一个或多个文件')}</span></div></div>
        <div class="group full"><label for="qaReportFiles">${locale('Inspection Reports','检验报告')} *</label><div class="qaEvidencePicker"><input id="qaReportFiles" type="file" multiple onchange="qaEvidenceFileSelection(this)"><span class="qaWorkerFileHint">${locale('Choose one or more files','选择一个或多个文件')}</span></div></div>
        <button type="submit" class="btn full">${locale('Upload Evidence','上传检验证据')}</button>
      </form>
    </div><div class="workUpdateCard qaWorkerRecoveredDecision" data-step30="qa-worker-decision">
      <h4>${locale('QA/QC Inspection Result','质检结果')}</h4>
      <div class="group full"><label for="qaRejectReason">${locale('Rejection Remark (required if rejected)','不合格原因（拒绝时必填）')}</label><textarea id="qaRejectReason" placeholder="${locale('Describe defects if this inspection fails','如不合格，请说明发现的问题')}"></textarea></div>
      <div class="qaDecisionButtons"><button type="button" class="btn qaPassBtn" onclick="qaQcRecordDecision('${id}','Passed')">${locale('Passed','通过')}</button><button type="button" class="btn qaRejectBtn" onclick="qaQcRecordDecision('${id}','Rejected')">${locale('Rejected','不合格')}</button></div>
    </div>`;
  }

  // Last-resort compatibility for older project entries: do not leave a Worker
  // with a saved inspection date but no upload controls in the task workspace.
  if(typeof taskWorkspaceSummarySideHTML==='function'){
    const originalSummary=taskWorkspaceSummarySideHTML;
    taskWorkspaceSummarySideHTML=function(task){
      const html=originalSummary.apply(this,arguments)||'';
      if(!isQaScheduledActive(task)||html.includes('id="qaEvidenceForm"'))return html;
      const addition=fallbackEvidenceHTML(task);
      if(!html)return `<div class="workspaceSummarySide multiCards">${addition}</div>`;
      return /<\/div>\s*$/.test(html)?html.replace(/<\/div>\s*$/,`${addition}</div>`):`${html}<div class="workspaceSummarySide multiCards">${addition}</div>`;
    };
  }

  function showUploadStep(){
    if(typeof page!=='undefined'&&page!=='taskRoom')return;
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task||!isQaScheduledActive(task))return;
    const card=document.querySelector('.qaEvidenceCard');
    if(!card)return;
    const form=card.querySelector('#qaEvidenceForm');
    if(!form||card.querySelector('.qaEvidenceUploaded'))return;
    form.classList.remove('hide');
    card.classList.add('qaEvidenceJustScheduled');
    card.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
    card.setAttribute('tabindex','-1');
    card.focus({preventScroll:true});
  }
  if(typeof window.qaScheduleInspection==='function'){
    const oldSave=window.qaScheduleInspection;
    window.qaScheduleInspection=function(taskId){
      const task=(typeof salesProjectTasks!=='undefined'?salesProjectTasks:[]).find(t=>String(t.id)===String(taskId));
      const wasSaved=!!qaUpdateFor(task).inspectionDate;
      const result=oldSave.apply(this,arguments);
      if(isAssignedQaWorker(task)&&!wasSaved&&qaUpdateFor(task).inspectionDate){
        window.requestAnimationFrame(()=>window.requestAnimationFrame(showUploadStep));
      }
      return result;
    };
  }
  // Bind any recovered forms after the normal workspace binding runs.
  if(typeof bindTaskWorkspaceForms==='function'){
    const originalBind=bindTaskWorkspaceForms;
    bindTaskWorkspaceForms=function(){
      const result=originalBind.apply(this,arguments);
      const form=document.querySelector('.qaWorkerRecoveredEvidence #qaEvidenceForm');
      if(form){form.onsubmit=async(event)=>{
        event.preventDefault();const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
        if(task&&isQaScheduledActive(task)&&typeof window.qaUploadEvidence==='function')await window.qaUploadEvidence(task.id);
      };}
      return result;
    };
  }
})();

;
/* cargoLinkStep35LanguageConsistency */
(function(){
  'use strict';
  if(window.__cargoLinkStep35LanguageConsistency)return;
  window.__cargoLinkStep35LanguageConsistency=true;

  // The production/procurement select list was falling back to a static English
  // label because this translation key was missing from both language dictionaries.
  Object.assign(T.en,{selectProjectJob:'Select Project Job'});
  Object.assign(T.zh,{selectProjectJob:'选择项目任务'});

  function syncLanguageControls(){
    if(typeof tr!=='function')return;
    const nav=[['gmProjectsBtn','gmProjectsNav'],
               ['gmInventoryBtn','gmInventoryNav'],
               ['procurementStockBtn','procurementInventoryNav']];
    for(const [id,key] of nav){
      const btn=document.getElementById(id);
      if(btn)btn.textContent=tr(key);
    }
    // Inventory buttons use the same translated key. Keep any numeric badge.
    const inv=document.getElementById('inventoryBtn');
    if(inv){
      const textNodes=[...inv.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE);
      const key=(typeof isProcurementUser==='function'&&isProcurementUser())?'procurementWorkspace':'inventory';
      if(textNodes.length){textNodes[0].textContent=tr(key);}
      else inv.insertBefore(document.createTextNode(tr(key)),inv.firstChild);
      inv.dataset.k=key;
    }
    const involved=document.getElementById('openCalInvolvedBtn');
    if(involved){involved.dataset.k='manageInvolvedPeople';involved.textContent=tr('manageInvolvedPeople');}
  }
  // Normal navigation is rebuilt by different department modules. Refresh
  // labels on every configuration and on every language switch; never use a
  // stored previous-language label to decide the current display language.
  if(typeof configureNav==='function'){
    const previousConfigureNav=configureNav;
    configureNav=function(){
      const result=previousConfigureNav.apply(this,arguments);
      syncLanguageControls();
      return result;
    };
  }
  if(typeof setLang==='function'){
    const previousSetLang=setLang;
    setLang=function(language){
      const result=previousSetLang.apply(this,arguments);
      syncLanguageControls();
      requestAnimationFrame(syncLanguageControls);
      return result;
    };
  }
  syncLanguageControls();
})();

;
/* cargoLinkStep36Patch */
/* CargoLink Step 36 — post-completion multi-material reporting and client 2FA diagnostics. */
(function(){
  if(window.__clStep36Installed)return;
  window.__clStep36Installed=true;
  const otherValue='__other__';
  Object.assign(T.en,{
    s36ProgressFirst:'First record completed quantity and tonnage. Material usage is requested only when both targets are reached.',
    s36MaterialsTitle:'Materials actually used',s36MaterialsDetail:'Enter every material consumed to complete this manufactured item. Select Others for an item not in stock.',
    s36AddMaterial:'＋ Add more material',s36MaterialOther:'Others — not listed in inventory',s36OtherName:'Material name / description',s36OtherNamePh:'Describe the material used',s36OtherUnit:'Unit',s36MaterialQuantity:'Quantity used',
    s36Remove:'Remove',s36MaterialsRequired:'Add at least one material used after completing quantity and tonnage.',s36CompleteBoth:'Both the completed quantity and completed tonnage must reach their targets first.',
    s36OtherNotice:'Others is not deducted automatically. Procurement will receive a stock reconciliation request and must contact Manufacturing before adjusting inventory.',
    s36ProcNoticeTitle:'Materials requiring Procurement follow-up',s36ProcNoticeSub:'Manufacturing reported materials not found in inventory. Contact Manufacturing and manually reconcile stock; no automatic adjustment has been made.',
    s36MarkReviewed:'Mark resolved',s36Resolved:'Resolved',s36Pending:'Needs review',s36MaterialRecorded:'Material use recorded',s36Insufficient:'Not enough stock to record the selected quantities.',
    s36NoCodeStorage:'This browser does not have the project verification record. The Sales and Client accounts must access shared CargoLink data. A copied code alone cannot transfer projects between computers.',
    s36ProjectNeeded:'The matching project cannot be found in this browser. Use CargoLink with the same shared project data as Sales.',
    s36CodePreview:'Project found',s36CodeValid:'Verification code recognised — you can create the account.',s36CodeExpired:'This code expired. Request a new code from Sales.',
    s36CodeInvalid:'Code not found here. Check the code or ask Sales to confirm access to the same project data.',s36MaterialAlready:'Material usage for this item has already been recorded.'
  });
  Object.assign(T.zh,{
    s36ProgressFirst:'请先填写已完成的数量和吨位。只有两项都达到目标后，系统才会要求填写已使用物料。',
    s36MaterialsTitle:'实际使用的物料',s36MaterialsDetail:'填写完成此生产项目所使用的所有物料。如库存中没有该物料，请选择“其他”。',
    s36AddMaterial:'＋ 添加更多物料',s36MaterialOther:'其他（库存中未列出）',s36OtherName:'物料名称／说明',s36OtherNamePh:'描述实际使用的物料',s36OtherUnit:'单位',s36MaterialQuantity:'使用数量',
    s36Remove:'移除',s36MaterialsRequired:'完成数量与吨位后，请至少填写一种实际使用的物料。',s36CompleteBoth:'完成数量和完成吨位必须同时达到目标才能记录物料。',
    s36OtherNotice:'“其他”物料不会自动扣除库存。采购部门将收到库存核对请求，并须先联系生产部门，再手动调整库存。',
    s36ProcNoticeTitle:'需要采购部门跟进的物料',s36ProcNoticeSub:'生产部门使用了库存中未登记的物料。请联系生产部门，核对情况后手动调整库存；系统不会自动更改库存。',
    s36MarkReviewed:'标记已解决',s36Resolved:'已解决',s36Pending:'待跟进',s36MaterialRecorded:'已记录物料用量',s36Insufficient:'库存不足，无法记录所选的物料数量。',
    s36NoCodeStorage:'此浏览器没有对应的项目验证码记录。销售和客户账号必须共享 CargoLink 的项目数据。仅复制验证码无法在不同电脑之间同步项目。',
    s36ProjectNeeded:'此浏览器没有对应的项目。请使用与销售部门共享项目数据的 CargoLink。',
    s36CodePreview:'已找到项目',s36CodeValid:'验证码有效，可以创建客户账号。',s36CodeExpired:'验证码已过期，请向销售部门索取新的验证码。',
    s36CodeInvalid:'本地没有找到此验证码。请核对验证码，或联系销售部门确认使用相同的项目数据。',s36MaterialAlready:'此生产项目的物料用量已记录。'
  });

  function groupKey(t){return t?(t.groupId||t.id):'';}
  function siblings(t){const k=groupKey(t);return (salesProjectTasks||[]).filter(x=>groupKey(x)===k);}
  function currentItem(t){const idx=Number(document.querySelector('#manufacturingWorkItem')?.value||0);return {idx,item:t?.items?.[idx]||null};}
  function recorded(t,idx){return siblings(t).some(s=>(s.materialUsageRecords||[]).some(r=>r.manufacturedItemIndex===idx || (r.manufacturedItemIndex===undefined&&r.manufacturedItem===t?.items?.[idx]?.name)));}
  function itemDone(item,q,ton){
    if(!item)return false;
    const tq=Number(item.quantity)||0,tt=Number(item.tonnage)||0;
    if(tq<=0&&tt<=0)return false;
    return (tq<=0||Number(q)+1e-8>=tq) && (tt<=0||Number(ton)+1e-8>=tt) && Number.isFinite(Number(q)) && Number.isFinite(Number(ton));
  }
  const oldCompletion=manufacturingCompletionReady;
  manufacturingCompletionReady=function(task,preview=false){
    if(!task)return false;
    const items=(task.items||[]).map(i=>({...i}));
    if(preview){const {idx}=currentItem(task);if(items[idx]){items[idx].completedQuantity=Number(document.querySelector('#manufacturingWorkQuantityDone')?.value||0);items[idx].completedTonnage=Number(document.querySelector('#manufacturingWorkTonnageDone')?.value||0);}}
    const valid=items.filter(i=>i?.name&&(Number(i.quantity)>0||Number(i.tonnage)>0));
    return valid.length>0&&valid.every(i=>itemDone(i,i.completedQuantity||0,i.completedTonnage||0));
  };
  function materialOpts(task){
    const office=s7ActiveOfficeForTask(task);
    return `<option value="">${escapeHtml(tr('selectMaterialUsed'))}</option>${s7InventoryForOffice(office).map(i=>`<option value="${escapeHtml(i.id)}">${escapeHtml(i.code||'')} · ${escapeHtml(i.name||'')} (${tr('availableStock')}: ${s7InventoryAvailable(i)} ${escapeHtml(i.unit||'')})</option>`).join('')}<option value="${otherValue}">${tr('s36MaterialOther')}</option>`;
  }
  function materialRow(task,line={}){
    const id=String(line.id||'');
    return `<div class="s36MaterialRow">
      <div class="group"><label>${tr('materialUsedInUpdate')}</label><select class="s36MatSelect">${materialOpts(task)}</select></div>
      <div class="group"><label>${tr('s36MaterialQuantity')}</label><input class="s36MatQty" type="number" min="0.001" step="any" value="${escapeHtml(line.quantity||'')}"></div>
      <div class="s36OtherFields" style="display:none"><div class="group"><label>${tr('s36OtherName')}</label><input class="s36OtherName" placeholder="${tr('s36OtherNamePh')}" value="${escapeHtml(line.name||'')}"></div><div class="group"><label>${tr('s36OtherUnit')}</label><input class="s36OtherUnit" value="${escapeHtml(line.unit||'pcs')}"></div></div>
      <button type="button" class="btn mini alt s36Remove" style="margin:0;align-self:end">${tr('s36Remove')}</button>
    </div>`;
  }
  s7ManufacturingProgressCard=function(task){
    if(!canUpdateManufacturingWork(task))return '';
    const items=(task.items||[]).map((x,idx)=>({...x,idx})).filter(x=>x.name&&(Number(x.quantity)>0||Number(x.tonnage)>0));
    if(!items.length)return '';
    return `<div class="workUpdateCard"><h4>${tr('updateWork')}</h4><p>${tr('s36ProgressFirst')}</p><div id="manufacturingWorkMsg" class="msg"></div>
      <form id="manufacturingWorkForm" class="workUpdateForm">
      <div class="group"><label>${tr('selectItem')}</label><select id="manufacturingWorkItem">${items.map(i=>`<option value="${i.idx}">${escapeHtml(i.name)}</option>`).join('')}</select></div>
      <div class="group"><label>${tr('quantityDone')}</label><input id="manufacturingWorkQuantityDone" type="number" min="0" step="1" required placeholder="${tr('quantityDonePh')}"></div>
      <div class="group"><label>${tr('tonnageDone')}</label><input id="manufacturingWorkTonnageDone" type="number" min="0" step="any" required placeholder="${tr('tonnageDonePh')}"></div>
      <div class="group"><label>${tr('estimatedCompletionDate')}</label><input id="manufacturingWorkEta" type="date" required></div>
      <div class="group full" id="s36Materials" style="display:none"><div class="s36MaterialHead"><b>${tr('s36MaterialsTitle')}</b><p>${tr('s36MaterialsDetail')}</p></div><div id="s36MaterialRows"></div>
        <button type="button" id="s36AddRow" class="btn mini alt cl40AddMaterialBtn" aria-label="${tr('s36AddMaterial')}">${tr('s36AddMaterial')}</button>
        <p class="s36OtherWarning">⚠ ${tr('s36OtherNotice')}</p>
      </div>
      <div id="s36AlreadyRecorded" class="group full" style="display:none">✓ ${tr('s36MaterialAlready')}</div>
      <button class="btn full cl40SaveWorkBtn" type="submit">${tr('saveWorkUpdate')}</button>
      </form></div>`;
  };
  const baseSide=taskWorkspaceSummarySideHTML;
  taskWorkspaceSummarySideHTML=function(task){
    if(isManufacturingUser()&&canUpdateManufacturingWork(task)&&taskCargoStatus(task)==='Manufacturing'&&!['Rework Required','Rework Scheduled'].includes(currentQaQcUpdate(task)?.status)){
      const shortcut=task.inventoryWorkflowEnabled?`<div class="workUpdateCard s7v2InfoCard"><h4>${tr('inventory')}</h4><button class="btn mini" type="button" onclick="renderAdmin('inventory')">${tr('openInventory')}</button></div>`:'';
      return `<div class="workspaceSummarySide multiCards">${shortcut}${s7ManufacturingProgressCard(task)}</div>`;
    }
    return baseSide.apply(this,arguments);
  };
  function readRow(row){return {id:row.querySelector('.s36MatSelect')?.value||'',quantity:row.querySelector('.s36MatQty')?.value||'',name:row.querySelector('.s36OtherName')?.value.trim()||'',unit:row.querySelector('.s36OtherUnit')?.value.trim()||''};}
  function syncOther(row){const other=row.querySelector('.s36MatSelect')?.value===otherValue;const target=row.querySelector('.s36OtherFields');if(target)target.style.display=other?'grid':'none';const input=row.querySelector('.s36OtherName');if(input)input.required=false;}
  const prevBind=bindTaskWorkspaceForms;
  bindTaskWorkspaceForms=function(){
    const result=prevBind.apply(this,arguments);
    const form=document.querySelector('#manufacturingWorkForm'),task=currentTaskRoom();
    if(!form||!task||!document.querySelector('#s36Materials'))return result;
    const rows=document.querySelector('#s36MaterialRows'),area=document.querySelector('#s36Materials'),already=document.querySelector('#s36AlreadyRecorded');
    const select=document.querySelector('#manufacturingWorkItem');
    const group=groupKey(task),draft=getTaskRoomDraft(group).manufacturing||{};
    function saveDraft(){const entry=getTaskRoomDraft(group).manufacturing||{};getTaskRoomDraft(group).manufacturing={...entry,materialLines:[...rows.querySelectorAll('.s36MaterialRow')].map(readRow)};}
    function addRow(value={}){
      const div=document.createElement('div');div.innerHTML=materialRow(task,value);const row=div.firstElementChild;rows.appendChild(row);
      if(value.id)row.querySelector('.s36MatSelect').value=value.id;
      syncOther(row);
      row.querySelector('.s36Remove').onclick=()=>{if(rows.children.length>1)row.remove();else{row.querySelectorAll('input').forEach(i=>i.value='');row.querySelector('.s36MatSelect').value='';syncOther(row);}saveDraft();};
      row.addEventListener('change',()=>{syncOther(row);saveDraft();});row.addEventListener('input',saveDraft);
    }
    const existing=Array.isArray(draft.materialLines)?draft.materialLines:[];
    (existing.length?existing:[{}]).forEach(addRow);
    function syncVisibility(){
      const {idx,item}=currentItem(task);
      const q=document.querySelector('#manufacturingWorkQuantityDone')?.value,ton=document.querySelector('#manufacturingWorkTonnageDone')?.value;
      const reached=itemDone(item,q,ton),wasRecorded=recorded(task,idx);
      area.style.display=reached&&!wasRecorded?'block':'none';already.style.display=reached&&wasRecorded?'block':'none';
      const btn=form.querySelector('button[type="submit"]');if(btn)btn.textContent=tr('saveWorkUpdate');
    }
    document.querySelector('#s36AddRow').onclick=()=>{addRow();saveDraft();};
    ['#manufacturingWorkQuantityDone','#manufacturingWorkTonnageDone'].forEach(s=>document.querySelector(s)?.addEventListener('input',syncVisibility));
    select?.addEventListener('change',()=>{rows.innerHTML='';addRow();saveDraft();syncVisibility();});
    syncVisibility();
    return result;
  };

  // Step 41: one verified transaction for production progress + actual consumption + QA/QC handover.
  // The previous Step 36 handler used a legacy progress saver which could rerender the page
  // midway through a material update. It also rejected project-reserved materials as unavailable.
  updateManufacturingWork=function(taskId){
    const task=(salesProjectTasks||[]).find(t=>t.id===taskId);
    if(!task||!canUpdateManufacturingWork(task))return;
    if(['Rework Required','Rework Scheduled'].includes(currentQaQcUpdate(task)?.status)){
      showRequirementToast(tr('qaQcReworkEtaRequired'));return;
    }
    const itemIndex=Number(document.querySelector('#manufacturingWorkItem')?.value||0);
    const item=(task.items||[])[itemIndex];
    const quantityEl=document.querySelector('#manufacturingWorkQuantityDone');
    const tonnageEl=document.querySelector('#manufacturingWorkTonnageDone');
    const dateEl=document.querySelector('#manufacturingWorkEta');
    const quantity=Number(quantityEl?.value),tonnage=Number(tonnageEl?.value),eta=dateEl?.value||'';
    if(!item||!quantityEl?.value||!tonnageEl?.value||!Number.isFinite(quantity)||!Number.isFinite(tonnage)||quantity<0||tonnage<0||!eta){
      showRequirementToast(L==='zh'?'请填写有效的完成数量、完成吨位和预计完成日期。':'Enter valid completed quantity, completed tonnage and estimated completion date.');
      return;
    }
    const key=groupKey(task),office=s7ActiveOfficeForTask(task),alreadyReported=recorded(task,itemIndex);
    const finishedItem=itemDone(item,quantity,tonnage),materials=[];
    // An unused Add More row should never block Save Work. Partly entered rows still must be corrected.
    if(finishedItem&&!alreadyReported){
      const rawRows=[...document.querySelectorAll('#s36MaterialRows .s36MaterialRow')];
      for(const row of rawRows){
        const v=readRow(row);
        if(!v.id&&!String(v.quantity).trim()&&!v.name.trim())continue;
        const usedQty=Number(v.quantity);
        if(!v.id||!String(v.quantity).trim()||!Number.isFinite(usedQty)||usedQty<=0||(v.id===otherValue&&!v.name)){
          showRequirementToast(tr('s36MaterialsRequired'));
          (row.querySelector(!v.id?'.s36MatSelect':'.s36MatQty')||row.querySelector('.s36OtherName'))?.focus();return;
        }
        const stock=v.id===otherValue?null:s7InventoryItem(v.id);
        if(v.id!==otherValue&&(!stock||s7Office(stock.office)!==s7Office(office))){showRequirementToast(tr('materialSelectionRequired'));return;}
        materials.push({id:v.id,qty:usedQty,stock,name:stock?.name||v.name,unit:stock?.unit||v.unit||'pcs'});
      }
      if(!materials.length){showRequirementToast(tr('s36MaterialsRequired'));return;}
    }
    // Procurement may have RESERVED inventory for this specific project. That stock is not
    // 'available stock' globally, but MUST be usable by the reserving Manufacturing project.
    const reservation=typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task,office):null;
    const planned=new Map();
    for(const m of materials){if(m.stock)planned.set(m.id,(planned.get(m.id)||0)+m.qty);}
    const allocations=new Map();
    for(const [id,qty] of planned){
      const stock=s7InventoryItem(id);
      const reqItem=reservation?.items?.find(r=>r.inventoryItemId===id)||null;
      const projectReserve=Math.max(0,reqItem?Math.min(s7RequestRemaining(reqItem),s7Number(stock?.reservedStock)):0);
      const total=s7Number(stock?.totalStock),free=Math.max(0,s7InventoryAvailable(stock));
      const fromReserve=Math.min(qty,projectReserve),fromFree=qty-fromReserve;
      if(!stock||total+1e-7<qty||free+1e-7<fromFree){
        showRequirementToast(`${tr('s36Insufficient')} ${stock?.name||''} (${tr('availableStock')}: ${s7Round(free+projectReserve)} ${stock?.unit||''})`);
        return;
      }
      allocations.set(id,{stock,reqItem,fromReserve});
    }
    // Every validation above must finish before any records or inventory balances change.
    const previousProgress=cargoProgressPercent(task),stamp=nowStamp();
    siblings(task).forEach(t=>{
      const target=t.items?.[itemIndex];if(!target)return;
      const targetQty=Math.max(0,Number(target.quantity)||0),targetTon=Math.max(0,Number(target.tonnage)||0);
      target.completedQuantity=Math.min(quantity,targetQty||quantity);
      target.completedTonnage=Math.min(tonnage,targetTon||tonnage);
      target.estimatedCompletion=eta;
      const pq=targetQty>0?target.completedQuantity/targetQty*100:null;
      const pt=targetTon>0?target.completedTonnage/targetTon*100:null;
      target.progress=clampProgress(pq!==null&&pt!==null?Math.min(pq,pt):pq!==null?pq:pt!==null?pt:target.progress||0);
    });
    const records=[],notices=[];
    if(materials.length){
      // Aggregate stock updates to avoid double-deducting the same item in multiple rows.
      for(const [id,qty] of planned){
        const {stock,reqItem,fromReserve}=allocations.get(id);
        stock.totalStock=s7Round(Math.max(0,s7Number(stock.totalStock)-qty));
        if(fromReserve){
          stock.reservedStock=s7Round(Math.max(0,s7Number(stock.reservedStock)-fromReserve));
          reqItem.usedQty=s7Round(s7Number(reqItem.usedQty)+fromReserve);
        }
        s7AddMovement(stock,{type:tr('materialUsed'),totalDelta:-qty,reservedDelta:-fromReserve,task,
          remarks:`${item.name} · ${tr('s36MaterialRecorded')}`});
      }
      for(const line of materials){
        const isOther=line.id===otherValue;
        const record={id:`WORK-MAT-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
          groupId:key,projectId:task.projectId,manufacturedItem:item.name,manufacturedItemIndex:itemIndex,
          inventoryItemId:isOther?'':line.id,itemCode:isOther?'OTHER':line.stock.code,
          itemName:line.name,quantity:line.qty,unit:line.unit,by:me?.u||'Manufacturing',time:stamp,requiresProcurementReview:isOther};
        records.push(record);
        if(isOther)notices.push({id:`MAT-OTHER-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
          name:line.name,quantity:line.qty,unit:line.unit,projectId:task.projectId,groupId:key,office,
          by:me?.u||'',at:stamp,manufacturedItem:item.name,resolved:false});
        s7ProjectUpdate(task,{type:'materialUsage',stage:'Manufacturing',itemName:line.name,
          usageType:isOther?'other':'used',quantity:line.qty,
          remarks:isOther?'Procurement follow-up required':item.name});
      }
      siblings(task).forEach(t=>{
        t.materialUsageRecords=[...(t.materialUsageRecords||[]),...records.map(r=>({...r}))];
        t.materialOthersNotices=[...(t.materialOthersNotices||[]),...notices.map(n=>({...n}))];
      });
      if(reservation){
        reservation.usageRecords=reservation.usageRecords||[];
        records.filter(r=>r.inventoryItemId).forEach(r=>reservation.usageRecords.push({
          id:r.id,inventoryItemId:r.inventoryItemId,itemName:r.itemName,type:'used',quantity:r.quantity,
          remarks:r.manufacturedItem,by:r.by,time:r.time}));
      }
    }
    const updated=siblings(task)[0]||task;
    const allDone=manufacturingCompletionReady(updated,false);
    if(allDone){
      const qaOffice=updated.assignedOffice||me?.office||'';
      const qa={...currentQaQcUpdate(updated),status:'Awaiting Scheduling',qaOffice,
        manufacturingEta:eta,manufacturingCompletedAt:stamp,manufacturingCompletedBy:me?.u||'',
        inspectionDate:'',inspectionTime:'',inspectionLocation:'China',remarks:'',photoFileIds:[],photoNames:[],
        reportFileIds:[],reportNames:[],readyAt:stamp,completedAt:'',completedBy:''};
      siblings(task).forEach(t=>{t.cargoStatus='QA/QC';t.qaQcUpdate={...qa};t.cargoUpdatedAt=stamp;});
      (manufacturingTasks||[]).forEach(t=>{
        if(t.linkedSalesGroupId===key||t.linkedSalesTaskId===taskId||t.linkedSalesTaskId===key)t.status='Completed';
      });
      addCargoUpdate(updated,{type:'manufacturingCompleted',stage:'QA/QC',eta,
        quantityDone:quantity,tonnageDone:tonnage});
      try{
        const ws=getTaskWorkspace(key);
        if(ws&&typeof ensureWorkspaceFolder==='function')ensureWorkspaceFolder(ws,'QAQC');
        if(ws){
          ws.extraParticipants=Array.isArray(ws.extraParticipants)?ws.extraParticipants:[];
          (users||[]).filter(u=>u.dept==='Quality Assurance'&&officeBase(u.office)===officeBase(qaOffice)).forEach(u=>{
            if(!ws.extraParticipants.includes(u.u))ws.extraParticipants.push(u.u);
          });
        }
      }catch(e){console.warn('QA/QC workspace handover',e);}
      calItems=calItems.filter(c=>!(c.projectGroupId===key&&['logisticsEta','qaManufacturingEta'].includes(c.source)));
      if(eta)(users||[]).filter(u=>u.dept==='Quality Assurance'&&officeBase(u.office)===officeBase(qaOffice)).forEach(u=>{
        calItems.push({title:`${updated.projectId} · ${tr('qaQcEtaCalendar')}`,date:eta,time:'',location:qaOffice,
          person:'',reminder:'',remarks:'',owner:u.u,source:'qaManufacturingEta',projectGroupId:key});
      });
      const activity={id:`QA-UPD-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
        type:'qaQcReady',stage:'QA/QC',manufacturingEta:eta,qaOffice,time:stamp,by:me?.u||'Manufacturing'};
      cargoUpdateStore(key).push(activity);
      if(typeof recordRecentActivity==='function')recordRecentActivity(updated,activity);
    }else{
      const progressItem=updated.items?.[itemIndex]||{};
      addCargoUpdate(updated,{type:'manufacturingProgress',stage:taskCargoStatus(updated),
        itemName:progressItem.name||'',quantityDone:progressItem.completedQuantity??quantity,
        tonnageDone:progressItem.completedTonnage??tonnage,eta});
    }
    syncLogisticsProgressAutomation(updated,previousProgress,allDone);
    clearTaskRoomDraft(key,'manufacturing');
    const saved=save();
    if(saved?.ok===false){
      showRequirementToast(L==='zh'?'保存失败：请检查网络连接后重试。':'Save failed. Check your connection and try again.');
      return;
    }
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    if(allDone)showSuccessToast(L==='zh'?'生产与物料消耗已保存，项目已转交质检部门。':'Production and material usage saved. Project handed over to QA/QC.');
    else if(materials.length)showSuccessToast(L==='zh'?'生产进度与物料消耗已保存。':'Production and material usage saved.');
    else showSuccessToast(tr('workUpdated'));
  };

  // Procurement follow-up: shown on Procurement Inventory and Purchase Requests pages.
  function pendingNotices(){const seen=new Set(),office=s7Office(me?.office);const result=[];
    (salesProjectTasks||[]).forEach(t=>(t.materialOthersNotices||[]).forEach(n=>{if(s7Office(n.office)!==office||seen.has(n.id))return;seen.add(n.id);result.push(n);}));
    return result.sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
  }
  function panelHtml(){const notices=pendingNotices();if(!notices.length)return '';
    const content=notices.map(n=>`<div class="s36Notice"><div><b>${escapeHtml(n.projectId||'')} · ${escapeHtml(n.name||'')}</b><small>${escapeHtml(n.manufacturedItem||'')} · ${n.quantity} ${escapeHtml(n.unit||'')} · ${escapeHtml(n.by||'')} · ${escapeHtml(n.at||'')}</small></div>${n.resolved?`<span class="s36Resolved">✓ ${tr('s36Resolved')}</span>`:`<button class="btn mini" type="button" onclick="resolveOtherMaterialNotice('${n.id.replace(/[^a-zA-Z0-9_-]/g,'')}')">${tr('s36MarkReviewed')}</button>`}</div>`).join('');
    return `<div id="s36ProcNotices" class="card s36ProcAlert"><div class="panelTitle"><h3>⚠ ${tr('s36ProcNoticeTitle')} (${notices.filter(n=>!n.resolved).length})</h3><p>${tr('s36ProcNoticeSub')}</p></div>${content}</div>`;
  }
  window.resolveOtherMaterialNotice=function(id){if(!isProcurementUser())return;let changed=false;const office=s7Office(me?.office);
    (salesProjectTasks||[]).forEach(t=>(t.materialOthersNotices||[]).forEach(n=>{if(n.id===id&&s7Office(n.office)===office){n.resolved=true;n.resolvedBy=me.u;n.resolvedAt=nowStamp();changed=true;}}));
    if(changed){save();renderAdmin(page,{preserveScroll:true,animate:false});}
  };
  const prevRender=renderAdmin;
  renderAdmin=function(p,opts){const r=prevRender.apply(this,arguments);const dest=p||page;
    if(isProcurementUser()&&['dash','procurementStock','inventory','procurementRequests','procurementWork','purchaseRequests','deptTasks','ongoing'].includes(dest)){
      const parent=document.querySelector('#content');if(parent&&!parent.querySelector('#s36ProcNotices'))parent.insertAdjacentHTML('afterbegin',panelHtml());
    }
    return r;
  };


})();

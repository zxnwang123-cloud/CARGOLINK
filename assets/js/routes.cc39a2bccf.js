/* cargoLinkNavigationRoutes */
/* CargoLink navigation. Each site path also has a static index document.
   The downloadable one-file edition uses fragments so it works without a server. */
window.CargoPaths=(()=>{
  const mount=document.querySelector('meta[name="cargolink-root"]');
  const single=!mount||location.protocol==='file:';
  const root=new URL(mount?.content||'.',location.href);
  // Resolve relative head assets while the original entry URL is still current.
  // The standalone document embeds its icons, so keep its data URLs intact.
  if(!single){
    for(const link of document.head.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"],link[rel="manifest"]')){
      const href=link.getAttribute('href');
      if(href)link.href=new URL(href,document.baseURI).href;
    }
  }
  const local=new URL(location.href);
  local.search='';local.hash='';
  const panels={calendar:'calendarModal',chat:'globalChatModal',notifications:'notificationsModal'};
  const paths={
    dash:'dashboard',recentActivity:'activity',acc:'accounts',projectCreate:'projects/new',
    ongoing:'projects',completed:'projects/completed',gmProjects:'projects',
    manageAssign:'assignments',bindClient:'clients',req:'requests',taskRoom:'projects/view',
    inventory:'inventory',gmInventory:'inventory',procurementStock:'inventory',
    procurementItems:'procurement'
  };
  const allowed=new Set(['','login','client-login','projects/attention',...Object.values(paths),...Object.keys(panels)]);
  let live=false,applying=false,queued=false,returning=false;

  function current(){
    const value=single?location.hash.slice(1):location.pathname.slice(root.pathname.length)+location.search;
    const [bare,params]=value.split('?');
    const path=bare.replace(/(^\/+|index\.html$|\/+$)/g,'').replace(/\/+$/,'');
    if(!allowed.has(path))return '';
    const key=new URLSearchParams(params).get('id');
    if(path==='projects/view'&&key&&key.length<=256)return path+'?id='+encodeURIComponent(key);
    return path;
  }
  function urlFor(key){
    const [path,query]=key.split('?');
    const suffix=(path?path+'/':'')+(query?'?'+query:'');
    if(single)return local.href+(suffix?'#/'+suffix:'');
    return new URL(suffix,root).href;
  }
  function update(key,replace=false,behind=null){
    const target=urlFor(key);
    const state={cargoPath:key,behind,panelEntry:!!behind&&!replace};
    if(target===location.href){
      if(history.state?.cargoPath!==key)history.replaceState(state,'',target);
      return;
    }
    history[replace?'replaceState':'pushState'](state,'',target);
  }
  function routeOfPage(){
    if(page==='taskRoom'){
      if(!currentTaskRoomId)return 'dashboard';
      return 'projects/view?id='+encodeURIComponent(currentTaskRoomId);
    }
    if(page==='inventory'&&isProcurementUser())return 'procurement';
    if(page==='ongoing'&&document.querySelector('#content .deptTaskTab.attention.active'))return 'projects/attention';
    return paths[page]||'dashboard';
  }
  function openPanel(){
    return Object.keys(panels).find(k=>document.getElementById(panels[k])?.classList.contains('show'));
  }
  function sync(replace=false){
    if(!live||applying||returning||!me||$('#systemPage').classList.contains('hide'))return;
    const behind=routeOfPage(),panel=openPanel();
    if(!replace&&!panel&&history.state?.panelEntry&&history.state.behind===behind&&current()===history.state.cargoPath){
      returning=true;
      history.back();
      return;
    }
    update(panel||behind,replace||(!panel&&Object.hasOwn(panels,current())),panel?behind:null);
  }
  function schedule(){
    if(queued||!live||applying||returning)return;
    queued=true;
    queueMicrotask(()=>{queued=false;sync()});
  }
  function pageFor(path){
    let p;
    switch(path){
      case 'projects':p=isGeneralManagerUser()?'gmProjects':'ongoing';break;
      case 'projects/attention':p='ongoing';break;
      case 'projects/completed':p='completed';break;
      case 'inventory':p=isGeneralManagerUser()?'gmInventory':isProcurementUser()?'procurementStock':'inventory';break;
      case 'procurement':p=isProcurementUser()?'inventory':'procurementItems';break;
      default:p=Object.keys(paths).find(name=>paths[name]===path)||'dash';
    }
    if(p==='taskRoom'||normalizePage(p)!==p)return 'dash';
    if(p==='acc'&&!isAdminUser()&&!isHRUser())return 'dash';
    if(p==='bindClient'&&!isAdminUser()&&!isSalesUser())return 'dash';
    return p;
  }
  function taskTab(path){
    if(!['projects','projects/completed','projects/attention'].includes(path))return;
    const tab=path==='projects/attention'?'attention':path==='projects/completed'?'completed':'ongoing';
    const button=Array.from(document.querySelectorAll('#content .deptTaskTab')).find(el=>(el.getAttribute('onclick')||'').includes("'"+tab+"'"));
    if(button&&!button.classList.contains('active'))button.click();
  }
  function closePanels(keep){
    if(keep!=='calendar'&&$('#calendarModal').classList.contains('show'))closeCalendarPopup();
    if(keep!=='notifications'&&$('#notificationsModal').classList.contains('show'))closeNotifications();
    if(keep!=='chat'&&$('#globalChatModal').classList.contains('show'))closeGlobalChat();
  }
  function render(key,first){
    const [path,query]=key.split('?');
    const target=pageFor(path);
    const showPage=first?openDashboard:renderAdmin;
    if(path==='projects/view'){
      const id=new URLSearchParams(query).get('id');
      const task=id?salesProjectTasks.find(t=>String(t.id)===id):null;
      // Use the same access and assignment checks as clicking a visible card.
      if(first||!task)showPage('dash');
      if(task&&canAccessSalesTask(task))openTaskWorkspace(task.id);
      else if(!first&&task)renderAdmin('dash');
      return;
    }
    if(!first&&routeOfPage()===key)return;
    if(target==='ongoing'||target==='completed')dashboardStageFilter='';
    showPage(target);
    if(target==='ongoing'||target==='completed')taskTab(path);
  }
  function navigate(first=false){
    if(!live)return;
    applying=true;
    try{
      const key=current();
      const panel=Object.hasOwn(panels,key)?key:null;
      const state=history.state;
      const behind=panel&&state?.cargoPath===key&&typeof state.behind==='string'?state.behind:'dashboard';
      const target=panel?behind:key;
      if(!first&&target!==routeOfPage()){
        document.querySelectorAll('.modal.show').forEach(el=>{
          if(!Object.values(panels).includes(el.id))el.classList.remove('show');
        });
        document.querySelector('.icloudPreviewBackdrop')?.remove();
        if($('#cloudDialog')?.open)$('#cloudDialog').close();
      }
      closePanels(panel);
      render(target,first);
      if(panel&&openPanel()!==panel){
        if(panel==='calendar')openCalendarPopup();
        if(panel==='chat')openGlobalChat(true);
        if(panel==='notifications')openNotifications();
      }
    }finally{
      applying=false;
      sync(true);
    }
  }
  function enter(restore){
    // A session must have been checked with Supabase before any route opens.
    live=true;
    if(restore&&current()==='projects/new'){
      const saved=JSON.parse(sessionStorage.getItem('clV2SessionView')||'null');
      if(saved?.page==='projectCreate'&&saved.salesEditId&&salesProjectTasks.some(t=>t.id===saved.salesEditId&&canAccessSalesTask(t)))salesEditId=saved.salesEditId;
    }
    navigate(true);
  }
  function leave(){
    live=false;
    update('',true);
  }
  function loginMode(){
    if(live)return;
    setMode(current()==='client-login'?'client':'staff');
  }
  function selectMode(){
    if(!live&&['','login','client-login'].includes(current()))update(mode==='client'?'client-login':'',true);
  }
  function start(){
    for(const id of Object.values(panels)){
      const el=document.getElementById(id);
      if(el)new MutationObserver(schedule).observe(el,{attributes:true,attributeFilter:['class']});
    }
    for(const id of ['staffTab','clientTab'])document.getElementById(id).addEventListener('click',selectMode);
    window.addEventListener('popstate',()=>{
      returning=false;
      if(live)navigate();else loginMode();
    });
    window.addEventListener('pageshow',event=>{
      if(event.persisted&&live&&!sessionStorage.getItem('cargo.v2.session')){
        $('#systemPage').classList.add('hide');
        location.reload();
      }
    });
    loginMode();
    if(!single)update(current(),true);
  }
  return {start,enter,leave,schedule};
})();

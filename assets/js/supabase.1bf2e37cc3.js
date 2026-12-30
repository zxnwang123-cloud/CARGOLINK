/* cargoLinkSupabaseV2 */
/* Supabase is authoritative. A revision covers a transaction across the modules
   it changed. Stale clients merge independent edits or ask before discarding work. */
const CargoCloud=(()=>{
 const service='https://fqvrggkhcummmjmisipd.supabase.co/functions/v1/cargolink-v2';
 let endpoint=service+'?forceFunctionRegion=ap-southeast-1';
 const authKey='cargo.v2.session';
 const label=(en,zh)=>L==='zh'?zh:en;
 const badge=$('#cloudStatus'),form=$('#loginForm'),loginButton=$('#loginSubmit');
 const dialog=$('#cloudDialog'),out=$('#cloudFeedback');
 const txt={
   invalid_login:['Check your username, password and login type.','请检查用户名、密码和登录类型。'],
   session:['Session ended. Please sign in again.','登录已失效，请重新登录。'],
   wrong_password:['Current password is incorrect.','当前密码不正确。'],
   slow_down:['Too many attempts. Try again in 5 minutes.','尝试次数过多，请 5 分钟后再试。'],
   password_length:['Use 8–128 characters for staff and clients. Admin needs at least 12.','员工及客户密码需 8 至 128 个字符，管理员密码至少 12 个字符。'],
   duplicate:['This username is already in use or has been retired.','用户名已使用或已停用。'],
   fixed_username:['Usernames stay fixed to protect project and chat history.','为保护历史记录，用户名不可更改。'],
   username:['Use up to 64 letters, numbers, spaces, dots, hyphens or underscores. Choose a unique name.','请使用不超过 64 位的字母、汉字、数字、空格、点、连字符或下划线，用户名不可重复。'],
   client_details:['Check your company and email.','请检查公司及邮箱。'],
   account_protected:['This account is protected.','此账号受保护。'],
   code:['Invalid or replaced code. Ask Sales for the current code.','验证码无效或已被替换，请向销售部门索取最新验证码。'],
   expired:['Code expired. Ask Sales for a new code.','验证码已过期，请向销售部门索取新验证码。'],
   bound:['This account is already linked to that project.','该账号已绑定此项目。'],
   forbidden:['Your account cannot make this change.','您的账号无权进行此更改。'],
   invalid_data:['The server rejected an invalid record.','服务器拒绝了无效记录。'],
   file:['Could not transfer the file. Check the file and connection.','文件传输失败，请检查文件和网络。'],
   limit:['This upload is too large. Select a smaller file.','上传内容过大，请选择较小的文件。'],
   bulk_loss:['A large deletion was blocked.','已阻止批量删除。'],
   conflict:['Someone else edited the same record. Your changes are still in this tab. Copy any details you need before reloading.','其他人已修改同一条记录。您的修改仍保留在本页，请在重新加载前复制需要保留的内容。'],
   network:['Cannot reach Supabase. Check your connection and retry.','无法连接 Supabase，请检查网络后重试。'],
   server:['Supabase could not complete the request. Please retry.','Supabase 未能完成请求，请重试。']
 };
 const say=e=>label(...(txt[e?.code]||txt.server));
 const error=code=>Object.assign(new Error(code),{code});
 let token='',revision=-1,base={},active=false,actor=null,writing=null,polling=null,
   timer=0,pollTimer=0,retryTimer=0,problem=null,state='idle',dirty=false,applying=false,closing=false;
 let syncingAccount=false,edits=0,rotation=false,deferRender=false,signInName='';
 const langStatus={ok:['Synced','已同步'],saving:['Saving','保存中'],loading:['Connecting','连接中'],error:['Changes not saved','未保存'],offline:['Offline','已离线'],conflict:['Conflicting changes','更改冲突'],idle:['Connecting','连接中']};
 function show(s){
   state=s;
   const visible=navigator.onLine===false?'offline':s;
   badge.dataset.state=visible;
   const text=label(...langStatus[visible]);
   const status=badge.querySelector('span');
   if(status.textContent!==text)status.textContent=text;
   if(!$('#cloudRecovery').hidden){
     $('#cloudInfo').textContent=problem?say(problem):text;
     $('#cloudReauth').hidden=problem?.code!=='session';
     $('#cloudDiscard').hidden=!dirty||!problem;
     $('#cloudRetry').hidden=!problem||problem.code==='conflict';
   }
 }
 async function call(action,body={},useToken=token){
   // The login body is JSON text. It has no custom session header, so a
   // browser can send it without a separate cross-origin OPTIONS request.
   const headers={'Content-Type':action==='login'&&!useToken?'text/plain;charset=UTF-8':'application/json'};
   if(useToken)headers['x-cargo-session']=useToken;
   let response,data;
   const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),60000);
   try{
     response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({action,...body}),cache:'no-store',credentials:'omit',signal:abort.signal});
     if(response.status>=502)endpoint=service;
     data=await response.json();
   }catch{endpoint=service;throw error('network')}finally{clearTimeout(timeout)}
   if(!response.ok||data.error)throw error(data.error||(response.status===413?'limit':'server'));
   return data;
 }
 const eq=(a,b)=>{
   if(a===b)return true;
   if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
   const keys=Object.keys(a);
   return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&eq(a[k],b[k]));
 };
 const dict=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function merge(old,ours,theirs,path=''){
   if(eq(ours,old))return theirs;
   if(eq(theirs,old)||eq(ours,theirs))return ours;
   if(path==='.clUsers')return theirs;
   if([old??{},ours,theirs].every(dict)){
     const result={};
     for(const k of new Set([...Object.keys(old||{}),...Object.keys(ours),...Object.keys(theirs)])){
       if(['__proto__','constructor','prototype'].includes(k))throw error('invalid_data');
       const val=merge(old?.[k],ours[k],theirs[k],path+'.'+k);
       if(val!==undefined)result[k]=val;
     }
     return result;
   }
   if([old??[],ours,theirs].every(Array.isArray)){
     const sets=[old||[],ours,theirs];
     if(sets.every(arr=>arr.every(x=>typeof x==='string'))){
       return [...new Set([...theirs,...ours])].filter(x=>!(old||[]).includes(x)||(ours.includes(x)&&theirs.includes(x)));
     }
     if(sets.every(arr=>arr.every(x=>x?.id)&&new Set(arr.map(x=>x.id)).size===arr.length)){
       const [a,b,c]=sets.map(x=>new Map(x.map(y=>[y.id,y])));
       const combined=[...new Set([...c.keys(),...b.keys()])].map(k=>merge(a.get(k),b.get(k),c.get(k),path+'[]')).filter(Boolean);
       if(path.endsWith('.messages')||path.startsWith('.clDirectChats.'))combined.sort((x,y)=>(x.createdAt||x.sentAt||0)-(y.createdAt||y.sentAt||0));
       if(path==='.clRecentActivityLog')combined.sort((x,y)=>String(y.time||'').localeCompare(String(x.time||'')));
       return combined;
     }
     if(sets.every(arr=>arr.every(dict))&&(old||[]).every(x=>ours.some(y=>eq(x,y))&&theirs.some(y=>eq(x,y)))){
       return [...theirs,...ours.filter(x=>!theirs.some(y=>eq(x,y)))];
     }
     if(path==='.clRecentActivityLog')return [...theirs,...ours.filter(x=>!theirs.some(y=>eq(x,y)))].slice(0,200);
   }
   if(/ChatReadState\./.test(path)&&Number.isFinite(ours)&&Number.isFinite(theirs))return Math.max(ours,theirs);
   if(/\.clProjectUndoRedoV1\..*\.undo$/.test(path))return [...theirs,...ours.filter(x=>!theirs.some(y=>y.id===x.id))].slice(-5);
   if(/\.(cargoUpdatedAt|updatedAt|lastActivity|lastUpdated|lastMessageAt)$/.test(path))return theirs;
   throw error('conflict');
 }
 function collectRefs(v,set=new Set()){
   if(typeof v==='string'&&v.startsWith('idb://asset-'))set.add(v);
   else if(v&&typeof v==='object')for(const value of Object.values(v))collectRefs(value,set);
   return set;
 }
 // Keep the server's attachment IDs in the workspace. Only fetch the bytes
 // for a visible thumbnail, preview, download or an explicit full export.
 const pendingFiles=new Map(),fileCache=new Map();
 let fileBytes=0,remoteRefs=new Set();
 function acceptRefs(data){
   remoteRefs=collectRefs(data);
   for(const [ref,url] of fileCache)if(!remoteRefs.has(ref)){fileCache.delete(ref);fileBytes-=url.length}
 }
 async function resolveFile(ref){
   if(typeof ref!=='string'||!ref.startsWith('idb://asset-'))return ref;
   if(!active||closing)throw error('session');
   if(cloudCache.contents.has(ref))return cloudCache.contents.get(ref);
   if(fileCache.has(ref)){
     const data=fileCache.get(ref);fileCache.delete(ref);fileCache.set(ref,data);return data;
   }
   if(pendingFiles.has(ref))return pendingFiles.get(ref);
   const current=token;
   const pending=(async()=>{
     const file=await call('getFile',{ref},current);
     if(!active||current!==token||closing)throw error('session');
     if(typeof file.data!=='string'||!file.data.startsWith('data:'))throw error('file');
     if(remoteRefs.has(ref)){
       fileCache.set(ref,file.data);fileBytes+=file.data.length;
       while(fileBytes>24*1024*1024){
         const first=fileCache.keys().next().value;
         fileBytes-=fileCache.get(first).length;fileCache.delete(first);
       }
     }
     return file.data;
   })();
   pendingFiles.set(ref,pending);
   try{return await pending}finally{pendingFiles.delete(ref)}
 }
 window.cargoResolveAsset=resolveFile;
 window.cargoResolveAssetSync=x=>cloudCache.contents.get(x)||fileCache.get(x)||x;
 async function openFile(ref){
   if(typeof ref!=='string'||!ref.startsWith('idb://asset-'))return ref;
   const msg=label('Loading file…','文件加载中…');
   const notice=setTimeout(()=>showSuccessToast(msg),300);
   try{return await resolveFile(ref)}
   catch(e){
     if(e.code==='session'&&active&&!closing)report(e);
     else if(active&&!closing)showRequirementToast(say(e));
     return '';
   }finally{
     clearTimeout(notice);
     const toast=$('#appToast');
     if(toast?.textContent===msg)toast.classList.remove('show');
   }
 }
 const thumbnails=typeof IntersectionObserver!=='undefined'&&new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     thumbnails.unobserve(entry.target);
     loadThumb(entry.target);
   }
 },{rootMargin:'80px'});
 const thumbQueue=[];
 let thumbWorkers=0;
 async function loadThumb(img){
   thumbQueue.push(img);
   if(thumbWorkers>=2)return;
   ++thumbWorkers;
   try{
     while(thumbQueue.length&&active&&!closing){
       const next=thumbQueue.shift();
       if(!next.isConnected)continue;
       const ref=next.dataset.fileRef;
       try{
         const data=await resolveFile(ref);
         if(next.isConnected&&next.dataset.fileRef===ref)next.src=data;
       }catch{if(next.isConnected)next.alt=label('Open to retry','打开重试')}
     }
   }finally{--thumbWorkers}
 }
 function thumbnail(icon,ref){
   const img=document.createElement('img');img.alt='';icon.replaceChildren(img);
   if(!ref.startsWith('idb://asset-')){img.src=ref;return}
   img.dataset.fileRef=ref;
   if(thumbnails)thumbnails.observe(img);else loadThumb(img);
 }
 async function transfer(refs,work){
   const todo=[...refs];
   let failure=null;
   async function worker(){
     try{while(todo.length&&!failure)await work(todo.pop())}catch(e){failure=e}
   }
   if(todo.length)await Promise.all([worker(),worker(),worker()]);
   if(failure)throw failure;
 }
 async function uploadFiles(data){
   await transfer([...collectRefs(data)].filter(k=>!remoteRefs.has(k)&&!cloudCache.uploaded.has(k)),async ref=>{
     const content=cloudCache.contents.get(ref);
     if(!content)throw error('file');
     await call('putFile',{ref,data:content});cloudCache.uploaded.add(ref);
   });
 }
 function writable(k){
   if(k==='clUsers'||!Object.hasOwn(base,k))return false;
   if(['Client','HR'].includes(actor?.role))return ['clGroupChatReadState','clGroupChats','clDirectChats','clDirectChatReadState','clNotificationDismissals','clCalendarItems'].includes(k);
   if(k==='clClientVerificationCodes')return ['Admin','Sales'].includes(actor.role);
   return true;
 }
 function snapshot(){
   const copy={...base};
   for(const k of Object.keys(base))if(writable(k)){
     const value=clStore.getItem(k);
     if(value==null)throw error('invalid_data');
     copy[k]=JSON.parse(value);
   }
   return copy;
 }
 const diff=(a,b)=>Object.fromEntries(Object.entries(b).filter(([k,v])=>writable(k)&&!eq(v,a[k])));
 function busy(){
   const el=document.activeElement;
   return isLiveSyncPaused()||!!document.querySelector('.modal.show:not(#cloudDialog):not(#globalChatModal):not(#notificationsModal):not(#calendarModal)')||
     !!(!el?.matches('#globalChatInput,#taskMessageInput')&&el?.matches('input:not([type="button"]):not([type="checkbox"]),textarea,select,[contenteditable="true"]')&&el.closest('#systemPage,.modal.show'))||
     !!document.querySelector('#accForm input[name="u"]')?.value||!!document.querySelector('#accForm input[name="p"]')?.value||
     (typeof salesPendingUploads!=='undefined'&&!!salesPendingUploads.length);
 }
 function paint(){
   if(!active||!me)return;
   if(busy()){deferRender=true;return}
   deferRender=false;
   const drafts=['globalChatInput','taskMessageInput'].map(id=>document.getElementById(id)).filter(Boolean).map(el=>({
     id:el.id,text:el.value,active:document.activeElement===el,start:el.selectionStart,end:el.selectionEnd
   }));
   try{
     refreshLiveUI();
     for(const d of drafts){
       const el=document.getElementById(d.id);
       if(!el)continue;
       el.value=d.text;
       if(d.active){el.focus({preventScroll:true});el.setSelectionRange(d.start,d.end)}
     }
   }catch(e){console.warn('CargoLink refresh',e)}
 }
 function install(data){
   applying=true;
   try{
     cloudCache.install(data);
     const next=readPersistedState();
     const installedVersion=clStore.version;
     applyAppState(next);
     liveSyncSnapshot=JSON.stringify(installedVersion===clStore.version?next:readPersistedState());
     if(actor)me=all().find(u=>u.u===actor.u)||actor;
   }finally{applying=false}
 }
 function schedulePull(ms){
   clearTimeout(pollTimer);
   if(!active||closing)return;
   const chatOpen=document.querySelector('#globalChatModal.show')||page==='taskRoom';
   pollTimer=setTimeout(()=>pull(),ms??(document.hidden?60000:chatOpen?3800:14000));
 }
 function notify(){
   try{liveSyncChannel?.postMessage({type:'cloud-committed',sourceId:liveSyncId,at:Date.now()})}catch{}
 }
 function clearError(){problem=null;clearTimeout(retryTimer);show(dirty?'saving':'ok')}
 function report(e){
   problem=e;
   if(e?.code==='session'&&!dirty){end(false,true);return}
   show(e?.code==='conflict'?'conflict':dirty?'error':'offline');
   if(dirty){
     if(['conflict','session'].includes(e?.code)&&!dialog.open&&!closing)openPanel();
     else try{showRequirementToast(say(e))}catch{}
     if(['network','server'].includes(e?.code)){
       clearTimeout(retryTimer);retryTimer=setTimeout(()=>flush().catch(()=>{}),12000);
     }
   }
 }
 async function pull(force=false,render=true){
   if(!active||closing)return;
   if(polling){await polling;if(!force)return}
   if(writing||dirty||(!force&&(document.hidden||busy()||syncingAccount))){schedulePull(4000);return}
   const current=token;
   polling=(async()=>{
     const response=await call('load',{revision:force?-1:revision});
     if(!active||current!==token||response.revision<revision||dirty||writing||(!force&&syncingAccount))return;
     if(!response.unchanged){
       if(!force&&busy())return;
       const changed=!eq(response.data,base);
       actor=response.user;revision=response.revision;base=response.data;
       if(changed||force){acceptRefs(base);install(base);if(render)paint()}
     }
     clearError();
   })();
   try{await polling}catch(e){report(e);if(force)throw e}finally{polling=null;schedulePull()}
 }
 function scheduleSave(k){
   if(!active||applying||!writable(k))return;
   ++edits;dirty=true;
   if(problem?.code==='conflict'){show('conflict');return}
   show('saving');clearTimeout(timer);timer=setTimeout(()=>flush().catch(()=>{}),200);
 }
 cloudCache.listen(scheduleSave);
 async function flush(){
   clearTimeout(timer);
   if(writing){await writing;if(!dirty)return;return flush()}
   if(!dirty||!active)return;
   if(problem?.code==='conflict')throw problem;
   writing=(async()=>{
     let attempts=0;
     while(dirty&&active){
       const target=snapshot(),delta=diff(base,target),counter=edits;
       if(!Object.keys(delta).length){dirty=false;break}
       show('saving');
       await uploadFiles(delta);
       const response=await call('save',{revision,patch:delta});
       if(response.conflict){
         if(++attempts>5)throw error('conflict');
         acceptRefs(response.data);
         const local=snapshot(),merged=merge(base,local,response.data);
         base=response.data;revision=response.revision;actor=response.user;
         install(merged);dirty=Object.keys(diff(base,merged)).length>0;
         if(!eq(local,merged))paint();
         continue;
       }
       if(!response.ok||!Number.isInteger(response.revision))throw error('server');
       base=target;revision=response.revision;dirty=edits!==counter;notify();
     }
     clearError();
   })();
   try{await writing}catch(e){report(e);throw e}finally{writing=null;schedulePull()}
 }
 function loginError(e){
   const n=$('#err');n.textContent=say(e);n.style.display='block';
 }
 function lockLogin(lock){
   loginButton.disabled=lock;
   for(const id of ['staffTab','clientTab','openReq'])$('#'+id).disabled=lock;
   loginButton.textContent=lock?label('Connecting…','连接中…'):rotation?label('Set password & sign in','设置密码并登录'):tr('login');
 }
 function rotate(on){
   rotation=on;
   $('#cloudFirst').hidden=!on;
   for(const el of [$('#cloudNew'),$('#cloudRepeat')]){el.required=on;if(!on)el.value=''}
   $('#user').readOnly=on;$('#pass').readOnly=on;
   lockLogin(false);
 }
 async function open(tokenValue,restore,initial=null){
   token=tokenValue;
   const result=initial?.data?initial:await call('load',{revision:-1});
   if(!result?.data||!result.user||!Number.isInteger(result.revision))throw error('server');
   acceptRefs(result.data);
   actor=result.user;signInName=actor.loginName||actor.u;revision=result.revision;base=result.data;
   install(base);
   if(!me||me.u!==actor.u)throw error('session');
   const saved=restore?JSON.parse(sessionStorage.getItem('clV2Session')||'null'):null;
   if(saved?.username===actor.u&&saved.expiresAt>Date.now()){
     sessionState=saved;scheduleSessionTimeout();
   }else{clearViewState();persistSession(me)}
   sessionStorage.setItem(authKey,token);
   active=true;dirty=false;clearError();
   rotate(false);form.reset();$('#err').style.display='none';
   CargoPaths.enter(restore);
   schedulePull();
 }
 async function login(e){
   e.preventDefault();
   if(loginButton.disabled||active)return;
   $('#err').style.display='none';
   if(rotation&&$('#cloudNew').value!==$('#cloudRepeat').value){
     $('#err').textContent=label('The new passwords do not match.','两次输入的密码不一致。');$('#err').style.display='block';return;
   }
   lockLogin(true);
   try{
     const response=await call('login',{bootstrap:true,username:$('#user').value.trim(),password:$('#pass').value,mode,newPassword:rotation?$('#cloudNew').value:undefined},'');
     if(response.changeRequired){rotate(true);$('#cloudNew').focus();return}
     sessionStorage.setItem(authKey,response.token);
     rotate(false);lockLogin(true);
     await open(response.token,false,response);
   }catch(e){
     if(e.code==='invalid_login')rotate(false);
     loginError(e);
   }finally{lockLogin(false)}
 }
 async function end(share=true,expired=false){
   if(closing)return;
   closing=true;
   if(dirty&&!expired){
     try{await flush()}catch{closing=false;openPanel();return}
   }
   closeMenu();if(dialog.open)dialog.close();
   const oldToken=token;
   if(share&&actor)try{window.cargoLinkAuthChannel?.postMessage({type:'logout',username:actor.u,at:Date.now(),sourceId:liveSyncId})}catch{}
   active=false;token='';clearTimeout(pollTimer);clearTimeout(retryTimer);
   thumbnails?.disconnect?.();thumbQueue.length=0;fileCache.clear();fileBytes=0;pendingFiles.clear();remoteRefs.clear();
   sessionStorage.removeItem(authKey);clearSession();
   CargoPaths.leave();
   if(expired)sessionStorage.setItem('clV2Expired','1');
   $('#systemPage').classList.add('hide');
   if(oldToken&&!expired)await Promise.race([fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-cargo-session':oldToken},body:'{"action":"logout"}',keepalive:true,credentials:'omit'}).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
   location.reload();
 }
 async function mutate(action,body){
   syncingAccount=true;
   try{
     await flush();
     const current=token;
     const result=await call(action,{...body,bootstrap:true});
     if(!result.ok)throw error('server');
     notify();
     if(!result.data)await pull(true,false);
     else if(active&&current===token&&!dirty&&!writing&&result.revision>=revision){
       actor=result.user;revision=result.revision;base=result.data;
       acceptRefs(base);install(base);clearError();
     }
     return result;
   }finally{syncingAccount=false;schedulePull()}
 }
 async function account(op,target,user,password){
   return mutate('account',{op,target,user,password});
 }
 async function staffSubmit(e){
   e.preventDefault();
   const f=e.target,dept=f.d.value,target=editIndex===null?null:users[editIndex]?.u;
   const user={u:f.u.value.trim(),office:isHRUser()?me.office:f.o.value,dept,position:f.pos.value};
   const pass=f.p.value,btn=f.querySelector('#accSubmit');
   if(btn.disabled)return;
   async function execute(){
     btn.disabled=true;
     try{
       await account(target?'edit':'create',target,user,pass);
       editIndex=null;renderAdmin('acc');showSuccessToast(target?tr('updated'):label('Account created.','账号创建成功。'));
     }catch(e){const n=$('#accMsg');if(n)showMsg(n,say(e));showRequirementToast(say(e))}
     finally{btn.disabled=false}
   }
   if(target)openConfirm(tr('confirmEdit'),execute);else await execute();
 }
 function bindSignup(){
   const codeEl=$('#clientVerifyCode'),notice=$('#cloudCodeFeedback');
   const code=()=>codeEl.value.normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/g,'');
   let wait=0;
   $('#project').readOnly=true;$('#project').required=false;$('#reqPass').minLength=8;
   codeEl.addEventListener('input',()=>{
     clearTimeout(wait);codeEl.value=code();notice.textContent='';$('#project').value='';
     const value=code();if(value.length!==6)return;
     notice.textContent=label('Checking code…','验证码核对中…');
     wait=setTimeout(async()=>{
       try{
         const response=await call('lookup',{code:value},'');
         if(code()!==value)return;
         $('#project').value=response.projectId;notice.textContent='✓ '+response.projectId;
       }catch(e){if(code()===value)notice.textContent=say(e)}
     },380);
   });
   requestFormEl.onsubmit=async e=>{
     e.preventDefault();clearTimeout(wait);
     const submit=requestFormEl.querySelector('button');
     if(submit.disabled)return;submit.disabled=true;
     try{
       const u=$('#reqUser').value.trim();
       const r=await call('register',{user:{u,company:$('#company').value,email:$('#email').value},password:$('#reqPass').value,code:code()},'');
       if(!r.ok)throw error('server');
       requestFormEl.reset();notice.textContent='';modalEl.classList.remove('show');
       setMode('client',false);$('#err').style.display='none';form.reset();$('#user').value=u;
       showSuccessToast(label('Client account linked. Sign in to continue.','已绑定客户账号，请登录。'));
     }catch(e){showMsg($('#msg'),say(e))}finally{submit.disabled=false}
   };
 }
 const accountButton=$('#accountToggle'),menu=$('#accountMenu');
 const passwordItem=$('#changePassword'),logoutItem=$('#logout');
 const menuItems=[passwordItem,logoutItem];
 function closeMenu(restore=false){
   if(menu.hidden)return;
   menu.hidden=true;
   accountButton.setAttribute('aria-expanded','false');
   if(restore)accountButton.focus({preventScroll:true});
 }
 function openMenu(index=0){
   if(!active||closing)return;
   menu.hidden=false;
   accountButton.setAttribute('aria-expanded','true');
   menuItems[index].focus({preventScroll:true});
 }
 function resetPanel(){
   $('#cloudPw').reset();
   $('#cloudRetryPw').value='';
   out.textContent='';
   out.removeAttribute('data-ok');
 }
 function openPanel(kind='sync'){
   const change=kind==='password';
   closeMenu(true);
   resetPanel();
   $('#cloudName').textContent=change?label('Change password','修改密码'):label('Workspace sync','工作区同步');
   $('#cloudPw').hidden=!change;
   $('#cloudRecovery').hidden=change;
   $('#cloudNext').minLength=actor?.u==='Admin'?12:8;
   show(state);
   if(!dialog.open)dialog.showModal();
   if(change)$('#cloudCurrent').focus();
   else if(problem?.code==='session')$('#cloudRetryPw').focus();
 }
 function bindAccountMenu(){
   accountButton.onclick=()=>menu.hidden?openMenu():closeMenu(true);
   accountButton.onkeydown=e=>{
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
       e.preventDefault();openMenu(e.key==='ArrowUp'?1:0);
     }
   };
   menu.onkeydown=e=>{
     const index=menuItems.indexOf(document.activeElement);
     if(e.key==='Tab'){closeMenu(true);return}
     if(e.key==='Escape'){
       e.preventDefault();e.stopPropagation();closeMenu(true);return;
     }
     if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
       e.preventDefault();
       const next=e.key==='Home'?0:e.key==='End'?1:index===0?1:0;
       menuItems[next].focus({preventScroll:true});
     }
   };
   const outside=e=>{
     if(!menu.hidden&&!accountButton.parentElement.contains(e.target))closeMenu();
   };
   document.addEventListener('pointerdown',outside,true);
   document.addEventListener('focusin',outside,true);
   document.addEventListener('click',outside,true);
   window.addEventListener('popstate',()=>closeMenu());
   passwordItem.onclick=()=>openPanel('password');
   // Keep the existing sign-out handler, including the final save and cross-tab logout.
   logoutItem.addEventListener('click',()=>closeMenu(true),true);
   $('#cloudClose').onclick=()=>dialog.close();
   dialog.addEventListener('close',resetPanel);
 }
 function translate(){
   accountButton.setAttribute('aria-label',label('Account menu','账户菜单'));
   $('#cloudClose').setAttribute('aria-label',label('Close','关闭'));
   for(const el of document.querySelectorAll('[data-cl-en]'))el.textContent=label(el.dataset.clEn,el.dataset.clZh);
   show(state);
 }
 function start(){
   document.addEventListener('click',async e=>{
     const link=e.target.closest?.('a[download][href^="idb://asset-"]');
     if(!link)return;
     e.preventDefault();e.stopImmediatePropagation();
     if(link.hasAttribute('aria-busy'))return;
     link.setAttribute('aria-busy','true');
     try{
       const url=await openFile(link.getAttribute('href'));
       if(!url||!active||closing)return;
       const a=document.createElement('a');a.href=url;a.download=link.download||'file';a.click();
     }finally{link.removeAttribute('aria-busy')}
   },true);
   document.addEventListener('change',e=>{
     if(!e.target?.matches?.('input[type="file"]'))return;
     if([...e.target.files].some(file=>file.size>10485760)){
       e.target.value='';e.stopImmediatePropagation();
       showRequirementToast(label('Choose files up to 10 MB each.','每份附件最大为 10 MB。'));
     }
   },true);

   const previous=setLang;
   setLang=function(...args){const r=previous.apply(this,args);translate();return r};
   translate();bindSignup();
   $('#cancelFirst').onclick=()=>{rotate(false);form.reset();$('#user').focus()};
   $('#staffTab').addEventListener('click',()=>rotate(false));
   $('#clientTab').addEventListener('click',()=>rotate(false));
   bindAccountMenu();
   $('#cloudRetry').onclick=async()=>{
     if(problem?.code==='session'){
       if(!dirty){end(false,true);return}
       const pw=$('#cloudRetryPw').value;
       if(!pw){out.textContent=label('Enter your current password to retry.','请输入当前密码后重试。');$('#cloudRetryPw').focus();return}
       try{
         const auth=await call('login',{username:signInName||actor.u,password:pw,mode:actor.role==='Client'?'client':'staff'},'');
         if(!auth.token||auth.user?.u!==actor.u)throw error('session');
         token=auth.token;sessionStorage.setItem(authKey,token);persistSession(actor);$('#cloudRetryPw').value='';problem=null;
       }catch(e){out.textContent=say(e);return}
     }
     try{await flush();await pull(true);if(!problem&&dialog.open&&!$('#cloudRecovery').hidden)dialog.close()}catch(e){out.textContent=say(e)}
   };
   $('#cloudDiscard').onclick=()=>{
     if(confirm(label('Discard unsaved edits and reload from Supabase?','放弃未保存的修改并从 Supabase 重新加载？'))){
       dirty=false;location.reload();
     }
   };
   $('#cloudPw').onsubmit=async e=>{
     e.preventDefault();
     const btn=e.target.querySelector('button');
     if(btn.disabled||e.target.hidden)return;
     btn.disabled=true;out.textContent='';out.removeAttribute('data-ok');
     try{
       await call('password',{oldPassword:$('#cloudCurrent').value,password:$('#cloudNext').value});
       e.target.reset();out.dataset.ok='';out.textContent=label('Password changed.','密码已更改。');
     }catch(e){out.textContent=say(e)}finally{btn.disabled=false}
   };
   if(liveSyncChannel)liveSyncChannel.onmessage=e=>{if(e.data?.type==='cloud-committed')schedulePull(100)};
   window.addEventListener('beforeunload',e=>{if(dirty&&!closing){e.preventDefault();e.returnValue=''}});
   window.addEventListener('focus',()=>{if(active&&!closing)schedulePull(200)});
   window.addEventListener('offline',()=>{if(active&&!closing)show(state)});
   window.addEventListener('online',()=>{
     if(!active||closing)return;
     if(!problem||problem.code==='network')show(dirty?'saving':'loading');
     if(dirty)flush().catch(()=>{});else schedulePull(50);
   });
   document.addEventListener('visibilitychange',()=>{
     if(!active)return;
     if(document.hidden&&dirty)flush().catch(()=>{});else if(!document.hidden)schedulePull(100);
   });
   setInterval(()=>{if(deferRender&&!busy())paint()},900);
   const stored=sessionStorage.getItem(authKey),saved=JSON.parse(sessionStorage.getItem('clV2Session')||'null');
   if(stored&&saved?.expiresAt>Date.now()){
     lockLogin(true);
     open(stored,true).catch(e=>{
       if(e.code==='session'){sessionStorage.removeItem(authKey);clearSession()}
       loginError(e);
     }).finally(()=>lockLogin(false));
   }else{
     sessionStorage.removeItem(authKey);clearSession();
     if(sessionStorage.getItem('clV2Expired')){sessionStorage.removeItem('clV2Expired');loginError(error('session'))}
   }
 }
 return {start,login,staffSubmit,end,mutate,say,account,flush,openFile,thumbnail,refresh:()=>pull(true),status:()=>({state,dirty,revision,problem:problem?.code})};
})();
CargoPaths.start();
document.getElementById('loginSubmit').disabled=false;
CargoCloud.start();

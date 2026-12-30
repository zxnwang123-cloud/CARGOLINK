/* cargoLinkCleanBilingualReportV2 */
/* Reliable language choice + cleaner structured project report. */
(function(){
  let reportTaskId='';
  let reportBusy=false;
  let includeReportChatHistory=false;

  function reportModal(){return document.getElementById('reportLanguageModal');}
  function resolveReportTaskId(explicit=''){
    if(explicit)return explicit;
    const room=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    return room?.id||'';
  }
  function showReportLanguageChoice(taskId=''){
    const resolved=resolveReportTaskId(taskId);
    if(!resolved)return;
    reportTaskId=resolved;
    if(typeof pendingProjectReportTaskId!=='undefined')pendingProjectReportTaskId=resolved;
    const modal=reportModal();
    if(!modal){
      const chosen=window.confirm('Download the report in English?\n\nPress OK for English or Cancel for 中文。')?'en':'zh';
      window.generateProjectReportPDF(resolved,chosen);
      return;
    }
    const card=modal.querySelector('.reportLanguageCard');
    const chatLogCheckbox=modal.querySelector('#reportIncludeChatLog');
    if(chatLogCheckbox)chatLogCheckbox.checked=false;
    includeReportChatHistory=false;
    if(card){
      const intro=card.querySelector('.reportLanguageIntro');
      if(intro)intro.innerHTML='<div class="reportLanguageQuestion">Please choose the language before the report is downloaded.<br>下载报告前，请选择报告语言。</div>';
    }
    modal.classList.add('show');
    modal.style.display='grid';
    modal.setAttribute('aria-hidden','false');
    requestAnimationFrame(()=>modal.querySelector('.reportLanguageOption')?.focus());
  }
  function hideReportLanguageChoice(){
    const modal=reportModal();
    if(modal){modal.classList.remove('show');modal.style.display='none';modal.setAttribute('aria-hidden','true');}
    reportTaskId='';
    if(typeof pendingProjectReportTaskId!=='undefined')pendingProjectReportTaskId='';
  }

  window.openProjectReportLanguageModal=showReportLanguageChoice;
  window.closeProjectReportLanguageModal=hideReportLanguageChoice;
  window.downloadProjectReportPDF=function(taskId=''){showReportLanguageChoice(taskId);};
  window.downloadTaskKeyInfoPDF=function(){showReportLanguageChoice(resolveReportTaskId());};
  window.confirmProjectReportLanguage=function(language){
    if(reportBusy)return;
    const taskId=reportTaskId||(typeof pendingProjectReportTaskId!=='undefined'?pendingProjectReportTaskId:'')||resolveReportTaskId();
    if(!taskId)return;
    includeReportChatHistory=!!reportModal()?.querySelector('#reportIncludeChatLog')?.checked;
    hideReportLanguageChoice();
    reportBusy=true;
    setTimeout(()=>{
      try{window.generateProjectReportPDF(taskId,language==='zh'?'zh':'en');}
      finally{setTimeout(()=>{reportBusy=false;},400);}
    },30);
  };

  /* Capture every dynamically generated report button before any older inline handler can run. */
  document.addEventListener('click',function(event){
    const button=event.target?.closest?.('#keyInfoPdfBtn,button[onclick*="downloadProjectReportPDF"]');
    if(!button)return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    let taskId=button.dataset?.taskId||'';
    if(!taskId){
      const source=button.getAttribute('onclick')||'';
      const match=source.match(/downloadProjectReportPDF\(['\"]([^'\"]+)['\"]\)/);
      if(match)taskId=match[1];
    }
    showReportLanguageChoice(taskId);
  },true);
  document.addEventListener('click',function(event){
    const option=event.target?.closest?.('#reportLanguageModal .reportLanguageOption');
    if(!option)return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const language=option.textContent.includes('中文')?'zh':'en';
    window.confirmProjectReportLanguage(language);
  },true);
  document.getElementById('reportLanguageClose')?.addEventListener('click',function(event){
    event.preventDefault();event.stopPropagation();hideReportLanguageChoice();
  },true);
  reportModal()?.addEventListener('click',function(event){if(event.target===reportModal())hideReportLanguageChoice();},true);

  function cleanReportPages(task,data){
    const PAGE_W=1240, PAGE_H=1754, M=72, CONTENT_W=PAGE_W-M*2, FOOTER_TOP=1660;
    const pages=[];
    let canvas=null,ctx=null,y=0,pageNo=0;
    const font='"Segoe UI","Microsoft YaHei","PingFang SC",Arial,sans-serif';
    const ink='#172033', muted='#607086', line='#d9e2ec', pale='#f4f7fb', blue='#2563eb', navy='#11243f', teal='#0f766e', white='#ffffff', softBlue='#eaf2ff';
    const zh=L==='zh';
    const label=(en,cn)=>zh?cn:en;
    const val=v=>String(v??'').trim()||'-';
    const rounded=(x,t,w,h,r=14)=>{const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,t);ctx.arcTo(x+w,t,x+w,t+h,rr);ctx.arcTo(x+w,t+h,x,t+h,rr);ctx.arcTo(x,t+h,x,t,rr);ctx.arcTo(x,t,x+w,t,rr);ctx.closePath();};
    const wrap=(text,maxWidth,fontSpec)=>{
      ctx.font=fontSpec;
      const paras=String(text??'-').replace(/\r/g,'').split('\n');
      const lines=[];
      paras.forEach((p,pi)=>{
        if(!p){lines.push('');return;}
        const hasSpaces=/\s/.test(p);
        const units=hasSpaces?p.split(/\s+/):Array.from(p);
        let current='';
        units.forEach(unit=>{
          const joiner=hasSpaces&&current?' ':'';
          const test=current+joiner+unit;
          if(current&&ctx.measureText(test).width>maxWidth){lines.push(current);current=unit;}
          else current=test;
          if(ctx.measureText(current).width>maxWidth){
            let piece='';
            Array.from(current).forEach(ch=>{const t=piece+ch;if(piece&&ctx.measureText(t).width>maxWidth){lines.push(piece);piece=ch;}else piece=t;});
            current=piece;
          }
        });
        if(current)lines.push(current);
        if(pi<paras.length-1)lines.push('');
      });
      return lines.length?lines:['-'];
    };
    const addHeader=()=>{
      ctx.fillStyle=white;ctx.fillRect(0,0,PAGE_W,PAGE_H);
      ctx.fillStyle=navy;ctx.fillRect(0,0,PAGE_W,84);
      ctx.fillStyle=white;rounded(M,18,46,46,12);ctx.fill();
      ctx.fillStyle=navy;ctx.font=`900 17px ${font}`;ctx.textAlign='center';ctx.fillText('CL',M+23,48);ctx.textAlign='left';
      ctx.fillStyle=white;ctx.font=`800 23px ${font}`;ctx.fillText('CargoLink',M+62,42);
      ctx.fillStyle='#c9d8ec';ctx.font=`500 12px ${font}`;ctx.fillText(label('Project Operations Report','项目运营报告'),M+62,61);
      ctx.textAlign='right';ctx.fillStyle=white;ctx.font=`700 14px ${font}`;ctx.fillText(val(task.projectId),PAGE_W-M,37);
      ctx.fillStyle='#c9d8ec';ctx.font=`500 11px ${font}`;ctx.fillText(label('CONFIDENTIAL','内部资料'),PAGE_W-M,58);ctx.textAlign='left';
      y=112;
    };
    const startPage=()=>{canvas=document.createElement('canvas');canvas.width=PAGE_W;canvas.height=PAGE_H;ctx=canvas.getContext('2d');pages.push({canvas,ctx});pageNo++;addHeader();};
    const ensure=h=>{if(!canvas)startPage();if(y+h>FOOTER_TOP)startPage();};
    const section=(title,subtitle='')=>{
      ensure(subtitle?96:72);
      ctx.fillStyle=softBlue;rounded(M,y,CONTENT_W,subtitle?72:50,13);ctx.fill();
      ctx.fillStyle=blue;rounded(M+14,y+12,7,subtitle?48:26,4);ctx.fill();
      ctx.fillStyle=ink;ctx.font=`800 23px ${font}`;ctx.fillText(title,M+34,y+32);
      if(subtitle){ctx.fillStyle=muted;ctx.font=`500 13px ${font}`;ctx.fillText(subtitle,M+34,y+55);}
      y+=subtitle?88:66;
    };
    const keyValues=(fields,columns=2)=>{
      const clean=fields.map(f=>({label:val(f.label),value:val(f.value)}));
      const gap=18,colW=(CONTENT_W-gap*(columns-1))/columns;
      for(let i=0;i<clean.length;i+=columns){
        const row=clean.slice(i,i+columns);
        const layouts=row.map(f=>{const lines=wrap(f.value,colW-32,`700 17px ${font}`);return {lines,h:46+Math.max(1,lines.length)*23+14};});
        const h=Math.max(...layouts.map(l=>l.h));ensure(h+12);
        row.forEach((f,j)=>{
          const x=M+j*(colW+gap);ctx.fillStyle=white;ctx.strokeStyle=line;ctx.lineWidth=1.3;rounded(x,y,colW,h,12);ctx.fill();ctx.stroke();
          ctx.fillStyle=pale;rounded(x+1,y+1,colW-2,34,11);ctx.fill();
          ctx.fillStyle=muted;ctx.font=`700 12px ${font}`;ctx.fillText(f.label.toUpperCase(),x+15,y+22);
          ctx.fillStyle=ink;ctx.font=`700 17px ${font}`;let yy=y+58;layouts[j].lines.forEach(ln=>{ctx.fillText(ln||' ',x+15,yy);yy+=23;});
        });
        y+=h+12;
      }
    };
    const paragraph=(text)=>{
      const lines=wrap(val(text),CONTENT_W-36,`500 16px ${font}`);const h=28+lines.length*24;ensure(h+12);
      ctx.fillStyle=white;ctx.strokeStyle=line;ctx.lineWidth=1.2;rounded(M,y,CONTENT_W,h,12);ctx.fill();ctx.stroke();
      ctx.fillStyle=ink;ctx.font=`500 16px ${font}`;let yy=y+28;lines.forEach(ln=>{ctx.fillText(ln||' ',M+18,yy);yy+=24;});y+=h+12;
    };
    const table=(columns,rows,widths)=>{
      if(!rows.length){paragraph(label('No information available.','暂无资料。'));return;}
      const usable=CONTENT_W;
      const total=widths.reduce((a,b)=>a+b,0);
      const colW=widths.map(w=>usable*w/total);
      const headerH=42;
      const drawHeader=()=>{
        ensure(headerH+58);ctx.fillStyle=navy;rounded(M,y,usable,headerH,10);ctx.fill();let x=M;
        columns.forEach((c,i)=>{ctx.fillStyle=white;ctx.font=`700 12px ${font}`;ctx.fillText(String(c).toUpperCase(),x+10,y+26);x+=colW[i];});y+=headerH;
      };
      drawHeader();
      rows.forEach((row,rowIndex)=>{
        const cellLines=row.map((cell,i)=>wrap(val(cell),colW[i]-20,`500 14px ${font}`));
        const h=Math.max(44,...cellLines.map(lines=>18+lines.length*20));
        if(y+h>FOOTER_TOP){startPage();drawHeader();}
        ctx.fillStyle=rowIndex%2===0?'#ffffff':'#f8fafc';ctx.fillRect(M,y,usable,h);
        ctx.strokeStyle=line;ctx.lineWidth=1;ctx.strokeRect(M,y,usable,h);
        let x=M;
        row.forEach((cell,i)=>{if(i>0){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+h);ctx.stroke();}ctx.fillStyle=ink;ctx.font=`500 14px ${font}`;let yy=y+21;cellLines[i].forEach(ln=>{ctx.fillText(ln||' ',x+10,yy);yy+=20;});x+=colW[i];});
        y+=h;
      });
      y+=16;
    };
    const statusBand=()=>{
      ensure(188);
      const grad=ctx.createLinearGradient(M,y,PAGE_W-M,y+160);grad.addColorStop(0,navy);grad.addColorStop(.58,'#1d4d77');grad.addColorStop(1,teal);
      ctx.fillStyle=grad;rounded(M,y,CONTENT_W,160,24);ctx.fill();
      ctx.fillStyle='#bfdbfe';ctx.font=`700 14px ${font}`;ctx.fillText(label('PROJECT REPORT','项目报告'),M+28,y+32);
      ctx.fillStyle=white;ctx.font=`900 37px ${font}`;
      wrap(val(task.title),CONTENT_W-330,`900 37px ${font}`).slice(0,2).forEach((ln,i)=>ctx.fillText(ln,M+28,y+74+i*43));
      ctx.fillStyle='rgba(255,255,255,.13)';rounded(PAGE_W-M-260,y+24,228,110,18);ctx.fill();
      ctx.fillStyle='#dbeafe';ctx.font=`700 12px ${font}`;ctx.fillText(label('CURRENT STAGE','当前阶段'),PAGE_W-M-238,y+51);
      ctx.fillStyle=white;ctx.font=`800 21px ${font}`;wrap(val(tr(taskCargoStageKey(taskCargoStatus(task)))),190,`800 21px ${font}`).slice(0,2).forEach((ln,i)=>ctx.fillText(ln,PAGE_W-M-238,y+82+i*27));
      y+=184;
    };

    const groupKey=typeof taskGroupKey==='function'?taskGroupKey(task):(task.groupId||task.id);
    const generated=new Date().toLocaleString(zh?'zh-CN':'en-SG',{hour12:false});
    const logistics=typeof currentLogisticsUpdate==='function'?(currentLogisticsUpdate(task)||{}):{};
    const pickup=typeof currentPickupUpdate==='function'?(currentPickupUpdate(task)||{}):{};
    const finalDelivery=typeof currentFinalDeliveryUpdate==='function'?(currentFinalDeliveryUpdate(task)||{}):{};
    const procurement=typeof currentProcurementUpdate==='function'?(currentProcurementUpdate(task)||{}):{};
    const drivers=typeof normalizePickupDrivers==='function'?normalizePickupDrivers(pickup):[];
    const projectItems=Array.isArray(task.items)&&task.items.length?task.items:(data.items||[]);
    const purchaseRequest=typeof s7v2RequestForTask==='function'?s7v2RequestForTask(task):(typeof s7MaterialRequestForTask==='function'?s7MaterialRequestForTask(task):null);
    const materialUsage=[];
    (Array.isArray(salesProjectTasks)?salesProjectTasks:[]).filter(entry=>(entry.groupId||entry.id)===groupKey).forEach(entry=>normalizeLiveArray(entry.materialUsageRecords).forEach(record=>materialUsage.push(record)));

    startPage();statusBand();
    const metricGap=12,metricW=(CONTENT_W-metricGap*3)/4;
    const metrics=[
      [label('Progress','进度'),`${typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0}%`],
      [label('Deadline','截止日期'),val(task.deadline)],
      [label('Office','办公室'),typeof displayOfficeList==='function'?displayOfficeList(task.assignedOffice||task.targetOffices||'-'):val(task.assignedOffice)],
      [label('Generated','生成时间'),generated]
    ];
    ensure(90);metrics.forEach((m,i)=>{const x=M+i*(metricW+metricGap);ctx.fillStyle=white;ctx.strokeStyle=line;rounded(x,y,metricW,72,12);ctx.fill();ctx.stroke();ctx.fillStyle=muted;ctx.font=`700 11px ${font}`;ctx.fillText(m[0].toUpperCase(),x+12,y+21);ctx.fillStyle=ink;ctx.font=`800 16px ${font}`;wrap(m[1],metricW-24,`800 16px ${font}`).slice(0,2).forEach((ln,j)=>ctx.fillText(ln,x+12,y+47+j*19));});y+=92;

    section(label('1. Project Overview','1. 项目概览'));
    keyValues([
      {label:label('Project ID','项目编号'),value:task.projectId},{label:label('Status','状态'),value:task.status},
      {label:label('Current Stage','当前阶段'),value:tr(taskCargoStageKey(taskCargoStatus(task)))},{label:label('Progress','进度'),value:`${typeof cargoProgressPercent==='function'?cargoProgressPercent(task):0}%`},
      {label:label('Created By','创建人'),value:task.createdBy},{label:label('Created At','创建时间'),value:task.createdAt}
    ]);
    section(label('2. Client and Delivery Route','2. 客户与交付路线'));
    keyValues([
      {label:label('Client Company','客户公司'),value:data.clientCompany},{label:label('Client Name','客户名称'),value:data.clientName},
      {label:label('Destination Country','目的地国家'),value:finalDelivery.destinationCountry||data.destinationCountry||task.destinationCountry},{label:label('Destination Port','目的港口'),value:finalDelivery.destinationPort||data.destinationPort},
      {label:label('Estimated Time of Departure','预计离港时间'),value:logistics.proformaEtd||data.etd},{label:label('Estimated Arrival','预计到达日期'),value:finalDelivery.eta||data.eta}
    ]);
    section(label('3. Project Description','3. 项目说明'));paragraph(task.details||'-');
    section(label('4. Project Items','4. 项目物料'));
    table([label('No.','序号'),label('Item','物料'),label('Qty','数量'),label('Tonnage','吨位'),label('Progress','进度'),label('Estimated Completion','预计完成')],projectItems.map((item,i)=>[i+1,item.name,item.quantity,item.tonnage,`${typeof itemProgressPercent==='function'?itemProgressPercent(item):(item.progress||0)}%`,item.estimatedCompletion||data.estimatedCompletion||'-']),[.07,.26,.12,.12,.12,.31]);

    startPage();section(label('5. Procurement and Goods Receipt','5. 采购与收货'));
    const procurementUpdate=purchaseRequest?.procurementUpdate||{};
    keyValues([
      {label:label('Request Status','申请状态'),value:purchaseRequest?.status||procurement.status||'-'},
      {label:label('Purchase Order Number','采购订单编号'),value:procurementUpdate.poNumber||procurementUpdate.orderId||procurement.orderId||'-'},
      {label:label('Supplier','供应商'),value:procurementUpdate.supplierName||procurement.supplierName||'-'},
      {label:label('Estimated Arrival','预计到达日期'),value:procurementUpdate.eta||procurement.deliveryDate||'-'},
      {label:label('Purchase Order Document','采购订单文件'),value:procurementUpdate.poDocumentName||procurement.documentName||'-'},
      {label:label('Delivery Order Document','送货单文件'),value:procurementUpdate.doDocumentName||'-'},
      {label:label('Goods Receipt','收货确认'),value:purchaseRequest?.status==='Received'?`${purchaseRequest.receivedBy||'-'} · ${purchaseRequest.receivedAt||'-'}`:label('Pending Procurement confirmation','等待采购确认')}
    ]);
    const procurementItems=normalizeLiveArray(purchaseRequest?.items).length?normalizeLiveArray(purchaseRequest.items):normalizeLiveArray(typeof normalizeProcurementOrderItems==='function'?normalizeProcurementOrderItems(procurement):[]);
    table([label('No.','序号'),label('Material','物料'),label('Requested','申请数量'),label('Received','收到数量'),label('Unit','单位')],procurementItems.map((item,i)=>[i+1,item.name,item.requestedQty??item.requiredQty??item.quantity,item.receivedQty??item.procuredQty??'-',item.unit||'-']),[.08,.38,.19,.19,.16]);

    section(label('6. Manufacturing Progress','6. 生产进度'));
    table([label('No.','序号'),label('Manufactured Item','生产项目'),label('Completed Qty','完成数量'),label('Completed Tonnage','完成吨位'),label('Progress','进度'),label('Estimated Completion','预计完成')],projectItems.map((item,i)=>[i+1,item.name,item.completedQuantity??'-',item.completedTonnage??'-',`${typeof itemProgressPercent==='function'?itemProgressPercent(item):(item.progress||0)}%`,item.estimatedCompletion||'-']),[.07,.28,.16,.17,.12,.20]);
    section(label('7. Materials Consumed','7. 已使用物料'));
    table([label('Date','日期'),label('Manufactured Item','生产项目'),label('Material Used','使用物料'),label('Quantity','数量'),label('Recorded By','记录人')],materialUsage.map(record=>[record.time,record.manufacturedItem||'-',`${record.itemCode||''} ${record.itemName||''}`.trim(),`${record.quantity||0} ${record.unit||''}`,record.by||'-']),[.18,.24,.28,.14,.16]);

    startPage();section(label('8. Logistics and Shipment','8. 物流与运输'));
    keyValues([
      {label:label('Vessel Name','船名'),value:logistics.vesselName||data.vesselName},{label:label('Booking Number','订舱编号'),value:logistics.billOfLadingNumber||logistics.bookingNumber||data.vesselBookingNumber},
      {label:label('Shipping Company','船运公司'),value:logistics.shippingCompany||logistics.shippingLine||data.shippingCompany},{label:label('Shipping Order','订舱单（SO）'),value:logistics.shippingOrderName||'-'},
      {label:label('Pickup Date','提货日期'),value:pickup.pickupDate||'-'},{label:label('Bill of Lading','提单'),value:finalDelivery.billOfLadingName||'-'},
      {label:label('Destination','目的地'),value:[finalDelivery.destinationCountry||data.destinationCountry,finalDelivery.destinationPort||data.destinationPort].filter(Boolean).join(', ')||'-'},
      {label:label('ETA','预计到达日期'),value:finalDelivery.eta||data.eta||'-'}
    ]);
    section(label('9. Driver and Container Details','9. 司机与集装箱资料'));
    table([label('Driver','司机'),label('Phone','电话'),label('Vehicle Plate','车牌'),label('Container','集装箱'),label('Seal','封条')],drivers.map(d=>[d.driverName,d.driverPhoneNumber,d.licensePlateNumber,d.containerNumber,d.sealNumber]),[.22,.20,.20,.21,.17]);

    section(label('10. Task Assignments','10. 任务分配'));
    const assignments=typeof projectReportAssignments==='function'?projectReportAssignments(task):[];
    table([label('Type','类型'),label('Department','部门'),label('Assignee','负责人'),label('Office','办公室'),label('Status','状态')],assignments.map(a=>[a.kind,typeof displayDept==='function'?displayDept(a.department):a.department,a.assignee,a.office,a.status]),[.18,.22,.22,.18,.20]);

    startPage();section(label('11. Uploaded Documents','11. 已上传文件'));
    const workspace=typeof getTaskWorkspace==='function'?getTaskWorkspace(groupKey):{files:[]};
    const files=normalizeLiveArray(workspace.files).filter(item=>item.itemType==='file');
    table([label('Document','文件名称'),label('Folder','文件夹'),label('Type','类型'),label('Uploaded By','上传者'),label('Uploaded At','上传时间')],files.map(f=>[f.name,typeof projectReportFolderPath==='function'?projectReportFolderPath(workspace,f.parentId||'root'):'-',f.kind||'-',f.by||'-',f.time||'-']),[.30,.20,.14,.16,.20]);
    section(label('12. Project Update Log','12. 项目更新记录'),label('Listed from newest to oldest','按最新至最早排列'));
    const updates=typeof cargoUpdateEntries==='function'?cargoUpdateEntries(task):[];
    table([label('Date','日期'),label('Update','更新事项'),label('Updated By','更新人'),label('Details','详情')],updates.map(entry=>[entry.time||'-',typeof cargoUpdateTitle==='function'?cargoUpdateTitle(entry):entry.type,entry.by||'-',typeof projectReportPlainText==='function'?projectReportPlainText(cargoUpdateMeta(entry)):entry.stage||'-']),[.18,.22,.15,.45]);

    /* Optional project communication record. Edited messages already store the latest
       text in message.text, so the report exports that current text and labels it. */
    if(includeReportChatHistory){
      startPage();
      section(label('13. Project Chat History','13. 项目聊天记录'),label('Latest message text is shown. Edited messages are clearly labelled.','显示消息的最新内容；已编辑的消息会明确标注。'));
      const chatHistory=normalizeLiveArray(workspace.messages);
      table(
        [label('Date / Time','日期 / 时间'),label('Sender','发送人'),label('Message','消息内容'),label('Status','状态')],
        chatHistory.map(message=>{
          const status=[];
          if(message.editedAt||message.editedTime){
            status.push(message.editedTime?`${label('Edited','已编辑')} · ${message.editedTime}`:label('Edited','已编辑'));
          }
          if(message.pinned)status.push(label('Pinned','已置顶'));
          return [message.time||'-',message.sender||'-',message.text||'-',status.join(' · ')||label('Original','原始消息')];
        }),
        [.20,.17,.48,.15]
      );
    }

    pages.forEach((p,index)=>{
      const c=p.ctx;c.strokeStyle=line;c.lineWidth=1;c.beginPath();c.moveTo(M,1682);c.lineTo(PAGE_W-M,1682);c.stroke();
      c.fillStyle=muted;c.font=`500 12px ${font}`;c.textAlign='left';c.fillText(`CargoLink · ${val(task.projectId)}`,M,1710);
      c.textAlign='center';c.fillText(label('Internal Project Report','内部项目报告'),PAGE_W/2,1710);
      c.textAlign='right';c.fillText(label(`Page ${index+1} of ${pages.length}`,`第 ${index+1} 页，共 ${pages.length} 页`),PAGE_W-M,1710);c.textAlign='left';
    });
    return pages;
  }

  window.keyInfoPdfCreatePages=cleanReportPages;
})();

;
/* cargoLinkStep7ProcurementInventoryRefinementsScript */
(function(){
  Object.assign(T.en,{
    autoAssignedManagers:'Managers and Supervisors Assigned Automatically',
    autoAssignedManagersSub:'All relevant managers and supervisors in the selected office(s) will be included automatically. No manual selection is required.',
    deleteInventoryItem:'Delete Item',
    confirmDeleteInventory:'Delete this inventory item?',
    inventoryDeleteBlocked:'This item cannot be deleted while it is reserved or linked to an active purchase request.',
    inventoryDeleted:'Inventory item deleted.',
    estimatedArrivalBadge:'Estimated Arrival',
    procurementAutoStatusHelp:'The system updates the procurement stage automatically. Enter the purchase order details and estimated arrival date. Upload the Delivery Order and received quantities when the goods arrive.'
  });
  Object.assign(T.zh,{
    autoAssignedManagers:'自动分配经理与主管',
    autoAssignedManagersSub:'系统会自动加入所选办公室内所有相关经理和主管，无需手动选择。',
    deleteInventoryItem:'删除物料',
    confirmDeleteInventory:'确定删除此库存物料吗？',
    inventoryDeleteBlocked:'该物料仍有预留库存或关联进行中的采购申请，暂时无法删除。',
    inventoryDeleted:'库存物料已删除。',
    estimatedArrivalBadge:'预计到货',
    procurementAutoStatusHelp:'系统将自动更新采购阶段。请填写采购订单资料和预计到货日期；货物到达后上传送货单并填写实收数量。'
  });

  /* Automatically include every relevant Manager and Supervisor in the selected office(s). */
  salesAssignableManagers=function(selectedOffices){
    const officeKeys=(Array.isArray(selectedOffices)?selectedOffices:[]).map(office=>officeBase(office)).filter(Boolean);
    return users
      .filter(user=>{
        const dept=String(user.dept||'').trim();
        const position=String(user.position||'').trim();
        const excluded=['HR','General Manager','Admin','Sales'];
        return !user.role?.includes?.('Client') && user.role!=='Client' && !excluded.includes(dept) && ['Manager','Supervisor'].includes(position) && officeKeys.includes(officeBase(user.office));
      })
      .sort((a,b)=>`${officeBase(a.office)} ${a.dept} ${a.position} ${a.u}`.localeCompare(`${officeBase(b.office)} ${b.dept} ${b.position} ${b.u}`));
  };

  renderSalesManagerPicker=function(){
    const picker=$('#salesManagerPicker');
    if(!picker)return;
    const officesSelected=selectedSalesOffices();
    const recipients=salesAssignableManagers(officesSelected);
    const group=picker.closest('.group');
    const label=group?.querySelector(':scope > label');
    if(label)label.textContent=tr('autoAssignedManagers');
    picker.innerHTML=!officesSelected.length
      ? `<p class="muted">${tr('selectTargetOffice')}</p>`
      : recipients.length
        ? `<div class="s7v4AutoAssignNote">${tr('autoAssignedManagersSub')}</div><div class="s7v4AutoAssignedList">${recipients.map(user=>`<div class="s7v4AutoAssignedUser"><input class="s7v4AutoManagerCheckbox" type="checkbox" value="${escapeHtml(user.u)}" checked hidden><span class="s7v4AutoAssignedIcon">✓</span><span><b>${escapeHtml(user.u)}</b><small>${escapeHtml(displayDept(user.dept||user.role||'-'))} · ${escapeHtml(displayPosition(user.position||'-'))} · ${escapeHtml(displayOffice(user.office||'-'))}</small></span></div>`).join('')}</div>`
        : `<p class="muted">${tr('noManagersAvailable')}</p>`;
  };

  function s7v4CanDeleteInventory(){
    return isAdminUser()||isProcurementUser();
  }
  window.s7v4DeleteInventoryItem=function(id){
    const item=s7InventoryItem(id);
    if(!item||!s7v4CanDeleteInventory())return;
    const activeRequest=s7MaterialRequests.some(request=>{
      const active=!['Received','Cancelled','Completed'].includes(String(request.status||''));
      return active&&normalizeLiveArray(request.items).some(entry=>entry.inventoryItemId===id);
    });
    if(s7Number(item.reservedStock)>0||activeRequest){
      showRequirementToast(tr('inventoryDeleteBlocked'));
      return;
    }
    openConfirm(`${tr('confirmDeleteInventory')} ${item.code||''} · ${item.name||''}`,()=>{
      s7AddMovement(item,{type:tr('deleteInventoryItem'),totalDelta:-s7Number(item.totalStock),reservedDelta:-s7Number(item.reservedStock),remarks:`${item.code||''} · ${item.name||''}`});
      s7InventoryItems=s7InventoryItems.filter(entry=>entry.id!==id);
      if(typeof s7InventoryEditId!=='undefined'&&s7InventoryEditId===id)s7InventoryEditId=null;
      if(typeof s7InventoryAdjustId!=='undefined'&&s7InventoryAdjustId===id)s7InventoryAdjustId=null;
      save();
      renderAdmin('inventory',{preserveScroll:true});
      showSuccessToast(tr('inventoryDeleted'));
    });
  };

  s7v2StockCardsHTML=function(){
    const office=isFullAccessUser()?'':me?.office;
    const items=(office?s7InventoryForOffice(office):s7InventoryItems).slice().sort((a,b)=>a.name.localeCompare(b.name));
    return `<div class="card"><div class="s7v2PanelHead"><div><h3>${tr('inventory')}</h3><p>${items.length} ${tr('itemsCount')}</p></div></div>${items.length?`<div class="s7v2StockCompact">${items.map(item=>{const status=s7InventoryStatus(item);return `<div class="inventoryCard"><div class="inventoryCardHead"><div><b>${escapeHtml(item.name)}</b><div class="inventoryCode">${escapeHtml(item.code)} · ${displayOffice(item.office)} · ${escapeHtml(item.unit||'')}</div></div><span class="inventoryStatus ${status.tone}">${tr(status.key)}</span></div><div class="inventoryMetrics"><div class="inventoryMetric"><span>${tr('totalStock')}</span><b>${s7Round(item.totalStock)}</b></div><div class="inventoryMetric"><span>${tr('reservedStock')}</span><b>${s7Round(item.reservedStock)}</b></div><div class="inventoryMetric"><span>${tr('availableStock')}</span><b>${s7InventoryAvailable(item)}</b></div><div class="inventoryMetric"><span>${tr('reorderLevel')}</span><b>${s7Round(item.reorderLevel)}</b></div></div>${s7CanManageInventory()||s7v4CanDeleteInventory()?`<div class="inventoryActions">${s7CanManageInventory()?`<button class="btn mini alt" type="button" onclick="s7EditInventory('${item.id}')">${tr('edit')}</button><button class="btn mini" type="button" onclick="s7OpenInventoryAdjustment('${item.id}')">${tr('adjustStock')}</button>`:''}${s7v4CanDeleteInventory()?`<button class="btn mini alt s7v4DeleteInventory" type="button" onclick="s7v4DeleteInventoryItem('${item.id}')">${tr('deleteInventoryItem')}</button>`:''}</div>`:''}</div>`;}).join('')}</div>`:`<div class="s7v2Empty">${tr('noInventory')}</div>`}</div>`;
  };

  /* Status is now generated from the PO/DO workflow instead of being selected manually. */
  s7v2ProcurementFormHTML=function(){
    const request=s7v2RequestById(s7v2SelectedRequestId);
    if(!request)return '';
    const task=s7v2ProjectForRequest(request),update=request.procurementUpdate||{},status=request.status||'Submitted',canEdit=s7v2CanProcessRequest(request);
    const eta=update.eta||update.deliveryDate||'';
    return `<div class="card"><div class="s7v2PanelHead"><div><h3>${tr('processRequest')} · ${escapeHtml(request.projectId||'-')}</h3><p>${escapeHtml(task?.title||'')} · ${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')}</p></div>${status==='Submitted'?`<span class="s7v2UrgentTag">${tr('urgent')}</span>`:`<span class="s7v4EtaBadge">${tr('estimatedArrivalBadge')}: ${escapeHtml(eta||'-')}</span>`}</div>${s7v2RequestItemListHTML(request,true)}<div class="s7v2DocumentHelp" style="margin:14px 0">${tr('procurementAutoStatusHelp')}</div>${canEdit?`<form id="s7v2ProcurementForm" class="taskForm"><div class="group"><label>${tr('purchaseOrderNumber')}</label><input id="s7v2PoNumber" value="${escapeHtml(update.orderId||'')}" placeholder="PO-2026-001" required></div><div class="group"><label>${tr('supplierName')}</label><input id="s7v2Supplier" value="${escapeHtml(update.supplierName||'')}" placeholder="${tr('supplierNamePh')}" required></div><div class="group"><label>${tr('orderDate')}</label><input id="s7v2OrderDate" type="date" value="${escapeHtml(update.orderDate||'')}" required></div><div class="group"><label>${tr('estimatedGoodsArrival')}</label><input id="s7v2Eta" type="date" value="${escapeHtml(eta)}" required></div><div class="group full"><label>${tr('receivedQuantity')}</label><div class="s7v2PurchaseRows">${s7v2RequestItems(request).map(item=>`<div class="s7v2PurchaseRow s7v2DeliveredRow" data-item-id="${item.id}"><div class="s7v2PurchaseRowGrid"><div><b>${escapeHtml(item.name)}</b><div class="requirementNote">${tr('requestQuantity')}: ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}</div></div><div class="group"><input class="s7v2DeliveredQty" type="number" min="0" step="0.001" value="${s7v2ReceivedQuantity(request,item)}"></div></div></div>`).join('')}</div></div><div class="group full s7v4UploadCenter"><label>${tr('purchaseOrderDocument')}</label><div class="filePickerRow"><input id="s7v2PoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="s7v2PoFile"><span>📄 ${tr('purchaseOrderDocument')}</span></label><div id="s7v2PoFileName" class="pickedFileName">${escapeHtml(update.poDocumentName||'')}</div></div>${update.poDocumentDataUrl?`<div class="fileActions"><a class="btn mini" href="${update.poDocumentDataUrl}" download="${encodeURIComponent(update.poDocumentName||'Purchase Order')}">${tr('downloadProcurementDocument')}</a></div>`:''}</div><div class="group full s7v4UploadCenter"><label>${tr('deliveryOrderDocument')}</label><div class="filePickerRow"><input id="s7v2DoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="s7v2DoFile"><span>🚚 ${tr('deliveryOrderDocument')}</span></label><div id="s7v2DoFileName" class="pickedFileName">${escapeHtml(update.doDocumentName||'')}</div></div>${update.doDocumentDataUrl?`<div class="fileActions"><a class="btn mini" href="${update.doDocumentDataUrl}" download="${encodeURIComponent(update.doDocumentName||'Delivery Order')}">${tr('downloadProcurementDocument')}</a></div>`:''}</div><button class="btn full" type="submit">${tr('saveProcurementUpdate')}</button></form>`:`<div class="materialStateBanner">${tr('awaitingAllocation')}</div>`}</div>`;
  };

  s7v2SaveProcurementRequest=async function(){
    const request=s7v2RequestById(s7v2SelectedRequestId);
    if(!request||!s7v2CanProcessRequest(request))return;
    const previous=request.procurementUpdate||{};
    const po=await s7v2ReadSelectedFile('s7v2PoFile',previous.poDocumentName||'',previous.poDocumentDataUrl||'');
    const delivery=await s7v2ReadSelectedFile('s7v2DoFile',previous.doDocumentName||'',previous.doDocumentDataUrl||'');
    const update={
      ...previous,
      orderId:$('#s7v2PoNumber')?.value.trim()||'',
      supplierName:$('#s7v2Supplier')?.value.trim()||'',
      orderDate:$('#s7v2OrderDate')?.value||'',
      eta:$('#s7v2Eta')?.value||'',
      deliveryDate:$('#s7v2Eta')?.value||'',
      poDocumentName:po.name,
      poDocumentDataUrl:po.dataUrl,
      doDocumentName:delivery.name,
      doDocumentDataUrl:delivery.dataUrl,
      updatedAt:nowStamp(),
      updatedBy:me.u,
      items:[...$$('.s7v2DeliveredRow')].map(row=>({itemId:row.dataset.itemId,deliveredQty:s7Number(row.querySelector('.s7v2DeliveredQty')?.value)}))
    };
    if(!update.orderId||!update.supplierName||!update.orderDate||!update.eta){
      showRequirementToast(L==='zh'?'请填写采购订单编号、供应商、下单日期及预计到货日期。':'Enter the PO number, supplier, order date, and estimated arrival date.');
      return;
    }
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!update.poDocumentDataUrl){showRequirementToast(tr('poRequired'));return;}
    const deliveryStarted=!!update.doDocumentDataUrl||update.items.some(entry=>s7Number(entry.deliveredQty)>0);
    let status='Ordered';
    if(deliveryStarted){
      if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!update.doDocumentDataUrl){showRequirementToast(tr('doRequired'));return;}
      const invalid=s7v2RequestItems(request).find(item=>{
        const quantity=update.items.find(entry=>entry.itemId===item.id)?.deliveredQty||0;
        return quantity<=0;
      });
      if(invalid){showRequirementToast(`${invalid.name}: ${tr('receivedQuantity')}`);return;}
      status='Arrived';
    }
    update.status=status;
    request.procurementUpdate=update;
    request.status=status;
    request.urgent=false;
    if(status==='Arrived'){
      request.arrivedAt=nowStamp();
      request.arrivedBy=me.u;
    }
    const task=s7v2ProjectForRequest(request);
    salesProjectTasks.forEach(entry=>{
      if(s7v2TaskKey(entry)!==request.groupId)return;
      entry.procurementUpdate={...update,documentName:update.poDocumentName,documentDataUrl:update.poDocumentDataUrl,itemsReceivedByManufacturing:false,purchaseRequestId:request.id};
      entry.cargoUpdatedAt=nowStamp();
    });
    s7v2SyncRequestFile(request,update.poDocumentName,update.poDocumentDataUrl,'Purchase Order','purchaseOrderDocument');
    s7v2SyncRequestFile(request,update.doDocumentName,update.doDocumentDataUrl,'Delivery Order','deliveryOrderDocument');
    if(task)s7v2SyncProcurementCalendar(request,task);
    if(task)s7ProjectUpdate(task,{type:'procurementUpdated',orderId:update.orderId,deliveryDate:update.eta,procurementItems:s7v2RequestItems(request).map(item=>({name:item.name,quantity:s7v2RequestedQuantity(item)})),procurementDocumentName:update.poDocumentName});
    save();
    renderAdmin('inventory',{preserveScroll:true});
    showSuccessToast(status==='Arrived'?tr('goodsArrivalSaved'):tr('requestProcessingSaved'));
  };

  s7v2ProcurementQueueHTML=function(){
    const requests=s7v2RequestsForOffice(me?.office).filter(request=>s7v2ActiveRequestStatuses().includes(request.status));
    const urgent=requests.filter(request=>request.status==='Submitted').length;
    if(!s7v2SelectedRequestId||!requests.some(request=>request.id===s7v2SelectedRequestId))s7v2SelectedRequestId=requests[0]?.id||null;
    return `<div class="card s7v2UrgentPanel"><div class="s7v2PanelHead"><div><h3>${tr('urgentPurchaseRequests')}</h3><p>${urgent} ${tr('requestsNeedingProcurement')}</p></div><span class="s7v2UrgentTag">${urgent}</span></div>${requests.length?`<div class="s7v2Queue">${requests.map(request=>{const task=s7v2ProjectForRequest(request),selected=request.id===s7v2SelectedRequestId,eta=request.procurementUpdate?.eta||request.procurementUpdate?.deliveryDate||'-';return `<div class="s7v2QueueCard ${request.status==='Submitted'?'isUrgent':''} ${selected?'s7v2ProcessSelected':''}"><div class="s7v2QueueTop"><div><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b><small>${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')}<br>${s7v2RequestItems(request).map(item=>`${escapeHtml(item.name)} × ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}`).join(' · ')}</small></div>${request.status==='Submitted'?`<span class="s7v2UrgentTag">${tr('urgent')}</span>`:`<span class="s7v4EtaBadge">${tr('estimatedArrivalBadge')}: ${escapeHtml(eta)}</span>`}</div><div class="s7v2QueueActions"><button class="btn mini" type="button" onclick="s7v2OpenProcurementRequest('${request.id}')">${tr('processRequest')}</button></div></div>`;}).join('')}</div>`:`<div class="s7v2Empty">${tr('noPurchaseRequests')}</div>`}</div>`;
  };

  s7v2RequestHistoryHTML=function(){
    const requests=s7v2RequestsForOffice(me?.office);
    return `<div class="card"><div class="s7v2PanelHead"><div><h3>${tr('purchaseRequestHistory')}</h3><p>${requests.length} ${tr('itemsCount')}</p></div></div>${requests.length?`<div class="s7v2HistoryGrid">${requests.map(request=>{const task=s7v2ProjectForRequest(request),update=request.procurementUpdate||{},eta=update.eta||update.deliveryDate||'-';return `<div class="s7v2QueueCard"><div class="s7v2QueueTop"><div><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b><small>${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')} · ${tr('requestedOn')}: ${escapeHtml(s7v2RequestTimestamp(request)||'-')}</small></div><span class="s7v4EtaBadge">${tr('estimatedArrivalBadge')}: ${escapeHtml(eta)}</span></div>${s7v2RequestItemListHTML(request,request.status==='Arrived'||request.status==='Received')}<div class="s7v2StatusLine"><span>${tr('purchaseOrderNumber')}: ${escapeHtml(update.orderId||'-')}</span><span>${tr('estimatedGoodsArrival')}: ${escapeHtml(eta)}</span></div></div>`;}).join('')}</div>`:`<div class="s7v2Empty">${tr('noPurchaseRequests')}</div>`}</div>`;
  };
})();

;
/* cargoLinkStep7SimplifiedProcurementScript */
(function(){
  Object.assign(T.en,{
    procurementWorkspace:'Purchase Requests',
    procurementWorkspaceSub:'Process only purchase requests submitted by Manufacturing. Project task pages are not used by Procurement.',
    procurementGuide:'Simple Procurement Process',
    procurementGuideSub:'Complete the request in order. Inventory is updated only after Manufacturing confirms receipt.',
    procurementStepSelect:'Select a Request',
    procurementStepSelectSub:'Open a request submitted by Manufacturing.',
    procurementStepOrder:'Place the Order',
    procurementStepOrderSub:'Enter the PO details, supplier and estimated arrival date.',
    procurementStepArrival:'Confirm Arrival',
    procurementStepArrivalSub:'Upload the Delivery Order and enter the quantity delivered.',
    procurementStepReceipt:'Factory Receives Goods',
    procurementStepReceiptSub:'Manufacturing clicks Received and inventory updates automatically.',
    newPurchaseRequests:'New Requests',
    orderedAwaitingDelivery:'Ordered / Awaiting Delivery',
    awaitingFactoryReceipt:'Awaiting Factory Receipt',
    completedPurchases:'Completed',
    activePurchaseRequests:'Requests Requiring Action',
    selectRequestToBegin:'Select a request on the left to begin.',
    requestedMaterials:'Materials Requested',
    requestDetails:'Request Details',
    saveOrderAndEta:'Save Purchase Order & ETA',
    markGoodsArrived:'Mark Goods Arrived',
    orderDetailsSaved:'Purchase Order and estimated arrival date saved.',
    goodsMarkedArrived:'Goods marked as arrived. Manufacturing has been notified to confirm receipt.',
    saveOrderFirst:'Complete and save the Purchase Order details before recording delivery.',
    waitingManufacturingReceipt:'Goods have arrived. Waiting for Manufacturing to click Received before inventory is updated.',
    purchaseCompleted:'Manufacturing confirmed receipt and inventory has been updated.',
    inventoryReference:'Inventory Reference',
    inventoryReferenceSub:'Open only when you need to review or maintain inventory stock.',
    requestHistoryReference:'Purchase Request History',
    requestHistoryReferenceSub:'View completed and previous purchase requests.',
    startOrder:'Start Order',
    updateDelivery:'Update Delivery',
    viewRequest:'View Request',
    noActivePurchaseRequests:'There are no purchase requests requiring Procurement action.',
    orderInformation:'Purchase Order Information',
    arrivalInformation:'Goods Arrival Information',
    procurementNoTaskAccess:'Procurement accounts do not use Ongoing Tasks or Completed Tasks. Work begins only when Manufacturing submits a purchase request.'
  });
  Object.assign(T.zh,{
    procurementWorkspace:'采购申请',
    procurementWorkspaceSub:'仅处理生产部门提交的采购申请。采购部门无需使用项目任务页面。',
    procurementGuide:'简易采购流程',
    procurementGuideSub:'请按顺序处理申请。只有生产部门确认收货后，库存才会更新。',
    procurementStepSelect:'选择申请',
    procurementStepSelectSub:'打开生产部门提交的采购申请。',
    procurementStepOrder:'下采购订单',
    procurementStepOrderSub:'填写采购订单、供应商和预计到货日期。',
    procurementStepArrival:'确认到货',
    procurementStepArrivalSub:'上传送货单并填写实际到货数量。',
    procurementStepReceipt:'工厂确认收货',
    procurementStepReceiptSub:'生产部门点击“已收到”，库存将自动更新。',
    newPurchaseRequests:'新申请',
    orderedAwaitingDelivery:'已下单／等待送货',
    awaitingFactoryReceipt:'等待工厂确认收货',
    completedPurchases:'已完成',
    activePurchaseRequests:'需要处理的采购申请',
    selectRequestToBegin:'请从左侧选择一项采购申请开始处理。',
    requestedMaterials:'申请物料',
    requestDetails:'申请详情',
    saveOrderAndEta:'保存采购订单与预计到货日期',
    markGoodsArrived:'标记货物已到达',
    orderDetailsSaved:'采购订单与预计到货日期已保存。',
    goodsMarkedArrived:'货物已标记为到达，生产部门将收到确认收货通知。',
    saveOrderFirst:'请先填写并保存采购订单资料，再记录送货情况。',
    waitingManufacturingReceipt:'货物已到达。等待生产部门点击“已收到”后，库存才会更新。',
    purchaseCompleted:'生产部门已确认收货，库存已经更新。',
    inventoryReference:'库存参考',
    inventoryReferenceSub:'仅在需要查看或维护库存时打开。',
    requestHistoryReference:'采购申请记录',
    requestHistoryReferenceSub:'查看已完成及过往的采购申请。',
    startOrder:'开始采购',
    updateDelivery:'更新送货',
    viewRequest:'查看申请',
    noActivePurchaseRequests:'目前没有需要采购部门处理的申请。',
    orderInformation:'采购订单资料',
    arrivalInformation:'货物到达资料',
    procurementNoTaskAccess:'采购账号不使用进行中任务或已完成任务。只有生产部门提交采购申请后，采购工作才会开始。'
  });
  T.en.procurementTitle='Procurement';
  T.en.procurementSub='Process purchase requests submitted by Manufacturing.';
  T.zh.procurementTitle='采购部门';
  T.zh.procurementSub='处理生产部门提交的采购申请。';

  function requests(){
    const priority={Submitted:0,Ordered:1,Arrived:2,Received:3};
    return s7v2RequestsForOffice(me?.office).slice().sort((a,b)=>{
      const pa=priority[a.status]??9,pb=priority[b.status]??9;
      if(pa!==pb)return pa-pb;
      return String(s7v2RequestTimestamp(b)||'').localeCompare(String(s7v2RequestTimestamp(a)||''));
    });
  }
  function activeRequests(){return requests().filter(request=>['Submitted','Ordered','Arrived'].includes(request.status));}
  function stageIndex(request){return request?.status==='Received'?4:request?.status==='Arrived'?3:request?.status==='Ordered'?2:1;}
  function stageInfo(request){
    if(request?.status==='Received')return {key:'completedPurchases',tone:'received'};
    if(request?.status==='Arrived')return {key:'awaitingFactoryReceipt',tone:'arrived'};
    if(request?.status==='Ordered')return {key:'orderedAwaitingDelivery',tone:'ordered'};
    return {key:'newPurchaseRequests',tone:'new'};
  }
  function stagePill(request){const info=stageInfo(request);return `<span class="s7v5StagePill ${info.tone}">${tr(info.key)}</span>`;}
  function statsHTML(){
    const all=requests();
    const count=status=>all.filter(request=>request.status===status).length;
    return `<div class="s7v5Stats"><div class="s7v5Stat"><span>${tr('newPurchaseRequests')}</span><b>${count('Submitted')}</b></div><div class="s7v5Stat"><span>${tr('orderedAwaitingDelivery')}</span><b>${count('Ordered')}</b></div><div class="s7v5Stat"><span>${tr('awaitingFactoryReceipt')}</span><b>${count('Arrived')}</b></div><div class="s7v5Stat"><span>${tr('completedPurchases')}</span><b>${count('Received')}</b></div></div>`;
  }
  function guideHTML(){
    const steps=[['procurementStepSelect','procurementStepSelectSub'],['procurementStepOrder','procurementStepOrderSub'],['procurementStepArrival','procurementStepArrivalSub'],['procurementStepReceipt','procurementStepReceiptSub']];
    return `<div class="s7v5Panel"><div class="s7v5PanelHead"><div><h3>${tr('procurementGuide')}</h3><p>${tr('procurementGuideSub')}</p></div></div><div class="s7v5Guide">${steps.map((step,index)=>`<div class="s7v5GuideStep"><span class="s7v5GuideNo">${index+1}</span><span><b>${tr(step[0])}</b><small>${tr(step[1])}</small></span></div>`).join('')}</div></div>`;
  }
  function requestItemsText(request){return s7v2RequestItems(request).map(item=>`${escapeHtml(item.name)} × ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}`).join('<br>');}
  function queueHTML(){
    const list=activeRequests();
    if(!s7v2SelectedRequestId||!requests().some(request=>request.id===s7v2SelectedRequestId))s7v2SelectedRequestId=list[0]?.id||requests()[0]?.id||null;
    return `<div class="s7v5Panel"><div class="s7v5PanelHead"><div><h3>${tr('activePurchaseRequests')}</h3><p>${tr('procurementWorkspaceSub')}</p></div><span class="s7v5Count">${list.length}</span></div>${list.length?`<div class="s7v5RequestList">${list.map(request=>{const task=s7v2ProjectForRequest(request),active=request.id===s7v2SelectedRequestId,info=stageInfo(request),eta=request.procurementUpdate?.eta||request.procurementUpdate?.deliveryDate||'';return `<button type="button" class="s7v5RequestCard ${info.tone==='new'?'new':''} ${active?'active':''}" onclick="s7v5SelectRequest('${request.id}')"><div class="s7v5RequestTop"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b>${stagePill(request)}</div><small>${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')}<br>${requestItemsText(request)}${eta?`<br>${tr('estimatedGoodsArrival')}: ${escapeHtml(eta)}`:''}</small></button>`;}).join('')}</div>`:`<div class="s7v5Empty">${tr('noActivePurchaseRequests')}</div>`}</div>`;
  }
  function trackerHTML(request){
    const current=stageIndex(request);
    const labels=['procurementStepSelect','procurementStepOrder','procurementStepArrival','procurementStepReceipt'];
    return `<div class="s7v5Tracker">${labels.map((key,index)=>{const no=index+1;return `<div class="s7v5TrackerStep ${no<current?'done':no===current?'current':''}">${no}. ${tr(key)}</div>`;}).join('')}</div>`;
  }
  function summaryHTML(request){
    const task=s7v2ProjectForRequest(request),update=request.procurementUpdate||{};
    return `<div class="s7v5RequestSummary"><div class="s7v5RequestTop"><div><b>${tr('requestDetails')} · ${escapeHtml(request.projectId||'-')}</b><small>${escapeHtml(task?.title||'')}</small></div>${stagePill(request)}</div><div class="s7v5SummaryGrid"><div class="s7v5SummaryField"><span>${tr('requestedBy')}</span><b>${escapeHtml(request.requestedBy||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('requestedOn')}</span><b>${escapeHtml(s7v2RequestTimestamp(request)||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('requiredDate')}</span><b>${escapeHtml(request.requiredBy||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('estimatedGoodsArrival')}</span><b>${escapeHtml(update.eta||update.deliveryDate||'-')}</b></div></div><div class="s7v2RequestItemList">${s7v2RequestItems(request).map(item=>`<div class="s7v2RequestItem"><span><b>${escapeHtml(item.name)}</b><small>${tr('requestQuantity')}: ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}</small></span></div>`).join('')}</div>${request.remarks?`<div class="requirementNote">${tr('remarks')}: ${escapeHtml(request.remarks)}</div>`:''}</div>`;
  }
  function orderStepHTML(request){
    const update=request.procurementUpdate||{},locked=['Arrived','Received'].includes(request.status);
    if(locked)return `<div class="s7v5StepBlock"><div class="s7v5StepTitle"><span>2</span><div><b>${tr('orderInformation')}</b><small>${tr('procurementStepOrderSub')}</small></div></div><div class="s7v5SummaryGrid"><div class="s7v5SummaryField"><span>${tr('purchaseOrderNumber')}</span><b>${escapeHtml(update.orderId||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('supplierName')}</span><b>${escapeHtml(update.supplierName||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('orderDate')}</span><b>${escapeHtml(update.orderDate||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('estimatedGoodsArrival')}</span><b>${escapeHtml(update.eta||'-')}</b></div><div class="s7v5SummaryField"><span>${tr('purchaseOrderDocument')}</span><b>${escapeHtml(update.poDocumentName||'-')}</b></div></div></div>`;
    return `<div class="s7v5StepBlock"><div class="s7v5StepTitle"><span>2</span><div><b>${tr('orderInformation')}</b><small>${tr('procurementStepOrderSub')}</small></div></div><form id="s7v5OrderForm"><div class="s7v5FormGrid"><div class="group"><label>${tr('purchaseOrderNumber')}</label><input id="s7v5PoNumber" value="${escapeHtml(update.orderId||'')}" placeholder="PO-2026-001" required></div><div class="group"><label>${tr('supplierName')}</label><input id="s7v5Supplier" value="${escapeHtml(update.supplierName||'')}" placeholder="${tr('supplierNamePh')}" required></div><div class="group"><label>${tr('orderDate')}</label><input id="s7v5OrderDate" type="date" value="${escapeHtml(update.orderDate||'')}" required></div><div class="group"><label>${tr('estimatedGoodsArrival')}</label><input id="s7v5Eta" type="date" value="${escapeHtml(update.eta||update.deliveryDate||'')}" required></div><div class="group full s7v5Upload"><label>${tr('purchaseOrderDocument')}</label><div class="filePickerRow"><input id="s7v5PoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="s7v5PoFile"><span>📄 ${tr('purchaseOrderDocument')}</span></label><div id="s7v5PoFileName" class="pickedFileName">${escapeHtml(update.poDocumentName||'')}</div></div>${update.poDocumentDataUrl?`<div class="fileActions"><a class="btn mini" href="${update.poDocumentDataUrl}" download="${encodeURIComponent(update.poDocumentName||'Purchase Order')}">${tr('downloadProcurementDocument')}</a></div>`:''}</div></div><div class="s7v5ActionRow"><button class="btn" type="submit">${tr('saveOrderAndEta')}</button></div></form></div>`;
  }
  function arrivalStepHTML(request){
    const update=request.procurementUpdate||{};
    if(request.status==='Submitted')return `<div class="s7v5StepBlock"><div class="s7v5StepTitle"><span>3</span><div><b>${tr('arrivalInformation')}</b><small>${tr('procurementStepArrivalSub')}</small></div></div><div class="s7v5Locked">${tr('saveOrderFirst')}</div></div>`;
    if(request.status==='Arrived')return `<div class="s7v5StepBlock"><div class="s7v5StepTitle"><span>3</span><div><b>${tr('arrivalInformation')}</b><small>${tr('procurementStepArrivalSub')}</small></div></div><div class="s7v5Waiting">${tr('waitingManufacturingReceipt')}<br>${tr('deliveryOrderDocument')}: ${escapeHtml(update.doDocumentName||'-')}</div></div>`;
    if(request.status==='Received')return `<div class="s7v5StepBlock"><div class="s7v5StepTitle"><span>4</span><div><b>${tr('procurementStepReceipt')}</b><small>${tr('procurementStepReceiptSub')}</small></div></div><div class="s7v5Done">${tr('purchaseCompleted')}<br>${tr('updatedBy')}: ${escapeHtml(request.receivedBy||'-')} · ${escapeHtml(request.receivedAt||'-')}</div></div>`;
    return `<div class="s7v5StepBlock"><div class="s7v5StepTitle"><span>3</span><div><b>${tr('arrivalInformation')}</b><small>${tr('procurementStepArrivalSub')}</small></div></div><form id="s7v5ArrivalForm"><div class="group"><label>${tr('receivedQuantity')}</label><div class="s7v5QtyRows">${s7v2RequestItems(request).map(item=>{const qty=s7v2ReceivedQuantity(request,item)||s7v2RequestedQuantity(item);return `<div class="s7v5QtyRow s7v5ArrivalRow" data-item-id="${escapeHtml(item.id)}"><span><b>${escapeHtml(item.name)}</b><small>${tr('requestQuantity')}: ${s7v2RequestedQuantity(item)} ${escapeHtml(item.unit||'')}</small></span><input class="s7v5ArrivalQty" type="number" min="0.001" step="0.001" value="${qty}" required></div>`;}).join('')}</div></div><div class="group s7v5Upload" style="margin-top:14px"><label>${tr('deliveryOrderDocument')}</label><div class="filePickerRow"><input id="s7v5DoFile" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="s7v5DoFile"><span>🚚 ${tr('deliveryOrderDocument')}</span></label><div id="s7v5DoFileName" class="pickedFileName">${escapeHtml(update.doDocumentName||'')}</div></div>${update.doDocumentDataUrl?`<div class="fileActions"><a class="btn mini" href="${update.doDocumentDataUrl}" download="${encodeURIComponent(update.doDocumentName||'Delivery Order')}">${tr('downloadProcurementDocument')}</a></div>`:''}</div><div class="s7v5ActionRow"><button class="btn" type="submit">${tr('markGoodsArrived')}</button></div></form></div>`;
  }
  function editorHTML(){
    const request=s7v2RequestById(s7v2SelectedRequestId);
    if(!request)return `<div class="s7v5Panel"><div class="s7v5Empty">${tr('selectRequestToBegin')}</div></div>`;
    return `<div class="s7v5Panel">${trackerHTML(request)}${summaryHTML(request)}${orderStepHTML(request)}${arrivalStepHTML(request)}</div>`;
  }
  function historyHTML(){
    const all=requests();
    return `<div class="s7v5HistoryGrid">${all.length?all.map(request=>{const task=s7v2ProjectForRequest(request),update=request.procurementUpdate||{};return `<div class="s7v5DashboardCard"><div class="s7v5RequestTop"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b>${stagePill(request)}</div><small>${tr('purchaseOrderNumber')}: ${escapeHtml(update.orderId||'-')}<br>${tr('estimatedGoodsArrival')}: ${escapeHtml(update.eta||'-')}<br>${requestItemsText(request)}</small><button class="btn mini" type="button" onclick="s7v5SelectRequest('${request.id}')">${tr('viewRequest')}</button></div>`;}).join(''):`<div class="s7v5Empty">${tr('noPurchaseRequests')}</div>`}</div>`;
  }
  function workspaceHTML(){
    const active=activeRequests().length;
    return `<div class="s7v5Hero"><div class="s7v5HeroTop"><div><h2>${tr('procurementWorkspace')}</h2><p>${tr('procurementWorkspaceSub')}</p></div><span class="s7v5RequestBadge">${active}</span></div>${statsHTML()}</div>${guideHTML()}<div class="s7v5Workspace" style="margin-top:16px">${queueHTML()}${editorHTML()}</div><details class="s7v5Details"><summary><span>${tr('requestHistoryReference')}<small style="display:block;color:var(--s);font-weight:500;margin-top:4px">${tr('requestHistoryReferenceSub')}</small></span></summary><div class="s7v5DetailsBody">${historyHTML()}</div></details><details class="s7v5Details"><summary><span>${tr('inventoryReference')}<small style="display:block;color:var(--s);font-weight:500;margin-top:4px">${tr('inventoryReferenceSub')}</small></span></summary><div class="s7v5DetailsBody">${s7InventoryFormHTML()}${s7AdjustmentFormHTML()}${s7v2StockCardsHTML()}${s7v2MovementHTML()}</div></details>`;
  }
  function dashboardHTML(){
    const list=activeRequests(),all=requests();
    return `<div class="s7v5Hero"><div class="s7v5HeroTop"><div><h2>${dashboardGreetingLabel()}, ${escapeHtml(me?.u||'User')}</h2><p>${tr('procurementNoTaskAccess')}</p></div><span class="s7v5RequestBadge">${list.length}</span></div>${statsHTML()}</div><div class="dashboardPanel"><div class="dashboardPanelHeader"><h3>${tr('activePurchaseRequests')}</h3><button class="dashboardPanelLink" type="button" onclick="renderAdmin('inventory')">${tr('viewAll')} →</button></div>${list.length?`<div class="s7v5DashboardRequests">${list.slice(0,6).map(request=>{const task=s7v2ProjectForRequest(request);return `<div class="s7v5DashboardCard"><div class="s7v5RequestTop"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(task?.title||'')}</b>${stagePill(request)}</div><small>${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')}<br>${requestItemsText(request)}</small><button class="btn mini" type="button" onclick="s7v5SelectRequest('${request.id}')">${request.status==='Submitted'?tr('startOrder'):request.status==='Ordered'?tr('updateDelivery'):tr('viewRequest')}</button></div>`;}).join('')}</div>`:`<div class="s7v5Empty">${tr('noActivePurchaseRequests')}</div>`}</div>`;
  }

  window.s7v5SelectRequest=function(id){s7v2SelectedRequestId=id;renderAdmin('inventory',{preserveScroll:false});};
  window.s7v5SaveOrder=async function(){
    const request=s7v2RequestById(s7v2SelectedRequestId);
    if(!request||!s7v2CanProcessRequest(request)||['Arrived','Received'].includes(request.status))return;
    const previous=request.procurementUpdate||{};
    const po=await s7v2ReadSelectedFile('s7v5PoFile',previous.poDocumentName||'',previous.poDocumentDataUrl||'');
    const update={...previous,orderId:$('#s7v5PoNumber')?.value.trim()||'',supplierName:$('#s7v5Supplier')?.value.trim()||'',orderDate:$('#s7v5OrderDate')?.value||'',eta:$('#s7v5Eta')?.value||'',deliveryDate:$('#s7v5Eta')?.value||'',poDocumentName:po.name,poDocumentDataUrl:po.dataUrl,status:'Ordered',updatedAt:nowStamp(),updatedBy:me.u,items:normalizeLiveArray(previous.items)};
    if(!update.orderId||!update.supplierName||!update.orderDate||!update.eta){showRequirementToast(L==='zh'?'请填写采购订单编号、供应商、下单日期及预计到货日期。':'Enter the PO number, supplier, order date, and estimated arrival date.');return;}
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!update.poDocumentDataUrl){showRequirementToast(tr('poRequired'));return;}
    request.procurementUpdate=update;request.status='Ordered';request.urgent=false;
    const task=s7v2ProjectForRequest(request);
    salesProjectTasks.forEach(entry=>{if(s7v2TaskKey(entry)!==request.groupId)return;entry.procurementUpdate={...update,documentName:update.poDocumentName,documentDataUrl:update.poDocumentDataUrl,itemsReceivedByManufacturing:false,purchaseRequestId:request.id};entry.cargoUpdatedAt=nowStamp();});
    s7v2SyncRequestFile(request,update.poDocumentName,update.poDocumentDataUrl,'Purchase Order','purchaseOrderDocument');
    if(task)s7v2SyncProcurementCalendar(request,task);
    if(task)s7ProjectUpdate(task,{type:'procurementUpdated',orderId:update.orderId,deliveryDate:update.eta,procurementItems:s7v2RequestItems(request).map(item=>({name:item.name,quantity:s7v2RequestedQuantity(item)})),procurementDocumentName:update.poDocumentName});
    save();renderAdmin('inventory',{preserveScroll:true});showSuccessToast(tr('orderDetailsSaved'));
  };
  window.s7v5MarkArrived=async function(){
    const request=s7v2RequestById(s7v2SelectedRequestId);
    if(!request||!s7v2CanProcessRequest(request)||request.status!=='Ordered')return;
    const previous=request.procurementUpdate||{};
    if((!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!previous.poDocumentDataUrl)||!previous.orderId||!previous.eta){showRequirementToast(tr('saveOrderFirst'));return;}
    const delivery=await s7v2ReadSelectedFile('s7v5DoFile',previous.doDocumentName||'',previous.doDocumentDataUrl||'');
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!delivery.dataUrl){showRequirementToast(tr('doRequired'));return;}
    const items=[...$$('.s7v5ArrivalRow')].map(row=>({itemId:row.dataset.itemId,deliveredQty:s7Number(row.querySelector('.s7v5ArrivalQty')?.value)}));
    const invalid=s7v2RequestItems(request).find(item=>(items.find(entry=>entry.itemId===item.id)?.deliveredQty||0)<=0);
    if(invalid){showRequirementToast(`${invalid.name}: ${tr('receivedQuantity')}`);return;}
    const update={...previous,doDocumentName:delivery.name,doDocumentDataUrl:delivery.dataUrl,items,status:'Arrived',updatedAt:nowStamp(),updatedBy:me.u};
    request.procurementUpdate=update;request.status='Arrived';request.urgent=false;request.arrivedAt=nowStamp();request.arrivedBy=me.u;
    const task=s7v2ProjectForRequest(request);
    salesProjectTasks.forEach(entry=>{if(s7v2TaskKey(entry)!==request.groupId)return;entry.procurementUpdate={...update,documentName:update.poDocumentName,documentDataUrl:update.poDocumentDataUrl,itemsReceivedByManufacturing:false,purchaseRequestId:request.id};entry.cargoUpdatedAt=nowStamp();});
    s7v2SyncRequestFile(request,update.doDocumentName,update.doDocumentDataUrl,'Delivery Order','deliveryOrderDocument');
    if(task)s7v2SyncProcurementCalendar(request,task);
    if(task)s7ProjectUpdate(task,{type:'procurementUpdated',orderId:update.orderId,deliveryDate:update.eta,procurementItems:s7v2RequestItems(request).map(item=>({name:item.name,quantity:items.find(entry=>entry.itemId===item.id)?.deliveredQty||0})),procurementDocumentName:update.doDocumentName});
    save();renderAdmin('inventory',{preserveScroll:true});showSuccessToast(tr('goodsMarkedArrived'));
  };

  const previousCanProcess=s7v2CanProcessRequest;
  s7v2CanProcessRequest=function(request){if(isProcurementUser()&&request&&s7Office(request.office)===s7Office(me?.office))return true;return previousCanProcess(request);};

  const previousInventoryHTML=inventoryHTML;
  inventoryHTML=function(){if(isProcurementUser())return workspaceHTML();return previousInventoryHTML();};

  const previousBindInventory=s7BindInventoryPage;
  s7BindInventoryPage=function(){previousBindInventory();if(!isProcurementUser())return;const order=$('#s7v5OrderForm'),arrival=$('#s7v5ArrivalForm'),po=$('#s7v5PoFile'),delivery=$('#s7v5DoFile');if(order)order.onsubmit=event=>{event.preventDefault();s7v5SaveOrder();};if(arrival)arrival.onsubmit=event=>{event.preventDefault();s7v5MarkArrived();};if(po)po.onchange=()=>{const target=$('#s7v5PoFileName');if(target)target.textContent=po.files?.[0]?.name||'';};if(delivery)delivery.onchange=()=>{const target=$('#s7v5DoFileName');if(target)target.textContent=delivery.files?.[0]?.name||'';};applyDateMinimums($('#content'));};

  const previousNormalizePage=normalizePage;
  normalizePage=function(p){if(isProcurementUser())return p==='dash'?'dash':'inventory';return previousNormalizePage(p);};

  const previousConfigureNav=configureNav;
  configureNav=function(){previousConfigureNav();if(!isProcurementUser())return;$('#tasksDropdown')?.classList.add('hide');$('#manageAssignDropdown')?.classList.add('hide');$('#procurementItemsBtn')?.classList.add('hide');$('#projectCreateBtn')?.classList.add('hide');$('#accBtn')?.classList.add('hide');$('#reqBtn')?.classList.add('hide');$('#inventoryBtn')?.classList.remove('hide');s7v2UpdateInventoryNavBadge();};

  const previousBadge=s7v2UpdateInventoryNavBadge;
  s7v2UpdateInventoryNavBadge=function(){if(!isProcurementUser())return previousBadge();const button=$('#inventoryBtn');if(!button)return;button.textContent=tr('procurementWorkspace');const old=$('#inventoryRequestBadge');if(old)old.remove();const count=activeRequests().filter(request=>request.status==='Submitted').length;if(count){const badge=document.createElement('span');badge.id='inventoryRequestBadge';badge.className='navBadge';badge.textContent=count>99?'99+':String(count);button.appendChild(badge);}};

  const previousCanAccess=canAccessSalesTask;
  canAccessSalesTask=function(task){if(isProcurementUser())return false;return previousCanAccess(task);};
  const previousProcurementVisible=procurementVisibleTasks;
  procurementVisibleTasks=function(showCompleted=false){if(isProcurementUser())return [];return previousProcurementVisible(showCompleted);};

  const previousRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    if(!isProcurementUser())return previousRenderAdmin(p,options);
    const requested=p==='dash'?'dash':'inventory';
    if(requested==='inventory')return previousRenderAdmin('inventory',options);
    const content=$('#content'),preserve=options.preserveScroll??page==='dash',scroll=content?.scrollTop||0;
    page='dash';setActive('dash');$('#adminTitle').textContent=tr('procurementTitle');$('#adminSub').textContent=tr('procurementSub');$('#calendarSub').textContent=tr('procurementSub');updateTopActions();updateNotificationBadge();content.innerHTML=`${dashboardHTML()}<div id="calendarCard" class="card" style="margin-top:18px">${calendarHTML()}</div>`;applyDateMinimums(content);persistViewState();requestAnimationFrame(()=>{s7v2UpdateInventoryNavBadge();if(preserve)content.scrollTop=scroll;});if(options.animate!==false&&!preserve)animateViewMount();
  };

  configureNav();
  if(me&&isProcurementUser()&&$('#systemPage')&&!$('#systemPage').classList.contains('hide'))renderAdmin(page==='dash'?'dash':'inventory',{preserveScroll:true,animate:false});
})();

;
/* cargoLinkProcurementCalendarInventoryAccess */
/* Procurement refinement: calendar only shows procurement ETA/manual events, with a separate Inventory page. */
Object.assign(T.en,{
  procurementInventoryNav:'Inventory',
  procurementInventoryTitle:'Inventory',
  procurementInventorySub:'View and manage factory stock, stock adjustments, low-stock levels and inventory movement history.',
  procurementCalendarOnlyNote:'Procurement calendar shows only purchase-order arrival dates and your manually added events.'
});
Object.assign(T.zh,{
  procurementInventoryNav:'库存',
  procurementInventoryTitle:'库存管理',
  procurementInventorySub:'查看和管理工厂库存、库存调整、低库存水平及库存变动记录。',
  procurementCalendarOnlyNote:'采购日历仅显示采购订单预计到货日期及你手动添加的事件。'
});
(function(){
  const previousCalendarEvents=calendarEvents;
  calendarEvents=function(){
    const events=previousCalendarEvents();
    if(!isProcurementUser())return events;
    return events.filter(event=>event.source==='procurementDelivery'||event.source==='manual');
  };

  function installProcurementStockButton(){
    if($('#procurementStockBtn'))return;
    const requestButton=$('#inventoryBtn');
    if(!requestButton)return;
    requestButton.insertAdjacentHTML('afterend',`<button id="procurementStockBtn" class="hide" type="button">${tr('procurementInventoryNav')}</button>`);
    $('#procurementStockBtn')?.addEventListener('click',()=>renderAdmin('procurementStock'));
  }

  function procurementInventoryPageHTML(){
    return `<div class="procurementInventoryHero"><div><h2>${tr('procurementInventoryTitle')}</h2><p>${tr('procurementInventorySub')}</p></div><div class="procurementInventoryHeroIcon">📦</div></div><div class="procurementInventoryLayout"><div class="procurementInventoryStack">${s7InventoryFormHTML()}${s7AdjustmentFormHTML()}</div><div class="procurementInventoryStack">${s7v2StockCardsHTML()}${s7v2MovementHTML()}</div></div>`;
  }

  const previousConfigureNav=configureNav;
  configureNav=function(){
    previousConfigureNav();
    installProcurementStockButton();
    const stockButton=$('#procurementStockBtn');
    if(stockButton){
      stockButton.textContent=tr('procurementInventoryNav');
      stockButton.classList.toggle('hide',!isProcurementUser());
    }
  };

  const previousSetActive=setActive;
  setActive=function(id){
    previousSetActive(id);
    $('#procurementStockBtn')?.classList.remove('active');
    if(id==='procurementStock')$('#procurementStockBtn')?.classList.add('active');
  };

  const previousNormalizePage=normalizePage;
  normalizePage=function(p){
    if(isProcurementUser()){
      if(['dash','inventory','procurementStock'].includes(p))return p;
      return 'inventory';
    }
    return previousNormalizePage(p);
  };

  const previousRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    if(!isProcurementUser()||p!=='procurementStock')return previousRenderAdmin(p,options);
    const content=$('#content');
    const preserve=options.preserveScroll??page==='procurementStock';
    const scroll=content?.scrollTop||0;
    page='procurementStock';
    setActive(page);
    $('#adminTitle').textContent=tr('procurementInventoryTitle');
    $('#adminSub').textContent=tr('procurementInventorySub');
    $('#calendarSub').textContent=tr('procurementCalendarOnlyNote');
    updateTopActions();
    updateNotificationBadge();
    content.innerHTML=procurementInventoryPageHTML();
    s7BindInventoryPage();
    applyDateMinimums(content);
    persistViewState();
    requestAnimationFrame(()=>{
      configureNav();
      if(preserve)content.scrollTop=scroll;
    });
    if(options.animate!==false&&!preserve)animateViewMount();
  };

  const previousApplyLanguage=typeof applyLanguage==='function'?applyLanguage:null;
  if(previousApplyLanguage){
    applyLanguage=function(){
      const result=previousApplyLanguage.apply(this,arguments);
      requestAnimationFrame(()=>{
        installProcurementStockButton();
        if($('#procurementStockBtn'))$('#procurementStockBtn').textContent=tr('procurementInventoryNav');
        if(me&&isProcurementUser()&&page==='procurementStock'){
          $('#adminTitle').textContent=tr('procurementInventoryTitle');
          $('#adminSub').textContent=tr('procurementInventorySub');
        }
      });
      return result;
    };
  }

  configureNav();
  if(me&&isProcurementUser()&&$('#systemPage')&&!$('#systemPage').classList.contains('hide')){
    renderAdmin(page==='procurementStock'?'procurementStock':page,{preserveScroll:true,animate:false});
  }
})();

;
/* cargoLinkGroupMentions */
/* Group-chat @mentions: autocomplete, highlighted mentions, and bell notifications. */
Object.assign(T.en,{
  groupMentionHint:'Type @ to tag someone in this group.',
  groupMentionedYou:'mentioned you in a group chat',
  groupMentionSearchEmpty:'No matching group members.'
});
Object.assign(T.zh,{
  groupMentionHint:'输入 @ 可标记群聊成员。',
  groupMentionedYou:'在群聊中提到了你',
  groupMentionSearchEmpty:'没有匹配的群成员。'
});
(function(){
  const baseRenderGlobalChat=renderGlobalChat;
  const baseSystemNotifications=systemNotifications;

  function regexEscape(value=''){
    return String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  }
  function activeGroup(){
    const key=String(activeDirectChatUser||'');
    if(!key.startsWith('grp:'))return null;
    return groupChats[key.slice(4)]||null;
  }
  function groupMentionMembers(group){
    if(!group)return [];
    return [...new Set((group.members||[]).filter(Boolean))]
      .map(name=>getUserRecord(name)||{u:name,office:'',dept:'',role:'',position:''})
      .sort((a,b)=>String(a.u).localeCompare(String(b.u)));
  }
  function extractGroupMentions(text,group){
    const source=String(text||'');
    const found=[];
    groupMentionMembers(group).forEach(user=>{
      const name=String(user.u||'');
      if(!name)return;
      const pattern=new RegExp(`(^|[^A-Za-z0-9_])@${regexEscape(name)}(?=$|[^A-Za-z0-9_])`,'i');
      if(pattern.test(source))found.push(name);
    });
    return [...new Set(found)];
  }
  function mentionMessageHtml(text,group){
    let html=escapeHtml(String(text||'')).split('\n').join('<br>');
    const members=groupMentionMembers(group).sort((a,b)=>String(b.u).length-String(a.u).length);
    members.forEach(user=>{
      const safeName=escapeHtml(String(user.u||''));
      if(!safeName)return;
      const pattern=new RegExp(`@${regexEscape(safeName)}(?=$|[^A-Za-z0-9_])`,'gi');
      const cls=user.u===me?.u?'chatMention mentionMe':'chatMention';
      html=html.replace(pattern,match=>`<span class="${cls}">${match}</span>`);
    });
    return html;
  }
  function mentionContext(input){
    const caret=Number.isFinite(input.selectionStart)?input.selectionStart:input.value.length;
    const before=input.value.slice(0,caret);
    const match=before.match(/(^|\s)@([^\s@]*)$/);
    if(!match)return null;
    const atIndex=before.lastIndexOf('@');
    return {query:match[2]||'',start:atIndex,end:caret};
  }
  function insertMention(input,member,context){
    const ctx=context||mentionContext(input);
    if(!ctx)return;
    const before=input.value.slice(0,ctx.start);
    const after=input.value.slice(ctx.end);
    const insertion=`@${member} `;
    input.value=before+insertion+after;
    const caret=before.length+insertion.length;
    input.focus();
    input.setSelectionRange(caret,caret);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function enhanceGroupComposer(group){
    const form=$('#globalChatForm');
    const input=$('#globalChatInput');
    if(!form||!input||!group)return;

    const wrapper=document.createElement('div');
    wrapper.className='groupMentionComposer';
    input.parentNode.insertBefore(wrapper,input);
    wrapper.appendChild(input);
    const suggestions=document.createElement('div');
    suggestions.className='groupMentionSuggestions';
    suggestions.setAttribute('role','listbox');
    wrapper.appendChild(suggestions);
    const hint=document.createElement('div');
    hint.className='groupMentionHint';
    hint.textContent=tr('groupMentionHint');
    wrapper.appendChild(hint);

    let activeIndex=0;
    let visibleMembers=[];
    const closeSuggestions=()=>{suggestions.classList.remove('show');suggestions.innerHTML='';visibleMembers=[];activeIndex=0;};
    const choose=index=>{
      const user=visibleMembers[index];
      const ctx=mentionContext(input);
      if(!user||!ctx)return closeSuggestions();
      insertMention(input,user.u,ctx);
      closeSuggestions();
    };
    const renderSuggestions=()=>{
      const ctx=mentionContext(input);
      if(!ctx)return closeSuggestions();
      const query=ctx.query.toLowerCase();
      visibleMembers=groupMentionMembers(group)
        .filter(user=>user.u!==me?.u)
        .filter(user=>`${user.u} ${user.office||''} ${user.dept||user.role||''} ${user.position||''}`.toLowerCase().includes(query))
        .slice(0,8);
      activeIndex=Math.min(activeIndex,Math.max(0,visibleMembers.length-1));
      suggestions.innerHTML=visibleMembers.length?visibleMembers.map((user,index)=>`<button type="button" class="groupMentionOption ${index===activeIndex?'active':''}" data-mention-index="${index}" role="option" aria-selected="${index===activeIndex?'true':'false'}"><b>@${escapeHtml(user.u)}</b><small>${escapeHtml(displayUserMeta(user))}</small></button>`).join(''):`<div class="groupMentionHint">${tr('groupMentionSearchEmpty')}</div>`;
      suggestions.classList.add('show');
      suggestions.querySelectorAll('.groupMentionOption').forEach(button=>{
        button.addEventListener('pointerdown',event=>{event.preventDefault();choose(Number(button.dataset.mentionIndex||0));});
      });
    };

    input.addEventListener('input',()=>{activeIndex=0;renderSuggestions();});
    input.onkeydown=event=>{
      if(event.isComposing)return;
      const open=suggestions.classList.contains('show')&&visibleMembers.length;
      if(open&&event.key==='ArrowDown'){
        event.preventDefault();activeIndex=(activeIndex+1)%visibleMembers.length;renderSuggestions();return;
      }
      if(open&&event.key==='ArrowUp'){
        event.preventDefault();activeIndex=(activeIndex-1+visibleMembers.length)%visibleMembers.length;renderSuggestions();return;
      }
      if(open&&event.key==='Escape'){
        event.preventDefault();closeSuggestions();return;
      }
      if(open&&event.key==='Enter'&&!event.shiftKey){
        event.preventDefault();choose(activeIndex);return;
      }
      if(event.key==='Enter'&&!event.shiftKey){
        event.preventDefault();
        if(typeof form.requestSubmit==='function')form.requestSubmit();
        else form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
      }
    };
    input.addEventListener('blur',()=>setTimeout(closeSuggestions,140));

    form.onsubmit=event=>{
      event.preventDefault();
      const text=input.value.trim();
      if(!text)return;
      const mentions=extractGroupMentions(text,group);
      getGroupChatThread(group.id).push({
        id:`DM-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
        sender:me.u,
        text,
        time:nowStamp(),
        mentions
      });
      pauseLiveSync();
      save();
      renderGlobalChat();
    };
  }
  function highlightGroupMessages(group){
    if(!group)return;
    const thread=getGroupChatThread(group.id);
    const rows=[...$$('#globalChatMessages .chatMessageRow')];
    rows.forEach((row,index)=>{
      const bubble=row.querySelector('.chatMessageBubble');
      const message=thread[index];
      if(!bubble||!message)return;
      const textNode=bubble.children[2];
      if(textNode&&!textNode.classList.contains('messageMetaLine'))textNode.innerHTML=mentionMessageHtml(message.text||'',group);
    });
  }

  renderGlobalChat=function(){
    baseRenderGlobalChat();
    const group=activeGroup();
    if(!group)return;
    highlightGroupMessages(group);
    enhanceGroupComposer(group);
  };

  systemNotifications=function(){
    const base=baseSystemNotifications();
    if(!me?.u)return base;
    const dismissed=typeof s7v2DismissedSet==='function'?s7v2DismissedSet():new Set();
    const mentions=[];
    userGroupChats().forEach(group=>{
      const thread=getGroupChatThread(group.id);
      thread.forEach((message,index)=>{
        if(message?.sender===me.u)return;
        const tagged=Array.isArray(message?.mentions)?message.mentions:[];
        if(!tagged.includes(me.u))return;
        const rawKey=`MENTION|${group.id}|${message.id||index}|${me.u}`;
        const key=typeof s7v2Hash==='function'?s7v2Hash(rawKey):rawKey.replace(/[^A-Za-z0-9_-]/g,'_');
        if(dismissed.has(key))return;
        const preview=String(message.text||'').replace(/\s+/g,' ').trim();
        mentions.push({
          icon:'@',
          title:L==='zh'?`${message.sender} ${tr('groupMentionedYou')}`:`${message.sender} ${tr('groupMentionedYou')}`,
          meta:`${group.name||tr('groupChat')} · ${preview.length>90?preview.slice(0,87)+'...':preview}`,
          _dismissKey:key,
          _mentionOrder:index
        });
      });
    });
    mentions.reverse();
    return [...mentions.slice(0,30),...base];
  };

  updateNotificationBell();
})();

;
/* cargoLinkProjectChatEnhancements */
Object.assign(T.en,{
  projectMentionHint:'Type @ to tag someone in this project chat.',
  projectMentionedYou:'mentioned you in a project chat',
  projectMentionSearchEmpty:'No matching project participants.',
  pinnedMessages:'Pinned messages',
  pinMessage:'Pin message',
  unpinMessage:'Unpin message',
  messagePinned:'Message pinned.',
  messageUnpinned:'Message unpinned.',
  editMessage:'Edit message',
  saveEdit:'Save Edit',
  cancelEditMessage:'Cancel',
  editingMessage:'Editing message',
  editedLabel:'Edited',
  pinnedLabel:'Pinned',
  editWindowExpired:'This message can only be edited within 3 minutes after sending.',
  editOwnMessageOnly:'You can only edit your own message.',
  projectMentionHelp:'Use @ to notify a project participant. Your own messages can be edited for 3 minutes.'
});
Object.assign(T.zh,{
  projectMentionHint:'输入 @ 可标记项目聊天参与者。',
  projectMentionedYou:'在项目聊天中提到了你',
  projectMentionSearchEmpty:'没有匹配的项目参与者。',
  pinnedMessages:'置顶消息',
  pinMessage:'置顶消息',
  unpinMessage:'取消置顶',
  messagePinned:'消息已置顶。',
  messageUnpinned:'已取消置顶。',
  editMessage:'编辑消息',
  saveEdit:'保存修改',
  cancelEditMessage:'取消',
  editingMessage:'正在编辑消息',
  editedLabel:'已编辑',
  pinnedLabel:'已置顶',
  editWindowExpired:'消息发送后只能在 3 分钟内编辑。',
  editOwnMessageOnly:'只能编辑自己发送的消息。',
  projectMentionHelp:'使用 @ 通知项目参与者。自己发送的消息可在 3 分钟内编辑。'
});

let taskMessageEditId='';
let taskMessageEditGroup='';

(function(){
  const baseBindTaskWorkspaceForms=bindTaskWorkspaceForms;
  const baseSystemNotificationsForProjectMentions=systemNotifications;

  function projectRegexEscape(value=''){
    return String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  }
  function projectChatTask(){
    return currentTaskRoom();
  }
  function projectChatMembers(task){
    if(!task)return [];
    return workspaceParticipants(task)
      .filter(Boolean)
      .map(name=>getUserRecord(name)||{u:name,office:'',dept:'',role:'',position:''})
      .sort((a,b)=>String(a.u).localeCompare(String(b.u)));
  }
  function extractProjectMentions(text,task){
    const source=String(text||'');
    const found=[];
    projectChatMembers(task).forEach(user=>{
      const name=String(user.u||'');
      if(!name)return;
      const pattern=new RegExp(`(^|[^A-Za-z0-9_])@${projectRegexEscape(name)}(?=$|[^A-Za-z0-9_])`,'i');
      if(pattern.test(source))found.push(name);
    });
    return [...new Set(found)];
  }
  function projectMentionMessageHtml(text,task){
    let html=escapeHtml(String(text||'')).split('\n').join('<br>');
    const members=projectChatMembers(task).sort((a,b)=>String(b.u).length-String(a.u).length);
    members.forEach(user=>{
      const safeName=escapeHtml(String(user.u||''));
      if(!safeName)return;
      const pattern=new RegExp(`@${projectRegexEscape(safeName)}(?=$|[^A-Za-z0-9_])`,'gi');
      const cls=user.u===me?.u?'chatMention mentionMe':'chatMention';
      html=html.replace(pattern,match=>`<span class="${cls}">${match}</span>`);
    });
    return html;
  }
  function taskMentionContext(input){
    const caret=Number.isFinite(input?.selectionStart)?input.selectionStart:input?.value?.length||0;
    const before=String(input?.value||'').slice(0,caret);
    const match=before.match(/(^|\s)@([^\s@]*)$/);
    if(!match)return null;
    const atIndex=before.lastIndexOf('@');
    return {query:match[2]||'',start:atIndex,end:caret};
  }
  function insertTaskMention(input,member,context){
    const ctx=context||taskMentionContext(input);
    if(!input||!ctx)return;
    const before=input.value.slice(0,ctx.start);
    const after=input.value.slice(ctx.end);
    const insertion=`@${member} `;
    input.value=before+insertion+after;
    const caret=before.length+insertion.length;
    input.focus();
    input.setSelectionRange(caret,caret);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function taskMessageCreatedAt(message){
    const direct=Number(message?.createdAt||0);
    if(Number.isFinite(direct)&&direct>0)return direct;
    const idMatch=String(message?.id||'').match(/^(?:MSG|DM)-(\d{10,})-/);
    if(idMatch)return Number(idMatch[1])||0;
    const parsed=Date.parse(String(message?.time||''));
    return Number.isFinite(parsed)?parsed:0;
  }
  function canEditTaskMessage(message){
    if(!message||message.sender!==me?.u)return false;
    const createdAt=taskMessageCreatedAt(message);
    if(!createdAt)return false;
    return Date.now()-createdAt<=180000;
  }
  function taskMessageById(workspace,id){
    return (workspace?.messages||[]).find(message=>message.id===id)||null;
  }
  function closeTaskMessageMenus(){
    $$('.taskMessageMenu.open').forEach(menu=>menu.classList.remove('open'));
  }
  function latestPinnedTaskMessage(workspace){
    return (workspace?.messages||[])
      .filter(message=>message?.pinned)
      .sort((a,b)=>Number(b.pinnedAt||0)-Number(a.pinnedAt||0))[0]||null;
  }
  function renderTaskPinnedBanner(task,workspace){
    const chatBox=$('#chatMessagesBox');
    if(!chatBox)return;
    document.querySelector('.taskPinnedBar')?.remove();
    const pinned=(workspace.messages||[]).filter(message=>message?.pinned);
    if(!pinned.length)return;
    const latest=latestPinnedTaskMessage(workspace);
    const preview=String(latest?.text||'').replace(/\s+/g,' ').trim();
    const banner=document.createElement('button');
    banner.type='button';
    banner.className='taskPinnedBar';
    banner.innerHTML=`<span class="taskPinnedIcon">📌</span><span class="taskPinnedText"><b>${escapeHtml(tr('pinnedMessages'))}</b><span>${escapeHtml(latest?.sender||'')}: ${escapeHtml(preview.length>92?preview.slice(0,89)+'...':preview)}</span></span><span class="taskPinnedCount">${pinned.length}</span>`;
    banner.addEventListener('click',()=>scrollToTaskMessage(latest?.id||''));
    chatBox.parentNode.insertBefore(banner,chatBox);
  }
  function enhanceTaskMessageRows(task,workspace){
    const rows=[...$$('#chatMessagesBox .chatMessageRow')];
    rows.forEach((row,index)=>{
      const message=workspace.messages[index];
      const bubble=row.querySelector('.chatMessageBubble');
      if(!message||!bubble)return;
      row.dataset.messageId=message.id||'';
      row.classList.toggle('taskMessageRowPinned',!!message.pinned);
      bubble.classList.add('taskEnhancedMessage');
      const textNode=bubble.children[2];
      if(textNode)textNode.innerHTML=projectMentionMessageHtml(message.text||'',task);
      const oldTime=bubble.querySelector(':scope > small');
      if(oldTime)oldTime.remove();
      bubble.querySelector('.taskMessageFooter')?.remove();
      bubble.querySelector('.taskMessageMenuButton')?.remove();
      bubble.querySelector('.taskMessageMenu')?.remove();

      const footer=document.createElement('div');
      footer.className='taskMessageFooter';
      const status=[];
      if(message.editedAt)status.push(`<span class="taskMessageStatus">${escapeHtml(tr('editedLabel'))}</span>`);
      if(message.pinned)status.push(`<span class="taskMessageStatus">📌 ${escapeHtml(tr('pinnedLabel'))}</span>`);
      footer.innerHTML=`<span class="taskMessageFooterMeta"><span>${escapeHtml(message.time||'')}</span>${status.join('')}</span>`;
      bubble.appendChild(footer);

      const menuButton=document.createElement('button');
      menuButton.type='button';
      menuButton.className='taskMessageMenuButton';
      menuButton.setAttribute('aria-label','Message options');
      menuButton.textContent='⋯';
      const menu=document.createElement('div');
      menu.className='taskMessageMenu';
      const pinLabel=message.pinned?tr('unpinMessage'):tr('pinMessage');
      menu.innerHTML=`<button type="button" data-task-action="pin">📌 ${escapeHtml(pinLabel)}</button>${canEditTaskMessage(message)?`<button type="button" data-task-action="edit">✏️ ${escapeHtml(tr('editMessage'))}</button>`:''}`;
      menuButton.addEventListener('click',event=>{
        event.stopPropagation();
        const open=menu.classList.contains('open');
        closeTaskMessageMenus();
        menu.classList.toggle('open',!open);
        if(!open)window.CargoLinkV4ChatMenuAudit?.positionVisibleChatMenu(menuButton);
      });
      menu.addEventListener('click',event=>event.stopPropagation());
      menu.querySelector('[data-task-action="pin"]')?.addEventListener('click',()=>{toggleTaskMessagePin(message.id);closeTaskMessageMenus();});
      menu.querySelector('[data-task-action="edit"]')?.addEventListener('click',()=>{startTaskMessageEdit(message.id);closeTaskMessageMenus();});
      bubble.appendChild(menuButton);
      bubble.appendChild(menu);
    });
  }
  function enhanceTaskMentionComposer(task,workspace){
    const form=$('#taskMessageForm');
    const input=$('#taskMessageInput');
    if(!form||!input||!task)return;

    const wrapper=document.createElement('div');
    wrapper.className='groupMentionComposer';
    input.parentNode.insertBefore(wrapper,input);
    wrapper.appendChild(input);
    const suggestions=document.createElement('div');
    suggestions.className='groupMentionSuggestions';
    suggestions.setAttribute('role','listbox');
    wrapper.appendChild(suggestions);
    const hint=document.createElement('div');
    hint.className='groupMentionHint';
    hint.textContent=tr('projectMentionHelp');
    wrapper.appendChild(hint);

    const originalSend=form.querySelector(':scope > button.btn');
    if(originalSend){
      const actions=document.createElement('div');
      actions.className='taskComposerActions';
      originalSend.parentNode.insertBefore(actions,originalSend);
      actions.appendChild(originalSend);
      const cancel=document.createElement('button');
      cancel.type='button';
      cancel.className='btn alt taskCancelEditBtn hide';
      cancel.textContent=tr('cancelEditMessage');
      cancel.addEventListener('click',cancelTaskMessageEdit);
      actions.appendChild(cancel);
    }

    let activeIndex=0;
    let visibleMembers=[];
    const closeSuggestions=()=>{suggestions.classList.remove('show');suggestions.innerHTML='';visibleMembers=[];activeIndex=0;};
    const choose=index=>{
      const user=visibleMembers[index];
      const ctx=taskMentionContext(input);
      if(!user||!ctx)return closeSuggestions();
      insertTaskMention(input,user.u,ctx);
      closeSuggestions();
    };
    const renderSuggestions=()=>{
      const ctx=taskMentionContext(input);
      if(!ctx)return closeSuggestions();
      const query=ctx.query.toLowerCase();
      visibleMembers=projectChatMembers(task)
        .filter(user=>user.u!==me?.u)
        .filter(user=>`${user.u} ${user.office||''} ${user.dept||user.role||''} ${user.position||''}`.toLowerCase().includes(query))
        .slice(0,8);
      activeIndex=Math.min(activeIndex,Math.max(0,visibleMembers.length-1));
      suggestions.innerHTML=visibleMembers.length?visibleMembers.map((user,index)=>`<button type="button" class="groupMentionOption ${index===activeIndex?'active':''}" data-project-mention-index="${index}" role="option" aria-selected="${index===activeIndex?'true':'false'}"><b>@${escapeHtml(user.u)}</b><small>${escapeHtml(displayUserMeta(user))}</small></button>`).join(''):`<div class="groupMentionHint">${escapeHtml(tr('projectMentionSearchEmpty'))}</div>`;
      suggestions.classList.add('show');
      suggestions.querySelectorAll('.groupMentionOption').forEach(button=>{
        button.addEventListener('pointerdown',event=>{event.preventDefault();choose(Number(button.dataset.projectMentionIndex||0));});
      });
    };

    input.addEventListener('input',()=>{activeIndex=0;renderSuggestions();});
    input.onkeydown=event=>{
      if(event.isComposing)return;
      const open=suggestions.classList.contains('show')&&visibleMembers.length;
      if(open&&event.key==='ArrowDown'){event.preventDefault();activeIndex=(activeIndex+1)%visibleMembers.length;renderSuggestions();return;}
      if(open&&event.key==='ArrowUp'){event.preventDefault();activeIndex=(activeIndex-1+visibleMembers.length)%visibleMembers.length;renderSuggestions();return;}
      if(open&&event.key==='Escape'){event.preventDefault();closeSuggestions();return;}
      if(open&&event.key==='Enter'&&!event.shiftKey){event.preventDefault();choose(activeIndex);return;}
      if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();if(typeof form.requestSubmit==='function')form.requestSubmit();else form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));}
    };
    input.addEventListener('blur',()=>setTimeout(closeSuggestions,140));

    if(taskMessageEditGroup!==task.groupId){taskMessageEditId='';taskMessageEditGroup='';}
    if(taskMessageEditId){
      const editing=taskMessageById(workspace,taskMessageEditId);
      if(editing&&canEditTaskMessage(editing)){
        input.value=editing.text||'';
        const send=form.querySelector('.taskComposerActions .btn:not(.alt)');
        const cancel=form.querySelector('.taskCancelEditBtn');
        if(send)send.textContent=tr('saveEdit');
        if(cancel)cancel.classList.remove('hide');
        const notice=document.createElement('div');
        notice.className='taskEditNotice';
        notice.innerHTML=`<span><b>${escapeHtml(tr('editingMessage'))}</b> · ${escapeHtml(String(editing.text||'').replace(/\s+/g,' ').slice(0,70))}</span><span>≤ 3 min</span>`;
        wrapper.parentNode.insertBefore(notice,wrapper);
        setTimeout(()=>{input.focus();input.setSelectionRange(input.value.length,input.value.length);},0);
      }else{
        taskMessageEditId='';taskMessageEditGroup='';
      }
    }

    form.onsubmit=event=>{
      event.preventDefault();
      const text=input.value.trim();
      if(!text)return;
      const active=currentTaskRoom();
      if(!active||active.groupId!==task.groupId)return;
      const key=active.groupId;
      const mentions=extractProjectMentions(text,active);
      if(taskMessageEditId){
        const message=taskMessageById(getTaskWorkspace(key),taskMessageEditId);
        if(!message||message.sender!==me?.u){showRequirementToast(tr('editOwnMessageOnly'));cancelTaskMessageEdit();return;}
        if(!canEditTaskMessage(message)){showRequirementToast(tr('editWindowExpired'));cancelTaskMessageEdit();return;}
        if(!clCommitChatMessage('project',key,{text,mentions,editedAt:Date.now(),editedTime:nowStamp()},taskMessageEditId))return;
      }else{
        if(!clCommitChatMessage('project',key,{
          id:`MSG-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          sender:me.u,
          text,
          time:nowStamp(),
          createdAt:Date.now(),
          mentions
        }))return;
      }
      taskMessageEditId='';
      taskMessageEditGroup='';
      clFinishChatSend(input,()=>renderAdmin('taskRoom',{preserveScroll:true,animate:false}),'taskMessageInput');
    };
  }
  function enhanceProjectChat(){
    const task=projectChatTask();
    if(!task||isClientUser())return;
    const workspace=getTaskWorkspace(task.groupId);
    renderTaskPinnedBanner(task,workspace);
    enhanceTaskMessageRows(task,workspace);
    enhanceTaskMentionComposer(task,workspace);
  }

  window.toggleTaskMessageMenu=function(id){
    const row=$(`#chatMessagesBox .chatMessageRow[data-message-id="${CSS.escape(id)}"]`);
    const menu=row?.querySelector('.taskMessageMenu');
    if(!menu)return;
    const open=menu.classList.contains('open');
    closeTaskMessageMenus();
    menu.classList.toggle('open',!open);
  };
  window.toggleTaskMessagePin=function(id){
    const task=projectChatTask();
    if(!task)return;
    const workspace=getTaskWorkspace(task.groupId);
    const message=taskMessageById(workspace,id);
    if(!message)return;
    message.pinned=!message.pinned;
    if(message.pinned){message.pinnedBy=me?.u||'';message.pinnedAt=Date.now();showSuccessToast(tr('messagePinned'));}
    else{message.pinnedBy='';message.pinnedAt=0;showSuccessToast(tr('messageUnpinned'));}
    save();
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  window.startTaskMessageEdit=function(id){
    const task=projectChatTask();
    if(!task)return;
    const workspace=getTaskWorkspace(task.groupId);
    const message=taskMessageById(workspace,id);
    if(!message||message.sender!==me?.u){showRequirementToast(tr('editOwnMessageOnly'));return;}
    if(!canEditTaskMessage(message)){showRequirementToast(tr('editWindowExpired'));renderAdmin('taskRoom',{preserveScroll:true,animate:false});return;}
    taskMessageEditId=id;
    taskMessageEditGroup=task.groupId;
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  window.cancelTaskMessageEdit=function(){
    taskMessageEditId='';
    taskMessageEditGroup='';
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  window.scrollToTaskMessage=function(id){
    if(!id)return;
    const rows=[...$$('#chatMessagesBox .chatMessageRow')];
    const row=rows.find(node=>node.dataset.messageId===id);
    if(!row)return;
    row.scrollIntoView({behavior:'smooth',block:'center'});
    row.classList.remove('taskMessageRowFlash');
    requestAnimationFrame(()=>row.classList.add('taskMessageRowFlash'));
    setTimeout(()=>row.classList.remove('taskMessageRowFlash'),1500);
  };

  bindTaskWorkspaceForms=function(){
    baseBindTaskWorkspaceForms();
    if(page==='taskRoom')enhanceProjectChat();
  };

  systemNotifications=function(){
    const base=baseSystemNotificationsForProjectMentions();
    if(!me?.u)return base;
    const dismissed=typeof s7v2DismissedSet==='function'?s7v2DismissedSet():new Set();
    const mentionItems=[];
    Object.entries(taskWorkspaces||{}).forEach(([groupKey,workspace])=>{
      const task=salesProjectTasks.find(entry=>(entry.groupId||entry.id)===groupKey);
      if(!task||!workspaceParticipants(task).includes(me.u))return;
      (workspace.messages||[]).forEach((message,index)=>{
        if(message?.sender===me.u)return;
        const tagged=Array.isArray(message?.mentions)?message.mentions:[];
        if(!tagged.includes(me.u))return;
        const rawKey=`PROJECT_MENTION|${groupKey}|${message.id||index}|${me.u}`;
        const key=typeof s7v2Hash==='function'?s7v2Hash(rawKey):rawKey.replace(/[^A-Za-z0-9_-]/g,'_');
        if(dismissed.has(key))return;
        const preview=String(message.text||'').replace(/\s+/g,' ').trim();
        mentionItems.push({
          icon:'@',
          title:`${message.sender} ${tr('projectMentionedYou')}`,
          meta:`${task.projectId||''} · ${task.title||''} · ${preview.length>88?preview.slice(0,85)+'...':preview}`,
          _dismissKey:key,
          _projectMentionOrder:Number(message.createdAt||taskMessageCreatedAt(message)||index)
        });
      });
    });
    mentionItems.sort((a,b)=>b._projectMentionOrder-a._projectMentionOrder);
    return [...mentionItems.slice(0,40),...base];
  };

  document.addEventListener('click',event=>{
    if(!event.target.closest('.taskMessageMenu')&&!event.target.closest('.taskMessageMenuButton'))closeTaskMessageMenus();
  });
  updateNotificationBell();
})();

;
/* cargoLinkSimplifiedInventoryV8Script */
(function(){
  let clInvMode='stock';
  let clInvEditId='';
  let clInvAdjustId='';

  Object.assign(T.en,{
    simpleInventorySub:'Check stock levels and make changes only when needed.',
    stockList:'Stock List',
    stockListSub:'Search stock and use the action buttons only when you need to make a change.',
    inventoryHistoryShort:'History',
    addItemShort:'Add Item',
    backToStock:'Back to Stock',
    lowStockAlertLevel:'Low Stock Alert Level',
    openingQuantity:'Opening Stock',
    currentStock:'Current Stock',
    stockChange:'Stock Change',
    stockChangeHelp:'Use a positive number to add stock (for example +10) or a negative number to remove stock (for example -5).',
    healthyStock:'Healthy Stock',
    allStockStatus:'All Stock Status',
    lowOrReserved:'Low / Reserved',
    inventoryActionsLabel:'Actions',
    inventoryHistorySub:'A simple record of stock added, removed, received or used.',
    noMatchingInventory:'No inventory items match your search or filter.',
    inventoryItemDetails:'Item Details',
    inventoryEditHelp:'Edit the item information here. Use Adjust Stock when you need to change the stock quantity.',
    inventoryAdjustHelp:'Change only the stock quantity and enter a reason so the movement is recorded in history.',
    reservedInfo:'Reserved',
    stockSearchPh:'Search item name or code'
  });
  Object.assign(T.zh,{
    simpleInventorySub:'快速查看库存，并只在需要时进行修改。',
    stockList:'库存列表',
    stockListSub:'搜索库存，并仅在需要修改时使用操作按钮。',
    inventoryHistoryShort:'记录',
    addItemShort:'添加物料',
    backToStock:'返回库存',
    lowStockAlertLevel:'低库存提醒水平',
    openingQuantity:'期初库存',
    currentStock:'当前库存',
    stockChange:'库存变动',
    stockChangeHelp:'输入正数增加库存（例如 +10），输入负数减少库存（例如 -5）。',
    healthyStock:'库存正常',
    allStockStatus:'所有库存状态',
    lowOrReserved:'低库存 / 已预留',
    inventoryActionsLabel:'操作',
    inventoryHistorySub:'简单查看库存增加、减少、收货或使用的记录。',
    noMatchingInventory:'没有符合搜索或筛选条件的库存物料。',
    inventoryItemDetails:'物料资料',
    inventoryEditHelp:'在此编辑物料资料。如需更改库存数量，请使用“调整库存”。',
    inventoryAdjustHelp:'这里只更改库存数量，并填写原因以记录库存变动。',
    reservedInfo:'已预留',
    stockSearchPh:'搜索物料名称或编号'
  });

  function clInvRoute(){return isProcurementUser()?'procurementStock':'inventory';}
  function clInvItems(){
    const items=isProcurementUser()?s7InventoryForOffice(me?.office):s7InventoryItems.slice();
    const rank={out:0,reserved:1,low:2,good:3};
    return items.sort((a,b)=>rank[s7InventoryStatus(a).tone]-rank[s7InventoryStatus(b).tone]||String(a.name||'').localeCompare(String(b.name||'')));
  }
  function clInvStats(){
    const items=clInvItems();
    return {
      total:items.length,
      low:items.filter(item=>['lowStock','fullyReserved'].includes(s7InventoryStatus(item).key)).length,
      out:items.filter(item=>s7InventoryStatus(item).key==='outOfStock').length
    };
  }
  function clInvStatusGroup(item){
    const key=s7InventoryStatus(item).key;
    if(key==='outOfStock')return 'out';
    if(key==='lowStock'||key==='fullyReserved')return 'low';
    return 'good';
  }
  function clInvStatsHTML(){
    const stats=clInvStats();
    return `<div class="clInvStats"><div class="clInvStat"><div><span>${tr('inventory')}</span><b>${stats.total}</b></div><div class="clInvStatIcon">📦</div></div><div class="clInvStat"><div><span>${tr('lowStock')}</span><b>${stats.low}</b></div><div class="clInvStatIcon">⚠️</div></div><div class="clInvStat"><div><span>${tr('outOfStock')}</span><b>${stats.out}</b></div><div class="clInvStatIcon">⛔</div></div></div>`;
  }
  function clInvHeaderHTML(){
    const canManage=s7CanManageInventory();
    return `<div class="clInvHero"><div><h2>${tr('inventory')}</h2><p>${tr('simpleInventorySub')}</p></div><div class="clInvHeroActions">${clInvMode!=='stock'?`<button class="btn mini alt" type="button" onclick="clInventoryShowStock()">← ${tr('backToStock')}</button>`:''}${canManage&&clInvMode==='stock'?`<button class="btn mini" type="button" onclick="clInventoryAddItem()">＋ ${tr('addItemShort')}</button>`:''}</div></div>${clInvStatsHTML()}<div class="clInvNav"><button type="button" class="${clInvMode==='stock'?'active':''}" onclick="clInventoryShowStock()">${tr('stockList')}</button><button type="button" class="${clInvMode==='history'?'active':''}" onclick="clInventoryShowHistory()">${tr('inventoryHistoryShort')}</button></div>`;
  }
  function clInvStockHTML(){
    const items=clInvItems();
    const canManage=s7CanManageInventory();
    const canDelete=isAdminUser()||isProcurementUser();
    const rows=items.map(item=>{
      const status=s7InventoryStatus(item),available=s7InventoryAvailable(item),reserved=s7Round(item.reservedStock),search=`${item.code||''} ${item.name||''} ${item.office||''} ${item.unit||''}`.toLowerCase();
      return `<div class="clInvRow" data-clinv-row="1" data-search="${escapeHtml(search)}" data-status="${clInvStatusGroup(item)}"><div class="clInvItemMain"><b>${escapeHtml(item.name||'-')}</b><small>${escapeHtml(item.code||'-')} · ${displayOffice(item.office)} · ${escapeHtml(item.unit||'')}</small></div><div class="clInvValue"><span>${tr('availableStock')}</span><b>${s7Round(available)}</b>${reserved>0?`<small class="clInvReserved">${tr('reservedInfo')}: ${reserved}</small>`:''}</div><div class="clInvValue"><span>${tr('totalStock')}</span><b>${s7Round(item.totalStock)}</b></div><div class="clInvValue clInvReorder"><span>${tr('lowStockAlertLevel')}</span><b>${s7Round(item.reorderLevel)}</b></div><div><span class="inventoryStatus ${status.tone}">${tr(status.key)}</span></div><div class="clInvActions">${canManage?`<button class="btn mini" type="button" onclick="clInventoryAdjustItem('${item.id}')">${tr('adjustStock')}</button><button class="btn mini alt" type="button" onclick="clInventoryEditItem('${item.id}')">${tr('edit')}</button>`:''}${canDelete?`<button class="btn mini alt clInvDelete" type="button" onclick="clInventoryDeleteItem('${item.id}')">${tr('delete')}</button>`:''}</div></div>`;
    }).join('');
    return `<div class="clInvPanel"><div class="clInvPanelHead"><div><h3>${tr('stockList')}</h3><p>${tr('stockListSub')}</p></div><span class="fileCountBadge">${items.length}</span></div><div class="clInvToolbar"><div class="field"><span class="icon">🔎</span><input id="clInvSearch" placeholder="${tr('stockSearchPh')}" oninput="clInventoryApplyFilters()"></div><select id="clInvStatusFilter" onchange="clInventoryApplyFilters()"><option value="all">${tr('allStockStatus')}</option><option value="good">${tr('inStock')}</option><option value="low">${tr('lowOrReserved')}</option><option value="out">${tr('outOfStock')}</option></select></div><div id="clInvList" class="clInvList">${rows||`<div class="clInvEmpty">${tr('noInventory')}</div>`}</div><div id="clInvNoMatches" class="clInvEmpty hide" style="margin-top:8px">${tr('noMatchingInventory')}</div></div>`;
  }
  function clInvManageHTML(){
    const editing=clInvEditId?s7InventoryItem(clInvEditId):null;
    const adjusting=clInvAdjustId?s7InventoryItem(clInvAdjustId):null;
    if(adjusting){
      return `<div class="clInvPanel clInvFormShell"><div class="clInvPanelHead"><div><h3>${tr('adjustStock')} · ${escapeHtml(adjusting.code||'')} ${escapeHtml(adjusting.name||'')}</h3><p>${tr('inventoryAdjustHelp')}</p></div></div><form id="clInvAdjustForm"><div class="clInvFormGrid"><div class="group"><label>${tr('currentStock')}</label><div class="clInvReadOnly">${s7Round(adjusting.totalStock)} ${escapeHtml(adjusting.unit||'')}</div></div><div class="group"><label>${tr('availableStock')}</label><div class="clInvReadOnly">${s7InventoryAvailable(adjusting)} ${escapeHtml(adjusting.unit||'')}</div></div><div class="group"><label>${tr('stockChange')}</label><input id="clInvAdjustQty" type="number" step="0.001" placeholder="+10 / -5" required></div><div class="group"><label>${tr('adjustmentReason')}</label><input id="clInvAdjustReason" required></div><div class="full clInvHelp">${tr('stockChangeHelp')}</div></div><div class="clInvFormActions"><button class="btn alt" type="button" onclick="clInventoryShowStock()">${tr('cancelEdit')}</button><button class="btn" type="submit">${tr('adjustStock')}</button></div></form></div>`;
    }
    const item=editing||{};
    const officeValue=editing?.office||me?.office||offices[0];
    const officeControl=isProcurementUser()
      ? `<div class="clInvReadOnly">${displayOffice(officeValue)}</div><input id="clInvOffice" type="hidden" value="${escapeHtml(officeValue)}">`
      : editing
        ? `<div class="clInvReadOnly">${displayOffice(officeValue)}</div><input id="clInvOffice" type="hidden" value="${escapeHtml(officeValue)}">`
        : `<select id="clInvOffice">${offices.map(office=>`<option value="${escapeHtml(office)}" ${s7Office(officeValue)===s7Office(office)?'selected':''}>${displayOffice(office)}</option>`).join('')}</select>`;
    return `<div class="clInvPanel clInvFormShell"><div class="clInvPanelHead"><div><h3>${editing?tr('editInventoryItem'):tr('addInventoryItem')}</h3><p>${editing?tr('inventoryEditHelp'):tr('simpleInventorySub')}</p></div></div><form id="clInvItemForm"><div class="clInvFormGrid"><div class="group"><label>${tr('inventoryCode')}</label><input id="clInvCode" value="${escapeHtml(item.code||'')}" required></div><div class="group"><label>${tr('itemName')}</label><input id="clInvName" value="${escapeHtml(item.name||'')}" required></div><div class="group"><label>${tr('unit')}</label><input id="clInvUnit" value="${escapeHtml(item.unit||'pcs')}" required></div><div class="group"><label>${tr('office')}</label>${officeControl}</div>${editing?`<div class="group"><label>${tr('currentStock')}</label><div class="clInvReadOnly">${s7Round(item.totalStock)} ${escapeHtml(item.unit||'')}</div></div>`:`<div class="group"><label>${tr('openingQuantity')}</label><input id="clInvOpening" type="number" min="0" step="0.001" value="0" required></div>`}<div class="group"><label>${tr('lowStockAlertLevel')}</label><input id="clInvReorder" type="number" min="0" step="0.001" value="${escapeHtml(item.reorderLevel??0)}" required></div>${editing?`<div class="full clInvHelp">${tr('inventoryEditHelp')}</div>`:''}</div><div class="clInvFormActions"><button class="btn alt" type="button" onclick="clInventoryShowStock()">${tr('cancelEdit')}</button><button class="btn" type="submit">${editing?tr('saveChanges'):tr('addInventoryItem')}</button></div></form></div>`;
  }
  function clInvHistoryHTML(){
    const office=isProcurementUser()?s7Office(me?.office):'';
    const movements=s7InventoryMovements.filter(entry=>!office||s7Office(entry.office)===office).slice(0,120);
    const rows=movements.map(entry=>{const delta=Number(entry.totalDelta||entry.reservedDelta||0),positive=delta>=0;return `<div class="clInvHistoryRow"><div><b>${escapeHtml(entry.itemCode||'')} · ${escapeHtml(entry.itemName||'')}</b><small>${escapeHtml(cl42MovementType(entry.type||''))}${entry.projectId?` · ${escapeHtml(entry.projectId)}`:''}${entry.remarks?`<br>${escapeHtml(cl42MovementRemarks(entry.remarks))}`:''}</small></div><div class="clInvHistoryDelta ${positive?'stockDeltaPositive':'stockDeltaNegative'}"><small class="cl37StockMovementLabel">${cl42MovementActionLabel(entry)}</small><b>${positive?'+':''}${cl42SignedDelta(delta)}</b></div><div class="clInvHistoryMeta">${escapeHtml(entry.by||'')}<br>${escapeHtml(entry.time||'')}</div></div>`;}).join('');
    return `<div class="clInvPanel"><div class="clInvPanelHead"><div><h3>${tr('movementHistory')}</h3><p>${tr('inventoryHistorySub')}</p></div><span class="fileCountBadge">${movements.length}</span></div><div class="clInvHistory">${rows||`<div class="clInvEmpty">${tr('noData')}</div>`}</div></div>`;
  }
  function clInvPageHTML(){
    let body=clInvMode==='history'?clInvHistoryHTML():clInvMode==='manage'?clInvManageHTML():clInvStockHTML();
    return `${clInvHeaderHTML()}${body}`;
  }
  function clInvResetEditors(){clInvEditId='';clInvAdjustId='';}

  window.clInventoryShowStock=function(){clInvMode='stock';clInvResetEditors();renderAdmin(clInvRoute(),{preserveScroll:false});};
  window.clInventoryShowHistory=function(){clInvMode='history';clInvResetEditors();renderAdmin(clInvRoute(),{preserveScroll:false});};
  window.clInventoryAddItem=function(){if(!s7CanManageInventory())return;clInvMode='manage';clInvResetEditors();renderAdmin(clInvRoute(),{preserveScroll:false});};
  window.clInventoryEditItem=function(id){if(!s7CanManageInventory())return;clInvEditId=id;clInvAdjustId='';clInvMode='manage';renderAdmin(clInvRoute(),{preserveScroll:false});};
  window.clInventoryAdjustItem=function(id){if(!s7CanManageInventory())return;clInvAdjustId=id;clInvEditId='';clInvMode='manage';renderAdmin(clInvRoute(),{preserveScroll:false});};
  window.clInventoryApplyFilters=function(){
    const q=String($('#clInvSearch')?.value||'').trim().toLowerCase(),status=$('#clInvStatusFilter')?.value||'all';
    let shown=0;
    $$('#clInvList [data-clinv-row="1"]').forEach(row=>{const visible=(!q||String(row.dataset.search||'').includes(q))&&(status==='all'||row.dataset.status===status);row.classList.toggle('clInvHidden',!visible);if(visible)shown++;});
    $('#clInvNoMatches')?.classList.toggle('hide',shown>0||!$$('#clInvList [data-clinv-row="1"]').length);
  };
  window.clInventoryDeleteItem=function(id){
    const item=s7InventoryItem(id);
    if(!item||!(isAdminUser()||isProcurementUser()))return;
    const activeRequest=s7MaterialRequests.some(request=>{const active=!['Received','Cancelled','Completed'].includes(String(request.status||''));return active&&normalizeLiveArray(request.items).some(entry=>entry.inventoryItemId===id);});
    if(s7Number(item.reservedStock)>0||activeRequest){showRequirementToast(tr('inventoryDeleteBlocked'));return;}
    openConfirm(`${tr('confirmDeleteInventory')} ${item.code||''} · ${item.name||''}`,()=>{
      s7AddMovement(item,{type:tr('deleteInventoryItem'),totalDelta:-s7Number(item.totalStock),reservedDelta:-s7Number(item.reservedStock),remarks:`${item.code||''} · ${item.name||''}`});
      s7InventoryItems=s7InventoryItems.filter(entry=>entry.id!==id);
      save();
      clInvMode='stock';clInvResetEditors();
      renderAdmin(clInvRoute(),{preserveScroll:true,animate:false});
      showSuccessToast(tr('inventoryDeleted'));
    });
  };

  function clBindSimpleInventory(){
    const itemForm=$('#clInvItemForm');
    if(itemForm)itemForm.onsubmit=event=>{
      event.preventDefault();
      const code=$('#clInvCode')?.value.trim()||'',name=$('#clInvName')?.value.trim()||'',unit=$('#clInvUnit')?.value.trim()||'',office=$('#clInvOffice')?.value||me?.office||offices[0],reorder=s7Number($('#clInvReorder')?.value),existing=clInvEditId?s7InventoryItem(clInvEditId):null;
      if(!code||!name||!unit)return;
      const duplicate=s7InventoryItems.some(item=>item.id!==clInvEditId&&s7Office(item.office)===s7Office(office)&&String(item.code||'').toLowerCase()===code.toLowerCase());
      if(duplicate){showRequirementToast(L==='zh'?'该办公室已存在相同物料编号。':'That item code already exists in this office.');return;}
      if(existing){Object.assign(existing,{code,name,unit,reorderLevel:reorder,updatedAt:nowStamp(),updatedBy:me.u});}
      else{
        const opening=s7Number($('#clInvOpening')?.value),item={id:`INV-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,code,name,unit,office,totalStock:opening,reservedStock:0,reorderLevel:reorder,createdAt:nowStamp(),createdBy:me.u};
        s7InventoryItems.push(item);if(opening)s7AddMovement(item,{type:tr('openingStock'),totalDelta:opening});
      }
      save();clInvMode='stock';clInvResetEditors();renderAdmin(clInvRoute(),{preserveScroll:false});showSuccessToast(tr('inventorySaved'));
    };
    const adjustForm=$('#clInvAdjustForm');
    if(adjustForm)adjustForm.onsubmit=event=>{
      event.preventDefault();
      const item=s7InventoryItem(clInvAdjustId),delta=Number($('#clInvAdjustQty')?.value),reason=$('#clInvAdjustReason')?.value.trim()||'';
      if(!item||!Number.isFinite(delta)||!delta||!reason)return;
      const next=s7Round(s7Number(item.totalStock)+delta);
      if(next<s7Number(item.reservedStock)||next<0){showRequirementToast(tr('cannotReduceBelowReserved'));return;}
      item.totalStock=next;item.updatedAt=nowStamp();item.updatedBy=me.u;s7AddMovement(item,{type:tr('manualAdjustment'),totalDelta:delta,remarks:reason});
      save();clInvMode='stock';clInvResetEditors();renderAdmin(clInvRoute(),{preserveScroll:false});showSuccessToast(tr('stockAdjusted'));
    };
  }

  const clInvBaseInventoryHTML=inventoryHTML;
  inventoryHTML=function(){if(isFullAccessUser())return clInvPageHTML();return clInvBaseInventoryHTML();};

  const clInvBaseRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    if(isProcurementUser()&&p==='procurementStock'){
      const content=$('#content'),preserve=options.preserveScroll??page==='procurementStock',scroll=content?.scrollTop||0;
      page='procurementStock';setActive(page);$('#adminTitle').textContent=tr('procurementInventoryTitle');$('#adminSub').textContent=tr('simpleInventorySub');$('#calendarSub').textContent=tr('procurementCalendarOnlyNote');updateTopActions();updateNotificationBadge();content.innerHTML=clInvPageHTML();clBindSimpleInventory();persistViewState();requestAnimationFrame(()=>{configureNav();if(preserve)content.scrollTop=scroll;});if(options.animate!==false&&!preserve)animateViewMount();return;
    }
    const result=clInvBaseRenderAdmin(p,options);
    if(isFullAccessUser()&&page==='inventory')clBindSimpleInventory();
    return result;
  };

  const clInvBaseApplyLanguage=typeof applyLanguage==='function'?applyLanguage:null;
  if(clInvBaseApplyLanguage){
    applyLanguage=function(){const result=clInvBaseApplyLanguage.apply(this,arguments);if(me&&((isFullAccessUser()&&page==='inventory')||(isProcurementUser()&&page==='procurementStock')))requestAnimationFrame(()=>renderAdmin(page,{preserveScroll:true,animate:false}));return result;};
  }
})();

;
/* cargoLinkWhatsAppGroupMessageActionsScript */
(function(){
  Object.assign(T.en,{
    groupPinnedMessages:'Pinned message',
    groupPinMessage:'Pin message',
    groupUnpinMessage:'Unpin message',
    groupEditMessage:'Edit message',
    groupSaveEdit:'Save Edit',
    groupCancelEdit:'Cancel',
    groupEditingMessage:'Editing message',
    groupEditedLabel:'Edited',
    groupPinnedLabel:'Pinned',
    groupPinAdminOnly:'Only the group admin can pin or unpin messages.',
    groupEditExpired:'Messages can only be edited within 3 minutes after sending.',
    groupEditOwnOnly:'You can only edit your own messages.'
  });
  Object.assign(T.zh,{
    groupPinnedMessages:'置顶消息',
    groupPinMessage:'置顶消息',
    groupUnpinMessage:'取消置顶',
    groupEditMessage:'编辑消息',
    groupSaveEdit:'保存修改',
    groupCancelEdit:'取消',
    groupEditingMessage:'正在编辑消息',
    groupEditedLabel:'已编辑',
    groupPinnedLabel:'已置顶',
    groupPinAdminOnly:'只有群管理员可以置顶或取消置顶消息。',
    groupEditExpired:'消息发送后只能在 3 分钟内编辑。',
    groupEditOwnOnly:'只能编辑自己发送的消息。'
  });

  let groupMessageEditId='';
  let groupMessageEditGroup='';
  const baseRenderGlobalChatForMessageActions=renderGlobalChat;

  function activeMessageGroup(){
    const key=String(activeDirectChatUser||'');
    if(!key.startsWith('grp:'))return null;
    return groupChats[key.slice(4)]||null;
  }
  function messageCreatedAt(message){
    const direct=Number(message?.createdAt||0);
    if(Number.isFinite(direct)&&direct>0)return direct;
    const idMatch=String(message?.id||'').match(/^(?:DM|MSG)-(\d{10,})-/);
    if(idMatch)return Number(idMatch[1])||0;
    const parsed=Date.parse(String(message?.time||''));
    return Number.isFinite(parsed)?parsed:0;
  }
  function canEditGroupMessage(message){
    if(!message||message.sender!==me?.u)return false;
    const createdAt=messageCreatedAt(message);
    return !!createdAt&&Date.now()-createdAt<=180000;
  }
  function groupMessageById(group,id){
    return getGroupChatThread(group.id).find(message=>message.id===id)||null;
  }
  function closeGroupMessageMenus(){
    $$('.groupMessageActionMenu.open').forEach(menu=>menu.classList.remove('open'));
    $$('.groupMessageMoreBtn[aria-expanded="true"]').forEach(button=>button.setAttribute('aria-expanded','false'));
  }
  function groupMentionNames(text,group){
    const source=String(text||'');
    const found=[];
    (group?.members||[]).forEach(name=>{
      const escaped=String(name||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      if(!escaped)return;
      const pattern=new RegExp(`(^|[^A-Za-z0-9_])@${escaped}(?=$|[^A-Za-z0-9_])`,'i');
      if(pattern.test(source))found.push(name);
    });
    return [...new Set(found)];
  }
  function latestPinned(group){
    return getGroupChatThread(group.id).filter(message=>message?.pinned).sort((a,b)=>Number(b.pinnedAt||0)-Number(a.pinnedAt||0))[0]||null;
  }
  function renderPinnedBar(group){
    const box=$('#globalChatMessages');
    if(!box)return;
    document.querySelector('.groupPinnedBar')?.remove();
    const pinned=getGroupChatThread(group.id).filter(message=>message?.pinned);
    if(!pinned.length)return;
    const latest=latestPinned(group);
    const preview=String(latest?.text||'').replace(/\s+/g,' ').trim();
    const bar=document.createElement('button');
    bar.type='button';
    bar.className='groupPinnedBar';
    bar.innerHTML=`<span>📌</span><span class="groupPinnedBarText"><b>${escapeHtml(tr('groupPinnedMessages'))}</b><span>${escapeHtml(latest?.sender||'')}: ${escapeHtml(preview.length>92?preview.slice(0,89)+'...':preview)}</span></span><span class="groupPinnedCount">${pinned.length}</span>`;
    bar.addEventListener('click',()=>scrollToGroupMessage(latest?.id||''));
    box.parentNode.insertBefore(bar,box);
  }
  function enhanceGroupRows(group){
    const thread=getGroupChatThread(group.id);
    const rows=[...$$('#globalChatMessages .chatMessageRow')];
    rows.forEach((row,index)=>{
      const message=thread[index];
      const bubble=row.querySelector('.chatMessageBubble');
      if(!message||!bubble)return;
      row.dataset.groupMessageId=message.id||'';
      row.classList.toggle('groupMessagePinned',!!message.pinned);
      bubble.classList.add('groupMessageEnhanced');

      const meta=bubble.querySelector('.messageMetaLine');
      if(meta){
        const time=escapeHtml(message.time||'');
        const tags=[];
        if(message.editedAt)tags.push(`<span class="groupMessageTag">${escapeHtml(tr('groupEditedLabel'))}</span>`);
        if(message.pinned)tags.push(`<span class="groupMessageTag">📌 ${escapeHtml(tr('groupPinnedLabel'))}</span>`);
        meta.innerHTML=`<span>${time}</span>${tags.join('')}`;
      }

      bubble.querySelector('.groupMessageMoreBtn')?.remove();
      bubble.querySelector('.groupMessageActionMenu')?.remove();
      const canEdit=canEditGroupMessage(message);
      const admin=group.createdBy===me?.u;
      const hasAction=admin||message.sender===me?.u;
      if(!hasAction)return;

      const button=document.createElement('button');
      button.type='button';
      button.className='groupMessageMoreBtn';
      button.setAttribute('aria-label','Message options');
      button.setAttribute('aria-expanded','false');
      button.textContent='⋮';
      button.addEventListener('click',event=>toggleGroupMessageMenu(event,message.id));
      bubble.appendChild(button);

      const menu=document.createElement('div');
      menu.className='groupMessageActionMenu';
      menu.innerHTML=`${admin?`<button type="button" data-action="pin"><span>📌</span><span>${escapeHtml(message.pinned?tr('groupUnpinMessage'):tr('groupPinMessage'))}</span></button>`:''}${message.sender===me?.u?`<button type="button" data-action="edit" ${canEdit?'':'disabled'} title="${canEdit?'':escapeHtml(tr('groupEditExpired'))}"><span>✏️</span><span>${escapeHtml(tr('groupEditMessage'))}</span></button>`:''}`;
      const pin=menu.querySelector('[data-action="pin"]');
      const edit=menu.querySelector('[data-action="edit"]');
      if(pin)pin.addEventListener('click',()=>toggleGroupMessagePin(message.id));
      if(edit)edit.addEventListener('click',()=>startGroupMessageEdit(message.id));
      bubble.appendChild(menu);
    });
  }
  function enhanceEditComposer(group){
    const form=$('#globalChatForm');
    const input=$('#globalChatInput');
    if(!form||!input)return;

    if(groupMessageEditGroup!==group.id){groupMessageEditId='';groupMessageEditGroup='';}
    const existingStrip=form.querySelector('.groupEditStrip');
    if(existingStrip)existingStrip.remove();
    const oldCancel=form.querySelector('.groupEditCancel');
    if(oldCancel)oldCancel.remove();

    const editing=groupMessageEditId?groupMessageById(group,groupMessageEditId):null;
    if(editing&&canEditGroupMessage(editing)){
      input.value=editing.text||'';
      const strip=document.createElement('div');
      strip.className='groupEditStrip';
      strip.innerHTML=`<span><b>${escapeHtml(tr('groupEditingMessage'))}</b> · ${escapeHtml(String(editing.text||'').replace(/\s+/g,' ').slice(0,80))}</span><span>≤ 3 min</span>`;
      form.insertBefore(strip,form.firstChild);
      const send=form.querySelector(':scope > button.btn, .groupMentionComposer + button.btn');
      if(send)send.textContent=tr('groupSaveEdit');
      const cancel=document.createElement('button');
      cancel.type='button';
      cancel.className='btn alt groupEditCancel';
      cancel.textContent=tr('groupCancelEdit');
      cancel.addEventListener('click',cancelGroupMessageEdit);
      form.appendChild(cancel);
      setTimeout(()=>{input.focus();input.setSelectionRange(input.value.length,input.value.length);},0);
    }else if(groupMessageEditId){
      groupMessageEditId='';groupMessageEditGroup='';
    }

    form.onsubmit=event=>{
      event.preventDefault();
      const text=input.value.trim();
      if(!text)return;
      const mentions=groupMentionNames(text,group);
      if(groupMessageEditId){
        const message=groupMessageById(group,groupMessageEditId);
        if(!message||message.sender!==me?.u){showRequirementToast(tr('groupEditOwnOnly'));cancelGroupMessageEdit();return;}
        if(!canEditGroupMessage(message)){showRequirementToast(tr('groupEditExpired'));cancelGroupMessageEdit();return;}
        message.text=text;
        message.mentions=mentions;
        message.editedAt=Date.now();
        message.editedTime=nowStamp();
      }else{
        getGroupChatThread(group.id).push({
          id:`DM-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          sender:me.u,
          text,
          time:nowStamp(),
          createdAt:Date.now(),
          mentions
        });
      }
      groupMessageEditId='';groupMessageEditGroup='';
      pauseLiveSync();
      save();
      renderGlobalChat();
    };
  }
  function enhanceGroupMessageActions(){
    const group=activeMessageGroup();
    if(!group)return;
    renderPinnedBar(group);
    enhanceGroupRows(group);
    enhanceEditComposer(group);
  }

  renderGlobalChat=function(){
    baseRenderGlobalChatForMessageActions();
    enhanceGroupMessageActions();
  };

  window.toggleGroupMessageMenu=function(event,id){
    event?.preventDefault?.();
    event?.stopPropagation?.();
    const row=[...$$('#globalChatMessages .chatMessageRow')].find(node=>node.dataset.groupMessageId===id);
    const menu=row?.querySelector('.groupMessageActionMenu');
    const button=row?.querySelector('.groupMessageMoreBtn');
    if(!menu)return;
    const open=menu.classList.contains('open');
    closeGroupMessageMenus();
    if(!open){menu.classList.add('open');button?.setAttribute('aria-expanded','true');window.CargoLinkV4ChatMenuAudit?.positionVisibleChatMenu(button);}
  };
  window.toggleGroupMessagePin=function(id){
    const group=activeMessageGroup();
    if(!group)return;
    if(group.createdBy!==me?.u){showRequirementToast(tr('groupPinAdminOnly'));return;}
    const message=groupMessageById(group,id);
    if(!message)return;
    message.pinned=!message.pinned;
    if(message.pinned){message.pinnedBy=me.u;message.pinnedAt=Date.now();showSuccessToast(tr('messagePinned'));}
    else{message.pinnedBy='';message.pinnedAt=0;showSuccessToast(tr('messageUnpinned'));}
    save();
    renderGlobalChat();
  };
  window.startGroupMessageEdit=function(id){
    const group=activeMessageGroup();
    if(!group)return;
    const message=groupMessageById(group,id);
    if(!message||message.sender!==me?.u){showRequirementToast(tr('groupEditOwnOnly'));return;}
    if(!canEditGroupMessage(message)){showRequirementToast(tr('groupEditExpired'));return;}
    groupMessageEditId=id;
    groupMessageEditGroup=group.id;
    renderGlobalChat();
  };
  window.cancelGroupMessageEdit=function(){
    groupMessageEditId='';
    groupMessageEditGroup='';
    renderGlobalChat();
  };
  window.scrollToGroupMessage=function(id){
    if(!id)return;
    const row=[...$$('#globalChatMessages .chatMessageRow')].find(node=>node.dataset.groupMessageId===id);
    if(!row)return;
    row.scrollIntoView({behavior:'smooth',block:'center'});
    row.classList.remove('groupMessageFlash');
    requestAnimationFrame(()=>row.classList.add('groupMessageFlash'));
    setTimeout(()=>row.classList.remove('groupMessageFlash'),1300);
  };

  if(!window.__cargoLinkGroupMessageMenuCloseBound){
    window.__cargoLinkGroupMessageMenuCloseBound=true;
    document.addEventListener('click',event=>{
      if(!event.target.closest('.groupMessageActionMenu')&&!event.target.closest('.groupMessageMoreBtn'))closeGroupMessageMenus();
    });
  }
})();

;
/* cargoLinkBrowserNotifications */
/* Browser desktop notifications. Works while this CargoLink page is open; permission is requested from a login/user action. */
(function(){
  if(window.__cargoLinkBrowserNotificationsInstalled)return;
  window.__cargoLinkBrowserNotificationsInstalled=true;

  Object.assign(T.en,{
    browserNotifications:'Browser Notifications',
    browserNotificationsEnabled:'Enabled — CargoLink can notify you about new messages and important updates.',
    browserNotificationsDisabled:'Enable desktop notifications for new messages and important CargoLink updates.',
    browserNotificationsBlocked:'Blocked by the browser. Allow notifications for this site in your browser settings.',
    browserNotificationsUnsupported:'Browser notifications are not supported in this browser or context.',
    enableNotifications:'Enable',
    enabledNotifications:'Enabled',
    blockedNotifications:'Blocked',
    newDirectMessage:'New message',
    newGroupMessage:'New group message',
    newProjectMessage:'New project message',
    mentionedYouDesktop:'mentioned you',
    notificationPermissionGranted:'Browser notifications enabled.',
    notificationPermissionDenied:'Browser notifications are blocked. You can change this in your browser settings.'
  });
  Object.assign(T.zh,{
    browserNotifications:'浏览器通知',
    browserNotificationsEnabled:'已启用 — CargoLink 可在新消息和重要更新时通知你。',
    browserNotificationsDisabled:'启用桌面通知，以接收新消息和 CargoLink 重要更新。',
    browserNotificationsBlocked:'浏览器已阻止通知。请在浏览器设置中允许此网站发送通知。',
    browserNotificationsUnsupported:'当前浏览器或运行环境不支持浏览器通知。',
    enableNotifications:'启用',
    enabledNotifications:'已启用',
    blockedNotifications:'已阻止',
    newDirectMessage:'新消息',
    newGroupMessage:'新群聊消息',
    newProjectMessage:'新项目消息',
    mentionedYouDesktop:'提到了你',
    notificationPermissionGranted:'浏览器通知已启用。',
    notificationPermissionDenied:'浏览器通知已被阻止。你可以在浏览器设置中更改权限。'
  });

  const NOTIFIED_STORAGE_PREFIX='clBrowserNotifiedV1:';
  let notificationUser='';
  let baselineReady=false;
  let knownMessageKeys=new Set();
  let knownSystemKeys=new Set();
  let notifyTimer=null;

  function notificationSupported(){return typeof window!=='undefined'&&'Notification' in window;}
  function notificationPermission(){return notificationSupported()?Notification.permission:'unsupported';}
  function notificationUserKey(){return `${NOTIFIED_STORAGE_PREFIX}${me?.u||'anonymous'}`;}
  function loadNotifiedMap(){
    try{
      const raw=JSON.parse(clStore.getItem(notificationUserKey())||'{}');
      return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    }catch(error){return {};}
  }
  function saveNotifiedMap(map){
    try{
      const cutoff=Date.now()-7*24*60*60*1000;
      const entries=Object.entries(map).filter(([,stamp])=>Number(stamp)>=cutoff).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,500);
      clStore.setItem(notificationUserKey(),JSON.stringify(Object.fromEntries(entries)));
    }catch(error){}
  }
  function claimNotificationKey(key){
    if(!key)return false;
    const map=loadNotifiedMap();
    if(map[key])return false;
    map[key]=Date.now();
    saveNotifiedMap(map);
    return true;
  }
  function notificationBody(text=''){
    const clean=String(text||'').replace(/\s+/g,' ').trim();
    return clean.length>180?clean.slice(0,177)+'...':clean;
  }
  function showDesktopNotification(title,body,key){
    if(!me?.u||notificationPermission()!=='granted'||!claimNotificationKey(key))return;
    try{
      const note=new Notification(String(title||'CargoLink'),{
        body:notificationBody(body),
        tag:key,
        renotify:false,
        silent:false
      });
      note.onclick=()=>{
        try{window.focus();}catch(error){}
        try{note.close();}catch(error){}
      };
    }catch(error){}
  }
  function messageId(message,index=0){return String(message?.id||`${message?.sender||'user'}-${message?.time||''}-${index}`);}
  function messageMentionsMe(message){return Array.isArray(message?.mentions)&&message.mentions.includes(me?.u);}

  function directIncomingMessages(){
    if(!me?.u)return [];
    const items=[];
    Object.entries(directChats||{}).forEach(([threadId,messages])=>{
      if(!threadId.split('__').includes(me.u)||!Array.isArray(messages))return;
      const other=threadId.split('__').find(name=>name!==me.u)||'';
      messages.forEach((message,index)=>{
        if(!message||message.sender===me.u)return;
        items.push({
          key:`direct|${threadId}|${messageId(message,index)}`,
          title:`${tr('newDirectMessage')} · ${message.sender||other}`,
          body:message.text||'',
          message
        });
      });
    });
    return items;
  }
  function groupIncomingMessages(){
    if(!me?.u)return [];
    const items=[];
    Object.values(groupChats||{}).forEach(group=>{
      if(!Array.isArray(group?.members)||!group.members.includes(me.u))return;
      (Array.isArray(group.messages)?group.messages:[]).forEach((message,index)=>{
        if(!message||message.sender===me.u)return;
        const mentioned=messageMentionsMe(message);
        items.push({
          key:`group|${group.id}|${messageId(message,index)}`,
          title:mentioned?`${message.sender} ${tr('mentionedYouDesktop')}`:`${tr('newGroupMessage')} · ${group.name||tr('groupChat')}`,
          body:`${message.sender}: ${message.text||''}`,
          message
        });
      });
    });
    return items;
  }
  function projectIncomingMessages(){
    if(!me?.u)return [];
    const items=[];
    const seenGroups=new Set();
    (Array.isArray(salesProjectTasks)?salesProjectTasks:[]).forEach(task=>{
      const groupKey=task?.groupId||task?.id;
      if(!groupKey||seenGroups.has(groupKey))return;
      seenGroups.add(groupKey);
      let canAccess=false;
      try{canAccess=typeof canAccessSalesTask==='function'?canAccessSalesTask(task):false;}catch(error){canAccess=false;}
      if(!canAccess)return;
      const workspace=taskWorkspaces?.[groupKey];
      const messages=Array.isArray(workspace?.messages)?workspace.messages:[];
      messages.forEach((message,index)=>{
        if(!message||message.sender===me.u)return;
        const mentioned=messageMentionsMe(message);
        items.push({
          key:`project|${groupKey}|${messageId(message,index)}`,
          title:mentioned?`${message.sender} ${tr('mentionedYouDesktop')}`:`${tr('newProjectMessage')} · ${task.projectId||task.title||'CargoLink'}`,
          body:`${message.sender}: ${message.text||''}`,
          message
        });
      });
    });
    return items;
  }
  function allIncomingMessages(){return [...directIncomingMessages(),...groupIncomingMessages(),...projectIncomingMessages()];}
  function browserSystemItems(){
    if(!me?.u||typeof systemNotifications!=='function')return [];
    try{
      return systemNotifications().filter(item=>item&&item.icon!=='💬'&&item.icon!=='@').map((item,index)=>({
        key:`system|${item.icon||''}|${item.title||''}|${item.meta||''}|${item._dismissKey||index}`,
        title:`${item.icon||'🔔'} ${item.title||'CargoLink'}`,
        body:item.meta||''
      }));
    }catch(error){return [];}
  }
  function snapshotForCurrentUser(){
    knownMessageKeys=new Set(allIncomingMessages().map(item=>item.key));
    knownSystemKeys=new Set(browserSystemItems().map(item=>item.key));
    notificationUser=me?.u||'';
    baselineReady=!!notificationUser;
  }
  function scanBrowserNotifications(){
    const currentUser=me?.u||'';
    if(!currentUser){notificationUser='';baselineReady=false;knownMessageKeys.clear();knownSystemKeys.clear();return;}
    if(currentUser!==notificationUser||!baselineReady){snapshotForCurrentUser();return;}

    const messages=allIncomingMessages();
    messages.forEach(item=>{
      if(!knownMessageKeys.has(item.key))showDesktopNotification(item.title,item.body,item.key);
    });
    knownMessageKeys=new Set(messages.map(item=>item.key));

    const systemItems=browserSystemItems();
    systemItems.forEach(item=>{
      if(!knownSystemKeys.has(item.key))showDesktopNotification(item.title,item.body,item.key);
    });
    knownSystemKeys=new Set(systemItems.map(item=>item.key));
  }

  function permissionDescription(){
    const permission=notificationPermission();
    if(permission==='granted')return tr('browserNotificationsEnabled');
    if(permission==='denied')return tr('browserNotificationsBlocked');
    if(permission==='default')return tr('browserNotificationsDisabled');
    return tr('browserNotificationsUnsupported');
  }
  function permissionButton(){
    const permission=notificationPermission();
    if(permission==='granted')return `<button class="btn mini alt" type="button" disabled>✓ ${escapeHtml(tr('enabledNotifications'))}</button>`;
    if(permission==='default')return `<button class="btn mini" type="button" onclick="requestCargoBrowserNotifications()">${escapeHtml(tr('enableNotifications'))}</button>`;
    if(permission==='denied')return `<button class="btn mini alt" type="button" disabled>${escapeHtml(tr('blockedNotifications'))}</button>`;
    return `<button class="btn mini alt" type="button" disabled>—</button>`;
  }
  function browserNotificationSettingHTML(){
    return `<div class="browserNotificationSetting"><div class="browserNotificationSettingText"><span class="browserNotificationSettingIcon">🔔</span><span><b>${escapeHtml(tr('browserNotifications'))}</b><small>${escapeHtml(permissionDescription())}</small></span></div>${permissionButton()}</div>`;
  }

  window.requestCargoBrowserNotifications=function(){
    if(!notificationSupported()){
      showRequirementToast(tr('browserNotificationsUnsupported'));
      return Promise.resolve('unsupported');
    }
    if(Notification.permission==='granted'){
      showSuccessToast(tr('notificationPermissionGranted'));
      if($('#notificationsModal')?.classList.contains('show'))$('#notificationsBody').innerHTML=notificationsHTML();
      return Promise.resolve('granted');
    }
    if(Notification.permission==='denied'){
      showRequirementToast(tr('notificationPermissionDenied'));
      return Promise.resolve('denied');
    }
    try{
      const result=Notification.requestPermission();
      return Promise.resolve(result).then(permission=>{
        if(permission==='granted')showSuccessToast(tr('notificationPermissionGranted'));
        else if(permission==='denied')showRequirementToast(tr('notificationPermissionDenied'));
        if($('#notificationsModal')?.classList.contains('show'))$('#notificationsBody').innerHTML=notificationsHTML();
        snapshotForCurrentUser();
        return permission;
      }).catch(()=>{
        showRequirementToast(tr('browserNotificationsUnsupported'));
        return 'unsupported';
      });
    }catch(error){
      showRequirementToast(tr('browserNotificationsUnsupported'));
      return Promise.resolve('unsupported');
    }
  };

  const baseNotificationsHTMLForBrowser=notificationsHTML;
  notificationsHTML=function(){return browserNotificationSettingHTML()+baseNotificationsHTMLForBrowser();};

  const loginForm=document.querySelector('#loginForm');
  if(loginForm&&typeof loginForm.onsubmit==='function'){
    const baseLoginSubmit=loginForm.onsubmit;
    loginForm.onsubmit=function(event){
      const previousUser=me?.u||'';
      const result=baseLoginSubmit.call(this,event);
      const loggedInUser=me?.u||'';
      if(loggedInUser&&loggedInUser!==previousUser){
        snapshotForCurrentUser();
        // Notification permission is opt-in from the Notifications panel. A granted or denied browser decision is never requested again.
      }
      return result;
    };
  }

  // Existing sessions are baselined without forcing a browser permission prompt on page load.
  if(me?.u)snapshotForCurrentUser();
  notifyTimer=window.setInterval(scanBrowserNotifications,900);
  window.addEventListener('focus',scanBrowserNotifications);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')scanBrowserNotifications();});
})();

;
/* cargoLinkReplyAllChats */
/* Reply support for private, group and project chats, including double-click-to-reply. */
(function(){
  if(window.__cargoLinkReplyAllChatsInstalled)return;
  window.__cargoLinkReplyAllChatsInstalled=true;

  Object.assign(T.en,{
    replyMessage:'Reply',
    replyingTo:'Replying to',
    cancelReply:'Cancel reply',
    replyOriginalUnavailable:'Original message unavailable'
  });
  Object.assign(T.zh,{
    replyMessage:'回复',
    replyingTo:'回复',
    cancelReply:'取消回复',
    replyOriginalUnavailable:'原消息不可用'
  });

  let globalReplyState=null;
  let projectReplyState=null;

  function replyHash(value=''){
    let hash=0;
    const text=String(value||'');
    for(let i=0;i<text.length;i++)hash=((hash<<5)-hash+text.charCodeAt(i))|0;
    return Math.abs(hash).toString(36);
  }
  function replyMessageId(message,index,scope='chat'){
    if(message?.id)return String(message.id);
    return `LEGACY-${replyHash(`${scope}|${index}|${message?.sender||''}|${message?.time||''}|${message?.text||''}`)}`;
  }
  function replySnapshot(message,index,scope){
    return {
      id:replyMessageId(message,index,scope),
      sender:String(message?.sender||''),
      text:String(message?.text||'')
    };
  }
  function replyPreview(text='',limit=100){
    const value=String(text||'').replace(/\s+/g,' ').trim();
    return value.length>limit?value.slice(0,limit-3)+'...':value;
  }
  function currentGlobalReplyContext(){
    const key=String(activeDirectChatUser||'');
    if(!key)return null;
    if(key.startsWith('grp:')){
      const group=groupChats[key.slice(4)]||null;
      if(!group)return null;
      return {key,type:'group',scope:`group-${group.id}`,group,thread:getGroupChatThread(group.id)};
    }
    const user=getUserRecord(key);
    if(!user)return null;
    return {key,type:'direct',scope:`direct-${directChatThreadId(me.u,user.u)}`,user,thread:getDirectChatThread(user.u)};
  }
  function currentProjectReplyContext(){
    const task=typeof currentTaskRoom==='function'?currentTaskRoom():null;
    if(!task)return null;
    const groupId=task.groupId||task.id;
    const workspace=getTaskWorkspace(groupId);
    return {key:`project:${groupId}`,task,groupId,scope:`project-${groupId}`,workspace,thread:workspace.messages||[]};
  }
  function findReplyOriginal(thread,reply,scope){
    if(!reply)return null;
    const index=(thread||[]).findIndex((message,idx)=>replyMessageId(message,idx,scope)===reply.id);
    if(index<0)return null;
    return {message:thread[index],index};
  }
  function createReplyQuote(reply,thread,scope,onJump){
    const resolved=findReplyOriginal(thread,reply,scope);
    const sender=resolved?.message?.sender||reply?.sender||'';
    const text=resolved?.message?.text||reply?.text||tr('replyOriginalUnavailable');
    const quote=document.createElement('button');
    quote.type='button';
    quote.className='messageReplyQuote';
    quote.innerHTML=`<b>${escapeHtml(sender||tr('replyingTo'))}</b><span>${escapeHtml(replyPreview(text))}</span>`;
    if(typeof onJump==='function')quote.addEventListener('click',event=>{event.stopPropagation();onJump(reply?.id||'');});
    return quote;
  }
  function installReplyComposer(form,state,cancelFn){
    if(!form)return;
    form.querySelector(':scope > .chatReplyComposer')?.remove();
    if(!state)return;
    const bar=document.createElement('div');
    bar.className='chatReplyComposer';
    bar.innerHTML=`<div class="chatReplyComposerText"><b>${escapeHtml(tr('replyingTo'))} ${escapeHtml(state.sender||'')}</b><span>${escapeHtml(replyPreview(state.text,120))}</span></div><button type="button" class="chatReplyComposerClose" title="${escapeHtml(tr('cancelReply'))}" aria-label="${escapeHtml(tr('cancelReply'))}">×</button>`;
    bar.querySelector('.chatReplyComposerClose')?.addEventListener('click',cancelFn);
    form.insertBefore(bar,form.firstChild);
  }
  function flashReplyRow(row){
    if(!row)return;
    row.scrollIntoView({behavior:'smooth',block:'center'});
    row.classList.remove('chatReplyTargetFlash');
    requestAnimationFrame(()=>row.classList.add('chatReplyTargetFlash'));
    setTimeout(()=>row.classList.remove('chatReplyTargetFlash'),1250);
  }
  function scrollToGlobalReplyMessage(id){
    const row=[...$$('#globalChatMessages .chatMessageRow')].find(node=>node.dataset.replyMessageId===id);
    flashReplyRow(row);
  }
  function scrollToProjectReplyMessage(id){
    const row=[...$$('#chatMessagesBox .chatMessageRow')].find(node=>node.dataset.replyMessageId===id||node.dataset.messageId===id);
    flashReplyRow(row);
  }
  function closeDirectReplyMenus(){
    $$('.directReplyMenu.open').forEach(menu=>menu.classList.remove('open'));
    $$('.directReplyMoreBtn[aria-expanded="true"]').forEach(button=>button.setAttribute('aria-expanded','false'));
  }
  function createDirectReplyMenu(bubble,messageId){
    bubble.classList.add('directReplyEnhanced');
    bubble.querySelector('.directReplyMoreBtn')?.remove();
    bubble.querySelector('.directReplyMenu')?.remove();
    const button=document.createElement('button');
    button.type='button';
    button.className='directReplyMoreBtn';
    button.setAttribute('aria-label',tr('replyMessage'));
    button.setAttribute('aria-expanded','false');
    button.textContent='⋮';
    const menu=document.createElement('div');
    menu.className='directReplyMenu';
    menu.innerHTML=`<button type="button"><span>↩</span><span>${escapeHtml(tr('replyMessage'))}</span></button>`;
    button.addEventListener('click',event=>{
      event.stopPropagation();
      const open=menu.classList.contains('open');
      closeDirectReplyMenus();
      if(!open){menu.classList.add('open');button.setAttribute('aria-expanded','true');window.CargoLinkV4ChatMenuAudit?.positionVisibleChatMenu(button);}
    });
    menu.addEventListener('click',event=>event.stopPropagation());
    menu.querySelector('button')?.addEventListener('click',()=>{closeDirectReplyMenus();startGlobalReply(messageId);});
    bubble.appendChild(button);
    bubble.appendChild(menu);
  }
  function addReplyToGroupMenu(bubble,messageId){
    let menu=bubble.querySelector('.groupMessageActionMenu');
    let button=bubble.querySelector('.groupMessageMoreBtn');
    if(!menu){
      bubble.classList.add('groupMessageEnhanced');
      button=document.createElement('button');
      button.type='button';
      button.className='groupMessageMoreBtn';
      button.setAttribute('aria-label','Message options');
      button.setAttribute('aria-expanded','false');
      button.textContent='⋮';
      button.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        const open=menu.classList.contains('open');
        if(typeof closeGroupMessageMenus==='function')closeGroupMessageMenus();
        else $$('.groupMessageActionMenu.open').forEach(node=>node.classList.remove('open'));
        if(!open){menu.classList.add('open');button.setAttribute('aria-expanded','true');window.CargoLinkV4ChatMenuAudit?.positionVisibleChatMenu(button);}
      });
      menu=document.createElement('div');
      menu.className='groupMessageActionMenu';
      bubble.appendChild(button);
      bubble.appendChild(menu);
    }
    if(!menu.querySelector('[data-action="reply"]')){
      const reply=document.createElement('button');
      reply.type='button';
      reply.dataset.action='reply';
      reply.innerHTML=`<span>↩</span><span>${escapeHtml(tr('replyMessage'))}</span>`;
      reply.addEventListener('click',event=>{event.stopPropagation();menu.classList.remove('open');startGlobalReply(messageId);});
      menu.insertBefore(reply,menu.firstChild);
    }
  }
  function addReplyToTaskMenu(bubble,messageId){
    const menu=bubble.querySelector('.taskMessageMenu');
    if(!menu||menu.querySelector('[data-task-action="reply"]'))return;
    const reply=document.createElement('button');
    reply.type='button';
    reply.dataset.taskAction='reply';
    reply.innerHTML=`↩ ${escapeHtml(tr('replyMessage'))}`;
    reply.addEventListener('click',event=>{event.stopPropagation();menu.classList.remove('open');startProjectReply(messageId);});
    menu.insertBefore(reply,menu.firstChild);
  }
  function globalMessageTextNode(bubble){
    return [...bubble.children].find(node=>node.tagName==='DIV'&&!node.classList.contains('messageMetaLine')&&!node.classList.contains('groupMessageActionMenu')&&!node.classList.contains('directReplyMenu')&&!node.classList.contains('messageReplyQuote'))||null;
  }
  function taskMessageTextNode(bubble){
    return [...bubble.children].find(node=>node.tagName==='DIV'&&!node.classList.contains('taskMessageFooter')&&!node.classList.contains('taskMessageMenu')&&!node.classList.contains('messageReplyQuote'))||null;
  }
  function bindReplySubmitCapture(form,contextProvider,stateProvider,clearState,onPatched){
    if(!form||form.dataset.replyCaptureBound==='1')return;
    form.dataset.replyCaptureBound='1';
    form.addEventListener('submit',()=>{
      const context=contextProvider();
      const state=stateProvider();
      if(!context||!state||state.chatKey!==context.key)return;
      const before=new Set((context.thread||[]).map((message,index)=>replyMessageId(message,index,context.scope)));
      const reply={id:state.id,sender:state.sender,text:state.text};
      setTimeout(()=>{
        const updated=contextProvider();
        if(!updated||updated.key!==state.chatKey)return;
        const created=(updated.thread||[]).find((message,index)=>!before.has(replyMessageId(message,index,updated.scope)));
        if(!created)return;
        created.replyTo=reply;
        clearState();
        pauseLiveSync();
        save();
        onPatched?.();
      },0);
    },true);
  }

  function enhanceGlobalReplies(){
    const context=currentGlobalReplyContext();
    if(!context)return;
    const rows=[...$$('#globalChatMessages .chatMessageRow')];
    rows.forEach((row,index)=>{
      const message=context.thread[index];
      const bubble=row.querySelector('.chatMessageBubble');
      if(!message||!bubble)return;
      const id=replyMessageId(message,index,context.scope);
      row.dataset.replyMessageId=id;
      bubble.querySelector(':scope > .messageReplyQuote')?.remove();
      const textNode=globalMessageTextNode(bubble);
      if(message.replyTo&&textNode){
        const quote=createReplyQuote(message.replyTo,context.thread,context.scope,scrollToGlobalReplyMessage);
        bubble.insertBefore(quote,textNode);
      }
      if(context.type==='group')addReplyToGroupMenu(bubble,id);
      else createDirectReplyMenu(bubble,id);
      row.addEventListener('dblclick',event=>{
        if(event.target.closest('button,.groupMessageActionMenu,.directReplyMenu,.messageReplyQuote'))return;
        event.preventDefault();
        startGlobalReply(id);
      });
    });
    const form=$('#globalChatForm');
    const state=globalReplyState?.chatKey===context.key?globalReplyState:null;
    installReplyComposer(form,state,()=>cancelGlobalReply());
    bindReplySubmitCapture(
      form,
      currentGlobalReplyContext,
      ()=>globalReplyState,
      ()=>{globalReplyState=null;},
      ()=>renderGlobalChat()
    );
  }

  function enhanceProjectReplies(){
    const context=currentProjectReplyContext();
    if(!context)return;
    const rows=[...$$('#chatMessagesBox .chatMessageRow')];
    rows.forEach((row,index)=>{
      const message=context.thread[index];
      const bubble=row.querySelector('.chatMessageBubble');
      if(!message||!bubble)return;
      const id=replyMessageId(message,index,context.scope);
      row.dataset.replyMessageId=id;
      bubble.querySelector(':scope > .messageReplyQuote')?.remove();
      const textNode=taskMessageTextNode(bubble);
      if(message.replyTo&&textNode){
        const quote=createReplyQuote(message.replyTo,context.thread,context.scope,scrollToProjectReplyMessage);
        bubble.insertBefore(quote,textNode);
      }
      addReplyToTaskMenu(bubble,id);
      row.addEventListener('dblclick',event=>{
        if(event.target.closest('button,.taskMessageMenu,.messageReplyQuote'))return;
        event.preventDefault();
        startProjectReply(id);
      });
    });
    const form=$('#taskMessageForm');
    const state=projectReplyState?.chatKey===context.key?projectReplyState:null;
    installReplyComposer(form,state,()=>cancelProjectReply());
    bindReplySubmitCapture(
      form,
      currentProjectReplyContext,
      ()=>projectReplyState,
      ()=>{projectReplyState=null;},
      ()=>renderAdmin('taskRoom',{preserveScroll:true,animate:false})
    );
  }

  window.startGlobalReply=function(id){
    const context=currentGlobalReplyContext();
    if(!context)return;
    const index=context.thread.findIndex((message,idx)=>replyMessageId(message,idx,context.scope)===id);
    if(index<0)return;
    const message=context.thread[index];
    globalReplyState={chatKey:context.key,...replySnapshot(message,index,context.scope)};
    if(context.type==='group'&&document.querySelector('.groupEditStrip')&&typeof window.cancelGroupMessageEdit==='function'){
      window.cancelGroupMessageEdit();
      return;
    }
    enhanceGlobalReplies();
    const input=$('#globalChatInput');
    if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}
  };
  window.cancelGlobalReply=function(){
    globalReplyState=null;
    enhanceGlobalReplies();
    $('#globalChatInput')?.focus();
  };
  window.startProjectReply=function(id){
    const context=currentProjectReplyContext();
    if(!context)return;
    const index=context.thread.findIndex((message,idx)=>replyMessageId(message,idx,context.scope)===id);
    if(index<0)return;
    const message=context.thread[index];
    projectReplyState={chatKey:context.key,...replySnapshot(message,index,context.scope)};
    if(document.querySelector('.taskEditNotice')&&typeof window.cancelTaskMessageEdit==='function'){
      window.cancelTaskMessageEdit();
      return;
    }
    enhanceProjectReplies();
    const input=$('#taskMessageInput');
    if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}
  };
  window.cancelProjectReply=function(){
    projectReplyState=null;
    enhanceProjectReplies();
    $('#taskMessageInput')?.focus();
  };

  const previousRenderGlobalChatForReplies=renderGlobalChat;
  renderGlobalChat=function(){
    previousRenderGlobalChatForReplies();
    enhanceGlobalReplies();
  };

  const previousBindTaskWorkspaceFormsForReplies=bindTaskWorkspaceForms;
  bindTaskWorkspaceForms=function(){
    previousBindTaskWorkspaceFormsForReplies();
    if(page==='taskRoom')enhanceProjectReplies();
  };

  if(typeof window.startGroupMessageEdit==='function'){
    const previousStartGroupMessageEdit=window.startGroupMessageEdit;
    window.startGroupMessageEdit=function(id){globalReplyState=null;return previousStartGroupMessageEdit(id);};
  }
  if(typeof window.startTaskMessageEdit==='function'){
    const previousStartTaskMessageEdit=window.startTaskMessageEdit;
    window.startTaskMessageEdit=function(id){projectReplyState=null;return previousStartTaskMessageEdit(id);};
  }

  if(!window.__cargoLinkDirectReplyMenuCloseBound){
    window.__cargoLinkDirectReplyMenuCloseBound=true;
    document.addEventListener('click',event=>{
      if(!event.target.closest('.directReplyMenu')&&!event.target.closest('.directReplyMoreBtn'))closeDirectReplyMenus();
    });
  }
})();

;
/* cargoLinkGeneralManagerModule */
Object.assign(T.en,{
  generalManagerTitle:'General Manager Dashboard',
  generalManagerSub:'Overview of projects assigned to your office, deadlines, procurement, inventory and logistics.',
  gmProjectsNav:'Projects Overview',gmInventoryNav:'Inventory Overview',gmExecutiveOverview:'Executive Overview',gmExecutiveSub:'Monitor company-wide operations and items that need management attention.',
  gmAttention:'Attention Required',gmAttentionSub:'Operational exceptions and upcoming actions that may require follow-up.',gmProjectPipeline:'Project Pipeline',gmProjectPipelineSub:'Current projects by operational stage.',
  gmDepartmentSnapshot:'Department Snapshot',gmDepartmentSnapshotSub:'Operational figures show current project work; HR shows HR staff accounts only.',gmUpcomingDeadlines:'Upcoming Deadlines',gmUpcomingDeadlinesSub:'Active projects due within the next 30 days.',
  gmActiveProjects:'Active Projects',gmDueSoon:'Due in 7 Days',gmOpenPurchases:'Open Purchase Requests',gmInTransit:'In Transit',gmLowStock:'Low / Out of Stock',gmCompletedProjects:'Completed Projects',
  gmOverdue:'Overdue',gmNewPurchaseRequests:'New purchase requests',gmAwaitingReceipt:'Waiting for factory receipt',gmLogisticsReady:'Ready for logistics arrangement',gmNoAttention:'No current exceptions requiring attention.',
  gmProjectsTitle:'My Office Projects',gmProjectsSub:'Projects assigned to your office. Operational updates remain with the responsible departments.',gmAllStages:'All Stages',gmAllOffices:'All Offices',gmSearchProjects:'Search project ID, title, client or office',
  gmInventoryTitle:'Company Inventory',gmInventorySub:'Read-only stock visibility across Singapore and China.',gmSearchInventory:'Search item code or name',gmActiveProcurement:'Active Procurement Requests',gmActiveProcurementSub:'Purchase requests that have not yet been fully received by Manufacturing.',
  gmReadOnly:'Read-only',gmTeamMembers:'Team members',gmWorkItems:'Current work items',gmSnapshotActiveProjects:'Active projects',gmSnapshotOpenRequests:'Open purchase requests',gmSnapshotInspections:'Projects awaiting QA/QC',gmSnapshotAccounts:'HR staff accounts',gmSnapshotSingapore:'Singapore',gmSnapshotChina:'China',gmDeadline:'Deadline',gmOffice:'Office',gmRoute:'Route',gmClient:'Client',gmEta:'ETA / Next Date',gmReport:'Download Report'
});
Object.assign(T.zh,{
  generalManagerTitle:'总经理仪表板',
  generalManagerSub:'查看本办公室项目、截止日期、采购、库存与物流概况。',
  gmProjectsNav:'项目总览',gmInventoryNav:'库存总览',gmExecutiveOverview:'管理层总览',gmExecutiveSub:'监控公司整体运营及需要管理层关注的事项。',
  gmAttention:'需要关注',gmAttentionSub:'可能需要跟进的运营异常及近期事项。',gmProjectPipeline:'项目流程',gmProjectPipelineSub:'按运营阶段查看当前项目。',
  gmDepartmentSnapshot:'部门概览',gmDepartmentSnapshotSub:'业务部门显示当前项目工作量；人事部仅统计人事部员工账号。',gmUpcomingDeadlines:'近期截止日期',gmUpcomingDeadlinesSub:'未来30天内到期的进行中项目。',
  gmActiveProjects:'进行中项目',gmDueSoon:'7天内到期',gmOpenPurchases:'未完成采购申请',gmInTransit:'运输中',gmLowStock:'低库存 / 缺货',gmCompletedProjects:'已完成项目',
  gmOverdue:'已逾期',gmNewPurchaseRequests:'新采购申请',gmAwaitingReceipt:'等待工厂收货确认',gmLogisticsReady:'可开始物流安排',gmNoAttention:'目前没有需要关注的异常事项。',
  gmProjectsTitle:'本办公室项目',gmProjectsSub:'查看分配至本办公室的项目，运营进度仍由负责部门更新。',gmAllStages:'所有阶段',gmAllOffices:'所有办公室',gmSearchProjects:'搜索项目编号、项目名称、客户或办公室',
  gmInventoryTitle:'公司库存',gmInventorySub:'以只读方式查看新加坡及中国的库存。',gmSearchInventory:'搜索物料编号或名称',gmActiveProcurement:'进行中的采购申请',gmActiveProcurementSub:'尚未由生产部门完全确认收货的采购申请。',
  gmReadOnly:'只读',gmTeamMembers:'团队成员',gmWorkItems:'当前事项',gmSnapshotActiveProjects:'进行中项目',gmSnapshotOpenRequests:'未完成采购申请',gmSnapshotInspections:'待 QA/QC 检验项目',gmSnapshotAccounts:'人事部员工账号',gmSnapshotSingapore:'新加坡',gmSnapshotChina:'中国',gmDeadline:'截止日期',gmOffice:'办公室',gmRoute:'路线',gmClient:'客户',gmEta:'预计 / 下一日期',gmReport:'下载报告'
});

(function(){
  let gmProjectSearch='';
  let gmProjectStage='all';
  let gmProjectOffice='all';
  let gmInventorySearch='';
  let gmInventoryOffice='all';

  const gmToday=()=>localTodayISO();
  function gmDateOnly(value){const s=String(value||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:'';}
  function gmDaysFromToday(value){const d=gmDateOnly(value);if(!d)return null;const a=new Date(`${gmToday()}T00:00:00`),b=new Date(`${d}T00:00:00`);return Math.round((b-a)/86400000);}
  function gmProjects(){return clGmOfficeProjectRows(salesProjectTasks,me?.office);}
  function gmActiveProjects(){return gmProjects().filter(task=>task.status!=='Completed');}
  function gmCompletedProjects(){return gmProjects().filter(task=>task.status==='Completed');}
  function gmOfficeText(task){return String(task?.assignedOffice||normalizeLiveArray(task?.targetOffices).join(' / ')||'-');}
  function gmMatchesOffice(task,filter){if(filter==='all')return true;return gmOfficeText(task).toLowerCase().includes(filter.toLowerCase());}
  function gmInventoryItems(){return typeof s7InventoryItems!=='undefined'?normalizeLiveArray(s7InventoryItems):[];}
  function gmPurchaseRequests(){
    const allowed=new Set(gmProjects().map(t=>String(t.groupId||t.id||'')));
    return typeof s7MaterialRequests!=='undefined'?normalizeLiveArray(s7MaterialRequests).filter(r=>
      (r?.isPurchaseRequest||r?.workflowVersion===2) &&
      (r?.groupId ? allowed.has(String(r.groupId)) : clOfficeKey(r?.office)===clOfficeKey(me?.office)) &&
      (!r?.office||clOfficeKey(r.office)===clOfficeKey(me?.office))
    ):[];
  }
  function gmOpenPurchaseRequests(){return gmPurchaseRequests().filter(r=>!['Received','Completed','Cancelled'].includes(r.status));}
  function gmAvailable(item){return typeof s7InventoryAvailable==='function'?s7InventoryAvailable(item):Math.max(0,Number(item.totalStock||0)-Number(item.reservedStock||0));}
  function gmLowStockItems(){return gmInventoryItems().filter(item=>gmAvailable(item)<=Number(item.reorderLevel||0));}
  function gmInTransitProjects(){return gmActiveProjects().filter(task=>taskCargoStatus(task)==='In Transit');}
  function gmDueSoonProjects(days=7){return gmActiveProjects().filter(task=>{const n=gmDaysFromToday(task.deadline);return n!==null&&n>=0&&n<=days;});}
  function gmOverdueProjects(){return gmActiveProjects().filter(task=>{const n=gmDaysFromToday(task.deadline);return n!==null&&n<0;});}
  function gmStageOrder(){return ['Inquiry','Procurement','Manufacturing','QA/QC','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];}
  function gmStageLabel(stage){return stage==='QA/QC'?tr('qualityCheckStageDisplay'):tr(taskCargoStageKey(stage));}
  function gmProjectEta(task){try{return projectEtaText(task,task.status==='Completed')||'-';}catch(e){return task.deadline||'-';}}
  function gmProjectRoute(task){try{return taskDeliveryRouteText(task)||projectRouteText(task)||'-';}catch(e){return '-';}}
  function gmClientText(task){return task.clientAccount||task.clientCompany||task.clientName||'-';}
  function gmStatusBadgeClass(task){const n=gmDaysFromToday(task.deadline);if(task.status==='Completed')return 'good';if(n!==null&&n<0)return 'danger';if(n!==null&&n<=7)return 'warn';return '';}
  function gmAttentionItems(){
    const items=[];
    gmOverdueProjects().slice(0,4).forEach(task=>items.push({icon:'⏰',title:`${task.projectId||'-'} · ${task.title||''}`,meta:`${tr('gmDeadline')}: ${task.deadline||'-'}`,badge:tr('gmOverdue'),tone:'danger'}));
    const newReq=gmOpenPurchaseRequests().filter(r=>r.status==='Submitted');
    if(newReq.length)items.push({icon:'🛒',title:`${newReq.length} ${tr('gmNewPurchaseRequests')}`,meta:newReq.slice(0,3).map(r=>r.projectId||'-').join(' · '),badge:String(newReq.length),tone:'warn'});
    const arrived=gmOpenPurchaseRequests().filter(r=>r.status==='Arrived');
    if(arrived.length)items.push({icon:'📦',title:`${arrived.length} ${tr('gmAwaitingReceipt')}`,meta:arrived.slice(0,3).map(r=>r.projectId||'-').join(' · '),badge:String(arrived.length),tone:'warn'});
    const low=gmLowStockItems();
    if(low.length)items.push({icon:'⚠️',title:`${low.length} ${tr('gmLowStock')}`,meta:low.slice(0,3).map(item=>`${item.code||''} ${item.name||''}`.trim()).join(' · '),badge:String(low.length),tone:'danger'});
    const ready=gmActiveProjects().filter(task=>taskCargoStatus(task)==='Manufacturing'&&cargoProgressPercent(task)>=90);
    if(ready.length)items.push({icon:'🚚',title:`${ready.length} ${tr('gmLogisticsReady')}`,meta:ready.slice(0,3).map(t=>t.projectId||'-').join(' · '),badge:'90%+',tone:'warn'});
    return items.slice(0,8);
  }
  function gmKpiHTML(){
    const data=[
      [tr('gmActiveProjects'),gmActiveProjects().length,'📁'],[tr('gmDueSoon'),gmDueSoonProjects(7).length,'📅'],[tr('gmOpenPurchases'),gmOpenPurchaseRequests().length,'🛒'],
      [tr('gmInTransit'),gmInTransitProjects().length,'🚚'],[tr('gmLowStock'),gmLowStockItems().length,'⚠️'],[tr('gmCompletedProjects'),gmCompletedProjects().length,'✅']
    ];
    return `<div class="gmKpiGrid">${data.map(([label,value,icon])=>`<div class="gmKpi"><div><span>${label}</span><b>${value}</b></div><div class="gmKpiIcon">${icon}</div></div>`).join('')}</div>`;
  }
  function gmAttentionHTML(){const rows=gmAttentionItems();return `<div class="gmPanel"><div class="gmPanelHead"><div><h3>${tr('gmAttention')}</h3><p>${tr('gmAttentionSub')}</p></div></div><div class="gmAttentionList">${rows.length?rows.map(row=>`<div class="gmAttentionItem"><div class="gmAttentionIcon">${row.icon}</div><div><b>${escapeHtml(row.title)}</b><small>${escapeHtml(row.meta||'')}</small></div><span class="gmBadge ${row.tone||''}">${escapeHtml(row.badge||'')}</span></div>`).join(''):`<div class="gmEmpty">${tr('gmNoAttention')}</div>`}</div></div>`;}
  function gmPipelineHTML(){
    const projects=gmProjects(),counts={};gmStageOrder().forEach(stage=>counts[stage]=0);projects.forEach(task=>{const stage=taskCargoStatus(task);counts[stage]=(counts[stage]||0)+1;});const max=Math.max(1,...Object.values(counts));
    return `<div class="gmPanel"><div class="gmPanelHead"><div><h3>${tr('gmProjectPipeline')}</h3><p>${tr('gmProjectPipelineSub')}</p></div><button class="btn mini alt" type="button" onclick="renderAdmin('gmProjects')">${tr('viewAll')} →</button></div><div class="gmPipeline">${gmStageOrder().map(stage=>`<div class="gmPipelineRow"><div class="gmPipelineLabel">${escapeHtml(gmStageLabel(stage))}</div><div class="gmPipelineTrack"><div class="gmPipelineFill" style="width:${Math.round((counts[stage]||0)/max*100)}%"></div></div><div class="gmPipelineCount">${counts[stage]||0}</div></div>`).join('')}</div></div>`;
  }
  // GM snapshot metrics are departmental workload figures, except the HR card,
  // which explicitly displays the number of HR accounts (not all employees
  // created/managed by HR). Deduplicate staff by account username.
  function gmStaffAccounts(department){
    const seen=new Set();
    const matching=[];
    for(const user of users){
      if(!user||user.role==='Client')continue;
      if(String(user.dept||'').trim().toLowerCase()!==String(department).toLowerCase())continue;
      const username=String(user.u||'').trim().toLowerCase();
      if(!username||seen.has(username))continue;
      seen.add(username);
      matching.push(user);
    }
    return matching;
  }
  function gmDepartmentSnapshotCounts(){
    const active=gmActiveProjects(); // gmProjects() groups multi-office project copies once.
    const atStage=(...stages)=>active.filter(task=>stages.includes(taskCargoStatus(task))).length;
    const seenRequests=new Set();
    const requests=gmOpenPurchaseRequests().filter((request,index)=>{
      const key=String(request.id||request.requestId||`request-index-${index}`);
      if(seenRequests.has(key))return false;
      seenRequests.add(key);
      return true;
    });
    return {
      sales:active.length,
      procurement:requests.length,
      manufacturing:atStage('Manufacturing'),
      quality:atStage('QA/QC'),
      logistics:atStage('Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'),
      // HR is HR department headcount only, not the count of all staff accounts.
      hr:gmStaffAccounts('HR').length
    };
  }
  function gmDepartmentHTML(){
    const counts=gmDepartmentSnapshotCounts();
    const staff=dept=>gmStaffAccounts(dept).length;
    const hrAccounts=gmStaffAccounts('HR');
    const singaporeHR=hrAccounts.filter(user=>officeBase(user.office)==='SG').length;
    const chinaHR=hrAccounts.filter(user=>officeBase(user.office)==='CN').length;
    const cards=[
      ['Sales','📈',counts.sales,'gmSnapshotActiveProjects',staff('Sales')],
      ['Procurement','🛒',counts.procurement,'gmSnapshotOpenRequests',staff('Procurement')],
      ['Manufacturing','🏭',counts.manufacturing,'gmSnapshotActiveProjects',staff('Manufacturing')],
      ['Quality Assurance','✅',counts.quality,'gmSnapshotInspections',staff('Quality Assurance')],
      ['Logistics','🚚',counts.logistics,'gmSnapshotActiveProjects',staff('Logistics')],
      ['HR','👥',counts.hr,'gmSnapshotAccounts',staff('HR')]
    ];
    return `<div class="gmPanel"><div class="gmPanelHead"><div><h3>${tr('gmDepartmentSnapshot')}</h3><p>${tr('gmDepartmentSnapshotSub')}</p></div></div><div class="gmDeptGrid">${cards.map(([dept,icon,value,metric,people])=>`<div class="gmDeptCard"><div class="gmDeptCardTop"><span>${icon}</span><b>${escapeHtml(displayDept(dept))}</b></div><div class="gmDeptMetric">${value}</div><small>${escapeHtml(tr(metric))}: ${value}${dept==='HR'?`<br>${escapeHtml(tr('gmSnapshotSingapore'))}: ${singaporeHR} · ${escapeHtml(tr('gmSnapshotChina'))}: ${chinaHR}`:`<br>${tr('gmTeamMembers')}: ${people}`}</small></div>`).join('')}</div></div>`;
  }
  function gmDeadlinesHTML(){
    const rows=gmActiveProjects().filter(t=>{const n=gmDaysFromToday(t.deadline);return n!==null&&n>=0&&n<=30;}).sort((a,b)=>String(a.deadline).localeCompare(String(b.deadline))).slice(0,8);
    return `<div class="gmPanel"><div class="gmPanelHead"><div><h3>${tr('gmUpcomingDeadlines')}</h3><p>${tr('gmUpcomingDeadlinesSub')}</p></div></div><div class="gmDeadlineList">${rows.length?rows.map(task=>`<div class="gmDeadlineItem"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><small>${tr('gmDeadline')}: ${escapeHtml(task.deadline||'-')} · ${tr('gmOffice')}: ${escapeHtml(displayOfficeList(task.assignedOffice||task.targetOffices||'-'))}<br>${escapeHtml(gmStageLabel(taskCargoStatus(task)))}</small></div>`).join(''):`<div class="gmEmpty">${tr('noData')}</div>`}</div></div>`;
  }
  function gmRecentHTML(){
    const rows=typeof dashboardRecentActivityItems==='function'?dashboardRecentActivityItems(8):[];
    return `<div class="gmPanel"><div class="gmPanelHead"><div><h3>${tr('recentActivity')}</h3><p>${tr('recentActivitySub')}</p></div><button class="btn mini alt" type="button" onclick="renderAdmin('recentActivity')">${tr('viewAll')} →</button></div><div class="dashboardActivityList">${rows.length?rows.map(item=>`<div class="dashboardActivityItem"><div class="dashboardActivityIcon">${item.icon||'•'}</div><div class="dashboardActivityText"><b>${escapeHtml(item.displayTitle||item.title||'')}</b><span>${escapeHtml(item.meta||'')}</span></div></div>`).join(''):`<p class="muted">${tr('noRecentActivity')}</p>`}</div></div>`;
  }
  function gmDashboardHTML(){
    return `${gmKpiHTML()}<div class="gmGrid">${gmAttentionHTML()}${gmPipelineHTML()}</div><div class="gmGrid">${gmDepartmentHTML()}${gmDeadlinesHTML()}</div>${gmRecentHTML()}<div id="calendarCard" class="card" style="margin-top:18px">${calendarHTML()}</div>`;
  }
  function gmProjectsPageHTML(){
    const q=gmProjectSearch.trim().toLowerCase();
    let list=gmProjects();
    if(gmProjectStage!=='all')list=list.filter(task=>taskCargoStatus(task)===gmProjectStage);
    if(q)list=list.filter(task=>`${task.projectId||''} ${task.title||''} ${gmClientText(task)} ${gmOfficeText(task)}`.toLowerCase().includes(q));
    list.sort((a,b)=>String(a.deadline||'9999').localeCompare(String(b.deadline||'9999')));
    const stages=gmStageOrder();
    return `<div class="gmHero"><div><h2>${tr('gmProjectsTitle')}</h2><p>${tr('gmProjectsSub')}</p></div><div class="gmHeroIcon">📊</div></div><div class="gmToolbar"><input value="${escapeHtml(gmProjectSearch)}" placeholder="${tr('gmSearchProjects')}" oninput="gmSetProjectSearch(this.value)"><select onchange="gmSetProjectStage(this.value)"><option value="all" ${gmProjectStage==='all'?'selected':''}>${tr('gmAllStages')}</option>${stages.map(stage=>`<option value="${escapeHtml(stage)}" ${gmProjectStage===stage?'selected':''}>${escapeHtml(gmStageLabel(stage))}</option>`).join('')}</select><div class="clGmOfficeScope">🏢 ${escapeHtml(displayOffice(me?.office||'-'))}</div></div><div class="gmProjectsGrid">${list.length?list.map(task=>{const progress=cargoProgressPercent(task),stage=taskCargoStatus(task);return `<div class="gmProjectCard"><div class="gmProjectTop"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(task.title||'')}</b><span class="gmBadge ${gmStatusBadgeClass(task)}">${escapeHtml(gmStageLabel(stage))}</span></div><div class="gmProjectMeta"><span>${tr('gmReadOnly')}</span><span>${escapeHtml(displayOfficeList(task.assignedOffice||task.targetOffices||'-'))}</span>${task.status==='Completed'?`<span>${tr('completedTab')}</span>`:''}</div><div class="gmProgress"><div class="gmProgressHead"><span>${tr('progress')}</span><b>${progress}%</b></div><div class="gmProgressTrack"><span style="width:${progress}%"></span></div></div><div class="gmProjectInfo"><div class="gmInfoCell"><span>${tr('gmDeadline')}</span><b>${escapeHtml(task.deadline||'-')}</b></div><div class="gmInfoCell"><span>${tr('gmClient')}</span><b>${escapeHtml(gmClientText(task))}</b></div><div class="gmInfoCell"><span>${tr('gmRoute')}</span><b>${escapeHtml(gmProjectRoute(task))}</b></div><div class="gmInfoCell"><span>${tr('gmEta')}</span><b>${escapeHtml(gmProjectEta(task))}</b></div></div><div class="gmProjectActions"><button class="btn mini alt" type="button" onclick="downloadProjectReportPDF('${task.id}')">${tr('gmReport')}</button></div></div>`;}).join(''):`<div class="gmEmpty">${tr('noData')}</div>`}</div>`;
  }
  function gmInventoryPageHTML(){
    const q=gmInventorySearch.trim().toLowerCase();
    let items=gmInventoryItems().filter(item=>gmInventoryOffice==='all'||String(item.office||'').toLowerCase().includes(gmInventoryOffice.toLowerCase()));
    if(q)items=items.filter(item=>`${item.code||''} ${item.name||''}`.toLowerCase().includes(q));
    items.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
    const requests=gmOpenPurchaseRequests().slice().sort((a,b)=>String(b.requestedAt||b.submittedAt||'').localeCompare(String(a.requestedAt||a.submittedAt||'')));
    return `<div class="gmHero"><div><h2>${tr('gmInventoryTitle')}</h2><p>${tr('gmInventorySub')}</p></div><div class="gmHeroIcon">📦</div></div><div class="gmToolbar"><input value="${escapeHtml(gmInventorySearch)}" placeholder="${tr('gmSearchInventory')}" oninput="gmSetInventorySearch(this.value)"><select onchange="gmSetInventoryOffice(this.value)"><option value="all" ${gmInventoryOffice==='all'?'selected':''}>${tr('gmAllOffices')}</option><option value="Singapore" ${gmInventoryOffice==='Singapore'?'selected':''}>${tr('sgOffice')}</option><option value="China" ${gmInventoryOffice==='China'?'selected':''}>${tr('cnOffice')}</option></select><div></div></div><div class="gmPanel"><div class="gmPanelHead"><div><h3>${tr('inventory')}</h3><p>${items.length} ${tr('itemsCount')} · ${tr('gmReadOnly')}</p></div></div>${items.length?`<div class="gmInventoryList"><div class="gmInventoryRow gmInventoryHeader"><div>${tr('itemName')}</div><div>${tr('totalStock')}</div><div>${tr('reservedStock')}</div><div>${tr('availableStock')}</div><div>${tr('reorderLevel')}</div><div>${tr('currentStatus')}</div></div>${items.map(item=>{const available=gmAvailable(item),low=available<=Number(item.reorderLevel||0),out=available<=0;return `<div class="gmInventoryRow"><div><b>${escapeHtml(item.name||'')}</b><small>${escapeHtml(item.code||'')} · ${escapeHtml(displayOffice(item.office||'-'))} · ${escapeHtml(item.unit||'')}</small></div><div class="gmInvValue">${Number(item.totalStock||0)}</div><div class="gmInvValue">${Number(item.reservedStock||0)}</div><div class="gmInvValue">${available}</div><div class="gmInvValue">${Number(item.reorderLevel||0)}</div><span class="gmBadge ${out?'danger':low?'warn':'good'}">${out?tr('outOfStock'):low?tr('lowStock'):tr('inStock')}</span></div>`;}).join('')}</div>`:`<div class="gmEmpty">${tr('noInventory')}</div>`}</div><div class="gmPanel" style="margin-top:18px"><div class="gmPanelHead"><div><h3>${tr('gmActiveProcurement')}</h3><p>${tr('gmActiveProcurementSub')}</p></div></div><div class="gmProcurementList">${requests.length?requests.slice(0,12).map(request=>{const eta=request.procurementUpdate?.eta||request.procurementUpdate?.deliveryDate||'-';const names=normalizeLiveArray(request.items).slice(0,3).map(item=>`${item.name||'-'} × ${item.requestedQty||item.requiredQty||item.quantity||'-'}`).join(' · ');return `<div class="gmProcurementRow"><b>${escapeHtml(request.projectId||'-')} · ${escapeHtml(request.status||'-')}</b><small>${escapeHtml(names)}<br>${tr('procurementEta')}: ${escapeHtml(eta)} · ${tr('requestedBy')}: ${escapeHtml(request.requestedBy||'-')}</small></div>`;}).join(''):`<div class="gmEmpty">${tr('noPurchaseRequests')}</div>`}</div></div>`;
  }

  window.gmSetProjectSearch=value=>{gmProjectSearch=value||'';renderAdmin('gmProjects',{preserveScroll:true,animate:false});setTimeout(()=>{const input=$('.gmToolbar input');if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}},0);};
  window.gmSetProjectStage=value=>{gmProjectStage=value||'all';renderAdmin('gmProjects',{preserveScroll:true,animate:false});};
  window.gmSetProjectOffice=value=>{gmProjectOffice='all';renderAdmin('gmProjects',{preserveScroll:true,animate:false});};
  window.gmSetInventorySearch=value=>{gmInventorySearch=value||'';renderAdmin('gmInventory',{preserveScroll:true,animate:false});setTimeout(()=>{const input=$('.gmToolbar input');if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}},0);};
  window.gmSetInventoryOffice=value=>{gmInventoryOffice=value||'all';renderAdmin('gmInventory',{preserveScroll:true,animate:false});};

  function gmInstallNav(){
    if(!$('#gmProjectsBtn'))$('#dashBtn')?.insertAdjacentHTML('afterend',`<button id="gmProjectsBtn" class="hide" type="button">${tr('gmProjectsNav')}</button><button id="gmInventoryBtn" class="hide" type="button">${tr('gmInventoryNav')}</button>`);
    const projectBtn=$('#gmProjectsBtn'),inventoryBtn=$('#gmInventoryBtn');
    if(projectBtn&&!projectBtn.dataset.bound){projectBtn.dataset.bound='1';projectBtn.addEventListener('click',()=>renderAdmin('gmProjects'));}
    if(inventoryBtn&&!inventoryBtn.dataset.bound){inventoryBtn.dataset.bound='1';inventoryBtn.addEventListener('click',()=>renderAdmin('gmInventory'));}
  }

  const gmBaseConfigureNav=configureNav;
  configureNav=function(){
    gmBaseConfigureNav();gmInstallNav();
    $('#gmProjectsBtn')?.classList.toggle('hide',!isGeneralManagerUser());
    $('#gmInventoryBtn')?.classList.toggle('hide',!isGeneralManagerUser());
    if(!isGeneralManagerUser())return;
    ['projectCreateBtn','tasksDropdown','manageAssignDropdown','accBtn','reqBtn','procurementItemsBtn','inventoryBtn','procurementStockBtn'].forEach(id=>$('#'+id)?.classList.add('hide'));
  };

  const gmBaseSetActive=setActive;
  setActive=function(id){gmBaseSetActive(id);$('#gmProjectsBtn')?.classList.remove('active');$('#gmInventoryBtn')?.classList.remove('active');if(id==='gmProjects')$('#gmProjectsBtn')?.classList.add('active');if(id==='gmInventory')$('#gmInventoryBtn')?.classList.add('active');};

  const gmBaseNormalizePage=normalizePage;
  normalizePage=function(p){if(isGeneralManagerUser()){if(['dash','recentActivity','gmProjects','gmInventory'].includes(p))return p;return 'dash';}return gmBaseNormalizePage(p);};

  const gmBaseCurrentTitleKey=currentTitleKey;
  currentTitleKey=function(){return isGeneralManagerUser()?'generalManagerTitle':gmBaseCurrentTitleKey();};
  const gmBaseCurrentSubKey=currentSubKey;
  currentSubKey=function(){return isGeneralManagerUser()?'generalManagerSub':gmBaseCurrentSubKey();};

  const gmBaseRenderAdmin=renderAdmin;
  renderAdmin=function(p,options={}){
    if(!isGeneralManagerUser())return gmBaseRenderAdmin(p,options);
    const next=normalizePage(p),content=$('#content'),previous=page,preserve=options.preserveScroll??next===previous,scroll=content?.scrollTop||0;
    if(next==='recentActivity')return gmBaseRenderAdmin('recentActivity',options);
    page=next;setActive(page);$('#adminTitle').textContent=tr('generalManagerTitle');$('#adminSub').textContent=tr('generalManagerSub');$('#calendarSub').textContent=tr('generalManagerSub');updateTopActions();updateNotificationBadge();
    if(page==='gmProjects')content.innerHTML=gmProjectsPageHTML();
    else if(page==='gmInventory')content.innerHTML=gmInventoryPageHTML();
    else content.innerHTML=gmDashboardHTML();
    persistViewState();configureNav();applyDateMinimums(content);if(preserve)requestAnimationFrame(()=>{content.scrollTop=scroll;});if(options.animate!==false&&!preserve)animateViewMount();
  };

  const gmBaseApplyLanguage=typeof applyLanguage==='function'?applyLanguage:null;
  if(gmBaseApplyLanguage){applyLanguage=function(){const result=gmBaseApplyLanguage.apply(this,arguments);requestAnimationFrame(()=>{gmInstallNav();if($('#gmProjectsBtn'))$('#gmProjectsBtn').textContent=tr('gmProjectsNav');if($('#gmInventoryBtn'))$('#gmInventoryBtn').textContent=tr('gmInventoryNav');if(me&&isGeneralManagerUser()&&!$('#systemPage').classList.contains('hide'))renderAdmin(page,{preserveScroll:true,animate:false});});return result;};}

  gmInstallNav();
})();

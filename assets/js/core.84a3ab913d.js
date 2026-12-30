/* cargoLinkSafariBackgroundDetection */
(function(){
  var ua=navigator.userAgent||'';
  var vendor=navigator.vendor||'';
  var isSafari=/Safari\//.test(ua)&&/Apple Computer/.test(vendor)&&!/Chrome\//.test(ua)&&!/Chromium\//.test(ua)&&!/CriOS\//.test(ua)&&!/Edg\//.test(ua)&&!/OPR\//.test(ua);
  if(isSafari)document.documentElement.classList.add('cargoSafari');
})();

;
/* cargoLinkVideoDemoDocumentPolicy */
/* Video demonstration copy only: attachment controls remain visible and usable.
   All non-document operational fields, role permissions, status transitions,
   inventory accounting and normal browser saves remain enforced. */
window.CL_VIDEO_DEMO_NO_DOCUMENTS = true;

;
/* CargoLink workspace */
/* Synchronous working copy for the existing CargoLink forms. Only this tab sees
   these values. The server supplies every collection after verifying the session. */
const cloudCache=(()=>{
 const rows=new Map(), contents=new Map(), refs=new Map(), uploaded=new Set();
 let changed=()=>{},version=0;
 function compact(value){
   if(typeof value!=='string'||!/^data:[\w.+/-]*;base64,/.test(value))return value;
   if(!refs.has(value)){
     const id='idb://asset-'+(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'));
     put(id,value,false);
   }
   return refs.get(value);
 }
 function put(ref,data,done=true){
   contents.set(ref,data);refs.set(data,ref);if(done)uploaded.add(ref);
 }
 const revive=(_,v)=>typeof v==='string'&&contents.has(v)?contents.get(v):v;
 const encode=x=>JSON.stringify(x,(_,v)=>compact(v));
 const store={
   getItem(k){return rows.get(k)??null},
   setItem(k,raw){
     let s=String(raw);
     if(s.includes('data:')&&s.includes(';base64,'))s=encode(JSON.parse(s));
     if(rows.get(k)===s)return;
     rows.set(k,s);++version;
     if(k==='clLang')try{window.localStorage.setItem('clV2Lang',s)}catch{}
     changed(k);
   },
   removeItem(k){if(rows.delete(k)){++version;changed(k)}},
   get version(){return version},
   get length(){return rows.size},
   key(i){return [...rows.keys()][i]??null}
 };
 try{rows.set('clLang',window.localStorage.getItem('clV2Lang')==='zh'?'zh':'en')}catch{}
 function install(data){
   ++version;
   for(const k of ['clConfirmedGoodsReceiptsV4','clLogisticsBookingLedgerV1','clPurchaseRequestJournalV1','clManufacturingCommitLedgerV1'])rows.delete(k);
   for(const [k,v] of Object.entries(data))rows.set(k,JSON.stringify(v));
 }
 return {store,revive,compact,encode,install,put,contents,uploaded,listen:fn=>changed=fn};
})();
const clStore=cloudCache.store;
window.cargoResolveAssetSync=x=>cloudCache.contents.get(x)||x;
window.cargoResolveAsset=async x=>window.cargoResolveAssetSync(x);
window.cargoLinkMigrateFilesToIndexedDB=async()=>{};
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
if('scrollRestoration' in history)history.scrollRestoration='manual';
const LANG_STORAGE_KEY='clLang';
const LOGISTICS_FOLDER_NAME='Logistics';
const PROCUREMENT_FOLDER_NAME='Procurement';
const loadJSON=(key,fallback)=>{try{const raw=clStore.getItem(key);return raw?JSON.parse(raw,cloudCache.revive):fallback}catch(error){return fallback}};
const normalizeLiveArray=value=>Array.isArray(value)?value:[];
const normalizeLiveObject=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
let users=normalizeLiveArray(loadJSON('clUsers',[]));
let reqs=normalizeLiveArray(loadJSON('clReqs',[]));
let jobs=normalizeLiveArray(loadJSON('cargoJobs',loadJSON('clJobs',[])));
let calItems=normalizeLiveArray(loadJSON('clCalendarItems',[]));
let manufacturingTasks=normalizeLiveArray(loadJSON('clManufacturingTasks',[]));
let procurementTasks=normalizeLiveArray(loadJSON('clProcurementTasks',[]));
let logisticsTasks=normalizeLiveArray(loadJSON('clLogisticsTasks',[]));
let salesProjectTasks=normalizeLiveArray(loadJSON('clSalesProjectTasks',[]));
let logisticsMilestoneNotifications=normalizeLiveArray(loadJSON('clLogisticsMilestoneNotifications',[]));
let clearedLogisticsMilestoneNotifications=normalizeLiveArray(loadJSON('clClearedLogisticsMilestoneNotifications',[]));
let taskWorkspaces=normalizeLiveObject(loadJSON('clTaskWorkspaces',{}));
let directChats=normalizeLiveObject(loadJSON('clDirectChats',{}));
let directChatReadState=normalizeLiveObject(loadJSON('clDirectChatReadState',{}));
let groupChats=normalizeLiveObject(loadJSON('clGroupChats',{}));
let groupChatReadState=normalizeLiveObject(loadJSON('clGroupChatReadState',{}));
let clearedDueSoonNotifications=normalizeLiveArray(loadJSON('clClearedDueSoonNotifications',[]));
let clearedConfirmedManufacturingNotifications=normalizeLiveArray(loadJSON('clClearedConfirmedManufacturingNotifications',[]));
let clearedAssignedManufacturingNotifications=normalizeLiveArray(loadJSON('clClearedAssignedManufacturingNotifications',[]));
let clearedPickupReadyNotifications=normalizeLiveArray(loadJSON('clClearedPickupReadyNotifications',[]));
let recentActivityLog=normalizeLiveArray(loadJSON('clRecentActivityLog',[]));
let pendingProjectReportTaskId='';
let activeDirectChatUser=null;
let directChatSearch='';
let currentBindClientTaskId=null;
let bindClientSearch='';
let bindClientPageSearch='';
let manageAssignmentSearch='';
let manageAssignmentsView='pending';
let ongoingProjectSearch='';
let completedProjectSearch='';
let ongoingTaskFilter='all';
let dashboardStageFilter='';
let projectSearchRefocus=false;
let projectSearchCursor=0;
let projectSearchPage='ongoing';
let groupMembersSearch='';
let salesPendingUploads=[];
let salesFormDraft=null;
let taskRoomDrafts={};
let suppressNextLiveSync=false;
let liveSyncPauseUntil=0;
let procurementSubmitInProgress=false;
let sessionState=null, sessionViewState=null;
let sessionTimeoutId=null;
let sessionCheckIntervalId=null;
const liveSyncId=`LIVE-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
let liveSyncChannel=null;
let liveSyncIntervalId=null;
let liveSyncSnapshot='';

const T={
  en:{
    system:'CargoLink',brandSlogan:'One Platform. Connected Operations.',company:'Jinxi Green Building Technology (Tianjin) Co., Ltd',desc:'Welcome to the cargo project management system.',createdByLabel:'Created by',creatorZixuan:'Wang Zixuan',creatorJavier:'Lim Junxi Javier',creatorAdam:'Adam Liew Jia Rong',creatorMiaoling:'Toh Miao Ling',
    staffTitle:'Staff Login',staffSub:'',clientTitle:'Client Login',clientSub:'',
    staffLoginBtn:'Staff Login',clientLoginBtn:'Client Login',userLabel:'Username',userPh:'Enter username',passLabel:'Password',passPh:'Enter password',login:'Login',createClientBtn:'Create Account',backToTasks:'Back to Tasks',footer:'© 2026 Cargo Link. All rights reserved.',error:'Invalid username or password.',
    adminTitle:'Admin Dashboard',adminSub:'Manage staff accounts, monitor projects and coordinate departments.',hrTitle:'HR Dashboard',hrSub:'Manage your office accounts and organisation chart.',salesTitle:'Sales Dashboard',salesSub:'Create projects, hand over work, and manage client links.',procurementTitle:'Procurement Dashboard',procurementSub:'View procurement projects and manage procurement work updates.',qualityTitle:'Quality Assurance Dashboard',qualitySub:'Monitor quality assurance and quality control updates.',manufacturingTitle:'Manufacturing Dashboard',manufacturingSub:'View manufacturing projects and update production progress.',logisticsTitle:'Logistics Dashboard',logisticsSub:'View logistics projects, upload shipping documents, and update cargo progress.',managerTitle:'Manager Dashboard',managerSub:'View project tasks assigned by Sales and complete them when done.',managerViewAll:'View all project tasks in your office.',staffViewOwn:'View your assigned project tasks.',clientDashTitle:'Goods Updates',clientDashSub:'View the latest updates for your goods only.',
    dashboard:'Dashboard',calendar:'Calendar View',requests:'Client Requests',accounts:'Account Management',procurementItems:'Procurement Items',procurementItemsSub:'View procurement items for your assigned projects.',noProcurementItems:'No procurement items available.',projectCreationTab:'Project Creation',tasksTab:'Tasks',ongoingTab:'Ongoing Tasks',completedTab:'Completed Tasks',ongoingTasks:'Ongoing Tasks',completedTasks:'Completed Tasks',manageAssignments:'Manage Assignments',yetToAssign:'Yet to Assign',alreadyAssigned:'Already Assigned',tasksAwaitingAssignment:'Tasks Awaiting Assignment',assignedTasks:'Already Assigned Tasks',yetToAssign:'Yet to Assign',alreadyAssigned:'Already Assigned',tasksAwaitingAssignment:'Tasks Awaiting Assignment',assignedTasks:'Already Assigned Tasks',assignTask:'Assign Task',editAssignees:'Edit Assignees',noAssignableUsers:'No assignable users available.',noOngoingManagerJobs:'No ongoing project jobs.',selectAtLeastOneStaff:'Please select at least one staff member.',managerTaskCreated:'Task assignment updated.',requiredWork:'Required to Work On',awaitingAllocation:'Awaiting Worker Allocation',allocatedWork:'Allocated Tasks',allOngoing:'All Ongoing',awaitingConfirmation:'Awaiting Confirmation',confirmedOrders:'Confirmed Orders',procurementItemsConfirmedSub:'Confirmed procured items, delivery dates and documents.',
    totalUsers:'Total Users',pendingReq:'Pending Requests',departments:'Departments',welcomeBack:'Welcome back',dueThisMonth:'Due This Month',goodMorning:'Good morning',goodAfternoon:'Good afternoon',goodEvening:'Good evening',heresWhatsHappening:'Here\'s what\'s happening across your operations today.',activeProjects:'Active Projects',pendingTasks:'Pending Tasks',inTransitCount:'In Transit',urgentItems:'Urgent Items',projectStatus:'Ongoing Project Status',recentActivity:'Recent Activity',recentActivitySub:'View all recent project and shipment activity.',viewAll:'View all',all:'All',backToDashboard:'Back to Dashboard',noRecentActivity:'No recent activity yet.',
    createStaff:'Create Staff Account',editStaff:'Edit Staff Account',create:'Create Account',saveChanges:'Save Changes',cancelEdit:'Cancel Edit',edit:'Edit',delete:'Delete',deleteTask:'Delete Task',newUser:'New Username',newPass:'New Password',office:'Office',dept:'Department',position:'Position',manager:'Manager',supervisor:'Supervisor',worker:'Worker',logout:'Logout',
    orgChart:'Organization Chart',systemAdmin:'System Admin',systemFullAccess:'System Full Access',accountManagement:'Account Management',taskOverview:'Task Overview',projectAllocation:'Project Allocation',procurementManager:'Procurement Management',qualityManager:'Quality Assurance & Quality Control',manufacturingManager:'Manufacturing Management',uploadDocuments:'Upload Documents',
    sgOffice:'Singapore',cnOffice:'China',sun:'SUN',mon:'MON',tue:'TUE',wed:'WED',thu:'THU',fri:'FRI',sat:'SAT',
    clientRequestTitle:'Request Client Account',clientRequestSub:'Submit details for Sales approval.',clientCompanyLabel:'Client Company',clientCompanyPh:'Enter company name',clientEmailLabel:'Client Email',clientEmailPh:'Enter client email',projectIdLabel:'Project ID',projectIdPh:'Enter project ID',clientUserLabel:'Username',clientUserPh:'Enter username',clientPassLabel:'Password',clientPassPh:'Enter password',requestBtn:'Submit Request',sent:'Request submitted.',
    confirmTitle:'Please Confirm',confirmYes:'Confirm',confirmNo:'Cancel',confirmKeyInfoSave:'Save changes to key information?',confirmKeyInfoCancel:'Discard current key information edits?',confirmDelete:'Are you sure you want to delete this account?',confirmEdit:'Confirm account changes?',confirmReject:'Reject this request?',confirmDeleteTask:'Delete this task?',confirmDeleteFile:'Delete this file?',confirmDeleteCalendar:'Delete this event?',confirmKeyInfoSave:'Save changes to key information?',confirmKeyInfoCancel:'Discard current key information edits?',
    resetPasswordTitle:'Reset Account Password',newPasswordOnly:'New Password',newPasswordPh:'Enter new password',resetPassword:'Reset Password',passwordReset:'Password reset.',
    addCalendarItem:'Add Event',editCalendarItem:'Edit Event',eventTitle:'Event Title',eventDate:'Event Date',eventTime:'Event Time',eventLocation:'Location',eventLocationPh:'Enter location',personInCharge:'Person In Charge',personPh:'Enter person in charge',whoInvolved:"Who's Involved",reminder:'Reminder',noReminder:'No Reminder',remind10:'10 minutes before',remind30:'30 minutes before',remind1d:'1 day before',remarks:'Remarks',remarksPh:'Enter remarks',saveItem:'Save Event',manageInvolvedPeople:'Add People Involved',searchInvolvedPh:'Search users',itemAdded:'Event added.',itemUpdated:'Event updated.',today:'Today',noEvents:'No events yet.',calendarItems:'Upcoming Events (Next 3 Days)',daySchedule:'Day Schedule',noDayEvents:'No events on this day.',allDay:'All Day',
    viewParticipants:'View Chat Participants',participantOffice:'Office',participantRole:'Role',participantRank:'Rank',privateMessage:'Private Message',editParticipants:'Edit Participants',editParticipantsSub:'Add or remove extra participants for this task.',participants:'Participants',coreParticipant:'Core Participant',extraParticipant:'Extra Participant',participantUpdated:'Participants updated.',selectAtLeastOneParticipant:'Select at least one participant.',participantAdded:'Participant added.',addParticipant:'Add Participant',selectManagers:'Select Manager(s)',noManagersToAdd:'No managers available to add.',
    accountChat:'Account Chat',accountChatSub:'Chat with other accounts in the system.',selectAccount:'Select Account',newGroupChat:'New Group Chat',selectGroupMembers:'Select Group Members',groupName:'Group Name',groupNamePh:'Enter group name',createGroupChat:'Create Group',groupInfo:'Group Info',manageGroupMembers:'Manage Members',groupMembers:'Members',addGroupMembers:'Add Members',groupAdmin:'Group Admin',removeFromGroup:'Remove',deleteGroup:'Delete Group',confirmDeleteGroup:'Delete this group chat?',groupChatCreated:'Group chat created.',groupMembersUpdated:'Group members updated.',noUsersToAdd:'No users available to add.',noConversationSelected:'Select an account or group to start chatting.',noMessages:'No messages yet.',typeDirectMessage:'Type your message...',sendMessage:'Send Message',searchUserPh:'Search by username, office, role',noOtherAccounts:'No other accounts available.',noMatchingAccounts:'No matching accounts found.',
    search:'Search',accountSearchPh:'Search username, office, department',projectSearchPh:'Search by project ID, title, deadline, office',noData:'No data available.',created:'Created successfully.',updated:'Updated successfully.',accountDuplicate:'Username already exists.',adminAccountRestricted:'Only Admin accounts can create or manage Admin accounts.',
    createProjectTask:'Create Project Task',projectTaskTitle:'Project Title',projectTaskTitlePh:'Enter project title',projectItems:'Project Items',itemName:'Item Name',itemNamePh:'Enter item name',quantity:'Quantity',quantityPh:'Enter quantity',tonnage:'Tonnage',tonnagePh:'Enter tonnage',itemDescription:'Item Description',itemDescriptionPh:'Enter item description',addMoreItem:'Add More Item',removeItem:'Remove Item',targetOffice:'Target Office',taskDeadline:'Deadline',taskDetails:'Details',taskDetailsPh:'Enter task details',uploadTaskFiles:'Upload Task Files',fileReadyInWorkspace:'Uploaded files will appear in the workspace after task creation.',fileExplorer:'File Explorer',sharedDrive:'Shared drive for this project',dragDropHint:'Drag files here to upload, or drag existing items between folders.',noFiles:'No files here.',newFolder:'New Folder',folderName:'Folder Name',folderNamePh:'Enter folder name',uploadFile:'Upload File',deleteFile:'Delete File',openFolder:'Open Folder',rootFolder:'Project Root',fileSearchPh:'Search files and folders',sortName:'Name',sortNewest:'Newest',sortType:'File Type',goBack:'Back',goForward:'Forward',goUp:'Up One Folder',homeFolder:'Project Root',expandAll:'Expand All',collapseAll:'Collapse All',folderContents:'Folder Contents',searchResults:'Search Results',clearSearch:'Clear Search',noMatchingFiles:'No matching files or folders.',itemsCount:'items',foldersLabel:'Folders',quickNewFolder:'New Folder',quickUpload:'Upload File',dropFilesHere:'Drop files here to upload',uploadedBy:'Uploaded by',
    noManagersAvailable:'No managers available for the selected office.',selectTargetOffice:'Please select at least one target office.',selectAtLeastOneManager:'Select at least one manager.',itemsRequired:'Add at least one item.',projectTaskCreated:'Project task created.',salesCreatedTasks:'Created Tasks',managerAssignedTasks:'Assigned Tasks',projectTaskBoard:'Project task board',openTask:'Open Task',confirmProject:'Confirm Project',projectConfirmed:'Project confirmed.',handedOverToProcurement:'Handed Over to Procurement',handedOverToManufacturing:'Handed Over to Manufacturing',handedOverToLogistics:'Handed Over to Logistics',createdBy:'Created By',createdAt:'Created At',assignedOffice:'Assigned Office',projectScope:'Project Scope',intercompanyWork:'Intercompany Work',localWork:'Local Work',
    goodsStatus:'Goods Status',messageSales:'Message Sales',noLinkedGoods:'No linked goods available.',
    clientAccountLink:'Bind Client Account',editClientBinding:'Edit Client Binding',selectClientAccount:'Select Client Account',searchClientPh:'Search client account',noApprovedClients:'No approved client accounts available.',noClientAccount:'No Client Account',selectClientAccountError:'Please select a client account.',clientBindSaved:'Client binding saved.',manageClientBinding:'Manage Client Binding',clientBindingPageSub:'Bind client accounts to project tasks.',currentClientBinding:'Current Client',companyDisplay:'Company',procurementStageDisplay:'Procurement',qualityCheckStageDisplay:'Quality Assurance & Quality Check',logisticsStageDisplay:'Logistics',customClearanceStageDisplay:'Custom Clearance',shippedDestinationStageDisplay:'Shipped to Destination',keyInformation:'Key Information',keyInformationSub:'View separated client, item, driver, and shipment details.',downloadPDF:'Download PDF',downloadReport:'Download Report',pdfDownloaded:'Report downloaded successfully.',pdfGenerationFailed:'Unable to generate the report.',generatedOn:'Generated On',projectSummary:'Project Summary',projectReport:'Project Report',projectDetails:'Project Details',procurementDetails:'Procurement Details',manufacturingDetails:'Manufacturing Details',logisticsDetails:'Logistics Details',assignmentDetails:'Task Assignments',projectUpdateLog:'Project Update Log',uploadedFiles:'Uploaded Files',procurementReceipt:'Procurement Receipt',currentStatus:'Current Status',department:'Department',assignee:'Assignee',documentName:'Document Name',uploadedBy:'Uploaded By',uploadedAt:'Uploaded At',noUpdateEntries:'No update log entries.',noUploadedFiles:'No uploaded files.',clientDetailsSection:'Client Details',itemDetailsSection:'Item Details',driverDetailsSection:'Driver Details',shipmentDetailsSection:'Shipment Details',clientCompanyInfo:'Client Company',clientNameInfo:'Client Name',itemInfo:'Item',driverInfo:'Driver',driverNumberInfo:'Driver Number',driverLicensePlateInfo:'Driver License Plate',vesselBookingInfo:'Vessel Booking Number',shippingCompanyInfo:'Shipping Company',destinationInfo:'Destination',etdInfo:'Estimated Time of Departure',etaInfo:'Estimated Date of Arrival',
    notificationCenter:'Notifications',clearAllNotifications:'Clear All',clearNotification:'Clear',noNotifications:'No notifications.',pendingRequestsNote:'pending requests',unreadChatsNote:'unread chats',pendingAssignmentNote:'tasks awaiting assignment',assignedToYouNote:'tasks assigned to you',confirmedInvolvementNote:'projects involving you',pickupReadyNotice:'Pickup update ready',pickupReadyMeta:'Pickup date',dueSoonNote:'tasks due soon',
    cargoUpdateHistory:'All Project Updates',cargoUpdateHistorySub:'View the full project update history.',currentCargoStage:'Current Cargo Stage',cargoUpdatedAt:'Updated At',viewAllUpdates:'View All Updates',noCargoUpdates:'No project updates yet.',inquiry:'Inquiry',manufacturingStage:'Manufacturing',bookingStage:'Vessel and Container Booking',readyPickup:'Ready for Pickup',inTransit:'In Transit',customsClearance:'Customs Clearance',deliveredStage:'Delivered',
    taskCommunication:'Task Communication',sharedVisible:'Messages are visible to all task participants.',searchWorkspacePh:'Search in messages',messagePlaceholder:'Type your message...',projectWorkspace:'Project Workspace',
    updateProcurementWork:'Update Procurement Order',updateProcurementWorkSub:'Enter the purchase order details and upload the procurement document.',orderId:'Order ID',orderIdPh:'Enter order ID',dateOfDelivery:'Date of Delivery',procurementOrderItems:'Items to Purchase',addProcurementItem:'Add Item',uploadProcurementDocument:'Upload Procurement Document',currentProcurementDocument:'Current Procurement Document',downloadProcurementDocument:'Download Procurement Document',saveProcurementUpdate:'Confirm Procurement Update',procurementUpdateSaved:'Procurement update confirmed and passed to Manufacturing.',procurementDocumentRequired:'Upload a procurement document before confirming the update.',procurementOrderUpdated:'Procurement order updated',estimatedProcurementDelivery:'Estimated Procurement Delivery',procurementItemsOnWay:'Procurement items are on the way',procurementEta:'ETA',confirmProcurementReceiptTitle:'Confirm Procurement Items Received',confirmProcurementReceiptSub:'Confirm that the procurement items have arrived before manufacturing progress can be updated.',confirmProcurementItemsReceived:'Confirm Items Received',procurementItemsReceivedMsg:'Items received. Manufacturing progress updates are now enabled.',procurementItemsReceivedUpdate:'Procurement items received',manufacturingWaitingForProcurement:'Manufacturing updates are locked until the procurement items are confirmed as received.',
    updateWork:'Update Work',updateWorkSub:'Update manufacturing progress for this project item.',selectItem:'Select Item',quantityDone:'Quantity Done',quantityDonePh:'Enter completed quantity',doneTonnage:'Completed Tonnage',tonnageDone:'Completed Tonnage',tonnageDonePh:'Enter completed tonnage',estimatedCompletionDate:'Estimated Completion Date',saveWorkUpdate:'Save Work',markCompleted:'Mark as Completed',workUpdated:'Work updated.',manufacturingCompleted:'Manufacturing completed.',projectManufacturingProgress:'Project Manufacturing Progress',progress:'Progress',
    updateLogisticsWork:'Update Logistics Work',updateLogisticsWorkSub:'Fill in booking information and upload the shipping order.',vesselName:'Vessel Name',vesselNamePh:'Enter vessel name',billOfLadingNumber:'Booking Number',billOfLadingNumberPh:'Enter booking number',proformaEtd:'Estimated Time of Departure',uploadShippingOrder:'Upload Shipping Order (SO)',currentShippingOrder:'Current Shipping Order',downloadShippingOrder:'Download Shipping Order',saveLogisticsUpdate:'Confirm Logistics Update',logisticsWorkUpdated:'Logistics update confirmed.',uploadShippingOrderRequired:'Shipping Order is required.',
    pickupDetailsTitle:'Ready for Pickup Update',pickupDetailsSub:'Confirm pickup arrangement details for this project.',driverDetails:'Driver Details',driverName:'Name of Driver',driverNamePh:'Enter driver name',licensePlateNumber:'License Plate Number',licensePlateNumberPh:'Enter license plate number',driverPhoneNumber:'Phone Number',driverPhoneNumberPh:'Enter phone number',pickupDate:'Date of Pick Up',containerNumber:'Container Number',containerNumberPh:'Enter container number',sealNumber:'Seal Number',sealNumberPh:'Enter seal number',addMoreDriver:'Add More Driver',removeDriver:'Remove Driver',confirmPickupUpdate:'Confirm Pickup Update',pickupWorkUpdated:'Pickup update confirmed.',
    pickupAwaitingManufacturingTitle:'Pickup Waiting for Manufacturing Confirmation',pickupAwaitingManufacturingSub:'Logistics has confirmed pickup details. Confirm once items are picked up.',confirmPickupByManufacturing:'Confirm Pick Up',pickupConfirmedByManufacturing:'Pickup confirmed. Project moved to In Transit.',
    customsClearanceTitle:'Customs Clearance Completed',customsClearanceSub:'Confirm that customs clearance is completed before proceeding to final delivery details.',confirmCustomsCompleted:'Customs Clearance Completed',customsCompletedMsg:'Customs clearance completed.',arrivalDetailsTitle:'Arrival Details Update',arrivalDetailsSub:'Upload the Bill of Lading and fill in the destination country and destination port before marking this project as delivered. Estimated arrival date is optional.',estimatedArrivalTime:'Estimated Arrival Date',destinationCountry:'Destination Country',destinationCountryPh:'Enter destination country',destinationPort:'Destination Port',destinationPortPh:'Enter destination port',uploadBillOfLading:'Upload Bill of Lading (B/L)',currentBillOfLading:'Current Bill of Lading',downloadBillOfLading:'Download Bill of Lading',confirmArrivalDetails:'Confirm Arrival Details',billOfLadingRequired:'Bill of Lading is required.',arrivalDetailsUpdated:'Arrival details confirmed. Project marked as delivered.',arrivalDetailsUpdateTitle:'Arrival details updated',
    projectCreatedUpdate:'Project created',projectConfirmedUpdate:'Project confirmed',manufacturingProgressUpdate:'Manufacturing progress update',manufacturingCompletedUpdate:'Project completed',logisticsWorkHistoryUpdate:'Logistics update',pickupDetailsUpdateTitle:'Pickup details updated',pickupConfirmedUpdateTitle:'Pick up confirmed',customsCompletedTitle:'Customs clearance completed',cargoStageChangedUpdate:'Cargo stage changed',updatedBy:'Updated By',autoEtaCalendarTitle:'Estimated Completion',autoProformaEtdCalendarTitle:'Estimated Time of Departure',autoPickupCalendarTitle:'Estimated Pick Up',logisticsCompletedNotice:'Project completed',logisticsMilestoneNotice:'Project progress update',estimatedCompletionNotice:'Estimated completion date',logisticsArrangeNow:'Logistics can start booking container and vessel.',logisticsCompletedMeta:'Project completed.',
    due:'Due',nextStep:'Next Step',approve:'Approve',reject:'Reject'
  },
  zh:{
    system:'CargoLink',brandSlogan:'一个平台，协同运营。',company:'津西绿建科技（天津）有限公司',desc:'欢迎使用货运项目管理系统。',createdByLabel:'制作成员',creatorZixuan:'王梓轩',creatorJavier:'林俊熙',creatorAdam:'刘家荣',creatorMiaoling:'卓妙玲',
    staffTitle:'员工登录',staffSub:'',clientTitle:'客户登录',clientSub:'',staffLoginBtn:'员工登录',clientLoginBtn:'客户登录',userLabel:'用户名',userPh:'请输入用户名',passLabel:'密码',passPh:'请输入密码',login:'登录',createClientBtn:'创建账号',backToTasks:'返回任务',footer:'© 2026 Cargo Link。保留所有权利。',error:'用户名或密码无效。',
    adminTitle:'管理员仪表板',adminSub:'管理员工账户、监督项目进度并协调各部门。',hrTitle:'人事仪表板',hrSub:'管理你所属办公室的账号和组织架构。',salesTitle:'销售仪表板',salesSub:'创建项目、移交工作并管理客户绑定。',procurementTitle:'采购仪表板',procurementSub:'查看采购项目并管理采购工作更新。',qualityTitle:'质量保证仪表板',qualitySub:'监控质量保证与质量检验更新。',manufacturingTitle:'生产仪表板',manufacturingSub:'查看生产项目并更新生产进度。',logisticsTitle:'物流仪表板',logisticsSub:'查看物流项目、上传运输文件并更新货物进度。',managerTitle:'经理仪表板',managerSub:'查看由销售分配的项目任务并完成相关工作。',managerViewAll:'查看你办公室的所有项目任务。',staffViewOwn:'查看分配给你的项目任务。',clientDashTitle:'货物更新',clientDashSub:'仅查看与你货物相关的最新更新。',
    dashboard:'仪表板',calendar:'日历视图',requests:'客户请求',accounts:'账号管理',procurementItems:'采购物料',procurementItemsSub:'查看你已分配项目的采购物料。',noProcurementItems:'暂无可采购物料。',projectCreationTab:'项目创建',tasksTab:'任务',ongoingTab:'进行中任务',completedTab:'已完成任务',ongoingTasks:'进行中任务',completedTasks:'已完成任务',manageAssignments:'管理分配',yetToAssign:'待分配',alreadyAssigned:'已分配',tasksAwaitingAssignment:'待分配任务',assignedTasks:'已分配任务',assignTask:'分配任务',editAssignees:'编辑分配对象',noAssignableUsers:'暂无可分配用户。',noOngoingManagerJobs:'暂无进行中的项目任务。',selectAtLeastOneStaff:'请选择至少一名员工。',managerTaskCreated:'任务分配已更新。',requiredWork:'需要处理的任务',awaitingAllocation:'等待分配员工',allocatedWork:'已分配任务',allOngoing:'全部进行中',awaitingConfirmation:'等待确认',confirmedOrders:'已确认订单',procurementItemsConfirmedSub:'查看已确认采购的物料、交货日期和文件。',
    totalUsers:'用户总数',pendingReq:'待处理请求',departments:'部门数量',welcomeBack:'欢迎回来',dueThisMonth:'本月到期',goodMorning:'早上好',goodAfternoon:'下午好',goodEvening:'晚上好',heresWhatsHappening:'以下是您今天运营情况的概览。',activeProjects:'进行中项目',pendingTasks:'待处理任务',inTransitCount:'运输中',urgentItems:'紧急项目',projectStatus:'进行中项目状态',recentActivity:'最近活动',recentActivitySub:'查看所有最近的项目与货运动态。',viewAll:'查看全部',all:'全部',backToDashboard:'返回仪表板',noRecentActivity:'暂无最近活动。',
    createStaff:'创建员工账号',editStaff:'编辑员工账号',create:'创建账号',saveChanges:'保存修改',cancelEdit:'取消编辑',edit:'编辑',delete:'删除',deleteTask:'删除任务',newUser:'新用户名',newPass:'新密码',office:'办公室',dept:'部门',position:'职位',manager:'经理',supervisor:'主管',worker:'员工',logout:'登出',
    orgChart:'组织架构图',systemAdmin:'系统管理员',systemFullAccess:'系统完全权限',accountManagement:'账号管理',taskOverview:'任务总览',projectAllocation:'项目分配',procurementManager:'采购管理',qualityManager:'质量保证与质量检验',manufacturingManager:'生产管理',uploadDocuments:'上传文件',
    sgOffice:'新加坡',cnOffice:'中国',sun:'周日',mon:'周一',tue:'周二',wed:'周三',thu:'周四',fri:'周五',sat:'周六',
    clientRequestTitle:'申请客户账号',clientRequestSub:'提交资料等待销售审批。',clientCompanyLabel:'客户公司',clientCompanyPh:'请输入公司名称',clientEmailLabel:'客户邮箱',clientEmailPh:'请输入客户邮箱',projectIdLabel:'项目编号',projectIdPh:'请输入项目编号',clientUserLabel:'用户名',clientUserPh:'请输入用户名',clientPassLabel:'密码',clientPassPh:'请输入密码',requestBtn:'提交申请',sent:'申请已提交。',
    confirmTitle:'请确认',confirmYes:'确认',confirmNo:'取消',confirmDelete:'确定删除此账号吗？',confirmEdit:'确认保存账号修改？',confirmReject:'确认拒绝此请求？',confirmDeleteTask:'删除此任务？',confirmDeleteFile:'删除此文件？',confirmDeleteCalendar:'删除此日历事件？',confirmKeyInfoSave:'确认保存关键信息修改？',confirmKeyInfoCancel:'确认放弃当前关键信息修改？',
    resetPasswordTitle:'重置账号密码',newPasswordOnly:'新密码',newPasswordPh:'请输入新密码',resetPassword:'重置密码',passwordReset:'密码已重置。',
    addCalendarItem:'添加事件',editCalendarItem:'编辑事件',eventTitle:'事件标题',eventDate:'事件日期',eventTime:'事件时间',eventLocation:'地点',eventLocationPh:'请输入地点',personInCharge:'负责人',personPh:'请输入负责人',whoInvolved:'涉及人员',reminder:'提醒',noReminder:'不提醒',remind10:'提前10分钟',remind30:'提前30分钟',remind1d:'提前1天',remarks:'备注',remarksPh:'请输入备注',saveItem:'保存事件',manageInvolvedPeople:'添加涉及人员',searchInvolvedPh:'搜索用户',itemAdded:'事件已添加。',itemUpdated:'事件已更新。',today:'今天',noEvents:'暂无事件。',calendarItems:'未来3天事件',daySchedule:'当日行程',noDayEvents:'当天没有事件。',allDay:'全天',
    viewParticipants:'查看聊天参与者',participantOffice:'办公室',participantRole:'角色',participantRank:'职级',privateMessage:'私聊',editParticipants:'编辑参与者',editParticipantsSub:'添加或移除该任务的额外参与者。',participants:'参与者',coreParticipant:'核心参与者',extraParticipant:'额外参与者',participantUpdated:'参与者已更新。',selectAtLeastOneParticipant:'请至少选择一名参与者。',participantAdded:'参与者已添加。',addParticipant:'添加参与者',selectManagers:'选择经理',noManagersToAdd:'没有可添加的经理。',
    accountChat:'账号聊天',accountChatSub:'与系统中的其他账号聊天。',selectAccount:'选择账号',newGroupChat:'新建群聊',selectGroupMembers:'选择群成员',groupName:'群名称',groupNamePh:'请输入群名称',createGroupChat:'创建群组',groupInfo:'群组信息',manageGroupMembers:'管理成员',groupMembers:'成员',addGroupMembers:'添加成员',groupAdmin:'群管理员',removeFromGroup:'移除',deleteGroup:'删除群聊',confirmDeleteGroup:'确定删除此群聊吗？',groupChatCreated:'群聊已创建。',groupMembersUpdated:'群成员已更新。',noUsersToAdd:'没有可添加的用户。',noConversationSelected:'请选择账号或群组开始聊天。',noMessages:'暂无消息。',typeDirectMessage:'请输入消息...',sendMessage:'发送消息',searchUserPh:'按用户名、办公室、角色搜索',noOtherAccounts:'没有其他可聊天账号。',noMatchingAccounts:'没有匹配结果。',
    search:'搜索',accountSearchPh:'搜索用户名、办公室、部门',projectSearchPh:'按项目编号、标题、截止日期、办公室搜索',noData:'暂无数据。',created:'创建成功。',updated:'更新成功。',accountDuplicate:'用户名已存在。',adminAccountRestricted:'只有管理员账号可以创建或管理管理员账号。',
    createProjectTask:'创建项目任务',projectTaskTitle:'项目标题',projectTaskTitlePh:'请输入项目标题',projectItems:'项目物料',itemName:'物料名称',itemNamePh:'请输入物料名称',quantity:'数量',quantityPh:'请输入数量',tonnage:'吨位',tonnagePh:'请输入吨位',itemDescription:'物料说明',itemDescriptionPh:'请输入物料说明',addMoreItem:'添加更多物料',removeItem:'移除物料',targetOffice:'目标办公室',taskDeadline:'截止日期',taskDetails:'详情',taskDetailsPh:'请输入任务详情',uploadTaskFiles:'上传任务文件',fileReadyInWorkspace:'上传的文件会在任务创建后显示在工作区中。',fileExplorer:'文件浏览器',sharedDrive:'该项目共享文件区',dragDropHint:'将本地文件拖到这里上传，或将现有项目拖到其他文件夹。',noFiles:'这里没有文件。',newFolder:'新建文件夹',folderName:'文件夹名称',folderNamePh:'请输入文件夹名称',uploadFile:'上传文件',deleteFile:'删除文件',openFolder:'打开文件夹',rootFolder:'项目根目录',fileSearchPh:'搜索文件和文件夹',sortName:'名称',sortNewest:'最新',sortType:'文件类型',goBack:'返回',goForward:'前进',goUp:'返回上一级',homeFolder:'项目根目录',expandAll:'全部展开',collapseAll:'全部收起',folderContents:'文件夹内容',searchResults:'搜索结果',clearSearch:'清除搜索',noMatchingFiles:'没有匹配的文件或文件夹。',itemsCount:'个项目',foldersLabel:'文件夹',quickNewFolder:'新建文件夹',quickUpload:'上传文件',dropFilesHere:'将文件拖到这里上传',uploadedBy:'上传者',
    noManagersAvailable:'所选办公室没有可用经理。',selectTargetOffice:'请至少选择一个目标办公室。',selectAtLeastOneManager:'请至少选择一名经理。',itemsRequired:'请至少添加一个物料。',projectTaskCreated:'项目任务已创建。',salesCreatedTasks:'已创建任务',managerAssignedTasks:'已分配任务',projectTaskBoard:'项目任务看板',openTask:'打开任务',confirmProject:'确认项目',projectConfirmed:'项目已确认。',handedOverToProcurement:'已移交采购部',handedOverToManufacturing:'已移交生产部',handedOverToLogistics:'已移交物流部',createdBy:'创建人',createdAt:'创建时间',assignedOffice:'分配办公室',projectScope:'项目范围',intercompanyWork:'跨办公室项目',localWork:'本地项目',
    goodsStatus:'货物状态',messageSales:'联系销售',noLinkedGoods:'暂无已绑定货物。',
    clientAccountLink:'绑定客户账号',editClientBinding:'编辑客户绑定',selectClientAccount:'选择客户账号',searchClientPh:'搜索客户账号',noApprovedClients:'暂无已批准客户账号。',noClientAccount:'不绑定客户账号',selectClientAccountError:'请选择客户账号。',clientBindSaved:'客户绑定已保存。',manageClientBinding:'管理客户绑定',clientBindingPageSub:'将客户账号绑定到项目任务。',currentClientBinding:'当前客户',companyDisplay:'公司名称',procurementStageDisplay:'采购',qualityCheckStageDisplay:'质量保证与质量检验',logisticsStageDisplay:'物流',customClearanceStageDisplay:'清关',shippedDestinationStageDisplay:'运往目的地',keyInformation:'关键信息',keyInformationSub:'查看已分开的客户、物料、司机与出货资料。',downloadPDF:'下载 PDF',downloadReport:'下载报告',pdfDownloaded:'报告已成功下载。',pdfGenerationFailed:'无法生成报告。',generatedOn:'生成日期',projectSummary:'项目摘要',projectReport:'项目报告',projectDetails:'项目详情',procurementDetails:'采购详情',manufacturingDetails:'生产详情',logisticsDetails:'物流详情',assignmentDetails:'任务分配',projectUpdateLog:'项目更新记录',uploadedFiles:'已上传文件',procurementReceipt:'采购收货确认',currentStatus:'当前状态',department:'部门',assignee:'负责人',documentName:'文件名称',uploadedBy:'上传者',uploadedAt:'上传时间',noUpdateEntries:'暂无项目更新记录。',noUploadedFiles:'暂无上传文件。',clientDetailsSection:'客户资料',itemDetailsSection:'物料资料',driverDetailsSection:'司机资料',shipmentDetailsSection:'出货资料',clientCompanyInfo:'客户公司',clientNameInfo:'客户名称',itemInfo:'物料',driverInfo:'司机',driverNumberInfo:'司机电话',driverLicensePlateInfo:'司机车牌',vesselBookingInfo:'订舱编号',shippingCompanyInfo:'船运公司',destinationInfo:'目的地',etdInfo:'预计离港时间',etaInfo:'预计到达日期',
    notificationCenter:'通知中心',clearAllNotifications:'全部清除',clearNotification:'清除',noNotifications:'暂无通知。',pendingRequestsNote:'个待处理请求',unreadChatsNote:'条未读聊天',pendingAssignmentNote:'个待分配任务',assignedToYouNote:'个已分配给你的任务',confirmedInvolvementNote:'个与你相关的项目',pickupReadyNotice:'提货更新已就绪',pickupReadyMeta:'提货日期',dueSoonNote:'个即将到期任务',
    cargoUpdateHistory:'所有项目更新',cargoUpdateHistorySub:'查看完整的项目更新记录。',currentCargoStage:'当前货物阶段',cargoUpdatedAt:'更新时间',viewAllUpdates:'查看所有更新',noCargoUpdates:'暂无项目更新。',inquiry:'询价',manufacturingStage:'生产中',bookingStage:'订舱与订柜',readyPickup:'准备提货',inTransit:'运输中',customsClearance:'清关',deliveredStage:'已送达',
    taskCommunication:'任务沟通',sharedVisible:'消息对该任务所有参与者可见。',searchWorkspacePh:'搜索消息',messagePlaceholder:'请输入消息...',projectWorkspace:'项目工作区',
    updateProcurementWork:'更新采购订单',updateProcurementWorkSub:'填写采购订单资料并上传采购文件。',orderId:'订单编号',orderIdPh:'请输入订单编号',dateOfDelivery:'交货日期',procurementOrderItems:'采购物料',addProcurementItem:'添加物料',uploadProcurementDocument:'上传采购文件',currentProcurementDocument:'当前采购文件',downloadProcurementDocument:'下载采购文件',saveProcurementUpdate:'确认采购更新',procurementUpdateSaved:'采购更新已确认并移交生产部。',procurementDocumentRequired:'确认采购更新前必须上传采购文件。',procurementOrderUpdated:'采购订单已更新',estimatedProcurementDelivery:'预计采购交货日期',procurementItemsOnWay:'采购物料正在运送中',procurementEta:'预计到达日期',confirmProcurementReceiptTitle:'确认收到采购物料',confirmProcurementReceiptSub:'生产进度更新前，请确认采购物料已经送达。',confirmProcurementItemsReceived:'确认已收到物料',procurementItemsReceivedMsg:'物料已收到，现在可以更新生产进度。',procurementItemsReceivedUpdate:'采购物料已收到',manufacturingWaitingForProcurement:'确认收到采购物料之前，生产进度更新将保持锁定。',
    updateWork:'更新工作',updateWorkSub:'更新该项目物料的生产进度。',selectItem:'选择物料',quantityDone:'已完成数量',quantityDonePh:'请输入完成数量',doneTonnage:'已完成吨位',tonnageDone:'已完成吨位',tonnageDonePh:'请输入完成吨位',estimatedCompletionDate:'预计完成日期',saveWorkUpdate:'保存工作',markCompleted:'标记为完成',workUpdated:'工作已更新。',manufacturingCompleted:'生产已完成。',projectManufacturingProgress:'项目生产进度',progress:'进度',
    updateLogisticsWork:'更新物流工作',updateLogisticsWorkSub:'填写订舱资料并上传订舱单（SO）。',vesselName:'船名',vesselNamePh:'请输入船名',billOfLadingNumber:'订舱编号',billOfLadingNumberPh:'请输入订舱编号',proformaEtd:'预计离港时间',uploadShippingOrder:'上传订舱单（SO）',currentShippingOrder:'当前订舱单（SO）',downloadShippingOrder:'下载订舱单（SO）',saveLogisticsUpdate:'确认物流更新',logisticsWorkUpdated:'物流更新已确认。',uploadShippingOrderRequired:'必须上传订舱单（SO）。',
    pickupDetailsTitle:'准备提货更新',pickupDetailsSub:'确认此项目的提货安排详情。',driverDetails:'司机信息',driverName:'司机姓名',driverNamePh:'请输入司机姓名',licensePlateNumber:'车牌号码',licensePlateNumberPh:'请输入车牌号码',driverPhoneNumber:'联系电话',driverPhoneNumberPh:'请输入联系电话',pickupDate:'提货日期',containerNumber:'集装箱号',containerNumberPh:'请输入集装箱号',sealNumber:'封条号',sealNumberPh:'请输入封条号',addMoreDriver:'添加更多司机',removeDriver:'移除司机',confirmPickupUpdate:'确认提货更新',pickupWorkUpdated:'提货更新已确认。',
    pickupAwaitingManufacturingTitle:'等待生产部门确认提货',pickupAwaitingManufacturingSub:'物流已确认提货详情，待物品提走后请确认。',confirmPickupByManufacturing:'确认提货',pickupConfirmedByManufacturing:'提货已确认，项目已转为运输中。',
    customsClearanceTitle:'清关完成',customsClearanceSub:'确认清关已完成后，再进入最终交付资料填写。',confirmCustomsCompleted:'清关完成',customsCompletedMsg:'清关已完成。',arrivalDetailsTitle:'到港资料更新',arrivalDetailsSub:'上传提单并填写目的地国家和目的港口后，才可将项目标记为已送达。预计到达日期可选填。',estimatedArrivalTime:'预计到达日期',destinationCountry:'目的地国家',destinationCountryPh:'请输入目的地国家',destinationPort:'目的港口',destinationPortPh:'请输入目的港口',uploadBillOfLading:'上传提单（B/L）',currentBillOfLading:'当前提单',downloadBillOfLading:'下载提单',confirmArrivalDetails:'确认到港资料',billOfLadingRequired:'必须上传提单。',arrivalDetailsUpdated:'到港资料已确认，项目已标记为已送达。',arrivalDetailsUpdateTitle:'到港资料已更新',
    projectCreatedUpdate:'项目已创建',projectConfirmedUpdate:'项目已确认',manufacturingProgressUpdate:'生产进度更新',manufacturingCompletedUpdate:'项目已完成',logisticsWorkHistoryUpdate:'物流更新',pickupDetailsUpdateTitle:'提货详情已更新',pickupConfirmedUpdateTitle:'提货已确认',customsCompletedTitle:'清关已完成',cargoStageChangedUpdate:'货物阶段已变更',updatedBy:'更新人',autoEtaCalendarTitle:'预计完成',autoProformaEtdCalendarTitle:'预计离港时间',autoPickupCalendarTitle:'预计提货',logisticsCompletedNotice:'项目已完成',logisticsMilestoneNotice:'项目进度更新',estimatedCompletionNotice:'预计完成日期',logisticsArrangeNow:'物流可开始安排订柜和订船。',logisticsCompletedMeta:'项目已完成。',
    due:'到期',nextStep:'下一步',approve:'批准',reject:'拒绝'
  }
};
let L=clStore.getItem(LANG_STORAGE_KEY)||'en';
let mode='staff',me=null,page='dash',orgOffice='🇸🇬 Singapore',calDate=new Date(),calEditIndex=null,editIndex=null,resetPwIndex=null,salesEditId=null,currentTaskRoomId=null,currentWorkspaceFolderId='root',currentTaskSearch='',dragWorkspaceItemId=null;
let currentCalendarInvolvedUsers=[];
let workspaceFileSearch='';
let workspaceSortMode='name';
let workspaceSearchRefocus=false;
let workspaceSearchCursor=0;
let workspaceNavHistory=['root'];
let workspaceNavIndex=0;
let workspaceNewFolderOpen=false;
const expandedWorkspaceFolders={root:true};
const offices=['🇸🇬 Singapore','🇨🇳 China'];
const depts=['Admin','HR','General Manager','Sales','Procurement','Quality Assurance','Manufacturing','Logistics'];
const admin={u:'Admin',office:'Global',dept:'Admin',role:'Admin',position:'Manager'};
const FALLBACK_TEXT={
  system:'CargoLink',company:'Jinxi Green Building Technology (Tianjin) Co., Ltd',desc:'Welcome to the cargo project management system.',
  staffLoginBtn:'Staff Login',clientLoginBtn:'Client Login',userLabel:'Username',userPh:'Enter username',passLabel:'Password',passPh:'Enter password',createClientBtn:'Create Account',backToTasks:'Back to Tasks',footer:'© 2026 Cargo Link. All rights reserved.',
  confirmTitle:'Please Confirm',confirmYes:'Confirm',confirmNo:'Cancel',
  staffTitle:'Staff Login',staffSub:'',
  clientTitle:'Client Login',clientSub:'',
  adminTitle:'Admin Dashboard',adminSub:'Manage staff accounts, monitor projects and coordinate departments.',
  hrTitle:'HR Dashboard',hrSub:'Manage your office accounts and organisation chart.',
  salesTitle:'Sales Dashboard',salesSub:'Create projects, hand over work, and manage client links.',
  procurementTitle:'Procurement Dashboard',procurementSub:'View procurement projects and manage procurement work updates.',
  qualityTitle:'Quality Assurance Dashboard',qualitySub:'Monitor quality assurance and quality control updates.',
  manufacturingTitle:'Manufacturing Dashboard',manufacturingSub:'View manufacturing projects and update production progress.',
  logisticsTitle:'Logistics Dashboard',logisticsSub:'View logistics projects, upload shipping documents, and update cargo progress.',
  managerTitle:'Manager Dashboard',managerSub:'View project tasks assigned by Sales and complete them when done.',
  clientDashTitle:'Goods Updates',clientDashSub:'View the latest updates for your goods only.',downloadPDF:'Download PDF',pdfDownloaded:'PDF downloaded successfully.',pdfGenerationFailed:'Unable to generate the PDF.',generatedOn:'Generated On',projectSummary:'Project Summary',
  dashboard:'Dashboard',calendar:'Calendar View',requests:'Client Requests',accounts:'Account Management',procurementItems:'Procurement Items',procurementItemsSub:'View procurement items for your assigned projects.',noProcurementItems:'No procurement items available.',
  ongoingTab:'Ongoing Tasks',completedTab:'Completed Tasks',ongoingTasks:'Ongoing Tasks',completedTasks:'Completed Tasks',manageAssignments:'Manage Assignments',
  createStaff:'Create Staff Account',editStaff:'Edit Staff Account',create:'Create Account',saveChanges:'Save Changes',
  cancelEdit:'Cancel Edit',newUser:'New Username',newPass:'New Password',office:'Office',dept:'Department',position:'Position',
  manager:'Manager',supervisor:'Supervisor',worker:'Worker',logout:'Logout',error:'Invalid username or password.',
  login:'Login',search:'Search',noData:'No data available.',today:'Today',noEvents:'No events yet.',orgChart:'Organization Chart',systemAdmin:'System Admin',systemFullAccess:'System Full Access',accountManagement:'Account Management',taskOverview:'Task Overview',projectAllocation:'Project Allocation',procurementManager:'Procurement Management',qualityManager:'Quality Assurance & Quality Control',manufacturingManager:'Manufacturing Management',uploadDocuments:'Upload Documents',projectStatus:'Ongoing Project Status',recentActivity:'Recent Activity',recentActivitySub:'View all recent project and shipment activity.',backToDashboard:'Back to Dashboard',tonnageDone:'Completed Tonnage'
};
const officeBase=value=>String(value||'').includes('China')?'CN':String(value||'').includes('Singapore')?'SG':String(value||'');
const pauseLiveSync=()=>{};

const nextMidnightTimestamp=()=>{const next=new Date();next.setHours(24,0,0,0);return next.getTime()};
function serializeAppState(){
  return {
    users:normalizeLiveArray(users),
    reqs:normalizeLiveArray(reqs),
    jobs:normalizeLiveArray(jobs),
    calItems:normalizeLiveArray(calItems),
    manufacturingTasks:normalizeLiveArray(manufacturingTasks),
    procurementTasks:normalizeLiveArray(procurementTasks),
    logisticsTasks:normalizeLiveArray(logisticsTasks),
    salesProjectTasks:normalizeLiveArray(salesProjectTasks),
    logisticsMilestoneNotifications:normalizeLiveArray(logisticsMilestoneNotifications),
    clearedLogisticsMilestoneNotifications:normalizeLiveArray(clearedLogisticsMilestoneNotifications),
    taskWorkspaces:normalizeLiveObject(taskWorkspaces),
    directChats:normalizeLiveObject(directChats),
    directChatReadState:normalizeLiveObject(directChatReadState),
    groupChats:normalizeLiveObject(groupChats),
    groupChatReadState:normalizeLiveObject(groupChatReadState),
    clearedDueSoonNotifications:normalizeLiveArray(clearedDueSoonNotifications),
    clearedConfirmedManufacturingNotifications:normalizeLiveArray(clearedConfirmedManufacturingNotifications),
    clearedAssignedManufacturingNotifications:normalizeLiveArray(clearedAssignedManufacturingNotifications),
    clearedPickupReadyNotifications:normalizeLiveArray(clearedPickupReadyNotifications),
    recentActivityLog:normalizeLiveArray(recentActivityLog)
  };
}
function applyAppState(state={}){
  users=normalizeLiveArray(state.users);
  reqs=normalizeLiveArray(state.reqs);
  jobs=normalizeLiveArray(state.jobs);
  calItems=normalizeLiveArray(state.calItems);
  manufacturingTasks=normalizeLiveArray(state.manufacturingTasks);
  procurementTasks=normalizeLiveArray(state.procurementTasks);
  logisticsTasks=normalizeLiveArray(state.logisticsTasks);
  salesProjectTasks=normalizeLiveArray(state.salesProjectTasks);
  logisticsMilestoneNotifications=normalizeLiveArray(state.logisticsMilestoneNotifications);
  clearedLogisticsMilestoneNotifications=normalizeLiveArray(state.clearedLogisticsMilestoneNotifications);
  taskWorkspaces=normalizeLiveObject(state.taskWorkspaces);
  directChats=normalizeLiveObject(state.directChats);
  directChatReadState=normalizeLiveObject(state.directChatReadState);
  groupChats=normalizeLiveObject(state.groupChats);
  groupChatReadState=normalizeLiveObject(state.groupChatReadState);
  clearedDueSoonNotifications=normalizeLiveArray(state.clearedDueSoonNotifications);
  clearedConfirmedManufacturingNotifications=normalizeLiveArray(state.clearedConfirmedManufacturingNotifications);
  clearedAssignedManufacturingNotifications=normalizeLiveArray(state.clearedAssignedManufacturingNotifications);
  clearedPickupReadyNotifications=normalizeLiveArray(state.clearedPickupReadyNotifications);
  recentActivityLog=normalizeLiveArray(state.recentActivityLog);
  trimRecentActivityLog();
}
function readPersistedState(){
  return {
    users:normalizeLiveArray(loadJSON('clUsers',[])),
    reqs:normalizeLiveArray(loadJSON('clReqs',[])),
    jobs:normalizeLiveArray(loadJSON('cargoJobs',loadJSON('clJobs',[]))),
    calItems:normalizeLiveArray(loadJSON('clCalendarItems',[])),
    manufacturingTasks:normalizeLiveArray(loadJSON('clManufacturingTasks',[])),
    procurementTasks:normalizeLiveArray(loadJSON('clProcurementTasks',[])),
    logisticsTasks:normalizeLiveArray(loadJSON('clLogisticsTasks',[])),
    salesProjectTasks:normalizeLiveArray(loadJSON('clSalesProjectTasks',[])),
    logisticsMilestoneNotifications:normalizeLiveArray(loadJSON('clLogisticsMilestoneNotifications',[])),
    clearedLogisticsMilestoneNotifications:normalizeLiveArray(loadJSON('clClearedLogisticsMilestoneNotifications',[])),
    taskWorkspaces:normalizeLiveObject(loadJSON('clTaskWorkspaces',{})),
    directChats:normalizeLiveObject(loadJSON('clDirectChats',{})),
    directChatReadState:normalizeLiveObject(loadJSON('clDirectChatReadState',{})),
    groupChats:normalizeLiveObject(loadJSON('clGroupChats',{})),
    groupChatReadState:normalizeLiveObject(loadJSON('clGroupChatReadState',{})),
    clearedDueSoonNotifications:normalizeLiveArray(loadJSON('clClearedDueSoonNotifications',[])),
    clearedConfirmedManufacturingNotifications:normalizeLiveArray(loadJSON('clClearedConfirmedManufacturingNotifications',[])),
    clearedAssignedManufacturingNotifications:normalizeLiveArray(loadJSON('clClearedAssignedManufacturingNotifications',[])),
    clearedPickupReadyNotifications:normalizeLiveArray(loadJSON('clClearedPickupReadyNotifications',[])),
    recentActivityLog:normalizeLiveArray(loadJSON('clRecentActivityLog',[]))
  };
}
function isStorageQuotaError(error){
  return !!error&&(error.name==='QuotaExceededError'||error.name==='NS_ERROR_DOM_QUOTA_REACHED'||error.code===22||error.code===1014);
}
function saveLocalState(){
  try{
    clStore.setItem('clUsers',JSON.stringify(users));
    clStore.setItem('clReqs',JSON.stringify(reqs));
    clStore.setItem('cargoJobs',JSON.stringify(jobs));
    clStore.setItem('clJobs',JSON.stringify(jobs));
    clStore.setItem('clCalendarItems',JSON.stringify(calItems));
    clStore.setItem('clManufacturingTasks',JSON.stringify(manufacturingTasks));
    clStore.setItem('clProcurementTasks',JSON.stringify(procurementTasks));
    clStore.setItem('clLogisticsTasks',JSON.stringify(logisticsTasks));
    clStore.setItem('clSalesProjectTasks',JSON.stringify(salesProjectTasks));
    clStore.setItem('clLogisticsMilestoneNotifications',JSON.stringify(logisticsMilestoneNotifications));
    clStore.setItem('clClearedLogisticsMilestoneNotifications',JSON.stringify(clearedLogisticsMilestoneNotifications));
    clStore.setItem('clTaskWorkspaces',JSON.stringify(taskWorkspaces));
    clStore.setItem('clDirectChats',JSON.stringify(directChats));
    clStore.setItem('clDirectChatReadState',JSON.stringify(directChatReadState));
    clStore.setItem('clGroupChats',JSON.stringify(groupChats));
    clStore.setItem('clGroupChatReadState',JSON.stringify(groupChatReadState));
    clStore.setItem('clClearedDueSoonNotifications',JSON.stringify(clearedDueSoonNotifications));
    clStore.setItem('clClearedConfirmedManufacturingNotifications',JSON.stringify(clearedConfirmedManufacturingNotifications));
    clStore.setItem('clClearedAssignedManufacturingNotifications',JSON.stringify(clearedAssignedManufacturingNotifications));
    clStore.setItem('clClearedPickupReadyNotifications',JSON.stringify(clearedPickupReadyNotifications));
    clStore.setItem('clRecentActivityLog',JSON.stringify(recentActivityLog));
    return {ok:true,error:null};
  }catch(error){
    console.error('CargoLink local save failed:',error);
    return {ok:false,error};
  }
}
function save(){
  const result=saveLocalState();
  if(!result.ok)return result;
  updateNotificationBadge();
  notifyLiveUpdate();
  return result;
}
/* Chat send transaction: always resolve the current thread, then persist only
   the relevant chat store. Never discard the composer on a failed write. */
function clCommitChatMessage(kind,key,message,editId=''){
  const storageKey=kind==='direct'?'clDirectChats':'clTaskWorkspaces';
  try{
    const raw=clStore.getItem(storageKey);
    const stored=raw?JSON.parse(raw):{};
    if(!stored||typeof stored!=='object'||Array.isArray(stored))throw new Error('Invalid chat storage');
    const workspace=kind==='project'?getTaskWorkspace(key):null;
    const live=kind==='direct'?(directChats[key]||[]):workspace.messages;
    const persisted=kind==='direct'?stored[key]:stored[key]?.messages;
    const merged=Array.isArray(persisted)?persisted.map(m=>({...m})):[];
    const identity=(m,i)=>m.id||JSON.stringify([i,m.sender,m.time,m.text]);
    const indices=new Map(merged.map((m,i)=>[identity(m,i),i]));
    (Array.isArray(live)?live:[]).forEach((m,i)=>{
      const id=identity(m,i);
      if(!indices.has(id)){indices.set(id,merged.length);merged.push({...m});}
      else{
        const j=indices.get(id), old=merged[j];
        merged[j]=Number(m.editedAt||0)>=Number(old.editedAt||0)?{...old,...m}:{...m,...old};
      }
    });
    if(editId){
      const i=merged.findIndex(m=>m.id===editId);
      if(i<0||merged[i].sender!==me?.u)throw new Error('Message no longer available');
      merged[i]={...merged[i],...message};
    }else{
      const now=Date.now();
      merged.push({...message,createdAt:message.createdAt||now,sentAt:now,deliveryState:'sent'});
    }
    if(kind==='direct')stored[key]=merged;
    else stored[key]={...(stored[key]||workspace),messages:merged};
    clStore.setItem(storageKey,JSON.stringify(stored));
    // Update the live thread only after the browser confirms the write.
    if(kind==='direct')directChats[key]=merged;
    else getTaskWorkspace(key).messages=merged;
    return true;
  }catch(error){
    console.error('CargoLink chat save failed:',error);
    showRequirementToast(L==='zh'?'消息未保存，请检查网络连接后重试。':'Message not saved. Please check your connection and try again.');
    return false;
  }
}
function clFinishChatSend(input,redraw,inputId){
  if(input)input.value='';
  // Do not let a failure in an unrelated UI refresh prevent a committed message
  // from being displayed. Other tabs are notified through the existing channel.
  try{notifyLiveUpdate();}catch(error){console.warn('CargoLink chat sync refresh:',error);}
  redraw();
  const next=document.getElementById(inputId);
  if(next)next.focus({preventScroll:true});
}
function loadLiveState(){
  return serializeAppState();
}
function currentLiveSnapshot(){
  return JSON.stringify(serializeAppState());
}
function armFilePickerSyncPause(duration=15000){
  suppressNextLiveSync=true;
  liveSyncPauseUntil=Math.max(liveSyncPauseUntil,Date.now()+duration);
}
function releaseFilePickerSyncPause(delay=1200){
  suppressNextLiveSync=false;
  liveSyncPauseUntil=Date.now()+Math.max(0,delay);
}
function isLiveSyncPaused(){
  return Date.now()<liveSyncPauseUntil;
}
function shouldSkipLiveSyncOnce(){
  if(isLiveSyncPaused())return true;
  if(!suppressNextLiveSync)return false;
  suppressNextLiveSync=false;
  return true;
}
function handleLiveSync(force=false){
  if(isLiveSyncPaused()&&!force)return;
  const nextState=readPersistedState();
  const nextSnapshot=JSON.stringify(nextState);
  if(nextSnapshot===liveSyncSnapshot)return;
  applyAppState(nextState);
  liveSyncSnapshot=nextSnapshot;
  const systemVisible=$('#systemPage')&&!$('#systemPage').classList.contains('hide');
  const overlayOpen=$('.modal.show');
  if(systemVisible||overlayOpen)refreshLiveUI();
}
function notifyLiveUpdate(){
  try{
    liveSyncChannel?.postMessage({type:'live-update',sourceId:liveSyncId,at:Date.now()});
  }catch(err){}
  handleLiveSync(true);
}
function initLiveSync(){
  liveSyncSnapshot=currentLiveSnapshot();
  if('BroadcastChannel' in window){
    liveSyncChannel=new BroadcastChannel('cargo-link-v2-live-sync');
    liveSyncChannel.onmessage=event=>{
      const data=event?.data||{};
      if(data.type!=='live-update'||data.sourceId===liveSyncId)return;
      handleLiveSync(false);
    };
  }
  if(liveSyncIntervalId)clearInterval(liveSyncIntervalId);
  let checkedVersion=-1;
  liveSyncIntervalId=window.setInterval(()=>{
    if(checkedVersion!==clStore.version&&$('#systemPage')&&!$('#systemPage').classList.contains('hide')&&!isLiveSyncPaused()){
      checkedVersion=clStore.version;handleLiveSync(false);
    }
  },500);
}
window.addEventListener('focus',()=>{
  if(shouldSkipLiveSyncOnce())return;
  handleLiveSync(false);
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){
    if(shouldSkipLiveSyncOnce())return;
    handleLiveSync(false);
  }
});
function scheduleSessionTimeout(){
  if(sessionTimeoutId){
    clearTimeout(sessionTimeoutId);
    sessionTimeoutId=null;
  }
  if(sessionCheckIntervalId){
    clearInterval(sessionCheckIntervalId);
    sessionCheckIntervalId=null;
  }
  if(sessionState?.expiresAt){
    const delay=Math.max(0,sessionState.expiresAt-Date.now());
    sessionTimeoutId=window.setTimeout(()=>logoutToLogin(),delay);
    sessionCheckIntervalId=window.setInterval(()=>enforceSessionValidity(),1000);
  }
}
function persistSession(user){
  sessionState={username:user.u,expiresAt:nextMidnightTimestamp(),loggedInAt:Date.now()};
  sessionStorage.setItem('clV2Session',JSON.stringify(sessionState));
  scheduleSessionTimeout();
}
function clearViewState(){
  sessionViewState=null;
  sessionStorage.removeItem('clV2SessionView');
}
function persistViewState(){
  if(!me)return;
  sessionViewState={page,currentTaskRoomId,currentBindClientTaskId,salesEditId};
  sessionStorage.setItem('clV2SessionView',JSON.stringify(sessionViewState));
  window.CargoPaths?.schedule();
}
function clearSession(){
  sessionState=null;
  sessionStorage.removeItem('clV2Session');
  clearViewState();
  if(sessionTimeoutId){
    clearTimeout(sessionTimeoutId);
    sessionTimeoutId=null;
  }
  if(sessionCheckIntervalId){
    clearInterval(sessionCheckIntervalId);
    sessionCheckIntervalId=null;
  }
}
function cargoLinkSessionRevoked(session){
  if(!session?.username)return false;
  try{
    const signal=JSON.parse(clStore.getItem('clV2LogoutSignal')||'null');
    return !!signal&&signal.username===session.username&&Number(signal.at||0)>=Number(session.loggedInAt||0);
  }catch(_error){return false;}
}
function enforceSessionValidity(){
  if(sessionState?.expiresAt&&Date.now()>=sessionState.expiresAt){logoutToLogin();return;}
  if(sessionState&&cargoLinkSessionRevoked(sessionState)){logoutToLogin(false);return;}
  syncCargoLinkTabTitle();
}
// Always use the complete application name in the browser tab, not the username alone.
function expectedCargoLinkTabTitle(){
  const username=String(me?.u||'').trim();
  const sessionUsername=String(sessionState?.username||'').trim();
  const systemPage=document.getElementById('systemPage');
  const signedIn=!!(username&&sessionUsername&&username===sessionUsername&&systemPage&&!systemPage.classList.contains('hide'));
  return signedIn?`CargoLink - ${username}`:'CargoLink';
}
function syncCargoLinkTabTitle(){
  const expected=expectedCargoLinkTabTitle();
  // Avoid rewriting an already-correct title, which needlessly triggers Safari repaints.
  if(document.title!==expected)document.title=expected;
  return expected;
}
function logoutToLogin(shareLogout=true){return CargoCloud.end(shareLogout!==false)}
function all(){return [admin,...users]}
function clientAccounts(){return users.filter(u=>u.role==='Client').sort((a,b)=>a.u.localeCompare(b.u))}
function linkableClientAccounts(){return clientAccounts()}
function captureSalesFormDraft(){
  const form=$('#salesTaskForm');
  if(!form||salesEditId)return;
  salesFormDraft={
    projectId:$('#salesProjectId')?.value||'',
    title:$('#salesTaskTitle')?.value||'',
    destinationCountry:$('#salesDestinationCountry')?.value||'',
    deadline:$('#salesTaskDeadline')?.value||'',
    details:$('#salesTaskDetails')?.value||'',
    items:collectSalesItems(true),
    targetOffices:selectedSalesOffices(),
    selectedManagers:[...$$('#salesManagerPicker input[type="checkbox"]:checked')].map(input=>input.value),
    clientAccount:$('input[name="salesClientAccountRadio"]:checked')?.value||''
  };
}
function clearSalesFormDraft(){salesFormDraft=null;salesPendingUploads=[];}
function defaultSalesItems(items){
  if(Array.isArray(items)&&items.length){
    return items.map(item=>({
      name:item.name||'',
      quantity:item.quantity||'',
      tonnage:item.tonnage||'',
      description:item.description||'',
      progress:clampProgress(item.progress||0)
    }));
  }
  return [{name:'',quantity:'',tonnage:'',description:'',progress:0}];
}
function renderSalesItemRows(items){
  return defaultSalesItems(items).map((item,idx)=>`<div class="itemRow salesItemRow" data-progress="${clampProgress(item.progress||0)}"><div class="itemRowGrid"><div class="group"><label>${tr('itemName')}</label><input class="salesItemName" data-p="itemNamePh" placeholder="${tr('itemNamePh')}" value="${escapeHtml(item.name||'')}" required></div><div class="group"><label>${tr('quantity')}</label><input class="salesItemQty" type="number" min="0" step="1" data-p="quantityPh" placeholder="${tr('quantityPh')}" value="${escapeHtml(item.quantity||'')}" required></div><div class="group"><label>${tr('tonnage')}</label><input class="salesItemTonnage" type="number" min="0" step="0.01" data-p="tonnagePh" placeholder="${tr('tonnagePh')}" value="${escapeHtml(item.tonnage||'')}" required></div><div class="group"><label>${tr('itemDescription')}</label><input class="salesItemDesc" data-p="itemDescriptionPh" placeholder="${tr('itemDescriptionPh')}" value="${escapeHtml(item.description||'')}"></div><div class="itemRowActions">${idx>0?`<button type="button" class="btn mini alt" onclick="removeSalesItemRow(${idx})">${tr('removeItem')}</button>`:''}</div></div></div>`).join('');
}
function collectSalesItems(includeIncomplete=false){
  return [...$$('.salesItemRow')].map(row=>({
    name:row.querySelector('.salesItemName')?.value.trim()||'',
    quantity:row.querySelector('.salesItemQty')?.value.trim()||'',
    tonnage:row.querySelector('.salesItemTonnage')?.value.trim()||'',
    description:row.querySelector('.salesItemDesc')?.value.trim()||'',
    progress:clampProgress(row.dataset.progress||0)
  })).filter(item=>includeIncomplete||(item.name&&item.quantity&&item.tonnage));
}
function addSalesItemRow(){
  const wrap=$('#salesItemsWrap');
  if(!wrap)return;
  const items=collectSalesItems(true);
  items.push({name:'',quantity:'',tonnage:'',description:''});
  wrap.innerHTML=renderSalesItemRows(items);
  captureSalesFormDraft();
}
function removeSalesItemRow(idx){
  const wrap=$('#salesItemsWrap');
  if(!wrap)return;
  const items=collectSalesItems(true);
  if(items.length<=1)return;
  items.splice(idx,1);
  wrap.innerHTML=renderSalesItemRows(items);
  captureSalesFormDraft();
}
function salesRootLabel(){
  return $('#salesProjectId')?.value.trim()||tr('rootFolder');
}
function renderSalesUploadList(){
  const list=$('#salesUploadList');
  const rootLabel=$('#salesRootLabel');
  const treeLabel=$('#salesRootTreeLabel');
  if(rootLabel)rootLabel.textContent=salesRootLabel();
  if(treeLabel)treeLabel.textContent=salesRootLabel();
  if(!list)return;
  const items=[...salesPendingUploads].sort((a,b)=>{const ar=a.itemType==='folder'?0:1;const br=b.itemType==='folder'?0:1;return ar-br||(a.name||'').localeCompare(b.name||'')});
  list.innerHTML=items.length?items.map(item=>`<div class="fileRow"><div class="fileRowMain"><div class="fileIcon">${item.itemType==='folder'?'📁':'📄'}</div><div class="fileInfo"><b>${escapeHtml(item.name||'')}</b><small>${item.itemType==='folder'?tr('newFolder'):escapeHtml(item.kind||'File')}</small></div></div><div class="fileActions"><button type="button" class="btn mini alt" onclick="removeSalesPendingItem('${item.id}')">${tr('deleteFile')}</button></div></div>`).join(''):`<div class="fileRow empty">${tr('noFiles')}</div>`;
}
function removeSalesPendingItem(id){
  salesPendingUploads=salesPendingUploads.filter(item=>item.id!==id);
  renderSalesUploadList();
}
function readFileAsDataUrl(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=reject;
    reader.readAsDataURL(file);
  });
}
async function saveSalesPendingUploads(groupId){
  const workspace=getTaskWorkspace(groupId);
  if(!salesPendingUploads.length)return;
  const uploads=salesPendingUploads.map((item,idx)=>({
    id:`${item.itemType==='folder'?'FOLDER':'FILE'}-${Date.now()}-${idx}`,
    name:item.name,
    itemType:item.itemType,
    parentId:'root',
    by:me.u,
    time:nowStamp(),
    kind:item.kind||'File',
    dataUrl:item.dataUrl||'',
    text:''
  }));
  workspace.files.push(...uploads);
  salesPendingUploads=[];
}
function groupedSalesTasksForCreator(){
  const source=isAdminUser()?salesProjectTasks:(isSalesUser()?salesProjectTasks.filter(t=>t.createdBy===me?.u):[]);
  const seen=new Set();
  return source.filter(t=>{
    const key=t.groupId||t.id;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function tr(k){
  const langTable=T[L]||{};
  if(langTable[k])return langTable[k];
  if(FALLBACK_TEXT[k])return FALLBACK_TEXT[k];
  const dataNode=document.querySelector(`[data-k="${k}"]`);
  if(dataNode?.textContent?.trim())return dataNode.textContent.trim();
  const placeholderNode=document.querySelector(`[data-p="${k}"]`);
  if(placeholderNode?.getAttribute('placeholder')?.trim())return placeholderNode.getAttribute('placeholder').trim();
  return k;
}
function explorerText(key){
  const copy={
    en:{projectFiles:'Project Files',currentFolder:'Current Folder',uploadFiles:'Upload Files',createFolder:'Create Folder',cancel:'Cancel',emptyTitle:'This folder is empty',emptySub:'Upload files or create a folder to get started.',folderList:'Folders',filesAndFolders:'Files and folders',searchAll:'Search all project files',dragHint:'Drop files here to upload them to the current folder.',open:'Open',download:'Download',noResults:'No matching files or folders.',uploaded:'file(s) uploaded.'},
    zh:{projectFiles:'项目文件',currentFolder:'当前文件夹',uploadFiles:'上传文件',createFolder:'创建文件夹',cancel:'取消',emptyTitle:'此文件夹为空',emptySub:'上传文件或创建文件夹即可开始。',folderList:'文件夹',filesAndFolders:'文件与文件夹',searchAll:'搜索所有项目文件',dragHint:'将文件拖放到此区域即可上传到当前文件夹。',open:'打开',download:'下载',noResults:'没有匹配的文件或文件夹。',uploaded:'个文件已上传。'}
  };
  return (copy[L]||copy.en)[key]||key;
}
function displayOffice(value=''){
  const s=String(value||'').trim();
  if(!s||s==='-')return '-';
  if(/singapore/i.test(s))return tr('sgOffice');
  if(/china/i.test(s))return tr('cnOffice');
  if(/global/i.test(s))return L==='zh'?'全球':'Global';
  if(/client/i.test(s))return L==='zh'?'客户':'Client';
  return s;
}
function displayOfficeList(value){
  if(Array.isArray(value))return value.map(displayOffice).join(' / ');
  return displayOffice(value);
}
function displayDept(value=''){
  const s=String(value||'').trim();
  if(!s||s==='-')return '-';
  const map={Admin:{en:'Admin',zh:'管理员'},HR:{en:'HR',zh:'人事部'},'General Manager':{en:'General Manager',zh:'总经理'},Logistics:{en:'Logistics',zh:'物流部'},Manufacturing:{en:'Manufacturing',zh:'生产部'},Sales:{en:'Sales',zh:'销售部'},Procurement:{en:'Procurement',zh:'采购部'},'Quality Assurance':{en:'Quality Assurance',zh:'质量保证部'},Client:{en:'Client',zh:'客户'},Staff:{en:'Staff',zh:'员工'}};
  const hit=map[s];
  return hit?(L==='zh'?hit.zh:hit.en):s;
}
function displayPosition(value=''){
  const s=String(value||'').trim();
  if(!s||s==='-')return '-';
  if(s==='Manager')return tr('manager');
  if(s==='Supervisor')return tr('supervisor');
  if(s==='Worker')return tr('worker');
  return s;
}
function displayUserMeta(user={}){
  return `${displayOffice(user.office||'-')} • ${displayDept(user.dept||user.role||'-')} • ${displayPosition(user.position||'-')}`;
}
function showMsg(el,txt){if(!el)return;el.textContent=txt;el.style.display='block';setTimeout(()=>el.style.display='none',2200)}
function showSuccessToast(txt){let toast=$('#appToast');if(!toast){toast=document.createElement('div');toast.id='appToast';toast.className='appToast';document.body.appendChild(toast)}toast.classList.remove('requirement');toast.textContent=txt;toast.classList.remove('show');requestAnimationFrame(()=>toast.classList.add('show'));clearTimeout(showSuccessToast.timer);showSuccessToast.timer=setTimeout(()=>toast.classList.remove('show'),3000)}
function showRequirementToast(txt){let toast=$('#appToast');if(!toast){toast=document.createElement('div');toast.id='appToast';toast.className='appToast';document.body.appendChild(toast)}toast.classList.add('requirement');toast.textContent=txt;toast.classList.remove('show');requestAnimationFrame(()=>toast.classList.add('show'));clearTimeout(showRequirementToast.timer);showRequirementToast.timer=setTimeout(()=>{toast.classList.remove('show');setTimeout(()=>toast.classList.remove('requirement'),240)},3400)}
function roleOf(d){return d==='HR'?'HR':d==='Sales'?'Sales':'Staff'}
function nowStamp(){return new Date().toLocaleString('en-SG',{hour12:false})}
function shortDate(v){return v?String(v).slice(0,10):''}
function localTodayISO(){
  const today=new Date();
  const year=today.getFullYear();
  const month=String(today.getMonth()+1).padStart(2,'0');
  const day=String(today.getDate()).padStart(2,'0');
  return `${year}-${month}-${day}`;
}
function isDateField(input){
  return !!input&&!input.classList?.contains('dateNativePicker')&&(input.dataset?.dateInput==='1'||input.type==='date');
}
function datePickerTitle(){
  return L==='zh'?'打开日历选择日期':'Open calendar date picker';
}
function syncDateNativePicker(input){
  const native=input?.closest?.('.dateHybridWrap')?.querySelector?.('.dateNativePicker');
  if(!native)return;
  native.min=input.dataset.minDate||localTodayISO();
  const normalized=normalizeTypedDateValue(input.value);
  native.value=isRealIsoDate(normalized)?normalized:'';
}
function ensureDatePickerControl(input){
  if(!input||input.dataset.dateHybridReady==='1')return;
  const parent=input.parentNode;
  if(!parent)return;
  input.dataset.dateHybridReady='1';
  const wrapper=document.createElement('span');
  wrapper.className='dateHybridWrap';
  parent.insertBefore(wrapper,input);
  wrapper.appendChild(input);

  const pickerButton=document.createElement('button');
  pickerButton.type='button';
  pickerButton.className='datePickerBtn';
  pickerButton.textContent='📅';
  pickerButton.title=datePickerTitle();
  pickerButton.setAttribute('aria-hidden','true');
  pickerButton.tabIndex=-1;

  const nativePicker=document.createElement('input');
  nativePicker.type='date';
  nativePicker.className='dateNativePicker';
  nativePicker.min=input.dataset.minDate||localTodayISO();
  nativePicker.title=datePickerTitle();
  nativePicker.setAttribute('aria-label',datePickerTitle());

  const prepareNativePicker=()=>{
    const normalized=normalizeTypedDateValue(input.value);
    nativePicker.min=input.dataset.minDate||localTodayISO();
    nativePicker.value=isRealIsoDate(normalized)?normalized:'';
  };
  nativePicker.addEventListener('pointerdown',prepareNativePicker);
  nativePicker.addEventListener('click',()=>{
    prepareNativePicker();
    try{
      if(typeof nativePicker.showPicker==='function')nativePicker.showPicker();
    }catch(error){}
  });
  nativePicker.addEventListener('change',()=>{
    if(!nativePicker.value)return;
    input.value=nativePicker.value;
    validateDateInput(input,true);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    input.focus();
  });
  pickerButton.addEventListener('click',()=>{
    prepareNativePicker();
    try{
      if(typeof nativePicker.showPicker==='function')nativePicker.showPicker();
      else nativePicker.click();
    }catch(error){
      nativePicker.click();
    }
  });

  wrapper.appendChild(pickerButton);
  wrapper.appendChild(nativePicker);
  syncDateNativePicker(input);
}
function prepareTypedDateInput(input){
  if(!input||!isDateField(input))return;
  const currentValue=input.value||'';
  if(input.type==='date'){
    try{input.type='text'}catch(error){}
  }
  input.dataset.dateInput='1';
  input.dataset.minDate=localTodayISO();
  input.inputMode='numeric';
  input.autocomplete='off';
  input.maxLength=10;
  if(!input.placeholder)input.placeholder='YYYY-MM-DD';
  input.setAttribute('aria-label',input.getAttribute('aria-label')||'Date in YYYY-MM-DD format');
  if(currentValue&&!input.value)input.value=currentValue;
  ensureDatePickerControl(input);
  syncDateNativePicker(input);
}
function normalizeTypedDateValue(value=''){
  const clean=String(value||'').trim();
  if(/^\d{8}$/.test(clean))return `${clean.slice(0,4)}-${clean.slice(4,6)}-${clean.slice(6,8)}`;
  return clean;
}
function isRealIsoDate(value=''){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const [year,month,day]=value.split('-').map(Number);
  const date=new Date(year,month-1,day);
  return date.getFullYear()===year&&date.getMonth()===month-1&&date.getDate()===day;
}
function validateDateInput(input,strict=false){
  if(!input||!isDateField(input))return true;
  prepareTypedDateInput(input);
  const normalized=normalizeTypedDateValue(input.value);
  if(normalized!==input.value&&(/^\d{8}$/.test(input.value.trim())||strict))input.value=normalized;
  const value=input.value.trim();
  if(!value){
    input.setCustomValidity('');
    syncDateNativePicker(input);
    return true;
  }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!isRealIsoDate(value)){
    input.setCustomValidity(strict?(L==='zh'?'请输入 YYYY-MM-DD 格式的有效日期。':'Enter a valid date in YYYY-MM-DD format.'):'');
    syncDateNativePicker(input);
    return !strict;
  }
  const minimum=input.dataset.minDate||localTodayISO();
  const isPast=value<minimum;
  input.setCustomValidity(isPast?(L==='zh'?'日期不能早于今天。':'Date cannot be earlier than today.'):'');
  syncDateNativePicker(input);
  return !isPast;
}
function applyDateMinimums(root=document){
  const inputs=[];
  if(root?.matches?.('input[type="date"],input[data-date-input="1"]')&&!root.classList?.contains('dateNativePicker'))inputs.push(root);
  root?.querySelectorAll?.('input[type="date"],input[data-date-input="1"]').forEach(input=>{
    if(!input.classList.contains('dateNativePicker'))inputs.push(input);
  });
  [...new Set(inputs)].forEach(input=>{prepareTypedDateInput(input);validateDateInput(input,false)});
}
function validateDateFields(root=document){
  const inputs=[];
  if(root?.matches?.('input[type="date"],input[data-date-input="1"]')&&!root.classList?.contains('dateNativePicker'))inputs.push(root);
  root?.querySelectorAll?.('input[type="date"],input[data-date-input="1"]').forEach(input=>{
    if(!input.classList.contains('dateNativePicker'))inputs.push(input);
  });
  const invalidInput=[...new Set(inputs)].find(input=>!validateDateInput(input,true));
  if(invalidInput){
    invalidInput.focus();
    invalidInput.reportValidity?.();
    return false;
  }
  return true;
}
document.addEventListener('focusin',event=>{
  if(isDateField(event.target))prepareTypedDateInput(event.target);
});
document.addEventListener('input',event=>{
  if(!isDateField(event.target))return;
  event.target.value=event.target.value.replace(/[^0-9-]/g,'').slice(0,10);
  validateDateInput(event.target,false);
});
document.addEventListener('change',event=>{
  if(isDateField(event.target))validateDateInput(event.target,true);
});
document.addEventListener('focusout',event=>{
  if(!isDateField(event.target))return;
  event.target.value=normalizeTypedDateValue(event.target.value);
  validateDateInput(event.target,true);
});
document.addEventListener('submit',event=>{
  if(!validateDateFields(event.target)){
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
const dateFieldObserver=new MutationObserver(mutations=>{
  mutations.forEach(mutation=>mutation.addedNodes.forEach(node=>{
    if(node.nodeType===1)applyDateMinimums(node);
  }));
});
dateFieldObserver.observe(document.body,{childList:true,subtree:true});
applyDateMinimums();
function isAdminUser(){return me?.u==='Admin'||me?.dept==='Admin'}
function isHRUser(){return me?.role==='HR'}
function isSalesUser(){return me?.dept==='Sales'}
function isProcurementUser(){return me?.dept==='Procurement'}
function isQualityUser(){return me?.dept==='Quality Assurance'}
function isManufacturingUser(){return me?.dept==='Manufacturing'}
function isLogisticsUser(){return me?.dept==='Logistics'}
function isGeneralManagerUser(){return me?.dept==='General Manager'}
/* GM projects are limited to the GM's own office, including shared projects assigned there.
   Prefer the representative project row for that office before deduplicating by group. */
function clOfficeKey(value){
  const text=String(value||'').trim().toLowerCase();
  if(!text)return '';
  if(text==='sg'||text.includes('singapore')||text.includes('新加坡'))return 'SG';
  if(text==='cn'||text.includes('china')||text.includes('tianjin')||text.includes('中国')||text.includes('天津'))return 'CN';
  return String(typeof officeBase==='function'?officeBase(value):value).trim().toUpperCase();
}
function clGmProjectInOffice(task,office=me?.office){
  if(!task)return false;
  const mine=clOfficeKey(office);
  if(!mine)return false;
  const assigned=[task.assignedOffice,task.office].filter(Boolean);
  const targets=Array.isArray(task.targetOffices)?task.targetOffices:[];
  return [...assigned,...targets].some(value=>clOfficeKey(value)===mine);
}
function clGmOfficeProjectRows(rows=salesProjectTasks,office=me?.office){
  const mine=clOfficeKey(office),seen=new Set(),result=[];
  if(!mine)return result;
  const source=Array.isArray(rows)?rows:[];
  // Prefer rows explicitly belonging to the GM's office for multi-office project groups.
  const direct=source.filter(t=>[t.assignedOffice,t.office].some(v=>clOfficeKey(v)===mine));
  const shared=source.filter(t=>clGmProjectInOffice(t,office));
  for(const task of [...direct,...shared]){
    const key=String(task.groupId||task.id||'');
    if(!key||seen.has(key))continue;
    seen.add(key);result.push(task);
  }
  return result;
}

function isClientUser(){return me?.role==='Client'}
function isFullAccessUser(){return isAdminUser()||isGeneralManagerUser()}
function isManagerUser(){return !isFullAccessUser()&&!isHRUser()&&(me?.position||'')==='Manager'}
function isManufacturingManager(){return isManufacturingUser()&&(me?.position||'Worker')==='Manager'}
function isProcurementManager(){return isProcurementUser()&&(me?.position||'Worker')==='Manager'}
function isLogisticsManager(){return isLogisticsUser()&&(me?.position||'Worker')==='Manager'}
function isDepartmentAssignmentManager(){return isManufacturingManager()||isProcurementManager()||isLogisticsManager()}
function sameOffice(u){return officeBase(u.office)===officeBase(me?.office)}
function scopedUsers(){return isHRUser()?users.filter(sameOffice):users}
function calendarOwner(){return me?.u||'Admin'}
function systemJobs(){return Array.isArray(jobs)?jobs:[]}
function canSeeJob(j){let owner=calendarOwner();return j.owner===owner||j.by===owner||j.assignedTo===owner||j.clientAccount===owner||(!j.owner&&!j.by&&!j.assignedTo&&!j.clientAccount&&owner==='Admin')}
function availableCalendarInvolvedUsers(){
  return all().filter(u=>u.role!=='Client'&&u.u!==calendarOwner()).sort((a,b)=>`${a.office||''} ${a.dept||a.role||''} ${a.u}`.localeCompare(`${b.office||''} ${b.dept||b.role||''} ${b.u}`));
}
function renderCalendarInvolvedSummary(){
  const wrap=$('#calInvolvedSummary');
  if(!wrap)return;
  wrap.innerHTML=currentCalendarInvolvedUsers.length?currentCalendarInvolvedUsers.map(name=>`<span>${escapeHtml(name)}</span>`).join(''):`<span class="muted">${tr('noData')}</span>`;
}
function renderCalInvolvedPicker(selected=[],query=''){
  const wrap=$('#calInvolvedList');
  if(!wrap)return;
  const picked=new Set(Array.isArray(selected)?selected:[]);
  const q=String(query||'').trim().toLowerCase();
  const candidates=availableCalendarInvolvedUsers().filter(user=>`${user.u} ${user.office||''} ${user.dept||user.role||''} ${user.position||''}`.toLowerCase().includes(q));
  wrap.innerHTML=candidates.length?candidates.map(user=>`<label class="managerOption"><input type="checkbox" value="${user.u}" ${picked.has(user.u)?'checked':''}><span><b>${escapeHtml(user.u)}</b><small>${escapeHtml(displayUserMeta(user))}</small></span></label>`).join(''):`<p class="muted">${tr('noMatchingAccounts')}</p>`;
}
function selectedCalInvolvedUsers(){
  return [...currentCalendarInvolvedUsers];
}
function openCalInvolvedModal(){
  calInvolvedSearch='';
  const input=$('#calInvolvedSearchInput');
  if(input)input.value='';
  renderCalInvolvedPicker(currentCalendarInvolvedUsers,calInvolvedSearch);
  $('#calInvolvedModal')?.classList.add('show');
  if(input){setTimeout(()=>input.focus(),0);}
}
function closeCalInvolvedModal(){
  $('#calInvolvedModal')?.classList.remove('show');
}
function saveCalInvolvedSelection(){
  currentCalendarInvolvedUsers=[...$$('#calInvolvedList input:checked')].map(input=>input.value);
  renderCalendarInvolvedSummary();
  closeCalInvolvedModal();
}
function calendarEventInvolvedText(event={}){
  const names=Array.isArray(event.involvedUsers)?event.involvedUsers.filter(Boolean):[];
  return names.length?`${tr('whoInvolved')}: ${names.join(' / ')}`:'';
}
function departmentProjectUsers(task){
  if(!task?.projectConfirmed||!task?.assignedDept||!task?.assignedOffice)return [];
  const departmentUsers=users.filter(u=>u.role!=='Client'&&u.dept===task.assignedDept&&officeBase(u.office)===officeBase(task.assignedOffice));
  const groupKey=task.groupId||task.id;
  const source=task.assignedDept==='Procurement'?procurementTasks:task.assignedDept==='Logistics'?logisticsTasks:task.assignedDept==='Manufacturing'?manufacturingTasks:[];
  const allocatedNames=source
    .filter(entry=>{
      const linkedGroup=entry.linkedSalesGroupId||entry.linkedSalesTaskId;
      return linkedGroup===groupKey||entry.linkedSalesTaskId===task.id;
    })
    .map(entry=>entry.assignedTo)
    .filter(Boolean);
  const allowedNames=new Set([task.assignedTo,...allocatedNames].filter(Boolean));
  return departmentUsers.filter(user=>allowedNames.has(user.u)).map(user=>user.u);
}
function workTypeLabel(task){return task.scope==='intercompany'?tr('intercompanyWork'):tr('localWork')}
function canAccessSalesTask(task){
  if(!task)return false;
  if(isFullAccessUser())return true;
  const workspace=getTaskWorkspace(task.groupId);
  const extraParticipants=Array.isArray(workspace.extraParticipants)?workspace.extraParticipants:[];
  if(isClientUser())return task.clientAccount===me?.u;
  if(isSalesUser())return task.createdBy===me.u;
  if(!task.projectConfirmed)return false;
  if(extraParticipants.includes(me?.u))return true;
  if(departmentProjectUsers(task).includes(me?.u))return true;
  if(isManagerUser())return task.assignedTo===me.u;
  return false;
}
function userHandlesProjectTask(task,owner=calendarOwner()){
  if(!task||!owner)return false;
  if(isFullAccessUser())return true;
  const ownerRecord=getUserRecord(owner);
  if(!task.projectConfirmed&&ownerRecord?.dept==='Logistics')return false;
  const groupKey=task.groupId||task.id;
  if(task.createdBy===owner||task.assignedTo===owner)return true;
  if(departmentProjectUsers(task).includes(owner))return true;
  const workspace=getTaskWorkspace(groupKey);
  if((workspace.extraParticipants||[]).includes(owner))return true;
  const hasManufacturingLink=manufacturingTasks.some(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)===groupKey&&(t.assignedTo===owner||t.createdBy===owner));
  if(hasManufacturingLink)return true;
  const hasProcurementLink=procurementTasks.some(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)===groupKey&&(t.assignedTo===owner||t.createdBy===owner));
  if(hasProcurementLink)return true;
  const hasLogisticsLink=logisticsTasks.some(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)===groupKey&&(t.assignedTo===owner||t.createdBy===owner));
  if(hasLogisticsLink)return true;
  return false;
}
function groupTasks(groupId){return salesProjectTasks.filter(t=>t.groupId===groupId)}
function ensureWorkspaceFolder(workspace,name,parentId='root'){
  const existing=workspace.files.find(item=>item.itemType==='folder'&&(item.parentId||'root')===parentId&&item.name===name);
  if(existing)return existing;
  const folder={id:`FOLDER-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name,itemType:'folder',parentId,by:'System',time:nowStamp()};
  workspace.files.push(folder);
  return folder;
}
function ensureDefaultWorkspaceFolders(workspace){
  ensureWorkspaceFolder(workspace,PROCUREMENT_FOLDER_NAME);
  ensureWorkspaceFolder(workspace,LOGISTICS_FOLDER_NAME);
}
function getTaskWorkspace(groupId){
  if(!taskWorkspaces[groupId])taskWorkspaces[groupId]={messages:[],files:[],cargoUpdates:[]};
  if(!Array.isArray(taskWorkspaces[groupId].messages))taskWorkspaces[groupId].messages=[];
  if(!Array.isArray(taskWorkspaces[groupId].files))taskWorkspaces[groupId].files=[];
  if(!Array.isArray(taskWorkspaces[groupId].cargoUpdates))taskWorkspaces[groupId].cargoUpdates=[];
  ensureDefaultWorkspaceFolders(taskWorkspaces[groupId]);
  return taskWorkspaces[groupId];
}
function cargoUpdateStore(groupId){
  return getTaskWorkspace(groupId).cargoUpdates;
}
function addCargoUpdate(task,entry={}){
  if(!task)return;
  const groupKey=task.groupId||task.id;
  const activityEntry={
    id:`CUP-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    type:entry.type||'stageChanged',
    time:entry.time||nowStamp(),
    by:entry.by||me?.u||task.createdBy||'System',
    stage:entry.stage||taskCargoStatus(task),
    itemName:entry.itemName||'',
    quantityDone:entry.quantityDone||'',
    tonnageDone:entry.tonnageDone||'',
    eta:entry.eta||'',
    vesselName:entry.vesselName||'',
    bookingNumber:entry.bookingNumber||'',
    proformaEtd:entry.proformaEtd||'',
    shippingOrderName:entry.shippingOrderName||'',
    orderId:entry.orderId||'',
    deliveryDate:entry.deliveryDate||'',
    procurementItems:Array.isArray(entry.procurementItems)?entry.procurementItems.map(item=>({name:item?.name||'',quantity:item?.quantity||''})):[],
    procurementDocumentName:entry.procurementDocumentName||'',
    billOfLadingName:entry.billOfLadingName||'',
    destinationCountry:entry.destinationCountry||'',
    destinationPort:entry.destinationPort||'',
    fromStage:entry.fromStage||'',
    toStage:entry.toStage||'',
    driverName:entry.driverName||'',
    licensePlateNumber:entry.licensePlateNumber||'',
    driverPhoneNumber:entry.driverPhoneNumber||'',
    drivers:Array.isArray(entry.drivers)?entry.drivers.map(driver=>({driverName:driver?.driverName||'',licensePlateNumber:driver?.licensePlateNumber||'',driverPhoneNumber:driver?.driverPhoneNumber||'',containerNumber:driver?.containerNumber||'',sealNumber:driver?.sealNumber||''})):[],
    pickupDate:entry.pickupDate||'',
    containerNumber:entry.containerNumber||'',
    sealNumber:entry.sealNumber||''
  };
  cargoUpdateStore(groupKey).push(activityEntry);
  recordRecentActivity(task,activityEntry);
}
function cargoUpdateEntries(task){
  if(!task)return [];
  return cargoUpdateStore(task.groupId||task.id).slice().sort((a,b)=>String(b.time||'').localeCompare(String(a.time||'')));
}
function cargoUpdateTitle(entry){
  if(entry.type==='created')return tr('projectCreatedUpdate');
  if(entry.type==='confirmed')return tr('projectConfirmedUpdate');
  if(entry.type==='manufacturingProgress')return tr('manufacturingProgressUpdate');
  if(entry.type==='manufacturingCompleted')return tr('manufacturingCompletedUpdate');
  if(entry.type==='procurementUpdated')return tr('procurementOrderUpdated');
  if(entry.type==='procurementItemsReceived')return tr('procurementItemsReceivedUpdate');
  if(entry.type==='logisticsUpdated')return tr('logisticsWorkHistoryUpdate');
  if(entry.type==='pickupUpdated')return tr('pickupDetailsUpdateTitle');
  if(entry.type==='pickupConfirmed')return tr('pickupConfirmedUpdateTitle');
  if(entry.type==='customsCompleted')return tr('customsCompletedTitle');
  if(entry.type==='arrivalDetailsUpdated')return tr('arrivalDetailsUpdateTitle');
  return tr('cargoStageChangedUpdate');
}
function cargoUpdateMeta(entry){
  const lines=[`${tr('updatedBy')}: ${entry.by||'-'} · ${entry.time||'-'}`];
  if(entry.type==='manufacturingProgress'){
    if(entry.itemName)lines.push(`${tr('selectItem')}: ${entry.itemName}`);
    if(entry.quantityDone!==''||entry.tonnageDone!=='')lines.push(`${tr('quantityDone')}: ${entry.quantityDone||0} · ${tr('doneTonnage')}: ${entry.tonnageDone||0}`);
    if(entry.eta)lines.push(`${tr('estimatedCompletionDate')}: ${entry.eta}`);
  }else if(entry.type==='procurementUpdated'){
    if(entry.orderId)lines.push(`${tr('orderId')}: ${entry.orderId}`);
    if(entry.deliveryDate)lines.push(`${tr('dateOfDelivery')}: ${entry.deliveryDate}`);
    if(Array.isArray(entry.procurementItems))entry.procurementItems.forEach((item,index)=>{
      if(item?.name||item?.quantity)lines.push(`${tr('itemName')} ${index+1}: ${item?.name||'-'} · ${tr('quantity')}: ${item?.quantity||'-'}`);
    });
    if(entry.procurementDocumentName)lines.push(`${tr('uploadProcurementDocument')}: ${entry.procurementDocumentName}`);
  }else if(entry.type==='procurementItemsReceived'){
    if(entry.deliveryDate)lines.push(`${tr('procurementEta')}: ${entry.deliveryDate}`);
    if(Array.isArray(entry.procurementItems))entry.procurementItems.forEach((item,index)=>{
      if(item?.name||item?.quantity)lines.push(`${tr('itemName')} ${index+1}: ${item?.name||'-'} · ${tr('quantity')}: ${item?.quantity||'-'}`);
    });
  }else if(entry.type==='logisticsUpdated'){
    if(entry.vesselName)lines.push(`${tr('vesselName')}: ${entry.vesselName}`);
    if(entry.bookingNumber)lines.push(`${tr('billOfLadingNumber')}: ${entry.bookingNumber}`);
    if(entry.proformaEtd)lines.push(`${tr('proformaEtd')}: ${entry.proformaEtd}`);
    if(entry.shippingOrderName)lines.push(`${tr('uploadShippingOrder')}: ${entry.shippingOrderName}`);
  }else if(entry.type==='pickupUpdated'){
    if(isClientUser()){
      if(entry.pickupDate)lines.push(`${tr('pickupDate')}: ${entry.pickupDate}`);
    }else{
      const pickupDrivers=Array.isArray(entry.drivers)&&entry.drivers.length?entry.drivers:[{driverName:entry.driverName,licensePlateNumber:entry.licensePlateNumber,driverPhoneNumber:entry.driverPhoneNumber,containerNumber:entry.containerNumber,sealNumber:entry.sealNumber}];
      pickupDrivers.forEach((driver,index)=>{
        if(driver.driverName)lines.push(`${tr('driverName')} ${index+1}: ${driver.driverName}`);
        if(driver.licensePlateNumber)lines.push(`${tr('licensePlateNumber')} ${index+1}: ${driver.licensePlateNumber}`);
        if(driver.driverPhoneNumber)lines.push(`${tr('driverPhoneNumber')} ${index+1}: ${driver.driverPhoneNumber}`);
        if(driver.containerNumber)lines.push(`${tr('containerNumber')} ${index+1}: ${driver.containerNumber}`);
        if(driver.sealNumber)lines.push(`${tr('sealNumber')} ${index+1}: ${driver.sealNumber}`);
      });
      if(entry.pickupDate)lines.push(`${tr('pickupDate')}: ${entry.pickupDate}`);
    }
  }else if(entry.type==='pickupConfirmed'){ 
    if(entry.pickupDate)lines.push(`${tr('pickupDate')}: ${entry.pickupDate}`);
  }else if(entry.type==='stageChanged'){ 
    if(entry.fromStage||entry.toStage)lines.push(`${tr(entry.fromStage||taskCargoStageKey(entry.stage))} → ${tr(entry.toStage||taskCargoStageKey(entry.stage))}`);
  }else if(entry.type==='manufacturingCompleted'&&entry.eta){
    lines.push(`${tr('estimatedCompletionDate')}: ${entry.eta}`);
  }else if(entry.type==='arrivalDetailsUpdated'){
    if(entry.eta)lines.push(`${tr('estimatedArrivalTime')}: ${entry.eta}`);
    if(entry.destinationCountry)lines.push(`${tr('destinationCountry')}: ${entry.destinationCountry}`);
    if(entry.destinationPort)lines.push(`${tr('destinationPort')}: ${entry.destinationPort}`);
    if(entry.billOfLadingName)lines.push(`${tr('uploadBillOfLading')}: ${entry.billOfLadingName}`);
  }
  return lines.map(line=>escapeHtml(line)).join('<br>');
}
function openCargoUpdatesModal(){
  const task=currentTaskRoom();
  if(!task)return;
  const updates=cargoUpdateEntries(task);
  $('#cargoUpdatesBody').innerHTML=updates.length?`<div class="cargoUpdateList">${updates.map(entry=>`<div class="cargoUpdateHistoryItem"><b>${escapeHtml(cargoUpdateTitle(entry))}</b><small>${cargoUpdateMeta(entry)}</small></div>`).join('')}</div>`:`<p class="muted">${tr('noCargoUpdates')}</p>`;
  $('#cargoUpdatesModal').classList.add('show');
}
function closeCargoUpdatesModal(){$('#cargoUpdatesModal').classList.remove('show')}
let keyInfoEditMode=false;
let keyInfoDraft=null;
function keyInfoFieldHTML(label,value=''){
  const clean=String(value??'').trim();
  return `<div class="keyInfoField"><span>${escapeHtml(label)}</span><b>${clean?escapeHtml(clean):'-'}</b></div>`;
}
function keyInfoInputHTML(label,value='',type='text',placeholder=''){
  return `<label class="keyInfoField"><span>${escapeHtml(label)}</span><input class="keyInfoInlineInput" type="${type}" value="${escapeHtml(value||'')}" placeholder="${escapeHtml(placeholder||'')}"></label>`;
}
function buildTaskKeyInfoDraft(task){
  const rep=representativeTask(task)||task;
  const logistics=currentLogisticsUpdate(rep)||{};
  const pickup=currentPickupUpdate(rep)||{};
  const finalUpdate=currentFinalDeliveryUpdate(rep)||{};
  const items=(Array.isArray(rep.items)?rep.items:[]).map(item=>({
    name:item?.name||'',
    tonnage:item?.tonnage||'',
    quantity:item?.quantity||'',
    description:item?.description||''
  }));
  const drivers=normalizePickupDrivers(pickup).map(driver=>({
    driverName:driver?.driverName||'',
    driverPhoneNumber:driver?.driverPhoneNumber||'',
    licensePlateNumber:driver?.licensePlateNumber||'',
    containerNumber:driver?.containerNumber||'',
    sealNumber:driver?.sealNumber||''
  }));
  return {
    clientCompany:taskClientCompany(rep),
    clientName:taskClientName(rep),
    items:items.length?items:[{name:'',tonnage:'',quantity:'',description:''}],
    estimatedCompletion:taskEstimatedCompletionDate(rep),
    drivers:drivers.length?drivers:[{driverName:'',driverPhoneNumber:'',licensePlateNumber:'',containerNumber:'',sealNumber:''}],
    vesselName:logistics.vesselName||'',
    vesselBookingNumber:logistics.billOfLadingNumber||logistics.bookingNumber||'',
    shippingCompany:logistics.shippingCompany||logistics.shippingLine||'',
    destinationCountry:finalUpdate.destinationCountry||rep.destinationCountry||'',
    destinationPort:finalUpdate.destinationPort||'',
    etd:logistics.proformaEtd||'',
    eta:finalUpdate.eta||''
  };
}
function collectTaskKeyInfoDraftFromForm(){
  return {
    clientCompany:$('#keyInfoClientCompanyInput')?.value.trim()||'',
    clientName:$('#keyInfoClientNameInput')?.value.trim()||'',
    items:[...$$('.keyInfoItemEditor')].map(block=>({
      name:block.querySelector('.keyInfoItemNameInput')?.value.trim()||'',
      tonnage:block.querySelector('.keyInfoItemTonnageInput')?.value.trim()||'',
      quantity:block.querySelector('.keyInfoItemQuantityInput')?.value.trim()||'',
      description:block.querySelector('.keyInfoItemDescriptionInput')?.value.trim()||''
    })),
    estimatedCompletion:$('#keyInfoEstimatedCompletionInput')?.value||'',
    drivers:[...$$('.keyInfoDriverEditor')].map(block=>({
      driverName:block.querySelector('.keyInfoDriverNameInput')?.value.trim()||'',
      driverPhoneNumber:block.querySelector('.keyInfoDriverPhoneInput')?.value.trim()||'',
      licensePlateNumber:block.querySelector('.keyInfoDriverPlateInput')?.value.trim()||'',
      containerNumber:block.querySelector('.keyInfoDriverContainerInput')?.value.trim()||'',
      sealNumber:block.querySelector('.keyInfoDriverSealInput')?.value.trim()||''
    })),
    vesselName:$('#keyInfoVesselNameInput')?.value.trim()||'',
    vesselBookingNumber:$('#keyInfoVesselBookingInput')?.value.trim()||'',
    shippingCompany:$('#keyInfoShippingCompanyInput')?.value.trim()||'',
    destinationCountry:$('#keyInfoDestinationCountryInput')?.value.trim()||'',
    destinationPort:$('#keyInfoDestinationPortInput')?.value.trim()||'',
    etd:$('#keyInfoEtdInput')?.value||'',
    eta:$('#keyInfoEtaInput')?.value||''
  };
}
function syncKeyInfoModalHeader(){
  const editBtn=$('#keyInfoEditBtn');
  const cancelBtn=$('#keyInfoCancelBtn');
  if(editBtn)editBtn.textContent=keyInfoEditMode?tr('saveChanges'):tr('edit');
  if(cancelBtn)cancelBtn.classList.toggle('hide',!keyInfoEditMode);
}
function renderTaskKeyInfoModal(){
  const task=currentTaskRoom();
  if(!task)return;
  const data=keyInfoDraft||buildTaskKeyInfoDraft(task);
  const destination=[data.destinationCountry,data.destinationPort].filter(Boolean).join(', ');
  const containerSummary=[...new Set((data.drivers||[]).map(driver=>driver.containerNumber).filter(Boolean))].join(' / ');
  const sealSummary=[...new Set((data.drivers||[]).map(driver=>driver.sealNumber).filter(Boolean))].join(' / ');
  $('#keyInfoBody').innerHTML=!keyInfoEditMode
    ? `<div class="keyInfoGrid"><div class="keyInfoSection"><h4>${tr('clientDetailsSection')}</h4><div class="keyInfoPairs">${keyInfoFieldHTML(tr('clientCompanyInfo'),data.clientCompany)}${keyInfoFieldHTML(tr('clientNameInfo'),data.clientName)}</div></div><div class="keyInfoSection"><h4>${tr('itemDetailsSection')}</h4>${(data.items||[]).filter(item=>item.name||item.tonnage||item.quantity||item.description).length?(data.items||[]).filter(item=>item.name||item.tonnage||item.quantity||item.description).map((item,index)=>`<div class="keyInfoBlock"><h5>${tr('itemInfo')} ${index+1}</h5><div class="keyInfoPairs">${keyInfoFieldHTML(tr('itemName'),item.name||'')}${keyInfoFieldHTML(tr('tonnage'),item.tonnage||'')}${keyInfoFieldHTML(tr('quantity'),item.quantity||'')}${keyInfoFieldHTML(tr('itemDescription'),item.description||'')}</div></div>`).join(''):`<p class="muted">${tr('noData')}</p>`}<div class="keyInfoSingle">${keyInfoFieldHTML(tr('estimatedCompletionDate'),data.estimatedCompletion)}</div></div><div class="keyInfoSection"><h4>${tr('driverDetailsSection')}</h4>${(data.drivers||[]).filter(driver=>driver.driverName||driver.driverPhoneNumber||driver.licensePlateNumber||driver.containerNumber||driver.sealNumber).length?(data.drivers||[]).filter(driver=>driver.driverName||driver.driverPhoneNumber||driver.licensePlateNumber||driver.containerNumber||driver.sealNumber).map((driver,index)=>`<div class="keyInfoBlock"><h5>${tr('driverInfo')} ${index+1}</h5><div class="keyInfoPairs">${keyInfoFieldHTML(tr('driverName'),driver.driverName||'')}${keyInfoFieldHTML(tr('driverNumberInfo'),driver.driverPhoneNumber||'')}${keyInfoFieldHTML(tr('driverLicensePlateInfo'),driver.licensePlateNumber||'')}</div></div>`).join(''):`<p class="muted">${tr('noData')}</p>`}</div><div class="keyInfoSection"><h4>${tr('shipmentDetailsSection')}</h4><div class="keyInfoPairs">${keyInfoFieldHTML(tr('vesselName'),data.vesselName||'')}${keyInfoFieldHTML(tr('vesselBookingInfo'),data.vesselBookingNumber||'')}${keyInfoFieldHTML(tr('shippingCompanyInfo'),data.shippingCompany||'')}${keyInfoFieldHTML(tr('containerNumber'),containerSummary)}${keyInfoFieldHTML(tr('sealNumber'),sealSummary)}${keyInfoFieldHTML(tr('destinationInfo'),destination)}${keyInfoFieldHTML(tr('etdInfo'),data.etd||'')}${keyInfoFieldHTML(tr('etaInfo'),data.eta||'')}</div></div></div>`
    : `<div class="keyInfoGrid"><div class="keyInfoSection"><h4>${tr('clientDetailsSection')}</h4><div class="keyInfoPairs"><label class="keyInfoField"><span>${tr('clientCompanyInfo')}</span><input id="keyInfoClientCompanyInput" class="keyInfoInlineInput" value="${escapeHtml(data.clientCompany||'')}"></label><label class="keyInfoField"><span>${tr('clientNameInfo')}</span><input id="keyInfoClientNameInput" class="keyInfoInlineInput" value="${escapeHtml(data.clientName||'')}"></label></div></div><div class="keyInfoSection"><div class="keyInfoSectionTop"><h4>${tr('itemDetailsSection')}</h4><button class="btn mini alt" type="button" onclick="addTaskKeyInfoItem()">${tr('addMoreItem')}</button></div>${(data.items||[]).map((item,index)=>`<div class="keyInfoBlock keyInfoItemEditor"><div class="keyInfoSectionTop"><h5>${tr('itemInfo')} ${index+1}</h5>${data.items.length>1?`<button class="btn mini alt" type="button" onclick="removeTaskKeyInfoItem(${index})">${tr('removeItem')}</button>`:''}</div><div class="keyInfoPairs"><label class="keyInfoField"><span>${tr('itemName')}</span><input class="keyInfoInlineInput keyInfoItemNameInput" value="${escapeHtml(item.name||'')}"></label><label class="keyInfoField"><span>${tr('tonnage')}</span><input class="keyInfoInlineInput keyInfoItemTonnageInput" value="${escapeHtml(item.tonnage||'')}"></label><label class="keyInfoField"><span>${tr('quantity')}</span><input class="keyInfoInlineInput keyInfoItemQuantityInput" value="${escapeHtml(item.quantity||'')}"></label><label class="keyInfoField"><span>${tr('itemDescription')}</span><input class="keyInfoInlineInput keyInfoItemDescriptionInput" value="${escapeHtml(item.description||'')}"></label></div></div>`).join('')}<div class="keyInfoSingle"><label class="keyInfoField"><span>${tr('estimatedCompletionDate')}</span><input id="keyInfoEstimatedCompletionInput" class="keyInfoInlineInput" type="date" value="${escapeHtml(data.estimatedCompletion||'')}"></label></div></div><div class="keyInfoSection"><div class="keyInfoSectionTop"><h4>${tr('driverDetailsSection')}</h4><button class="btn mini alt" type="button" onclick="addTaskKeyInfoDriver()">${tr('addMoreDriver')}</button></div>${(data.drivers||[]).map((driver,index)=>`<div class="keyInfoBlock keyInfoDriverEditor"><div class="keyInfoSectionTop"><h5>${tr('driverInfo')} ${index+1}</h5>${data.drivers.length>1?`<button class="btn mini alt" type="button" onclick="removeTaskKeyInfoDriver(${index})">${tr('removeDriver')}</button>`:''}</div><div class="keyInfoPairs"><label class="keyInfoField"><span>${tr('driverName')}</span><input class="keyInfoInlineInput keyInfoDriverNameInput" value="${escapeHtml(driver.driverName||'')}"></label><label class="keyInfoField"><span>${tr('driverNumberInfo')}</span><input class="keyInfoInlineInput keyInfoDriverPhoneInput" value="${escapeHtml(driver.driverPhoneNumber||'')}"></label><label class="keyInfoField"><span>${tr('driverLicensePlateInfo')}</span><input class="keyInfoInlineInput keyInfoDriverPlateInput" value="${escapeHtml(driver.licensePlateNumber||'')}"></label><label class="keyInfoField"><span>${tr('containerNumber')}</span><input class="keyInfoInlineInput keyInfoDriverContainerInput" value="${escapeHtml(driver.containerNumber||'')}"></label><label class="keyInfoField"><span>${tr('sealNumber')}</span><input class="keyInfoInlineInput keyInfoDriverSealInput" value="${escapeHtml(driver.sealNumber||'')}"></label></div></div>`).join('')}</div><div class="keyInfoSection"><h4>${tr('shipmentDetailsSection')}</h4><div class="keyInfoPairs"><label class="keyInfoField"><span>${tr('vesselName')}</span><input id="keyInfoVesselNameInput" class="keyInfoInlineInput" value="${escapeHtml(data.vesselName||'')}"></label><label class="keyInfoField"><span>${tr('vesselBookingInfo')}</span><input id="keyInfoVesselBookingInput" class="keyInfoInlineInput" value="${escapeHtml(data.vesselBookingNumber||'')}"></label><label class="keyInfoField"><span>${tr('shippingCompanyInfo')}</span><input id="keyInfoShippingCompanyInput" class="keyInfoInlineInput" value="${escapeHtml(data.shippingCompany||'')}"></label><label class="keyInfoField"><span>${tr('destinationCountry')}</span><input id="keyInfoDestinationCountryInput" class="keyInfoInlineInput" value="${escapeHtml(data.destinationCountry||'')}"></label><label class="keyInfoField"><span>${tr('destinationPort')}</span><input id="keyInfoDestinationPortInput" class="keyInfoInlineInput" value="${escapeHtml(data.destinationPort||'')}"></label><label class="keyInfoField"><span>${tr('etdInfo')}</span><input id="keyInfoEtdInput" class="keyInfoInlineInput" type="date" value="${escapeHtml(data.etd||'')}"></label><label class="keyInfoField"><span>${tr('etaInfo')}</span><input id="keyInfoEtaInput" class="keyInfoInlineInput" type="date" value="${escapeHtml(data.eta||'')}"></label></div></div></div>`;
  syncKeyInfoModalHeader();
  $('#keyInfoModal').classList.add('show');
}
function openTaskKeyInfoModal(){
  const task=currentTaskRoom();
  if(!task)return;
  keyInfoEditMode=false;
  keyInfoDraft=buildTaskKeyInfoDraft(task);
  renderTaskKeyInfoModal();
}
function projectReportExportData(taskOrId){
  const source=typeof taskOrId==='string'?salesProjectTasks.find(entry=>entry.id===taskOrId):taskOrId;
  if(!source)return null;
  const task=representativeTask(source)||source;
  const isCurrentRoomTask=currentTaskRoom()&&(currentTaskRoom().groupId||currentTaskRoom().id)===(task.groupId||task.id);
  const data=isCurrentRoomTask&&keyInfoEditMode?collectTaskKeyInfoDraftFromForm():(isCurrentRoomTask&&keyInfoDraft?keyInfoDraft:buildTaskKeyInfoDraft(task));
  return {task,data};
}
function keyInfoPdfExportData(){
  return projectReportExportData(currentTaskRoom());
}
function projectReportPlainText(html=''){
  const holder=document.createElement('div');
  holder.innerHTML=String(html||'').replace(/<br\s*\/?\s*>/gi,'\n');
  return (holder.textContent||holder.innerText||'').replace(/\n{3,}/g,'\n\n').trim();
}
function projectReportFolderPath(workspace,parentId='root'){
  const names=[];
  let current=parentId||'root';
  const visited=new Set();
  while(current&&current!=='root'&&!visited.has(current)){
    visited.add(current);
    const folder=(workspace.files||[]).find(item=>item.id===current&&item.itemType==='folder');
    if(!folder)break;
    names.unshift(folder.name||'');
    current=folder.parentId||'root';
  }
  return names.filter(Boolean).join(' / ')||tr('rootFolder');
}
function projectReportAssignments(task){
  const key=taskGroupKey(task);
  const rows=[];
  salesProjectTasks.filter(entry=>(entry.groupId||entry.id)===key).forEach(entry=>{
    if(entry.assignedTo||entry.assignedDept)rows.push({kind:L==='zh'?'经理分配':'Manager assignment',department:entry.assignedDept||'-',assignee:entry.assignedTo||'-',office:displayOffice(entry.assignedOffice||'-'),status:entry.projectConfirmed?tr('confirmedOrders'):tr('awaitingConfirmation'),createdBy:entry.createdBy||'-',createdAt:entry.createdAt||'-'});
  });
  [
    ['Procurement',procurementTasks],
    ['Manufacturing',manufacturingTasks],
    ['Logistics',logisticsTasks]
  ].forEach(([department,source])=>source.filter(entry=>(entry.linkedSalesGroupId||entry.linkedSalesTaskId)===key).forEach(entry=>rows.push({kind:L==='zh'?'员工分配':'Worker assignment',department,assignee:entry.assignedTo||'-',office:displayOffice(entry.office||'-'),status:entry.status||'-',createdBy:entry.createdBy||'-',createdAt:entry.createdAt||'-'})));
  return rows;
}
function keyInfoPdfSafeFileName(value='CargoLink'){
  const clean=String(value||'CargoLink').trim().replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,' ').slice(0,90);
  return clean||'CargoLink';
}
function keyInfoPdfWrapText(ctx,value,maxWidth){
  const paragraphs=String(value??'').replace(/\r/g,'').split('\n');
  const lines=[];
  paragraphs.forEach((paragraph,pIndex)=>{
    if(!paragraph){lines.push('');return;}
    let line='';
    Array.from(paragraph).forEach(char=>{
      const test=line+char;
      if(line&&ctx.measureText(test).width>maxWidth){lines.push(line);line=char;}
      else line=test;
    });
    if(line)lines.push(line);
    if(pIndex<paragraphs.length-1&&paragraph==='')lines.push('');
  });
  return lines.length?lines:['-'];
}
function keyInfoPdfBytesFromDataUrl(dataUrl){
  const encoded=String(dataUrl||'').split(',')[1]||'';
  const binary=atob(encoded);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  return bytes;
}
function keyInfoPdfConcatBytes(parts){
  const total=parts.reduce((sum,part)=>sum+part.length,0);
  const output=new Uint8Array(total);
  let offset=0;
  parts.forEach(part=>{output.set(part,offset);offset+=part.length;});
  return output;
}
function keyInfoPdfBuildDocument(pageImages){
  const encoder=new TextEncoder();
  const objectCount=2+pageImages.length*3;
  const objects=new Array(objectCount+1);
  const pageIds=[];
  pageImages.forEach((_,index)=>pageIds.push(3+index*3));
  objects[1]=encoder.encode('<< /Type /Catalog /Pages 2 0 R >>');
  objects[2]=encoder.encode(`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] /Count ${pageImages.length} >>`);
  pageImages.forEach((page,index)=>{
    const pageId=3+index*3;
    const contentId=pageId+1;
    const imageId=pageId+2;
    const imageName=`Im${index+1}`;
    const content=`q\n595.28 0 0 841.89 0 0 cm\n/${imageName} Do\nQ`;
    objects[pageId]=encoder.encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /${imageName} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects[contentId]=encoder.encode(`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`);
    const imageHeader=encoder.encode(`<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`);
    const imageFooter=encoder.encode('\nendstream');
    objects[imageId]=keyInfoPdfConcatBytes([imageHeader,page.bytes,imageFooter]);
  });
  const chunks=[];
  let length=0;
  const push=bytes=>{chunks.push(bytes);length+=bytes.length;};
  push(encoder.encode('%PDF-1.4\n%CargoLink\n'));
  const offsets=new Array(objectCount+1).fill(0);
  for(let id=1;id<=objectCount;id++){
    offsets[id]=length;
    push(encoder.encode(`${id} 0 obj\n`));
    push(objects[id]);
    push(encoder.encode('\nendobj\n'));
  }
  const xrefOffset=length;
  let xref=`xref\n0 ${objectCount+1}\n0000000000 65535 f \n`;
  for(let id=1;id<=objectCount;id++)xref+=`${String(offsets[id]).padStart(10,'0')} 00000 n \n`;
  push(encoder.encode(xref));
  push(encoder.encode(`trailer\n<< /Size ${objectCount+1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`));
  return keyInfoPdfConcatBytes(chunks);
}
function keyInfoPdfCreatePages(task,data){
  const PAGE_W=1240;
  const PAGE_H=1754;
  const MARGIN=76;
  const FOOTER_Y=1698;
  const CONTENT_W=PAGE_W-MARGIN*2;
  const GAP=22;
  const pages=[];
  let page=null;
  let ctx=null;
  let y=0;
  const fontFamily='"Segoe UI","Microsoft YaHei","PingFang SC",Arial,sans-serif';
  const startPage=()=>{
    const canvas=document.createElement('canvas');
    canvas.width=PAGE_W;
    canvas.height=PAGE_H;
    ctx=canvas.getContext('2d');
    const background=ctx.createLinearGradient(0,0,0,PAGE_H);
    background.addColorStop(0,'#f8fbff');
    background.addColorStop(1,'#f1f5f9');
    ctx.fillStyle=background;
    ctx.fillRect(0,0,PAGE_W,PAGE_H);

    ctx.fillStyle='#0f172a';
    roundedRect(MARGIN,26,48,48,14);ctx.fill();
    ctx.fillStyle='#ffffff';
    ctx.font=`900 18px ${fontFamily}`;
    ctx.textAlign='center';
    ctx.fillText('CL',MARGIN+24,57);
    ctx.textAlign='left';

    ctx.fillStyle='#0f172a';
    ctx.font=`800 24px ${fontFamily}`;
    ctx.fillText('CargoLink',MARGIN+64,49);
    ctx.fillStyle='#64748b';
    ctx.font=`500 13px ${fontFamily}`;
    ctx.fillText(L==='zh'?'津西绿建科技（天津）有限公司':'Jinxi Green Building Technology (Tianjin) Co., Ltd',MARGIN+64,69);

    ctx.fillStyle='#475569';
    ctx.font=`700 15px ${fontFamily}`;
    ctx.textAlign='right';
    ctx.fillText(String(task.projectId||'-'),PAGE_W-MARGIN,49);
    ctx.fillStyle='#94a3b8';
    ctx.font=`500 12px ${fontFamily}`;
    ctx.fillText(L==='zh'?'项目报告':'PROJECT REPORT',PAGE_W-MARGIN,69);
    ctx.textAlign='left';

    ctx.strokeStyle='#dbe5f0';
    ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(MARGIN,92);ctx.lineTo(PAGE_W-MARGIN,92);ctx.stroke();
    page={canvas,ctx};
    pages.push(page);
    y=128;
  };
  const ensureSpace=height=>{
    if(!page)startPage();
    if(y+height>FOOTER_Y-36)startPage();
  };
  const roundedRect=(x,top,w,h,r=18)=>{
    const radius=Math.min(r,w/2,h/2);
    ctx.beginPath();
    ctx.moveTo(x+radius,top);
    ctx.arcTo(x+w,top,x+w,top+h,radius);
    ctx.arcTo(x+w,top+h,x,top+h,radius);
    ctx.arcTo(x,top+h,x,top,radius);
    ctx.arcTo(x,top,x+w,top,radius);
    ctx.closePath();
  };
  const drawHeading=(title,subtitle='')=>{
    ensureSpace(subtitle?194:158);
    const heroHeight=subtitle?166:132;
    const hero=ctx.createLinearGradient(MARGIN,y,PAGE_W-MARGIN,y+heroHeight);
    hero.addColorStop(0,'#0f172a');
    hero.addColorStop(.62,'#1e3a5f');
    hero.addColorStop(1,'#0f766e');
    ctx.fillStyle=hero;
    roundedRect(MARGIN,y,CONTENT_W,heroHeight,28);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.14)';
    roundedRect(PAGE_W-MARGIN-192,y+22,160,38,19);ctx.fill();
    ctx.fillStyle='#dbeafe';
    ctx.font=`800 14px ${fontFamily}`;
    ctx.textAlign='center';
    ctx.fillText(L==='zh'?'项目报告':'PROJECT REPORT',PAGE_W-MARGIN-112,y+47);
    ctx.textAlign='left';
    ctx.fillStyle='#ffffff';
    ctx.font=`900 44px ${fontFamily}`;
    ctx.fillText(String(title||''),MARGIN+34,y+66);
    if(subtitle){
      ctx.fillStyle='#dbeafe';
      ctx.font=`600 20px ${fontFamily}`;
      const lines=keyInfoPdfWrapText(ctx,subtitle,CONTENT_W-68);
      let subtitleY=y+105;
      lines.slice(0,2).forEach(line=>{ctx.fillText(line,MARGIN+34,subtitleY);subtitleY+=28;});
    }
    y+=heroHeight+30;
  };
  const drawSectionTitle=title=>{
    ensureSpace(82);
    ctx.fillStyle='#e8f1fb';
    ctx.strokeStyle='#c7d9ed';
    ctx.lineWidth=1.5;
    roundedRect(MARGIN,y,CONTENT_W,50,14);ctx.fill();ctx.stroke();
    ctx.fillStyle='#2563eb';
    roundedRect(MARGIN+14,y+12,8,26,4);ctx.fill();
    ctx.fillStyle='#0f172a';
    ctx.font=`800 24px ${fontFamily}`;
    ctx.fillText(String(title||''),MARGIN+36,y+33);
    y+=68;
  };
  const fieldMetrics=(field,width)=>{
    ctx.font=`700 19px ${fontFamily}`;
    const valueLines=keyInfoPdfWrapText(ctx,field.value||'-',width-40);
    return {valueLines,height:48+Math.max(1,valueLines.length)*27+18};
  };
  const drawField=(field,x,top,w,h,metrics)=>{
    ctx.fillStyle='#ffffff';
    ctx.strokeStyle='#d7e1ec';
    ctx.lineWidth=1.5;
    roundedRect(x,top,w,h,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#f8fafc';
    roundedRect(x+1,top+1,w-2,38,15);ctx.fill();
    ctx.fillStyle='#64748b';
    ctx.font=`700 14px ${fontFamily}`;
    ctx.fillText(String(field.label||'').toUpperCase(),x+18,top+25);
    ctx.fillStyle='#0f172a';
    ctx.font=`700 19px ${fontFamily}`;
    let lineY=top+66;
    metrics.valueLines.forEach(line=>{ctx.fillText(line||' ',x+18,lineY);lineY+=27;});
  };
  const drawFieldGrid=(fields,columns=2)=>{
    const clean=fields.map(field=>({label:String(field.label||''),value:String(field.value??'').trim()||'-'}));
    const colWidth=columns===1?CONTENT_W:(CONTENT_W-GAP)/2;
    for(let i=0;i<clean.length;i+=columns){
      const row=clean.slice(i,i+columns);
      const metrics=row.map(field=>fieldMetrics(field,colWidth));
      const rowHeight=Math.max(...metrics.map(metric=>metric.height));
      ensureSpace(rowHeight+GAP);
      row.forEach((field,index)=>drawField(field,MARGIN+index*(colWidth+GAP),y,colWidth,rowHeight,metrics[index]));
      y+=rowHeight+GAP;
    }
  };
  const drawSubTitle=title=>{
    ensureSpace(54);
    ctx.fillStyle='#334155';
    ctx.font=`800 20px ${fontFamily}`;
    ctx.fillText(String(title||''),MARGIN+4,y+23);
    ctx.strokeStyle='#dbe5f0';
    ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(MARGIN+4,y+35);ctx.lineTo(PAGE_W-MARGIN,y+35);ctx.stroke();
    y+=48;
  };
  const generated=new Date().toLocaleString(L==='zh'?'zh-CN':'en-SG',{hour12:false});
  const cargoStatus=taskCargoStatus(task);
  const cargoStage=tr(taskCargoStageKey(cargoStatus));
  drawHeading(tr('projectReport'),`${task.projectId||'-'} - ${task.title||'-'}`);
  const summaryCards=[
    {label:tr('currentCargoStage'),value:cargoStage||cargoStatus||'-'},
    {label:tr('progress'),value:`${cargoProgressPercent(task)}%`},
    {label:tr('taskDeadline'),value:task.deadline||'-'},
    {label:tr('assignedOffice'),value:displayOfficeList(task.assignedOffice||task.targetOffices||'-')}
  ];
  const summaryGap=14;
  const summaryWidth=(CONTENT_W-summaryGap*3)/4;
  ensureSpace(112);
  summaryCards.forEach((card,index)=>{
    const x=MARGIN+index*(summaryWidth+summaryGap);
    ctx.fillStyle='#ffffff';ctx.strokeStyle='#d7e1ec';ctx.lineWidth=1.5;
    roundedRect(x,y,summaryWidth,88,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#64748b';ctx.font=`700 12px ${fontFamily}`;
    ctx.fillText(String(card.label||'').toUpperCase(),x+14,y+24);
    ctx.fillStyle='#0f172a';ctx.font=`800 18px ${fontFamily}`;
    const lines=keyInfoPdfWrapText(ctx,card.value||'-',summaryWidth-28).slice(0,2);
    let lineY=y+53;lines.forEach(line=>{ctx.fillText(line,x+14,lineY);lineY+=22;});
  });
  y+=112;
  drawSectionTitle(tr('projectSummary'));
  drawFieldGrid([
    {label:tr('projectIdLabel'),value:task.projectId||'-'},
    {label:tr('projectTaskTitle'),value:task.title||'-'},
    {label:tr('currentCargoStage'),value:cargoStage||cargoStatus||'-'},
    {label:tr('currentStatus'),value:task.status||'-'},
    {label:tr('taskDeadline'),value:task.deadline||'-'},
    {label:tr('progress'),value:`${cargoProgressPercent(task)}%`},
    {label:tr('assignedOffice'),value:displayOfficeList(task.assignedOffice||task.targetOffices||'-')},
    {label:tr('projectScope'),value:workTypeLabel(task)},
    {label:tr('createdBy'),value:task.createdBy||'-'},
    {label:tr('createdAt'),value:task.createdAt||'-'},
    {label:tr('generatedOn'),value:generated}
  ]);
  drawSectionTitle(tr('projectDetails'));
  drawFieldGrid([
    {label:tr('taskDetails'),value:task.details||'-'},
    {label:tr('destinationCountry'),value:task.destinationCountry||data.destinationCountry||'-'},
    {label:tr('nextStep'),value:task.nextStep||tr(taskCargoStageKey(cargoStatus))}
  ],1);
  drawSectionTitle(tr('clientDetailsSection'));
  drawFieldGrid([
    {label:tr('clientCompanyInfo'),value:data.clientCompany},
    {label:tr('clientNameInfo'),value:data.clientName}
  ]);
  drawSectionTitle(tr('itemDetailsSection'));
  const items=(data.items||[]).filter(item=>item.name||item.tonnage||item.quantity||item.description);
  if(items.length){
    items.forEach((item,index)=>{
      drawSubTitle(`${tr('itemInfo')} ${index+1}`);
      drawFieldGrid([
        {label:tr('itemName'),value:item.name},
        {label:tr('tonnage'),value:item.tonnage},
        {label:tr('quantity'),value:item.quantity}
      ]);
      drawFieldGrid([{label:tr('itemDescription'),value:item.description}],1);
    });
  }else drawFieldGrid([{label:tr('itemDetailsSection'),value:tr('noData')}],1);
  drawFieldGrid([{label:tr('estimatedCompletionDate'),value:data.estimatedCompletion}],1);
  drawSectionTitle(tr('driverDetailsSection'));
  const drivers=(data.drivers||[]).filter(driver=>driver.driverName||driver.driverPhoneNumber||driver.licensePlateNumber||driver.containerNumber||driver.sealNumber);
  if(drivers.length){
    drivers.forEach((driver,index)=>{
      drawSubTitle(`${tr('driverInfo')} ${index+1}`);
      drawFieldGrid([
        {label:tr('driverName'),value:driver.driverName},
        {label:tr('driverNumberInfo'),value:driver.driverPhoneNumber},
        {label:tr('driverLicensePlateInfo'),value:driver.licensePlateNumber},
        {label:tr('containerNumber'),value:driver.containerNumber},
        {label:tr('sealNumber'),value:driver.sealNumber}
      ]);
    });
  }else drawFieldGrid([{label:tr('driverDetailsSection'),value:tr('noData')}],1);
  drawSectionTitle(tr('shipmentDetailsSection'));
  drawFieldGrid([
    {label:tr('vesselName'),value:data.vesselName},
    {label:tr('vesselBookingInfo'),value:data.vesselBookingNumber},
    {label:tr('shippingCompanyInfo'),value:data.shippingCompany},
    {label:tr('destinationCountry'),value:data.destinationCountry},
    {label:tr('destinationPort'),value:data.destinationPort},
    {label:tr('etdInfo'),value:data.etd},
    {label:tr('etaInfo'),value:data.eta}
  ]);

  const procurement=currentProcurementUpdate(task)||{};
  drawSectionTitle(tr('procurementDetails'));
  drawFieldGrid([
    {label:tr('orderId'),value:procurement.orderId||'-'},
    {label:tr('dateOfDelivery'),value:procurement.deliveryDate||'-'},
    {label:tr('documentName'),value:procurement.documentName||'-'},
    {label:tr('updatedBy'),value:procurement.confirmedBy||procurement.documentUploadedBy||'-'},
    {label:tr('cargoUpdatedAt'),value:procurement.confirmedAt||procurement.documentUploadedAt||'-'},
    {label:tr('procurementReceipt'),value:procurement.itemsReceivedByManufacturing?`${procurement.itemsReceivedBy||'-'} - ${procurement.itemsReceivedAt||'-'}`:(L==='zh'?'尚未确认收货':'Not yet confirmed received')}
  ]);
  const procuredItems=normalizeProcurementOrderItems(procurement).filter(item=>item.name||item.quantity);
  if(procuredItems.length)procuredItems.forEach((item,index)=>{
    drawSubTitle(`${tr('procurementOrderItems')} ${index+1}`);
    drawFieldGrid([{label:tr('itemName'),value:item.name||'-'},{label:tr('quantity'),value:item.quantity||'-'}]);
  });

  drawSectionTitle(tr('manufacturingDetails'));
  const manufacturingItems=(Array.isArray(task.items)?task.items:[]);
  if(manufacturingItems.length)manufacturingItems.forEach((item,index)=>{
    drawSubTitle(`${tr('itemInfo')} ${index+1}`);
    drawFieldGrid([
      {label:tr('itemName'),value:item.name||'-'},
      {label:tr('quantity'),value:item.quantity||'-'},
      {label:tr('quantityDone'),value:item.completedQuantity??'-'},
      {label:tr('tonnage'),value:item.tonnage||'-'},
      {label:tr('tonnageDone'),value:item.completedTonnage??'-'},
      {label:tr('progress'),value:`${itemProgressPercent(item)}%`},
      {label:tr('estimatedCompletionDate'),value:item.estimatedCompletion||'-'},
      {label:tr('itemDescription'),value:item.description||'-'}
    ]);
  });
  else drawFieldGrid([{label:tr('manufacturingDetails'),value:tr('noData')}],1);

  const logistics=currentLogisticsUpdate(task)||{};
  const pickup=currentPickupUpdate(task)||{};
  const finalDelivery=currentFinalDeliveryUpdate(task)||{};
  drawSectionTitle(tr('logisticsDetails'));
  drawFieldGrid([
    {label:tr('vesselName'),value:logistics.vesselName||'-'},
    {label:tr('billOfLadingNumber'),value:logistics.billOfLadingNumber||logistics.bookingNumber||'-'},
    {label:tr('proformaEtd'),value:logistics.proformaEtd||'-'},
    {label:tr('shippingCompanyInfo'),value:logistics.shippingCompany||logistics.shippingLine||'-'},
    {label:tr('currentShippingOrder'),value:logistics.shippingOrderName||'-'},
    {label:tr('uploadedBy'),value:logistics.shippingOrderUploadedBy||'-'},
    {label:tr('uploadedAt'),value:logistics.shippingOrderUploadedAt||'-'},
    {label:tr('pickupDate'),value:pickup.pickupDate||'-'},
    {label:tr('currentCargoStage'),value:cargoStage||cargoStatus||'-'},
    {label:tr('destinationCountry'),value:finalDelivery.destinationCountry||task.destinationCountry||'-'},
    {label:tr('destinationPort'),value:finalDelivery.destinationPort||'-'},
    {label:tr('estimatedArrivalTime'),value:finalDelivery.eta||'-'},
    {label:tr('currentBillOfLading'),value:finalDelivery.billOfLadingName||'-'},
    {label:tr('uploadedBy'),value:finalDelivery.billOfLadingUploadedBy||'-'},
    {label:tr('uploadedAt'),value:finalDelivery.billOfLadingUploadedAt||'-'}
  ]);
  const reportDrivers=normalizePickupDrivers(pickup).filter(driver=>driver.driverName||driver.driverPhoneNumber||driver.licensePlateNumber||driver.containerNumber||driver.sealNumber);
  reportDrivers.forEach((driver,index)=>{
    drawSubTitle(`${tr('driverInfo')} ${index+1}`);
    drawFieldGrid([
      {label:tr('driverName'),value:driver.driverName||'-'},
      {label:tr('driverPhoneNumber'),value:driver.driverPhoneNumber||'-'},
      {label:tr('licensePlateNumber'),value:driver.licensePlateNumber||'-'},
      {label:tr('containerNumber'),value:driver.containerNumber||'-'},
      {label:tr('sealNumber'),value:driver.sealNumber||'-'}
    ]);
  });
  drawFieldGrid([
    {label:L==='zh'?'物流确认':'Confirmed by Logistics',value:pickup.confirmedByLogistics?(L==='zh'?'是':'Yes'):(L==='zh'?'否':'No')},
    {label:L==='zh'?'生产确认提货':'Pickup Confirmed by Manufacturing',value:pickup.confirmedByManufacturing?`${pickup.confirmedBy||'-'} - ${pickup.confirmedAt||'-'}`:(L==='zh'?'尚未确认':'Not confirmed')}
  ]);

  drawSectionTitle(tr('assignmentDetails'));
  const assignmentRows=projectReportAssignments(task);
  if(assignmentRows.length)assignmentRows.forEach((row,index)=>{
    drawSubTitle(`${row.kind} ${index+1}`);
    drawFieldGrid([
      {label:tr('department'),value:displayDept(row.department||'-')},
      {label:tr('assignee'),value:row.assignee||'-'},
      {label:tr('office'),value:row.office||'-'},
      {label:tr('currentStatus'),value:row.status||'-'},
      {label:tr('createdBy'),value:row.createdBy||'-'},
      {label:tr('createdAt'),value:row.createdAt||'-'}
    ]);
  });
  else drawFieldGrid([{label:tr('assignmentDetails'),value:tr('noData')}],1);

  const workspace=getTaskWorkspace(taskGroupKey(task));
  const reportFiles=(workspace.files||[]).filter(item=>item.itemType==='file');
  drawSectionTitle(tr('uploadedFiles'));
  if(reportFiles.length)reportFiles.forEach((file,index)=>{
    drawSubTitle(`${tr('documentName')} ${index+1}`);
    drawFieldGrid([
      {label:tr('documentName'),value:file.name||'-'},
      {label:L==='zh'?'文件类型':'File Type',value:file.kind||'-'},
      {label:L==='zh'?'文件夹':'Folder',value:projectReportFolderPath(workspace,file.parentId||'root')},
      {label:tr('uploadedBy'),value:file.by||'-'},
      {label:tr('uploadedAt'),value:file.time||'-'}
    ]);
  });
  else drawFieldGrid([{label:tr('uploadedFiles'),value:tr('noUploadedFiles')}],1);

  drawSectionTitle(tr('projectUpdateLog'));
  const reportUpdates=cargoUpdateEntries(task);
  if(reportUpdates.length)reportUpdates.forEach((entry,index)=>{
    const updateTitle=`${index+1}. ${cargoUpdateTitle(entry)}`;
    const stageLabel=tr(taskCargoStageKey(entry.stage||cargoStatus));
    const metaText=projectReportPlainText(cargoUpdateMeta(entry));
    drawFieldGrid([{label:updateTitle,value:`${tr('currentCargoStage')}: ${stageLabel||entry.stage||'-'}\n${metaText||'-'}`}],1);
  });
  else drawFieldGrid([{label:tr('projectUpdateLog'),value:tr('noUpdateEntries')}],1);

  pages.forEach((entry,index)=>{
    const footer=entry.ctx;
    footer.strokeStyle='#d7e1ec';footer.lineWidth=1.5;
    footer.beginPath();footer.moveTo(MARGIN,FOOTER_Y-14);footer.lineTo(PAGE_W-MARGIN,FOOTER_Y-14);footer.stroke();
    footer.fillStyle='#64748b';footer.font=`600 13px ${fontFamily}`;
    footer.fillText(`CargoLink  •  ${task.projectId||'-'}`,MARGIN,FOOTER_Y+14);
    footer.textAlign='center';footer.fillText(L==='zh'?'内部项目报告':'Internal Project Report',PAGE_W/2,FOOTER_Y+14);
    footer.textAlign='right';footer.fillText(`${L==='zh'?'第':'Page '}${index+1}${L==='zh'?` 页，共 ${pages.length} 页`:` of ${pages.length}`}`,PAGE_W-MARGIN,FOOTER_Y+14);footer.textAlign='left';
  });
  return pages;
}
function openProjectReportLanguageModal(taskId=''){
  pendingProjectReportTaskId=taskId||currentTaskRoom()?.id||'';
  if(!pendingProjectReportTaskId)return;
  $('#reportLanguageModal')?.classList.add('show');
}
function closeProjectReportLanguageModal(){
  $('#reportLanguageModal')?.classList.remove('show');
  pendingProjectReportTaskId='';
}
function downloadProjectReportPDF(taskId){
  openProjectReportLanguageModal(taskId||'');
}
function confirmProjectReportLanguage(reportLanguage){
  const taskId=pendingProjectReportTaskId;
  $('#reportLanguageModal')?.classList.remove('show');
  pendingProjectReportTaskId='';
  if(!taskId)return;
  generateProjectReportPDF(taskId,reportLanguage==='zh'?'zh':'en');
}
function generateProjectReportPDF(taskId,reportLanguage='en'){
  const previousLanguage=L;
  try{
    L=reportLanguage==='zh'?'zh':'en';
    const exportData=projectReportExportData(taskId||currentTaskRoom());
    if(!exportData)return;
    const pages=keyInfoPdfCreatePages(exportData.task,exportData.data);
    const pageImages=pages.map(entry=>({
      width:entry.canvas.width,
      height:entry.canvas.height,
      bytes:keyInfoPdfBytesFromDataUrl(entry.canvas.toDataURL('image/jpeg',0.995))
    }));
    const pdfBytes=keyInfoPdfBuildDocument(pageImages);
    const blob=new Blob([pdfBytes],{type:'application/pdf'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    const languageSuffix=reportLanguage==='zh'?'ZH':'EN';
    link.download=`${keyInfoPdfSafeFileName(exportData.task.projectId||exportData.task.title||'CargoLink')}-Project-Report-${languageSuffix}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    L=previousLanguage;
    showSuccessToast(tr('pdfDownloaded'));
  }catch(error){
    L=previousLanguage;
    console.error('Project report PDF generation failed',error);
    showSuccessToast(tr('pdfGenerationFailed'));
  }finally{
    L=previousLanguage;
  }
}
function downloadTaskKeyInfoPDF(){
  downloadProjectReportPDF(currentTaskRoom()?.id||'');
}
function toggleTaskKeyInfoEdit(){
  const task=currentTaskRoom();
  if(!task)return;
  if(!keyInfoEditMode){
    keyInfoEditMode=true;
    keyInfoDraft=buildTaskKeyInfoDraft(task);
    renderTaskKeyInfoModal();
    return;
  }
  if(!validateDateFields($('#keyInfoBody')))return;
  openConfirm(tr('confirmKeyInfoSave'),()=>saveTaskKeyInfoChanges());
}
function cancelTaskKeyInfoEdit(){
  const task=currentTaskRoom();
  if(!task)return;
  if(!keyInfoEditMode){
    closeTaskKeyInfoModal();
    return;
  }
  openConfirm(tr('confirmKeyInfoCancel'),()=>{
    keyInfoEditMode=false;
    keyInfoDraft=buildTaskKeyInfoDraft(task);
    renderTaskKeyInfoModal();
  });
}
function addTaskKeyInfoItem(){
  keyInfoDraft=collectTaskKeyInfoDraftFromForm();
  keyInfoDraft.items=[...(keyInfoDraft.items||[]),{name:'',tonnage:'',quantity:'',description:''}];
  renderTaskKeyInfoModal();
}
function removeTaskKeyInfoItem(index){
  keyInfoDraft=collectTaskKeyInfoDraftFromForm();
  keyInfoDraft.items=(keyInfoDraft.items||[]).filter((_,idx)=>idx!==index);
  if(!keyInfoDraft.items.length)keyInfoDraft.items=[{name:'',tonnage:'',quantity:'',description:''}];
  renderTaskKeyInfoModal();
}
function addTaskKeyInfoDriver(){
  keyInfoDraft=collectTaskKeyInfoDraftFromForm();
  keyInfoDraft.drivers=[...(keyInfoDraft.drivers||[]),{driverName:'',driverPhoneNumber:'',licensePlateNumber:'',containerNumber:'',sealNumber:''}];
  renderTaskKeyInfoModal();
}
function removeTaskKeyInfoDriver(index){
  keyInfoDraft=collectTaskKeyInfoDraftFromForm();
  keyInfoDraft.drivers=(keyInfoDraft.drivers||[]).filter((_,idx)=>idx!==index);
  if(!keyInfoDraft.drivers.length)keyInfoDraft.drivers=[{driverName:'',driverPhoneNumber:'',licensePlateNumber:'',containerNumber:'',sealNumber:''}];
  renderTaskKeyInfoModal();
}
function saveTaskKeyInfoChanges(){
  const task=currentTaskRoom();
  if(!task)return;
  const rep=representativeTask(task)||task;
  const groupKey=taskGroupKey(rep);
  const nextDraft=collectTaskKeyInfoDraftFromForm();
  const previousItems=Array.isArray(rep.items)?rep.items:[];
  const updatedItems=(nextDraft.items||[]).map((item,index)=>({
    ...(previousItems[index]||{}),
    name:item.name||'',
    tonnage:item.tonnage||'',
    quantity:item.quantity||'',
    description:item.description||'',
    estimatedCompletion:nextDraft.estimatedCompletion||''
  }));
  const drivers=(nextDraft.drivers||[]).map(driver=>({
    driverName:driver.driverName||'',
    driverPhoneNumber:driver.driverPhoneNumber||'',
    licensePlateNumber:driver.licensePlateNumber||'',
    containerNumber:driver.containerNumber||'',
    sealNumber:driver.sealNumber||''
  }));
  const firstDriver=drivers[0]||{};
  salesProjectTasks.forEach(entry=>{
    if((entry.groupId||entry.id)!==groupKey)return;
    entry.clientCompanyName=nextDraft.clientCompany||'';
    entry.clientDisplayName=nextDraft.clientName||'';
    entry.destinationCountry=nextDraft.destinationCountry||entry.destinationCountry||'';
    entry.items=updatedItems.map(item=>({...item}));
    entry.pickupUpdate={
      ...(entry.pickupUpdate||{}),
      drivers:drivers.map(driver=>({...driver})),
      driverName:firstDriver.driverName||'',
      driverPhoneNumber:firstDriver.driverPhoneNumber||'',
      licensePlateNumber:firstDriver.licensePlateNumber||'',
      containerNumber:firstDriver.containerNumber||'',
      sealNumber:firstDriver.sealNumber||''
    };
    entry.logisticsUpdate={
      ...(entry.logisticsUpdate||{}),
      vesselName:nextDraft.vesselName||'',
      billOfLadingNumber:nextDraft.vesselBookingNumber||'',
      bookingNumber:nextDraft.vesselBookingNumber||'',
      shippingCompany:nextDraft.shippingCompany||'',
      shippingLine:nextDraft.shippingCompany||'',
      proformaEtd:nextDraft.etd||''
    };
    entry.finalDeliveryUpdate={
      ...(entry.finalDeliveryUpdate||{}),
      destinationCountry:nextDraft.destinationCountry||'',
      destinationPort:nextDraft.destinationPort||'',
      eta:nextDraft.eta||''
    };
  });
  keyInfoEditMode=false;
  keyInfoDraft=buildTaskKeyInfoDraft(rep);
  save();
  renderTaskKeyInfoModal();
}
function closeTaskKeyInfoModal(){keyInfoEditMode=false;keyInfoDraft=null;$('#keyInfoModal').classList.remove('show')}
function syncShippingOrderToWorkspace(groupKey,shippingOrder={}){
  if(!shippingOrder?.shippingOrderDataUrl||!shippingOrder?.shippingOrderName)return;
  const workspace=getTaskWorkspace(groupKey);
  const logisticsFolder=ensureWorkspaceFolder(workspace,LOGISTICS_FOLDER_NAME);
  const existingFile=workspace.files.find(file=>file.itemType==='file'&&(file.parentId||'root')===logisticsFolder.id&&(file.sourceTag||'')==='logisticsShippingOrder');
  if(existingFile){
    existingFile.name=shippingOrder.shippingOrderName;
    existingFile.by=shippingOrder.shippingOrderUploadedBy||me?.u||existingFile.by;
    existingFile.time=shippingOrder.shippingOrderUploadedAt||nowStamp();
    existingFile.kind='Shipping Order';
    existingFile.dataUrl=shippingOrder.shippingOrderDataUrl;
    existingFile.text='';
    return existingFile;
  }
  const fileRecord={
    id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    name:shippingOrder.shippingOrderName,
    itemType:'file',
    parentId:logisticsFolder.id,
    by:shippingOrder.shippingOrderUploadedBy||me?.u||'System',
    time:shippingOrder.shippingOrderUploadedAt||nowStamp(),
    kind:'Shipping Order',
    dataUrl:shippingOrder.shippingOrderDataUrl,
    text:'',
    sourceTag:'logisticsShippingOrder'
  };
  workspace.files.push(fileRecord);
  return fileRecord;
}
function syncBillOfLadingToWorkspace(groupKey,billOfLading={}){
  if(!billOfLading?.billOfLadingDataUrl||!billOfLading?.billOfLadingName)return;
  const workspace=getTaskWorkspace(groupKey);
  const logisticsFolder=ensureWorkspaceFolder(workspace,LOGISTICS_FOLDER_NAME);
  const existingFile=workspace.files.find(file=>file.itemType==='file'&&(file.parentId||'root')===logisticsFolder.id&&(file.sourceTag||'')==='logisticsBillOfLading');
  if(existingFile){
    existingFile.name=billOfLading.billOfLadingName;
    existingFile.by=billOfLading.billOfLadingUploadedBy||me?.u||existingFile.by;
    existingFile.time=billOfLading.billOfLadingUploadedAt||nowStamp();
    existingFile.kind='Bill of Lading';
    existingFile.dataUrl=billOfLading.billOfLadingDataUrl;
    existingFile.text='';
    return existingFile;
  }
  const fileRecord={
    id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    name:billOfLading.billOfLadingName,
    itemType:'file',
    parentId:logisticsFolder.id,
    by:billOfLading.billOfLadingUploadedBy||me?.u||'System',
    time:billOfLading.billOfLadingUploadedAt||nowStamp(),
    kind:'Bill of Lading',
    dataUrl:billOfLading.billOfLadingDataUrl,
    text:'',
    sourceTag:'logisticsBillOfLading'
  };
  workspace.files.push(fileRecord);
  return fileRecord;
}
function workspaceLinkedFileDataUrl(item,task){
  if(item?.dataUrl)return item.dataUrl;
  if(!item?.sourceTag)return '';
  const rep=representativeTask(task)||task;
  if(item.sourceTag==='procurementDocument')return currentProcurementUpdate(rep)?.documentDataUrl||'';
  if(item.sourceTag==='logisticsShippingOrder')return currentLogisticsUpdate(rep)?.shippingOrderDataUrl||'';
  if(item.sourceTag==='logisticsBillOfLading')return currentFinalDeliveryUpdate(rep)?.billOfLadingDataUrl||'';
  return '';
}
function syncProcurementDocumentToWorkspace(groupKey,procurementUpdate={}){
  if(!procurementUpdate?.documentDataUrl||!procurementUpdate?.documentName)return;
  const workspace=getTaskWorkspace(groupKey);
  const procurementFolder=ensureWorkspaceFolder(workspace,PROCUREMENT_FOLDER_NAME);
  const existingFile=workspace.files.find(file=>file.itemType==='file'&&(file.parentId||'root')===procurementFolder.id&&(file.sourceTag||'')==='procurementDocument');
  if(existingFile){
    existingFile.name=procurementUpdate.documentName;
    existingFile.by=procurementUpdate.documentUploadedBy||me?.u||existingFile.by;
    existingFile.time=procurementUpdate.documentUploadedAt||nowStamp();
    existingFile.kind='Procurement Document';
    existingFile.dataUrl='';
    existingFile.linkedDocumentGroupId=groupKey;
    existingFile.text='';
    return existingFile;
  }
  const fileRecord={
    id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    name:procurementUpdate.documentName,
    itemType:'file',
    parentId:procurementFolder.id,
    by:procurementUpdate.documentUploadedBy||me?.u||'System',
    time:procurementUpdate.documentUploadedAt||nowStamp(),
    kind:'Procurement Document',
    dataUrl:'',
    linkedDocumentGroupId:groupKey,
    text:'',
    sourceTag:'procurementDocument'
  };
  workspace.files.push(fileRecord);
  return fileRecord;
}
function clearProcurementDocumentFromProject(task){
  if(!task)return;
  const groupKey=task.groupId||task.id;
  salesProjectTasks.forEach(entry=>{
    if((entry.groupId||entry.id)!==groupKey)return;
    entry.procurementUpdate={
      ...(entry.procurementUpdate||{}),
      documentName:'',
      documentDataUrl:'',
      documentUploadedBy:'',
      documentUploadedAt:'',
      documentWorkspaceFileId:''
    };
  });
  const draft=getTaskRoomDraft(groupKey).procurement||{};
  draft.pendingDocumentName='';
  draft.pendingDocumentDataUrl='';
  getTaskRoomDraft(groupKey).procurement=draft;
}

function taskCoreParticipants(task){
  const group=groupTasks(task.groupId);
  const manufacturingNames=manufacturingTasks
    .filter(t=>t.linkedSalesGroupId===task.groupId)
    .flatMap(t=>[t.assignedTo]);
  const procurementNames=procurementTasks
    .filter(t=>t.linkedSalesGroupId===task.groupId)
    .flatMap(t=>[t.assignedTo]);
  const logisticsNames=logisticsTasks
    .filter(t=>t.linkedSalesGroupId===task.groupId)
    .flatMap(t=>[t.assignedTo]);
  return [...new Set([task.createdBy,...group.map(t=>t.assignedTo),...departmentProjectUsers(task),...manufacturingNames,...procurementNames,...logisticsNames])];
}
function workspaceParticipants(task){
  const workspace=getTaskWorkspace(task.groupId);
  const extraParticipants=Array.isArray(workspace.extraParticipants)?workspace.extraParticipants:[];
  return [...new Set([...taskCoreParticipants(task),...extraParticipants])];
}
function currentTaskRoom(){
  const task=salesProjectTasks.find(t=>t.id===currentTaskRoomId);
  if(!task||!canAccessSalesTask(task))return null;
  return task;
}
function getTaskRoomDraft(groupId){
  const key=groupId||'root';
  if(!taskRoomDrafts[key])taskRoomDrafts[key]={procurement:{},manufacturing:{},logistics:{},pickup:{},finalDelivery:{}};
  if(!taskRoomDrafts[key].procurement)taskRoomDrafts[key].procurement={};
  if(!taskRoomDrafts[key].manufacturing)taskRoomDrafts[key].manufacturing={};
  if(!taskRoomDrafts[key].logistics)taskRoomDrafts[key].logistics={};
  if(!taskRoomDrafts[key].pickup)taskRoomDrafts[key].pickup={};
  if(!taskRoomDrafts[key].finalDelivery)taskRoomDrafts[key].finalDelivery={};
  return taskRoomDrafts[key];
}
function clearTaskRoomDraft(groupId,section='all'){
  const key=groupId||'root';
  if(!taskRoomDrafts[key])return;
  if(section==='all'){delete taskRoomDrafts[key];return;}
  taskRoomDrafts[key][section]={};
}
function getUserRecord(username){return all().find(u=>u.u===username)||null}
function chatUserMeta(username){
  const user=getUserRecord(username);
  if(!user)return '';
  return displayUserMeta(user);
}
function filterTaskWorkspace(query=''){
  currentTaskSearch=query;
  const q=query.trim().toLowerCase();
  const messages=[...$$('.searchableTaskMessage')];
  messages.forEach(node=>node.classList.remove('searchHit'));
  if(!q)return;
  const match=messages.find(node=>((node.dataset.search||'').toLowerCase().includes(q)));
  if(match){
    match.classList.add('searchHit');
    match.scrollIntoView({behavior:'smooth',block:'center'});
  }
}
function syncTaskWorkspaceUI(){
  const searchInput=$('#taskSearchInput');
  const searchWrap=$('#taskSearchWrap');
  const chatBox=$('#chatMessagesBox');
  if(searchInput){
    searchInput.value=currentTaskSearch;
    const syncExpanded=()=>searchWrap?.classList.toggle('expanded',!!searchInput.value.trim()||document.activeElement===searchInput);
    searchInput.oninput=e=>{
      const value=e.target.value;
      filterTaskWorkspace(value);
      syncExpanded();
      if(!value.trim()&&chatBox)chatBox.scrollTop=chatBox.scrollHeight;
    };
    searchInput.onfocus=syncExpanded;
    searchInput.onblur=()=>{
      setTimeout(()=>{
        syncExpanded();
        if(!searchInput.value.trim()&&chatBox)chatBox.scrollTop=chatBox.scrollHeight;
      },0);
    };
    syncExpanded();
  }
  filterTaskWorkspace(currentTaskSearch);
  if(chatBox&&!currentTaskSearch.trim())chatBox.scrollTop=chatBox.scrollHeight;
}
function canEditTaskParticipants(){
  return isFullAccessUser() || (me?.position||'')==='Manager';
}
function editableTaskParticipants(task){
  return users.filter(u=>u.role!=='Client' && (u.position||'')==='Manager');
}
function openParticipantsModal(){
  const task=currentTaskRoom();
  if(!task)return;
  const participants=workspaceParticipants(task);
  $('#participantsModalTitle').textContent=tr('viewParticipants');
  $('#participantsAddBtn').textContent=tr('editParticipants');
  $('#participantsAddBtn').classList.toggle('hide',!canEditTaskParticipants());
  $('#participantsBody').innerHTML=`<div class="participantList">${participants.map(name=>{const user=getUserRecord(name)||{};const action=name!==me?.u?`<div class="participantCardActions"><button class="btn mini" onclick="openDirectChatFromParticipant('${name}')">${tr('privateMessage')}</button></div>`:'';return `<div class="participantCard"><b>${escapeHtml(name)}</b><small>${tr('participantOffice')}: ${escapeHtml(displayOffice(user.office||'-'))}</small><small>${tr('participantRole')}: ${escapeHtml(displayDept(user.dept||user.role||'-'))}</small><small>${tr('participantRank')}: ${escapeHtml(displayPosition(user.position||'-'))}</small>${action}</div>`}).join('')}</div>`;
  $('#participantsModal').classList.add('show');
}
function openEditParticipantsModal(){
  const task=currentTaskRoom();
  if(!task||!canEditTaskParticipants())return;
  const workspace=getTaskWorkspace(task.groupId);
  const coreParticipants=new Set(taskCoreParticipants(task));
  const extraParticipants=new Set(Array.isArray(workspace.extraParticipants)?workspace.extraParticipants:[]);
  const managers=editableTaskParticipants(task).sort((a,b)=>a.u.localeCompare(b.u));
  const coreHtml=[...coreParticipants].map(name=>{const user=getUserRecord(name)||{};return `<label class="managerOption"><input type="checkbox" checked disabled><span><b>${escapeHtml(name)}</b><small>${escapeHtml(displayUserMeta(user))} · ${tr('coreParticipant')}</small></span></label>`}).join('');
  const extraHtml=managers.filter(user=>!coreParticipants.has(user.u)).map(user=>`<label class="managerOption"><input type="checkbox" data-extra="1" value="${user.u}" ${extraParticipants.has(user.u)?'checked':''}><span><b>${escapeHtml(user.u)}</b><small>${escapeHtml(displayUserMeta(user))} · ${tr('extraParticipant')}</small></span></label>`).join('');
  $('#editParticipantsList').innerHTML=(coreHtml+extraHtml)||`<p class="muted">${tr('noData')}</p>`;
  $('#editParticipantsMsg').style.display='none';
  $('#editParticipantsModal').classList.add('show');
}
function closeParticipantsModal(){$('#participantsModal').classList.remove('show')}
function closeEditParticipantsModal(){$('#editParticipantsModal').classList.remove('show')}
function saveEditedParticipants(){
  const task=currentTaskRoom();
  if(!task)return;
  const workspace=getTaskWorkspace(task.groupId);
  workspace.extraParticipants=[...$$('#editParticipantsList input[data-extra="1"]:checked')].map(x=>x.value);
  save();
  showMsg($('#editParticipantsMsg'),tr('participantUpdated'));
  setTimeout(()=>{
    closeEditParticipantsModal();
    renderAdmin('taskRoom');
    openParticipantsModal();
  },350);
}
function openAddParticipantModal(){
  const task=currentTaskRoom();
  if(!task|| (me?.position||'')!=='Manager')return;
  const currentParticipants=new Set(workspaceParticipants(task));
  const candidateManagers=users.filter(u=>(u.position||'')==='Manager' && !currentParticipants.has(u.u));
  $('#addParticipantList').innerHTML=candidateManagers.length?candidateManagers.map(u=>`<label class="managerOption"><input type="checkbox" value="${u.u}"><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(displayDept(u.dept||u.role||'-'))} · ${escapeHtml(displayOffice(u.office||'-'))}</small></span></label>`).join(''):`<p class="muted">${tr('noManagersToAdd')}</p>`;
  $('#addParticipantMsg').style.display='none';
  $('#addParticipantSubmit').disabled=!candidateManagers.length;
  $('#addParticipantModal').classList.add('show');
}
function closeAddParticipantModal(){$('#addParticipantModal').classList.remove('show')}
function openDirectChatFromParticipant(username){
  activeDirectChatUser=username;
  closeParticipantsModal();
  openGlobalChat(false);
}
function escapeHtml(value=''){return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
function taskFolderChildren(workspace,parentId='root'){return workspace.files.filter(item=>(item.parentId||'root')===parentId&&item.itemType==='folder').sort((a,b)=>a.name.localeCompare(b.name))}
function taskFolderItems(workspace,parentId='root'){return workspace.files.filter(item=>(item.parentId||'root')===parentId).sort((a,b)=>{const aRank=a.itemType==='folder'?0:1;const bRank=b.itemType==='folder'?0:1;return aRank-bRank||a.name.localeCompare(b.name)})}
function workspaceRootLabel(){const task=currentTaskRoom();return task?.title||tr('rootFolder')}
function folderTrail(workspace,folderId='root'){
  const trail=[];
  let current=folderId;
  while(current&&current!=='root'){
    const folder=workspace.files.find(item=>item.id===current&&item.itemType==='folder');
    if(!folder)break;
    trail.unshift({id:folder.id,name:folder.name});
    current=folder.parentId||'root';
  }
  return [{id:'root',name:workspaceRootLabel()},...trail];
}
function isFolderExpanded(folderId){return expandedWorkspaceFolders[folderId]!==false}
function toggleWorkspaceFolder(event,folderId){event.stopPropagation();expandedWorkspaceFolders[folderId]=!isFolderExpanded(folderId);renderAdmin('taskRoom')}
function ensureFolderTrailExpanded(workspace,folderId){
  let current=folderId;
  while(current&&current!=='root'){
    expandedWorkspaceFolders[current]=true;
    const folder=workspace.files.find(item=>item.id===current&&item.itemType==='folder');
    current=folder?.parentId||'root';
  }
}
function renderFolderTree(workspace,parentId='root',depth=0){
  return taskFolderChildren(workspace,parentId).map(folder=>{
    const hasChildren=taskFolderChildren(workspace,folder.id).length>0;
    const expanded=isFolderExpanded(folder.id);
    const childCount=workspace.files.filter(item=>(item.parentId||'root')===folder.id).length;
    return `<div class="treeNode ${currentWorkspaceFolderId===folder.id?'active':''}" style="padding-left:${12+depth*16}px" onclick="openWorkspaceFolder('${folder.id}')" ondragover="event.preventDefault()" ondrop="dropWorkspaceItem(event,'${folder.id}')"><span class="treeToggle ${hasChildren?'':'treeToggleBlank'}" onclick="${hasChildren?`toggleWorkspaceFolder(event,'${folder.id}')`:'event.stopPropagation()'}">${hasChildren?(expanded?'▾':'▸'):''}</span><span class="treeFolderIcon">📁</span><span class="treeLabel">${escapeHtml(cl37FolderLabel(folder.name))}</span><span class="treeItemCount">${childCount}</span></div>${hasChildren&&expanded?renderFolderTree(workspace,folder.id,depth+1):''}`
  }).join('');
}
function workspaceItemPath(workspace,item){
  const trail=folderTrail(workspace,item?.parentId||'root');
  return trail.map(part=>part.name).join(' / ');
}
function workspaceItemTimestamp(item){
  const parsed=Date.parse(item?.time||'');
  return Number.isNaN(parsed)?0:parsed;
}
function workspaceVisibleItems(workspace){
  const q=workspaceFileSearch.trim().toLowerCase();
  const source=q
    ? workspace.files.filter(item=>`${item.name||''} ${item.kind||''} ${item.by||''} ${item.text||''} ${workspaceItemPath(workspace,item)}`.toLowerCase().includes(q))
    : taskFolderItems(workspace,currentWorkspaceFolderId);
  return [...source].sort((a,b)=>{
    const folderRank=(a.itemType==='folder'?0:1)-(b.itemType==='folder'?0:1);
    if(folderRank)return folderRank;
    if(workspaceSortMode==='newest')return workspaceItemTimestamp(b)-workspaceItemTimestamp(a)||(a.name||'').localeCompare(b.name||'');
    if(workspaceSortMode==='type')return String(a.itemType==='folder'?'Folder':a.kind||'File').localeCompare(String(b.itemType==='folder'?'Folder':b.kind||'File'))||(a.name||'').localeCompare(b.name||'');
    return (a.name||'').localeCompare(b.name||'',undefined,{numeric:true,sensitivity:'base'});
  });
}
function openWorkspaceFolder(folderId='root',fromHistory=false){
  const task=currentTaskRoom();
  if(!task)return;
  const workspace=getTaskWorkspace(task.groupId);
  const validFolder=folderId==='root'||workspace.files.some(item=>item.id===folderId&&item.itemType==='folder');
  const nextFolder=validFolder?folderId:'root';
  ensureFolderTrailExpanded(workspace,nextFolder);
  if(!fromHistory){
    workspaceNavHistory=workspaceNavHistory.slice(0,workspaceNavIndex+1);
    if(workspaceNavHistory[workspaceNavIndex]!==nextFolder){
      workspaceNavHistory.push(nextFolder);
      workspaceNavIndex=workspaceNavHistory.length-1;
    }
  }
  currentWorkspaceFolderId=nextFolder;
  workspaceFileSearch='';
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function workspaceGoBack(){
  if(workspaceNavIndex<=0)return;
  workspaceNavIndex--;
  openWorkspaceFolder(workspaceNavHistory[workspaceNavIndex]||'root',true);
}
function workspaceGoForward(){
  if(workspaceNavIndex>=workspaceNavHistory.length-1)return;
  workspaceNavIndex++;
  openWorkspaceFolder(workspaceNavHistory[workspaceNavIndex]||'root',true);
}
function workspaceGoUp(){
  const task=currentTaskRoom();
  if(!task||currentWorkspaceFolderId==='root')return;
  const workspace=getTaskWorkspace(task.groupId);
  const folder=workspace.files.find(item=>item.id===currentWorkspaceFolderId&&item.itemType==='folder');
  openWorkspaceFolder(folder?.parentId||'root');
}
function setWorkspaceFileSearch(value){
  workspaceFileSearch=String(value||'');
  workspaceSearchCursor=workspaceFileSearch.length;
  workspaceSearchRefocus=true;
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function clearWorkspaceFileSearch(){
  workspaceFileSearch='';
  workspaceSearchCursor=0;
  workspaceSearchRefocus=true;
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function setWorkspaceSortMode(value){
  workspaceSortMode=['name','newest','type'].includes(value)?value:'name';
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function expandAllWorkspaceFolders(){
  const task=currentTaskRoom();if(!task)return;
  getTaskWorkspace(task.groupId).files.filter(item=>item.itemType==='folder').forEach(item=>expandedWorkspaceFolders[item.id]=true);
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function collapseAllWorkspaceFolders(){
  const task=currentTaskRoom();if(!task)return;
  getTaskWorkspace(task.groupId).files.filter(item=>item.itemType==='folder').forEach(item=>expandedWorkspaceFolders[item.id]=false);
  ensureFolderTrailExpanded(getTaskWorkspace(task.groupId),currentWorkspaceFolderId);
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function focusWorkspaceFolderName(){
  workspaceNewFolderOpen=true;
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  setTimeout(()=>$('#workspaceFolderName')?.focus(),0);
}
function closeWorkspaceNewFolder(){
  workspaceNewFolderOpen=false;
  renderAdmin('taskRoom',{preserveScroll:true,animate:false});
}
function triggerWorkspaceUpload(){
  $('#workspaceFileInput')?.click();
}
function workspaceDragOver(event){
  event.preventDefault();
  event.currentTarget?.classList.add('dragOver');
}
function workspaceDragLeave(event){
  if(event.currentTarget&&!event.currentTarget.contains(event.relatedTarget))event.currentTarget.classList.remove('dragOver');
}
async function workspaceDropZoneDrop(event){
  event.preventDefault();
  event.currentTarget?.classList.remove('dragOver');
  const task=currentTaskRoom();
  if(!task)return;
  const workspace=getTaskWorkspace(task.groupId);
  const localFiles=[...(event.dataTransfer?.files||[])];
  if(localFiles.length){
    for(const file of localFiles){
      workspace.files.push({id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name:file.name,itemType:'file',parentId:currentWorkspaceFolderId,by:me.u,time:nowStamp(),kind:file.type||'File',dataUrl:await readFileAsDataUrl(file),text:''});
    }
    save();
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    return;
  }
  dropWorkspaceItem(event,currentWorkspaceFolderId);
}
function syncFileExplorerUI(){
  if(page!=='taskRoom')return;
  const input=$('#workspaceFileSearchInput');
  if(input){
    input.value=workspaceFileSearch;
    if(workspaceSearchRefocus){
      workspaceSearchRefocus=false;
      setTimeout(()=>{input.focus();const pos=Math.min(workspaceSearchCursor,input.value.length);input.setSelectionRange?.(pos,pos)},0);
    }
  }
}
function startWorkspaceDrag(event,itemId){dragWorkspaceItemId=itemId;event.dataTransfer.setData('text/plain',itemId)}
function isDescendantFolder(workspace,folderId,targetFolderId){
  let current=targetFolderId;
  while(current&&current!=='root'){
    if(current===folderId)return true;
    const folder=workspace.files.find(item=>item.id===current&&item.itemType==='folder');
    current=folder?.parentId||'root';
  }
  return false;
}
function dropWorkspaceItem(event,targetFolderId='root'){
  event.preventDefault();
  const task=currentTaskRoom();
  if(!task)return;
  const workspace=getTaskWorkspace(task.groupId);
  const itemId=event.dataTransfer.getData('text/plain')||dragWorkspaceItemId;
  const item=workspace.files.find(file=>file.id===itemId);
  if(!item)return;
  if(item.id===targetFolderId)return;
  if(item.itemType==='folder'&&isDescendantFolder(workspace,item.id,targetFolderId))return;
  item.parentId=targetFolderId;
  save();
  currentWorkspaceFolderId=targetFolderId;
  renderAdmin('taskRoom');
}
function workspaceSubtreeItems(workspace,itemId){
  const items=[];
  const walk=id=>{
    const node=workspace.files.find(file=>file.id===id);
    if(node)items.push(node);
    workspace.files.filter(file=>(file.parentId||'root')===id).forEach(child=>walk(child.id));
  };
  walk(itemId);
  return items;
}
function clearLogisticsShippingOrderFromProject(task){
  if(!task)return;
  const groupKey=task.groupId||task.id;
  salesProjectTasks.forEach(entry=>{
    if((entry.groupId||entry.id)!==groupKey)return;
    entry.logisticsUpdate={
      ...(entry.logisticsUpdate||{}),
      shippingOrderName:'',
      shippingOrderDataUrl:'',
      shippingOrderUploadedBy:'',
      shippingOrderUploadedAt:'',
      shippingOrderWorkspaceFileId:''
    };
  });
  const draft=getTaskRoomDraft(groupKey).logistics||{};
  draft.pendingShippingOrderName='';
  draft.pendingShippingOrderDataUrl='';
  getTaskRoomDraft(groupKey).logistics=draft;
}
function deleteWorkspaceItemRecursive(workspace,itemId){
  workspace.files.filter(file=>(file.parentId||'root')===itemId).forEach(child=>deleteWorkspaceItemRecursive(workspace,child.id));
  workspace.files=workspace.files.filter(file=>file.id!==itemId);
}
function clientVisibleTasks(){
  const seen=new Set();
  return salesProjectTasks.filter(t=>t.clientAccount===me?.u).filter(t=>{
    const key=t.groupId||t.id;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function canChatWithUser(other){
  if(!other||other.u===me?.u)return false;
  if(isClientUser()){
    return other.dept==='Sales' && salesProjectTasks.some(t=>t.clientAccount===me?.u && t.createdBy===other.u);
  }
  if(other.role==='Client'){
    return isSalesUser() && salesProjectTasks.some(t=>t.clientAccount===other.u && t.createdBy===me?.u);
  }
  return true;
}
function directChatUsers(){return all().filter(canChatWithUser)}
function directChatThreadId(a,b){return [a,b].sort().join('__')}
function getDirectChatThread(otherUser){const id=directChatThreadId(me.u,otherUser);if(!directChats[id])directChats[id]=[];return directChats[id]}
function getUserDirectReadMap(){
  if(!me?.u)return {};
  if(!directChatReadState[me.u])directChatReadState[me.u]={};
  return directChatReadState[me.u];
}
function getDirectUnreadCount(){
  if(!me?.u)return 0;
  const readMap=getUserDirectReadMap();
  return Object.entries(directChats).reduce((count,[threadId,messages])=>{
    if(!threadId.split('__').includes(me.u) || !Array.isArray(messages) || !messages.length)return count;
    const lastMessage=messages[messages.length-1];
    if(lastMessage.sender===me.u)return count;
    const seenCount=readMap[threadId]||0;
    return count + (messages.length>seenCount ? 1 : 0);
  },0);
}
function getUserGroupReadMap(){
  if(!me?.u)return {};
  if(!groupChatReadState[me.u])groupChatReadState[me.u]={};
  return groupChatReadState[me.u];
}
function canAccessGroupChat(group){
  return Array.isArray(group?.members)&&group.members.includes(me?.u);
}
function userGroupChats(){
  return Object.values(groupChats).filter(canAccessGroupChat);
}
function getGroupChatThread(groupId){
  const group=groupChats[groupId];
  if(!group)return [];
  if(!Array.isArray(group.messages))group.messages=[];
  return group.messages;
}
function groupChatLastActivity(group){
  const thread=getGroupChatThread(group.id);
  const lastMessage=thread[thread.length-1];
  if(!lastMessage)return 0;
  const ts=String(lastMessage.id||'').split('-').pop();
  return Number(ts)||0;
}
function markGroupChatRead(groupId){
  if(!me?.u)return;
  const thread=getGroupChatThread(groupId);
  const readMap=getUserGroupReadMap();
  const nextCount=thread.length;
  if((readMap[groupId]||0)===nextCount){
    updateNotificationBadge();
    return;
  }
  readMap[groupId]=nextCount;
  groupChatReadState[me.u]=readMap;
  save();
  updateNotificationBadge();
}
function groupChatUnreadMessages(group){
  if(!group?.id)return 0;
  const seenCount=getUserGroupReadMap()[group.id]||0;
  return getGroupChatThread(group.id).slice(seenCount).filter(msg=>msg.sender!==me.u).length;
}
function getGroupUnreadCount(){
  return userGroupChats().reduce((count,group)=>count+(groupChatUnreadMessages(group)>0?1:0),0);
}
function canRemoveGroupMembers(group){
  return group?.createdBy===me?.u;
}
function canDeleteGroup(group){
  return group?.createdBy===me?.u;
}
function groupAddableUsers(group){
  return directChatUsers().filter(user=>!(group.members||[]).includes(user.u));
}
function openGroupMembersModal(groupId){
  const group=groupChats[groupId];
  if(!group||!canAccessGroupChat(group))return;
  const canRemove=canRemoveGroupMembers(group);
  groupMembersSearch='';
  const title=$('#groupMembersModal .modalTop h2');
  if(title)title.textContent=tr('groupInfo');
  $('#groupMembersSub').textContent=`${group.name||tr('groupChat')} · ${L==='zh'?(group.members||[]).length+' 名成员':(group.members||[]).length+' members'} · ${tr('groupAdmin')}: ${group.createdBy}`;
  $('#groupMembersCurrent').innerHTML=(group.members||[]).map(name=>{const user=getUserRecord(name)||{};const removable=canRemove&&name!==group.createdBy?`<button type="button" class="btn mini alt" onclick="removeGroupMember('${group.id}','${name}')">${tr('removeFromGroup')}</button>`:`<span class="role">${name===group.createdBy?tr('groupAdmin'):tr('groupMembers')}</span>`;return `<div class="row"><span><b>${escapeHtml(name)}</b><br><span class="muted">${escapeHtml(displayUserMeta(user))}</span></span><span>${removable}</span></div>`}).join('')||`<p class="muted">${tr('noData')}</p>`;
  const addForm=$('#groupMembersAddForm');
  if(addForm)addForm.classList.toggle('hide',!canRemove);
  if(canRemove){
    const candidates=groupAddableUsers(group);
    $('#groupMembersAddList').innerHTML=candidates.length?candidates.map(user=>`<label class="managerOption searchableGroupMemberOption" data-search="${escapeHtml(`${user.u} ${user.office||''} ${user.dept||user.role||''} ${user.position||''}`)}"><input type="checkbox" value="${user.u}"><span><b>${escapeHtml(user.u)}</b><small>${escapeHtml(displayUserMeta(user))}</small></span></label>`).join(''):`<p class="muted">${tr('noUsersToAdd')}</p>`;
  }
  $('#groupMembersMsg').style.display='none';
  $('#groupMembersModal').classList.add('show');
  if(canRemove)syncGroupMembersSearchUI();
}
function closeGroupMembersModal(){$('#groupMembersModal').classList.remove('show')}
function syncGroupMembersSearchUI(){
  const input=$('#groupMembersSearchInput');
  const wrap=$('#groupMembersSearchWrap');
  if(!input||!wrap)return;
  input.value=groupMembersSearch;
  const syncExpanded=()=>wrap.classList.toggle('expanded',!!input.value.trim()||document.activeElement===input);
  const runFilter=()=>{
    const q=(input.value||'').trim().toLowerCase();
    groupMembersSearch=input.value||'';
    let visible=0;
    $$('.searchableGroupMemberOption').forEach(node=>{
      const hit=!q||String(node.dataset.search||'').toLowerCase().includes(q);
      node.style.display=hit?'':'none';
      if(hit)visible++;
    });
    syncExpanded();
  };
  wrap.onclick=e=>{if(e.target!==input){wrap.classList.add('expanded');input.focus();}};
  input.oninput=runFilter;
  input.onfocus=syncExpanded;
  input.onblur=()=>setTimeout(syncExpanded,0);
  runFilter();
}
function removeGroupMember(groupId,username){
  const group=groupChats[groupId];
  if(!group||!canRemoveGroupMembers(group)||username===group.createdBy)return;
  group.members=(group.members||[]).filter(name=>name!==username);
  save();
  showMsg($('#groupMembersMsg'),tr('groupMembersUpdated'));
  renderGlobalChat();
  openGroupMembersModal(groupId);
}
function deleteGroupChat(groupId){
  const group=groupChats[groupId];
  if(!group||!canDeleteGroup(group))return;
  openConfirm(tr('confirmDeleteGroup'),()=>{
    delete groupChats[groupId];
    Object.keys(groupChatReadState).forEach(username=>{
      if(groupChatReadState[username]&&groupId in groupChatReadState[username]) delete groupChatReadState[username][groupId];
    });
    if(activeDirectChatUser===`grp:${groupId}`) activeDirectChatUser=null;
    closeGroupMembersModal();
    save();
    renderGlobalChat();
  });
}
function markDirectThreadRead(otherUser){
  if(!me?.u||!otherUser)return;
  const threadId=directChatThreadId(me.u,otherUser);
  const messages=directChats[threadId]||[];
  const readMap=getUserDirectReadMap();
  const nextCount=messages.length;
  if((readMap[threadId]||0)===nextCount){
    updateNotificationBadge();
    return;
  }
  readMap[threadId]=nextCount;
  directChatReadState[me.u]=readMap;
  save();
  updateNotificationBadge();
}
function dueSoonVisibleTasks(){
  const base=isClientUser()?clientVisibleTasks():salesProjectTasks.filter(t=>canAccessSalesTask(t));
  const today=new Date();
  today.setHours(0,0,0,0);
  const soon=new Date(today);
  soon.setDate(today.getDate()+3);
  const seen=new Set();
  return base
    .filter(task=>{
      if(task.status==='Completed'||!task.deadline)return false;
      const date=new Date(task.deadline);
      return !Number.isNaN(date.getTime())&&date>=today&&date<=soon;
    })
    .filter(task=>{
      const key=task.groupId||task.id;
      if(seen.has(key))return false;
      seen.add(key);
      return true;
    });
}
function dueSoonNotificationKey(task){
  return `${task.id||task.groupId||task.projectId||'task'}|${task.deadline||''}`;
}
function activeDueSoonNotificationTasks(){
  return dueSoonVisibleTasks().filter(task=>!clearedDueSoonNotifications.includes(dueSoonNotificationKey(task)));
}
function clearDueSoonNotifications(keys=[]){
  if(!keys.length)return;
  clearedDueSoonNotifications=[...new Set([...clearedDueSoonNotifications,...keys])];
  save();
  updateNotificationBell();
}
function clearVisibleDueSoonNotifications(){
  clearDueSoonNotifications(activeDueSoonNotificationTasks().map(dueSoonNotificationKey));
}
function systemNotifications(){
  const items=[];
  if((isFullAccessUser()||isSalesUser())&&reqs.length)items.push({icon:'📥',title:`${reqs.length} ${tr('pendingRequestsNote')}`,meta:tr('requests')});
  const unreadChats=getDirectUnreadCount()+getGroupUnreadCount();
  if(unreadChats)items.push({icon:'💬',title:`${unreadChats} ${tr('unreadChatsNote')}`,meta:tr('accountChat')});
  const pendingAssignments=pendingWorkerAssignmentTasks();
  if(pendingAssignments.length)items.push({icon:'🔔',title:`${pendingAssignments.length} ${tr('pendingAssignmentNote')}`,meta:pendingAssignments.slice(0,2).map(task=>`${task.projectId} · ${task.title}`).join(' / '),persistent:true,clearable:false});
  const assignedToYou=activeAssignedManufacturingNotificationTasks();
  if(assignedToYou.length)items.push({icon:isProcurementUser()?'🛒':'🧑‍🏭',title:`${assignedToYou.length} ${tr('assignedToYouNote')}`,meta:assignedToYou.slice(0,2).map(task=>`${task.salesProjectId||task.title} · ${task.createdBy}`).join(' / '),clearable:true,clearHandler:'clearVisibleAssignedManufacturingNotifications()'});
  const logisticsMilestones=activeLogisticsMilestoneNotifications();
  if(logisticsMilestones.length)items.push(...logisticsMilestones.map(alert=>({icon:'🚚',title:alert.kind==='completed'?`${alert.projectId} · ${tr('logisticsCompletedNotice')}`:`${alert.projectId} · ${alert.threshold}% · ${tr('logisticsMilestoneNotice')}`,meta:logisticsMilestoneAlertMeta(alert),clearable:true,clearHandler:`clearLogisticsMilestoneNotification('${alert.id}')`})));
  const confirmedInvolvement=activeConfirmedManufacturingNotificationTasks();
  if(confirmedInvolvement.length)items.push(...confirmedInvolvement.map(task=>{const update=currentProcurementUpdate(task);return {icon:'📦',title:`${task.projectId} · ${tr('procurementItemsOnWay')}`,meta:`${tr('procurementEta')}: ${update.deliveryDate||'-'}`,clearable:true,clearHandler:`clearConfirmedManufacturingNotification('${confirmedManufacturingNotificationKey(task)}')`};}));
  const pickupReady=activePickupReadyNotificationTasks();
  if(pickupReady.length)items.push(...pickupReady.map(task=>({icon:'📦',title:`${task.projectId} · ${tr('pickupReadyNotice')}`,meta:`${tr('pickupReadyMeta')}: ${currentPickupUpdate(task)?.pickupDate||'-'}`,clearable:true,clearHandler:'clearVisiblePickupReadyNotifications()'})));
  const dueSoon=activeDueSoonNotificationTasks();
  if(dueSoon.length)items.push({icon:'⏰',title:`${dueSoon.length} ${tr('dueSoonNote')}`,meta:dueSoon.slice(0,2).map(task=>`${task.projectId} · ${task.title}`).join(' / '),clearable:true,clearHandler:'clearVisibleDueSoonNotifications()'});
  return items;
}
function notificationsHTML(){
  const items=systemNotifications();
  return items.length?`<div class="participantList">${items.map(item=>`<div class="participantCard"><div class="notificationCardHead"><b>${item.icon} ${escapeHtml(item.title)}</b>${item.clearable?`<button class="btn mini alt" type="button" onclick="${item.clearHandler||'clearVisibleDueSoonNotifications()'}">${tr('clearNotification')}</button>`:''}</div><small>${escapeHtml(item.meta||'')}</small></div>`).join('')}</div>`:`<p class="muted">${tr('noNotifications')}</p>`;
}
function updateNotificationBell(){
  const badge=$('#notifBadge');
  if(!badge)return;
  const count=systemNotifications().length;
  badge.textContent=count>99?'99+':String(count);
  badge.classList.toggle('hide',count===0);
  if($('#notificationsModal')?.classList.contains('show'))$('#notificationsBody').innerHTML=notificationsHTML();
}
function openNotifications(){
  $('#notificationsBody').innerHTML=notificationsHTML();
  $('#notificationsModal').classList.add('show');
}
function closeNotifications(){$('#notificationsModal').classList.remove('show')}
function pendingManagerAssignmentTasks(){
  return ongoingSalesJobsForCurrentManager().filter(task=>linkedDepartmentTasksForSalesTask(task.id).length===0);
}
function assignedManagerAssignmentTasks(){
  return ongoingSalesJobsForCurrentManager().filter(task=>linkedDepartmentTasksForSalesTask(task.id).length>0);
}
function renderManageAssignmentsDropdownMenu(){
  const menu=$('#manageAssignDropdownMenu');
  if(!menu)return;
  const pending=pendingManagerAssignmentTasks();
  const assigned=assignedManagerAssignmentTasks();
  menu.innerHTML=`<div class="manageAssignMenuSection">${tr('tasksAwaitingAssignment')}</div><button type="button" class="manageAssignMenuItem ${manageAssignmentsView==='pending'?'active':''}" onclick="openManageAssignmentsBucket('pending')"><span>${tr('yetToAssign')}</span><span class="manageAssignMenuCount">${pending.length}</span></button><div class="manageAssignMenuSection">${tr('assignedTasks')}</div><button type="button" class="manageAssignMenuItem ${manageAssignmentsView==='assigned'?'active':''}" onclick="openManageAssignmentsBucket('assigned')"><span>${tr('alreadyAssigned')}</span><span class="manageAssignMenuCount">${assigned.length}</span></button>`;
}
function closeManageAssignDropdown(){
  $('#manageAssignDropdown')?.classList.remove('open');
}
function toggleManageAssignDropdown(){
  const dropdown=$('#manageAssignDropdown');
  if(!dropdown)return;
  tasksDropdown?.classList.remove('open');
  renderManageAssignmentsDropdownMenu();
  dropdown.classList.toggle('open');
}
function openManageAssignmentsBucket(view='pending'){
  manageAssignmentsView=view;
  closeManageAssignDropdown();
  renderAdmin('manageAssign');
}
function updateManageAssignBadge(){
  const badge=$('#manageAssignBadge');
  if(!badge)return;
  const pending=isDepartmentAssignmentManager()?pendingManagerAssignmentTasks().length:0;
  badge.textContent=pending>99?'99+':String(pending);
  badge.classList.toggle('hide',pending===0);
  renderManageAssignmentsDropdownMenu();
}
function updateNotificationBadge(){
  const badge=$('#chatUnreadBadge');
  if(!badge)return;
  const count=getDirectUnreadCount()+getGroupUnreadCount();
  badge.textContent=count>99?'99+':String(count);
  badge.classList.toggle('hide',count===0);
  updateNotificationBell();
  updateManageAssignBadge();
}
function bindEnterToSend(textarea,form){
  if(!textarea||!form)return;
  textarea.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'&&!e.shiftKey){
      e.preventDefault();
      if(typeof form.requestSubmit==='function')form.requestSubmit();
      else form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
    }
  };
}
function directChatLastActivity(otherUser){
  if(!me?.u||!otherUser?.u)return 0;
  const thread=directChats[directChatThreadId(me.u,otherUser.u)]||[];
  const lastMessage=thread[thread.length-1];
  if(!lastMessage)return 0;
  const ts=String(lastMessage.id||'').split('-').pop();
  return Number(ts)||0;
}
function directChatUnreadForUser(otherUser){
  if(!me?.u||!otherUser?.u)return 0;
  const threadId=directChatThreadId(me.u,otherUser.u);
  const messages=directChats[threadId]||[];
  const seenCount=getUserDirectReadMap()[threadId]||0;
  return messages.slice(seenCount).filter(msg=>msg.sender!==me.u).length;
}
function directRecipientReadCount(otherUser){
  if(!otherUser?.u)return 0;
  return (directChatReadState[otherUser.u]||{})[directChatThreadId(me.u,otherUser.u)]||0;
}
function directMessageTicks(message,index,otherUser){
  if(message.sender!==me.u||!otherUser?.u)return '';
  const readCount=directRecipientReadCount(otherUser);
  const isRead=index<readCount;
  return `<span class="messageTicks ${isRead?'read':''}">${isRead?'✓✓':'✓'}</span>`;
}
function closeGroupChatActionMenus(){
  $$('.groupChatActionMenu.open').forEach(menu=>menu.classList.remove('open'));
  $$('.groupChatMoreBtn[aria-expanded="true"]').forEach(btn=>btn.setAttribute('aria-expanded','false'));
}
function toggleGroupChatActionMenu(event,groupId){
  event?.preventDefault?.();
  event?.stopPropagation?.();
  const menu=$(`#groupChatActionMenu-${groupId}`);
  const button=event?.currentTarget;
  if(!menu)return;
  const shouldOpen=!menu.classList.contains('open');
  closeGroupChatActionMenus();
  if(shouldOpen){menu.classList.add('open');button?.setAttribute('aria-expanded','true');}
}
function groupChatMemberCountLabel(group){
  const count=(group?.members||[]).length;
  return L==='zh'?`${count} 名成员`:`${count} ${count===1?'member':'members'}`;
}
if(!window.__cargoLinkGroupMenuCloseBound){
  window.__cargoLinkGroupMenuCloseBound=true;
  document.addEventListener('click',event=>{if(!event.target.closest('.groupChatMenuWrap'))closeGroupChatActionMenus();});
}
function renderGlobalChat(){
  const users=directChatUsers();
  const groups=userGroupChats();
  const query=directChatSearch.trim().toLowerCase();

  const directEntries=users
    .filter(user=>`${user.u} ${user.office||''} ${user.dept||user.role||''} ${user.position||''}`.toLowerCase().includes(query))
    .map(user=>({
      key:user.u,
      type:'direct',
      label:user.u,
      meta:displayUserMeta(user),
      user,
      unread:directChatUnreadForUser(user),
      activity:directChatLastActivity(user)
    }));

  const groupEntries=groups
    .filter(group=>`${group.name||''} ${(group.members||[]).join(' ')}`.toLowerCase().includes(query))
    .map(group=>({
      key:`grp:${group.id}`,
      type:'group',
      label:group.name||tr('groupChat'),
      meta:groupChatMemberCountLabel(group),
      group,
      unread:groupChatUnreadMessages(group),
      activity:groupChatLastActivity(group)
    }));

  const entries=[...groupEntries,...directEntries].sort((a,b)=>b.activity-a.activity || b.unread-a.unread || a.label.localeCompare(b.label));

  $('#globalChatTitle').textContent=tr('accountChat');
  $('#globalChatSub').textContent=tr('accountChatSub');

  if(!users.length && !groups.length){
    $('#globalChatBody').innerHTML=`<div class="globalChatEmpty">${tr('noOtherAccounts')}</div>`;
    return;
  }

  if(activeDirectChatUser && !entries.some(entry=>entry.key===activeDirectChatUser)) activeDirectChatUser=null;
  const selectedEntry=entries.find(entry=>entry.key===activeDirectChatUser) || null;

  let thread=[];
  if(selectedEntry?.type==='direct'){
    markDirectThreadRead(selectedEntry.user.u);
    thread=getDirectChatThread(selectedEntry.user.u);
  }else if(selectedEntry?.type==='group'){
    thread=getGroupChatThread(selectedEntry.group.id);
    markGroupChatRead(selectedEntry.group.id);
  }

  $('#globalChatModal').classList.toggle('clChatThreadOpen',Boolean(selectedEntry));
  const threadHtml=selectedEntry
    ? `<div class="globalChatThread">
        <div class="globalChatHeader"><button class="clChatBack" type="button" onclick="clChatBackToList()" aria-label="${L==='zh'?'返回聊天列表':'Back to chats'}"><span aria-hidden="true">‹</span> ${L==='zh'?'返回聊天':'Chats'}</button>${selectedEntry.type==='group'?`<div class="groupChatHeaderBar"><button class="groupChatIdentity" type="button" onclick="openGroupMembersModal('${selectedEntry.group.id}')" title="${tr('groupInfo')}"><span class="groupChatAvatar">👥</span><span class="groupChatIdentityText"><b>${escapeHtml(selectedEntry.label)}</b><small>${escapeHtml(groupChatMemberCountLabel(selectedEntry.group))}</small></span></button><div class="groupChatMenuWrap"><button class="groupChatMoreBtn" type="button" aria-label="${tr('groupInfo')}" aria-expanded="false" onclick="toggleGroupChatActionMenu(event,'${selectedEntry.group.id}')">⋮</button><div id="groupChatActionMenu-${selectedEntry.group.id}" class="groupChatActionMenu"><button type="button" onclick="closeGroupChatActionMenus();openGroupMembersModal('${selectedEntry.group.id}')"><span>ⓘ</span><span>${tr('groupInfo')}</span></button>${canDeleteGroup(selectedEntry.group)?`<button class="danger" type="button" onclick="closeGroupChatActionMenus();deleteGroupChat('${selectedEntry.group.id}')"><span>🗑</span><span>${tr('deleteGroup')}</span></button>`:''}</div></div></div>`:`<div class="directChatHeaderIdentity"><span class="directChatHeaderAvatar">${escapeHtml(String(selectedEntry.label||'?').slice(0,1).toUpperCase())}</span><span><b>${escapeHtml(selectedEntry.label)}</b><small>${escapeHtml(selectedEntry.meta)}</small></span></div>`}</div>
        <div id="globalChatMessages" class="globalChatMessages">
          ${thread.length
            ? thread.map((msg,idx)=>`<div class="chatMessageRow ${msg.sender===me.u?'mine':''}">
                <div class="chatMessageAvatar">${escapeHtml(String(msg.sender||'?').slice(0,1).toUpperCase())}</div>
                <div class="chatMessageBubble">
                  <b>${escapeHtml(msg.sender||'')}</b>
                  <span class="chatUserMeta">${escapeHtml(chatUserMeta(msg.sender))}</span>
                  <div>${escapeHtml(msg.text||'').split('\n').join('<br>')}</div>
                  <div class="messageMetaLine"><span>${escapeHtml(msg.time||'')}</span>${selectedEntry.type==='direct'?directMessageTicks(msg,idx,selectedEntry.user):''}</div>
                </div>
              </div>`).join('')
            : `<div class="globalChatEmpty">${tr('noMessages')}</div>`}
        </div>
        <form id="globalChatForm" class="globalChatComposer">
          <textarea id="globalChatInput" placeholder="${tr('typeDirectMessage')}" required></textarea>
          <button class="btn" type="submit">${tr('sendMessage')}</button>
        </form>
      </div>`
    : `<div class="globalChatEmpty">${entries.length?tr('noConversationSelected'):tr('noMatchingAccounts')}</div>`;

  $('#globalChatBody').innerHTML=`<div class="globalChatLayout">
    <div class="globalChatSidebar">
      <div class="chatTopBar">
        <div class="panelTitle">
          <h3>${tr('selectAccount')}</h3>
          <p>${tr('accountChatSub')}</p>
        </div>
        <button class="globalChatNewGroupBtn" type="button" onclick="openGroupChatModal()" title="${tr('newGroupChat')}" aria-label="${tr('newGroupChat')}">＋</button>
      </div>
      <div class="globalChatSearch">
        <div class="field">
          <span class="icon">🔎</span>
          <input id="globalChatSearchInput" value="${escapeHtml(directChatSearch)}" placeholder="${tr('searchUserPh')}" oninput="setDirectChatSearch(this.value)">
        </div>
      </div>
      <div class="globalChatList">
        ${entries.length
          ? entries.map(entry=>`<div class="globalChatContact ${entry.key===activeDirectChatUser?'active':''}" onclick="selectDirectChatUser('${entry.key}')"><span class="globalChatListAvatar ${entry.type==='group'?'group':''}">${entry.type==='group'?'👥':escapeHtml(String(entry.label||'?').slice(0,1).toUpperCase())}</span><span class="globalChatContactText"><span class="globalChatContactHead"><b>${escapeHtml(entry.label)}</b>${entry.unread?`<span class="globalChatUnread">${entry.unread>99?'99+':entry.unread}</span>`:''}</span><small>${escapeHtml(entry.meta)}</small></span></div>`).join('')
          : `<div class="globalChatEmpty">${tr('noMatchingAccounts')}</div>`}
      </div>
    </div>
    <div class="globalChatMain">${threadHtml}</div>
  </div>`;

  const form=$('#globalChatForm');
  const threadBox=$('#globalChatMessages');
  if(threadBox) threadBox.scrollTop=threadBox.scrollHeight;
  if(form){
    form.onsubmit=e=>{
      e.preventDefault();
      const input=$('#globalChatInput');
      const text=input?.value.trim()||'';
      if(!text || !selectedEntry) return;
      const message={id:`DM-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,sender:me.u,text,time:nowStamp()};
      if(selectedEntry.type==='direct'){
        const recipient=selectedEntry.user.u;
        if(activeDirectChatUser!==recipient||!canChatWithUser(getUserRecord(recipient)))return;
        if(!clCommitChatMessage('direct',directChatThreadId(me.u,recipient),message))return;
        clFinishChatSend(input,()=>renderGlobalChat(),'globalChatInput');
        return;
      }
      getGroupChatThread(selectedEntry.group.id).push(message);
      pauseLiveSync();
      save();
      renderGlobalChat();
    };
    bindEnterToSend($('#globalChatInput'),form);
    const input=$('#globalChatInput');
    if(input && window.matchMedia('(min-width: 1001px)').matches && document.activeElement?.id==='globalChatInput'){
      // Large-screen keyboard focus is managed by the user; avoid stealing focus on redraw.
    }
  }
}
function clChatBackToList(){
  activeDirectChatUser=null;
  renderGlobalChat();
}
function setDirectChatSearch(value){
  directChatSearch=value;
  renderGlobalChat();
  const input=$('#globalChatSearchInput');
  if(input){
    input.focus();
    input.setSelectionRange(value.length,value.length);
  }
}
function openGlobalChat(resetSelection=true){
  if(resetSelection)activeDirectChatUser=null;
  renderGlobalChat();
  $('#globalChatModal').classList.add('show');
}
function closeGlobalChat(){$('#globalChatModal').classList.remove('show')}
function selectDirectChatUser(username){activeDirectChatUser=username;renderGlobalChat()}
function cargoStages(){
  return [
    {value:'Inquiry',label:'inquiry'},
    {value:'Procurement',label:'procurementStageDisplay'},
    {value:'Manufacturing',label:'manufacturingStage'},
    {value:'Vessel and Container Booking',label:'bookingStage'},
    {value:'Ready for Pickup',label:'readyPickup'},
    {value:'In Transit',label:'inTransit'},
    {value:'Customs Clearance',label:'customsClearance'},
    {value:'Delivered',label:'deliveredStage'}
  ];
}
function taskCargoStatus(task){return task?.cargoStatus||'Inquiry'}
function taskCargoStageKey(value){return cargoStages().find(stage=>stage.value===value)?.label||'inquiry'}
function canUpdateCargoStage(task){return isFullAccessUser() || (isLogisticsUser() && canAccessSalesTask(task))}
function canUpdateProcurementWork(task){
  return !!task&&isProcurementUser()&&canAccessSalesTask(task)&&task.status==='Ongoing'&&taskCargoStatus(task)==='Procurement'&&task.assignedDept==='Procurement'&&officeBase(task.assignedOffice)===officeBase(me?.office);
}
function currentProcurementUpdate(task){
  return representativeTask(task)?.procurementUpdate||{};
}
function normalizeProcurementOrderItems(update={}){
  if(Array.isArray(update?.items)&&update.items.length){
    return update.items.map(item=>({name:item?.name||'',quantity:item?.quantity||''}));
  }
  return [{name:'',quantity:''}];
}
function procurementDraftUpdate(task){
  const groupKey=taskGroupKey(task);
  const saved=currentProcurementUpdate(task);
  const draft=getTaskRoomDraft(groupKey).procurement||{};
  const merged={...saved,...draft};
  if(Array.isArray(draft.items)&&draft.items.length)merged.items=draft.items;
  else if(Array.isArray(saved.items)&&saved.items.length)merged.items=normalizeProcurementOrderItems(saved);
  else merged.items=[{name:'',quantity:''}];
  return merged;
}
function renderProcurementItemRows(items=[]){
  const normalized=Array.isArray(items)&&items.length?items:[{name:'',quantity:''}];
  return normalized.map((item,index)=>`<div class="itemRow procurementItemRow"><div class="itemRowGrid" style="grid-template-columns:minmax(0,1fr) minmax(140px,.45fr) auto"><div class="group"><label>${tr('itemName')}</label><input class="procurementItemName" data-p="itemNamePh" placeholder="${tr('itemNamePh')}" value="${escapeHtml(item?.name||'')}" required></div><div class="group"><label>${tr('quantity')}</label><input class="procurementItemQuantity" type="number" min="0" step="1" data-p="quantityPh" placeholder="${tr('quantityPh')}" value="${escapeHtml(item?.quantity||'')}" required></div><div class="itemRowActions">${index>0?`<button type="button" class="btn mini alt" onclick="removeProcurementItemRow(${index})">${tr('removeItem')}</button>`:''}</div></div></div>`).join('');
}
function collectProcurementItems(includeIncomplete=false){
  return [...$$('.procurementItemRow')].map(row=>({
    name:row.querySelector('.procurementItemName')?.value.trim()||'',
    quantity:row.querySelector('.procurementItemQuantity')?.value.trim()||''
  })).filter(item=>includeIncomplete||(item.name&&item.quantity));
}
function syncProcurementDraftFromForm(task){
  if(!task)return;
  const groupKey=taskGroupKey(task);
  const draftStore=getTaskRoomDraft(groupKey);
  draftStore.procurement={
    ...draftStore.procurement,
    orderId:$('#procurementOrderId')?.value||'',
    deliveryDate:$('#procurementDeliveryDate')?.value||'',
    items:collectProcurementItems(true)
  };
}
function bindProcurementItemDraftInputs(task){
  if(!task)return;
  $$('.procurementItemName,.procurementItemQuantity').forEach(input=>{
    input.oninput=()=>syncProcurementDraftFromForm(task);
  });
}
function renderProcurementItemsEditor(task,items=[]){
  const wrap=$('#procurementItemsWrap');
  if(!wrap||!task)return;
  wrap.innerHTML=renderProcurementItemRows(items);
  bindProcurementItemDraftInputs(task);
  syncProcurementDraftFromForm(task);
}
function addProcurementItemRow(){
  const task=currentTaskRoom();
  if(!task)return;
  const items=collectProcurementItems(true);
  items.push({name:'',quantity:''});
  renderProcurementItemsEditor(task,items);
  const rows=$$('.procurementItemRow');
  rows[rows.length-1]?.querySelector('.procurementItemName')?.focus();
}
function removeProcurementItemRow(index){
  const task=currentTaskRoom();
  if(!task)return;
  const items=collectProcurementItems(true);
  if(items.length<=1)return;
  items.splice(index,1);
  renderProcurementItemsEditor(task,items);
}
function procurementDocumentPresent(task,includePickedFile=false){
  const existing=!!currentProcurementUpdate(task)?.documentDataUrl;
  if(existing)return true;
  const draft=procurementDraftUpdate(task);
  if(draft.pendingDocumentDataUrl)return true;
  if(!includePickedFile)return false;
  return !!$('#procurementDocumentInput')?.files?.[0];
}
function syncProcurementWorkButton(){
  const task=currentTaskRoom();
  const submitBtn=$('#procurementWorkForm button[type="submit"]');
  const addItemBtn=$('#addProcurementItemBtn');
  if(addItemBtn)addItemBtn.disabled=false;
  if(!task||!submitBtn)return;
  submitBtn.disabled=false;
  submitBtn.setAttribute('aria-describedby','procurementWorkMsg');
}
async function updateProcurementWork(taskId){
  const task=salesProjectTasks.find(entry=>entry.id===taskId);
  if(!canUpdateProcurementWork(task)){
    const message=L==='zh'?'你目前没有权限更新此采购任务，或项目阶段已经改变。':'You cannot update this procurement task because access or the project stage has changed.';
    showRequirementToast(message);
    return;
  }
  if(procurementSubmitInProgress)return;
  const form=$('#procurementWorkForm');
  const submitBtn=form?.querySelector('button[type="submit"]');
  if(form&&!form.checkValidity()){
    form.reportValidity?.();
    showRequirementToast(L==='zh'?'请先填写所有必填采购资料。':'Complete all required procurement fields before updating.');
    return;
  }
  procurementSubmitInProgress=true;
  if(submitBtn){submitBtn.disabled=true;submitBtn.dataset.originalText=submitBtn.textContent;submitBtn.textContent=L==='zh'?'正在更新…':'Updating…';}
  armFilePickerSyncPause(20000);
  try{
    syncProcurementDraftFromForm(task);
    const groupKey=taskGroupKey(task);
    const existing=currentProcurementUpdate(task);
    const draft=getTaskRoomDraft(groupKey).procurement||{};
    const items=(Array.isArray(draft.items)?draft.items:collectProcurementItems(true)).filter(item=>item?.name&&item?.quantity);
    if(!items.length){showMsg($('#procurementWorkMsg'),tr('itemsRequired'));showRequirementToast(tr('itemsRequired'));return;}
    const procurementFile=$('#procurementDocumentInput')?.files?.[0]||null;
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!existing.documentDataUrl&&!draft.pendingDocumentDataUrl&&!procurementFile){
      const requiredMessage=tr('procurementDocumentRequired');
      showMsg($('#procurementWorkMsg'),requiredMessage);
      showRequirementToast(requiredMessage);
      $('#procurementDocumentInput')?.focus();
      return;
    }
    const update={
      orderId:$('#procurementOrderId')?.value.trim()||draft.orderId||'',
      deliveryDate:$('#procurementDeliveryDate')?.value||draft.deliveryDate||'',
      items:items.map(item=>({name:item.name||'',quantity:item.quantity||''})),
      documentName:draft.pendingDocumentName||existing.documentName||'',
      documentDataUrl:draft.pendingDocumentDataUrl||existing.documentDataUrl||'',
      documentUploadedBy:existing.documentUploadedBy||'',
      documentUploadedAt:existing.documentUploadedAt||'',
      confirmedAt:nowStamp(),
      confirmedBy:me.u,
      itemsReceivedByManufacturing:false,
      itemsReceivedBy:'',
      itemsReceivedAt:''
    };
    if(procurementFile&&!draft.pendingDocumentDataUrl){
      update.documentName=procurementFile.name;
      update.documentDataUrl=await readFileAsDataUrl(procurementFile);
      update.documentUploadedBy=me.u;
      update.documentUploadedAt=nowStamp();
    }else if(draft.pendingDocumentDataUrl){
      update.documentUploadedBy=me.u;
      update.documentUploadedAt=nowStamp();
    }
    const previousStage=taskCargoStatus(task);
    const groupEntries=salesProjectTasks.filter(entry=>(entry.groupId||entry.id)===groupKey);
    const representative=groupEntries[0]||task;
    groupEntries.forEach(entry=>{
      const compactUpdate={...update,items:update.items.map(item=>({...item}))};
      if(entry!==representative){
        compactUpdate.documentDataUrl='';
        compactUpdate.documentOwnerTaskId=representative.id;
      }
      entry.procurementUpdate=compactUpdate;
      entry.cargoStatus='Manufacturing';
      entry.cargoUpdatedAt=nowStamp();
    });
    procurementTasks.forEach(entry=>{
      if((entry.linkedSalesGroupId||entry.linkedSalesTaskId)===groupKey)entry.status='Completed';
    });
    syncProcurementDocumentToWorkspace(groupKey,update);
    const updatedTask=representativeTask(task)||representative;
    addCargoUpdate(updatedTask,{type:'procurementUpdated',stage:'Procurement',orderId:update.orderId,deliveryDate:update.deliveryDate,procurementItems:update.items,procurementDocumentName:update.documentName});
    if(previousStage!=='Manufacturing')addCargoUpdate(updatedTask,{type:'stageChanged',fromStage:'procurementStageDisplay',toStage:'manufacturingStage',stage:'Manufacturing'});
    syncProcurementDeliveryCalendar(updatedTask,update);
    const saveResult=save();
    if(!saveResult?.ok){
      applyAppState(readPersistedState());
      const storageMessage=isStorageQuotaError(saveResult?.error)
        ?(L==='zh'?'此电脑的网络连接不足。请使用较小的采购文件，或清除旧的网站资料后重试。':'This browser does not have enough website storage. Use a smaller procurement file or clear old CargoLink site data, then try again.')
        :(L==='zh'?'采购更新无法保存，请重试。':'The procurement update could not be saved. Please try again.');
      showMsg($('#procurementWorkMsg'),storageMessage);
      showRequirementToast(storageMessage);
      return;
    }
    clearTaskRoomDraft(groupKey,'procurement');
    currentTaskRoomId=null;
    currentWorkspaceFolderId='root';
    currentTaskSearch='';
    renderAdmin('procurementItems');
    showSuccessToast(tr('procurementUpdateSaved'));
  }catch(error){
    console.error('Procurement update failed:',error);
    const message=isStorageQuotaError(error)
      ?(L==='zh'?'此电脑的网络连接不足。请使用较小的采购文件后重试。':'This browser does not have enough website storage. Use a smaller procurement file and try again.')
      :(L==='zh'?'采购更新发生错误。请重新选择文件后再试。':'The procurement update failed. Re-select the file and try again.');
    showMsg($('#procurementWorkMsg'),message);
    showRequirementToast(message);
  }finally{
    procurementSubmitInProgress=false;
    releaseFilePickerSyncPause(1200);
    const activeSubmit=$('#procurementWorkForm button[type="submit"]');
    if(activeSubmit){activeSubmit.disabled=false;activeSubmit.textContent=activeSubmit.dataset.originalText||tr('saveProcurementUpdate');delete activeSubmit.dataset.originalText;}
  }
}

function procurementReceiptRequired(task){
  const update=currentProcurementUpdate(task);
  return !!(update?.orderId||update?.deliveryDate||update?.documentDataUrl||(Array.isArray(update?.items)&&update.items.some(item=>item?.name||item?.quantity)));
}
function procurementItemsReceived(task){
  return !!currentProcurementUpdate(task)?.itemsReceivedByManufacturing;
}
function canConfirmProcurementItemsReceived(task){
  if(!task||!isManufacturingUser()||!canAccessSalesTask(task))return false;
  if(task.status!=='Ongoing'||taskCargoStatus(task)!=='Manufacturing')return false;
  return procurementReceiptRequired(task)&&!procurementItemsReceived(task);
}
function confirmProcurementItemsReceived(taskId){
  const task=salesProjectTasks.find(entry=>entry.id===taskId);
  if(!canConfirmProcurementItemsReceived(task))return;
  const groupKey=taskGroupKey(task);
  const receivedAt=nowStamp();
  salesProjectTasks.forEach(entry=>{
    if((entry.groupId||entry.id)!==groupKey)return;
    entry.procurementUpdate={
      ...(entry.procurementUpdate||{}),
      itemsReceivedByManufacturing:true,
      itemsReceivedBy:me.u,
      itemsReceivedAt:receivedAt
    };
    entry.cargoUpdatedAt=receivedAt;
  });
  const updatedTask=salesProjectTasks.find(entry=>(entry.groupId||entry.id)===groupKey)||task;
  const procurementUpdate=currentProcurementUpdate(updatedTask);
  addCargoUpdate(updatedTask,{type:'procurementItemsReceived',stage:'Manufacturing',deliveryDate:procurementUpdate.deliveryDate||'',procurementItems:procurementUpdate.items||[]});
  syncProcurementDeliveryCalendar(updatedTask,{});
  save();
  renderAdmin('taskRoom');
  showMsg($('#manufacturingWorkMsg'),tr('procurementItemsReceivedMsg'));
}
function canUpdateManufacturingWork(task){
  if(!task)return false;
  if(!isManufacturingUser())return false;
  if(!canAccessSalesTask(task))return false;
  if(task.status!=='Ongoing')return false;
  if(taskCargoStatus(task)!=='Manufacturing')return false;
  if(procurementReceiptRequired(task)&&!procurementItemsReceived(task))return false;
  return task.assignedDept==='Manufacturing'&&officeBase(task.assignedOffice)===officeBase(me?.office);
}
function canConfirmPickupByManufacturing(task){
  if(!task)return false;
  if(!isManufacturingUser())return false;
  if(!canAccessSalesTask(task))return false;
  if(task.status!=='Ongoing')return false;
  if(taskCargoStatus(task)!=='Ready for Pickup')return false;
  const pickup=currentPickupUpdate(task);
  const pickupDrivers=normalizePickupDrivers(pickup).filter(driver=>driver.driverName&&driver.licensePlateNumber&&driver.driverPhoneNumber);
  if(!pickupDrivers.length||pickupDrivers.some(driver=>!driver.containerNumber||!driver.sealNumber)||!pickup?.pickupDate)return false;
  if(!pickup?.confirmedByLogistics)return false;
  return !pickup.confirmedByManufacturing;
}
function canUpdateLogisticsWork(task){
  return !!task && isLogisticsUser() && canAccessSalesTask(task) && task.status==='Ongoing' && (taskCargoStatus(task)!=='Manufacturing' || cargoProgressPercent(task)>=90);
}
function logisticsShippingOrderPresent(task,includePickedFile=false){
  const existing=!!currentLogisticsUpdate(task)?.shippingOrderDataUrl;
  if(existing)return true;
  const draft=logisticsDraftUpdate(task);
  if(draft.pendingShippingOrderDataUrl)return true;
  if(!includePickedFile)return false;
  return !!$('#logisticsShippingOrderInput')?.files?.[0];
}
function syncLogisticsWorkButton(){
  const task=currentTaskRoom();
  const submitBtn=$('#logisticsWorkForm .btn');
  if(!task||!submitBtn)return;
  submitBtn.disabled=!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!logisticsShippingOrderPresent(task,true);
}
function currentLogisticsUpdate(task){
  return representativeTask(task)?.logisticsUpdate||{};
}
function hasLogisticsBookingPrepared(task){
  const update=currentLogisticsUpdate(task);
  return !!(update?.shippingOrderDataUrl||update?.shippingOrderName||update?.proformaEtd||update?.vesselName||update?.billOfLadingNumber);
}
function shouldHighlightBookingStage(task){
  return taskCargoStatus(task)==='Manufacturing'&&hasLogisticsBookingPrepared(task);
}
function shouldShowLogisticsBookingForm(task){
  return !(taskCargoStatus(task)==='Manufacturing'&&hasLogisticsBookingPrepared(task));
}
function shouldShowPickupUpdateForm(task){
  const stage=taskCargoStatus(task);
  return stage==='Ready for Pickup'||(stage==='Vessel and Container Booking'&&hasLogisticsBookingPrepared(task));
}
function logisticsDraftUpdate(task){
  const groupKey=taskGroupKey(task);
  const saved=currentLogisticsUpdate(task);
  const draft=getTaskRoomDraft(groupKey).logistics||{};
  return {...saved,...draft};
}
function currentPickupUpdate(task){
  return representativeTask(task)?.pickupUpdate||{};
}
function currentFinalDeliveryUpdate(task){
  return representativeTask(task)?.finalDeliveryUpdate||{};
}
function normalizePickupDrivers(update={}){
  if(Array.isArray(update?.drivers)&&update.drivers.length){
    return update.drivers.map(driver=>({
      driverName:driver?.driverName||'',
      licensePlateNumber:driver?.licensePlateNumber||'',
      driverPhoneNumber:driver?.driverPhoneNumber||'',
      containerNumber:driver?.containerNumber||'',
      sealNumber:driver?.sealNumber||''
    }));
  }
  return [{
    driverName:update?.driverName||'',
    licensePlateNumber:update?.licensePlateNumber||'',
    driverPhoneNumber:update?.driverPhoneNumber||'',
    containerNumber:update?.containerNumber||'',
    sealNumber:update?.sealNumber||''
  }];
}
function pickupDraftUpdate(task){
  const groupKey=taskGroupKey(task);
  const saved=currentPickupUpdate(task);
  const draft=getTaskRoomDraft(groupKey).pickup||{};
  const merged={...saved,...draft};
  merged.drivers=normalizePickupDrivers(merged);
  return merged;
}
function renderPickupDriverRows(drivers=[]){
  const normalized=(Array.isArray(drivers)&&drivers.length?drivers:normalizePickupDrivers()).map(driver=>({
    driverName:driver?.driverName||'',
    licensePlateNumber:driver?.licensePlateNumber||'',
    driverPhoneNumber:driver?.driverPhoneNumber||'',
    containerNumber:driver?.containerNumber||'',
    sealNumber:driver?.sealNumber||''
  }));
  return normalized.map((driver,index)=>`<div class="itemRow pickupDriverRow"><div class="itemRowGrid"><div class="group"><label>${tr('driverName')}</label><input class="pickupDriverName" data-p="driverNamePh" placeholder="${tr('driverNamePh')}" value="${escapeHtml(driver.driverName||'')}" required></div><div class="group"><label>${tr('licensePlateNumber')}</label><input class="pickupLicensePlate" data-p="licensePlateNumberPh" placeholder="${tr('licensePlateNumberPh')}" value="${escapeHtml(driver.licensePlateNumber||'')}" required></div><div class="group"><label>${tr('driverPhoneNumber')}</label><input class="pickupDriverPhone" data-p="driverPhoneNumberPh" placeholder="${tr('driverPhoneNumberPh')}" value="${escapeHtml(driver.driverPhoneNumber||'')}" required></div><div class="group"><label>${tr('containerNumber')}</label><input class="pickupContainerNumber" data-p="containerNumberPh" placeholder="${tr('containerNumberPh')}" value="${escapeHtml(driver.containerNumber||'')}" required></div><div class="group"><label>${tr('sealNumber')}</label><input class="pickupSealNumber" data-p="sealNumberPh" placeholder="${tr('sealNumberPh')}" value="${escapeHtml(driver.sealNumber||'')}" required></div><div class="itemRowActions">${index>0?`<button type="button" class="btn mini alt" onclick="removePickupDriverRow(${index})">${tr('removeDriver')}</button>`:''}</div></div></div>`).join('');
}
function collectPickupDrivers(includeIncomplete=false){
  return [...$$('.pickupDriverRow')].map(row=>({
    driverName:row.querySelector('.pickupDriverName')?.value.trim()||'',
    licensePlateNumber:row.querySelector('.pickupLicensePlate')?.value.trim()||'',
    driverPhoneNumber:row.querySelector('.pickupDriverPhone')?.value.trim()||'',
    containerNumber:row.querySelector('.pickupContainerNumber')?.value.trim()||'',
    sealNumber:row.querySelector('.pickupSealNumber')?.value.trim()||''
  })).filter(driver=>includeIncomplete||(driver.driverName&&driver.licensePlateNumber&&driver.driverPhoneNumber&&driver.containerNumber&&driver.sealNumber));
}
function syncPickupDraftFromForm(task){
  if(!task)return;
  const groupKey=taskGroupKey(task);
  const draftStore=getTaskRoomDraft(groupKey);
  draftStore.pickup={
    ...draftStore.pickup,
    drivers:collectPickupDrivers(true),
    pickupDate:$('#pickupDateInput')?.value||''
  };
}
function addPickupDriverRow(){
  const task=currentTaskRoom();
  if(!task)return;
  syncPickupDraftFromForm(task);
  const groupKey=taskGroupKey(task);
  const draftStore=getTaskRoomDraft(groupKey);
  const drivers=Array.isArray(draftStore.pickup?.drivers)?draftStore.pickup.drivers.slice():[];
  drivers.push({driverName:'',licensePlateNumber:'',driverPhoneNumber:'',containerNumber:'',sealNumber:''});
  draftStore.pickup={...draftStore.pickup,drivers};
  renderAdmin('taskRoom');
}
function removePickupDriverRow(index){
  const task=currentTaskRoom();
  if(!task)return;
  syncPickupDraftFromForm(task);
  const groupKey=taskGroupKey(task);
  const draftStore=getTaskRoomDraft(groupKey);
  const drivers=Array.isArray(draftStore.pickup?.drivers)?draftStore.pickup.drivers.slice():[];
  if(drivers.length<=1)return;
  drivers.splice(index,1);
  draftStore.pickup={...draftStore.pickup,drivers};
  renderAdmin('taskRoom');
}

function previewManufacturingProgress(task){
  if(!task)return 0;
  const items=Array.isArray(task.items)?task.items.map(item=>({...item})):[];
  const itemIndex=Number($('#manufacturingWorkItem')?.value||0);
  if(items[itemIndex]){
    const currentItem=items[itemIndex];
    const totalQuantity=Math.max(0,Number(currentItem.quantity)||0);
    const totalTonnage=Math.max(0,Number(currentItem.tonnage)||0);
    const completedQuantity=Math.max(0,Math.min(totalQuantity||Number($('#manufacturingWorkQuantityDone')?.value||0)||0,Number($('#manufacturingWorkQuantityDone')?.value||0)||0));
    const completedTonnage=Math.max(0,Math.min(totalTonnage||Number($('#manufacturingWorkTonnageDone')?.value||0)||0,Number($('#manufacturingWorkTonnageDone')?.value||0)||0));
    currentItem.completedQuantity=completedQuantity;
    currentItem.completedTonnage=completedTonnage;
    const quantityProgress=totalQuantity>0?(completedQuantity/totalQuantity)*100:null;
    const tonnageProgress=totalTonnage>0?(completedTonnage/totalTonnage)*100:null;
    const progressSource=quantityProgress!==null&&tonnageProgress!==null?Math.min(quantityProgress,tonnageProgress):(quantityProgress!==null?quantityProgress:(tonnageProgress!==null?tonnageProgress:(currentItem.progress||0)));
    currentItem.progress=clampProgress(progressSource);
  }
  const validItems=items.filter(item=>item&&item.name&&(item.quantity||item.tonnage));
  if(!validItems.length)return 0;
  return clampProgress(validItems.reduce((sum,item)=>sum+itemProgressPercent(item),0)/validItems.length);
}
function manufacturingCompletionReady(task,preview=false){
  if(!task)return false;
  const items=Array.isArray(task.items)?task.items.map(item=>({...item})):[];
  if(preview){
    const itemIndex=Number($('#manufacturingWorkItem')?.value||0);
    if(items[itemIndex]){
      const currentItem=items[itemIndex];
      const totalQuantity=Math.max(0,Number(currentItem.quantity)||0);
      const totalTonnage=Math.max(0,Number(currentItem.tonnage)||0);
      const completedQuantity=Math.max(0,Math.min(totalQuantity||Number($('#manufacturingWorkQuantityDone')?.value||0)||0,Number($('#manufacturingWorkQuantityDone')?.value||0)||0));
      const completedTonnage=Math.max(0,Math.min(totalTonnage||Number($('#manufacturingWorkTonnageDone')?.value||0)||0,Number($('#manufacturingWorkTonnageDone')?.value||0)||0));
      currentItem.completedQuantity=completedQuantity;
      currentItem.completedTonnage=completedTonnage;
    }
  }
  const validItems=items.filter(item=>item&&item.name&&(item.quantity||item.tonnage));
  if(!validItems.length)return false;
  return validItems.every(item=>{
    const totalTonnage=Math.max(0,Number(item.tonnage)||0);
    const completedTonnage=Math.max(0,Number(item.completedTonnage)||0);
    return totalTonnage>0 && completedTonnage>=totalTonnage;
  });
}
function syncManufacturingWorkButton(){
  const task=currentTaskRoom();
  const submitBtn=$('#manufacturingWorkForm button[type="submit"]');
  if(!task||!submitBtn)return;
  submitBtn.textContent=tr('saveWorkUpdate');
}
function canViewProjectUpdates(task){
  return !!task && canAccessSalesTask(task);
}
function canViewProjectStageTracker(task){
  return !!task;
}
function canViewProjectProgress(task){
  return !!task && !isClientUser();
}
function clientVisibleStageLabel(task){
  return tr(taskCargoStageKey(taskCargoStatus(task)));
}
function taskWorkspaceSummarySideHTML(task){
  if(isProcurementUser()&&canUpdateProcurementWork(task)){
    const procurementUpdate=procurementDraftUpdate(task);
    const procurementItems=normalizeProcurementOrderItems(procurementUpdate);
    return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('updateProcurementWork')}</h4><p>${tr('updateProcurementWorkSub')}</p><div id="procurementWorkMsg" class="msg"></div><form id="procurementWorkForm" class="workUpdateForm"><div class="group"><label>${tr('orderId')}</label><input id="procurementOrderId" data-p="orderIdPh" placeholder="${tr('orderIdPh')}" value="${escapeHtml(procurementUpdate.orderId||'')}" required></div><div class="group"><label>${tr('dateOfDelivery')}</label><input id="procurementDeliveryDate" type="date" value="${escapeHtml(procurementUpdate.deliveryDate||'')}" required></div><div class="group full"><label>${tr('procurementOrderItems')}</label><div id="procurementItemsWrap" class="itemRepeater">${renderProcurementItemRows(procurementItems)}</div><button type="button" class="btn mini alt" style="margin-top:10px" id="addProcurementItemBtn" onclick="addProcurementItemRow()">${tr('addProcurementItem')}</button></div><div class="group full"><label>${tr('uploadProcurementDocument')} *</label><div class="filePickerRow"><input id="procurementDocumentInput" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="procurementDocumentInput"><span>📎 ${tr('uploadProcurementDocument')}</span></label><div id="procurementPickedFileName" class="pickedFileName">${escapeHtml(procurementUpdate.pendingDocumentName||procurementUpdate.documentName||'')}</div></div>${procurementUpdate.documentDataUrl?`<div class="fileActions" style="padding-left:0;margin-top:8px"><span class="muted">${tr('currentProcurementDocument')}: ${escapeHtml(procurementUpdate.documentName||'')}</span><a class="btn mini" href="${procurementUpdate.documentDataUrl}" download="${encodeURIComponent(procurementUpdate.documentName||'Procurement Document')}">${tr('downloadProcurementDocument')}</a></div>`:''}</div><button class="btn full" type="submit">${tr('saveProcurementUpdate')}</button></form></div></div>`;
  }
  if(isManufacturingUser()){
    const items=Array.isArray(task?.items)?task.items.filter(item=>item.name&&(item.quantity||item.tonnage)):[];
    if(canConfirmProcurementItemsReceived(task)){
      const procurementUpdate=currentProcurementUpdate(task);
      const incomingItems=normalizeProcurementOrderItems(procurementUpdate).filter(item=>item.name||item.quantity);
      return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('confirmProcurementReceiptTitle')}</h4><p>${tr('confirmProcurementReceiptSub')}</p><div id="manufacturingReceiptMsg" class="msg"></div><div class="taskRequirements"><div class="requirementCard"><div class="requirementMetrics"><span>${tr('orderId')}: ${escapeHtml(procurementUpdate.orderId||'-')}</span><span>${tr('procurementEta')}: ${escapeHtml(procurementUpdate.deliveryDate||'-')}</span></div>${incomingItems.length?`<div class="requirementNote">${incomingItems.map((item,index)=>`${tr('itemName')} ${index+1}: ${escapeHtml(item.name||'-')} · ${tr('quantity')}: ${escapeHtml(item.quantity||'-')}`).join('<br>')}</div>`:''}</div></div><form id="manufacturingReceiptForm" class="workUpdateForm"><button class="btn full" type="submit">${tr('confirmProcurementItemsReceived')}</button></form></div></div>`;
    }
    if(items.length&&canUpdateManufacturingWork(task)){
      return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('updateWork')}</h4><p>${tr('updateWorkSub')}</p><div id="manufacturingWorkMsg" class="msg"></div><form id="manufacturingWorkForm" class="workUpdateForm"><div class="group"><label>${tr('selectItem')}</label><select id="manufacturingWorkItem">${items.map((item,index)=>`<option value="${index}">${escapeHtml(item.name)}</option>`).join('')}</select></div><div class="group"><label>${tr('quantityDone')}</label><input id="manufacturingWorkQuantityDone" type="number" min="0" step="1" data-p="quantityDonePh" placeholder="${tr('quantityDonePh')}" required></div><div class="group"><label>${tr('tonnageDone')}</label><input id="manufacturingWorkTonnageDone" type="number" min="0" step="0.01" data-p="tonnageDonePh" placeholder="${tr('tonnageDonePh')}" required></div><div class="group"><label>${tr('estimatedCompletionDate')}</label><input id="manufacturingWorkEta" type="date" required></div><button class="btn full" type="submit">${tr('saveWorkUpdate')}</button></form></div></div>`;
    }
    if(canConfirmPickupByManufacturing(task)){
      const pickup=currentPickupUpdate(task);
      const pickupDrivers=normalizePickupDrivers(pickup);
      return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('pickupAwaitingManufacturingTitle')}</h4><p>${tr('pickupAwaitingManufacturingSub')}</p><div id="manufacturingPickupMsg" class="msg"></div><div class="taskRequirements"><div class="requirementCard"><div class="requirementMetrics">${pickupDrivers.map((driver,index)=>`<span>${tr('driverName')} ${index+1}: ${escapeHtml(driver.driverName||'-')}</span><span>${tr('licensePlateNumber')} ${index+1}: ${escapeHtml(driver.licensePlateNumber||'-')}</span><span>${tr('driverPhoneNumber')} ${index+1}: ${escapeHtml(driver.driverPhoneNumber||'-')}</span><span>${tr('containerNumber')} ${index+1}: ${escapeHtml(driver.containerNumber||'-')}</span><span>${tr('sealNumber')} ${index+1}: ${escapeHtml(driver.sealNumber||'-')}</span>`).join('')}<span>${tr('pickupDate')}: ${escapeHtml(pickup.pickupDate||'-')}</span></div></div></div><form id="manufacturingPickupConfirmForm" class="workUpdateForm"><button class="btn full" type="submit">${tr('confirmPickupByManufacturing')}</button></form></div></div>`;
    }
    return '';
  }
  if(isLogisticsUser()&&canUpdateLogisticsWork(task)){
    const logisticsUpdate=logisticsDraftUpdate(task);
    const pickupUpdate=pickupDraftUpdate(task);
    const finalDeliveryUpdate={...currentFinalDeliveryUpdate(task),...(getTaskRoomDraft(task.groupId||task.id).finalDelivery||{})};
    if(taskCargoStatus(task)==='In Transit'){
      return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('customsClearanceTitle')}</h4><p>${tr('customsClearanceSub')}</p><div id="logisticsTransitMsg" class="msg"></div><form id="logisticsTransitConfirmForm" class="workUpdateForm"><button class="btn full" type="submit">${tr('confirmCustomsCompleted')}</button></form></div></div>`;
    }
    if(taskCargoStatus(task)==='Customs Clearance'){
      return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('arrivalDetailsTitle')}</h4><p>${tr('arrivalDetailsSub')}</p><div id="finalDeliveryMsg" class="msg"></div><form id="finalDeliveryForm" class="workUpdateForm"><div class="group full"><label>${tr('estimatedArrivalTime')}</label><input id="arrivalEtaInput" type="date" value="${escapeHtml(finalDeliveryUpdate.eta||'')}"></div><div class="group full"><label>${tr('destinationCountry')}</label><input id="arrivalDestinationCountry" data-p="destinationCountryPh" placeholder="${tr('destinationCountryPh')}" value="${escapeHtml(finalDeliveryUpdate.destinationCountry||task.destinationCountry||'')}" required></div><div class="group full"><label>${tr('destinationPort')}</label><input id="arrivalDestinationPort" data-p="destinationPortPh" placeholder="${tr('destinationPortPh')}" value="${escapeHtml(finalDeliveryUpdate.destinationPort||'')}" required></div><div class="group full"><label>${tr('uploadBillOfLading')} *</label><div class="filePickerRow"><input id="arrivalBillOfLadingInput" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="arrivalBillOfLadingInput"><span>📎 ${tr('uploadBillOfLading')}</span></label><div id="arrivalPickedFileName" class="pickedFileName">${escapeHtml(finalDeliveryUpdate.pendingBillOfLadingName||finalDeliveryUpdate.billOfLadingName||'')}</div></div>${finalDeliveryUpdate.billOfLadingDataUrl?`<div class="fileActions" style="padding-left:0;margin-top:8px"><span class="muted">${tr('currentBillOfLading')}: ${escapeHtml(finalDeliveryUpdate.billOfLadingName||'')}</span><a class="btn mini" href="${finalDeliveryUpdate.billOfLadingDataUrl}" download="${encodeURIComponent(finalDeliveryUpdate.billOfLadingName||'Bill of Lading')}">${tr('downloadBillOfLading')}</a></div>`:''}</div><button class="btn full" type="submit">${tr('confirmArrivalDetails')}</button></form></div></div>`;
    }
    if(shouldShowPickupUpdateForm(task)){
      if(pickupUpdate?.confirmedByLogistics){
        // Keep the next step visible. The Logistics team must not confirm
        // physical collection on behalf of Manufacturing.
        const pickupDrivers=normalizePickupDrivers(pickupUpdate);
        const waitingTitle=L==='zh'?'提货资料已保存 · 等待生产部确认':'Pickup Saved · Awaiting Manufacturing Confirmation';
        const waitingDetails=L==='zh'?'物流提货安排已确认。生产部在货物实际提走后确认提货，项目才会进入运输中阶段。':'Logistics pickup details are confirmed. Manufacturing must confirm physical collection before the project advances to In Transit.';
        return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${waitingTitle}</h4><p>${waitingDetails}</p><div class="taskRequirements"><div class="requirementCard"><div class="requirementMetrics"><span>${tr('pickupDate')}: ${escapeHtml(pickupUpdate.pickupDate||'-')}</span>${pickupDrivers.filter(driver=>driver.driverName).map((driver,index)=>`<span>${tr('driverName')} ${index+1}: ${escapeHtml(driver.driverName)}</span><span>${tr('containerNumber')}: ${escapeHtml(driver.containerNumber||'-')}</span>`).join('')}</div></div></div></div></div>`;
      }
      const pickupDrivers=normalizePickupDrivers(pickupUpdate);
      return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('pickupDetailsTitle')}</h4><p>${tr('pickupDetailsSub')}</p><div id="logisticsWorkMsg" class="msg"></div><form id="logisticsPickupForm" class="workUpdateForm"><div class="group full"><label>${tr('driverDetails')}</label><div id="pickupDriversWrap" class="itemRepeater">${renderPickupDriverRows(pickupDrivers)}</div><button type="button" class="btn mini alt" style="margin-top:10px" onclick="addPickupDriverRow()">${tr('addMoreDriver')}</button></div><div class="group full"><label>${tr('pickupDate')}</label><input id="pickupDateInput" type="date" value="${escapeHtml(pickupUpdate.pickupDate||'')}" required></div><button class="btn full" type="submit">${tr('confirmPickupUpdate')}</button></form></div></div>`;
    }
    if(!shouldShowLogisticsBookingForm(task))return '';
    return `<div class="workspaceSummarySide"><div class="workUpdateCard"><h4>${tr('updateLogisticsWork')}</h4><p>${tr('updateLogisticsWorkSub')}</p><div id="logisticsWorkMsg" class="msg"></div><form id="logisticsWorkForm" class="workUpdateForm"><div class="group"><label>${tr('vesselName')}</label><input id="logisticsVesselName" data-p="vesselNamePh" placeholder="${tr('vesselNamePh')}" value="${escapeHtml(logisticsUpdate.vesselName||'')}" required></div><div class="group"><label>${tr('billOfLadingNumber')}</label><input id="logisticsBillOfLading" data-p="billOfLadingNumberPh" placeholder="${tr('billOfLadingNumberPh')}" value="${escapeHtml(logisticsUpdate.billOfLadingNumber||'')}" required></div><div class="group full"><label>${tr('proformaEtd')}</label><input id="logisticsProformaEtd" type="date" value="${escapeHtml(logisticsUpdate.proformaEtd||'')}" required></div><div class="group full"><label>${tr('uploadShippingOrder')} *</label><div class="filePickerRow"><input id="logisticsShippingOrderInput" class="hiddenFileInput" type="file"><label class="filePickerLabel" for="logisticsShippingOrderInput"><span>📎 ${tr('uploadShippingOrder')}</span></label><div id="logisticsPickedFileName" class="pickedFileName">${escapeHtml(logisticsUpdate.pendingShippingOrderName||logisticsUpdate.shippingOrderName||'')}</div></div>${logisticsUpdate.shippingOrderDataUrl?`<div class="fileActions" style="padding-left:0;margin-top:8px"><span class="muted">${tr('currentShippingOrder')}: ${escapeHtml(logisticsUpdate.shippingOrderName||'')}</span><a class="btn mini" href="${logisticsUpdate.shippingOrderDataUrl}" download="${encodeURIComponent(logisticsUpdate.shippingOrderName||'Shipping Order')}">${tr('downloadShippingOrder')}</a></div>`:''}</div><button class="btn full" type="submit">${tr('saveLogisticsUpdate')}</button></form></div></div>`;
  }
  return '';
}
function syncManufacturingWorkSelection(){
  const task=currentTaskRoom();
  const select=$('#manufacturingWorkItem');
  const quantityInput=$('#manufacturingWorkQuantityDone');
  const tonnageInput=$('#manufacturingWorkTonnageDone');
  const etaInput=$('#manufacturingWorkEta');
  if(!task||!select||!quantityInput||!tonnageInput||!etaInput)return;
  const item=(task.items||[])[Number(select.value)]||{};
  quantityInput.value=item.completedQuantity||'';
  tonnageInput.value=item.completedTonnage||'';
  etaInput.value=item.estimatedCompletion||'';
  syncManufacturingWorkButton();
}
function updateManufacturingWork(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!canUpdateManufacturingWork(task))return;
  const previousProgress=cargoProgressPercent(task);
  const itemIndex=Number($('#manufacturingWorkItem')?.value||0);
  const doneQuantityRaw=$('#manufacturingWorkQuantityDone')?.value||'0';
  const doneTonnageRaw=$('#manufacturingWorkTonnageDone')?.value||'0';
  const eta=$('#manufacturingWorkEta')?.value||'';
  const groupKey=task.groupId||task.id;
  salesProjectTasks.forEach(t=>{
    if((t.groupId||t.id)!==groupKey||!Array.isArray(t.items)||!t.items[itemIndex])return;
    const currentItem=t.items[itemIndex];
    const totalQuantity=Math.max(0,Number(currentItem.quantity)||0);
    const totalTonnage=Math.max(0,Number(currentItem.tonnage)||0);
    const completedQuantity=Math.max(0,Math.min(totalQuantity||Number(doneQuantityRaw)||0,Number(doneQuantityRaw)||0));
    const completedTonnage=Math.max(0,Math.min(totalTonnage||Number(doneTonnageRaw)||0,Number(doneTonnageRaw)||0));
    currentItem.completedQuantity=completedQuantity;
    currentItem.completedTonnage=completedTonnage;
    currentItem.estimatedCompletion=eta;
    const quantityProgress=totalQuantity>0?(completedQuantity/totalQuantity)*100:null;
    const tonnageProgress=totalTonnage>0?(completedTonnage/totalTonnage)*100:null;
    const progressSource=quantityProgress!==null&&tonnageProgress!==null?Math.min(quantityProgress,tonnageProgress):(quantityProgress!==null?quantityProgress:(tonnageProgress!==null?tonnageProgress:(currentItem.progress||0)));
    currentItem.progress=clampProgress(progressSource);
  });
  const updatedTask=salesProjectTasks.find(t=>(t.groupId||t.id)===groupKey)||task;
  const readyToComplete=manufacturingCompletionReady(updatedTask,false);
  const submitBtn=$('#manufacturingWorkForm button[type="submit"]');
  const completedNow=readyToComplete; // Step 37: numeric completion does not depend on the button label
  if(completedNow){
    salesProjectTasks.forEach(t=>{
      if((t.groupId||t.id)!==groupKey)return;
      if(taskCargoStatus(t)==='Manufacturing')t.cargoStatus='Vessel and Container Booking';
      t.cargoUpdatedAt=nowStamp();
    });
    manufacturingTasks.forEach(t=>{
      if((t.linkedSalesGroupId||t.linkedSalesTaskId)===groupKey)t.status='Completed';
    });
    addCargoUpdate(updatedTask,{type:'manufacturingCompleted',stage:'Vessel and Container Booking',eta,quantityDone:doneQuantityRaw,tonnageDone:doneTonnageRaw});
  }else{
    const updatedItem=(updatedTask.items||[])[itemIndex]||{};
    addCargoUpdate(updatedTask,{type:'manufacturingProgress',itemName:updatedItem.name||'',quantityDone:updatedItem.completedQuantity??doneQuantityRaw,tonnageDone:updatedItem.completedTonnage??doneTonnageRaw,eta,stage:taskCargoStatus(updatedTask)});
  }
  syncLogisticsProgressAutomation(updatedTask,previousProgress,completedNow);
  clearTaskRoomDraft(groupKey,'manufacturing');
  save();
  showMsg($('#manufacturingWorkMsg'),tr(completedNow?'manufacturingCompleted':'workUpdated'));
  renderAdmin('taskRoom');
}
async function updateLogisticsWork(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!canUpdateLogisticsWork(task))return false;
  // Prevent concurrent submits and synchronisation while awaiting FileReader.
  if(window.__clLogisticsBookingSaving)return false;
  window.__clLogisticsBookingSaving=true;
  armFilePickerSyncPause(60000);
  const groupKey=task.groupId||task.id;
  const submitButton=$('#logisticsWorkForm button[type="submit"]');
  if(submitButton){submitButton.disabled=true;submitButton.setAttribute('aria-busy','true');}
  const fail=(en,zh)=>{
    const text=L==='zh'?zh:en;
    if(typeof showRequirementToast==='function')showRequirementToast(text);
    const msg=$('#logisticsWorkMsg');if(msg)showMsg(msg,text);
    return false;
  };
  try{
    const existing=currentLogisticsUpdate(task);
    const draft=getTaskRoomDraft(groupKey).logistics||{};
    const shippingOrderFile=$('#logisticsShippingOrderInput')?.files?.[0]||null;
    const vesselName=($('#logisticsVesselName')?.value||draft.vesselName||existing.vesselName||'').trim();
    const billOfLadingNumber=($('#logisticsBillOfLading')?.value||draft.billOfLadingNumber||existing.billOfLadingNumber||'').trim();
    const proformaEtd=$('#logisticsProformaEtd')?.value||draft.proformaEtd||existing.proformaEtd||'';
    if(!vesselName||!billOfLadingNumber||!proformaEtd){
      return fail('Enter vessel name, booking number and departure date before confirming.',
                  '确认前请填写船名、订舱编号和预计离港日期。');
    }
    let dataUrl=draft.pendingShippingOrderDataUrl||existing.shippingOrderDataUrl||'';
    let fileName=draft.pendingShippingOrderName||existing.shippingOrderName||'';
    // Video mode: a large optional Shipping Order must never block progress.
    // The UI remains unchanged, but oversized attachments are not stored.
    const demoSOTooLarge=!!(window.CL_VIDEO_DEMO_NO_DOCUMENTS&&shippingOrderFile&&shippingOrderFile.size>10485760);
    if(shippingOrderFile&&!demoSOTooLarge&&(!dataUrl||fileName!==shippingOrderFile.name)){
      dataUrl=await readFileAsDataUrl(shippingOrderFile);
      fileName=shippingOrderFile.name;
    }
    if(demoSOTooLarge){
      const draftSlot=getTaskRoomDraft(groupKey).logistics||{};
      draftSlot.pendingShippingOrderDataUrl='';
      draftSlot.pendingShippingOrderName='';
      getTaskRoomDraft(groupKey).logistics=draftSlot;
    }
    if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&(!dataUrl||!fileName)){
      return fail('Upload a Shipping Order (SO) before confirming the booking.',
                  '确认订舱前请上传订舱单（SO）。');
    }
    const update={
      ...existing,
      vesselName,billOfLadingNumber,proformaEtd,
      shippingOrderName:fileName,shippingOrderDataUrl:dataUrl,
      shippingOrderUploadedBy:shippingOrderFile||draft.pendingShippingOrderDataUrl?(me?.u||existing.shippingOrderUploadedBy||''):(existing.shippingOrderUploadedBy||me?.u||''),
      shippingOrderUploadedAt:shippingOrderFile||draft.pendingShippingOrderDataUrl?nowStamp():(existing.shippingOrderUploadedAt||nowStamp())
    };
    const originalTasks=JSON.stringify(salesProjectTasks);
    const originalWorkspaces=JSON.stringify(taskWorkspaces);
    const originalCalItems=JSON.stringify(calItems);
    const backupKeys=['clSalesProjectTasks','clTaskWorkspaces','clCalendarItems'];
    const persistedBackup=Object.fromEntries(backupKeys.map(k=>[k,clStore.getItem(k)]));
    const restorePreviousState=()=>{
      salesProjectTasks=JSON.parse(originalTasks);
      taskWorkspaces=JSON.parse(originalWorkspaces);
      calItems=JSON.parse(originalCalItems);
      // saveLocalState writes sequentially. Restore a partially committed
      // project when a later write (often a large attachment) fails.
      for(const key of backupKeys){
        try{if(persistedBackup[key]===null)clStore.removeItem(key);
            else clStore.setItem(key,persistedBackup[key]);}
        catch(err){console.warn('Could not roll back',key,err);}
      }
      try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}
    };
    const previousStage=taskCargoStatus(task);
    try{
      const record=syncShippingOrderToWorkspace(groupKey,update);
      if(record)update.shippingOrderWorkspaceFileId=record.id;
      salesProjectTasks.forEach(t=>{
        if((t.groupId||t.id)!==groupKey)return;
        t.logisticsUpdate={...update};
        // The booking is now confirmed. The next screen collects pickup details.
        // If booking was prepared early, retain the QA/QC/Manufacturing gate.
        if(previousStage==='Vessel and Container Booking')t.cargoStatus='Ready for Pickup';
        t.cargoUpdatedAt=nowStamp();
      });
      const updatedTask=salesProjectTasks.find(t=>(t.groupId||t.id)===groupKey)||task;
      addCargoUpdate(updatedTask,{type:'logisticsUpdated',vesselName:update.vesselName,
        bookingNumber:update.billOfLadingNumber,proformaEtd:update.proformaEtd,
        shippingOrderName:update.shippingOrderName,stage:taskCargoStatus(updatedTask)});
      if(previousStage==='Vessel and Container Booking'){
        addCargoUpdate(updatedTask,{type:'stageChanged',fromStage:'bookingStage',
          toStage:'readyPickup',stage:'Ready for Pickup'});
      }
      syncProjectEtdCalendar(updatedTask,update);
      // saveLocalState avoids save()->handleLiveSync(true), which was rendering
      // a half-updated form before the explicit task-room transition below.
      const result=saveLocalState();
      const savedTasks=JSON.parse(clStore.getItem('clSalesProjectTasks')||'[]');
      const savedWorkspaces=JSON.parse(clStore.getItem('clTaskWorkspaces')||'{}');
      const saved=savedTasks.find(t=>t.id===taskId)||savedTasks.find(t=>(t.groupId||t.id)===groupKey);
      const savedDoc=(savedWorkspaces[groupKey]?.files||[]).find(file=>file.id===update.shippingOrderWorkspaceFileId);
      const storedSO=saved?.logisticsUpdate?.shippingOrderDataUrl||'';
      // Large documents are saved as IndexedDB references in clStore.
      // Check consistency between project and workspace, not raw Data URL equality.
      const documentVerified=window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!update.shippingOrderDataUrl ||
        (!!savedDoc&&!!storedSO&&storedSO===savedDoc.dataUrl&&
          (storedSO===update.shippingOrderDataUrl||storedSO.startsWith('idb://')));
      const verified=result?.ok!==false&&!!saved&&
        saved.logisticsUpdate?.shippingOrderName===update.shippingOrderName&&
        saved.logisticsUpdate?.vesselName===update.vesselName&&
        (previousStage!=='Vessel and Container Booking'||saved.cargoStatus==='Ready for Pickup')&&
        documentVerified;
      if(!verified){
        restorePreviousState();
        return fail('Booking could not be saved completely. Check your connection and try a smaller Shipping Order file.',
                    '订舱信息未能完整保存。请检查网络连接，或尝试使用更小的订舱单文件。');
      }
      if(typeof window.clCommitLogisticsBooking==='function'){
        window.clCommitLogisticsBooking(groupKey,updatedTask.projectId,update,taskCargoStatus(updatedTask));
      }
      clearTaskRoomDraft(groupKey,'logistics');
      try{liveSyncSnapshot=JSON.stringify(readPersistedState());}catch(_){}
      updateNotificationBadge();
      try{liveSyncChannel?.postMessage({type:'live-update',sourceId:liveSyncId,at:Date.now()});}catch(_){}
      renderAdmin('taskRoom',{preserveScroll:true,animate:false});
      if(typeof showSuccessToast==='function')showSuccessToast(
        L==='zh'?'订舱信息已保存。下一步：安排提货。':'Booking saved. Next: arrange pickup details.');
      return true;
    }catch(error){
      console.error('CargoLink logistics booking save failed:',error);
      restorePreviousState();
      return fail('Booking update failed. Please try again or use a smaller Shipping Order.',
                  '订舱更新失败。请重试，或上传更小的订舱单。');
    }
  }catch(error){
    console.error('CargoLink logistics file reading failed:',error);
    return fail('Unable to read the Shipping Order. Please select the file again.',
                '无法读取订舱单，请重新选择文件。');
  }finally{
    window.__clLogisticsBookingSaving=false;
    const button=$('#logisticsWorkForm button[type="submit"]');
    if(button){button.disabled=false;button.removeAttribute('aria-busy');}
    releaseFilePickerSyncPause(2500);
  }
}
function updatePickupWork(taskId){
  // A confirmed pickup is a handover to Manufacturing, not an automatic
  // transition to In Transit. That happens after physical collection.
  if(window.__clPickupSubmitting)return false;
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!canUpdateLogisticsWork(task)||!shouldShowPickupUpdateForm(task))return false;
  if(currentPickupUpdate(task)?.confirmedByLogistics){
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    return true;
  }
  const form=$('#logisticsPickupForm');
  if(!form||!form.checkValidity()){
    form?.reportValidity();
    return false;
  }
  // Capture EVERY row. Previously incomplete rows were silently discarded,
  // and the save result was never checked before the form disappeared.
  const drivers=collectPickupDrivers(true);
  const pickupDate=$('#pickupDateInput')?.value||'';
  if(!drivers.length||!pickupDate||drivers.some(driver=>
    !driver.driverName||!driver.licensePlateNumber||!driver.driverPhoneNumber||
    !driver.containerNumber||!driver.sealNumber)){
    const notice=L==='zh'?'请填写所有司机资料及提货日期。':'Enter every driver detail and the pickup date before confirming.';
    showMsg($('#logisticsWorkMsg'),notice);
    showRequirementToast(notice);
    return false;
  }
  const submitButton=form.querySelector('button[type="submit"]');
  window.__clPickupSubmitting=true;
  if(submitButton){submitButton.disabled=true;submitButton.setAttribute('aria-busy','true');}
  const groupKey=taskGroupKey(task);
  const primaryDriver=drivers[0];
  const update={
    drivers,driverName:primaryDriver.driverName,
    licensePlateNumber:primaryDriver.licensePlateNumber,
    driverPhoneNumber:primaryDriver.driverPhoneNumber,
    pickupDate,containerNumber:primaryDriver.containerNumber,
    sealNumber:primaryDriver.sealNumber,
    confirmedByLogistics:true,confirmedByManufacturing:false,
    confirmedBy:'',confirmedAt:''
  };
  try{
    const previousStage=taskCargoStatus(task);
    salesProjectTasks.forEach(t=>{
      if(taskGroupKey(t)!==groupKey)return;
      t.pickupUpdate={...update,drivers:drivers.map(driver=>({...driver}))};
      t.cargoStatus='Ready for Pickup';
      t.cargoUpdatedAt=nowStamp();
    });
    const updatedTask=salesProjectTasks.find(t=>taskGroupKey(t)===groupKey)||task;
    addCargoUpdate(updatedTask,{type:'pickupUpdated',driverName:update.driverName,
      licensePlateNumber:update.licensePlateNumber,driverPhoneNumber:update.driverPhoneNumber,
      pickupDate:update.pickupDate,containerNumber:update.containerNumber,
      sealNumber:update.sealNumber,drivers:update.drivers,stage:'Ready for Pickup'});
    if(previousStage!=='Ready for Pickup')addCargoUpdate(updatedTask,
      {type:'stageChanged',fromStage:taskCargoStageKey(previousStage),
        toStage:'readyPickup',stage:'Ready for Pickup'});
    syncProjectPickupCalendar(updatedTask,update);
    const result=save();
    // Check the *persisted* records, not only the in-memory objects. A quota
    // failure or safety rollback must never masquerade as a successful handover.
    const persisted=JSON.parse(clStore.getItem('clSalesProjectTasks')||'[]');
    const matched=persisted.filter(row=>taskGroupKey(row)===groupKey);
    const verified=result?.ok!==false&&matched.length>0&&matched.every(row=>
      row.cargoStatus==='Ready for Pickup'&&
      row.pickupUpdate?.confirmedByLogistics===true&&
      row.pickupUpdate?.pickupDate===pickupDate&&
      Array.isArray(row.pickupUpdate?.drivers)&&
      row.pickupUpdate.drivers.length===drivers.length);
    if(!verified)throw new Error('Pickup save did not persist in all project records');
    clearTaskRoomDraft(groupKey,'pickup');
    // Explicitly render the next (waiting-for-Manufacturing) screen. Do not
    // rely on a side effect of the live-sync refresh to move the UI forward.
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    showSuccessToast(L==='zh'?'提货资料已保存，等待生产部确认提货。':
      'Pickup saved. Awaiting Manufacturing pickup confirmation.');
    return true;
  }catch(error){
    console.error('CargoLink pickup confirmation failed:',error);
    // The V7 save guard restores incomplete browser writes. Reload that safe
    // persisted state in memory so an unsaved stage is never shown as complete.
    try{applyAppState(readPersistedState());}catch(recoveryError){
      console.error('Could not reload saved CargoLink pickup state:',recoveryError);
    }
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    showRequirementToast(L==='zh'?'提货更新未能保存，原有资料已保留。请重试。':
      'Pickup update could not be saved. Existing data was kept; please retry.');
    return false;
  }finally{
    window.__clPickupSubmitting=false;
    if(submitButton?.isConnected){submitButton.disabled=false;submitButton.removeAttribute('aria-busy');}
  }
}
function confirmPickupByManufacturing(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!canConfirmPickupByManufacturing(task))return;
  const groupKey=task.groupId||task.id;
  const pickup=currentPickupUpdate(task);
  salesProjectTasks.forEach(t=>{
    if((t.groupId||t.id)!==groupKey)return;
    t.pickupUpdate={...(t.pickupUpdate||{}),confirmedByManufacturing:true,confirmedBy:me.u,confirmedAt:nowStamp()};
    t.cargoStatus='In Transit';
    t.cargoUpdatedAt=nowStamp();
  });
  const updatedTask=salesProjectTasks.find(t=>(t.groupId||t.id)===groupKey)||task;
  addCargoUpdate(updatedTask,{type:'pickupConfirmed',pickupDate:pickup.pickupDate||'',stage:'In Transit'});
  addCargoUpdate(updatedTask,{type:'stageChanged',fromStage:'readyPickup',toStage:'inTransit',stage:'In Transit'});
  calItems=calItems.filter(item=>!(item.source==='projectPickup'&&(item.projectGroupId===groupKey||String(item.title||'').startsWith(`${updatedTask.projectId} · `))));
  save();
  showMsg($('#manufacturingPickupMsg'),tr('pickupConfirmedByManufacturing'));
  renderAdmin('taskRoom');
}
function completeTransitToDelivered(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!task||!isLogisticsUser()||!canAccessSalesTask(task)||task.status!=='Ongoing'||taskCargoStatus(task)!=='In Transit')return;
  const groupKey=task.groupId||task.id;
  salesProjectTasks.forEach(t=>{
    if((t.groupId||t.id)!==groupKey)return;
    t.cargoStatus='Customs Clearance';
    t.cargoUpdatedAt=nowStamp();
  });
  const updatedTask=salesProjectTasks.find(t=>(t.groupId||t.id)===groupKey)||task;
  addCargoUpdate(updatedTask,{type:'customsCompleted',stage:'Customs Clearance'});
  addCargoUpdate(updatedTask,{type:'stageChanged',fromStage:'inTransit',toStage:'customsClearance',stage:'Customs Clearance'});
  save();
  showMsg($('#logisticsTransitMsg'),tr('customsCompletedMsg'));
  renderAdmin('taskRoom');
}
function updateFinalDeliveryWork(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!task||!isLogisticsUser()||!canAccessSalesTask(task)||task.status!=='Ongoing'||taskCargoStatus(task)!=='Customs Clearance')return;
  const groupKey=task.groupId||task.id;
  const existing=currentFinalDeliveryUpdate(task);
  const draft=getTaskRoomDraft(groupKey).finalDelivery||{};
  const billFile=$('#arrivalBillOfLadingInput')?.files?.[0]||null;
  if(!window.CL_VIDEO_DEMO_NO_DOCUMENTS&&!existing.billOfLadingDataUrl&&!draft.pendingBillOfLadingDataUrl&&!billFile){
    showMsg($('#finalDeliveryMsg'),tr('billOfLadingRequired'));
    return;
  }
  const update={
    eta:$('#arrivalEtaInput')?.value||draft.eta||'',
    destinationCountry:$('#arrivalDestinationCountry')?.value.trim()||draft.destinationCountry||'',
    destinationPort:$('#arrivalDestinationPort')?.value.trim()||draft.destinationPort||'',
    billOfLadingName:draft.pendingBillOfLadingName||existing.billOfLadingName||'',
    billOfLadingDataUrl:draft.pendingBillOfLadingDataUrl||existing.billOfLadingDataUrl||'',
    billOfLadingUploadedBy:existing.billOfLadingUploadedBy||'',
    billOfLadingUploadedAt:existing.billOfLadingUploadedAt||''
  };
  if(billFile){
    update.billOfLadingName=billFile.name;
    update.billOfLadingDataUrl=draft.pendingBillOfLadingDataUrl||existing.billOfLadingDataUrl||'';
    update.billOfLadingUploadedBy=me.u;
    update.billOfLadingUploadedAt=nowStamp();
  }
  const billFileRecord=syncBillOfLadingToWorkspace(groupKey,update);
  if(billFileRecord)update.billOfLadingWorkspaceFileId=billFileRecord.id;
  salesProjectTasks.forEach(t=>{
    if((t.groupId||t.id)!==groupKey)return;
    t.finalDeliveryUpdate={...update};
    t.cargoStatus='Delivered';
    t.status='Completed';
    t.cargoUpdatedAt=nowStamp();
  });
  logisticsTasks.forEach(t=>{
    if((t.linkedSalesGroupId||t.linkedSalesTaskId)===groupKey)t.status='Completed';
  });
  const updatedTask=salesProjectTasks.find(t=>(t.groupId||t.id)===groupKey)||task;
  addCargoUpdate(updatedTask,{type:'arrivalDetailsUpdated',eta:update.eta,destinationCountry:update.destinationCountry,destinationPort:update.destinationPort,billOfLadingName:update.billOfLadingName,stage:'Delivered'});
  addCargoUpdate(updatedTask,{type:'stageChanged',fromStage:'customsClearance',toStage:'deliveredStage',stage:'Delivered'});
  clearTaskRoomDraft(groupKey,'finalDelivery');
  save();
  showMsg($('#finalDeliveryMsg'),tr('arrivalDetailsUpdated'));
  currentTaskRoomId=null;
  currentWorkspaceFolderId='root';
  currentTaskSearch='';
  renderAdmin('completed');
}
function canEditSalesTask(task){
  return !!task && (isFullAccessUser() || (isSalesUser() && task.createdBy===me?.u && !task.projectConfirmed));
}
function canDeleteSalesTask(task){
  return !!task && (isFullAccessUser() || (isSalesUser() && task.createdBy===me?.u && !task.projectConfirmed));
}
function canDeleteCompletedSalesTask(task){
  return !!task && isAdminUser() && task.status==='Completed';
}
function canConfirmProject(task){
  return !!task && (isSalesUser() || isAdminUser()) && task.createdBy===me?.u && task.status==='Ongoing' && !task.projectConfirmed;
}
function salesTaskStatusLabel(task,showCompleted=false){
  if(showCompleted || task?.status==='Completed') return tr('completedTab');
  if(task?.projectConfirmed){
    if(taskCargoStatus(task)==='Procurement')return tr('handedOverToProcurement');
    return taskCargoStatus(task)==='Manufacturing'
      ? tr('handedOverToManufacturing')
      : tr('handedOverToLogistics');
  }
  return tr('ongoingTab');
}
function confirmProjectTask(id){
  const task=salesProjectTasks.find(t=>t.id===id);
  if(!canConfirmProject(task))return;
  const groupKey=task.groupId||task.id;
  salesProjectTasks.forEach(t=>{
    if((t.groupId||t.id)!==groupKey)return;
    t.projectConfirmed=true;
    t.cargoStatus='Procurement';
    t.cargoUpdatedAt=nowStamp();
  });
  addCargoUpdate(salesProjectTasks.find(t=>(t.groupId||t.id)===groupKey)||task,{type:'confirmed',stage:'Procurement'});
  save();
  showMsg($('#salesTaskMsg'),tr('projectConfirmed'));
  renderAdmin(page==='taskRoom'?'taskRoom':'ongoing');
}
function updateTaskCargoStatus(taskId,status){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!task||!canUpdateCargoStage(task))return;
  const fromStage=taskCargoStatus(task);
  task.cargoStatus=status;
  task.cargoUpdatedAt=nowStamp();
  addCargoUpdate(task,{type:'stageChanged',fromStage:taskCargoStageKey(fromStage),toStage:taskCargoStageKey(status),stage:status});
  save();
  renderAdmin('taskRoom');
}
function clampProgress(value){
  const n=Number(value);
  if(Number.isNaN(n))return 0;
  return Math.max(0,Math.min(100,Math.round(n)));
}
function cargoProgressPercent(task){
  const items=Array.isArray(task?.items)?task.items.filter(item=>item&&item.name&&(item.quantity||item.tonnage)):[];
  if(items.length){
    const average=items.reduce((sum,item)=>sum+itemProgressPercent(item),0)/items.length;
    return clampProgress(average);
  }
  const stages=cargoStages();
  const index=stages.findIndex(stage=>stage.value===taskCargoStatus(task));
  if(index<0)return 0;
  if(stages.length<=1)return 100;
  return Math.round((index/(stages.length-1))*100);
}
function taskProgressHTML(task){
  const percent=cargoProgressPercent(task);
  return `<div class="progressBlock"><div class="progressLabel"><span>${tr('projectManufacturingProgress')}</span><span>${percent}%</span></div><div class="progressTrack"><div class="progressFill" style="width:${percent}%"></div></div></div>`;
}
function trackerStages(){
  return [
    {label:'inquiry'},
    {label:'procurementStageDisplay'},
    {label:'manufacturingStage'},
    {label:'qualityCheckStageDisplay'},
    {label:'logisticsStageDisplay'},
    {label:'customClearanceStageDisplay'},
    {label:'shippedDestinationStageDisplay'}
  ];
}
function taskTrackerStageIndex(task){
  const stage=taskCargoStatus(task);
  if(stage==='Inquiry')return 0;
  if(stage==='Procurement')return 1;
  if(stage==='Manufacturing')return 2;
  if(stage==='Vessel and Container Booking')return 3;
  if(stage==='Ready for Pickup')return 4;
  if(stage==='In Transit')return 4;
  if(stage==='Customs Clearance')return 5;
  if(stage==='Delivered')return 6;
  return 0;
}
function taskCargoTrackerHTML(task){
  const currentIndex=taskTrackerStageIndex(task);
  return `<div class="cargoTracker" style="margin:12px 0 10px">${trackerStages().map((stage,index)=>{const active=index===currentIndex;const done=index<currentIndex;return `<button class="cargoStageBtn ${done?'done':''} ${active?'active':''}" disabled>${tr(stage.label)}</button>`}).join('')}</div>`
}
function itemProgressPercent(item){
  const totalTonnage=Math.max(0,Number(item?.tonnage)||0);
  const completedTonnage=Math.max(0,Number(item?.completedTonnage)||0);
  if(totalTonnage>0&&completedTonnage>=0)return clampProgress((completedTonnage/totalTonnage)*100);
  return clampProgress(item?.progress||0);
}
function itemProgressHTML(item){
  const percent=itemProgressPercent(item);
  return `<div class="progressBlock"><div class="progressLabel"><span>${tr('progress')}</span><span>${percent}%</span></div><div class="progressTrack"><div class="progressFill" style="width:${percent}%"></div></div></div>`;
}
function taskGroupKey(task){
  return task?.groupId||task?.id||'';
}
function representativeTask(task){
  const key=taskGroupKey(task);
  return salesProjectTasks.find(entry=>(entry.groupId||entry.id)===key)||task;
}
function linkedSalesRepresentativeForDepartmentTask(task){
  const key=task?.linkedSalesGroupId||task?.linkedSalesTaskId||'';
  return salesProjectTasks.find(entry=>(entry.groupId||entry.id)===key)||null;
}
function departmentTaskIsCompleted(task){
  const linked=linkedSalesRepresentativeForDepartmentTask(task);
  if(linked)return linked.status==='Completed';
  return task?.status==='Completed';
}
function taskEstimatedCompletionDate(task){
  const items=Array.isArray(representativeTask(task)?.items)?representativeTask(task).items:[];
  const dates=items.map(item=>String(item?.estimatedCompletion||'').trim()).filter(Boolean).sort();
  return dates.length?dates[dates.length-1]:'';
}
function logisticsInvolvedUsers(task){
  const key=taskGroupKey(task);
  const names=new Set();
  salesProjectTasks.filter(entry=>(entry.groupId||entry.id)===key&&entry.assignedDept==='Logistics').forEach(entry=>names.add(entry.assignedTo));
  logisticsTasks.filter(entry=>(entry.linkedSalesGroupId||entry.linkedSalesTaskId)===key||entry.linkedSalesGroupId===key).forEach(entry=>{
    names.add(entry.assignedTo);
    names.add(entry.createdBy);
  });
  const workspace=getTaskWorkspace(key);
  (workspace.extraParticipants||[]).forEach(name=>{
    const user=getUserRecord(name);
    if(user?.dept==='Logistics')names.add(name);
  });
  return [...names].filter(name=>getUserRecord(name)?.dept==='Logistics');
}
function projectLinkedInternalUsers(task){
  if(!task)return [];
  const key=taskGroupKey(task);
  const workspace=getTaskWorkspace(key);
  const names=new Set();
  salesProjectTasks.filter(entry=>(entry.groupId||entry.id)===key).forEach(entry=>{
    if(entry.createdBy)names.add(entry.createdBy);
    if(entry.assignedTo)names.add(entry.assignedTo);
  });
  manufacturingTasks.filter(entry=>(entry.linkedSalesGroupId||entry.linkedSalesTaskId)===key).forEach(entry=>{
    if(entry.assignedTo)names.add(entry.assignedTo);
    if(entry.createdBy)names.add(entry.createdBy);
  });
  procurementTasks.filter(entry=>(entry.linkedSalesGroupId||entry.linkedSalesTaskId)===key).forEach(entry=>{
    if(entry.assignedTo)names.add(entry.assignedTo);
    if(entry.createdBy)names.add(entry.createdBy);
  });
  logisticsTasks.filter(entry=>(entry.linkedSalesGroupId||entry.linkedSalesTaskId)===key).forEach(entry=>{
    if(entry.assignedTo)names.add(entry.assignedTo);
    if(entry.createdBy)names.add(entry.createdBy);
  });
  (workspace.extraParticipants||[]).forEach(name=>names.add(name));
  return [...names].filter(name=>{
    const user=getUserRecord(name);
    return user && user.role!=='Client';
  });
}
function projectPickupCalendarUsers(task){
  return projectLinkedInternalUsers(task).filter(name=>{
    const user=getUserRecord(name);
    return user && ['Manufacturing','Logistics'].includes(user.dept);
  });
}
function syncLogisticsEtaCalendar(task){
  const key=taskGroupKey(task);
  const eta=taskEstimatedCompletionDate(task);
  const recipients=logisticsInvolvedUsers(task);
  calItems=calItems.filter(item=>!(item.source==='logisticsEta'&&item.projectGroupId===key));
  if(!eta||!recipients.length)return;
  recipients.forEach(username=>{
    calItems.push({
      title:`${task.projectId} · ${tr('autoEtaCalendarTitle')}`,
      date:eta,
      time:'',
      location:'',
      person:'',
      reminder:'',
      remarks:`${tr('progress')}: ${cargoProgressPercent(task)}%`,
      owner:username,
      source:'logisticsEta',
      projectGroupId:key
    });
  });
}
function procurementAndManufacturingCalendarUsers(task){
  return projectLinkedInternalUsers(task).filter(name=>{
    const user=getUserRecord(name);
    return user&&['Procurement','Manufacturing'].includes(user.dept);
  });
}
function syncProcurementDeliveryCalendar(task,procurementUpdate={}){
  const key=taskGroupKey(task);
  const deliveryDate=procurementUpdate?.deliveryDate||'';
  const recipients=procurementAndManufacturingCalendarUsers(task);
  calItems=calItems.filter(item=>!(item.source==='procurementDelivery'&&item.projectGroupId===key));
  if(!deliveryDate||!recipients.length)return;
  recipients.forEach(username=>{
    calItems.push({
      title:`${task.projectId} · ${tr('estimatedProcurementDelivery')}`,
      date:deliveryDate,
      time:'',
      location:task.destinationCountry||'',
      person:'',
      reminder:'',
      remarks:procurementUpdate.orderId?`${tr('orderId')}: ${procurementUpdate.orderId}`:'',
      owner:username,
      source:'procurementDelivery',
      projectGroupId:key
    });
  });
}
function syncProjectEtdCalendar(task,logisticsUpdate={}){
  const key=taskGroupKey(task);
  const etd=logisticsUpdate?.proformaEtd||'';
  const recipients=projectLinkedInternalUsers(task);
  calItems=calItems.filter(item=>!(item.source==='projectEtd'&&item.projectGroupId===key));
  if(!etd||!recipients.length)return;
  recipients.forEach(username=>{
    calItems.push({
      title:`${task.projectId} · ${tr('autoProformaEtdCalendarTitle')}`,
      date:etd,
      time:'',
      location:logisticsUpdate.vesselName||'',
      person:'',
      reminder:'',
      remarks:[logisticsUpdate.billOfLadingNumber?`${tr('billOfLadingNumber')}: ${logisticsUpdate.billOfLadingNumber}`:'',logisticsUpdate.shippingOrderName?`${tr('uploadShippingOrder')}: ${logisticsUpdate.shippingOrderName}`:''].filter(Boolean).join(' · '),
      owner:username,
      source:'projectEtd',
      projectGroupId:key
    });
  });
}
function syncProjectPickupCalendar(task,pickupUpdate={}){
  const key=taskGroupKey(task);
  const pickupDate=pickupUpdate?.pickupDate||'';
  const recipients=projectPickupCalendarUsers(task);
  calItems=calItems.filter(item=>!(item.source==='projectPickup'&&item.projectGroupId===key));
  if(!pickupDate||!recipients.length)return;
  recipients.forEach(username=>{
    calItems.push({
      title:`${task.projectId} · ${tr('autoPickupCalendarTitle')}`,
      date:pickupDate,
      time:'',
      location:'',
      person:(Array.isArray(pickupUpdate.drivers)?pickupUpdate.drivers:normalizePickupDrivers(pickupUpdate)).map(driver=>driver.driverName).filter(Boolean).join(' / '),
      reminder:'',
      remarks:(Array.isArray(pickupUpdate.drivers)?pickupUpdate.drivers:normalizePickupDrivers(pickupUpdate)).flatMap((driver,index)=>[
        driver.licensePlateNumber?`${tr('licensePlateNumber')} ${index+1}: ${driver.licensePlateNumber}`:'',
        driver.containerNumber?`${tr('containerNumber')} ${index+1}: ${driver.containerNumber}`:'',
        driver.sealNumber?`${tr('sealNumber')} ${index+1}: ${driver.sealNumber}`:''
      ]).filter(Boolean).join(' · '),
      owner:username,
      source:'projectPickup',
      projectGroupId:key
    });
  });
}
function shouldShowCalendarAutoItem(item){
  const groupKey=item?.projectGroupId||'';
  const task=groupKey?salesProjectTasks.find(entry=>(entry.groupId||entry.id)===groupKey):null;
  if(item?.source==='procurementDelivery')return !!task && task.status!=='Completed' && !procurementItemsReceived(task);
  if(item?.source==='logisticsEta')return !!task && task.status!=='Completed' && taskCargoStatus(task)==='Manufacturing';
  if(item?.source==='projectPickup')return !!task && task.status!=='Completed' && taskCargoStatus(task)==='Ready for Pickup' && !currentPickupUpdate(task)?.confirmedByManufacturing;
  if(item?.source==='projectEtd')return !!task && task.status!=='Completed' && ['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(taskCargoStatus(task));
  return true;
}
function clearProjectAutoCalendarEntries(groupKey){
  calItems=calItems.filter(item=>!(item.projectGroupId===groupKey&&['procurementDelivery','logisticsEta','projectEtd','projectPickup'].includes(item.source)));
}
function logisticsMilestoneAlertMeta(alert){
  const eta=alert.eta||'-';
  if(alert.kind==='completed')return `${tr('logisticsCompletedMeta')}`;
  const arrange=alert.threshold>=90?` · ${tr('logisticsArrangeNow')}`:'';
  return `${tr('estimatedCompletionNotice')}: ${eta}${arrange}`;
}
function activeLogisticsMilestoneNotifications(){
  if(!me?.u)return [];
  return logisticsMilestoneNotifications
    .filter(alert=>alert.recipient===me.u&&!clearedLogisticsMilestoneNotifications.includes(alert.id))
    .sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
}
function clearLogisticsMilestoneNotification(id){
  if(!id)return;
  clearedLogisticsMilestoneNotifications=[...new Set([...clearedLogisticsMilestoneNotifications,id])];
  save();
  updateNotificationBell();
}
function clearAllNotifications(){
  const logisticsIds=activeLogisticsMilestoneNotifications().map(alert=>alert.id);
  if(logisticsIds.length){
    clearedLogisticsMilestoneNotifications=[...new Set([...clearedLogisticsMilestoneNotifications,...logisticsIds])];
  }
  clearVisibleConfirmedManufacturingNotifications();
  clearVisibleAssignedManufacturingNotifications();
  clearVisiblePickupReadyNotifications();
  clearVisibleDueSoonNotifications();
  save();
  updateNotificationBell();
  if($('#notificationsModal')?.classList.contains('show'))$('#notificationsBody').innerHTML=notificationsHTML();
}
function triggerLogisticsMilestoneNotifications(task,previousProgress){
  const currentProgress=cargoProgressPercent(task);
  const eta=taskEstimatedCompletionDate(task);
  const key=taskGroupKey(task);
  const recipients=logisticsInvolvedUsers(task);
  [50,75,90].forEach(threshold=>{
    if(previousProgress>=threshold||currentProgress<threshold)return;
    recipients.forEach(username=>{
      const existing=logisticsMilestoneNotifications.find(alert=>alert.recipient===username&&alert.projectGroupId===key&&alert.threshold===threshold&&alert.kind!=='completed');
      if(existing){
        existing.eta=eta;
        existing.createdAt=nowStamp();
        existing.kind='milestone';
        clearedLogisticsMilestoneNotifications=clearedLogisticsMilestoneNotifications.filter(id=>id!==existing.id);
        return;
      }
      logisticsMilestoneNotifications.push({
        id:`LOG-NOTIF-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
        recipient:username,
        projectGroupId:key,
        projectId:task.projectId,
        threshold,
        eta,
        kind:'milestone',
        createdAt:nowStamp()
      });
    });
  });
}
function triggerLogisticsCompletedNotification(task){
  const key=taskGroupKey(task);
  const recipients=logisticsInvolvedUsers(task);
  recipients.forEach(username=>{
    const existing=logisticsMilestoneNotifications.find(alert=>alert.recipient===username&&alert.projectGroupId===key&&alert.kind==='completed');
    if(existing){
      existing.eta='';
      existing.createdAt=nowStamp();
      clearedLogisticsMilestoneNotifications=clearedLogisticsMilestoneNotifications.filter(id=>id!==existing.id);
      return;
    }
    logisticsMilestoneNotifications.push({
      id:`LOG-COMP-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
      recipient:username,
      projectGroupId:key,
      projectId:task.projectId,
      threshold:100,
      eta:'',
      kind:'completed',
      createdAt:nowStamp()
    });
  });
}
function syncLogisticsProgressAutomation(task,previousProgress=0,completedNow=false){
  if(completedNow){
    const key=taskGroupKey(task);
    calItems=calItems.filter(item=>!(item.source==='logisticsEta'&&item.projectGroupId===key));
  }else{
    syncLogisticsEtaCalendar(task);
  }
  triggerLogisticsMilestoneNotifications(task,previousProgress);
  if(completedNow)triggerLogisticsCompletedNotification(task);
  updateNotificationBadge();
}
function taskItemsHTML(task){
  const items=Array.isArray(task?.items)?task.items.filter(item=>item.name&&(item.quantity||item.tonnage)):[];
  if(!items.length)return '';
  return `<div class="taskRequirements">${items.map((item,index)=>`<div class="requirementCard"><div class="requirementHead"><b>${escapeHtml(item.name)}</b><span class="role">Item ${index+1}</span></div><div class="requirementMetrics"><span>${tr('quantity')}: ${escapeHtml(item.quantity||'-')}</span><span>${tr('tonnage')}: ${escapeHtml(item.tonnage||'-')}</span>${item.completedQuantity!==undefined&&item.completedQuantity!==''?`<span>${tr('quantityDone')}: ${escapeHtml(item.completedQuantity||0)}</span>`:''}${item.completedTonnage!==undefined&&item.completedTonnage!==''?`<span>${tr('doneTonnage')}: ${escapeHtml(item.completedTonnage||0)}</span>`:''}</div>${item.description?`<div class="requirementNote">${escapeHtml(item.description)}</div>`:''}${item.estimatedCompletion?`<div class="requirementNote">${tr('estimatedCompletionDate')}: ${escapeHtml(item.estimatedCompletion)}</div>`:''}${itemProgressHTML(item)}</div>`).join('')}</div>`;
}
function ongoingSalesJobsForCurrentManager(){
  const dept=currentManagerAssignmentDept();
  if(!dept)return [];
  return salesProjectTasks.filter(task=>task.status==='Ongoing'&&task.assignedTo===me?.u&&task.assignedDept===dept&&task.projectConfirmed);
}
function pendingWorkerAssignmentTasks(){
  return ongoingSalesJobsForCurrentManager().filter(task=>linkedDepartmentTasksForSalesTask(task.id).length===0);
}
function confirmedManufacturingNotificationTasks(){
  if(!isManufacturingUser())return [];
  if(isManufacturingManager()){
    return salesProjectTasks.filter(task=>task.status==='Ongoing'&&task.projectConfirmed&&task.assignedDept==='Manufacturing'&&task.assignedTo===me?.u&&taskCargoStatus(task)==='Manufacturing'&&procurementReceiptRequired(task)&&!procurementItemsReceived(task));
  }
  const linkedKeys=new Set(
    manufacturingTasks
      .filter(task=>task.status==='Ongoing'&&task.assignedTo===me?.u)
      .map(task=>task.linkedSalesGroupId||task.linkedSalesTaskId)
      .filter(Boolean)
  );
  return dashboardGroupedTasks(salesProjectTasks.filter(task=>task.status==='Ongoing'&&task.projectConfirmed&&linkedKeys.has(task.groupId||task.id)&&taskCargoStatus(task)==='Manufacturing'&&procurementReceiptRequired(task)&&!procurementItemsReceived(task)));
}
function assignedManufacturingNotificationTasks(){
  if(isManufacturingUser()&&!isManufacturingManager())return manufacturingTasks.filter(task=>task.status==='Ongoing'&&task.assignedTo===me?.u);
  if(isProcurementUser()&&!isProcurementManager())return procurementTasks.filter(task=>task.status==='Ongoing'&&task.assignedTo===me?.u);
  return [];
}
function assignedManufacturingNotificationKey(task){
  return `${task.id||''}|${task.createdAt||''}`;
}
function activeAssignedManufacturingNotificationTasks(){
  return assignedManufacturingNotificationTasks().filter(task=>!clearedAssignedManufacturingNotifications.includes(assignedManufacturingNotificationKey(task)));
}
function clearAssignedManufacturingNotifications(keys=[]){
  if(!keys.length)return;
  clearedAssignedManufacturingNotifications=[...new Set([...clearedAssignedManufacturingNotifications,...keys])];
  save();
  updateNotificationBell();
}
function clearVisibleAssignedManufacturingNotifications(){
  clearAssignedManufacturingNotifications(activeAssignedManufacturingNotificationTasks().map(assignedManufacturingNotificationKey));
}
function pickupReadyNotificationTasks(){
  if(!isManufacturingUser())return [];
  const seen=new Set();
  return salesProjectTasks
    .filter(task=>task.status==='Ongoing'&&taskCargoStatus(task)==='Ready for Pickup'&&canAccessSalesTask(task))
    .filter(task=>{
      const pickup=currentPickupUpdate(task);
      if(!pickup?.confirmedByLogistics||pickup?.confirmedByManufacturing||!pickup?.pickupDate)return false;
      const key=task.groupId||task.id;
      if(seen.has(key))return false;
      seen.add(key);
      return true;
    });
}
function pickupReadyNotificationKey(task){
  const pickup=currentPickupUpdate(task);
  return `${task.groupId||task.id}|${pickup?.pickupDate||''}|${pickup?.confirmedByLogistics?'1':'0'}`;
}
function activePickupReadyNotificationTasks(){
  return pickupReadyNotificationTasks().filter(task=>!clearedPickupReadyNotifications.includes(pickupReadyNotificationKey(task)));
}
function clearPickupReadyNotifications(keys=[]){
  if(!keys.length)return;
  clearedPickupReadyNotifications=[...new Set([...clearedPickupReadyNotifications,...keys])];
  save();
  updateNotificationBell();
}
function clearVisiblePickupReadyNotifications(){
  clearPickupReadyNotifications(activePickupReadyNotificationTasks().map(pickupReadyNotificationKey));
}
function confirmedManufacturingNotificationKey(task){
  return `${task.groupId||task.id}|${task.cargoUpdatedAt||task.createdAt||''}`;
}
function activeConfirmedManufacturingNotificationTasks(){
  return confirmedManufacturingNotificationTasks().filter(task=>!clearedConfirmedManufacturingNotifications.includes(confirmedManufacturingNotificationKey(task)));
}
function clearConfirmedManufacturingNotifications(keys=[]){
  if(!keys.length)return;
  clearedConfirmedManufacturingNotifications=[...new Set([...clearedConfirmedManufacturingNotifications,...keys])];
  save();
  updateNotificationBell();
}
function clearConfirmedManufacturingNotification(key){
  clearConfirmedManufacturingNotifications([key]);
}
function clearVisibleConfirmedManufacturingNotifications(){
  clearConfirmedManufacturingNotifications(activeConfirmedManufacturingNotificationTasks().map(confirmedManufacturingNotificationKey));
}
function linkedManufacturingTasksForSalesTask(salesTaskId){
  return manufacturingTasks.filter(t=>t.linkedSalesTaskId===salesTaskId&&officeBase(t.office)===officeBase(me?.office));
}
function renderManagerTaskAssignees(){
  const assignees=currentManagerAssignableUsers();
  const selectedSalesTaskId=$('#managerTaskSalesJob')?.value||'';
  const existing=new Set(linkedDepartmentTasksForSalesTask(selectedSalesTaskId).map(t=>t.assignedTo));
  const assignList=$('#managerTaskAssignList');
  if(!assignList)return;
  assignList.innerHTML=assignees.length
    ? assignees.map(u=>`<label class="managerOption"><input type="checkbox" value="${u.u}" ${existing.has(u.u)?'checked':''}><span><b>${escapeHtml(u.u)}</b><small>${escapeHtml(u.position||tr('worker'))} · ${escapeHtml(u.office)}</small></span></label>`).join('')
    : `<p class="muted">${tr('noAssignableUsers')}</p>`;
}
function updateTopActions(){
  $('#bindClientBtn')?.classList.toggle('hide',!(isSalesUser()||isAdminUser()));
}
function openManagerTaskModal(preselectedSalesTaskId=''){
  const jobs=ongoingSalesJobsForCurrentManager();
  const assignees=currentManagerAssignableUsers();
  const jobSelect=$('#managerTaskSalesJob');
  const submitBtn=$('#managerTaskSubmit');
  if(jobSelect){
    jobSelect.innerHTML=jobs.length
      ? jobs.map(t=>`<option value="${t.id}">${escapeHtml(t.projectId)} · ${escapeHtml(t.title)}</option>`).join('')
      : `<option value="">${tr('noOngoingManagerJobs')}</option>`;
    if(preselectedSalesTaskId && jobs.some(t=>t.id===preselectedSalesTaskId)) jobSelect.value=preselectedSalesTaskId;
    jobSelect.onchange=renderManagerTaskAssignees;
  }
  renderManagerTaskAssignees();
  if(submitBtn){
    submitBtn.textContent=tr('assignTask');
    submitBtn.disabled=!(jobs.length&&assignees.length);
  }
  const modalTitle=$('#managerTaskModal [data-k="addNewTask"]');
  if(modalTitle)modalTitle.textContent=tr('assignTask');
  $('#managerTaskMsg').style.display='none';
  $('#managerTaskModal').classList.add('show');
}
function closeManagerTaskModal(){
  $('#managerTaskModal').classList.remove('show');
}
function openManagerTaskModalForTask(salesTaskId){
  openManagerTaskModal(salesTaskId);
}
function renderBindClientPicker(){
  const picker=$('#bindClientList');
  const selectedTask=salesProjectTasks.find(t=>t.id===currentBindClientTaskId);
  const current=selectedTask?.clientAccount||'';
  const clients=linkableClientAccounts();
  if(!picker)return;
  picker.innerHTML=clients.length
    ? clients.map(c=>`<label class="managerOption searchableClientOption" data-search="${escapeHtml(`${c.u} ${c.client||''} ${c.email||''} ${c.project||''}`)}"><input type="radio" name="bindClientRadio" value="${c.u}" ${current===c.u?'checked':''}><span><b>${escapeHtml(c.u)}</b><small>${escapeHtml(c.client||'Client')} · ${escapeHtml(c.email||'')}</small><small>${escapeHtml(c.project||'')}</small></span></label>`).join('')
    : `<p class="muted">${tr('noApprovedClients')}</p>`;
}
function focusBindClientSearch(){
  const searchWrap=$('#bindClientSearchWrap');
  const searchInput=$('#bindClientSearchInput');
  if(searchWrap)searchWrap.classList.add('expanded');
  if(searchInput)searchInput.focus();
}
function syncBindClientSearchUI(){
  const searchInput=$('#bindClientSearchInput');
  const searchWrap=$('#bindClientSearchWrap');
  const noMatch=$('#bindClientNoMatch');
  if(!searchInput)return;
  searchInput.value=bindClientSearch;
  const syncExpanded=()=>searchWrap?.classList.toggle('expanded',!!searchInput.value.trim()||document.activeElement===searchInput);
  const runFilter=()=>{
    const q=(searchInput.value||'').trim().toLowerCase();
    bindClientSearch=searchInput.value||'';
    let visible=0;
    $$('.searchableClientOption').forEach(node=>{
      const hit=!q||String(node.dataset.search||'').toLowerCase().includes(q);
      node.style.display=hit?'':'none';
      if(hit)visible++;
    });
    noMatch?.classList.toggle('hide',visible!==0 || !q);
    syncExpanded();
  };
  if(searchWrap)searchWrap.onclick=e=>{
    if(e.target!==searchInput)focusBindClientSearch();
  };
  searchInput.oninput=runFilter;
  searchInput.onfocus=syncExpanded;
  searchInput.onblur=()=>setTimeout(syncExpanded,0);
  runFilter();
}
function openBindClientModal(taskId){
  const task=groupedSalesTasksForCreator().find(t=>t.id===taskId);
  if(!task)return;
  currentBindClientTaskId=taskId;
  bindClientSearch='';
  $('#bindClientTaskLabel').textContent=`${task.projectId} · ${task.title}`;
  renderBindClientPicker();
  $('#bindClientMsg').style.display='none';
  $('#bindClientModal').classList.add('show');
  syncBindClientSearchUI();
}
function closeBindClientModal(){currentBindClientTaskId=null;bindClientSearch='';$('#bindClientModal').classList.remove('show')}
function manageAssignmentsHTML(){
  const baseTasks=manageAssignmentsView==='assigned'?assignedManagerAssignmentTasks():pendingManagerAssignmentTasks();
  const q=manageAssignmentSearch.trim().toLowerCase();
  const tasks=baseTasks.filter(task=>`${task.projectId||''} ${task.title||''} ${task.deadline||''} ${task.assignedOffice||task.targetOffices?.join(' / ')||''}`.toLowerCase().includes(q));
  const subtitle=`${manageAssignmentsView==='assigned'?tr('assignedTasks'):tr('tasksAwaitingAssignment')} · ${baseTasks.length}`;
  return `<div class="card"><div class="chatTopBar"><div class="panelTitle"><h3>${tr('manageAssignments')}</h3><p>${subtitle}</p></div><div id="manageAssignmentSearchWrap" class="chatSearchMini"><span class="searchMiniIcon">🔎</span><input id="manageAssignmentSearchInput" placeholder="${tr('projectSearchPh')}" aria-label="${tr('search')}" value="${escapeHtml(manageAssignmentSearch)}"></div></div>${tasks.length?tasks.map(task=>`<div class="row assignmentBoardCard" style="display:block"><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><b>${task.projectId} · ${task.title}</b><div class="taskMeta"><span>${tr('taskDeadline')}: ${task.deadline}</span><span>${tr('assignedOffice')}: ${escapeHtml(displayOfficeList(task.assignedOffice||task.targetOffices||'-'))}</span></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn mini" onclick="openManagerTaskModalForTask('${task.id}')">${tr('editAssignees')}</button><button class="btn mini alt" onclick="openTaskWorkspace('${task.id}')">${tr('openTask')}</button></div></div></div>`).join(''):`<p class="muted">${tr('noData')}</p>`}</div>`
}
function bindClientManagementHTML(){
  const tasks=groupedSalesTasksForCreator().filter(task=>`${task.projectId} ${task.title} ${task.clientAccount||''}`.toLowerCase().includes(bindClientPageSearch.trim().toLowerCase()));
  return `<div class="card"><div class="chatTopBar"><div class="panelTitle"><h3>${tr('manageClientBinding')}</h3><p>${tr('clientBindingPageSub')}</p></div><div id="bindClientPageSearchWrap" class="chatSearchMini"><span class="searchMiniIcon">🔎</span><input id="bindClientPageSearchInput" placeholder="${tr('searchClientPh')}" aria-label="${tr('search')}" value="${escapeHtml(bindClientPageSearch)}"></div></div>${tasks.length?tasks.map(task=>`<div class="row" style="display:block"><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><b>${task.projectId} · ${task.title}</b><div class="taskMeta"><span>${tr('taskDeadline')}: ${task.deadline}</span>${task.clientAccount?`<span>${tr('currentClientBinding')}: ${task.clientAccount}</span>`:''}</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn mini" onclick="openBindClientModal('${task.id}')">${tr('editClientBinding')}</button><button class="btn mini alt" onclick="openTaskWorkspace('${task.id}')">${tr('openTask')}</button></div></div></div>`).join(''):`<p class="muted">${tr('noData')}</p>`}</div>`
}

let confirmAction=null;
function openConfirm(text,action){confirmAction=action;$('#confirmTitle').textContent=tr('confirmTitle');$('#confirmText').textContent=text;$('#confirmYes').textContent=tr('confirmYes');$('#confirmNo').textContent=tr('confirmNo');$('#confirmModal').classList.add('show')}
function closeConfirm(){confirmAction=null;$('#confirmModal').classList.remove('show')}

function calendarEvents(){
  const owner=calendarOwner();
  const jobEvents=systemJobs().filter(canSeeJob).flatMap(j=>{
    const id=j.projectId||j.id||j.code||'Project';
    const name=j.name||j.client||'';
    const due=shortDate(j.deadline||j.dateline||j.dueDate);
    const nextRaw=j.nextEta||j.eta||j.nextStepEta;
    const next=shortDate(nextRaw);
    const nextTime=String(nextRaw||'').includes('T')?String(nextRaw).slice(11,16):'';
    return [
      due?{date:due,time:'',type:'due',title:`${id} · ${tr('due')}${name?' · '+name:''}`,remarks:'',source:'job',projectId:j.projectId||j.code||j.id||'',projectGroupId:j.groupId||j.projectGroupId||''}:null,
      next?{date:next,time:nextTime,type:'next',title:`${id} · ${tr('nextStep')}${name?' · '+name:''}`,remarks:'',source:'job',projectId:j.projectId||j.code||j.id||'',projectGroupId:j.groupId||j.projectGroupId||''}:null
    ].filter(Boolean)
  });
  const seenProjectGroups=new Set();
  const projectTaskEvents=salesProjectTasks
    .filter(task=>task.deadline&&task.status!=='Completed')
    .filter(task=>userHandlesProjectTask(task,owner))
    .filter(task=>{
      const key=task.groupId||task.id;
      if(seenProjectGroups.has(key))return false;
      seenProjectGroups.add(key);
      return true;
    })
    .map(task=>({
      date:shortDate(task.deadline),
      time:'',
      type:'due',
      title:`${task.projectId} · ${task.title} · ${tr('due')}`,
      remarks:task.assignedTo||'',
      source:'project',projectId:task.projectId||'',projectGroupId:task.groupId||task.id||''
    }));
  const ownerEvents=calItems.map((e,i)=>({...e,i})).filter(e=>(e.owner||'Admin')===owner||((e.involvedUsers||[]).includes(owner))).filter(shouldShowCalendarAutoItem);
  const latestAutoEtaMap=new Map();
  const manualEvents=ownerEvents.reduce((acc,e)=>{
    const mapped={date:e.date,time:e.time||'',type:'manual',title:e.title,remarks:e.remarks||'',location:e.location||'',person:e.person||'',involvedUsers:e.involvedUsers||[],reminder:e.reminder||'',source:e.source||'manual',i:e.i,owner:e.owner||'Admin',projectId:e.projectId||'',projectGroupId:e.projectGroupId||''};
    if((e.source||'manual')==='logisticsEta'){
      const autoKey=e.projectGroupId||`${e.title||''}|${e.date||''}|${e.owner||owner}`;
      latestAutoEtaMap.set(autoKey,mapped);
      return acc;
    }
    acc.push(mapped);
    return acc;
  },[]);
  manualEvents.push(...latestAutoEtaMap.values());
  return [...jobEvents,...projectTaskEvents,...manualEvents]
}
function dateKey(y,m,d){return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`}

/* Project identity, not workflow stage, controls calendar milestone colours.
   Colours are derived from the project's first occurrence in the existing task list.
   No additional data is stored in the current workspace. */
function calendarProjectPalette(){
  const index=new Map(),groupToProject=new Map();
  for(const task of (salesProjectTasks||[])){
    const id=String(task?.projectId||'').trim();
    const group=String(task?.groupId||task?.id||'').trim();
    if(id&&!index.has(id))index.set(id,index.size);
    if(group&&id)groupToProject.set(group,id);
  }
  return {index,groupToProject};
}
function calendarProjectColorAttributes(event,palette){
  if(!event)return '';
  let id=String(event.projectId||'').trim();
  if(!id&&event.projectGroupId){
    const group=String(event.projectGroupId);
    id=palette.groupToProject.get(group)||group;
  }
  if(!id)return ''; // Standalone personal events retain their original appearance.
  let number=palette.index.get(id);
  if(number===undefined){
    // Stable fallback for jobs that are not part of Sales' project task records.
    let hash=2166136261;
    for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);
    number=hash>>>0;
  }
  // Golden-angle hue increments spread adjacent projects around the colour wheel.
  const hue=((202+number*137.508)%360).toFixed(1);
  const saturation=70+(number%3)*6;
  const lightness=59+(Math.floor(number/3)%3)*3;
  return `data-project-color="1" style="--cl-project-background:hsla(${hue},${saturation}%,${lightness}%,.23);--cl-project-border:hsla(${hue},${saturation}%,${lightness}%,.74);--cl-project-text:hsl(${hue},92%,88%);--cl-project-accent:hsl(${hue},${saturation}%,${lightness}%)"`;
}

function calendarHTML(){
  const y=calDate.getFullYear(),m=calDate.getMonth(),first=new Date(y,m,1),last=new Date(y,m+1,0),days=['sun','mon','tue','wed','thu','fri','sat'];
  const monthOptions=Array.from({length:12},(_,i)=>`<option value="${i}" ${i===m?'selected':''}>${new Intl.DateTimeFormat(L==='zh'?'zh-CN':'en-SG',{month:'long'}).format(new Date(y,i,1))}</option>`).join('');
  const yearOptions=Array.from({length:101},(_,i)=>2000+i).map(yr=>`<option value="${yr}" ${yr===y?'selected':''}>${yr}</option>`).join('');
  const events=calendarEvents();
  const palette=calendarProjectPalette();
  let cells=days.map(d=>`<div class="calDay">${tr(d)}</div>`).join('');
  for(let i=0;i<first.getDay();i++)cells+=`<div class="calDate empty"></div>`;
  for(let d=1;d<=last.getDate();d++){
    let iso=dateKey(y,m,d),ev=events.filter(e=>e.date===iso),today=dateKey(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())===iso;
    cells+=`<div class="calDate ${today?'today':''}" onclick="openDayView('${iso}')"><div class="calNum">${d}</div>${ev.map(e=>`<span class="calEvent ${e.type}" ${calendarProjectColorAttributes(e,palette)}>${e.time?e.time+' · ':''}${e.title}</span>`).join('')}</div>`
  }
  return `<div class="calHead"><h3>${tr('calendar')}</h3><div class="calControls"><button class="btn mini addEventBtn" onclick="openCalItem()">${tr('addCalendarItem')}</button><button class="btn mini" onclick="goCalToday()">${tr('today')}</button><select class="calMonth" onchange="setCalMonth(this.value)">${monthOptions}</select><select class="calYear" onchange="setCalYear(this.value)">${yearOptions}</select></div></div>${events.length?`<div class="calendar">${cells}</div>`:`<p class="muted">${tr('noEvents')}</p><div class="calendar">${cells}</div>`}${calItemsHTML()}`
}
function calItemsHTML(){
  const today=new Date(),start=dateKey(today.getFullYear(),today.getMonth(),today.getDate());
  const endDate=new Date(today);endDate.setDate(today.getDate()+3);
  const end=dateKey(endDate.getFullYear(),endDate.getMonth(),endDate.getDate());
  const upcoming=calendarEvents().filter(e=>e.date>=start&&e.date<=end).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const palette=calendarProjectPalette();
  return `<div class="calItemList"><h3>${tr('calendarItems')}</h3>${upcoming.map(e=>`<div class="calItem" ${calendarProjectColorAttributes(e,palette)}><span><b>${e.title}</b><small>${e.date}${e.time?' · '+e.time:''}${e.location?' · 📍 '+e.location:''}${e.person?' · 👤 '+e.person:''}${calendarEventInvolvedText(e)?' · '+calendarEventInvolvedText(e):''}${e.remarks?' · '+e.remarks:''}</small></span></div>`).join('')||`<p class="muted">${tr('noData')}</p>`}</div>`
}

function manufacturingAssignableUsers(){
  if(!isManufacturingManager())return [];
  return users.filter(u=>u.dept==='Manufacturing'&&sameOffice(u)&&u.u!==me.u&&['Supervisor','Worker'].includes(u.position||'Worker'));
}
function procurementAssignableUsers(){
  if(!isProcurementManager())return [];
  return users.filter(u=>u.dept==='Procurement'&&sameOffice(u)&&u.u!==me.u&&['Supervisor','Worker'].includes(u.position||'Worker'));
}
function logisticsAssignableUsers(){
  if(!isLogisticsManager())return [];
  return users.filter(u=>u.dept==='Logistics'&&sameOffice(u)&&u.u!==me.u&&['Worker','Supervisor'].includes(u.position||'Worker'));
}
function currentManagerAssignmentDept(){
  if(isManufacturingManager())return 'Manufacturing';
  if(isProcurementManager())return 'Procurement';
  if(isLogisticsManager())return 'Logistics';
  return '';
}
function currentManagerAssignableUsers(){
  const dept=currentManagerAssignmentDept();
  if(dept==='Procurement')return procurementAssignableUsers();
  if(dept==='Logistics')return logisticsAssignableUsers();
  return manufacturingAssignableUsers();
}
function linkedDepartmentTasksForSalesTask(salesTaskId){
  const dept=currentManagerAssignmentDept();
  const source=dept==='Logistics'?logisticsTasks:dept==='Procurement'?procurementTasks:manufacturingTasks;
  return source.filter(t=>t.linkedSalesTaskId===salesTaskId&&officeBase(t.office)===officeBase(me?.office));
}
function manufacturingVisibleTasks(showCompleted=false){
  const office=officeBase(me?.office);
  const filtered=manufacturingTasks.filter(t=>officeBase(t.office)===office&&(showCompleted?departmentTaskIsCompleted(t):!departmentTaskIsCompleted(t)));
  if(showCompleted)return filtered;
  return isManufacturingManager()?filtered:filtered.filter(t=>t.assignedTo===me.u);
}
function manufacturingTasksHTML(showCompleted=false){
  const tasks=manufacturingVisibleTasks(showCompleted);
  return `<div class="card"><div class="panelTitle"><h3>${showCompleted?tr('completedTasks'):tr('ongoingTasks')}</h3><p>${isManufacturingManager()?tr('managerViewAll'):tr('staffViewOwn')}</p></div>${tasks.length?tasks.map(task=>{const linked=linkedSalesRepresentativeForDepartmentTask(task);const handedOver=!showCompleted&&task.status==='Completed'&&linked?.status!=='Completed';const statusText=showCompleted?tr('completedTab'):(handedOver?tr('handedOverToLogistics'):tr('ongoingTab'));const statusClass=showCompleted?'done':(handedOver?'done':'active');return `<div class="row ${task.linkedSalesTaskId?'clickableTask':''}" style="display:block" ${task.linkedSalesTaskId?`onclick="openTaskWorkspace('${task.linkedSalesTaskId}')"`:''}><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><b>${task.title}</b><div class="taskMeta">${task.salesProjectId?`<span>${tr('projectIdLabel')}: ${task.salesProjectId}</span>`:''}<span>${tr('assignTo')}: ${task.assignedTo}</span><span>${tr('createdBy')}: ${task.createdBy}</span><span>${tr('createdAt')}: ${task.createdAt}</span></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="taskStatus ${statusClass}">${statusText}</span>${task.linkedSalesTaskId?`<button class="btn mini" onclick="event.stopPropagation();openTaskWorkspace('${task.linkedSalesTaskId}')">${tr('openTask')}</button>`:''}${isManufacturingManager()&&!showCompleted?`<button class="btn mini alt" onclick="event.stopPropagation();deleteManufacturingTask('${task.id}')">${tr('deleteTask')}</button>`:''}</div></div></div>`}).join(''):`<p class="muted">${tr('noData')}</p>`}</div>`
}

function selectedSalesOffices(){return [...$$('.targetOfficeCheck:checked')].map(el=>el.value)}
function salesAssignableManagers(selectedOffices){
  const officeKeys=(Array.isArray(selectedOffices)?selectedOffices:[]).map(office=>officeBase(office)).filter(Boolean);
  return users
    .filter(u=>{
      const dept=String(u.dept||'').trim();
      const isManager=(u.position||'')==='Manager';
      const isClient=u.role==='Client';
      const excluded=['HR','General Manager','Admin','Sales'];
      const officeMatch=officeKeys.includes(officeBase(u.office));
      return isManager && !isClient && !excluded.includes(dept) && officeMatch;
    })
    .sort((a,b)=>`${officeBase(a.office)} ${a.dept} ${a.u}`.localeCompare(`${officeBase(b.office)} ${b.dept} ${b.u}`))
}
function departmentManagerLabel(user={}){
  return `${displayDept(user.dept||user.role||'-')} · ${displayOffice(user.office||'-')}`;
}
function departmentStageRequiresWork(task,dept){
  if(!task?.projectConfirmed||task.status!=='Ongoing')return false;
  const stage=taskCargoStatus(task);
  if(dept==='Procurement')return stage==='Procurement';
  if(dept==='Manufacturing')return stage==='Manufacturing'||(stage==='Ready for Pickup'&&!currentPickupUpdate(task)?.confirmedByManufacturing);
  if(dept==='Logistics')return (stage==='Manufacturing'&&cargoProgressPercent(task)>=90)||['Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance'].includes(stage);
  return false;
}
function taskRequiresCurrentUserWork(task){
  if(!task||isFullAccessUser()||isSalesUser())return true;
  const dept=me?.dept||'';
  if(!departmentStageRequiresWork(task,dept))return false;
  if((me?.position||'')==='Manager')return task.assignedTo===me.u&&task.assignedDept===dept;
  const source=dept==='Procurement'?procurementTasks:dept==='Manufacturing'?manufacturingTasks:dept==='Logistics'?logisticsTasks:[];
  const groupKey=task.groupId||task.id;
  return source.some(entry=>(entry.status==='Ongoing'||(dept==='Manufacturing'&&taskCargoStatus(task)==='Ready for Pickup'))&&entry.assignedTo===me.u&&((entry.linkedSalesGroupId||entry.linkedSalesTaskId)===groupKey||entry.linkedSalesTaskId===task.id));
}
function ongoingTaskFilterOptionsHTML(){
  if(isSalesUser()||isFullAccessUser())return `<option value="all">${tr('allOngoing')}</option><option value="unconfirmed">${tr('awaitingConfirmation')}</option><option value="confirmed">${tr('confirmedOrders')}</option>`;
  if(isDepartmentAssignmentManager())return `<option value="all">${tr('allOngoing')}</option><option value="required">${tr('requiredWork')}</option><option value="unassigned">${tr('awaitingAllocation')}</option><option value="assigned">${tr('allocatedWork')}</option>`;
  return `<option value="all">${tr('allOngoing')}</option><option value="required">${tr('requiredWork')}</option>`;
}
function setOngoingTaskFilter(value='required'){
  ongoingTaskFilter=value||'required';
  renderAdmin('ongoing');
}
function applyOngoingTaskFilter(tasks=[]){
  if(isSalesUser()||isFullAccessUser()){
    if(ongoingTaskFilter==='unconfirmed')return tasks.filter(task=>!task.projectConfirmed);
    if(ongoingTaskFilter==='confirmed')return tasks.filter(task=>task.projectConfirmed);
    return tasks;
  }
  if(ongoingTaskFilter==='required')return tasks.filter(task=>taskRequiresCurrentUserWork(task));
  if(isDepartmentAssignmentManager()){
    if(ongoingTaskFilter==='unassigned')return tasks.filter(task=>linkedDepartmentTasksForSalesTask(task.id).length===0);
    if(ongoingTaskFilter==='assigned')return tasks.filter(task=>linkedDepartmentTasksForSalesTask(task.id).length>0);
  }
  return tasks;
}
function salesRelevantTasks(showCompleted=false){
  const status=showCompleted?'Completed':'Ongoing';
  let source=[];
  if(isFullAccessUser())source=salesProjectTasks.filter(t=>t.status===status);
  else if(isSalesUser())source=salesProjectTasks.filter(t=>t.createdBy===me.u&&t.status===status);
  else if(isManagerUser()||isManufacturingUser()||isLogisticsUser()||isProcurementUser())source=salesProjectTasks.filter(t=>t.status===status&&canAccessSalesTask(t));
  else return [];
  const seen=new Set();
  return source.filter(t=>{
    const key=t.groupId||t.id;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function procurementUpdateIsConfirmed(task){
  const update=currentProcurementUpdate(task);
  return !!(update?.confirmedAt||(update?.documentDataUrl&&update?.orderId&&Array.isArray(update?.items)&&update.items.some(item=>item?.name&&item?.quantity)));
}
function procurementVisibleTasks(showCompleted=false){
  const scoped=salesProjectTasks.filter(task=>task.projectConfirmed&&task.assignedDept==='Procurement'&&procurementUpdateIsConfirmed(task));
  if(isFullAccessUser())return dashboardGroupedTasks(scoped);
  if(isProcurementUser())return dashboardGroupedTasks(scoped.filter(task=>canAccessSalesTask(task)));
  return [];
}
function salesTaskCreatorHTML(){
  const editTask=salesProjectTasks.find(t=>t.id===salesEditId);
  const draft=!editTask?(salesFormDraft||{}):{};
  const selectedOffices=editTask?.targetOffices||draft.targetOffices||[];
  const currentProjectId=editTask?.projectId||draft.projectId||'';
  const currentItems=editTask?.items||draft.items;
  const titleValue=editTask?.title||draft.title||'';
  const destinationValue=editTask?.destinationCountry||draft.destinationCountry||'';
  const deadlineValue=editTask?.deadline||draft.deadline||'';
  const detailsValue=editTask?.details||draft.details||'';
  return `<div class="card"><div class="panelTitle"><h3>${editTask?tr('edit'):tr('createProjectTask')}</h3><p>${tr('salesSub')}</p></div><form id="salesTaskForm" class="taskForm"><div class="group"><label>${tr('projectIdLabel')}</label><input id="salesProjectId" data-p="projectIdPh" placeholder="${tr('projectIdPh')}" value="${escapeHtml(currentProjectId)}" required></div><div class="group"><label>${tr('projectTaskTitle')}</label><input id="salesTaskTitle" data-p="projectTaskTitlePh" placeholder="${tr('projectTaskTitlePh')}" value="${escapeHtml(titleValue)}" required></div><div class="group full"><label>${tr('destinationCountry')}</label><input id="salesDestinationCountry" data-p="destinationCountryPh" placeholder="${tr('destinationCountryPh')}" value="${escapeHtml(destinationValue)}" required></div><div class="group full"><label>${tr('projectItems')}</label><div id="salesItemsWrap" class="itemRepeater">${renderSalesItemRows(currentItems)}</div><button type="button" class="btn mini alt" style="margin-top:10px" onclick="addSalesItemRow()">${tr('addMoreItem')}</button></div><div class="group full"><label>${tr('targetOffice')}</label><div class="officeChecks"><label><input class="targetOfficeCheck" type="checkbox" value="🇸🇬 Singapore" ${selectedOffices.includes('🇸🇬 Singapore')?'checked':''}><span>${tr('sgOffice')}</span></label><label><input class="targetOfficeCheck" type="checkbox" value="🇨🇳 China" ${selectedOffices.includes('🇨🇳 China')?'checked':''}><span>${tr('cnOffice')}</span></label></div></div><div class="group full"><label>${tr('taskDeadline')}</label><input id="salesTaskDeadline" type="date" value="${escapeHtml(deadlineValue)}" required></div><div class="group full"><label>${tr('clientAccountLink')}</label><div id="salesClientPicker" class="managerPicker"></div></div><div class="group full"><label>${tr('taskDetails')}</label><textarea id="salesTaskDetails" data-p="taskDetailsPh" placeholder="${tr('taskDetailsPh')}">${escapeHtml(detailsValue)}</textarea><div class="salesUploadSection"><label>${tr('uploadTaskFiles')}</label><div class="card explorerShell salesMiniExplorer"><div class="explorerHeader"><div><div class="panelTitle"><h3>${tr('fileExplorer')}</h3><p>${tr('sharedDrive')}</p></div><div class="breadcrumb"><button class="active" type="button"><span id="salesRootLabel">${escapeHtml(currentProjectId||tr('rootFolder'))}</span></button></div></div><div class="muted">${tr('fileReadyInWorkspace')}</div></div><div class="explorerBody"><div class="folderTree"><div class="salesPendingRoot"><span>📁</span><span id="salesRootTreeLabel">${escapeHtml(currentProjectId||tr('rootFolder'))}</span></div></div><div><div class="explorerHint">${tr('dragDropHint')}</div><div id="salesUploadList" class="fileTable"></div></div></div><div class="driveForms"><div class="driveFormCard"><h4>${tr('newFolder')}</h4><div class="group"><label>${tr('folderName')}</label><input id="salesFolderName" data-p="folderNamePh" placeholder="${tr('folderNamePh')}"></div><button id="salesFolderCreateBtn" type="button" class="btn">${tr('newFolder')}</button></div><div class="driveFormCard"><h4>${tr('uploadFile')}</h4><div class="filePickerRow"><input id="salesTaskFiles" class="hiddenFileInput" type="file"><label for="salesTaskFiles" class="filePickerLabel"><span>📎 ${tr('uploadFile')}</span></label><div id="salesPickedFileName" class="pickedFileName">No file selected</div></div><button id="salesFileUploadBtn" type="button" class="btn">${tr('uploadFile')}</button></div></div></div></div><div class="group full"><label>${tr('selectManagers')}</label><div id="salesManagerPicker" class="managerPicker"></div></div><button class="btn full">${editTask?tr('saveChanges'):tr('createProjectTask')}</button>${editTask?`<button type="button" class="btn alt full" onclick="cancelSalesTaskEdit()">${tr('cancelEdit')}</button>`:''}</form><div id="salesTaskMsg" class="msg"></div></div>`;
}
function currentProjectSearchValue(showCompleted=false){
  return showCompleted?completedProjectSearch:ongoingProjectSearch;
}
function setProjectTaskSearch(value='',showCompleted=false){
  if(showCompleted)completedProjectSearch=value||'';
  else ongoingProjectSearch=value||'';
  projectSearchRefocus=true;
  projectSearchCursor=String(value||'').length;
  projectSearchPage=showCompleted?'completed':'ongoing';
  renderAdmin(showCompleted?'completed':'ongoing');
}
function projectStageTone(task,showCompleted=false){
  if(showCompleted||task?.status==='Completed'||taskCargoStatus(task)==='Delivered')return 'stage-delivered';
  const stage=taskCargoStatus(task);
  if(stage==='Procurement')return 'stage-procurement';
  if(stage==='Manufacturing')return 'stage-manufacturing';
  if(stage==='Vessel and Container Booking')return 'stage-booking';
  if(stage==='Ready for Pickup')return 'stage-ready';
  if(stage==='In Transit')return 'stage-transit';
  if(stage==='Customs Clearance')return 'stage-customs';
  return 'stage-inquiry';
}
function projectUrgencyInfo(task,showCompleted=false){
  if(showCompleted||task?.status==='Completed')return {label:L==='zh'?'已完成':'Completed',tone:'low'};
  const due=new Date(task?.deadline||'');
  if(Number.isNaN(due.getTime()))return {label:L==='zh'?'进行中':'In Progress',tone:'medium'};
  const today=new Date();
  today.setHours(0,0,0,0);
  due.setHours(0,0,0,0);
  const diff=Math.round((due-today)/86400000);
  if(diff<0)return {label:L==='zh'?'逾期':'Overdue',tone:'urgent'};
  if(diff<=3)return {label:L==='zh'?'紧急':'Urgent',tone:'urgent'};
  if(diff<=7)return {label:L==='zh'?'高':'High',tone:'high'};
  if(diff<=14)return {label:L==='zh'?'中':'Medium',tone:'medium'};
  return {label:L==='zh'?'低':'Low',tone:'low'};
}
function projectRouteText(task){
  const offices=Array.isArray(task?.targetOffices)&&task.targetOffices.length?task.targetOffices:[task?.assignedOffice||''];
  return offices.map(displayOffice).filter(Boolean).join(' → ');
}
function taskDeliveryRouteText(task){
  const finalUpdate=representativeTask(task)?.finalDeliveryUpdate||{};
  const country=String(finalUpdate.destinationCountry||task?.destinationCountry||'').trim();
  const port=String(finalUpdate.destinationPort||'').trim();
  if(!country&&!port)return '';
  if(country&&port)return `China → ${country}, ${port}`;
  if(country)return `China → ${country}`;
  return `China → ${port}`;
}
function clientAccountRecord(task){
  return users.find(user=>user.role==='Client'&&user.u===task?.clientAccount)||null;
}
function taskClientCompany(task){
  const record=clientAccountRecord(task);
  return task?.clientCompanyName||record?.client||record?.company||'';
}
function taskClientName(task){
  const record=clientAccountRecord(task);
  return task?.clientDisplayName||task?.clientAccount||record?.u||'';
}
function projectHeadingMetaHTML(task){
  const companyName=taskClientCompany(task);
  if(companyName)return `<div class="projectCompanyName">${tr('companyDisplay')}: ${escapeHtml(companyName)}</div>`;
  return `<div class="projectSubtitle">${escapeHtml(`${tr('createdBy')}: ${task?.createdBy||'-'}`)}</div>`;
}
function projectSecondaryText(task){
  if(task?.clientAccount)return `${tr('currentClientBinding')}: ${task.clientAccount}`;
  return `${tr('createdBy')}: ${task?.createdBy||'-'}`;
}
function projectEtaText(task,showCompleted=false){
  if(showCompleted||task?.status==='Completed')return `${tr('cargoUpdatedAt')}: ${task.cargoUpdatedAt||task.createdAt||'-'}`;
  const eta=taskEstimatedCompletionDate(task);
  return `${eta?tr('estimatedCompletionDate'):tr('taskDeadline')}: ${eta||task?.deadline||'-'}`;
}
function syncProjectTaskSearchUI(showCompleted=false){
  const input=$('#projectTaskSearchInput');
  if(!input)return;
  input.value=currentProjectSearchValue(showCompleted);
  if(projectSearchRefocus&&projectSearchPage===(showCompleted?'completed':'ongoing')){
    requestAnimationFrame(()=>{
      input.focus();
      const pos=Math.min(projectSearchCursor,input.value.length);
      try{input.setSelectionRange(pos,pos);}catch(err){}
      projectSearchRefocus=false;
    });
  }
}
function projectTaskListHTML(showCompleted=false){
  const searchQuery=currentProjectSearchValue(showCompleted).trim().toLowerCase();
  let tasks=salesRelevantTasks(showCompleted).filter(task=>`${task.projectId||''} ${task.title||''} ${task.deadline||''} ${task.assignedOffice||task.targetOffices?.join(' / ')||''} ${task.createdBy||''} ${task.clientAccount||''} ${taskCargoStatus(task)||''}`.toLowerCase().includes(searchQuery));
  if(!showCompleted)tasks=applyOngoingTaskFilter(tasks);
  if(!showCompleted&&dashboardStageFilter)tasks=tasks.filter(task=>taskCargoStatus(task)===dashboardStageFilter);
  tasks.sort((a,b)=>{
    if(!showCompleted&&!!a.projectConfirmed!==!!b.projectConfirmed)return a.projectConfirmed?1:-1;
    const aDue=String(a.deadline||'9999-12-31');
    const bDue=String(b.deadline||'9999-12-31');
    if(aDue!==bDue)return aDue.localeCompare(bDue);
    return String(b.createdAt||'').localeCompare(String(a.createdAt||''));
  });
  const heading=L==='zh'?'项目':'Projects';
  const countLabel=L==='zh'?`${tasks.length} 个项目`:`${tasks.length} total projects`;
  const createBtn=!showCompleted&&(isSalesUser()||isFullAccessUser())?`<button class="btn mini" type="button" onclick="renderAdmin('projectCreate')">${L==='zh'?'＋ 新建项目':'＋ New Project'}</button>`:'';
  const filterControl=!showCompleted?`<select id="ongoingTaskFilterSelect" style="width:auto;min-width:190px;height:46px;padding:0 14px;border-radius:16px" onchange="setOngoingTaskFilter(this.value)">${ongoingTaskFilterOptionsHTML()}</select>`:'';
  const stageFilterControl=!showCompleted&&dashboardStageFilter?`<button type="button" class="dashboardStageFilterChip" onclick="clearDashboardStageFilter()"><span>${tr('currentCargoStage')}:</span> ${escapeHtml(tr(taskCargoStageKey(dashboardStageFilter)))} ×</button>`:'';
  return `<div class="projectBoardShell"><div class="projectBoardHeader"><div class="projectBoardTitle"><h3>${heading}</h3><p>${countLabel}</p></div><div class="projectBoardActions">${createBtn}</div></div><div class="projectBoardActions">${filterControl}${stageFilterControl}<div class="projectSearchWide"><span class="searchMiniIcon">🔎</span><input id="projectTaskSearchInput" placeholder="${tr('projectSearchPh')}" aria-label="${tr('search')}" value="${escapeHtml(currentProjectSearchValue(showCompleted))}" oninput="setProjectTaskSearch(this.value,${showCompleted})"></div></div><div class="projectGridBoard">${tasks.length?tasks.map(task=>{const urgency=projectUrgencyInfo(task,showCompleted);const progress=cargoProgressPercent(task);const statusLabel=showCompleted?tr('completedTab'):tr(taskCargoStageKey(taskCargoStatus(task)));const confirmBtn=!showCompleted&&canConfirmProject(task)?`<button class="btn mini" onclick="event.stopPropagation();confirmProjectTask('${task.id}')">${tr('confirmProject')}</button>`:'';const editBtn=!showCompleted&&canEditSalesTask(task)?`<button class="btn mini alt" onclick="event.stopPropagation();startEditSalesTask('${task.id}')">${tr('edit')}</button>`:'';const deleteBtn=((!showCompleted&&canDeleteSalesTask(task))||(showCompleted&&canDeleteCompletedSalesTask(task)))?`<button class="btn mini alt" onclick="event.stopPropagation();deleteSalesProjectTask('${task.id}')">${tr('deleteTask')}</button>`:'';return `<div class="projectCardLite clickableTask" onclick="openTaskWorkspace('${task.id}')"><div class="projectCardTop"><span class="projectStagePill ${projectStageTone(task,showCompleted)}">${statusLabel}</span><span class="projectUrgency ${urgency.tone}">${urgency.label}</span></div><div class="projectHeading"><b>${escapeHtml(task.title)} #${escapeHtml(task.projectId||'-')}</b>${projectHeadingMetaHTML(task)}${taskDeliveryRouteText(task)?`<div class="projectRoute">${escapeHtml(taskDeliveryRouteText(task))}</div>`:''}</div>${showCompleted?``:`<div class="projectProgressSection"><div class="projectProgressMeta"><span>${escapeHtml(tr(taskCargoStageKey(taskCargoStatus(task))))}</span><span>${progress}%</span></div><div class="projectProgressLite"><span style="width:${progress}%"></span></div></div>`}<div class="projectEta">${escapeHtml(projectEtaText(task,showCompleted))}</div><div class="projectCardActionsRow"><div class="projectCardActionBtns" style="margin-left:auto"><button class="btn mini alt" onclick="event.stopPropagation();downloadProjectReportPDF('${task.id}')">${tr('downloadReport')}</button><button class="btn mini" onclick="event.stopPropagation();openTaskWorkspace('${task.id}')">${tr('openTask')}</button>${confirmBtn}${editBtn}${deleteBtn}</div></div></div>`}).join(''):`<div class="card"><p class="muted">${tr('noData')}</p></div>`}</div></div>`;
}
function procurementItemsHTML(){
  const tasks=procurementVisibleTasks(false);
  return `<div class="projectBoardShell"><div class="projectBoardHeader"><div class="projectBoardTitle"><h3>${tr('procurementItems')}</h3><p>${tr('procurementItemsConfirmedSub')}</p></div></div><div class="projectGridBoard">${tasks.length?tasks.map(task=>{const update=currentProcurementUpdate(task);const items=normalizeProcurementOrderItems(update).filter(item=>item.name||item.quantity);const documentLink=update.documentDataUrl?`<a class="btn mini" href="${update.documentDataUrl}" download="${encodeURIComponent(update.documentName||'Procurement Document')}">${tr('downloadProcurementDocument')}</a>`:'';return `<div class="projectCardLite"><div class="projectCardTop"><span class="projectStagePill stage-procurement">✓ ${tr('procurementOrderUpdated')}</span><span class="projectUrgency low">${escapeHtml(update.confirmedAt||task.cargoUpdatedAt||'')}</span></div><div class="projectHeading"><b>${escapeHtml(task.projectId||'-')} · ${escapeHtml(update.orderId||'-')}</b><div class="projectSubtitle">${escapeHtml(task.title||'')}</div></div><div class="taskMeta"><span>${tr('dateOfDelivery')}: ${escapeHtml(update.deliveryDate||'-')}</span><span>${tr('updatedBy')}: ${escapeHtml(update.confirmedBy||update.documentUploadedBy||'-')}</span></div><div class="taskRequirements">${items.map((item,index)=>`<div class="requirementCard"><div class="requirementHead"><b>${escapeHtml(item.name||'-')}</b><span class="role">${tr('itemInfo')} ${index+1}</span></div><div class="requirementMetrics"><span>${tr('quantity')}: ${escapeHtml(item.quantity||'-')}</span></div></div>`).join('')}</div><div class="projectCardActionsRow"><div class="projectMiniMeta"><span>${tr('assignedOffice')}: ${escapeHtml(displayOffice(task.assignedOffice||'-'))}</span>${update.documentName?`<span>${escapeHtml(update.documentName)}</span>`:''}</div><div class="projectCardActionBtns">${documentLink}<button class="btn mini alt" onclick="openTaskWorkspace('${task.id}')">${tr('openTask')}</button></div></div></div>`}).join(''):`<div class="card"><p class="muted">${tr('noProcurementItems')}</p></div>`}</div></div>`;
}
function openProcurementItemEntry(taskId){
  openTaskWorkspace(taskId);
  requestAnimationFrame(()=>{
    const target=$('#procurementItemsWrap');
    target?.scrollIntoView({behavior:'smooth',block:'center'});
    const fields=$$('.procurementItemName');
    (fields[fields.length-1]||fields[0])?.focus();
  });
}
function openDirectChatWithUser(username){activeDirectChatUser=username;openGlobalChat(false)}
function clientDashboardHTML(){
  const tasks=clientVisibleTasks();
  const ongoing=tasks.filter(t=>t.status==='Ongoing').length;
  const completed=tasks.filter(t=>t.status==='Completed').length;
  return `${tasks.length?`<div class="grid"><div class="card stat"><b>${ongoing}</b><span>${tr('ongoingTasks')}</span></div><div class="card stat"><b>${completed}</b><span>${tr('completedTasks')}</span></div><div class="card stat"><b>${tasks.length}</b><span>${tr('goodsStatus')}</span></div></div>`:''}<div class="card"><div class="panelTitle"><h3>${tr('clientDashTitle')}</h3><p>${tr('clientDashSub')}</p></div>${tasks.length?tasks.map(task=>`<div class="row clickableTask" style="display:block" onclick="openTaskWorkspace('${task.id}')"><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><b>${task.projectId} · ${task.title}</b><div class="taskMeta"><span>${tr('goodsStatus')}: ${clientVisibleStageLabel(task)}</span><span>${tr('taskDeadline')}: ${task.deadline}</span><span>${tr('cargoUpdatedAt')}: ${task.cargoUpdatedAt||task.createdAt||''}</span><span>${tr('createdBy')}: ${task.createdBy}</span></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="taskStatus ${task.status==='Completed'?'done':'active'}">${task.status}</span><button class="btn mini alt" onclick="event.stopPropagation();openTaskWorkspace('${task.id}')">${tr('openTask')}</button><button class="btn mini" onclick="event.stopPropagation();openDirectChatWithUser('${task.createdBy}')">${tr('messageSales')}</button></div></div><div style="margin-top:14px">${taskCargoTrackerHTML(task)}</div></div>`).join(''):`<p class="muted">${tr('noLinkedGoods')}</p>`}</div>`
}
function taskBodyHTML(task){
  const itemsHtml=taskItemsHTML(task);
  const notesHtml=task?.details?`<div class="requirementNote" style="margin-top:${itemsHtml?10:0}px">${escapeHtml(task.details)}</div>`:'';
  return itemsHtml||notesHtml?`${itemsHtml}${notesHtml}`:'';
}
function salesDueThisMonthCount(){
  if(!isSalesUser())return 0;
  const today=new Date();
  const y=today.getFullYear(),m=today.getMonth();
  return groupedSalesTasksForCreator().filter(task=>{
    if(!task.deadline||task.status==='Completed')return false;
    const d=new Date(task.deadline);
    return !Number.isNaN(d.getTime())&&d.getFullYear()===y&&d.getMonth()===m;
  }).length;
}
function tasksHandedToManufacturingCount(){
  if(!isSalesUser())return 0;
  return groupedSalesTasksForCreator().filter(task=>task.projectConfirmed&&task.status==='Ongoing').length;
}
function dashboardGreetingLabel(){const hour=new Date().getHours();if(hour<12)return tr('goodMorning');if(hour<18)return tr('goodAfternoon');return tr('goodEvening')}
function dashboardGroupedTasks(tasks=[]){const seen=new Set();return tasks.filter(task=>{const key=task.groupId||task.id;if(seen.has(key))return false;seen.add(key);return true})}
function dashboardProjectTasksByStatus(status='Ongoing'){
  if(isFullAccessUser())return dashboardGroupedTasks(salesProjectTasks.filter(task=>task.status===status));
  if(isHRUser())return dashboardGroupedTasks(salesProjectTasks.filter(task=>{if(task.status!==status)return false;const officeKey=officeBase(me?.office||'');const assignedMatch=officeBase(task.assignedOffice||'')===officeKey;const targetMatch=Array.isArray(task.targetOffices)&&task.targetOffices.some(office=>officeBase(office)===officeKey);return assignedMatch||targetMatch;}));
  if(isSalesUser()||isManagerUser()||isManufacturingUser()||isLogisticsUser()||isQualityUser())return dashboardGroupedTasks(salesRelevantTasks(status==='Completed'));
  return [];
}
function dashboardVisibleProjectTasks(){return dashboardProjectTasksByStatus('Ongoing')}
function dashboardCompletedProjectTasks(){return dashboardProjectTasksByStatus('Completed')}
function dashboardPendingTaskCount(){
  if(isManufacturingUser())return manufacturingVisibleTasks(false).length;
  if(isLogisticsUser()){const office=officeBase(me?.office||'');const visible=logisticsTasks.filter(task=>officeBase(task.office||'')===office&&task.status!=='Completed');return isLogisticsManager()?visible.length:visible.filter(task=>task.assignedTo===me?.u).length;}
  if(isSalesUser())return groupedSalesTasksForCreator().filter(task=>task.status==='Ongoing').length;
  return dashboardVisibleProjectTasks().length;
}
function dashboardUrgentItemsCount(){const today=new Date();today.setHours(0,0,0,0);return dashboardVisibleProjectTasks().filter(task=>{const due=new Date(task.deadline||'');if(Number.isNaN(due.getTime()))return false;due.setHours(0,0,0,0);const diff=Math.round((due-today)/86400000);return diff<=3;}).length}
function dashboardInTransitProjectsCount(){return dashboardVisibleProjectTasks().filter(task=>taskCargoStatus(task)==='In Transit').length}
function dashboardStatusCounts(){const order=['Inquiry','Procurement','Manufacturing','Vessel and Container Booking','Ready for Pickup','In Transit','Customs Clearance','Delivered'];const counts=Object.fromEntries(order.map(stage=>[stage,0]));dashboardVisibleProjectTasks().forEach(task=>{const stage=taskCargoStatus(task);counts[stage]=(counts[stage]||0)+1});return counts}
function dashboardStatusColor(stage){if(stage==='Procurement')return '#34d399';if(stage==='Manufacturing')return '#f59e0b';if(stage==='Vessel and Container Booking')return '#38bdf8';if(stage==='Ready for Pickup')return '#14b8a6';if(stage==='In Transit')return '#60a5fa';if(stage==='Customs Clearance')return '#fbbf24';if(stage==='Delivered')return '#4ade80';return '#94a3b8'}
function dashboardStageTone(stage){if(stage==='Procurement')return 'procurement';if(stage==='Manufacturing')return 'manufacturing';if(stage==='Vessel and Container Booking')return 'booking';if(stage==='Ready for Pickup')return 'ready';if(stage==='In Transit')return 'transit';if(stage==='Customs Clearance')return 'customs';if(stage==='Delivered')return 'delivered';return 'inquiry'}
function parseDashboardTime(value=''){const parsed=Date.parse(value);return Number.isNaN(parsed)?0:parsed}
function recentActivityIconForEntryType(type=''){
  if(type==='customsCompleted')return '🛃';
  if(type==='pickupUpdated'||type==='pickupConfirmed')return '🚚';
  if(type==='logisticsUpdated'||type==='arrivalDetailsUpdated')return '📦';
  if(type==='manufacturingProgress'||type==='manufacturingCompleted')return '🏭';
  if(type==='procurementUpdated'||type==='procurementItemsReceived')return '🛒';
  if(type==='confirmed')return '✅';
  return '📝';
}
function trimRecentActivityLog(){
  recentActivityLog=normalizeLiveArray(recentActivityLog)
    .sort((a,b)=>(Number(b.sort)||0)-(Number(a.sort)||0))
    .slice(0,30);
}
function addRecentActivityLogItem(item={}){
  const activity={
    id:item.id||`ACT-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    projectGroupId:item.projectGroupId||'',
    projectId:item.projectId||'',
    icon:item.icon||'📝',
    title:item.title||'',
    titleKey:item.titleKey||'',
    meta:item.meta||'',
    sort:Number(item.sort)||Date.now()
  };
  recentActivityLog=[activity,...normalizeLiveArray(recentActivityLog).filter(existing=>existing.id!==activity.id)];
  trimRecentActivityLog();
}
function recentActivityLogItemFromCargoEntry(task,entry){
  return {
    id:`${taskGroupKey(task)}|${entry.id||`${entry.type||'activity'}|${entry.time||''}`}`,
    projectGroupId:taskGroupKey(task),
    projectId:task.projectId||'',
    icon:recentActivityIconForEntryType(entry.type),
    title:`${task.projectId} · ${cargoUpdateTitle(entry)}`,
    titleKey:entry.type||'activity',
    meta:entry.time||'',
    sort:parseDashboardTime(entry.time)||Date.now()
  };
}
function rebuildRecentActivityLog(force=false){
  if(!force&&normalizeLiveArray(recentActivityLog).length)return;
  const items=[];
  dashboardGroupedTasks([...salesProjectTasks]).forEach(task=>{
    cargoUpdateEntries(task).forEach(entry=>items.push(recentActivityLogItemFromCargoEntry(task,entry)));
  });
  recentActivityLog=items;
  trimRecentActivityLog();
}
function recordRecentActivity(task,entry){
  if(!task||!entry)return;
  addRecentActivityLogItem(recentActivityLogItemFromCargoEntry(task,entry));
}
function recentActivityDisplayTitle(item={}){
  if(item.projectId&&item.titleKey){
    const keyMap={
      created:'projectCreatedUpdate',
      confirmed:'projectConfirmedUpdate',
      manufacturingProgress:'manufacturingProgressUpdate',
      manufacturingCompleted:'manufacturingCompletedUpdate',
      procurementUpdated:'procurementOrderUpdated',
      procurementItemsReceived:'procurementItemsReceivedUpdate',
      logisticsUpdated:'logisticsWorkHistoryUpdate',
      pickupUpdated:'pickupDetailsUpdateTitle',
      pickupConfirmed:'pickupConfirmedUpdateTitle',
      customsCompleted:'customsCompletedTitle',
      arrivalDetailsUpdated:'arrivalDetailsUpdateTitle',
      stageChanged:'cargoStageChangedUpdate'
    };
    const translated=tr(keyMap[item.titleKey]||'recentActivity');
    return `${item.projectId} · ${translated}`;
  }
  return item.title||tr('recentActivity');
}
function dashboardRecentActivityItems(limit=6){
  trimRecentActivityLog();
  return normalizeLiveArray(recentActivityLog)
    .slice(0,Math.max(0,Math.min(Number(limit)||6,30)))
    .map(item=>({...item,displayTitle:recentActivityDisplayTitle(item)}));
}
function dashboardDonutSegments(counts=dashboardStatusCounts()){
  const entries=Object.entries(counts).filter(([,count])=>count>0);
  const total=entries.reduce((sum,[,count])=>sum+count,0);
  let offset=0;
  return entries.map(([stage,count])=>{
    const percent=total?count/total*100:0;
    const segment={stage,count,percent,offset};
    offset+=percent;
    return segment;
  });
}
function dashboardDonutGradient(segments=[]){
  if(!segments.length)return 'transparent';
  const gap=segments.length>1?1.4:0;
  const stops=[];
  segments.forEach(item=>{
    const start=item.offset*3.6;
    const end=(item.offset+item.percent)*3.6;
    const color=dashboardStatusColor(item.stage);
    if(!gap){
      stops.push(`${color} ${start.toFixed(3)}deg ${end.toFixed(3)}deg`);
      return;
    }
    const halfGap=Math.min(gap/2,Math.max(0,(end-start)/4));
    const colorStart=start+halfGap;
    const colorEnd=end-halfGap;
    stops.push(`transparent ${start.toFixed(3)}deg ${colorStart.toFixed(3)}deg`);
    stops.push(`${color} ${colorStart.toFixed(3)}deg ${colorEnd.toFixed(3)}deg`);
    stops.push(`transparent ${colorEnd.toFixed(3)}deg ${end.toFixed(3)}deg`);
  });
  return `conic-gradient(from 0deg,${stops.join(',')})`;
}
function dashboardDonutPoint(angleDeg,radius=78){
  const radians=(angleDeg-90)*Math.PI/180;
  return {x:110+radius*Math.cos(radians),y:110+radius*Math.sin(radians)};
}
function dashboardDonutArcPath(startAngle,endAngle,radius=78){
  const start=dashboardDonutPoint(startAngle,radius);
  const end=dashboardDonutPoint(endAngle,radius);
  const sweep=Math.max(0,endAngle-startAngle);
  const largeArc=sweep>180?1:0;
  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}
function dashboardDonutHTML(counts=dashboardStatusCounts()){
  const segments=dashboardDonutSegments(counts);
  const total=segments.reduce((sum,item)=>sum+item.count,0);
  if(!segments.length)return `<div class="dashboardDonut"><svg viewBox="0 0 220 220" aria-label="${escapeHtml(tr('projectStatus'))}"><circle class="dashboardDonutBase" cx="110" cy="110" r="78"></circle></svg><div class="dashboardDonutCenter"><b id="dashboardDonutValue">0</b><span id="dashboardDonutLabel">${tr('activeProjects')}</span></div></div>`;
  const segmentMarkup=segments.map(item=>{
    const encoded=encodeURIComponent(item.stage);
    const label=`${tr(taskCargoStageKey(item.stage))}: ${item.count}`;
    const common=`class="dashboardDonutSegment" data-stage="${escapeHtml(item.stage)}" stroke="${dashboardStatusColor(item.stage)}" stroke-linecap="round" tabindex="0" role="button" aria-label="${escapeHtml(label)}" onmouseenter="setDashboardStageHover('${encoded}',${item.count})" onfocus="setDashboardStageHover('${encoded}',${item.count})" onblur="clearDashboardStageHover()" onclick="openDashboardStage('${encoded}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDashboardStage('${encoded}')}"`;
    if(segments.length===1||item.percent>=99.999)return `<circle ${common} cx="110" cy="110" r="78"><title>${escapeHtml(label)}</title></circle>`;
    const rawStart=item.offset*3.6;
    const rawEnd=(item.offset+item.percent)*3.6;
    const gap=Math.min(1.2,Math.max(0.35,item.percent*0.04));
    const start=rawStart+gap;
    const end=rawEnd-gap;
    return `<path ${common} d="${dashboardDonutArcPath(start,end)}"><title>${escapeHtml(label)}</title></path>`;
  }).join('');
  const ringGradient=dashboardDonutGradient(segments);
  return `<div class="dashboardDonut" onmouseleave="clearDashboardStageHover()"><div class="dashboardDonutRing" style="background:${ringGradient}"></div><svg viewBox="0 0 220 220" role="img" aria-label="${escapeHtml(tr('projectStatus'))}"><circle class="dashboardDonutBase" cx="110" cy="110" r="78"></circle><g class="dashboardDonutSegmentsGroup">${segmentMarkup}</g></svg><div class="dashboardDonutCenter"><b id="dashboardDonutValue">${total}</b><span id="dashboardDonutLabel">${tr('activeProjects')}</span></div></div>`;
}
function setDashboardStageHover(encodedStage,count){
  const stage=decodeURIComponent(encodedStage||'');
  const value=$('#dashboardDonutValue');
  const label=$('#dashboardDonutLabel');
  if(value)value.textContent=String(count||0);
  if(label)label.textContent=tr(taskCargoStageKey(stage));
  $$('.dashboardDonutSegment,.dashboardLegendItem').forEach(node=>node.classList.toggle('is-active',node.dataset.stage===stage));
}
function clearDashboardStageHover(){
  const total=dashboardVisibleProjectTasks().length;
  const value=$('#dashboardDonutValue');
  const label=$('#dashboardDonutLabel');
  if(value)value.textContent=String(total);
  if(label)label.textContent=tr('activeProjects');
  $$('.dashboardDonutSegment,.dashboardLegendItem').forEach(node=>node.classList.remove('is-active'));
}
function openDashboardStage(encodedStage){
  dashboardStageFilter=decodeURIComponent(encodedStage||'');
  ongoingTaskFilter='all';
  ongoingProjectSearch='';
  renderAdmin('ongoing');
}
function clearDashboardStageFilter(){
  dashboardStageFilter='';
  renderAdmin('ongoing');
}
function openAllOngoingTasks(){
  dashboardStageFilter='';
  ongoingTaskFilter='all';
  renderAdmin('ongoing');
}

/* Admin-only overview redesign. All numbers and timelines are drawn from CargoLink's
   live in-memory project, account and activity collections (no demo KPIs). */
function clAdminDashboardIcon(key){
  const paths={
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    layers:'<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
    clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    building:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 21v-5h6v5M7 7h.01M12 7h.01M17 7h.01M7 11h.01M12 11h.01M17 11h.01"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    list:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 9h9M8 13h9M8 17h6"/>',
    chart:'<path d="M3 3v18h18M7 17v-4M12 17V9M17 17V6"/>',
    empty:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]||paths.layers}</svg>`;
}
function clAdminActivityWeekGraph(){
  const today=new Date();today.setHours(0,0,0,0);
  const days=Array.from({length:7},(_,idx)=>{const date=new Date(today);date.setDate(today.getDate()-(6-idx));return date;});
  const counts=Array(7).fill(0);
  const recent=normalizeLiveArray(recentActivityLog);
  recent.forEach(item=>{
    const stamp=Number(item?.sort);
    const date=Number.isFinite(stamp)&&stamp>0?new Date(stamp):new Date(item?.meta||'');
    if(Number.isNaN(date.getTime()))return;
    const mid=new Date(date.getFullYear(),date.getMonth(),date.getDate());
    const ix=days.findIndex(d=>d.getTime()===mid.getTime());
    if(ix>=0)counts[ix]++;
  });
  const max=Math.max(1,...counts);
  const pts=counts.map((v,i)=>[37+i*101,144-(v/max)*103]);
  const line=pts.map(([x,y])=>`${x},${y}`).join(' ');
  const fill=`M ${pts[0][0]} 144 L `+pts.map(([x,y])=>`${x} ${y}`).join(' L ')+` L ${pts[6][0]} 144 Z`;
  const labels=days.map(d=>new Intl.DateTimeFormat(L==='zh'?'zh-CN':'en-SG',{weekday:'short'}).format(d));
  return `<div class="clAdminActivityGraph"><svg viewBox="0 0 680 165" role="img" aria-label="${L==='zh'?'过去7天活动':'Activity over the last seven days'}"><defs><linearGradient id="clAdminLineFill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a993ff" stop-opacity=".27"/><stop offset="1" stop-color="#a993ff" stop-opacity="0"/></linearGradient></defs>${[41,92.5,144].map(y=>`<line x1="25" x2="656" y1="${y}" y2="${y}" stroke="#9686c6" stroke-opacity=".16" stroke-dasharray="3 6"/>`).join('')}<path d="${fill}" fill="url(#clAdminLineFill)"/><polyline points="${line}" stroke="#a993ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#c4b5ff" stroke="#211a43" stroke-width="2"><title>${labels[i]}: ${counts[i]}</title></circle>`).join('')}</svg><div class="clAdminGraphLabels">${labels.map(label=>`<span>${escapeHtml(label)}</span>`).join('')}</div></div><div class="clAdminGraphFoot">${recent.length?`${counts.reduce((a,b)=>a+b,0)} ${L==='zh'?'条记录（过去7天）':'recorded updates in the last 7 days'}`:(L==='zh'?'暂无活动记录':'No activity recorded yet')}</div>`;
}

/* Task Centre status snapshot: the same confirmed-project classification, not made-up numbers. */
function clAdminWorkflowSnapshot(){
  const t=(en,cn)=>L==='zh'?cn:en;
  const data=typeof window.clAdminWorkflowStats==='function'?window.clAdminWorkflowStats():null;
  const attention=Math.max(0,Number(data?.attention||0));
  const ongoing=Math.max(0,Number(data?.ongoing||0));
  const completed=Math.max(0,Number(data?.completed||0));
  const total=attention+ongoing+completed;
  const pct=(value)=>total?Math.max(0,Math.min(100,value/total*100)):0;
  const statuses=[
    {tab:'attention',css:'attention',count:attention,title:t('Requires Attention','需要处理'),icon:'clock'},
    {tab:'ongoing',css:'ongoing',count:ongoing,title:t('Ongoing','进行中'),icon:'layers'},
    {tab:'completed',css:'done',count:completed,title:t('Completed','已完成'),icon:'chart'}
  ];
  const buttons=statuses.map(row=>`<button type="button" class="clAdminWorkflowStat ${row.css}${row.css==='attention'&&row.count?' hasItems':''}" onclick="setAdminTaskCentreTab('${row.tab}')" aria-label="${escapeHtml(row.title)}: ${row.count}"><span class="clAdminWorkflowStatTop"><span class="clAdminWorkflowStatIcon">${clAdminDashboardIcon(row.icon)}</span><span style="color:#a99abd;font-size:11px">↗</span></span><span class="clAdminWorkflowStatNum">${row.count}</span><span class="clAdminWorkflowStatLabel">${row.title}</span></button>`).join('');
  const attentionRows=Array.isArray(data?.attentionProjects)?data.attentionProjects.slice(0,3):[];
  const detail=attentionRows.length?`<div class="clAdminWorkflowDetails"><div class="clAdminWorkflowDetailsTitle"><span>${t('Needs worker assignment','待分配员工')}</span><span style="color:#efb0b9">${attention}</span></div>${attentionRows.map(project=>`<button type="button" class="clAdminWorkflowDetail" onclick="setAdminTaskCentreTab('attention')"><span><b>${escapeHtml(project.id||'-')}</b><small>${escapeHtml(project.department||'-')}</small></span><span aria-hidden="true">↗</span></button>`).join('')}</div>`:`<div class="clAdminWorkflowDetails"><p class="clAdminWorkflowClear">${total?t('No projects currently need worker assignment.','目前没有项目需要分配员工。'):t('Confirmed projects will appear here when available.','已确认的项目将在此处显示。')}</p></div>`;
  return `<div class="clAdminWorkflowSnapshot"><div class="clAdminWorkflowStats">${buttons}</div><div class="clAdminWorkflowTrack" role="img" aria-label="${escapeHtml(t('Confirmed projects by task status','已确认项目任务状态'))}"><span class="attention" style="width:${pct(attention).toFixed(2)}%"></span><span class="ongoing" style="width:${pct(ongoing).toFixed(2)}%"></span><span class="done" style="width:${pct(completed).toFixed(2)}%"></span></div><div class="clAdminWorkflowFoot"><span>${total} ${t('confirmed projects','个已确认项目')}</span><span>${t('Tap a status to view tasks','选择状态查看任务')}</span></div>${detail}</div>`;
}

function clAdminHomeDashboardHTML(){
  const zh=L==='zh';
  const t=(en,cn)=>zh?cn:en;
  const staff=normalizeLiveArray(users).filter(u=>u&&u.role!=='Client'&&u.dept!=='Client');
  const deptList=[...new Set(staff.map(u=>String(u.dept||'').trim()).filter(d=>d&&!['Admin','General Manager'].includes(d)))];
  const ongoing=dashboardVisibleProjectTasks();
  const recent=dashboardRecentActivityItems(5);
  const soon=dashboardUrgentItemsCount();
  const progress=ongoing.slice(0,4);
  const snippet=staff.slice(0,5);
  const kpis=[
    {label:t('Staff Accounts','员工账户'),number:staff.length,hint:t('Registered staff users','已登记员工用户'),icon:'users'},
    {label:t('Active Projects','进行中的项目'),number:ongoing.length,hint:t('Across all offices','所有办公室'),icon:'layers'},
    {label:t('Due Soon / Overdue','即将到期／逾期'),number:soon,hint:t('Projects due within 3 days','3天内到期的项目'),icon:'clock'},
    {label:t('Departments','部门'),number:deptList.length,hint:t('With registered staff','已设员工的部门'),icon:'building'}
  ];
  const cards=kpis.map(card=>`<div class="clAdminKpi"><div><small>${card.label}</small><strong>${card.number}</strong><span class="clAdminKpiSub">${card.hint}</span></div><span class="clAdminKpiIcon">${clAdminDashboardIcon(card.icon)}</span></div>`).join('');
  const progressRows=progress.map(task=>{
    const stageIndex=Math.max(0,cargoStages().findIndex(stage=>stage.value===taskCargoStatus(task)));
    const pct=Math.round(100*stageIndex/Math.max(1,cargoStages().length-1));
    const name=escapeHtml(task.projectId||task.title||'-');
    const stageName=escapeHtml(tr(taskCargoStageKey(taskCargoStatus(task))));
    return `<div class="clAdminProgressItem"><div class="clAdminProgressTop"><div class="clAdminProgressName">${name}<small>${stageName}</small></div><span class="clAdminProgressPct">${pct}%</span></div><div class="clAdminProgressTrack"><span style="width:${pct}%"></span></div></div>`;
  }).join('');
  const userRows=snippet.map(u=>{
    const name=String(u.u||'-');
    const initials=name.split(/\s+/).map(p=>p.charAt(0)).slice(0,2).join('').toUpperCase();
    return `<tr><td><div class="clAdminUserName"><span class="clAdminAvatar">${escapeHtml(initials||'?')}</span><b>${escapeHtml(name)}</b></div></td><td>${escapeHtml(u.dept||'-')}</td><td>${escapeHtml(u.office||'-')}</td><td><span class="clAdminRolePill">${escapeHtml(u.position||u.role||'-')}</span></td></tr>`;
  }).join('');
  const activity=recent.map(item=>`<div class="clAdminEvent"><span class="clAdminEventIcon">${escapeHtml(item.icon||'📝')}</span><div><b>${escapeHtml(item.displayTitle||item.title||'')}</b><small>${escapeHtml(item.meta||'')}</small></div></div>`).join('');
  const empty=`<div class="clAdminEmpty">${clAdminDashboardIcon('empty')}${t('No data available yet.','暂无记录。')}</div>`;
  return `<div class="clAdminHome">
    <div class="clAdminWelcome"><div><h2>${escapeHtml(dashboardGreetingLabel())}, <em>${escapeHtml(me?.u||'Admin')}</em></h2><p>${t('An overview of your teams, projects and operations.','查看员工、项目及整体运营情况。')}</p></div><div class="clAdminWelcomeActions"><button class="clAdminAction primary" type="button" onclick="renderAdmin('acc')">${clAdminDashboardIcon('plus')}${t('Manage Users','管理员工')}</button><button class="clAdminAction" type="button" onclick="renderAdmin('ongoing')">${clAdminDashboardIcon('list')}${t('View Tasks','查看任务')}</button></div></div>
    <div class="clAdminKpis">${cards}</div>
    <div class="clAdminGridTop">
      <section class="clAdminGlassPanel"><div class="clAdminPanelHead"><div><h3>${t('Workflow Snapshot','工作流程概览')}</h3><p>${t('Task status across confirmed CargoLink projects','CargoLink已确认项目的任务状态')}</p></div><button class="clAdminTextButton" type="button" onclick="setAdminTaskCentreTab('attention')">${t('Task Centre','任务中心')} →</button></div>${clAdminWorkflowSnapshot()}</section>
      <section class="clAdminGlassPanel"><div class="clAdminPanelHead"><div><h3>${t('Project Progress','项目进度')}</h3><p>${t('Current stages across ongoing projects','进行中项目的当前流程阶段')}</p></div><button type="button" class="clAdminTextButton" onclick="renderAdmin('ongoing')">${t('View All','查看全部')} →</button></div><div class="clAdminProgressList">${progressRows||empty}</div><p class="clAdminFootNote">${t('Progress indicators reflect workflow stages, not measured completion.','进度指标反映流程阶段，并非实际完工率。')}</p></section>
    </div>
    <div class="clAdminGridBottom">
      <section class="clAdminGlassPanel"><div class="clAdminPanelHead"><div><h3>${t('User & Role Management','用户与角色管理')}</h3><p>${t('Staff accounts, departments and access roles','员工账户、部门与角色权限')}</p></div><button class="clAdminTextButton" type="button" onclick="renderAdmin('acc')">${t('Manage','管理')} →</button></div>${snippet.length?`<table class="clAdminUserTable"><thead><tr><th>${t('User','用户')}</th><th>${t('Department','部门')}</th><th>${t('Office','办公室')}</th><th>${t('Role','职位')}</th></tr></thead><tbody>${userRows}</tbody></table>`:empty}<div class="clAdminDeptRow">${deptList.length?deptList.slice(0,7).map(dept=>`<span>${escapeHtml(dept)}</span>`).join(''):`<span>${t('No departments added','尚未添加部门')}</span>`}</div></section>
      <section class="clAdminGlassPanel"><div class="clAdminPanelHead"><div><h3>${t('Recent Activity','近期活动')}</h3><p>${t('Latest project and shipment updates','最新项目和货运更新')}</p></div><button class="clAdminTextButton" type="button" onclick="renderAdmin('recentActivity')">${t('View All','查看全部')} →</button></div><div class="clAdminEvents">${activity||empty}</div></section>
    </div>
  </div>`;
}

function dashboardOverviewHTML(){if(isAdminUser())return clAdminHomeDashboardHTML();const visible=dashboardVisibleProjectTasks();const recent=dashboardRecentActivityItems();const counts=dashboardStatusCounts();const topProjects=visible.slice(0,4);return `<div class="dashboardOverview"><div class="dashboardHero"><h2>${dashboardGreetingLabel()}, ${escapeHtml(me?.u||'User')}</h2><p>${tr('heresWhatsHappening')}</p></div><div class="dashboardStatsGrid"><div class="dashboardStatCard"><div><div class="dashboardStatLabel">${tr('activeProjects')}</div><div class="dashboardStatValue">${visible.length}</div></div><div class="dashboardStatIcon">📁</div></div><div class="dashboardStatCard"><div><div class="dashboardStatLabel">${tr('pendingTasks')}</div><div class="dashboardStatValue">${dashboardPendingTaskCount()}</div></div><div class="dashboardStatIcon">☑️</div></div><div class="dashboardStatCard"><div><div class="dashboardStatLabel">${tr('inTransitCount')}</div><div class="dashboardStatValue">${dashboardInTransitProjectsCount()}</div></div><div class="dashboardStatIcon">🚚</div></div><div class="dashboardStatCard"><div><div class="dashboardStatLabel">${tr('urgentItems')}</div><div class="dashboardStatValue">${dashboardUrgentItemsCount()}</div></div><div class="dashboardStatIcon">⚠️</div></div></div><div class="dashboardMainGrid"><div class="dashboardPanel"><div class="dashboardPanelHeader"><h3>${tr('projectStatus')}</h3><button class="dashboardPanelLink" type="button" onclick="openAllOngoingTasks()">${tr('viewAll')} →</button></div><div class="dashboardStatusWrap">${dashboardDonutHTML(counts)}<div class="dashboardStatusLegend">${Object.entries(counts).filter(([,count])=>count>0).map(([stage,count])=>{const encoded=encodeURIComponent(stage);return `<button type="button" class="dashboardLegendItem" data-stage="${escapeHtml(stage)}" onmouseenter="setDashboardStageHover('${encoded}',${count})" onmouseleave="clearDashboardStageHover()" onfocus="setDashboardStageHover('${encoded}',${count})" onblur="clearDashboardStageHover()" onclick="openDashboardStage('${encoded}')"><span class="dashboardLegendLeft"><span class="dashboardLegendDot" style="background:${dashboardStatusColor(stage)}"></span><span>${escapeHtml(tr(taskCargoStageKey(stage)))}</span></span><b>${count}</b></button>`}).join('')||`<p class="muted">${tr('noData')}</p>`}</div></div><div class="dashboardProjectList">${topProjects.map(task=>`<div class="dashboardProjectRow"><div><div class="dashboardProjectTitle">${escapeHtml(task.title)} #${escapeHtml(task.projectId||'')}</div><div class="dashboardProjectSub">${escapeHtml((task.clientAccount||task.createdBy||'-'))} · ${escapeHtml(taskDeliveryRouteText(task)||projectRouteText(task)||displayOffice(task.assignedOffice||'-'))}</div></div><span class="dashboardStagePill ${dashboardStageTone(taskCargoStatus(task))}">${tr(taskCargoStageKey(taskCargoStatus(task)))}</span></div>`).join('')||`<p class="muted">${tr('noData')}</p>`}</div></div><div class="dashboardPanel"><div class="dashboardPanelHeader"><h3>${tr('recentActivity')}</h3><button class="dashboardPanelLink" type="button" onclick="renderAdmin('recentActivity')">${tr('all')} →</button></div><div class="dashboardActivityList">${recent.length?recent.map(item=>`<div class="dashboardActivityItem"><div class="dashboardActivityIcon">${item.icon}</div><div class="dashboardActivityText"><b>${escapeHtml(item.displayTitle||item.title||'')}</b><span>${escapeHtml(item.meta||'')}</span></div></div>`).join(''):`<p class="muted">${tr('noRecentActivity')}</p>`}</div></div></div></div>`}
function recentActivityPageHTML(){const recent=dashboardRecentActivityItems(30);return `<div class="card"><div class="chatTopBar"><div class="panelTitle"><h3>${tr('recentActivity')}</h3><p>${tr('recentActivitySub')}</p></div><button class="btn mini" type="button" onclick="renderAdmin('dash')">${tr('backToDashboard')}</button></div><div class="dashboardActivityList" style="margin-top:18px">${recent.length?recent.map(item=>`<div class="dashboardActivityItem"><div class="dashboardActivityIcon">${item.icon}</div><div class="dashboardActivityText"><b>${escapeHtml(item.displayTitle||item.title||'')}</b><span>${escapeHtml(item.meta||'')}</span></div></div>`).join(''):`<p class="muted">${tr('noRecentActivity')}</p>`}</div></div>`}
function dashboardHTML(){return dashboardOverviewHTML()}
function orgChartHTML(){
  const allScoped=scopedUsers();
  const office=isHRUser()?me.office:orgOffice;
  const officeUsers=allScoped.filter(u=>u.office===office);
  const topDeptUsers=officeUsers.filter(u=>u.dept==='General Manager');
  const hrUsers=officeUsers.filter(u=>u.dept==='HR');
  let deptList=[];
  if(isFullAccessUser()||isHRUser())deptList=['Logistics','Quality Assurance','Manufacturing','Sales','Procurement'];
  else if(me?.dept&&me.dept!=='HR'&&me.dept!=='General Manager')deptList=[me.dept];
  const deptNodes=deptList.map(dept=>{
    const staff=officeUsers.filter(u=>u.dept===dept);
    return `<div class="orgNode"><span>${dept==='Logistics'?'🚚':dept==='Manufacturing'?'🏭':dept==='Sales'?'💼':'📦'}</span><b>${dept}</b><em>${staff.length} ${tr('accounts')}</em><div class="orgUsers">${staff.length?staff.map(u=>`<small>${u.u}<br>${u.position||'Worker'}</small>`).join(''):`<small>${tr('noData')}</small>`}</div></div>`
  }).join('');
  return `<div class="card"><div class="officeToggle">${offices.map(o=>`<button onclick="switchOrgOffice('${o}')" class="${o===office?'active':''}">${o.includes('Singapore')?tr('sgOffice'):tr('cnOffice')}</button>`).join('')}</div><div class="panelTitle"><h3>${tr('orgChart')}</h3><p>${office}</p></div><div class="orgTree"><div class="orgLevel"><div class="orgNode main"><span>🏢</span><b>${office}</b><em>${tr('dashboard')}</em><div class="orgUsers">${topDeptUsers.length?topDeptUsers.map(u=>`<small>${u.u}<br>${u.dept} · ${u.position||'Manager'}</small>`).join(''):`<small>${tr('noData')}</small>`}</div></div></div><div class="orgLine"></div>${(isFullAccessUser()||isHRUser())?`<div class="orgLevel"><div class="orgNode hr"><span>🧑‍💼</span><b>HR</b><em>${hrUsers.length} ${tr('accounts')}</em><div class="orgUsers">${hrUsers.length?hrUsers.map(u=>`<small>${u.u}<br>${u.position||'Worker'}</small>`).join(''):`<small>${tr('noData')}</small>`}</div></div></div><div class="orgLine"></div>`:''}<div class="orgLevel departments">${deptNodes||`<div class="orgNode"><span>ℹ️</span><b>${tr('noData')}</b><em>${tr('departments')}</em></div>`}</div></div></div>`
}
function accountPageHTML(){
  const isStaffView=true;
  const sourceUsers=scopedUsers();
  const q=($('#searchBox')?.value||'').trim().toLowerCase();
  const filtered=sourceUsers.filter(u=>`${u.u} ${u.office} ${u.dept} ${u.position||''}`.toLowerCase().includes(q));
  const list=filtered.slice(0,3);
  const formTitle=editIndex!==null?tr('editStaff'):tr('createStaff');
  const editUser=editIndex!==null?users[editIndex]:null;
  const searchValue=escapeHtml(q?($('#searchBox')?.value||''):'');
  return `<div class="two"><div class="card"><div class="panelTitle"><h3>${tr('accounts')}</h3><p>${isHRUser()?me.office:tr('dashboard')}</p></div><div class="group"><div class="field"><span class="icon">🔎</span><input id="searchBox" value="${searchValue}" placeholder="${tr('accountSearchPh')}" oninput="renderAdmin('acc')"></div></div>${list.length?list.map(u=>`<div class="row"><span><b>${u.u}</b><br><span class="muted">${u.office} · ${u.dept}</span></span><span style="display:flex;gap:8px;flex-wrap:wrap"><span class="pos">${u.position}</span><button class="btn mini" onclick="editUserAccount('${u.u}')">${tr('edit')}</button><button class="btn mini alt" onclick="openResetPwByUsername('${u.u}')">${tr('resetPassword')}</button><button class="btn mini alt" onclick="deleteUserAccount('${u.u}')">${tr('delete')}</button></span></div>`).join(''):`<p class="muted">${tr('noData')}</p>`}</div><div class="card"><div class="panelTitle"><h3>${formTitle}</h3><p>${isHRUser()?tr('hrSub'):tr('adminSub')}</p></div><form id="userForm" class="taskForm"><div class="group"><label>${tr('newUser')}</label><input id="newUser" value="${editUser?.u||''}" required></div><div class="group"><label>${tr('newPass')}</label><input id="newPass" type="password" value="${editUser?.p||''}" required></div><div class="group"><label>${tr('office')}</label><select id="newOffice">${offices.map(o=>`<option value="${o}" ${editUser?.office===o?'selected':''}>${displayOffice(o)}</option>`).join('')}</select></div><div class="group"><label>${tr('dept')}</label><select id="newDept">${depts.map(d=>`<option value="${d}" ${editUser?.dept===d?'selected':''}>${displayDept(d)}</option>`).join('')}</select></div><div class="group"><label>${tr('position')}</label><select id="newPos"><option value="Manager" ${(editUser?.position||'')==='Manager'?'selected':''}>${tr('manager')}</option><option value="Supervisor" ${(editUser?.position||'')==='Supervisor'?'selected':''}>${tr('supervisor')}</option><option value="Worker" ${(editUser?.position||'Worker')==='Worker'?'selected':''}>${tr('worker')}</option></select></div><button class="btn full">${editUser?tr('saveChanges'):tr('create')}</button>${editUser?`<button type="button" class="btn alt full" onclick="cancelEdit()">${tr('cancelEdit')}</button>`:''}</form><div id="userMsg" class="msg"></div></div></div>`
}
function requestsHTML(){
  return `<div class="card"><div class="panelTitle"><h3>${tr('requests')}</h3><p>${tr('clientRequestSub')}</p></div>${reqs.length?reqs.map((r,i)=>`<div class="row"><span><b>${r.client}</b><br><span class="muted">${r.email} · ${r.project} · ${r.u}</span></span><span style="display:flex;gap:8px"><button class="btn mini" onclick="approveReq(${i})">${tr('approve')}</button><button class="btn mini alt" onclick="rejectReq(${i})">${tr('reject')}</button></span></div>`).join(''):`<p class="muted">${tr('noData')}</p>`}</div>`
}
function clientTaskWorkspaceHTML(task){
  return `<div class="taskSummaryBar"><div class="card"><div class="workspaceHeaderRow"><div class="workspaceSummaryMain"><div class="panelTitle"><h3>${task.projectId} · ${task.title}</h3><p>${tr('clientDashSub')}</p></div><div class="taskMeta"><span>${tr('taskDeadline')}: ${task.deadline}</span><span>${tr('createdBy')}: ${task.createdBy}</span><span>${tr('cargoUpdatedAt')}: ${task.cargoUpdatedAt||task.createdAt||''}</span></div></div><div class="workspaceSummaryActions"><button class="btn mini alt" onclick="openDirectChatWithUser('${task.createdBy}')">${tr('messageSales')}</button><button class="btn mini" onclick="backToTasksPage()">${tr('backToTasks')}</button></div></div>${taskCargoTrackerHTML(task)}<div class="cargoUpdateLayout"><div class="cargoUpdateTopRow" style="grid-template-columns:minmax(0,1fr)"><div class="cargoProgressPanel"><div class="cargoProgressSummary"><div class="cargoUpdateCard"><div class="cargoUpdateCardHead"><b>${tr('currentCargoStage')}</b><button class="btn mini alt" type="button" onclick="openCargoUpdatesModal()">${tr('viewAllUpdates')}</button></div><small>${tr(taskCargoStageKey(taskCargoStatus(task)))}<br>${tr('cargoUpdatedAt')}: ${escapeHtml(task.cargoUpdatedAt||task.createdAt||'')}</small></div></div></div></div></div></div></div>`
}
function taskWorkspaceHTML(){
  const task=currentTaskRoom();
  if(!task)return `<div class="card"><p class="muted">${tr('noData')}</p></div>`;
  if(isClientUser())return clientTaskWorkspaceHTML(task);
  const workspace=getTaskWorkspace(task.groupId);
  const folderStillExists=currentWorkspaceFolderId==='root'||workspace.files.some(item=>item.id===currentWorkspaceFolderId&&item.itemType==='folder');
  if(!folderStillExists)currentWorkspaceFolderId='root';
  ensureFolderTrailExpanded(workspace,currentWorkspaceFolderId);
  const participants=workspaceParticipants(task);
  const trail=folderTrail(workspace,currentWorkspaceFolderId);
  const breadcrumbs=trail.map((crumb,idx,arr)=>`${idx?'<span class="breadcrumbSep">›</span>':''}<button type="button" class="${idx===arr.length-1?'active':''}" onclick="openWorkspaceFolder('${crumb.id}')">${escapeHtml(cl37FolderLabel(crumb.name))}</button>`).join('');
  const visibleItems=workspaceVisibleItems(workspace);
  const currentFolder=trail[trail.length-1]||{name:workspaceRootLabel()};
  const q=workspaceFileSearch.trim();
  const filesHtml=visibleItems.length?visibleItems.map(item=>{
    const isFolder=item.itemType==='folder';
    const fileDataUrl=isFolder?'':workspaceLinkedFileDataUrl(item,task);
    const childCount=isFolder?workspace.files.filter(child=>(child.parentId||'root')===item.id).length:0;
    const pathText=workspaceItemPath(workspace,item);
    const meta=isFolder?`${childCount} ${tr('itemsCount')}`:`${escapeHtml(cl37FileKindLabel(item.kind||'File'))} · ${escapeHtml(item.by||'-')}${item.time?` · ${escapeHtml(item.time)}`:''}`;
    const openAction=isFolder?`onclick="openWorkspaceFolder('${item.id}')"`:'';
    return `<div class="fileRow workspaceFileRow ${isFolder?'folderRow':''}" ${openAction} draggable="true" ondragstart="startWorkspaceDrag(event,'${item.id}')" ondragover="event.preventDefault()" ondrop="event.stopPropagation();dropWorkspaceItem(event,'${isFolder?item.id:(item.parentId||'root')}')"><div class="fileRowMain"><div class="fileIcon">${isFolder?'📁':'📄'}</div><div class="fileInfo"><b>${escapeHtml(isFolder?cl37FolderLabel(item.name):item.name)}</b><small>${meta}</small>${q?`<small class="filePath">${escapeHtml(pathText.split(' / ').map(cl37FolderLabel).join(' / '))}</small>`:''}${!isFolder&&item.text?`<div class="snippet">${escapeHtml(item.text)}</div>`:''}</div></div><div class="fileActions">${isFolder?`<button type="button" class="btn mini" onclick="event.stopPropagation();openWorkspaceFolder('${item.id}')">${explorerText('open')}</button>`:fileDataUrl?`<a class="btn mini" href="${fileDataUrl}" download="${encodeURIComponent(item.name)}" onclick="event.stopPropagation()">${explorerText('download')}</a>`:''}<button type="button" class="btn mini alt" onclick="event.stopPropagation();deleteWorkspaceItem('${item.id}')">${tr('deleteFile')}</button></div></div>`;
  }).join(''):`<div class="explorerEmptyState"><div class="explorerEmptyIcon">📂</div><b>${q?explorerText('noResults'):explorerText('emptyTitle')}</b><small>${q?'':explorerText('emptySub')}</small>${q?`<button class="btn mini alt" type="button" onclick="clearWorkspaceFileSearch()">${tr('clearSearch')}</button>`:`<div class="explorerEmptyActions"><button class="btn mini alt" type="button" onclick="focusWorkspaceFolderName()">＋ ${explorerText('createFolder')}</button><button class="btn mini" type="button" onclick="triggerWorkspaceUpload()">⬆ ${explorerText('uploadFiles')}</button></div>`}</div>`;
  const summarySide=taskWorkspaceSummarySideHTML(task);
  const itemsSection=taskItemsHTML(task)?`<div class="cargoItemsPanel">${taskItemsHTML(task)}</div>`:'';
  const topRowClass=isLogisticsUser()?' cargoHalfLogistics':'';
  const topRowStyle=isLogisticsUser()?'':(summarySide?'':'style="grid-template-columns:minmax(0,1fr)"');
  const latestSection=summarySide||itemsSection?`<div class="cargoUpdateTopRow${topRowClass}" ${topRowStyle}><div class="cargoProgressPanel"><div class="cargoProgressSummary"><div class="cargoUpdateCard"><div class="cargoUpdateCardHead"><b>${tr('currentCargoStage')}</b>${canViewProjectUpdates(task)?`<button class="btn mini alt" type="button" onclick="openCargoUpdatesModal()">${tr('viewAllUpdates')}</button>`:''}</div><small>${tr(taskCargoStageKey(taskCargoStatus(task)))}<br>${tr('cargoUpdatedAt')}: ${escapeHtml(task.cargoUpdatedAt||task.createdAt||'')}</small></div>${itemsSection}</div></div>${summarySide||''}</div>`:'';
  return `<div class="taskSummaryBar"><div class="card"><div class="workspaceHeaderRow"><div class="workspaceSummaryMain"><div class="panelTitle"><h3>${task.projectId} · ${task.title}</h3><p>${tr('projectWorkspace')}</p></div><div class="taskMeta"><span>${tr('taskDeadline')}: ${task.deadline}</span><span>${tr('assignedOffice')}: ${escapeHtml(displayOfficeList(task.assignedOffice||task.targetOffices||'-'))}</span><span>${tr('createdBy')}: ${task.createdBy}</span><span>${tr('projectScope')}: ${workTypeLabel(task)}</span></div></div><div class="workspaceSummaryActions"><button class="btn mini alt" onclick="openTaskKeyInfoModal()">${tr('keyInformation')}</button><button class="btn mini alt" onclick="openParticipantsModal()">${tr('viewParticipants')}</button><button class="btn mini" onclick="backToTasksPage()">${tr('backToTasks')}</button></div></div>${canViewProjectStageTracker(task)?taskCargoTrackerHTML(task):''}${canViewProjectProgress(task)?taskProgressHTML(task):''}<div class="cargoUpdateLayout">${latestSection||''}<div class="cargoWorkspaceBlock">${task.details?`<div class="cargoUpdateCard"><b>${tr('taskDetails')}</b><small>${escapeHtml(task.details)}</small></div>`:''}</div></div></div><div class="workspaceGrid"><div class="card chatShell"><div class="chatTopBar"><div class="panelTitle"><h3>${tr('taskCommunication')}</h3><p>${tr('sharedVisible')}</p></div><div id="taskSearchWrap" class="chatSearchMini"><span class="searchMiniIcon">🔎</span><input id="taskSearchInput" placeholder="${tr('searchWorkspacePh')}" aria-label="${tr('search')}"></div></div><div id="chatMessagesBox" class="chatMessages">${workspace.messages.length?workspace.messages.map((msg,idx)=>`<div class="chatMessageRow searchableTaskMessage ${msg.sender===me.u?'mine':''}" data-search="${escapeHtml(`${msg.sender} ${msg.text||''} ${chatUserMeta(msg.sender)}`)}"><div class="chatMessageAvatar">${escapeHtml(String(msg.sender||'?').slice(0,1).toUpperCase())}</div><div class="chatMessageBubble"><b>${escapeHtml(msg.sender||'')}</b><span class="chatUserMeta">${escapeHtml(chatUserMeta(msg.sender))}</span><div>${escapeHtml(msg.text||'').split('\n').join('<br>')}</div><small>${escapeHtml(msg.time||'')}</small></div></div>`).join(''):`<div class="globalChatEmpty">${tr('noMessages')}</div>`}</div><form id="taskMessageForm" class="chatInputBar"><textarea id="taskMessageInput" placeholder="${tr('messagePlaceholder')}" required></textarea><button class="btn" type="submit">${tr('sendMessage')}</button></form></div><div class="card explorerShell explorerSimple"><div class="explorerSimpleHeader"><div class="panelTitle"><h3>${tr('fileExplorer')}</h3><p>${tr('sharedDrive')}</p></div><div class="explorerPrimaryActions"><button class="btn mini alt" type="button" onclick="focusWorkspaceFolderName()">＋ ${explorerText('createFolder')}</button><input id="workspaceFileInput" class="hiddenFileInput" type="file" multiple><button class="btn mini" type="button" onclick="triggerWorkspaceUpload()">⬆ ${explorerText('uploadFiles')}</button></div></div>${workspaceNewFolderOpen?`<div class="explorerNewFolderBar"><span>📁</span><input id="workspaceFolderName" placeholder="${tr('folderNamePh')}" onkeydown="if(event.key==='Enter'){event.preventDefault();document.querySelector('#createFolderBtn')?.click()}"><button id="createFolderBtn" class="btn mini" type="button">${explorerText('createFolder')}</button><button class="btn mini alt" type="button" onclick="closeWorkspaceNewFolder()">${explorerText('cancel')}</button></div>`:''}<div class="explorerLocationBar"><div class="explorerNavGroup"><button class="explorerIconBtn" type="button" title="${tr('homeFolder')}" onclick="openWorkspaceFolder('root')">⌂</button><button class="explorerIconBtn" type="button" title="${tr('goBack')}" onclick="workspaceGoBack()" ${workspaceNavIndex<=0?'disabled':''}>←</button><button class="explorerIconBtn" type="button" title="${tr('goUp')}" onclick="workspaceGoUp()" ${currentWorkspaceFolderId==='root'?'disabled':''}>↑</button></div><div class="breadcrumb explorerSimpleBreadcrumb">${breadcrumbs}</div></div><div class="explorerSearchRow"><div class="explorerSearchField"><span class="searchMiniIcon">🔎</span><input id="workspaceFileSearchInput" value="${escapeHtml(workspaceFileSearch)}" placeholder="${explorerText('searchAll')}" oninput="setWorkspaceFileSearch(this.value)">${workspaceFileSearch?`<button class="explorerSearchClear" type="button" title="${tr('clearSearch')}" onclick="clearWorkspaceFileSearch()">×</button>`:''}</div><select id="workspaceSortSelect" class="explorerSortSelect" onchange="setWorkspaceSortMode(this.value)"><option value="name" ${workspaceSortMode==='name'?'selected':''}>${tr('sortName')}</option><option value="newest" ${workspaceSortMode==='newest'?'selected':''}>${tr('sortNewest')}</option><option value="type" ${workspaceSortMode==='type'?'selected':''}>${tr('sortType')}</option></select></div><div class="explorerSimpleBody"><aside class="explorerSidebar"><div class="explorerSidebarTitle">${explorerText('folderList')}</div><div class="treeNode explorerRootNode ${currentWorkspaceFolderId==='root'?'active':''}" onclick="openWorkspaceFolder('root')" ondragover="event.preventDefault()" ondrop="dropWorkspaceItem(event,'root')"><span class="treeToggle treeToggleBlank"></span><span class="treeFolderIcon">📂</span><span class="treeLabel">${explorerText('projectFiles')}</span><span class="treeItemCount">${workspace.files.filter(item=>(item.parentId||'root')==='root').length}</span></div><div class="explorerProjectName">${escapeHtml(workspaceRootLabel())}</div><div class="explorerTreeSimple">${renderFolderTree(workspace)}</div></aside><section class="explorerMainPane"><div class="explorerPaneHeader"><div class="explorerPaneTitle"><b>${q?tr('searchResults'):escapeHtml(cl37FolderLabel(currentFolder.name))}</b><small>${q?explorerText('searchAll'):escapeHtml(trail.map(part=>cl37FolderLabel(part.name)).join(' / '))}</small></div><span class="fileCountBadge">${visibleItems.length}</span></div><div class="explorerListHeader"><span>${explorerText('filesAndFolders')}</span><span></span></div><div class="explorerDropZone" ondragover="workspaceDragOver(event)" ondragleave="workspaceDragLeave(event)" ondrop="workspaceDropZoneDrop(event)"><div class="explorerDropOverlay">📥<br>${explorerText('dragHint')}</div><div class="fileTable explorerSimpleList">${filesHtml}</div></div><div class="explorerKeyboardHint">${explorerText('dragHint')}</div></section></div></div></div></div>`
}
function openTaskWorkspace(taskId){currentTaskRoomId=taskId;currentWorkspaceFolderId='root';currentTaskSearch='';workspaceFileSearch='';workspaceSortMode='name';workspaceNavHistory=['root'];workspaceNavIndex=0;workspaceNewFolderOpen=false;page='taskRoom';persistViewState();renderAdmin('taskRoom')}
function backToTasksPage(){currentTaskRoomId=null;currentWorkspaceFolderId='root';currentTaskSearch='';workspaceFileSearch='';workspaceNavHistory=['root'];workspaceNavIndex=0;workspaceNewFolderOpen=false;dashboardStageFilter='';ongoingTaskFilter='all';page='ongoing';persistViewState();renderAdmin('ongoing')}
function salesStatsHTML(){
  const ongoing=salesRelevantTasks(false).length,completed=salesRelevantTasks(true).length,dueThisMonth=salesDueThisMonthCount();
  return `<div class="grid"><div class="card stat"><b>${ongoing}</b><span>${tr('ongoingTasks')}</span></div><div class="card stat"><b>${completed}</b><span>${tr('completedTasks')}</span></div><div class="card stat"><b>${dueThisMonth}</b><span>${tr('dueThisMonth')}</span></div></div>`
}
function managerStatsHTML(){
  const ongoing=salesRelevantTasks(false).length,completed=salesRelevantTasks(true).length;
  return `<div class="grid"><div class="card stat"><b>${ongoing}</b><span>${tr('ongoingTasks')}</span></div><div class="card stat"><b>${completed}</b><span>${tr('completedTasks')}</span></div><div class="card stat"><b>${calendarEvents().length}</b><span>${tr('calendar')}</span></div></div>`
}

function orgHTML(){
  const rank={Manager:1,Supervisor:2,Worker:3};
  const rankName=p=>p==='Manager'?tr('manager'):p==='Supervisor'?tr('supervisor'):tr('worker');
  const deptIcon=d=>({
    'HR':'👥',
    'General Manager':'🧭',
    'Sales':'📈',
    'Procurement':'🛒',
    'Quality Assurance':'✅',
    'Manufacturing':'🏭',
    'Logistics':'🚚'
  }[d]||'👤');

  if(!isFullAccessUser() && !isHRUser()){
    const office=me?.office||orgOffice;
    const dept=me?.dept||'';
    const sameDeptUsers=users
      .filter(u=>u.dept===dept && officeBase(u.office)===officeBase(office))
      .sort((a,b)=>(rank[a.position||'Worker']||3)-(rank[b.position||'Worker']||3) || a.u.localeCompare(b.u));

    const grouped=['Manager','Supervisor','Worker'].map(p=>{
      const members=sameDeptUsers.filter(u=>(u.position||'Worker')===p);
      return members.length
        ? `<small><b>${rankName(p)}</b><br>${members.map(u=>`${escapeHtml(u.u)} · ${escapeHtml(displayOffice(u.office))}`).join('<br>')}</small>`
        : '';
    }).join('') || `<small>${tr('noData')}</small>`;

    return `<div class="orgTree"><div class="orgLevel"><div class="orgNode main"><span>${deptIcon(dept)}</span><b>${escapeHtml(displayDept(dept))}</b><em>${escapeHtml(displayOffice(office))}</em><div class="orgUsers">${grouped}</div></div></div></div>`;
  }

  const office=isFullAccessUser()?orgOffice:(me?.office||orgOffice);
  const isSG=String(office).includes('Singapore');
  const inOffice=u=>isSG?String(u.office).includes('Singapore'):String(u.office).includes('China');
  const list=d=>users.filter(u=>u.dept===d&&inOffice(u));
  const people=d=>{
    let arr=list(d).sort((a,b)=>(rank[a.position||'Worker']||3)-(rank[b.position||'Worker']||3));
    if(!arr.length)return `<small>${tr('noData')}</small>`;
    return ['Manager','Supervisor','Worker'].map(p=>{
      let group=arr.filter(u=>(u.position||'Worker')===p);
      return group.length?`<small><b>${rankName(p)}</b><br>${group.map(u=>`${u.u} · ${u.office}`).join('<br>')}</small>`:'';
    }).join('');
  };
  const node=(d,icon,sub)=>`<div class="orgNode"><span>${icon}</span><b>${displayDept(d)}</b><em>${sub}</em><div class="orgUsers">${people(d)}</div></div>`;
  return `${isFullAccessUser()?`<div class="officeToggle"><button class="${isSG?'active':''}" onclick="setOrgOffice('🇸🇬 Singapore')">${tr('sgOffice')}</button><button class="${!isSG?'active':''}" onclick="setOrgOffice('🇨🇳 China')">${tr('cnOffice')}</button></div>`:''}<div class="orgTree"><div class="orgLevel"><div class="orgNode main"><span>🛡️</span><b>${tr('systemAdmin')}</b><em>${tr('systemFullAccess')}</em><div class="orgUsers"><small>${tr('systemAdmin')} · ${L==='zh'?'全球':'Global'}</small></div></div></div><div class="orgLine"></div><div class="orgLevel"><div class="orgNode hr"><span>👥</span><b>${displayDept('HR')}</b><em>${tr('accountManagement')}</em><div class="orgUsers">${people('HR')}</div></div></div><div class="orgLine"></div><div class="orgLevel departments">${node('General Manager','🧭',tr('taskOverview'))}${node('Sales','📈',tr('projectAllocation'))}${node('Procurement','🛒',tr('procurementManager'))}${node('Manufacturing','🏭',tr('manufacturingManager'))}${node('Quality Assurance','✅',tr('qualityManager'))}${node('Logistics','🚚',tr('uploadDocuments'))}</div></div>`;
}

function configureNav(){
  const canAcc=isFullAccessUser()||isHRUser();
  const canReq=isFullAccessUser()||isSalesUser();
  const canProjectCreate=isSalesUser()||isFullAccessUser();
  const canProjectLists=isSalesUser()||isManagerUser()||isFullAccessUser()||isManufacturingUser()||isLogisticsUser()||isProcurementUser();
  const canManageAssignments=isDepartmentAssignmentManager();
  const canProcurementItems=isProcurementUser();
  $('#calendarBtn').classList.toggle('hide',isClientUser());
  $('#accBtn').classList.toggle('hide',!canAcc);
  $('#reqBtn').classList.toggle('hide',!canReq);
  $('#projectCreateBtn').classList.toggle('hide',!canProjectCreate);
  $('#procurementItemsBtn')?.classList.toggle('hide',!canProcurementItems);
  $('#tasksDropdown').classList.toggle('hide',!canProjectLists);
  $('#manageAssignDropdown')?.classList.toggle('hide',!canManageAssignments);
}
function setActive(id){
  ['dashBtn','projectCreateBtn','tasksMenuBtn','ongoingBtn','completedBtn','manageAssignBtn','accBtn','reqBtn'].forEach(x=>$('#'+x)?.classList.remove('active'));
  const map={dash:'dashBtn',recentActivity:'dashBtn',procurementItems:'procurementItemsBtn',projectCreate:'projectCreateBtn',ongoing:'tasksMenuBtn',completed:'tasksMenuBtn',manageAssign:'manageAssignBtn',taskRoom:'tasksMenuBtn',acc:'accBtn',req:'reqBtn'};
  $('#'+map[id])?.classList.add('active');
  if(id==='ongoing')$('#ongoingBtn')?.classList.add('active');
  if(id==='completed')$('#completedBtn')?.classList.add('active');
}
function currentTitleKey(){
  if(isClientUser())return 'clientDashTitle';
  if(isAdminUser())return 'adminTitle';
  if(isGeneralManagerUser())return 'managerTitle';
  if(isHRUser())return 'hrTitle';
  if(isSalesUser())return 'salesTitle';
  if(isProcurementUser())return 'procurementTitle';
  if(isQualityUser())return 'qualityTitle';
  if(isManufacturingUser())return 'manufacturingTitle';
  if(isLogisticsUser())return 'logisticsTitle';
  if(isManagerUser())return 'managerTitle';
  return 'dashboard';
}
function currentSubKey(){
  if(isClientUser())return 'clientDashSub';
  if(isAdminUser())return 'adminSub';
  if(isGeneralManagerUser())return 'adminSub';
  if(isHRUser())return 'hrSub';
  if(isSalesUser())return 'salesSub';
  if(isProcurementUser())return 'procurementSub';
  if(isQualityUser())return 'qualitySub';
  if(isManufacturingUser())return 'manufacturingSub';
  if(isLogisticsUser())return 'logisticsSub';
  if(isManagerUser())return 'managerSub';
  return 'dashboard';
}
function normalizePage(p){
  if(isClientUser())return p==='taskRoom'?'taskRoom':'dash';
  const allowed=['dash'];
  // The recent project/shipment activity page is not relevant for HR accounts.
  if(!isClientUser()&&!isHRUser())allowed.push('recentActivity');
  if(isFullAccessUser()||isHRUser())allowed.push('acc');
  if(isFullAccessUser())allowed.push('req','projectCreate','ongoing','completed','taskRoom','procurementItems');
  else {
    if(isSalesUser())allowed.push('req','projectCreate','ongoing','completed','taskRoom','bindClient');
    if(isManagerUser())allowed.push('ongoing','completed','taskRoom');
    if(isManufacturingUser())allowed.push('ongoing','completed','taskRoom');
    if(isLogisticsUser())allowed.push('ongoing','completed','taskRoom');
    if(isProcurementUser())allowed.push('procurementItems','ongoing','completed','taskRoom');
    if(isDepartmentAssignmentManager())allowed.push('manageAssign');
  }
  if(isAdminUser()&&!allowed.includes('bindClient'))allowed.push('bindClient');
  return allowed.includes(p)?p:'dash';
}
function refreshRoleLabel(){
  const userName=me?.u||'User';
  if(isClientUser()){
    $('#roleLabel').textContent=`${tr('welcomeBack')} ${userName} · ${L==='zh'?'客户':'Client'}`;
    return;
  }
  const userDept=displayDept(me?.dept||me?.role||'Admin');
  const userRank=displayPosition(me?.position||'Manager');
  const userOffice=displayOffice(me?.office||'Global');
  $('#roleLabel').textContent=`${tr('welcomeBack')} ${userName} · ${userDept} · ${userRank} · ${userOffice}`;
}
function openDashboard(targetPage='dash'){
  $('#loginPage').classList.add('hide');
  $('#systemPage').classList.remove('hide');
  // Synchronise after showing the authenticated screen (also works after tab duplication).
  syncCargoLinkTabTitle();
  window.scrollTo({top:0,left:0,behavior:'auto'});
  refreshRoleLabel();
  if(!isFullAccessUser()&&me?.office)orgOffice=me.office;
  configureNav();
  updateNotificationBadge();
  renderAdmin(targetPage);
  animateViewMount();
}
function animateViewMount(){
  const selectors=['#content > .dashboardOverview','#content > #calendarCard','#content > .card','#content .dashboardStatCard','#content .dashboardPanel','#content .projectCardLite','#content .taskBoardCard','#content .assignmentBoardCard','#content .cargoUpdateCard','#content .workUpdateCard','#content .orgNode','.modal.show .modalCard'];
  const nodes=[...new Set(selectors.flatMap(selector=>[...document.querySelectorAll(selector)]))].filter(node=>node&&getComputedStyle(node).display!=='none');
  nodes.forEach(node=>{node.classList.remove('mount-animate','done');node.style.removeProperty('--enter-delay');});
  requestAnimationFrame(()=>{
    nodes.forEach((node,index)=>{
      node.style.setProperty('--enter-delay',`${Math.min(index*18,180)}ms`);
      node.classList.add('mount-animate');
      window.setTimeout(()=>{
        node.classList.add('done');
        node.classList.remove('mount-animate');
        node.style.removeProperty('--enter-delay');
      },Math.min(index*18,180)+420);
    });
  });
}
function refreshLiveUI(){
  updateNotificationBadge();
  const globalChatOpen=$('#globalChatModal')?.classList.contains('show');
  const notificationsOpen=$('#notificationsModal')?.classList.contains('show');
  const calendarOpen=$('#calendarModal')?.classList.contains('show');
  if(me&&$('#systemPage')&&!$('#systemPage').classList.contains('hide')){
    refreshRoleLabel();
    renderAdmin(page||'dash');
    if(globalChatOpen)renderGlobalChat();
    if(calendarOpen)$('#calendarModalBody').innerHTML=calendarHTML();
    if(notificationsOpen)$('#notificationsBody').innerHTML=notificationsHTML();
    return;
  }
  if(calendarOpen)$('#calendarModalBody').innerHTML=calendarHTML();
  if(notificationsOpen)$('#notificationsBody').innerHTML=notificationsHTML();
  if(globalChatOpen)renderGlobalChat();
}
function renderAdmin(p,options={}){
  if(!options.skipDraftCapture)captureSalesFormDraft();
  const nextPage=normalizePage(p);
  const previousPage=page;
  const preserveScroll=options.preserveScroll ?? (nextPage===previousPage);
  const shouldAnimate=options.animate ?? !preserveScroll;
  const contentEl=$('#content');
  const previousContentScroll=contentEl?contentEl.scrollTop:0;
  const previousWindowScroll=window.pageYOffset||document.documentElement.scrollTop||document.body.scrollTop||0;
  page=nextPage;
  setActive(page);
  $('#adminTitle').textContent=tr(currentTitleKey());
  $('#adminSub').textContent=tr(currentSubKey());
  $('#calendarSub').textContent=tr(currentSubKey());
  updateTopActions();
  updateNotificationBadge();
  const c=$('#content');
  if(page==='dash'){
    if(isClientUser())c.innerHTML=clientDashboardHTML();
    else if(isHRUser()){
      // HR does not handle operational projects or tasks: show only its calendar and organisation chart.
      c.innerHTML=`<div class="hrDashboardOnly"><div id="calendarCard" class="card">${calendarHTML()}</div><div class="card"><div class="panelTitle"><h3>${tr('orgChart')}</h3><p>${escapeHtml(displayOffice(me?.office||orgOffice))}</p></div>${orgHTML()}</div></div>`;
    }
    else{
      const dashOrgSub=isFullAccessUser()?tr('adminSub'):(me?.office||tr(currentSubKey()));
      c.innerHTML=`${dashboardOverviewHTML()}<div id="calendarCard" class="card">${calendarHTML()}</div><div class="card"><div class="panelTitle"><h3>${tr('orgChart')}</h3><p>${dashOrgSub}</p></div>${orgHTML()}</div>`;
    }
  }
  if(page==='recentActivity')c.innerHTML=recentActivityPageHTML();
  if(page==='projectCreate')c.innerHTML=salesTaskCreatorHTML();
  if(page==='procurementItems')c.innerHTML=procurementItemsHTML();
  if(page==='taskRoom')c.innerHTML=taskWorkspaceHTML();
  if(page==='ongoing'){
    if(isSalesUser()||isManagerUser()||isFullAccessUser()||isManufacturingUser()||isLogisticsUser()||isProcurementUser())c.innerHTML=projectTaskListHTML(false);
  }
  if(page==='completed'){
    if(isSalesUser()||isManagerUser()||isFullAccessUser()||isManufacturingUser()||isLogisticsUser()||isProcurementUser())c.innerHTML=projectTaskListHTML(true);
  }
  if(page==='manageAssign')c.innerHTML=manageAssignmentsHTML();
  if(page==='bindClient')c.innerHTML=bindClientManagementHTML();
  if(page==='acc'){
    const accountOfficeInitial=isHRUser()?(officeBase(me?.office)==='CN'?'China':'Singapore'):(editIndex!==null&&officeBase(users[editIndex]?.office)==='CN'?'China':'Singapore');
    c.innerHTML=`<div class="card"><div class="panelTitle"><h3 id="accTitle">${editIndex===null?tr('createStaff'):tr('editStaff')}</h3></div><form id="accForm" class="grid"><div class="group"><label>${tr('newUser')}</label><input name="u" required></div><div class="group"><label>${tr('newPass')}</label><input name="p" type="password" autocomplete="new-password" minlength="8" maxlength="128" required placeholder="${L==='zh'?'至少 8 个字符':'At least 8 characters'}"></div><div class="group"><label>${tr('office')}</label><input type="hidden" name="o" value="${accountOfficeInitial}"><div class="accountOfficeSegment" role="radiogroup" aria-label="${tr('office')}"><button type="button" class="accountOfficeChoice ${accountOfficeInitial==='Singapore'?'active':''}" data-office="Singapore" aria-pressed="${accountOfficeInitial==='Singapore'}" onclick="setAccountOfficeChoice('Singapore')" ${isHRUser()&&accountOfficeInitial!=='Singapore'?'disabled':''}>🇸🇬 ${tr('sgOffice')}</button><button type="button" class="accountOfficeChoice ${accountOfficeInitial==='China'?'active':''}" data-office="China" aria-pressed="${accountOfficeInitial==='China'}" onclick="setAccountOfficeChoice('China')" ${isHRUser()&&accountOfficeInitial!=='China'?'disabled':''}>🇨🇳 ${tr('cnOffice')}</button></div></div><div class="group"><label>${tr('dept')}</label><select name="d">${(isAdminUser()?depts:depts.filter(d=>d!=='Admin')).map(d=>`<option value="${d}">${displayDept(d)}</option>`).join('')}</select></div><div class="group"><label>${tr('position')}</label><select name="pos"><option value="Manager">${tr('manager')}</option><option value="Supervisor">${tr('supervisor')}</option><option value="Worker">${tr('worker')}</option></select></div><button id="accSubmit" class="btn">${editIndex===null?tr('create'):tr('saveChanges')}</button>${editIndex!==null?`<button type="button" class="btn alt" onclick="cancelEdit()">${tr('cancelEdit')}</button>`:''}</form><div id="accMsg" class="msg"></div></div><div class="card"><div class="field" style="margin-bottom:14px"><span class="icon">🔍</span><input id="accountSearch" data-p="accountSearchPh" placeholder="${tr('accountSearchPh')}"></div><div id="accountList"></div></div>`;
    const form=$('#accForm');
    function lockPosition(){let fixed=form.d.value==='HR'||form.d.value==='General Manager';form.pos.disabled=fixed;if(fixed)form.pos.value='Manager'}
    if(editIndex!==null){const u=users[editIndex];if(u?.dept==='Admin'&&!isAdminUser()){editIndex=null;showRequirementToast(tr('adminAccountRestricted'));renderAdmin('acc');return;}form.u.value=u.u;form.u.readOnly=true;form.p.value='';form.p.required=false;form.p.placeholder=L==='zh'?'留空保留原密码':'Leave blank to keep the current password';setAccountOfficeChoice(officeBase(u.office)==='CN'?'China':'Singapore');form.d.value=u.dept;form.pos.value=u.position||'Worker'}
    lockPosition();form.d.onchange=lockPosition;
    form.onsubmit=event=>CargoCloud.staffSubmit(event);
    renderAccountList();$('#accountSearch').oninput=renderAccountList;
  }
  if(page==='req')c.innerHTML=`<div class="card"><div class="panelTitle"><h3>${tr('requests')}</h3></div>${reqs.map(r=>`<div class="row"><span><b>${r.company}</b><br><span class="muted">${r.email} · ${r.project} · ${r.u}</span></span><span><button class="btn mini" onclick="approve('${r.u}')">${tr('approve')}</button> <button class="btn mini alt" onclick="rejectReq('${r.u}')">${tr('reject')}</button></span></div>`).join('')||tr('noData')}</div>`;
  bindManufacturingTaskForm();
  bindSalesTaskForm();
  bindTaskWorkspaceForms();
  applyDateMinimums(c);
  syncTaskWorkspaceUI();
  syncFileExplorerUI();
  if(page==='bindClient')syncBindClientPageSearchUI();
  if(page==='manageAssign')syncManageAssignmentsSearchUI();
  if(page==='ongoing'){syncProjectTaskSearchUI(false);const filter=$('#ongoingTaskFilterSelect');if(filter&&[...filter.options].some(option=>option.value===ongoingTaskFilter))filter.value=ongoingTaskFilter;}
  if(page==='completed')syncProjectTaskSearchUI(true);
  persistViewState();
  if(shouldAnimate)animateViewMount();
  if(preserveScroll){
    if(contentEl)contentEl.scrollTop=previousContentScroll;
    window.scrollTo({top:previousWindowScroll,left:0,behavior:'auto'});
  }else{
    if(contentEl)contentEl.scrollTop=0;
    window.scrollTo({top:0,left:0,behavior:'auto'});
  }
}

function setAccountOfficeChoice(value){
  const form=$('#accForm');
  if(!form)return;
  const normalized=officeBase(value)==='CN'?'China':'Singapore';
  if(isHRUser()&&officeBase(me?.office)!==officeBase(normalized))return;
  const hidden=form.querySelector('input[name="o"]');
  if(hidden)hidden.value=normalized;
  form.querySelectorAll('.accountOfficeChoice').forEach(btn=>{
    const active=officeBase(btn.dataset.office)===officeBase(normalized);
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-pressed',active?'true':'false');
  });
}

function renderAccountList(){
  const q=($('#accountSearch')?.value||'').toLowerCase();
  const filtered=users.map((u,i)=>({...u,i})).filter(u=>(isAdminUser()||u.dept!=='Admin')&&(!isHRUser()||sameOffice(u))&&`${u.u} ${u.office} ${u.dept} ${u.role} ${u.position||''}`.toLowerCase().includes(q));
  $('#accountList').innerHTML=filtered.map(u=>`<div class="row"><span><b>${u.u}</b><br><span class="muted">${displayOffice(u.office)} · ${displayDept(u.dept)}</span><br><span class="pos">${displayPosition(u.position)}</span></span><span><span class="role">${displayDept(u.role)}</span> <button class="btn mini" onclick="editAccount(${u.i})">${tr('edit')}</button> <button class="btn mini" onclick="openResetPassword(${u.i})">${tr('resetPassword')}</button> <button class="btn mini alt" onclick="askDelete(${u.i})">${tr('delete')}</button></span></div>`).join('')||tr('noData')
}

function bindManufacturingTaskForm(){
  const form=$('#manufacturingTaskForm');
  if(!form)return;
  form.onsubmit=e=>{e.preventDefault()}
}
function markManufacturingTaskCompleted(id){const task=manufacturingTasks.find(t=>t.id===id&&t.assignedTo===me.u);if(!task)return;task.status='Completed';save();renderAdmin(page)}
function deleteManufacturingTask(id){if(!isManufacturingManager())return;openConfirm(tr('confirmDeleteTask'),()=>{manufacturingTasks=manufacturingTasks.filter(t=>t.id!==id);save();renderAdmin(page)})}

function renderSalesManagerPicker(){
  const picker=$('#salesManagerPicker');
  if(!picker)return;
  const editTask=salesProjectTasks.find(t=>t.id===salesEditId);
  const officesSelected=selectedSalesOffices();
  const groupKey=editTask?(editTask.groupId||editTask.id):'';
  const selectedManagers=editTask?[...new Set(salesProjectTasks.filter(task=>(task.groupId||task.id)===groupKey).map(task=>task.assignedTo).filter(Boolean))]:(salesFormDraft?.selectedManagers||[]);
  const managers=salesAssignableManagers(officesSelected);
  picker.innerHTML=officesSelected.length
    ? managers.length
      ? managers.map(u=>`<label class="managerOption"><input type="checkbox" value="${u.u}" ${selectedManagers.includes(u.u)?'checked':''} onchange="captureSalesFormDraft()"><span><b>${u.u}</b><small>${departmentManagerLabel(u)}</small></span></label>`).join('')
      : `<p class="muted">${tr('noManagersAvailable')}</p>`
    : `<p class="muted">${tr('selectTargetOffice')}</p>`;
}
function renderSalesClientPicker(){
  const picker=$('#salesClientPicker');
  if(!picker)return;
  const editTask=salesProjectTasks.find(t=>t.id===salesEditId);
  const current=editTask?.clientAccount||salesFormDraft?.clientAccount||'';
  const clients=linkableClientAccounts();
  picker.innerHTML=`<label class="managerOption"><input type="radio" name="salesClientAccountRadio" value="" ${!current?'checked':''} onchange="captureSalesFormDraft()"><span><b>${tr('noClientAccount')}</b><small>${tr('clientAccountLink')}</small></span></label>${clients.length?clients.map(c=>`<label class="managerOption"><input type="radio" name="salesClientAccountRadio" value="${c.u}" ${current===c.u?'checked':''} onchange="captureSalesFormDraft()"><span><b>${escapeHtml(c.u)}</b><small>${escapeHtml(c.project||c.client||'Client')}</small></span></label>`).join(''):`<p class="muted">${tr('noApprovedClients')}</p>`}`;
}
function bindSalesTaskForm(){
  const form=$('#salesTaskForm');
  if(!form)return;
  const editTask=salesProjectTasks.find(t=>t.id===salesEditId);
  $$('.targetOfficeCheck').forEach(el=>{
    el.onchange=()=>{captureSalesFormDraft();renderSalesManagerPicker();captureSalesFormDraft();};
  });
  renderSalesManagerPicker();
  renderSalesClientPicker();
  const salesFileInput=$('#salesTaskFiles');
  const salesPickedFileName=$('#salesPickedFileName');
  const salesProjectIdInput=$('#salesProjectId');
  const salesFolderCreateBtn=$('#salesFolderCreateBtn');
  const salesFileUploadBtn=$('#salesFileUploadBtn');
  if(salesProjectIdInput)salesProjectIdInput.oninput=()=>renderSalesUploadList();
  if(salesFileInput)salesFileInput.onchange=()=>{if(salesPickedFileName)salesPickedFileName.textContent=salesFileInput.files?.[0]?.name||'No file selected';};
  if(salesFolderCreateBtn)salesFolderCreateBtn.onclick=()=>{const name=$('#salesFolderName').value.trim();if(!name)return;salesPendingUploads.push({id:`PENDING-FOLDER-${Date.now()}`,name,itemType:'folder',kind:'Folder'});$('#salesFolderName').value='';renderSalesUploadList();};
  if(salesFileUploadBtn)salesFileUploadBtn.onclick=async ()=>{const file=salesFileInput?.files?.[0];if(!file)return;salesPendingUploads.push({id:`PENDING-FILE-${Date.now()}`,name:file.name,itemType:'file',kind:file.type||'File',dataUrl:await readFileAsDataUrl(file)});if(salesPickedFileName)salesPickedFileName.textContent='No file selected';salesFileInput.value='';renderSalesUploadList();};
  renderSalesUploadList();
  form.addEventListener('input',captureSalesFormDraft);
  form.addEventListener('change',captureSalesFormDraft);
  captureSalesFormDraft();
  form.onsubmit=async e=>{
    e.preventDefault();
    const projectId=$('#salesProjectId').value.trim();
    const title=$('#salesTaskTitle').value.trim();
    const destinationCountry=$('#salesDestinationCountry')?.value.trim()||'';
    const deadline=$('#salesTaskDeadline').value;
    const details=$('#salesTaskDetails').value.trim();
    const items=collectSalesItems();
    const targetOffices=selectedSalesOffices();
    const selectedManagers=[...$$('#salesManagerPicker input[type="checkbox"]:checked')].map(el=>el.value);
    const clientAccount=$('input[name="salesClientAccountRadio"]:checked')?.value||'';
    if(!projectId||!title||!destinationCountry||!deadline){
      const msg=L==='zh'?'请填写所有必填项目资料后再创建项目。':'Please complete all required project fields before creating the project.';
      showMsg($('#salesTaskMsg'),msg);
      showRequirementToast(msg);
      return;
    }
    if(!items.length){const msg=tr('itemsRequired');showMsg($('#salesTaskMsg'),msg);showRequirementToast(msg);return;}
    if(!targetOffices.length){const msg=tr('selectTargetOffice');showMsg($('#salesTaskMsg'),msg);showRequirementToast(msg);return;}
    if(!selectedManagers.length){const msg=tr('selectAtLeastOneManager');showMsg($('#salesTaskMsg'),msg);showRequirementToast(msg);return;}

    if(editTask){
      const groupKey=editTask.groupId||editTask.id;
      const existingGroup=salesProjectTasks.filter(task=>(task.groupId||task.id)===groupKey);
      const existingByManager=new Map(existingGroup.map(task=>[task.assignedTo,task]));
      const nextEntries=selectedManagers.map(managerName=>{
        const manager=users.find(user=>user.u===managerName);
        if(!manager)return null;
        const existing=existingByManager.get(managerName);
        return {
          ...(existing||{}),
          id:existing?.id||`SPT-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
          groupId:groupKey,
          projectId,
          title,
          destinationCountry,
          deadline,
          details,
          items:items.map(item=>({...item})),
          createdBy:existing?.createdBy||editTask.createdBy||me.u,
          createdAt:existing?.createdAt||editTask.createdAt||nowStamp(),
          assignedTo:manager.u,
          assignedDept:manager.dept,
          assignedOffice:manager.office,
          targetOffices:[...targetOffices],
          clientAccount:clientAccount||'',
          status:existing?.status||editTask.status||'Ongoing',
          projectConfirmed:!!(existing?.projectConfirmed||editTask.projectConfirmed),
          cargoStatus:existing?.cargoStatus||editTask.cargoStatus||'Inquiry',
          cargoUpdatedAt:existing?.cargoUpdatedAt||editTask.cargoUpdatedAt||nowStamp(),
          scope:targetOffices.length>1?'intercompany':'local',
          clientCompanyName:existing?.clientCompanyName||editTask.clientCompanyName||'',
          clientDisplayName:existing?.clientDisplayName||editTask.clientDisplayName||''
        };
      }).filter(Boolean);
      salesProjectTasks=salesProjectTasks.filter(task=>(task.groupId||task.id)!==groupKey);
      salesProjectTasks.push(...nextEntries);
      await saveSalesPendingUploads(groupKey);
      save();
      showMsg($('#salesTaskMsg'),tr('updated'));
      salesEditId=null;
      clearSalesFormDraft();
      setTimeout(()=>renderAdmin('ongoing'),350);
      return;
    }

    const groupId=`SPT-GRP-${Date.now()}`;
    const pendingUploadsBackup=salesPendingUploads.map(item=>({...item}));
    const hadWorkspace=Object.prototype.hasOwnProperty.call(taskWorkspaces,groupId);
    const workspaceBackup=hadWorkspace?JSON.parse(JSON.stringify(taskWorkspaces[groupId])):null;
    selectedManagers.forEach(managerName=>{
      const manager=users.find(u=>u.u===managerName);
      if(!manager)return;
      salesProjectTasks.push({
        id:`SPT-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
        groupId,
        projectId,
        title,
        destinationCountry,
        deadline,
        details,
        items:items.map(item=>({...item})),
        createdBy:me.u,
        createdAt:nowStamp(),
        assignedTo:manager.u,
        assignedDept:manager.dept,
        assignedOffice:manager.office,
        targetOffices:[...targetOffices],
        clientAccount:clientAccount||'',
        status:'Ongoing',
        projectConfirmed:false,
        cargoStatus:'Inquiry',
        cargoUpdatedAt:nowStamp(),
        scope:targetOffices.length>1?'intercompany':'local'
      });
    });
    try{
      await saveSalesPendingUploads(groupId);
      addCargoUpdate(salesProjectTasks.find(t=>(t.groupId||t.id)===groupId),{type:'created'});
      const saveResult=save();
      if(saveResult?.ok===false)throw saveResult.error||new Error('Project save failed');
      const persisted=loadJSON('clSalesProjectTasks',[]);
      const verified=Array.isArray(persisted)&&persisted.some(t=>(t.groupId||t.id)===groupId&&t.projectId===projectId);
      if(!verified)throw new Error('Project save verification failed');
    }catch(error){
      console.error('Project creation failed:',error);
      salesProjectTasks=salesProjectTasks.filter(t=>(t.groupId||t.id)!==groupId);
      salesPendingUploads=pendingUploadsBackup;
      if(hadWorkspace)taskWorkspaces[groupId]=workspaceBackup;else delete taskWorkspaces[groupId];
      try{clStore.setItem('clSalesProjectTasks',JSON.stringify(salesProjectTasks));clStore.setItem('clTaskWorkspaces',JSON.stringify(taskWorkspaces));}catch(_){ }
      const msg=isStorageQuotaError(error)
        ?(L==='zh'?'项目未创建：网络连接不足。请清理旧资料后重试。':'Project was not created because the current workspace is full. Clear old site data or files and try again.')
        :(L==='zh'?'项目未创建。请检查资料后重试。':'Project was not created. Please check the details and try again.');
      showMsg($('#salesTaskMsg'),msg);
      showRequirementToast(msg);
      return;
    }
    // Keep the user on the creation page and prepare a completely fresh form.
    salesEditId=null;
    clearSalesFormDraft();
    renderAdmin('projectCreate',{preserveScroll:false,animate:false,skipDraftCapture:true});
    requestAnimationFrame(()=>{
      const successMsg=L==='zh'?'项目已成功添加。':'Project added successfully.';
      const message=$('#salesTaskMsg');
      if(message)showMsg(message,successMsg);
      showSuccessToast(successMsg);
      const firstField=$('#salesProjectId');
      if(firstField){
        firstField.focus();
        firstField.setSelectionRange?.(0,firstField.value.length);
      }
      const content=$('#content');
      if(content)content.scrollTop=0;
    });
  };
}
function startEditSalesTask(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!canEditSalesTask(task))return;
  salesEditId=taskId;
  renderAdmin('projectCreate');
}
function cancelSalesTaskEdit(){
  salesEditId=null;
  renderAdmin('projectCreate');
}
function deleteSalesProjectTask(taskId){
  const task=salesProjectTasks.find(t=>t.id===taskId);
  if(!task)return;
  const canDelete=((task.status==='Completed'&&canDeleteCompletedSalesTask(task))||canDeleteSalesTask(task));
  if(!canDelete)return;
  openConfirm(tr('confirmDeleteTask'),()=>{
    const groupKey=task.groupId||task.id;
    salesProjectTasks=salesProjectTasks.filter(t=>(t.groupId||t.id)!==groupKey);
    manufacturingTasks=manufacturingTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
    procurementTasks=procurementTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
    logisticsTasks=logisticsTasks.filter(t=>(t.linkedSalesGroupId||t.linkedSalesTaskId)!==groupKey&&t.linkedSalesTaskId!==taskId);
    clearProjectAutoCalendarEntries(groupKey);
    calItems=calItems.filter(item=>item.projectGroupId!==groupKey);
    logisticsMilestoneNotifications=logisticsMilestoneNotifications.filter(alert=>alert.projectGroupId!==groupKey);
    delete taskWorkspaces[groupKey];
    clearTaskRoomDraft(groupKey,'all');
    if(currentTaskRoomId&&salesProjectTasks.every(t=>t.id!==currentTaskRoomId))currentTaskRoomId=null;
    if(currentBindClientTaskId&&salesProjectTasks.every(t=>t.id!==currentBindClientTaskId))currentBindClientTaskId=null;
    if(salesEditId&&salesProjectTasks.every(t=>t.id!==salesEditId))salesEditId=null;
    save();
    if(page==='taskRoom')renderAdmin(isAdminUser()?'ongoing':'dash');
    else renderAdmin(page);
  });
}
function bindTaskWorkspaceForms(){
  const task=currentTaskRoom();
  if(!task)return;
  const workspace=getTaskWorkspace(task.groupId);
  const messageForm=$('#taskMessageForm');
  const folderBtn=$('#createFolderBtn');
  const uploadBtn=$('#uploadWorkspaceFileBtn');
    const fileInput=$('#workspaceFileInput');
  const pickedName=$('#workspacePickedFileName');
  const procurementForm=$('#procurementWorkForm');
  const procurementFileInput=$('#procurementDocumentInput');
  const procurementPickedFileName=$('#procurementPickedFileName');
  const workForm=$('#manufacturingWorkForm');
  const manufacturingReceiptForm=$('#manufacturingReceiptForm');
  const manufacturingPickupConfirmForm=$('#manufacturingPickupConfirmForm');
  const logisticsForm=$('#logisticsWorkForm');
  const logisticsPickupForm=$('#logisticsPickupForm');
  const logisticsTransitConfirmForm=$('#logisticsTransitConfirmForm');
  const finalDeliveryForm=$('#finalDeliveryForm');
  const arrivalBillInput=$('#arrivalBillOfLadingInput');
  const arrivalPickedFileName=$('#arrivalPickedFileName');
  const logisticsFileInput=$('#logisticsShippingOrderInput');
  const logisticsPickedFileName=$('#logisticsPickedFileName');

  if(fileInput){
    fileInput.onclick=armFilePickerSyncPause;
    fileInput.onchange=async ()=>{
      const selected=[...(fileInput.files||[])];
      if(!selected.length)return;
      for(const file of selected){
        workspace.files.push({id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name:file.name,itemType:'file',parentId:currentWorkspaceFolderId,by:me.u,time:nowStamp(),kind:file.type||'File',dataUrl:await readFileAsDataUrl(file),text:''});
      }
      fileInput.value='';
      if(pickedName)pickedName.textContent='';
      save();
      showSuccessToast(`${selected.length} ${explorerText('uploaded')}`);
      renderAdmin('taskRoom',{preserveScroll:true,animate:false});
    };
  }
  if(messageForm){
    messageForm.onsubmit=e=>{
      e.preventDefault();
      const input=$('#taskMessageInput');
      const text=input?.value.trim()||'';
      if(!text)return;
      const active=currentTaskRoom();
      if(!active||active.groupId!==task.groupId)return;
      if(!clCommitChatMessage('project',active.groupId,{id:`MSG-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,sender:me.u,text,time:nowStamp()}))return;
      clFinishChatSend(input,()=>renderAdmin('taskRoom',{preserveScroll:true,animate:false}),'taskMessageInput');
    };
    bindEnterToSend($('#taskMessageInput'),messageForm);
    const input=$('#taskMessageInput');
    if(input&&false){setTimeout(()=>input.focus(),0);}
  }
  if(folderBtn)folderBtn.onclick=()=>{
    const input=$('#workspaceFolderName');
    const name=input?.value.trim()||'';
    if(!name)return;
    workspace.files.push({id:`FOLDER-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name,itemType:'folder',parentId:currentWorkspaceFolderId,by:me.u,time:nowStamp()});
    if(input)input.value='';
    workspaceNewFolderOpen=false;
    save();
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  if(uploadBtn)uploadBtn.onclick=async ()=>{
    const selected=[...(fileInput?.files||[])];
    if(!selected.length)return;
    for(const file of selected){
      workspace.files.push({id:`FILE-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name:file.name,itemType:'file',parentId:currentWorkspaceFolderId,by:me.u,time:nowStamp(),kind:file.type||'File',dataUrl:await readFileAsDataUrl(file),text:''});
    }
    if(fileInput)fileInput.value='';
    if(pickedName)pickedName.textContent='';
    save();
    renderAdmin('taskRoom',{preserveScroll:true,animate:false});
  };
  if(workForm){
    const manufacturingDraft=getTaskRoomDraft(task.groupId||task.id).manufacturing||{};
    const syncManufacturingDraft=()=>{
      getTaskRoomDraft(task.groupId||task.id).manufacturing={
        itemIndex:$('#manufacturingWorkItem')?.value||'0',
        quantityDone:$('#manufacturingWorkQuantityDone')?.value||'',
        tonnageDone:$('#manufacturingWorkTonnageDone')?.value||'',
        eta:$('#manufacturingWorkEta')?.value||''
      };
    };
    if(Object.keys(manufacturingDraft).length){
      $('#manufacturingWorkItem').value=manufacturingDraft.itemIndex||'0';
      $('#manufacturingWorkQuantityDone').value=manufacturingDraft.quantityDone||'';
      $('#manufacturingWorkTonnageDone').value=manufacturingDraft.tonnageDone||'';
      $('#manufacturingWorkEta').value=manufacturingDraft.eta||'';
      syncManufacturingWorkButton();
    }else syncManufacturingWorkSelection();
    $('#manufacturingWorkItem').onchange=()=>{syncManufacturingWorkSelection();syncManufacturingDraft();};
    $('#manufacturingWorkQuantityDone').oninput=()=>{syncManufacturingDraft();syncManufacturingWorkButton();};
    $('#manufacturingWorkTonnageDone').oninput=()=>{syncManufacturingDraft();syncManufacturingWorkButton();};
    $('#manufacturingWorkEta').oninput=()=>{syncManufacturingDraft();syncManufacturingWorkButton();};
    workForm.onsubmit=e=>{
      e.preventDefault();
      updateManufacturingWork(task.id);
    };
  }
  if(manufacturingReceiptForm){
    manufacturingReceiptForm.onsubmit=e=>{
      e.preventDefault();
      confirmProcurementItemsReceived(task.id);
    };
  }
  if(manufacturingPickupConfirmForm){
    manufacturingPickupConfirmForm.onsubmit=e=>{
      e.preventDefault();
      confirmPickupByManufacturing(task.id);
    };
  }
  const draftStore=getTaskRoomDraft(task.groupId||task.id);
  if(procurementForm){
    const syncProcurementDraft=()=>syncProcurementDraftFromForm(task);
    $('#procurementOrderId')&&($('#procurementOrderId').oninput=syncProcurementDraft);
    $('#procurementDeliveryDate')&&($('#procurementDeliveryDate').oninput=syncProcurementDraft);
    bindProcurementItemDraftInputs(task);
    syncProcurementWorkButton();
    const submitProcurement=async e=>{
      e?.preventDefault?.();
      e?.stopPropagation?.();
      await updateProcurementWork(task.id);
    };
    procurementForm.onsubmit=submitProcurement;
    const submitButton=procurementForm.querySelector('button[type="submit"]');
    if(submitButton){
      submitButton.onclick=e=>{
        if(!procurementForm.checkValidity()){
          e.preventDefault();
          procurementForm.reportValidity?.();
          showRequirementToast(L==='zh'?'请先填写所有必填采购资料。':'Complete all required procurement fields before updating.');
        }
      };
    }
  }
  if(procurementFileInput){
    procurementFileInput.onclick=()=>armFilePickerSyncPause(20000);
    procurementFileInput.onchange=async ()=>{
      armFilePickerSyncPause(20000);
      try{
        const file=procurementFileInput.files?.[0]||null;
        if(file){
          const dataUrl=await readFileAsDataUrl(file);
          draftStore.procurement={
            ...draftStore.procurement,
            pendingDocumentName:file.name,
            pendingDocumentDataUrl:dataUrl
          };
        }
        if(procurementPickedFileName)procurementPickedFileName.textContent=draftStore.procurement.pendingDocumentName||currentProcurementUpdate(task).documentName||'';
        syncProcurementWorkButton();
      }catch(error){
        console.error('Procurement document read failed:',error);
        const message=L==='zh'?'无法读取采购文件，请重新选择文件。':'The procurement file could not be read. Please select it again.';
        showMsg($('#procurementWorkMsg'),message);
        showRequirementToast(message);
      }finally{
        releaseFilePickerSyncPause(1500);
      }
    };
  }
  if(logisticsForm){
    const syncLogisticsDraft=()=>{
      draftStore.logistics={
        ...draftStore.logistics,
        vesselName:$('#logisticsVesselName')?.value||'',
        billOfLadingNumber:$('#logisticsBillOfLading')?.value||'',
        proformaEtd:$('#logisticsProformaEtd')?.value||''
      };
    };
    $('#logisticsVesselName')&&( $('#logisticsVesselName').oninput=syncLogisticsDraft );
    $('#logisticsBillOfLading')&&( $('#logisticsBillOfLading').oninput=syncLogisticsDraft );
    $('#logisticsProformaEtd')&&( $('#logisticsProformaEtd').oninput=syncLogisticsDraft );
    syncLogisticsWorkButton();
    logisticsForm.onsubmit=async e=>{
      e.preventDefault();
      await updateLogisticsWork(task.id);
    };
  }
  if(logisticsFileInput){
    logisticsFileInput.onclick=armFilePickerSyncPause;
    logisticsFileInput.onchange=async ()=>{
      const file=logisticsFileInput.files?.[0]||null;
      armFilePickerSyncPause(20000);
      try{
        if(file){
          if(window.CL_VIDEO_DEMO_NO_DOCUMENTS&&file.size>10485760){
            // The file is optional in the video demo. Never load a huge blob
            // just to move the booking to the pickup stage.
            draftStore.logistics={...draftStore.logistics,
              pendingShippingOrderName:'',pendingShippingOrderDataUrl:''};
            logisticsFileInput.value='';
            if(logisticsPickedFileName)logisticsPickedFileName.textContent=
              L==='zh'?'请选择不超过 10 MB 的文件。':'Select a file up to 10 MB.';
          }else{
            const dataUrl=await readFileAsDataUrl(file);
            draftStore.logistics={...draftStore.logistics,
              pendingShippingOrderName:file.name,pendingShippingOrderDataUrl:dataUrl};
            if(logisticsPickedFileName)logisticsPickedFileName.textContent=file.name;
          }
        }
      }catch(error){
        // An unreadable attachment must not prevent an otherwise valid demo booking.
        console.warn('Optional video SO could not be read:',error);
        draftStore.logistics={...draftStore.logistics,
          pendingShippingOrderName:'',pendingShippingOrderDataUrl:''};
        logisticsFileInput.value='';
        if(logisticsPickedFileName)logisticsPickedFileName.textContent=
          L==='zh'?'附件已跳过，可继续下一步。':'Attachment skipped; you can continue.';
      }finally{
        syncLogisticsWorkButton();
        releaseFilePickerSyncPause(1500);
      }
    };
  }
  if(logisticsPickupForm){
    const syncPickupDraft=()=>syncPickupDraftFromForm(task);
    $$('.pickupDriverName,.pickupLicensePlate,.pickupDriverPhone,.pickupContainerNumber,.pickupSealNumber').forEach(input=>{input.oninput=syncPickupDraft;});
    ['#pickupDateInput'].forEach(sel=>{const input=$(sel);if(input){input.oninput=syncPickupDraft;input.onchange=syncPickupDraft;}});
    logisticsPickupForm.onsubmit=e=>{
      e.preventDefault();
      updatePickupWork(task.id);
    };
  }
  if(finalDeliveryForm){
    const syncFinalDeliveryDraft=()=>{
      draftStore.finalDelivery={
        ...draftStore.finalDelivery,
        eta:$('#arrivalEtaInput')?.value||'',
        destinationCountry:$('#arrivalDestinationCountry')?.value||'',
        destinationPort:$('#arrivalDestinationPort')?.value||''
      };
    };
    $('#arrivalEtaInput')&&($('#arrivalEtaInput').oninput=syncFinalDeliveryDraft);
    $('#arrivalDestinationCountry')&&($('#arrivalDestinationCountry').oninput=syncFinalDeliveryDraft);
    $('#arrivalDestinationPort')&&($('#arrivalDestinationPort').oninput=syncFinalDeliveryDraft);
    finalDeliveryForm.onsubmit=e=>{
      e.preventDefault();
      updateFinalDeliveryWork(task.id);
    };
  }
  if(arrivalBillInput){
    arrivalBillInput.onclick=armFilePickerSyncPause;
    arrivalBillInput.onchange=async ()=>{
      const file=arrivalBillInput.files?.[0]||null;
      if(file){
        draftStore.finalDelivery={
          ...draftStore.finalDelivery,
          pendingBillOfLadingName:file.name,
          pendingBillOfLadingDataUrl:await readFileAsDataUrl(file)
        };
      }
      if(arrivalPickedFileName)arrivalPickedFileName.textContent=draftStore.finalDelivery.pendingBillOfLadingName||currentFinalDeliveryUpdate(task).billOfLadingName||'';
    };
  }
  if(logisticsTransitConfirmForm){
    logisticsTransitConfirmForm.onsubmit=e=>{
      e.preventDefault();
      completeTransitToDelivered(task.id);
    };
  }
}
function deleteWorkspaceItem(itemId){
  const task=currentTaskRoom();
  if(!task)return;
  openConfirm(tr('confirmDeleteFile'),()=>{
    const workspace=getTaskWorkspace(task.groupId);
    const removedItems=workspaceSubtreeItems(workspace,itemId);
    const removedShippingOrder=removedItems.some(file=>(file.sourceTag||'')==='logisticsShippingOrder');
    const removedProcurementDocument=removedItems.some(file=>(file.sourceTag||'')==='procurementDocument');
    deleteWorkspaceItemRecursive(workspace,itemId);
    if(removedShippingOrder)clearLogisticsShippingOrderFromProject(task);
    if(removedProcurementDocument)clearProcurementDocumentFromProject(task);
    if(currentWorkspaceFolderId===itemId)currentWorkspaceFolderId='root';
    save();
    renderAdmin('taskRoom');
  });
}
function syncBindClientPageSearchUI(){
  const input=$('#bindClientPageSearchInput');
  const wrap=$('#bindClientPageSearchWrap');
  if(!input||!wrap)return;
  input.value=bindClientPageSearch;
  const syncExpanded=()=>wrap.classList.toggle('expanded',!!input.value.trim()||document.activeElement===input);
  input.oninput=()=>{bindClientPageSearch=input.value||'';renderAdmin('bindClient');};
  input.onfocus=syncExpanded;
  input.onblur=()=>setTimeout(syncExpanded,0);
  wrap.onclick=e=>{if(e.target!==input){wrap.classList.add('expanded');input.focus();}};
  syncExpanded();
}
function syncManageAssignmentsSearchUI(){
  const input=$('#manageAssignmentSearchInput');
  const wrap=$('#manageAssignmentSearchWrap');
  if(!input||!wrap)return;
  input.value=manageAssignmentSearch;
  const syncExpanded=()=>wrap.classList.toggle('expanded',!!input.value.trim()||document.activeElement===input);
  input.oninput=()=>{manageAssignmentSearch=input.value||'';renderAdmin('manageAssign');};
  input.onfocus=syncExpanded;
  input.onblur=()=>setTimeout(syncExpanded,0);
  wrap.onclick=e=>{if(e.target!==input){wrap.classList.add('expanded');input.focus();}};
  syncExpanded();
}
function saveBoundClient(){
  const selected=$('input[name="bindClientRadio"]:checked')?.value||'';
  if(!currentBindClientTaskId){showMsg($('#bindClientMsg'),tr('selectClientAccountError'));return;}
  const task=salesProjectTasks.find(t=>t.id===currentBindClientTaskId);
  if(!task)return;
  const groupKey=task.groupId||task.id;
  salesProjectTasks.forEach(t=>{
    if((t.groupId||t.id)!==groupKey)return;
    t.clientAccount=selected;
  });
  save();
  showMsg($('#bindClientMsg'),tr('clientBindSaved'));
  setTimeout(()=>{
    closeBindClientModal();
    renderAdmin('bindClient');
  },350);
}
function bindBindClientForm(){
  const form=$('#bindClientForm');
  if(!form)return;
  form.onsubmit=e=>{
    e.preventDefault();
    saveBoundClient();
  };
}

function setLang(x){
  L=x;
  clStore.setItem(LANG_STORAGE_KEY,x);
  rebuildRecentActivityLog(true);
  document.documentElement.lang=x==='zh'?'zh-CN':'en';
  $$('[data-k]').forEach(e=>e.textContent=tr(e.dataset.k));
  $$('[data-p]').forEach(e=>e.placeholder=tr(e.dataset.p));
  if($('#lang'))$('#lang').checked=L==='en';
  if($('#adminLang'))$('#adminLang').checked=L==='en';
  $('#staffTab')?.classList.toggle('active',mode==='staff');
  $('#clientTab')?.classList.toggle('active',mode==='client');
  $('#openReq')?.classList.toggle('hide',mode!=='client');
  if($('#title'))$('#title').textContent=tr(mode==='staff'?'staffTitle':'clientTitle');
  if($('#sub'))$('#sub').textContent='';
  if($('#err'))$('#err').style.display='none';
  if($('#systemPage')&&!$('#systemPage').classList.contains('hide')){
    refreshRoleLabel();
    renderAdmin(page);
  }
}
function setMode(m,resetForm=true){
  const modeChanged=mode!==m;
  mode=m;
  $('#staffTab')?.classList.toggle('active',m==='staff');
  $('#clientTab')?.classList.toggle('active',m==='client');
  $('#openReq')?.classList.toggle('hide',m!=='client');
  $('#title').textContent=tr(m==='staff'?'staffTitle':'clientTitle');
  $('#sub').textContent='';
  $('#err').style.display='none';
  if(resetForm&&modeChanged)$('#loginForm')?.reset();
}
function refreshCalendar(){if($('#calendarCard'))$('#calendarCard').innerHTML=calendarHTML();if($('#calendarModal').classList.contains('show'))$('#calendarModalBody').innerHTML=calendarHTML()}
function setCalMonth(m){calDate.setMonth(Number(m));refreshCalendar()}
function setCalYear(y){calDate.setFullYear(Number(y));refreshCalendar()}
function goCalToday(){calDate=new Date();refreshCalendar()}
function openCalendar(){const el=$('#calendarCard');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
function openCalendarPopup(){$('#calendarModalBody').innerHTML=calendarHTML();$('#calendarModal').classList.add('show')}
function closeCalendarPopup(){$('#calendarModal').classList.remove('show')}
function openCalItem(i=null,date=''){calEditIndex=i;$('#dayModal').classList.remove('show');$('#calItemTitle').textContent=i===null?tr('addCalendarItem'):tr('editCalendarItem');$('#calItemForm').reset();if(i!==null){let e=calItems[i];$('#calTitle').value=e.title;$('#calEventDate').value=e.date;$('#calEventTime').value=e.time||'';$('#calLocation').value=e.location||'';$('#calPerson').value=e.person||'';$('#calReminder').value=e.reminder||'';$('#calRemarks').value=e.remarks||'';currentCalendarInvolvedUsers=Array.isArray(e.involvedUsers)?[...e.involvedUsers]:[]}else{currentCalendarInvolvedUsers=[];if(date)$('#calEventDate').value=date}calInvolvedSearch='';renderCalendarInvolvedSummary();applyDateMinimums($('#calItemForm'));$('#calItemModal').classList.add('show')}
function closeCalItem(){$('#calItemModal').classList.remove('show');$('#calInvolvedModal')?.classList.remove('show');calEditIndex=null;calInvolvedSearch='';}
function deleteCalItem(i){openConfirm(tr('confirmDeleteCalendar'),()=>{calItems.splice(i,1);save();refreshCalendar()})}
function openDayView(date){const ev=calendarEvents().filter(e=>e.date===date).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));const palette=calendarProjectPalette();$('#dayTitle').textContent=tr('daySchedule');$('#daySub').textContent=date;$('#dayBody').innerHTML=`<button class="btn mini addEventBtn" onclick="openCalItem(null,'${date}')">${tr('addCalendarItem')}</button>`+(ev.length?`<div class="dayList">${ev.map(e=>`<div class="dayRow" ${calendarProjectColorAttributes(e,palette)}><div class="dayTime">${e.time||tr('allDay')}</div><div><b>${e.title}</b><small>${e.location?'📍 '+e.location+'<br>':''}${e.person?'👤 '+e.person+'<br>':''}${calendarEventInvolvedText(e)?escapeHtml(calendarEventInvolvedText(e))+'<br>':''}${e.reminder?'⏰ '+(e.reminder==='10'?tr('remind10'):e.reminder==='30'?tr('remind30'):tr('remind1d'))+'<br>':''}${e.remarks||''}</small>${e.source==='manual'&&(e.owner||'Admin')===calendarOwner()?`<div class="dayEventActions"><button class="btn mini" onclick="openCalItem(${e.i})">${tr('edit')}</button><button class="btn mini alt" onclick="deleteCalItem(${e.i})">${tr('delete')}</button></div>`:''}</div></div>`).join('')}</div>`:`<p class="muted" style="margin-top:14px">${tr('noDayEvents')}</p>`);$('#dayModal').classList.add('show')}
function closeDayView(){$('#dayModal').classList.remove('show')}
function setOrgOffice(o){if(isHRUser())return;orgOffice=o;renderAdmin('dash')}
function editAccount(i){if(!users[i])return;if(users[i].dept==='Admin'&&!isAdminUser()){showRequirementToast(tr('adminAccountRestricted'));return;}if(isHRUser()&&!sameOffice(users[i]))return;editIndex=i;renderAdmin('acc')}
function cancelEdit(){editIndex=null;renderAdmin('acc')}
function askDelete(i){
  const user=users[i];
  if(!user)return;
  openConfirm(tr('confirmDelete'),async()=>{
    try{await CargoCloud.account('disable',user.u);editIndex=null;renderAdmin('acc')}
    catch(e){showRequirementToast(CargoCloud.say(e))}
  });
}
function openResetPassword(i){if(!users[i])return;if(users[i].dept==='Admin'&&!isAdminUser()){showRequirementToast(tr('adminAccountRestricted'));return;}if(isHRUser()&&!sameOffice(users[i]))return;resetPwIndex=i;$('#resetPwUser').textContent=users[i]?.u||'';$('#resetPwInput').value='';$('#resetPwModal').classList.add('show')}
function closeResetPassword(){resetPwIndex=null;$('#resetPwModal').classList.remove('show')}
function rejectReq(u){openConfirm(tr('confirmReject'),()=>{reqs=reqs.filter(x=>x.u!==u);save();renderAdmin('req')})}
function approve(){showRequirementToast(tr('clientVerificationHelp'))}

const [langToggle,adminLangToggle,staffTab,clientTab,openReqBtn,closeReqBtn,modalEl,confirmCloseBtn,confirmNoBtn,confirmModalEl,confirmYesBtn,resetPwCloseBtn,resetPwModalEl,calendarCloseBtn,calendarModalEl,calItemCloseBtn,calItemModalEl,calInvolvedCloseBtn,calInvolvedCancelBtn,calInvolvedSaveBtn,calInvolvedModalEl,dayCloseBtn,dayModalEl,participantsAddBtn,participantsCloseBtn,participantsModalEl,editParticipantsCloseBtn,editParticipantsModalEl,addParticipantCloseBtn,addParticipantModalEl,globalChatCloseBtn,globalChatModalEl,notificationsClearAllBtn,notificationsCloseBtn,notificationsModalEl,cargoUpdatesCloseBtn,cargoUpdatesModalEl,groupChatCloseBtn,groupChatModalEl,groupMembersCloseBtn,groupMembersModalEl,managerTaskCloseBtn,managerTaskModalEl,bindClientCloseBtn,bindClientModalEl,calItemFormEl,loginFormEl,requestFormEl,dashBtn,procurementItemsBtn,projectCreateBtn,ongoingBtn,completedBtn,tasksDropdown,tasksMenuBtn,manageAssignBtn,accBtn,reqBtn,chatBtn,notifBtn,bindClientBtn,calendarBtn,logoutBtn,addParticipantFormEl,bindClientFormEl,groupChatFormEl,groupMembersAddFormEl,managerTaskFormEl]=['#lang','#adminLang','#staffTab','#clientTab','#openReq','#close','#modal','#confirmClose','#confirmNo','#confirmModal','#confirmYes','#resetPwClose','#resetPwModal','#calendarClose','#calendarModal','#calItemClose','#calItemModal','#calInvolvedClose','#calInvolvedCancel','#calInvolvedSave','#calInvolvedModal','#dayClose','#dayModal','#participantsAddBtn','#participantsClose','#participantsModal','#editParticipantsClose','#editParticipantsModal','#addParticipantClose','#addParticipantModal','#globalChatClose','#globalChatModal','#notificationsClearAll','#notificationsClose','#notificationsModal','#cargoUpdatesClose','#cargoUpdatesModal','#groupChatClose','#groupChatModal','#groupMembersClose','#groupMembersModal','#managerTaskClose','#managerTaskModal','#bindClientClose','#bindClientModal','#calItemForm','#loginForm','#requestForm','#dashBtn','#procurementItemsBtn','#projectCreateBtn','#ongoingBtn','#completedBtn','#tasksDropdown','#tasksMenuBtn','#manageAssignBtn','#accBtn','#reqBtn','#chatBtn','#notifBtn','#bindClientBtn','#calendarBtn','#logout','#addParticipantForm','#bindClientForm','#groupChatForm','#groupMembersAddForm','#managerTaskForm'].map($);
const keyInfoCloseBtn=$('#keyInfoClose');
const keyInfoPdfBtn=$('#keyInfoPdfBtn');
const keyInfoEditBtn=$('#keyInfoEditBtn');
const keyInfoCancelBtn=$('#keyInfoCancelBtn');
const keyInfoModalEl=$('#keyInfoModal');
const reportLanguageModalEl=$('#reportLanguageModal');
const reportLanguageCloseBtn=$('#reportLanguageClose');
const manageAssignDropdown=$('#manageAssignDropdown');
const manageAssignDropdownMenu=$('#manageAssignDropdownMenu');

const bindClick=(el,fn)=>el&&(el.onclick=fn);
bindClick(langToggle,e=>setLang(e.target.checked?'en':'zh'));
bindClick(adminLangToggle,e=>setLang(e.target.checked?'en':'zh'));
bindClick(staffTab,()=>setMode('staff'));
bindClick(clientTab,()=>setMode('client'));
bindClick(openReqBtn,()=>modalEl?.classList.add('show'));
bindClick(closeReqBtn,()=>modalEl?.classList.remove('show'));
bindClick(confirmCloseBtn,closeConfirm);
bindClick(confirmNoBtn,closeConfirm);
bindClick(confirmYesBtn,()=>{if(confirmAction)confirmAction();closeConfirm()});
bindClick(resetPwCloseBtn,closeResetPassword);
bindClick(calendarCloseBtn,closeCalendarPopup);
bindClick(calItemCloseBtn,closeCalItem);
bindClick(calInvolvedCloseBtn,closeCalInvolvedModal);
bindClick(calInvolvedCancelBtn,closeCalInvolvedModal);
bindClick(calInvolvedSaveBtn,saveCalInvolvedSelection);
bindClick(dayCloseBtn,closeDayView);
bindClick(participantsAddBtn,openEditParticipantsModal);
bindClick(participantsCloseBtn,closeParticipantsModal);
bindClick(editParticipantsCloseBtn,closeEditParticipantsModal);
bindClick(addParticipantCloseBtn,closeAddParticipantModal);
bindClick(globalChatCloseBtn,closeGlobalChat);
bindClick(notificationsClearAllBtn,clearAllNotifications);
bindClick(notificationsCloseBtn,closeNotifications);
bindClick(cargoUpdatesCloseBtn,closeCargoUpdatesModal);
bindClick(keyInfoCloseBtn,closeTaskKeyInfoModal);
bindClick(keyInfoPdfBtn,downloadTaskKeyInfoPDF);
bindClick(reportLanguageCloseBtn,closeProjectReportLanguageModal);
bindClick(keyInfoEditBtn,toggleTaskKeyInfoEdit);
bindClick(keyInfoCancelBtn,cancelTaskKeyInfoEdit);
bindClick(groupChatCloseBtn,closeGroupChatModal);
bindClick(groupMembersCloseBtn,closeGroupMembersModal);
bindClick(managerTaskCloseBtn,closeManagerTaskModal);
bindClick(bindClientCloseBtn,closeBindClientModal);

[modalEl,confirmModalEl,resetPwModalEl,calendarModalEl,calItemModalEl,calInvolvedModalEl,dayModalEl,participantsModalEl,editParticipantsModalEl,addParticipantModalEl,globalChatModalEl,notificationsModalEl,cargoUpdatesModalEl,keyInfoModalEl,reportLanguageModalEl,groupChatModalEl,groupMembersModalEl,managerTaskModalEl,bindClientModalEl].forEach(modal=>{
  if(!modal)return;
  modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('show')});
});

if(dashBtn)dashBtn.onclick=()=>renderAdmin('dash');
if(projectCreateBtn)projectCreateBtn.onclick=()=>renderAdmin('projectCreate');
if(procurementItemsBtn)procurementItemsBtn.onclick=()=>renderAdmin('procurementItems');
if(ongoingBtn)ongoingBtn.onclick=()=>{tasksDropdown?.classList.remove('open');dashboardStageFilter='';renderAdmin('ongoing')};
if(completedBtn)completedBtn.onclick=()=>{tasksDropdown?.classList.remove('open');renderAdmin('completed')};
if(tasksMenuBtn)tasksMenuBtn.onclick=e=>{
  e.preventDefault();
  e.stopPropagation();
  if(!tasksDropdown||tasksDropdown.classList.contains('hide'))return;
  const opening=!tasksDropdown.classList.contains('open');
  closeManageAssignDropdown();
  tasksDropdown.classList.toggle('open',opening);
  tasksMenuBtn.setAttribute('aria-expanded',String(opening));
};
if(manageAssignBtn)manageAssignBtn.onclick=e=>{e.stopPropagation();toggleManageAssignDropdown()};
if(accBtn)accBtn.onclick=()=>renderAdmin('acc');
if(reqBtn)reqBtn.onclick=()=>renderAdmin('req');
if(chatBtn)chatBtn.onclick=()=>openGlobalChat(true);
if(notifBtn)notifBtn.onclick=openNotifications;
if(bindClientBtn)bindClientBtn.onclick=()=>renderAdmin('bindClient');
if(calendarBtn)calendarBtn.onclick=openCalendarPopup;
if(logoutBtn)logoutBtn.onclick=logoutToLogin;

document.addEventListener('click',e=>{
  if(tasksDropdown && !tasksDropdown.contains(e.target)){tasksDropdown.classList.remove('open');tasksMenuBtn?.setAttribute('aria-expanded','false');}
  if(manageAssignDropdown && !manageAssignDropdown.contains(e.target))closeManageAssignDropdown();
});

const openCalInvolvedBtn=$('#openCalInvolvedBtn');
const calInvolvedSearchInput=$('#calInvolvedSearchInput');
if(openCalInvolvedBtn)openCalInvolvedBtn.onclick=openCalInvolvedModal;
if(calInvolvedSearchInput)calInvolvedSearchInput.oninput=e=>{calInvolvedSearch=e.target.value||'';renderCalInvolvedPicker(currentCalendarInvolvedUsers,calInvolvedSearch);};

if(calItemFormEl)calItemFormEl.onsubmit=e=>{
  e.preventDefault();
  const payload={
    id:calEditIndex===null?(crypto.randomUUID?.()||String(Date.now())):calItems[calEditIndex]?.id,
    title:$('#calTitle').value.trim(),
    date:$('#calEventDate').value,
    time:$('#calEventTime').value,
    location:$('#calLocation').value.trim(),
    person:$('#calPerson').value.trim(),
    involvedUsers:selectedCalInvolvedUsers(),
    reminder:$('#calReminder').value,
    remarks:$('#calRemarks').value.trim(),
    owner:calendarOwner()
  };
  if(!payload.title||!payload.date)return;
  if(calEditIndex===null){
    calItems.push(payload);
    showMsg($('#calItemMsg'),tr('itemAdded'));
  }else{
    calItems[calEditIndex]={...calItems[calEditIndex],...payload};
    showMsg($('#calItemMsg'),tr('itemUpdated'));
  }
  save();
  refreshCalendar();
  setTimeout(()=>{
    closeCalItem();
    if($('#calendarModal').classList.contains('show'))$('#calendarModalBody').innerHTML=calendarHTML();
  },250);
};

if(resetPwModalEl){
  const form=$('#resetPwForm');
  if(form)form.onsubmit=async e=>{
    e.preventDefault();
    const account=users[resetPwIndex],pw=$('#resetPwInput').value;
    if(!account||!pw)return;
    try{
      await CargoCloud.account('reset',account.u,null,pw);
      form.reset();showMsg($('#resetPwMsg'),tr('passwordReset'));setTimeout(closeResetPassword,550);
    }catch(e){showMsg($('#resetPwMsg'),CargoCloud.say(e))}
  };
}



if(addParticipantFormEl)addParticipantFormEl.onsubmit=e=>{
  e.preventDefault();
  const task=currentTaskRoom();
  if(!task)return;
  const picked=[...$$('#addParticipantList input:checked')].map(x=>x.value);
  if(!picked.length){showMsg($('#addParticipantMsg'),tr('selectAtLeastOneParticipant'));return;}
  const workspace=getTaskWorkspace(task.groupId);
  workspace.extraParticipants=[...new Set([...(workspace.extraParticipants||[]),...picked])];
  save();
  showMsg($('#addParticipantMsg'),tr('participantAdded'));
  setTimeout(()=>{
    closeAddParticipantModal();
    renderAdmin('taskRoom');
  },300);
};

if(bindClientFormEl)bindClientFormEl.onsubmit=e=>{
  e.preventDefault();
  saveBoundClient();
};

function openGroupChatModal(){
  const members=directChatUsers();
  $('#groupChatMsg').style.display='none';
  $('#groupChatName').value='';
  $('#groupChatMembers').innerHTML=members.length
    ? members.map(user=>`<label class="managerOption"><input type="checkbox" value="${user.u}"><span><b>${escapeHtml(user.u)}</b><small>${escapeHtml(displayUserMeta(user))}</small></span></label>`).join('')
    : `<p class="muted">${tr('noOtherAccounts')}</p>`;
  $('#groupChatModal').classList.add('show');
}
function closeGroupChatModal(){$('#groupChatModal').classList.remove('show')}

if(groupChatFormEl)groupChatFormEl.onsubmit=e=>{
  e.preventDefault();
  const name=$('#groupChatName').value.trim();
  const selected=[...$$('#groupChatMembers input:checked')].map(input=>input.value);
  if(!name||!selected.length){showMsg($('#groupChatMsg'),tr('noGroupMembers'));return;}
  const groupId=`GRP-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
  groupChats[groupId]={
    id:groupId,
    name,
    createdBy:me.u,
    members:[...new Set([me.u,...selected])],
    messages:[]
  };
  save();
  showMsg($('#groupChatMsg'),tr('groupChatCreated'));
  activeDirectChatUser=`grp:${groupId}`;
  setTimeout(()=>{
    closeGroupChatModal();
    openGlobalChat();
  },300);
};

if(groupMembersAddFormEl)groupMembersAddFormEl.onsubmit=e=>{
  e.preventDefault();
  const activeKey=String(activeDirectChatUser||'');
  if(!activeKey.startsWith('grp:'))return;
  const groupId=activeKey.slice(4);
  const group=groupChats[groupId];
  if(!group||!canRemoveGroupMembers(group))return;
  const picked=[...$$('#groupMembersAddList input:checked')].map(x=>x.value);
  if(!picked.length){showMsg($('#groupMembersMsg'),tr('noUsersToAdd'));return;}
  group.members=[...new Set([...(group.members||[]),...picked])];
  save();
  showMsg($('#groupMembersMsg'),tr('groupMembersUpdated'));
  openGroupMembersModal(groupId);
  renderGlobalChat();
};

if(managerTaskFormEl)managerTaskFormEl.onsubmit=e=>{
  e.preventDefault();
  const salesTaskId=$('#managerTaskSalesJob')?.value||'';
  const selected=[...$$('#managerTaskAssignList input:checked')].map(input=>input.value);
  if(!salesTaskId)return;
  if(!selected.length){showMsg($('#managerTaskMsg'),tr('selectAtLeastOneStaff'));return;}
  const salesTask=salesProjectTasks.find(task=>task.id===salesTaskId);
  if(!salesTask)return;
  const assignmentDept=currentManagerAssignmentDept();
  if(assignmentDept==='Logistics'){
    logisticsTasks=logisticsTasks.filter(task=>task.linkedSalesTaskId!==salesTaskId);
  }else if(assignmentDept==='Procurement'){
    procurementTasks=procurementTasks.filter(task=>task.linkedSalesTaskId!==salesTaskId);
  }else{
    manufacturingTasks=manufacturingTasks.filter(task=>task.linkedSalesTaskId!==salesTaskId);
  }
  selected.forEach(username=>{
    const worker=users.find(user=>user.u===username&&user.dept===assignmentDept&&sameOffice(user));
    if(!worker)return;
    const taskPrefix=assignmentDept==='Logistics'?'LOG':assignmentDept==='Procurement'?'PRC':'MFG';
    const newTask={
      id:`${taskPrefix}-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
      title:salesTask.title,
      salesProjectId:salesTask.projectId,
      linkedSalesTaskId:salesTask.id,
      linkedSalesGroupId:salesTask.groupId||salesTask.id,
      assignedTo:worker.u,
      createdBy:me.u,
      createdAt:nowStamp(),
      office:worker.office,
      deadline:salesTask.deadline,
      details:salesTask.details,
      status:'Ongoing',
      projectConfirmed:!!salesTask.projectConfirmed
    };
    if(assignmentDept==='Logistics')logisticsTasks.push(newTask);
    else if(assignmentDept==='Procurement')procurementTasks.push(newTask);
    else manufacturingTasks.push(newTask);
  });
  if(assignmentDept==='Logistics')syncLogisticsEtaCalendar(salesTask);
  if(['Manufacturing','Procurement'].includes(assignmentDept)&&currentProcurementUpdate(salesTask)?.deliveryDate)syncProcurementDeliveryCalendar(salesTask,currentProcurementUpdate(salesTask));
  save();
  showMsg($('#managerTaskMsg'),tr('managerTaskCreated'));
  setTimeout(()=>{
    closeManagerTaskModal();
    renderAdmin('manageAssign');
  },300);
};

if(loginFormEl)loginFormEl.onsubmit=e=>CargoCloud.login(e);
['#user','#pass'].forEach(sel=>{
  const input=$(sel);
  if(!input||!loginFormEl)return;
  input.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Enter'){
      e.preventDefault();
      if(typeof loginFormEl.requestSubmit==='function')loginFormEl.requestSubmit();
      else loginFormEl.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
    }
  });
});

function ensureData(){
  // CRITICAL DATA SAFETY: a missing migration marker is NOT permission to clear
  // existing accounts, jobs, messages or workspaces. Preserve all loaded records.
  const adminOnlyKey='clAdminOnlyModeV1';
  try{if(clStore.getItem(adminOnlyKey)!=='1')clStore.setItem(adminOnlyKey,'1');}
  catch(error){console.warn('CargoLink migration marker could not be saved:',error);}
  calItems=normalizeLiveArray(calItems);
  salesProjectTasks=normalizeLiveArray(salesProjectTasks);
  [...new Set(salesProjectTasks.map(task=>task.groupId||task.id).filter(Boolean))]
    .forEach(groupKey=>getTaskWorkspace(groupKey));
  rebuildRecentActivityLog();
  // Do not overwrite the current workspace on page load. Previously a temporary
  // empty/failed storage read could be persisted as a permanent deletion.
}

function switchOrgOffice(office){setOrgOffice(office)}
function approveReq(index){
  const req=reqs[index];
  if(!req)return;
  approve(req.u);
}
function editUserAccount(username){
  const index=users.findIndex(user=>user.u===username);
  if(index>=0)editAccount(index);
}
function openResetPwByUsername(username){
  const index=users.findIndex(user=>user.u===username);
  if(index>=0)openResetPassword(index);
}
function deleteUserAccount(username){
  const index=users.findIndex(user=>user.u===username);
  if(index>=0)askDelete(index);
}

async function bootApp(){
  window.scrollTo({top:0,left:0,behavior:'auto'});
  if(sessionState?.username&&sessionState?.expiresAt&&Date.now()<sessionState.expiresAt){
    $('#loginPage').classList.add('hide');
    $('#systemPage').classList.remove('hide');
  }
  setLang(clStore.getItem(LANG_STORAGE_KEY)||'en');
  setMode('staff',false);
  bindBindClientForm();
  ensureData();
  rebuildRecentActivityLog(true);
  initLiveSync();

  animateViewMount();
}

bootApp();
const liveSyncKeys=['clUsers','clReqs','clCalendarItems','clManufacturingTasks','clProcurementTasks','clLogisticsTasks','clSalesProjectTasks','clLogisticsMilestoneNotifications','clClearedLogisticsMilestoneNotifications','clTaskWorkspaces','clDirectChats','clDirectChatReadState','clGroupChats','clGroupChatReadState','clClearedDueSoonNotifications','clClearedConfirmedManufacturingNotifications','clClearedAssignedManufacturingNotifications','clClearedPickupReadyNotifications','clRecentActivityLog','cargoJobs','clJobs'];

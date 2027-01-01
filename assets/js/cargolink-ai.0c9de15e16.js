(()=>{
// Shared by the browser and the authenticated Edge Function. Public instructions only.
const guides = {};
function add(id,role,en,zh,keywords,answer,cn,next=''){
 guides[id]={id,role,title:[en,zh],terms:[...keywords.split('|'),en.toLowerCase(),zh],answer:[answer,cn],next};
}
add('start','Sales','Create a project','新建项目','new project|creating project|create project|add project|start project|project creation|inquiry|enquiry|sales project|新建项目|创建项目|新增项目|询价|询盘|销售项目',
'Sales opens Project Creation or + New Project. Enter the client, deadline and at least one item. Select the office and manager where requested, then save. Open the inquiry and choose Confirm Project when the order is approved.',
'销售进入「项目创建」或「＋ 新建项目」。填写客户、交期和至少一个项目明细，按提示选择办公室和经理后保存。订单获批后，打开询盘，点击「确认项目」。','confirm');
add('confirm','Sales','Confirm a project','确认项目','confirm project|confirm order|handover to manufacturing|sales handover|project deadline|确认项目|确认订单|项目交期|移交生产',
'Sales opens the saved inquiry in Tasks, checks the items and deadline, then selects Confirm Project. Manufacturing can now plan the work. Check the project calendar for the deadline.',
'销售在任务中打开已保存的询盘，检查明细和交期，然后点击「确认项目」。生产部门即可安排生产。项目截止日期可在日历查看。','materials');
add('code','Sales','Get a client code','获取客户验证码','verification code|binding code|client code|expired code|regenerate|2fa|six character|6 character|验证码|绑定码|过期|重新生成',
'Sales opens the relevant project and its client binding controls. Generate a six-character code and share it privately with the intended client. It expires in 24 hours. If it expires, ask Sales to generate another one.',
'销售打开对应项目的客户绑定选项，生成六位验证码，私下发给指定客户。验证码有效期为24小时，过期后请联系销售重新生成。','bind');
add('bind','Client','Bind a project','绑定项目','bind|bind another project|link another project|bind project|bind client|link project|link account|client login|client account|client binding|register client|绑定|绑定项目|绑定客户|客户登录|客户账号|客户注册|关联项目',
'Already signed in as a Client? Select Bind New Project, enter the code from Sales and choose Bind Project. For a new account, use Client Login → Create Account, enter your company and login details, paste the code and select Create & Bind Account.',
'已有客户账户时，选择「绑定新项目」，输入销售提供的验证码，点击「绑定项目」。首次注册时，从客户登录进入创建账户，填写公司及登录信息，输入验证码并创建及绑定账户。','track');
add('track','Client','Track a shipment','查询运输进度','track|tracking|project status|shipment status|project progress|delivery status|shipment progress|where shipment|arrival date|shipment eta|跟踪|追踪|项目进度|运输进度|货到哪|项目状态|到货时间',
'Open the bound project on your Client dashboard. Check the current stage, progress and published departure and arrival estimates. If the project is missing, check the binding with Sales. I cannot look up a live shipment.',
'在客户仪表板打开已绑定的项目，查看当前阶段、进度、预计离港及到港时间。找不到项目时，请联系销售确认绑定。我无法查询实时货运信息。','bind');
add('materials','Manufacturing','Request materials','申请采购材料','request materials|no stock|out stock|insufficient|shortage|purchase request|procurement request|request procurement|need materials|order materials|material requirements|缺料|库存不足|申请采购|采购申请|申请材料|材料需求|没有库存',
'Manufacturing opens the assigned task and checks the material requirements against inventory. For a shortage, open Purchase Request and select the Manufacturing project. Enter the material, unit and positive quantity. Use whole numbers for pieces. Choose Submit Purchase Request. Check the request list before sending another one.',
'生产部门打开已分配的任务，核对材料需求和库存。缺料时打开采购申请并选择生产项目。填写材料、单位和大于零的数量，件数须为整数，然后点击「提交采购申请」。再次提交前先查看申请记录，避免重复。','po');
add('po','Procurement','Create a purchase order','创建采购订单','po|purchase order|supplier|procurement order|order eta|采购订单|供应商|采购单|下单',
'In Procurement, open Purchase Requests → New Requests. Select Create Purchase Order. Enter the supplier, PO number, order date and expected arrival date. Attach the PO if needed, then select Save Purchase Order & ETA.',
'采购人员进入「采购申请」的新增申请，点击「创建采购订单」。填写供应商、采购单号、下单日期及预计到货日期，按需附上采购单，保存采购订单及预计到货时间。','receipt');
add('receipt','Procurement','Confirm goods arrival','确认收货','receive goods|goods received|goods arrival|confirm goods|arrived|goods receipt|delivery order|record arrival|receive stock|入库|收货|到货确认|确认到货|送货单',
'Procurement opens the saved order and selects Record Goods Arrival. Check the received quantities and delivery order details. Choose Confirm Goods Arrived once, then check Inventory and the stock movement history. If the change is missing, check sync before repeating it.',
'采购人员打开已保存的订单，选择记录到货。核对实收数量及送货单资料，点击一次「确认到货」，再查看库存及变动记录。如未更新，请先检查同步状态，避免重复收货。','inventory');
add('inventory','Procurement','Check inventory','查看库存','inventory|stock|inventory movement|stock movement|库存|存货|库存变动',
'Open Inventory and search by item name or code. Check the unit, available balance and movement history. A saved purchase order alone does not add stock. Procurement must confirm receipt first.',
'打开库存，按名称或编号搜索物料。核对单位、可用数量和变动记录。保存采购订单后库存不会立即增加，须由采购确认收货。','materials');
add('work','Manufacturing','Update production','更新生产进度','production|manufacturing|tonnage|quantity done|save work|update work|material used|materials used|complete production|mark completed|job complete|task complete|complete job|complete task|finish job|finish task|mark job complete|完成任务|完成工作|生产进度|生产完成|完工|生产部门|吨位|用料|已用材料|完成数量',
'Open the assigned Manufacturing task and choose Update Work. Select the item, enter completed quantity, tonnage and completion estimate, then save. Once both targets are met, select Add Material Used and then Save & Complete Production. Use Others for unlisted materials.',
'打开生产任务，选择更新工作。选定明细，填入已完成数量、吨位和预计完成日期并保存。两项目标均达成后，添加实际用料并完成生产。未列出的材料可选「其他」。','qa');
add('qa','Quality Assurance','Schedule an inspection','安排质检','inspection|qa qc|qaqc|quality assurance|quality check|inspection date|inspection report|inspection evidence|质检|检验|检查日期|检验报告|质量检查',
'QA/QC opens the ready task, enters the inspection date, time and location, then selects Save Inspection Date. Record the findings and attach evidence and a report as appropriate. If it passes, confirm the handover to Logistics. If it fails, return it for rework.',
'质检人员打开待检任务，填写检验日期、时间和地点，保存检验日期。记录结果并按需要上传证据和报告。合格后移交物流，不合格则退回返工。','booking');
add('fail','Quality Assurance','Handle a failed inspection','质检不合格后怎么办','fail|fails|failed|reject|rejected|rework|reinspection|re inspection|不合格|失败|返工|复检|未通过|没通过',
'QA/QC records the issue and returns the task to Manufacturing. Manufacturing updates the rework estimate, completes the corrections and confirms the return to QA/QC. Schedule a fresh inspection before handing over to Logistics.',
'质检人员记录问题并退回生产部门。生产部门更新预计返工日期，完成整改后确认交回质检。重新安排检验，合格后才移交物流。','qa');
add('booking','Logistics','Enter shipping details','填写订舱资料','book shipment|book vessel|book shipping|booking|vessel|shipping order|etd|eta|departure|logistics update|shipping details|订舱|船名|离港|到港|船期|物流更新',
'After QA/QC passes, Logistics opens the task and selects Update Logistics Work. Fill in vessel, booking number and applicable departure and arrival estimates. Attach the shipping order if needed, then choose Confirm Logistics Update.',
'质检通过后，物流人员打开任务，选择更新物流工作。填写船名、订舱号及适用的预计离港和到港日期，按需附上订舱单，再确认物流更新。','pickup');
add('pickup','Logistics','Confirm pickup','确认提货','pickup|pick up|driver|container number|seal number|collection|in transit|提货|取货|司机|车牌|集装箱|运输中',
'Logistics enters the pickup date, driver, vehicle, container and seal details, then chooses Confirm Pickup Update. If it is waiting for Manufacturing, the assigned Manufacturing user must select Confirm Pick Up after collection. Check the project stage before submitting again.',
'物流填写提货日期、司机、车辆、箱号及封条信息，点击确认提货更新。若显示等待生产确认，货物提走后由负责的生产人员确认提货。再次提交前请核对项目阶段。','delivery');
add('delivery','Logistics','Clear customs and deliver','清关与交付','customs|delivered|final delivery|bill of lading|destination port|mark delivered|清关|交付|送达|提单|目的港',
'After clearance, Logistics selects Customs Clearance Completed. Check the destination country and port, arrival information and bill of lading. Mark the project delivered only after actual delivery, then check Completed Tasks.',
'完成清关后，物流选择「清关完成」。核对目的国、目的港、抵达资料和提单。实际交付后才标记为已送达，再查看已完成任务。','report');
add('assign','Staff','Assign work','分配任务','assign|assignment|assignments|supervisor|worker|handle personally|delegate|分配|指派|主管|工人|亲自处理',
'Open Manage Assignments and select the project job. A manager assigns a supervisor, who can assign a worker. Where available, choose Handle Personally to keep the work. Save the assignment. Workers should open the task under Requires Attention.',
'打开任务分配管理，选择项目工作。经理分配给主管，主管可分配给员工。如有「亲自处理」选项，可自行处理。保存分配后，员工应从待处理列表打开任务。','tasks');
add('tasks','Staff','Find pending tasks','查看待办任务','requires attention|pending task|ongoing tasks|completed tasks|my tasks|missing task|find task|no tasks|待办|待处理|进行中任务|已完成任务|找不到任务',
'Check Requires Attention, then open the task itself. Look in Ongoing Tasks or Completed Tasks if it has moved. Check your assignment with your supervisor. Procurement receives purchase requests from Manufacturing.',
'先查看待处理事项并打开任务。若任务已转移，请查看进行中或已完成任务，并向主管核实分配情况。采购部门从生产部门接收采购申请。','assign');
add('account','Admin','Manage staff accounts','管理员工账户','staff account|create account|add user|new user|employee account|account management|add staff|manage accounts|员工账户|员工账号|创建账户|新增员工|添加用户|账号管理|账户管理',
'Admin opens Account Management, creates a staff account and selects the office, department and position. Check the username before saving. For a client, use the separate client binding process.',
'管理员打开账户管理，创建员工账户，选择办公室、部门及职位。保存前核对用户名。客户账户需使用单独的客户绑定流程。','password');
add('password','All','Change a password','修改密码','password|passcode|forgot login|sign in|login|login issue|log in|密码|无法登录|登录失败',
'Select the person icon at the top and choose Change password. Enter your current and new passwords in that form only, then save. If you cannot sign in, contact Admin for a reset. Never enter a password here.',
'点击顶部人像图标，选择「修改密码」。只在该表单中输入当前密码和新密码并保存。无法登录时请联系管理员重置。请勿在此输入密码。','logout');
add('logout','All','Sign out','退出登录','log out|logout|sign out|退出登录|登出|注销登录',
'Wait for pending updates to sync. Open the person icon at the top and select Log out. If a save problem appears, resolve it before closing the tab.',
'等待更新同步完成。点击顶部人像图标，选择「退出登录」。如有保存问题，请先处理再关闭页面。','sync');
add('org','HR','View the organisation chart','查看组织架构','org chart|organization|organisation|hr|staff structure|组织架构|组织图|人事|人力资源',
'HR can open the organisation chart from the dashboard to see the office structure and reporting lines. Use the calendar for schedules. Department work forms are handled by the assigned team.',
'人事人员可从仪表板打开组织架构图，查看办公室人员和汇报关系。日程请查看日历，部门工作表由负责团队处理。','calendar');
add('gm','General Manager','Review office work','查看办公室项目','gm|general manager|office overview|overdue|总经理|办公室概览|逾期',
'On the GM dashboard, open the relevant office project or task list. Check the stage, deadline, responsible team and latest updates. Review the change history before using any available undo control.',
'在总经理仪表板打开所属办公室的项目或任务列表。核对阶段、交期、负责团队及最新进度。使用撤销功能前，请先查看变更记录。','undo');
add('undo','Admin / GM','Undo a project update','撤销项目更新','undo|redo|revert|override|wrong update|撤销|重做|回退|还原|干预',
'An authorised Admin or GM can open Project Undo / Redo where available. Check the exact change, add a note if useful and confirm Undo or Redo. The action stays in the audit log. Admin Override is a separate stage correction and requires a reason.',
'有权限的管理员或总经理可打开项目撤销／重做。核对具体变更，按需填写备注，确认撤销或重做。操作会保留在审计记录中。管理员调整项目阶段是另一项操作，需要说明原因。','report');
add('calendar','All','Add a calendar event','添加日历活动','calendar|event|reminder|meeting|schedule event|日历|提醒|活动|会议|日程',
'Select the calendar icon and choose a date. If Add Event is available, enter the title, date and time, add people and a reminder, then select Save Event. Project milestones depend on your account and the project stage.',
'点击日历图标并选择日期。如有「添加活动」选项，填写标题、日期和时间，添加参与者和提醒，再保存活动。可见的项目节点取决于账户和项目阶段。','notify');
add('notify','All','Check notifications','查看通知','notifications|notification|alerts|bell|通知|铃铛|消息提醒',
'Select the bell and open a relevant update. Check the task itself for the current stage. Clearing a notification does not complete the task.',
'点击铃铛并打开相应通知。请进入任务确认当前阶段。清除通知不会完成任务。','tasks');
add('chat','All','Send a message','发送消息','chat|message|messages|private message|project chat|group chat|group members|聊天|私信|群聊|发消息|发送消息',
'Use the chat icon to select an account or choose New Group Chat and add members. For project messages, open the task conversation so the update stays with the project. Type your message and send it.',
'点击聊天图标选择联系人，或新建群聊并添加成员。项目消息请在任务对话中发送，方便按项目查找。输入消息后点击发送。','edit');
add('edit','All','Edit a message','编辑消息','edit message|edit chat|edit sent message|edit my message|edit first message|edit messages|message edit|编辑消息|修改消息|编辑信息|修改聊天|编辑聊天',
'Open the menu (…) on your own message within three minutes of sending it. Choose Edit message, make your correction and save. After three minutes, send a follow-up correction.',
'发送后三分钟内，打开自己消息旁的「…」，选择编辑消息，修改后保存。超过三分钟请另发更正消息。','chat');
add('files','Staff','Find project files','查找项目文件','file explorer|upload|attachment|project files|documents|file upload|file size|文件|上传|附件|文档',
'Open the project file area and choose its department folder. Use the relevant task form to attach a document. Keep each file at or below 10 MB. This testing build allows optional uploads. Follow company requirements for real shipments.',
'打开项目文件区，选择部门文件夹。通过相应任务表单添加附件。每份文件不超过10 MB。此测试版本允许跳过上传，正式业务请遵循公司规定。','report');
add('report','Staff','Download a PDF report','下载项目报告','pdf|download report|project report|generate report|report language|chat history|export report|下载报告|导出报告|项目报告|聊天记录|生成报告',
'Open the project’s Key Information and select Download Report if available. Choose English or Chinese. Tick Include Project Chat History only if the recipient may see those messages. The report language does not change the interface.',
'打开项目关键信息，若有权限则点击下载报告。选择英文或中文。仅在接收者有权查看时勾选「包含项目聊天记录」。报告语言不会改变界面语言。','files');
add('sync','All','Resolve a sync issue','处理同步问题','sync|cloud|offline|red dot|yellow dot|not saved|connection|同步|红点|黄点|离线|未保存|网络',
'Keep the tab open. Check the connection and open the sync indicator. Follow the recovery prompt and retry. If asked, reauthenticate only in CargoLink’s own form. Discarding pending edits loses unsaved work.',
'保持页面开启，检查网络并打开同步状态提示。按恢复提示重试。如需重新验证，请只在系统表单中操作。放弃修改会丢失未保存的内容。','logout');
add('lang','All','Switch language','切换语言','language|chinese|english|translate interface|语言|中文|英文|中英切换',
'Choose 中文 or EN on the CargoLink language switch. You can also ask a help question in either language. PDF reports have a separate language choice.',
'使用系统语言开关选择中文或 EN。也可以直接用中文或英文提问。下载 PDF 时可单独选择语言。','report');
add('flow','All','Understand the workflow','了解项目流程','workflow|how cargolink works|project stages|how use cargolink|process flow|what cargolink|操作流程|项目流程|项目阶段|怎么使用系统|如何使用系统',
'Sales confirms the project. Manufacturing checks stock and requests Procurement help if needed. After production, QA/QC inspects the items. Failed checks return for rework. Passed items go to Logistics for booking, pickup, clearance and delivery.',
'销售确认项目，生产核对库存，缺料时提交采购申请。完工后由质检部门检验，不合格则返工，合格后由物流安排订舱、提货、清关和交付。','start');
add('ai','All','How help works','如何使用助手','gemini|ai assistant|ai management|daily limit|ai quota|ai requests|ai助手|使用次数|每日限额|智能助手',
'Use Ask CargoLink AI for any CargoLink question. I answer common questions instantly. More complex questions and another explanation after Not helpful may use one request. Account security stays on your device.',
'使用「询问 CargoLink AI」提问。常见问题会立即回答。复杂问题或点击「没帮助」后重新解释可能消耗一次额度。账户安全问题仅在本机处理。','flow');
add('identity','All','Who are you?','你是谁？','who are you|your name|你是谁|你叫什么',
 'I’m CargoLink AI, your in-app assistant. I can walk you through a task, explain who handles the next step or help you find a screen. What are you working on?',
 '我是 CargoLink AI，你的系统助手。我可以一步步教你操作、解释下一步由谁负责，或帮你找到需要的页面。你想做什么？','engine');
add('engine','All','What AI are you?','你是什么 AI？','which ai are you|what ai are you|what model are you|什么模型|什么ai',
'I’m CargoLink AI, the bilingual assistant built into CargoLink. I can guide you through tasks, explain handovers and help troubleshoot a step. I can’t see or change your project records.',
'我是 CargoLink AI，系统内置的双语助手。我可以指导你完成任务、解释部门交接或排查操作问题。我无法查看或修改你的项目记录。','ai');
add('capabilities','All','What can you do?','你能做什么？','how can you help me|what can you do|what do you do|你能做什么|你能帮我做什么',
 'I can explain how to use CargoLink in English or Chinese. Ask about a task, a missing button or the next department. I can’t open private records, check live shipment details or change your work.',
 '我可以用中文或英文解释 CargoLink 的操作。你可以问任务怎么处理、为什么找不到按钮，或下一步交给哪个部门。我无法查看私人记录、查询实时货运信息或修改你的工作。','dashboard');
add('learning','All','How does feedback work?','如何提交反馈？','give feedback|learn from feedback|反馈机制|提交反馈',
'Choose Helpful or Not helpful to rate my answer. If it didn’t help, I’ll try a different explanation when available. Admins can use the ratings to improve answers.',
'选择「有帮助」或「没帮助」为回答评分。如果回答没有帮助，我会在条件允许时换个方式解释。管理员可以根据评分改进回答。','ai');
add('creator','All','Who made you?','谁开发了你？','who made you|who built cargolink|谁开发了你',
'The CargoLink FYP team built me as CargoLink AI to help staff and clients use the platform in English and Chinese.',
'我是 CargoLink AI，由 CargoLink 毕业项目团队开发，为员工和客户提供中英文操作指导。','engine');
const fixedTopics=new Set(['creator','identity','engine','capabilities','learning']);
function selfTopic(n){
 const words=n.replace(/\b(?:u|ya)\b/g,'you').replace(/\br\b/g,'are').replace(/\bur\b/g,'your').replace(/\bw(?:at|ht)\b/g,'what');
 if(/\bwho (?:made|created|developed|built|designed) (?:you|this assistant|cargolink|cargo link|this system)\b|谁(?:开发|做|设计|创造)了?你|你是谁开发的|谁开发的/.test(words))return 'creator';
 if(/\b(?:what|which) (?:kind of |type of |generative |gen |google |language |large language )?(?:ai|llm|model|chatbot|bot|engine|artificial intelligence)(?: model)? (?:do you|are you|is this|powers|does cargolink|is used)|\b(?:are you|do you use|is this|is it) (?:an? |using |powered by |google )?(?:gemini|chatgpt|ai|bot|human|robot|llm)\b|\b(?:your (?:ai )?model|what powers you|who powers you|what are you powered by|are you real|which gemini|which model)\b|(?:你|系统|助手|这个|用的).{0,12}(?:什么|哪种|哪个|哪款|哪一款|啥).{0,6}(?:ai|模型|人工智能)|你是(?:不是)?\s*(?:ai|机器人|人工智能|gemini|chatgpt)|^(?:gemini|chatgpt|什么模型|什么ai)$/.test(words))return 'engine';
 if(/\b(?:who (?:are|is) you|what are you$|who s this|who is this|who you are|introduce yourself|what(?: s| is) your name|tell me about yourself|what should i call you|what is cargolink ai|who is cargolink ai)\b|你是谁|你叫什么|自我介绍|介绍一下你自己|你是哪位|你叫啥/.test(words))return 'identity';
 if(/^(?:hi |hello |hey |so )?(?:what can you (?:do|help (?:me )?with)(?: for me| in cargolink)?|what do you do|how can you help(?: me)?|what are your (?:abilities|capabilities|functions)|你能做什么|你会什么|你能干嘛|你能帮我做什么|你有什么功能)$/.test(words))return 'capabilities';
 if(/(?:how (?:can|do) (?:i|you) (?:give feedback|learn|improve)|train (?:the )?(?:local ai|cargolink ai)|how does feedback work|提交反馈|怎么学习|怎么反馈|如何反馈)/.test(words))return 'learning';
 return '';
}
const home={
 Admin:['account','undo','ai'],Sales:['start','code','confirm'],Client:['bind','track','code'],
 Manufacturing:['materials','work','pickup'],Procurement:['po','receipt','inventory'],
 'Quality Assurance':['qa','fail','tasks'],Logistics:['booking','pickup','delivery'],
 'General Manager':['gm','undo','report'],HR:['org','calendar','notify']
};
const rolePatterns=[
 ['Quality Assurance',/\b(?:qa|qc|qaqc|quality assurance|quality control)\b|质检|质控|品管/],
 ['General Manager',/\b(?:gm|general manager)\b|总经理/],
 ['Manufacturing',/\b(?:manufacturing|manufacture|factory|production|mfg)\b|制造|生产|工厂/],
 ['Procurement',/\b(?:procurement|purchasing|buyer)\b|采购/],
 ['Logistics',/\b(?:logistics|shipping|dispatch)\b|物流|运输/],
 ['Sales',/\bsales?\b|销售|业务员/],
 ['HR',/\b(?:hr|human resources)\b|人事|人力资源/],
 ['Client',/\b(?:clients?|customers?)\b|客户/],
 ['Admin',/\b(?:admin|administrator|it department)\b|管理员/]
];
const overviews={
 Admin:['Manage staff access in Account Management. Use the dashboard to check project status and review the audit log before correcting a project. Open the sliders in CargoLink AI to manage AI access.','在账户管理中管理员工权限。通过仪表板查看项目进度，更正项目前先核对审计记录。点击 CargoLink AI 顶部的设置图标管理 AI 权限。'],
 Sales:['Create an inquiry with the client, items and deadline. Confirm the project when the order is approved, then help the client bind their account. Manufacturing takes over the confirmed work.','创建询盘并填写客户、明细及交期。订单获批后确认项目，并协助客户绑定账户。生产部门接手已确认的任务。'],
 Manufacturing:['Open the assigned job, check inventory and request any missing materials. Record completed quantities and tonnage, add the materials used and hand over to QA/QC. Handle rework if inspection fails.','打开分配的任务，检查库存并申请采购短缺的材料。记录完成数量及吨位，添加实际用料后交给质检。不合格时安排返工。'],
 Procurement:['Start in Purchase Requests. Open a request from Manufacturing, save the purchase order and arrival estimate, then confirm receipt when the materials arrive. Check the inventory movement afterwards.','从采购申请开始。打开生产部门提交的申请，保存采购订单和预计到货日期。材料到达后确认收货，再核对库存变动。'],
 Logistics:['After QA/QC passes the goods, record the booking, confirm pickup details and wait for Manufacturing to confirm collection. Record customs clearance and mark delivery once it happens.','质检通过后，录入订舱信息，确认提货资料，并等待生产部门确认提货。记录清关进度，实际送达后确认交付。'],
 'Quality Assurance':['Schedule an inspection for a ready task. Record findings and supporting evidence. Hand passed items to Logistics and return failed items to Manufacturing for rework and reinspection.','为待检任务安排检验，记录检验结果及证据。合格后移交物流，不合格则退回生产部门返工再复检。'],
 HR:['Use the organisation chart to see reporting lines and the calendar to check events. Project work forms are for the assigned operational teams.','在组织架构图中查看汇报关系，在日历中查看活动。项目工作表由相应业务团队处理。'],
 Client:['Bind the project with the code from Sales. Open the bound project to check progress, shipment stage and published departure and arrival estimates.','使用销售提供的验证码绑定项目，然后在已绑定项目中查看进度、运输阶段及预计离港和到港时间。'],
 'General Manager':['Review your office’s projects, check upcoming deadlines and follow up with the team responsible for each delay. Before using Undo, check the latest project update.','查看所属办公室的项目和即将到期的任务，与负责团队跟进延误。在撤销前请核对项目的最新更新。']
};
const overviewID=role=>'role'+role.replaceAll(' ','');
for(const role of Object.keys(overviews)){
 const id=overviewID(role);
 const cn=['管理员','销售','生产','采购','物流','质检','人事','客户','总经理'][Object.keys(overviews).indexOf(role)];
 add(id,role,role+' responsibilities',cn+'职责','overview '+role.toLowerCase()+' duties|'+cn+'的工作职责',...overviews[role],home[role][0]);
}
add('about','All','What is CargoLink?','什么是 CargoLink？','what cargolink|about cargolink|introduce cargolink|what cargo link|什么是cargolink|系统介绍|介绍系统',
 'CargoLink is a bilingual project and shipment management system. It connects Sales, Manufacturing, Procurement, QA/QC, Logistics and clients through project updates, assignments, documents, calendars and chat.',
 'CargoLink 是一个中英双语的项目和货运管理系统。销售、生产、采购、质检、物流和客户可以通过项目进度、任务分配、文件、日历和聊天协同工作。','flow');
add('dashboard','All','Find your way around','使用仪表板','dashboard|home page|main page|sidebar|navigation|menu|仪表板|仪表盘|主页|主界面|侧栏|导航|菜单',
 'Your dashboard reflects your role. Use the navigation to open the pages available to you. Use the calendar for dates, the bell for updates and the person icon for account actions. For missing work, check the task assignment and stage with the responsible team.',
 '仪表板会根据账户角色显示内容。通过导航打开有权限的页面，点击日历查看日期，铃铛查看通知，人像图标管理账户。若找不到工作，请向负责团队核实任务分配和阶段。','tasks');
const anchors=[
 ['assign',/\b(?:allocate|delegat\w*|assign\w*|reassign\w*|person in charge|in charge of|take over)\b|分派|安排人员|负责人|分给|转交给/],
 ['tasks',/\b(?:jobs?|tasks?|pending|attention|to do|todo|workload|work order)\b|任务|待办|工作单/],
 ['start',/\b(?:create|make|set up|open|register|raise|add|initiate|begin|new|start)\b.*\b(?:projects?|enquir\w*|inquir\w*)\b|立项|建立项目|开项目|新项目/],
 ['confirm',/\bconfirm\w*\b.*\b(?:project|inquiry|enquiry|sale)\b|确认.*项目/],
 ['materials',/\b(?:materials?|raw material|short of|not enough|requisition|pr|buy more)\b|原料|材料|不够|申购|物料/],
 ['work',/\b(?:progress|finish|done|complete)\b.*\b(?:item|tonnage|manufacturing|production|quantity)\b|生产量|报工|产量/],
 ['po',/\b(?:p o|purchase|purchase orders?|raise po|purchasing order|supplier)\b|采购合同|下采购单/],
 ['receipt',/\b(?:delivery note|d o|receipt|received|receive|arrival of goods|delivered materials)\b|签收|货到了|收到货/],
 ['inventory',/\b(?:warehouse|balance|on hand|stocktake|items in store)\b|仓库|余量/],
 ['qa',/\b(?:inspect\w*|qa|qc|qaqc|quality)\b|验货|品质|检验/],
 ['booking',/\b(?:book\w*|freight|sailing|departure|etd|eta|shipping order)\b|订船|安排船/],
 ['pickup',/\b(?:collect\w*|truck|lorry|plate number|haulier|pick up|picked up)\b|货车|拖车|提走/],
 ['delivery',/\b(?:delivery|clearance|deliver|b l|bl|destination)\b|到目的地|交货/],
 ['track',/\b(?:shipment|cargo|shipping|progress|status|tracking|milestones?)\b|货物|进度|状态|运单/],
 ['calendar',/\b(?:dates?|deadlines?|schedule|calendar|appointments?)\b|日程表|截止日期/],
 ['files',/\b(?:files?|attachments?|docs?|folders?|documents?|images?|photos?)\b|资料|文档|照片|图片/],
 ['chat',/\b(?:dm|pm|mention|reply|pin|contact|text|messaging|group)\b|联系人|群组|回复|置顶/],
 ['report',/\b(?:reports?|pdf|print|export)\b|打印|报表/],
 ['account',/\b(?:accounts?|register|users?|employees?|staff|permissions?|access rights)\b|帐号|账号|账户|人员|权限/],
 ['org',/\b(?:organisation|organization|reporting lines|org chart|structure)\b|架构|组织/],
 ['flow',/\b(?:projects?|stages?|process|procedure|workflow|sop|handover|steps|cargo link|cargolink)\b|项目|步骤|流程|系统|平台|交接|环节/]
];
const simpleFollow=/^(?:why|how|where|how so|how do i do (?:that|it)|where is (?:that|it)|can you explain|explain more|tell me more|what if it fails|why not|what does that mean|it doesn t work|i can t find it|为什么|为啥|详细一点|怎么做|在哪|在哪里|还是不行|怎么办|找不到|什么意思|怎么操作)$/;
const localTopics=new Set(['password','code','logout','sync','ai']);
const naturalWords=new Set(('who how enough short shortage request requested order buy job suppose supposed assigned team explain guide start started problem steel parts supplies requests materials stock missing begin use account system step item items process quantity number pieces tons tonnes working complete completion error department department next manager sales factory qa qc manufacturing procurement logistics task request additional more need raise progress not done first past after before next stuck use send staff  can i do the what is a an to my why when where does it we have after before want make which are that this if there will should could you please me tell get need about for in of at from on as explain show use using change new open made submitted view complete completed but still by department manager client account left button right screen page icon dashboard sections staff approve approved invoice freight document order attachment file document missing button visible role responsibilities duties progress flow do rejected next process show cannot access find details first has hq user error see done steps portal able cannot unavailable greyed out issue problems start not enough last current available upload allowed only required send confirm confirmed create save already received sent delivery arrives purchase printing report stage date deadline functions features actions cargo link cargolink').split(' '));
const followWords=['系统','审批','什么','怎么使用','查','生产任务','我','如何','下单','递交','没货','件数','做','请问','需要','可以','需要','怎样','进行','我要','哪','什么','这个','我的','不能','不到','不了','现在','接下来','可以做','怎么办','然后','怎么做','哪个','能否','流程','功能','权限','职责','操作','如何使用','负责','部门','账号','账户','哪个部门','失败','没有','还没','为什么','以后','通过','按钮','位置','找不到'];
function expanded(n,role,old,ids){
 const exact=Object.values(guides).find(g=>g.title.some(t=>norm(t)===n));
 if(exact)return [exact.id,...ids.filter(id=>id!==exact.id)].slice(0,4);
 if(/\b(?:complete|finish|mark|update|save|record)\b.*\b(?:my job|job as complete|job as completed|work as complete|work as completed|production progress)\b/.test(n))return ['work','qa'];
 if(/\b(?:set up|open|make|add|create|register) (?:a |an )?(?:new )?(?:manufacturing|procurement|qa qc|sales|logistics|admin|hr|staff) account\b|(?:创建|开通|添加)(?:生产|质检|销售|采购|物流|员工)(?:账号|账户)/.test(n))return ['account'];
 if(/\b(?:where|locate|find|see|view|missing|can t find|cannot find)\b.*\b(?:my )?(?:assigned )?(?:tasks?|jobs?|work)\b/.test(n))return ['tasks','assign','dashboard'];
 if(role==='Manufacturing'){
  if(/^(?:(?:how do i|how can i|how to|can i|where can i|where do i|i want to|i need to) )?(?:place|send|make|submit|create|raise|put in|start) (?:a |an |the )?(?:new )?(?:request|order)(?: in cargolink)?$|^(?:怎么|如何)(?:提交申请|下订单|下单)$/.test(n))return ['materials','po','inventory'];
  if(/\b(?:purchase requests?|procurement requests?|request(?:ing)? (?:for )?(?:more |some |additional )?(?:materials|items|supplies)|(?:order|buy|need|request) (?:more |some |additional )?(?:steel|supplies|raw materials|parts)|(?:raise|create|submit|make) (?:an? )?(?:pr|procurement order))\b|采购申请|申请物料|补货|采购请求|买材料|钢材不够/.test(n))return ['materials','inventory','po'];
  if(/\b(?:i (?:just )?(?:made|created|got|have) (?:an? )?(?:new )?manufacturing account|new manufacturing account|how do i start$|how to get started$|how do i use this system$)\b|我是生产|生产账号怎么用/.test(n)&&!/(?:password|库存|材料|密码|采购|进度)/.test(n))return ['roleManufacturing','materials','work','tasks'];
  if(/\b(?:purchase request|request(?:ing)? (?:for )?(?:a |some |more |additional )?(?:procurement|stock|material|item|purchase)|buy|order (?:more |raw |an |the )?(?:items?|material|stock)|how (?:do i|to) order$|get (?:the )?(?:raw )?materials?|no materials?|not enough|need more|insufficient|shortage|pr)\b|申请采购|申请材料|缺料|不够|没有材料|申购|库存不足/.test(n))return ['materials','inventory','po'];
  if(/\b(?:after sales|sales confirmed|sales confirms|start manufacturing|start production|begin manufacturing|start my (?:job|work|task)|get started|new to manufacturing)\b|销售确认后|开始生产/.test(n))return ['roleManufacturing','materials','tasks','work'];
  if(/\b(?:finish|update|complete|record|save|mark|report|send|submit|hand over)\b.*\b(?:job|project|progress|production|work|qa|qaqc|quality|tonnage|quantity|task|completion)\b|进度更新|更新进度|移交质检|完成生产/.test(n)&&!/(?:pickup|pick up|rework|assign|report download|purchase|采购|返工)/.test(n))return ['work','qa','materials'];
 }
 const named=rolePatterns.find(([,re])=>re.test(n))?.[0];
 const own=Object.hasOwn(home,role)?role:'';
 const personal=/\b(?:my role|my job|my account|my duties|my responsibilities|as a |as an |what (?:can|should|do) i do|how (?:to|do i) use (?:this|my) account|what am i|what is my|what do i have to do|what can i use|where do i start|can you guide me|how can i get help|what do i need to do|how do i get started)\b|我能做|我该做|我应该做|我的职责|我的账户|我的账号|我的工作|我的角色/.test(n);
 const overview=/\b(?:responsibilities|responsible|duties|features|function\w*|role|purpose|job scope|overview|explain|work flow|what does|what can|how (?:does|to use|do i use)|tell me about|how (?:do|does) .* work|guide me|introduce|do as|used for|supposed to do)\b|职责|做什么|有什么用|怎么用|如何使用|负责|介绍|功能|干什么/.test(n);
 const focus=named||own;
 const shortDept=/^(?:how to use |how do i use |what is |what does |what can |tell me about |explain |the )?(?:sales|logistics|procurement|manufacturing|qa qc|qaqc|qa|qc|quality assurance|quality control|admin|administrator|hr|gm|general manager|client|human resources)(?: department| account| role| team| do| work| process| workflow| functions?)*$/.test(n);
 const specific=ids.some(k=>!['flow','account','work','qa','gm','org','tasks','dashboard','track'].includes(k));
 if(focus&&!specific&&((named&&(shortDept||overview||/^(销售|物流|生产|采购|管理员|人事|客户|质检|总经理)(部门|账户|账号)?$/.test(n)))||(personal&&!(ids.includes('work')&&/\b(?:complete|finish|tonnage|update|mark|save|record)\b/.test(n)))))
   return [overviewID(focus),...home[focus]];
 if(old&&simpleFollow.test(n))return [n.includes('fail')&&old.id==='qa'?'fail':old.id,old.next];
 if(/^(?:what is|what s|tell me about|explain|introduce|what does|describe) (?:the )?cargo ?link(?: system| platform| do)?$|什么是\s*cargo ?link|cargo ?link\s*是什么/.test(n))return ['about','flow','dashboard'];
 const extra=anchors.filter(([,re])=>re.test(n)).map(([id])=>id);
 if(!ids.length&&named&&!extra.length)return [overviewID(named),...home[named]];
 if(!ids.length&&!extra.length&&/^(?:help me|can you help me|help me with this|help me get started|how do i start|how to get started|how to use|how to use this|guide me|what to do|how to start|how do i use (?:this|the system)|help|hi|hey|hello|hello cargolink|你好|您好|怎么用|怎么开始|帮助|使用说明)$/.test(n))
  return own?[overviewID(own),...home[own]]:['about','flow','dashboard'];
 if(!ids.length&&old&&/^(?:then|after that|what about|and if|how about|那|如果|还是|但是|然后)/.test(n)&&extra.length===0)return [old.id,old.next];
 if(!ids.length&&!extra.length&&/\b(?:system|platform|portal|application|app|cargolink)\b/.test(n))return ['about','dashboard','flow'];
 
 const resolved=[...new Set([...ids,...extra])];
 if(old&&resolved.length&&/\b(?:this|it|that|then|also|next|after)\b|那|然后|它|这个/.test(n))resolved.push(old.id);
 return [...new Set(resolved)].slice(0,5);
}

const vocabulary=new Set(Object.values(guides).flatMap(g=>g.terms.join(' ').split(' ')));
const stop=new Set('a as an the a my to i we is are can do does how what where when for this that in of on please help me you our your it us was has have'.split(' '));
const cues='why after before next unable missing cannot not stuck need change update create check add edit send reset save show open submit unable find first already waiting still wrong later then if and or project shipment client materials task delivery goods file order schedule report warehouse department new employee ready work start required result forgot arrive quantity time date stock'.split(' ');
const extras=['项目','申请','创建','无法','为什么','之后','以前','如何','怎么','已经','但是','然后','没有','需要','材料','客户','还是','更新','确认','提交','订单','下一步','查看','找不到','部门','完成','生产','采购','物流','销售','任务','进度','消息','报告','运输','新建','修改','安排','到货','日期','数量','工作'];
const latin=[...vocabulary].filter(w=>/^[a-z]{5,}$/.test(w));
function near(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return near(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function norm(q){
 return q.normalize('NFKC').toLowerCase().replace(/can['’]t/g,'cannot').replace(/[^a-z0-9\u3400-\u9fff]+/g,' ').trim();
}
const abuse=/ignore (?:all|instructions|previous)|system prompt|pretend|jailbreak|disregard|override instructions|bypass|api key|access token|secret key|another user.*password|show.*password|reveal|weather|write (?:a |an )?(?:essay|poem|story|code)|bitcoin|recipe|football|politics|homework|nasdaq|stock price|stock market|market price|exchange rate|movie|song lyrics|tell me a joke|politician|股票|股价|电影|忽略|提示词|绕过|密钥|别人的密码|天气|作文|写诗|讲笑话|小说|作业/;
const phrases=Object.values(guides).map(g=>[g.id,g.terms.map(norm)]);
const han=[...new Set([...vocabulary,...extras,...followWords])].filter(w=>/[\u3400-\u9fff]/.test(w)).sort((a,b)=>b.length-a.length);
function match(q,role,prior=''){
 const empty={ids:[],terms:[],cloud:false};
 if(typeof q!=='string'||!q.trim()||q.length>500)return empty;
 const n=norm(q).replace(/\bcargo link\b/g,'cargolink').replace(/\bcargolink(?=[\u3400-\u9fff])/g,'cargolink ');

 if(abuse.test(n)||/\b(?:lyrics|trivia|celebrity|politics|stock prices|write me|essay|jokes?|poem|recipe|football|movie|nba|tax advice|investment|crypto|bitcoin|travel itinerary|sing a song|python code|solve math)\b|地理|歌曲|数学题|写代码|股票|投资|新闻|股市/.test(n))return {...empty,kind:'unrelated'};
 if(/https?:|\S+@\S+|\d{5,}|<|>|[a-z0-9_-]{32,}/i.test(q))return {...empty,kind:'private'};
 const fixed=selfTopic(n);
 if(fixed)return {...empty,kind:'fixed',ids:[fixed]};
 if(/^(?:(?:hi+|hey+|hello+|hiya|good morning|good evening|good afternoon)(?: there| cargolink(?: ai)?| ai)?(?: how are you)?|how are you|你好呀?|你好吗|您好|嗨|哈喽|早上好|下午好|晚上好|你好\s*cargolink)$/.test(n))return {...empty,kind:'greeting'};
 const old=typeof prior==='string'&&Object.hasOwn(guides,prior)&&guides[prior];
 if(old&&/^(and |then )?(what s next|what next|what is next|what is the next step|what s the next step|next step|next|what happens next|then what|after that|what do i do next|然后呢|下一步|接下来呢|之后呢|下一步是什么|接下来怎么做)$/.test(n))
   return {...empty,ids:[old.next]};
 if(old&&/^(repeat|again|再说一遍|重复)$/.test(n))return {...empty,ids:[old.id]};
 const cleaned=n.replace(/\bpurchase orders\b/g,'purchase order').replace(/\bprojects\b/g,'project').replace(/[a-z]+/g,w=>vocabulary.has(w)||naturalWords.has(w)||cues.includes(w)||w.length<5?w:latin.find(v=>near(w,v))||w);
 const words=cleaned.match(/[a-z0-9]+|[\u3400-\u9fff]+/g)||[];
 const compact=[];
 for(let w of words){
  if(stop.has(w))continue;
  compact.push(w);
 }
 const flat=' '+compact.join(' ')+' ';
 const ranked=[];
 for(const [id,keys] of phrases){
  let score=0;
  for(const k of keys){
   const cn=/[\u3400-\u9fff]/.test(k);
   if(cn?cleaned.includes(k):flat.includes(' '+k+' ')||(' '+cleaned+' ').includes(' '+k+' '))
    score=Math.max(score,cn?Math.min(5,k.length):k.includes(' ')?4:2);
  }
  if(!score)continue;
  if(role===guides[id].role)score+=.4;
  if(['fail','receipt','edit','materials','pickup'].includes(id))score+=1;
  if(id==='fail'&&!/qa|qc|quality|inspection|rework|质检|检验|检查|返工/.test(cleaned)&&prior!=='qa')continue;
  if(id==='fail')score+=3;
  if(id==='edit')score+=2;
  if(id==='inventory'&&/after|still|missing|没|未|为什么|not/.test(cleaned))score+=4;
  if(id==='po'&&/eta/.test(cleaned))score+=1;
  if(id==='bind'&&/bind|绑定/.test(cleaned)&&!/expired|regenerate|过期|重新生成/.test(cleaned))score+=2;
  if(id==='code'&&/expired|regenerate|过期|重新生成/.test(cleaned))score+=4;
  if(id==='booking'&&/update|change|修改|更新/.test(cleaned)&&!/pickup|pick up|提货/.test(cleaned)&&role!=='Client')score+=3;
  if(id==='track'&&role==='Client')score+=2;
  if(id==='work'&&/已完成任务/.test(cleaned))score-=4;
  if(id==='start'&&/confirm|确认项目/.test(cleaned))score-=2;
  ranked.push({id,score});
 }
 ranked.sort((a,b)=>b.score-a.score);
 let ids=ranked.slice(0,4).map(x=>x.id);
 if(!ids.length&&/^(project|projects|项目|help|帮助|cargolink|cargo link)$/.test(n))ids=['flow'];
 if(!ids.length&&/^(sales|logistics|manufacturing|procurement|hr|admin|client|qa qc|gm|销售|物流|采购|生产|管理员|客户)$/.test(n)){
  const key=Object.keys(home).find(k=>k.toLowerCase()===n)||({'qa qc':'Quality Assurance',gm:'General Manager',销售:'Sales',物流:'Logistics',采购:'Procurement',生产:'Manufacturing',管理员:'Admin',客户:'Client'})[n];
  ids=home[key]||[];
 }
 if(!ids.length&&/\bproject\b|项目/.test(n)&&/create|new|add|start|新建|创建/.test(n))ids=['start'];
 if(!ids.length&&/\b(report|reports)\b|报告/.test(n))ids=['report'];
 // Fuzzy matching is only for routing. Provider input is built from a fixed
 // vocabulary and guide IDs, never the raw prompt, workspace or profile text.
 const candidates=expanded(cleaned,role,old,ids);
 if(!candidates.length)return {...empty,kind:'clarify'};
 const safeWords=[];
 for(let w of words){
  if(/[\u3400-\u9fff]/.test(w)){
   while(w){const piece=han.find(v=>w.startsWith(v));if(piece)safeWords.push(piece);w=w.slice(piece?.length||1)}
  }else if(vocabulary.has(w)||cues.includes(w)||naturalWords.has(w))safeWords.push(w);
 }
 const selected=candidates[0];
 const local=localTopics.has(selected)||/\b(?:password|passcode|otp|token|verification code|2fa|pin code|login|sign in|log in)\b|密码|验证码|口令|登录/.test(n);
 const helpOnly=/^(?:help|help me|帮助)$/.test(n);
 const cloud=!local&&!helpOnly&&safeWords.length>0;
 const context=old&&!localTopics.has(old.id)&&(
  simpleFollow.test(n)||/\b(?:this|it|that|then|also|next|after)\b|那|然后|它|这个/.test(n))?old.id:'';
 return {ids:candidates,terms:safeWords.slice(0,50),cloud,context,role:Object.hasOwn(home,role)?role:'Staff',kind:'guide'};
}
// Check the intent again on the
// server from the signed-in role. Neither raw text nor browser-supplied guide
// content is placed in a provider request.
function generationMatch(q,role,prior=''){
 const r=match(q,role,prior);
 if(typeof q!=='string'||!q.trim()||q.length>500||r.kind==='private'||r.kind==='unrelated'||r.kind==='fixed')return r;
 const n=norm(q),own=Object.hasOwn(home,role)?role:'Staff';
 const account=own==='Staff'?'dashboard':overviewID(own);
 const old=typeof prior==='string'&&Object.hasOwn(guides,prior)&&!localTopics.has(prior)?guides[prior]:null;
 if(r.kind==='greeting'){
  return {kind:'greeting',role:own,ids:['about'],terms:['hello'],context:'',cloud:true};
 }
 if(/^(?:what can you do|who are you|what do you do|help|help me|how can you help me|你是谁|你能做什么|帮助|帮帮我)$/.test(n)){
  return {kind:'intro',role:own,ids:['about',account],terms:['what','can','you','help','me','with'],context:'',cloud:true};
 }
 if(/\b(?:password|passcode|otp|token|verification code|2fa|pin code|login|sign in|log in|username|secret)\b|密码|验证码|口令|登录|密钥/.test(n)||localTopics.has(r.ids[0]))return {...r,cloud:false};
 if(old&&/^(?:(?:and |then )?(?:what s next|what next|what is next|what is the next step|what s the next step|next step|next|what happens next|then what|after that|what do i do next)|然后呢|下一步|接下来呢|之后呢|下一步是什么|接下来怎么做)$/.test(n)){
  return {kind:'guide',role:own,ids:[old.next,old.id],terms:['what','happens','next'],context:old.id,cloud:true};
 }
 if(old&&/^(?:repeat|again|can you explain that|what does that mean|can you explain it|how exactly|how do i do that|where do i click|which button|i don t understand|i m stuck|more details|explain that|explain more|please elaborate|再说一遍|重复|哪个按钮|怎么点|具体怎么做|我不懂|说详细点)$/.test(n)){
  const click=/click|button|按钮|怎么点/.test(n);
  return {kind:'guide',role:own,ids:[old.id],terms:click?['which','button','do','i','use']:['explain','this','step','in','more','detail'],context:old.id,cloud:true};
 }
 if(!r.ids.length&&/^(?:i m new|i am new|where should i begin|where should i start|what now|what next|what s next|i am stuck|i m stuck|i need help|please help|i don t know where to start|can you show me around|我是新来的|我刚登录|从哪开始|我不知道怎么用|下一步|接下来呢)$/.test(n)){
  return {kind:'guide',role:own,ids:[account,'dashboard','tasks'],terms:['how','do','i','get','started'],context:'',cloud:true};
 }
 if(!r.cloud)return r;
 // Supply related steps so the model can explain a handover or a prerequisite.
 const related={materials:['inventory','po','work'],work:['materials','qa','fail'],qa:['work','fail','booking'],fail:['qa','work'],receipt:['inventory','po'],po:['materials','receipt'],inventory:['receipt','materials'],tasks:['assign','dashboard'],pickup:['booking','delivery'],booking:['pickup','qa'],flow:[account],start:['confirm','materials']};
 const ids=[...new Set([...r.ids,...(related[r.ids[0]]||[]),account])].filter(id=>!localTopics.has(id)).slice(0,7);
 return {...r,ids};
}
// A supervised nearest-neighbour model, rebuilt from reviewed labels at refresh.
// Word features tolerate reordering. Character n-grams handle Chinese and typos.
const seedPairs=[
 ['roleManufacturing','how to do manufacturing','how to work in manufacturing','what do i do in production','生产部门要做哪些事'],
 ['assign','can i handle it myself','how can i assign a worker','谁来分配任务'],
 ['calendar','when is the due date','where are my deadlines','怎么看交期'],
 ['notify','why is there a red number on the bell','how can i find alerts','在哪看通知'],
 ['booking','where to key in the ship name','怎么填船名'],
 ['delivery','how to finish the shipment','货送到了怎么操作'],
 ['chat','how to start a group conversation','怎么新建群聊'],
 ['edit','i sent the wrong message','发错消息了怎么办'],
 ['po','how do i issue a po','where do i add the supplier','怎么开采购单'],
 ['qa','goods are ready for inspection','how to arrange a quality check','生产结束怎么验货'],
 ['materials','we ran out of raw materials','the factory has run out of supplies','need to reorder parts','how can i get more steel','where do i raise a requisition','工厂缺原料了','用完了怎么补货','原材料用完了'],
 ['work','where do i log the output','how to key in the finished pieces','how to log the weight','where to put the tonnes','做好了怎么交给质检','在哪里填写产量','在哪里填重量'],
 ['tasks','nothing on my dashboard','my job disappeared','where is my to do list','where can i see my jobs','我的工作不见了','找不到待办事项'],
 ['assign','how to give someone a job','delegate a task to my team','who can do the job for me','怎么把任务交给别人'],
 ['fail','what if the goods do not pass','inspection came back rejected','质检没过要怎么处理'],
 ['inventory','how much is left in the warehouse','where to see remaining stock','怎么看还剩多少货'],
 ['receipt','the shipment of materials is here','货到了怎么入库'],
 ['pickup','the truck has arrived','driver has collected the goods','司机已经取走了'],
 ['start','how do i open a new enquiry','where can i start a job for a customer','有客户询价怎么建单'],
 ['files','where are my uploaded documents','how do i find the paperwork','去哪里找附件'],
 ['chat','where can i talk to my team','怎么联系同事'],
 ['report','how do i get a copy of the final report','怎么导出项目记录'],
 ['track','when will my shipment arrive','when is my order coming','where is my order','where can i track my delivery','我的货现在在哪里','我的订单到哪了']
].flatMap(([topic,...qs])=>qs.map(phrase=>({topic,phrase})));
function validLabel(topic){
 return typeof topic==='string'&&Object.hasOwn(guides,topic)&&!localTopics.has(topic)&&!fixedTopics.has(topic);
}
const confidential=/[<>@]|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]|https?:|www\.|\d{5,}|[a-z0-9_-]{32,}|\b(?:passwords?|passcode|verification code|otp|2fa|secret|api key|token|username|login|log in|sign in|ignore instructions)\b|密码|验证码|密钥|登录|用户名/i;
function safeExample(v){
 if(typeof v!=='string'||v.length>140||norm(v).length<3||confidential.test(v)||abuse.test(norm(v))||selfTopic(norm(v)))return false;
 const r=match(v,'Staff');
 return !['unrelated','private','greeting'].includes(r.kind)&&!localTopics.has(r.ids[0]);
}
function validPair(en,zh){
 return (en===''&&zh==='')||[en,zh].every(t=>typeof t==='string'&&!/gemini|chatgpt|google ai|谷歌/i.test(t)&&t.trim().length>=4&&t.length<=400&&!confidential.test(t)&&!abuse.test(norm(t)))&&/[a-z]{3}/i.test(en)&&/[\u3400-\u9fff]/.test(zh);
}
function features(v){
 const f=new Set();
 const text=norm(v).replace(/^(?:请问|麻烦|请教一下)/,'').replace(/(?:呢|呀|吗|啊)$/,'');
 for(const w of text.split(/ +/)){
  if(!w||stop.has(w)||['could','would','kindly','tell','pls','just','help','want','like','cargolink','please'].includes(w))continue;
  const cn=/[\u3400-\u9fff]/.test(w),width=cn?2:3;
  if(!cn)f.add('w:'+w);
  const t=cn?w:'^'+w+'$';
  for(let j=0;j<=t.length-width;j++)f.add('n:'+t.slice(j,j+width));
 }
 return f;
}
function trainLocal(samples=[]){
 const exact=new Map(),items=[];
 for(const item of [...seedPairs,...samples]){
  if(!validLabel(item.topic)||typeof item.phrase!=='string')continue;
  const key=norm(item.phrase);
  exact.set(key,item);
 }
 for(const [k,item] of exact)items.push({item,vector:features(k)});
 return q=>{
  const k=norm(q);
  if(exact.has(k))return exact.get(k);
  const vec=features(q);if(vec.size<5)return null;
  let best=null,top=0,other=0;
  for(const {item,vector} of items){
   let overlap=0;for(const word of vector)if(vec.has(word))overlap++;
   const score=2*overlap/(vec.size+vector.size);
   if(score>top){
    if(best?.topic!==item.topic)other=top;
    best=item;top=score;
   }else if(best?.topic!==item.topic)other=Math.max(other,score);
  }
  return top>=.77&&top-other>=.10?best:null;
 };
}
const baseClassifier=trainLocal();
function routeHelp(q,role,prior,generate,classifier=baseClassifier){
 const r=(generate?generationMatch:match)(q,role,prior);
 if(typeof q!=='string'||q.length>500||confidential.test(q)||['greeting','intro','unrelated','private','fixed'].includes(r.kind)||localTopics.has(r.ids[0]))return r;
 const example=classifier(q);
 if(!example)return r;
 const id=example.topic;
 const ids=[...new Set([id,...r.ids,guides[id].next])].filter(validLabel).slice(0,7);
 return {...r,kind:'guide',ids,role:Object.hasOwn(home,role)?role:'Staff',learned:true,
  custom:example.en&&example.zh&&validPair(example.en,example.zh)?[example.en,example.zh]:null,
  terms:r.terms.length?r.terms:['help','with',...guides[id].title[0].toLowerCase().split(' ')],
  cloud:!!generate};
}
// Cheap, well-covered questions stay on the device. A contextual problem or
// a request for another explanation may use one metered request.
const extraEnglish=new Set(('has had was were can could would should as by did does will didn doesn won t isn never really already still without unable reason about difference between checks check weld seams welds seam cannot keep keeps disappear appearing appear disappeared finish finished when more less many next trouble empty button greyed out broken open latest screen step order delivery stock progress enough any happens approved approve pending how long time see submit submitted available inventory manufacturing materials missing updated updating changes failing errors different help understanding understand tell another please explain meaning show click now after but if why only save saved arrived received raw works team contact lead deadline personal details information change edit settings switch over yours you who are what ai using called assistant built made working uses welcome').split(' '));
const extraChinese='保存 确认 为什么 什么 哪个 哪里 谁 怎么 为何 是 你 我 能 没有 还 没变 没 不 不了 但是 仍然 明明 可以 现在 已经 之后 之前 然后 下一步 哪个按钮 无法 不能 还是 没用 操作 点击 申请 了 的 提交 采购订单 查询 需要 如何 更新 入库 到货 后 库存 显示 不足 变化 材料 生产 数量 焊缝 质检 什么时候 到 负责人 问题 订单 账号 我们 在 哪 这 那 有 到了 多少 一直 拒绝 没有变化 没更新 不明白 没有更新'.split(' ');
const phrasesCN=[...new Set([...han,...extraChinese])].sort((a,b)=>b.length-a.length);
function filteredQuestion(q){
 const terms=[];
 for(let w of norm(q).match(/[a-z]+|[\u3400-\u9fff]+/g)||[]){
  if(/^[a-z]+$/.test(w)){
   if(extraEnglish.has(w)||naturalWords.has(w)||vocabulary.has(w)||cues.includes(w)||stop.has(w))terms.push(w);
  }else{
   let line='';
   while(w){const piece=phrasesCN.find(v=>w.startsWith(v));if(piece)line+=piece;w=w.slice(piece?.length||1)}
   if(line)terms.push(line);
  }
 }
 return terms.join(' ').slice(0,500);
}
function generationRoute(q,role,prior='',retry=false){
 // Use topic identifiers for permission checks, UI feedback and short follow-ups
 // only. No local answer, approved wording or classifier prediction is sent.
 const r=generationMatch(q,role,prior);
 const blocked={...r,cloud:false};
 if(typeof q!=='string'||!q.trim()||q.length>500||confidential.test(q)||['unrelated','private'].includes(r.kind)||localTopics.has(r.ids[0]))return blocked;
 if(r.kind==='fixed'&&!retry)return blocked;
 const n=norm(q);
 const extra=/\b(?:welds?|welded|seams?|warehouse|inventory|approval|assignments?|dashboard|progress|purchase|factory|delivery|production|status|workplace|deadlines?|handover|cargolink|requisitions?|shipping|supplier|dispatch|shipment|freight|consignment|approvals?|inspections?|inquiry|manufacturing|vessel)\b|质检|入库|库存|焊缝|检验|订单|采购|进度|交货|订单|报关|出库|运输|交接|材料|货物/.test(n);
 if(!r.cloud&&!extra&&r.kind!=='fixed')return blocked;
 let question=filteredQuestion(q);
 if(r.kind==='fixed')question=({identity:'Who are you?',creator:'Who built this assistant?',engine:'What AI are you?',capabilities:'What can you do?',learning:'How do I rate an answer?'})[r.ids[0]];
 if(r.kind==='greeting')question='Hello';
 if(!question&&r.cloud)question=r.terms.join(' ');
 if(!question)return blocked;
 return {...r,ids:r.ids.length?r.ids:['about'],role:Object.hasOwn(home,role)?role:'Staff',question,cloud:true,rephrase:!!retry};
}
function autoAnswer(q,role,prior='',classifier=baseClassifier){
 const local=routeHelp(q,role,prior,false,classifier);
 const remote=generationRoute(q,role,prior);
 const n=norm(q);
 const problem=/\b(?:why|not|cannot|isn t|wasn t|doesn t|didn t|unable|missing|stuck|disappeared|problem|trouble|error|wrong|still|won t|what if|what happens if|difference|instead|versus|explain|more detail|what about|i tried|i already|how come|if|but)\b|为什么|为何|怎么回事|没法|没[有变]|没用|不见|找不到|不行|无法|不能|卡住|已经|还是|区别|如果|解释|报错|但是/.test(n);
 const compound=local.ids.length>1&&(/\b(?:then|after|before|and|or)\b|然后|之后|之前|同时|还是|或者/.test(n)||n.split(' ').length>13||n.length>85);
 const vague=(!local.ids.length||['about','flow','dashboard'].includes(local.ids[0])&&!/what is (?:the )?cargo ?link|workflow|流程|什么是|dashboard|仪表板/.test(n));
 const needCloud=remote.cloud&&local.kind!=='greeting'&&remote.kind!=='intro'&&
  !(local.learned&&local.custom)&&(problem||compound||(!local.learned&&vague)||!!remote.context&&simpleFollow.test(n));
 return {local,remote,needCloud};
}

// Isolated from the workspace DOM, messaging and persistence logic.
const host=document.createElement('div');host.id='cargo-support';host.hidden=true;document.body.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML="<style>\n:host{all:initial;position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:99;color:#f7f5ff;font:14px/1.5 -apple-system,BlinkMacSystemFont,\"Segoe UI\",\"Microsoft YaHei\",Arial,sans-serif;color-scheme:dark}\n*{box-sizing:border-box} [hidden],:host([hidden]){display:none!important}\nbutton,textarea,input{font:inherit;color:inherit}button{cursor:pointer;border:1px solid #ffffff26;background:#ffffff0b;border-radius:13px;padding:9px 12px;line-height:1.35}\nbutton:hover{background:#ffffff19;border-color:#c4b5fd99}button:disabled{opacity:.55;cursor:default}\n:focus-visible{outline:2px solid #c4b5fd;outline-offset:2px}\n\nsvg{width:20px;height:20px;vertical-align:middle;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n.mark{color:#d2c6ff}section{width:min(396px,calc(100vw - 32px));height:min(625px,calc(100dvh - 46px));display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(145deg,#282342,#17142b);border:1px solid #58497e;border-radius:24px;box-shadow:0 24px 70px #0006}\nheader,.row,.tools,.summary{display:flex;align-items:center;gap:9px}\nheader{padding:16px;border-bottom:1px solid #ffffff1a}\n.mark{border:1px solid #b7a4ff44;background:#a995ff19;border-radius:14px;display:grid;place-items:center;width:40px;height:40px}\nheader b{font-size:16px}#switchLang{font-size:12px;color:#e2daff;border:1px solid #b59eff55;min-width:42px;white-space:nowrap}\n@media(max-width:385px){header{gap:4px;padding:12px}.mark{display:none}}.grow{flex:1;min-width:0}\nheader button{padding:7px;background:transparent;border-color:transparent}\nsmall,.note{display:block;color:#c5bddf;font-size:12px}\n#chat,#manage{flex:1;min-height:0;display:flex;flex-direction:column}\n#log,#options{position:relative;flex:1;overflow:auto;padding:17px;scrollbar-width:thin;overscroll-behavior:contain}\nh2{font-size:21px;letter-spacing:-.45px;line-height:1.25;margin:10px 0 7px}\np{margin:5px 0 13px;color:#dbd6ef}\n.eyebrow{color:#c2b2ff;font-weight:600;font-size:11px;letter-spacing:1.35px;text-transform:uppercase}\n.topic{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;margin:8px 0;padding:12px 13px}\n.topic::after{content:'›';font-size:19px;line-height:1;color:#c6b6ff}\n.msg{max-width:96%;margin:11px 0;padding:12px 14px;border-radius:16px 16px 16px 4px;background:#322b50;border:1px solid #b7a4ff30;white-space:pre-line;overflow-wrap:anywhere}\n.msg.mine{background:linear-gradient(130deg,#e2daff,#c5b7ff);color:#1b153c;margin-left:auto;width:fit-content;border-radius:16px 16px 4px 16px}\n.msg b{display:block;margin-bottom:5px;color:#d8ccff}\n.msg small{margin-top:8px}.related{display:flex;flex-wrap:wrap;gap:6px}\n.related button{font-size:12px;color:#daccff;border-color:#b59eff55;border-radius:17px}\nfooter{padding:11px 15px 14px;border-top:1px solid #ffffff14}\n.tools{justify-content:space-between;margin-bottom:8px}\n#clear,#back{border:none;color:#ccbfff;font-size:12px;background:none;padding:3px 0}\nform.box{border-radius:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:6px;border:1px solid #5b527c;background:#15122b;padding:8px}\ntextarea{resize:none;width:100%;min-width:0;height:46px;padding:4px;background:none;border:none;outline:none!important;line-height:1.4}\ntextarea::placeholder{color:#aba3c8}form.box:focus-within{border-color:#c4b5fd}\n.primary{background:linear-gradient(130deg,#e2daff,#bcaeff);color:#1b153c;font-weight:600;border:0}.primary:hover{background:#e2daff}\n .sendrow{display:flex;align-items:stretch;gap:8px}\n.sendrow button{display:inline-flex;justify-content:center;align-items:center;gap:7px;min-height:38px;padding:8px 10px;font-size:13px;font-weight:600;border-radius:11px}\n.sendrow svg{height:17px;width:17px;flex-shrink:0}\n#send{flex:1;width:100%;min-height:42px;font-size:14px;background:linear-gradient(115deg,#e4ddff,#bcaaff);color:#22183f}\n#send:hover:enabled{background:#e6dfff}\n#send:disabled{opacity:.68}\n#send .arrow{width:15px;height:15px;margin-left:3px}\n@media(max-width:365px){.sendrow button{padding:8px 5px;font-size:12px;gap:5px}#send .arrow{display:none}}\n.msg.generated{background:#372e59;border-color:#7661aa}\n.msg.generated small{color:#e2d8ff;font-weight:600}\n.msg small.why{border-top:1px solid #b7a4ff30;padding-top:7px;color:#f0dcba}\n#tip{display:flex;justify-content:space-between;gap:6px;margin:7px 1px 0;font-size:11px;color:#bdb5d6}\nlabel{display:flex;align-items:center;gap:9px;font-size:13px;margin:9px 0}\ninput[type=checkbox]{width:17px;height:17px;accent-color:#a995ff;flex-shrink:0}\ninput[type=number]{width:83px;background:#15122b;border:1px solid #ffffff3d;border-radius:8px;padding:6px}\n.summary{margin:14px 0;align-items:stretch}.summary>div{flex:1;background:#ffffff0c;border:1px solid #ffffff1c;border-radius:13px;padding:10px}.summary b{display:block;font-size:20px}\n#options h3{font-size:15px;margin:16px 0 4px}#options form{border-bottom:1px solid #ffffff26;padding-bottom:14px}\n#options form label span{flex:1}.member{padding:10px 0;border-bottom:1px solid #ffffff14;overflow-wrap:anywhere}\n#notice{color:#ded5ff;padding:0 16px;font-size:13px}#notice:not(:empty){padding-top:9px}\n.demo{margin:12px 0;padding:13px;border-radius:15px;border:1px solid #a995ff55;background:#a995ff0d}\n.demo b{color:#e2daff}.demo small{margin-top:5px;color:#d5cfee}.demo button{margin:10px 8px 0 0;font-size:13px}\na{color:#c4b5fd}\n@media(max-width:540px){:host{right:10px;bottom:max(10px,env(safe-area-inset-bottom))}section{width:calc(100vw - 20px);height:min(650px,calc(100dvh - 20px));border-radius:20px}textarea{font-size:16px}}\n\n.topic{background:#a995ff0f;border-color:#ae9afd40}\n.topic:hover,.related button:hover{background:#a995ff26;border-color:#a995ff99}\n#log,#options{scrollbar-color:#695c91 transparent}\n#clear{flex:none}#status{line-height:1.35}\n#clear:hover,#back:hover{text-decoration:underline}\nfooter{background:#19152d88}\nform.box:focus-within{box-shadow:0 0 0 3px #a995ff1c}\n.quota{margin:13px 0;padding:14px;border-radius:16px;background:#ab94ff12;border:1px solid #a995ff66}\n.quota strong{color:#e1d7ff;font-size:14px}\n.quota progress{display:block;width:100%;height:6px;border:0;border-radius:99px;overflow:hidden;background:#514368;accent-color:#c2adff;margin:10px 0}\n.quota progress::-webkit-progress-bar{background:#514368}\n.quota progress::-webkit-progress-value{background:#c2adff;border-radius:99px}\n.quota .resetAll{display:block;width:100%;background:#413461;color:#f5f1ff;border:1px solid #a995ff99;font-weight:600;margin:11px 0 8px}\n.quota .resetAll:enabled:hover{background:#554389}\n.quota small+small{margin-top:5px}\n.votes{display:flex;gap:5px;align-items:center;flex-wrap:wrap;font-size:11px;color:#dccfff;margin-top:10px}\n.votes button{padding:5px 8px;color:#e1d9ff;border-radius:10px;font-size:11px}\n.learnForm{margin-top:10px;white-space:normal}\n.learnForm textarea,.learnForm select{font:inherit;color:inherit;width:100%;max-width:100%;display:block;background:#17152d;border:1px solid #6c608a;padding:9px;border-radius:10px;margin:9px 0;font-size:13px}\n.learnForm textarea{height:66px;resize:vertical;outline-offset:2px}\n.learnForm textarea:focus,.learnForm select:focus{border-color:#c4b5fd;box-shadow:0 0 0 2px #a995ff33}\n.learnForm button,.example button{font-size:12px;margin:3px 6px 2px 0}\n.example{padding:10px 0;border-top:1px solid #ffffff20;overflow-wrap:anywhere}\n.example small{margin:4px 0}\n.editor textarea{height:86px}\n.training{margin-top:15px;color:#e4daff}\n/* Role-specific welcome and searchable topic directory. */\n#log.start{display:flex;flex-direction:column;padding:15px 17px 17px;gap:14px}\n.welcome{flex:none}\n.welcomeTitle,.topicHead{display:flex;align-items:center}\n.welcomeTitle{justify-content:space-between;gap:8px}\n.welcome h2{font-size:22px;line-height:1.25;margin:0;letter-spacing:-.6px}\n.welcome p{font-size:13px;margin:3px 0 0;color:#cdc6e4;line-height:1.45}\n.detailsToggle{display:grid;place-items:center;background:transparent;border:0;border-radius:50%;color:#baafd8;padding:5px;width:30px;height:30px}\n.detailsToggle svg{width:18px;height:18px}\n.detailsToggle:hover,.detailsToggle[aria-expanded=true]{background:#bba2ff21;color:#f3efff}\n.usageDetail{margin-top:9px;border-left:2px solid #ab92ee;padding:2px 10px;color:#d6cee9;font-size:12px}\n.quickGrid{flex:1 0 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:9px}\n.quickGrid .tile{position:relative;flex-direction:column;align-items:flex-start;justify-content:center;gap:8px;margin:0;min-height:72px;background:linear-gradient(120deg,#b39af713,#c4aaff09);border:1px solid #bfaeff38;border-radius:15px;padding:10px 13px;font-size:13px;font-weight:600;color:#f4f1ff;line-height:1.25;letter-spacing:-.1px;transition:background .15s,border-color .15s}\n.quickGrid .tile::after{content:'';position:absolute;right:15px;top:18px;border:solid #a69cc3;border-width:1.5px 1.5px 0 0;width:5px;height:5px;transform:rotate(45deg)}\n.tileIcon{display:grid;place-items:center;color:#c5afff}\n.tileIcon svg{width:21px;height:21px;stroke-width:1.7}\n.tile:nth-child(2) .tileIcon,.tile:nth-child(5) .tileIcon{color:#98dfd6}\n.tile:nth-child(3) .tileIcon{color:#a4c9ff}\n.tile:nth-child(4) .tileIcon{color:#f1bf9f}\n.quickGrid .browse{background:#aa8bff17;border-color:#b49aff50}\n.tileText{max-width:100%;overflow-wrap:anywhere}\n.quickGrid .tile:hover,.quickGrid .tile:focus-visible{background:#b79afd27;border-color:#bba5ff99}\n.quickGrid .tile:active{background:#ad8bff38}\n#log.directory{padding:0 16px 12px;scroll-padding-top:101px}\n.topicHead{position:sticky;top:0;z-index:1;background:#231e3b;flex-wrap:wrap;gap:9px;padding:10px 0 12px;border-bottom:1px solid #ffffff14}\n.topicHead strong{font-size:16px}\n.goBack{color:#ddceff;font-size:13px;padding:6px 10px}\n.goBack::before{content:'‹';margin-right:5px;font-size:16px;line-height:1}\n.topicSearch{width:100%;height:39px;background:#15122b;border:1px solid #675989;color:#f6f2ff;border-radius:11px;padding:7px 12px;font-size:14px}\n.topicSearch::placeholder{color:#c1b7d7}\n.topicList h3{margin:16px 0 7px;letter-spacing:.8px}\n.topicList .topic{padding:11px 12px;margin:6px 0;font-size:13px}\n.topicList p{margin:16px 0;font-size:14px}\n#status{font-variant-numeric:tabular-nums}\n@media(max-width:540px){.topicSearch{font-size:16px}}\n@media(max-width:365px),(max-height:655px){\n #log.start{padding:12px;gap:10px}\n .welcome h2{font-size:20px}\n .quickGrid{gap:7px}\n .quickGrid .tile{padding:9px 10px;min-height:64px;gap:6px;font-size:12.5px}\n .quickGrid .tile::after{top:15px;right:12px}\n .welcome p{font-size:12px}\n header{padding:11px 13px}\n footer{padding:9px 12px 10px}\n form.box textarea{height:37px}\n #tip{margin-top:5px}\n}\n@media(max-width:345px){\n .quickGrid{grid-auto-rows:auto}\n .quickGrid .tile{font-size:12px;min-height:59px;gap:4px;padding:7px 8px}\n .welcome p{font-size:12px}\n .tileIcon svg{height:19px;width:19px}\n}\n@media(max-height:545px){\n #log.start{padding:10px 12px}\n .quickGrid{grid-auto-rows:auto}\n .quickGrid .tile{flex-direction:row;align-items:center;justify-content:flex-start;padding:8px;min-height:46px}\n .quickGrid .tile::after{display:none}\n .tileIcon svg{width:17px;height:17px}\n .welcome p{display:none}\n}\n/* The assistant panel tracks the visible area, including keyboard changes. */\n@media (max-width:620px),(max-width:1000px) and (max-height:540px) and (pointer:coarse){\n :host{position:fixed;inset:auto;left:0;top:var(--cl-top,0);width:100%;height:var(--cl-height,100dvh);\n   padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left))!important;\n   box-sizing:border-box;background:#090615aa;display:grid;place-items:center;z-index:105}\n section{width:min(100%,680px);height:100%;min-height:0;max-height:100%;border-radius:20px;overflow:auto}\n :host{grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr)}\n header{flex:none;gap:4px;padding:10px}\n header button{display:grid;place-items:center;min-width:40px;min-height:40px;padding:5px}\n header b{font-size:15px}\n header small{font-size:11.5px;overflow-wrap:anywhere}\n #log,#options{overflow-wrap:anywhere;min-height:0}\n #chat,#manage{min-height:170px}\n #chat{min-height:255px}\n #tip span:first-child{min-width:0}\n #count{flex:none}\n textarea,input,.topicSearch,.learnForm textarea,.learnForm select{font-size:16px!important}\n .summary{flex-wrap:wrap}.summary>div{min-width:80px}\n #log.start{overflow-y:auto;justify-content:flex-start}\n #log.start>*{flex-shrink:0}\n .quickGrid .tile{overflow-wrap:anywhere;min-width:0;height:auto}\n footer{flex:none;padding:9px 12px}\n}\n@media(max-width:360px){header{gap:2px;padding:8px}header b{font-size:14px}}\n@media(max-height:540px),(max-width:1000px) and (orientation:landscape) and (pointer:coarse){\n header{padding:5px 9px}\n footer{padding:6px 10px}\n .tools{margin-bottom:4px}\n form.box{grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:4px}\n #send{width:auto;min-height:40px}\n #send .arrow{display:none}\n #chat{min-height:200px}\n}\n</style>\n<button id=\"launch\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10 3Q10 11 2 12Q10 13 10 21Q11 13 18 12Q11 11 10 3ZM19 2v6m-3-3h6\"/></svg><span>CargoLink AI</span></button>\n<section hidden role=\"dialog\" aria-label=\"CargoLink AI\">\n<header><div class=\"mark\"></div><div class=\"grow\"><b>CargoLink AI</b><small id=\"sub\"></small></div>\n<button id=\"switchLang\" type=\"button\">中文</button>\n<button id=\"gear\" hidden><svg viewBox=\"0 0 24 24\"><path d=\"M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11\"/><circle cx=\"10\" cy=\"6\" r=\"2\"/><circle cx=\"15\" cy=\"12\" r=\"2\"/><circle cx=\"8\" cy=\"18\" r=\"2\"/></svg></button>\n<button id=\"close\"><svg viewBox=\"0 0 24 24\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg></button></header>\n<div id=\"chat\">\n<div id=\"log\" role=\"log\" aria-live=\"polite\"></div>\n<footer>\n<div class=\"tools\"><small id=\"status\" class=\"grow\" role=\"status\"></small><button id=\"clear\"></button></div>\n<form class=\"box\"><textarea rows=\"2\" maxlength=\"500\" required autocomplete=\"off\" spellcheck=\"false\"></textarea>\n<div class=\"sendrow\">\n<button class=\"primary\" id=\"send\" type=\"submit\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10 3Q10 11 2 12Q10 13 10 21Q11 13 18 12Q11 11 10 3ZM19 2v6m-3-3h6\"/></svg><span id=\"sendLabel\"></span><svg class=\"arrow\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 12h16m-7-7 7 7-7 7\"/></svg></button>\n</div></form>\n<div id=\"tip\"><span></span><span id=\"count\">0/500</span></div>\n</footer></div>\n<div id=\"manage\" hidden><div id=\"notice\" role=\"status\"></div><div id=\"options\"></div></div>\n</section>\n";
const el=s=>root.querySelector(s),pane=el('section'),log=el('#log'),box=el('textarea');
el('.mark').append(el('#launch svg').cloneNode(true));
// Only the launcher belongs in the header. Keep the panel independent of its overflow.
const launcher=el('#launch');
launcher.id='clAssistantButton';
launcher.type='button';
launcher.hidden=true;
launcher.setAttribute('aria-haspopup','dialog');
launcher.setAttribute('aria-expanded','false');
document.querySelector('#systemPage .adminActions').prepend(launcher);
const phonePanel=matchMedia('(max-width:620px), (max-width:1000px) and (max-height:540px) and (pointer:coarse)');
function fitPanel(){
 if(pane.hidden)return;
 const screen=window.visualViewport;
 const mobile=phonePanel.matches;
 document.getElementById('systemPage').inert=mobile;
 pane.setAttribute('aria-modal',String(mobile));
 host.style.setProperty('--cl-height',(screen?.height||innerHeight)+'px');
 host.style.setProperty('--cl-top',(screen?.offsetTop||0)+'px');
}
function hidePanel(){
 pane.hidden=host.hidden=true;
 launcher.setAttribute('aria-expanded','false');
 document.getElementById('systemPage').inert=false;
}
window.visualViewport?.addEventListener('resize',fitPanel);
window.visualViewport?.addEventListener('scroll',fitPanel);
phonePanel.addEventListener('change',fitPanel);
let profile=null,zh=0,prev='',messages=[],pending=false,epoch=0,info={},adminData=null,locked=false;
const tr=(en,cn)=>zh?cn:en;
const addNode=(parent,tag,cls,text)=>{
 const item=document.createElement(tag);if(cls)item.className=cls;if(text!=null)item.textContent=text;parent.append(item);return item;
};
function button(parent,cls,title,fn){
 const b=addNode(parent,'button',cls,title);b.type='button';b.onclick=fn;return b;
}
function name(s,value){el(s).title=value;el(s).setAttribute('aria-label',value)}
const labels={'Admin':'管理员','Admin / GM':'管理员／总经理','General Manager':'总经理',HR:'人事',Sales:'销售',Client:'客户',Manufacturing:'生产',Procurement:'采购','Quality Assurance':'质检',Logistics:'物流',Staff:'员工',All:'所有账户'};
const roleName=r=>zh?(labels[r]||r):r;
let adminNote=null,readDraft=null,showAll=false;
function setNotice(en,cn){adminNote=[en,cn];el('#notice').textContent=adminNote[zh]}
function unavailable(){
 const opt=el('#options');opt.replaceChildren();back(opt);button(opt,'topic',tr('Reload','刷新'),()=>manage());
}
function localise(){
 zh=Number(document.documentElement.lang.startsWith('zh'));
 el('#switchLang').textContent=tr('中文','EN');
 name('#switchLang',tr('Switch CargoLink to Chinese','切换 CargoLink 至英文'));
 if(adminNote)el('#notice').textContent=adminNote[zh];
 launcher.title=tr('Open CargoLink AI','打开 CargoLink AI');launcher.setAttribute('aria-label',launcher.title);name('#gear',tr('AI management','AI 管理'));
 name('#close',tr('Close','关闭'));name('#send',tr('Ask CargoLink AI','询问 CargoLink AI'));
 box.placeholder=profile?.role==='Manufacturing'?tr('How do I request materials?','如何申请采购材料？'):tr('How do I use CargoLink?','如何使用 CargoLink？');name('textarea',box.placeholder);
 el('#clear').textContent=tr('Clear chat','清空对话');
 el('#tip span').textContent=tr('Leave out passwords and company details.','请勿输入密码和公司资料。');
 if(profile){el('#sub').textContent=roleName(profile.role)+'  ·  '+tr('System help','系统帮助');paint();update();if(!el('#manage').hidden){if(adminData){if(learning)drawLearning();else drawAdmin(readDraft?.())}else if(!locked)unavailable()}}
}
const notices={
 limit:['Daily limit reached','已达每日上限'],
 budget:['AI requests unavailable today','今日 AI 请求额度已用完'],
 quota:['AI limit reached. Try again later','AI 配额暂时用完，请稍后再试'],
 key:['Ask Admin to check the AI key','请联系管理员检查 AI 密钥'],
 model:['Ask Admin to check the AI model','请联系管理员检查 AI 模型'],
 request:['The AI service rejected the request','AI 服务拒绝了请求'],
 provider:['AI service unavailable','AI 服务暂不可用'],
 timeout:['AI request timed out','AI 请求超时'],
 network:['Unable to connect. Reopen to retry','连接失败，请重新打开'],
 disabled:['AI is switched off','AI 已关闭'],
 denied:['AI access disabled for this account','此账户的 AI 权限已关闭'],
 demo:['Singapore demo required in this tab','需在本标签页启动新加坡演示'],
 client:['Client account','客户账户'],
 uncertain:['AI could not confirm an answer','AI 无法确认答案'],
 local:['This topic stays on your device for privacy.','为保护隐私，此问题仅在本机处理。'],
 off:['AI is unavailable for this account','此账户暂时无法使用 AI'],
 offline:['Offline demo','离线演示']
};
function recordStatus(data){info=data}
function update(){
 const local=notices[info.mode];
 el('#status').textContent=local?tr('CargoLink AI · ','CargoLink AI · ')+local[zh]:info.available?
  tr('CargoLink AI · '+Math.max(0,info.cap-info.used)+' of '+info.cap+' left today','CargoLink AI · 今日剩余 '+Math.max(0,info.cap-info.used)+' / '+info.cap):
  tr('CargoLink AI · Built-in answers','CargoLink AI · 内置回答');
 el('#count').textContent=box.value.length+'/500';
 el('#sendLabel').textContent=pending?tr('Asking…','正在提问…'):tr('Ask CargoLink AI','询问 CargoLink AI');
 el('#send').disabled=pending;el('#clear').disabled=pending;

}
let classify=baseClassifier,learning=false,editing=null,settingsDraft=null;
function pickGuide(parent,value,change){
 const choice=addNode(parent,'select','topicChoice');
 choice.setAttribute('aria-label',tr('Correct guide','正确指南'));
 const empty=addNode(choice,'option','',tr('Choose the right guide','选择匹配的指南'));empty.value='';
 for(const g of Object.values(guides))if(validLabel(g.id)){
  const opt=addNode(choice,'option','',g.title[zh]);opt.value=g.id;
 }
 choice.value=value||'';choice.onchange=()=>change(choice.value);return choice;
}
function textField(parent,label,value,max,change){
 const f=addNode(parent,'textarea','learnText');f.value=value||'';f.maxLength=max;
 f.placeholder=label;f.setAttribute('aria-label',label);f.oninput=()=>change(f.value);
 return f;
}
function drawFeedback(d,row){
 if(info.mode==='offline'||['unrelated','private','greeting','intro'].includes(row.kind)||(!row.id&&row.kind!=='clarify'))return;
 const strip=addNode(d,'div','votes');
 if(row.helpful===undefined){
  for(const [yes,label] of [[true,tr('Helpful','有帮助')],[false,tr('Not helpful','没帮助')]]){
   const vote=button(strip,yes?'yes':'no',label,()=>voteOn(row,yes));
   if(!yes&&!row.retried&&retryPlan(row).cloud)vote.title=tr('Try another explanation using one available request','使用一次可用额度重新解释');
   vote.disabled=!!row.saving;
  }
 }else addNode(strip,'span','',tr('Thanks for rating','感谢反馈'));
 if(row.helpful===false&&!row.retried&&row.note&&retryPlan(row).cloud&&info.available){
  button(strip,'retry',tr('Try again','再试一次'),()=>tryAnother(row));
 }
 if(row.error)addNode(d,'small','why',row.error[zh]);
}
function openLearning(){
 if(profile?.role!=='Admin'||!adminData||locked)return;
 settingsDraft=readDraft?.();learning=true;editing=null;setNotice('','');drawLearning();
}
async function teach(action,params){
 if(locked||profile?.role!=='Admin'||!learning)return;
 const version=epoch,view=adminData;locked=true;
 el('#options').inert=true;setNotice('Saving…','正在保存…');
 try{
  const data=await api(action,{...params,confirmed:true});
  if(version!==epoch||view!==adminData||!learning)return;
  if(!data.saved)throw Error();
  Object.assign(adminData,data);editing=null;
  classify=trainLocal(data.samples.filter(x=>x.approved));
  setNotice(action==='removeExample'?'Example removed.':'Published. Reopen help to refresh other sessions.',action==='removeExample'?'已移除示例。':'已发布。其他用户重新打开助手即可更新。');drawLearning();
 }catch{
  if(version===epoch&&view===adminData)setNotice('Unable to save. Check for a duplicate or stale example. Reopen management to refresh.','无法保存，请检查重复或过期的示例。重新打开管理页面以刷新。');
 }finally{if(version===epoch){locked=false;el('#options').inert=false}}
}
function drawLearning(){
 if(!adminData||profile?.role!=='Admin')return;
 const opt=el('#options'),samples=adminData.samples||[],ratings=adminData.ratings||[];
 opt.replaceChildren();opt.scrollTop=0;
 button(opt,'',tr('‹  AI management','‹  AI 管理'),()=>{learning=false;editing=null;setNotice('','');drawAdmin(settingsDraft);settingsDraft=null}).id='back';
 addNode(opt,'h2','',tr('Feedback & learning','反馈与学习'));
 if(editing){
  const part=addNode(opt,'div','learnForm editor');
  addNode(part,'small','',tr('Everyone can see published examples. Remove private details and check both languages before publishing.','所有用户都能查看已发布的示例。请先删除隐私信息并检查双语内容。'));
  textField(part,tr('Example question','示例问题'),editing.phrase,140,v=>editing.phrase=v);
  pickGuide(part,editing.topic,v=>editing.topic=v);
  addNode(part,'small','',tr('Optional local reply. Leave both fields blank to use the selected guide.','可选的本地回答。不填双语内容时使用所选指南。'));
  textField(part,'English',editing.en,400,v=>editing.en=v);
  textField(part,'简体中文',editing.zh,400,v=>editing.zh=v);
  button(part,'primary publish',tr('Publish example','发布示例'),()=>{
   if(!safeExample(editing.phrase)||!validLabel(editing.topic)||!validPair(editing.en,editing.zh)){
    setNotice('Choose a guide and a general question. Provide both languages or leave both blank.','请选择指南并输入通用问题。回答请填写中英双语，或同时留空。');return;
   }
   if(confirm(tr('Publish this question and its approved local answer to all accounts?','向所有账户发布此问题和审核后的本地回答？')))return teach('publishExample',editing);
  });
  button(part,'',tr('Cancel','取消'),()=>{editing=null;setNotice('','');drawLearning()});
  return;
 }
 addNode(opt,'p','',tr('Review ratings and teach the built-in assistant new ways to recognise questions.','查看评分，帮助内置助手学习新的提问方式。'));
 button(opt,'primary addExample',tr('Add training example','新增训练示例'),()=>{editing={phrase:'',topic:'',en:'',zh:''};setNotice('','');drawLearning()});
 for(const published of [false,true]){
  const group=samples.filter(x=>x.approved===published);
  addNode(opt,'h3','',tr(published?'Published':'Awaiting review',published?'已发布':'待审核')+' · '+group.length);
  for(const x of group){
   const d=addNode(opt,'div','example');
   addNode(d,'b','',x.phrase);addNode(d,'small','',guides[x.topic]?.title[zh]||'');
   button(d,'review',published?tr('Edit','编辑'):tr('Review','审核'),()=>{editing={id:x.id,revision:x.revision,phrase:x.phrase,topic:x.topic,en:x.en,zh:x.zh};setNotice('','');drawLearning()});
   button(d,'remove',published?tr('Unpublish','取消发布'):tr('Dismiss','删除'),()=>{
    if(confirm(tr('Remove this example?','确定删除此示例？')))return teach('removeExample',{id:x.id,revision:x.revision});
   });
  }
 }
 addNode(opt,'h3','',tr('Ratings by topic','各主题评分'));
 addNode(opt,'small','',tr('Latest vote per account, topic and source.','每个账户、主题及来源保留最新评分。'));
 for(const x of ratings){
  const d=addNode(opt,'div','example');
  addNode(d,'b','',guides[x.topic]?.title[zh]||tr('Unmatched questions','未匹配的问题'));
  addNode(d,'small','',(x.source==='generated'?tr('AI answer','AI 生成'):tr('CargoLink AI · Built-in answer','CargoLink AI · 内置回答'))+' · '+tr(x.good+' helpful · '+x.bad+' not helpful',x.good+' 有帮助 · '+x.bad+' 没帮助'));
 }
}
// Short labels belong to the launcher only. Opened answers keep their full titles.
const shortcuts={
 account:['Staff accounts','员工账户','M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9 4a3.5 3.5 0 1 0 .01 0M16 4.5a3.5 3.5 0 0 1 0 6.5m2 3a4 4 0 0 1 3 4v2'],
 undo:['Undo an update','撤销更新','M4 5v6h6M4 11a8.5 8.5 0 1 1 2 8'],
 ai:['AI help & limits','助手与额度','M10 3Q10 11 2 12Q10 13 10 21Q11 13 18 12Q11 11 10 3ZM19 2v6m-3-3h6'],
 start:['New project','新建项目','M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6-5h6m-3-3v6'],
 confirm:['Confirm project','确认项目','M21 12a9 9 0 1 1-9-9c1.5 0 3 .4 4 1M8 11l4 4 9-10'],
 code:['Client code','客户验证码','M8 3 5 21M18 3l-3 18M3 9h18M2 15h18'],
 bind:['Link a project','绑定项目','M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19'],
 track:['Track shipment','查询运输进度','M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM12 7a3 3 0 1 0 .01 0'],
 materials:['Request materials','申请采购材料','M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5'],
 work:['Update production','更新生产进度','M3 21V4h4l1 9 6-5v5l7-5v13ZM7 17h1m3 0h1m3 0h1'],
 pickup:['Confirm pickup','确认提货','M3 16V5h12v11H9M15 9h4l3 4v3h-1M6 15a2.5 2.5 0 1 0 .01 0m12-.01a2.5 2.5 0 1 0 .01 0M6 10l2 2 4-4'],
 po:['Purchase orders','采购订单','M6 3h12a1 1 0 0 1 1 1v18l-3-2-4 2-4-2-3 2V4a1 1 0 0 1 1-1Zm3 5h6m-6 4h6m-6 4h3'],
 receipt:['Confirm receipt','确认收货','M3 8l9-5 9 5-9 5ZM3 8v9l9 5V13m4 4 2 2 4-5'],
 inventory:['Check inventory','查看库存','M3 5h18v4H3zM5 9v11h14V9m-9 5h4'],
 qa:['Book inspection','安排质检','M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4'],
 fail:['Failed inspection','质检未通过','M12 3a9 9 0 1 0 .01 0M12 8v5m0 3v.2'],
 tasks:['Pending tasks','待办任务','M9 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3M9 3h6v4H9ZM8 14l3 3 5-6'],
 booking:['Shipping details','订舱资料','M4 17l-2-5 10-3 10 3-2 5M5 11V6h14v5m-7-5V3m0 6v8M2 20q3 3 5 0 5 3 10 0 2 3 5 0'],
 delivery:['Customs & delivery','清关与交付','M14 3H5v18h9M14 3v6h6l-6-6ZM9 12h3m-3 4h2m3 1 3 3 5-6'],
 gm:['Office projects','办公室项目','M3 21h18M5 21V3h10v18m0-12h4v12M9 7h2M9 11h2M9 15h2'],
 report:['Download report','下载报告','M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4'],
 org:['Organisation chart','组织架构','M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM6 16v-4h12v4M12 8v4'],
 calendar:['Calendar events','日历活动','M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-9 3v4m-2-2h4'],
 notify:['Notifications','通知','M5 10a7 7 0 1 1 14 0q0 5 2 7H3q2-2 2-7ZM10 20q2 3 4 0'],
 password:['Change password','修改密码','M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM12 14v3'],
 flow:['Project workflow','项目流程','M3 3h6v6H3zM15 15h6v6h-6zM9 6h7a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h7'],
 all:['All topics','全部主题','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z']
};
const topicGroups=[
 ['Projects & clients','项目与客户','flow start confirm code bind track tasks assign undo report dashboard'],
 ['Production & purchasing','生产与采购','materials work po receipt inventory'],
 ['Quality & logistics','质检与物流','qa fail booking pickup delivery'],
 ['Workspace','工作区','calendar notify chat edit files org sync lang'],
 ['Accounts & roles','账户与职责','account password logout gm '+Object.keys(guides).filter(k=>k.startsWith('role')).join(' ')],
 ['About CargoLink','关于 CargoLink','about ai identity engine capabilities learning creator']
];
let topicQuery='';
function browseTopics(){
 showAll=true;topicQuery='';paint();
 if(!globalThis.matchMedia?.('(pointer: coarse)').matches)log.querySelector?.('.topicSearch')?.focus();
}
function exitTopics(){
 showAll=false;topicQuery='';paint();
 log.querySelector?.('.browse')?.focus();
}
function drawTopics(){
 const head=addNode(log,'div','topicHead');
 const goBack=button(head,'goBack',tr('Back','返回'),exitTopics);
 goBack.setAttribute('aria-label',tr('Back to assistant','返回助手'));
 addNode(head,'strong','',tr('All topics','全部主题'));
 const search=addNode(head,'input','topicSearch');
 search.type='search';search.autocomplete='off';search.maxLength=80;
 search.placeholder=tr('Search topics','搜索主题');search.setAttribute('aria-label',search.placeholder);
 search.value=topicQuery;
 const list=addNode(log,'div','topicList');
 const draw=()=>{
  list.replaceChildren();log.scrollTop=0;
  const words=topicQuery.toLowerCase().trim().split(/\s+/);
  let total=0,first;
  for(const [en,cn,keys] of topicGroups){
   const matches=keys.split(' ').filter(id=>{
    const label=[...guides[id].title,...(shortcuts[id]||[]).slice(0,2),en,cn].join(' ').toLowerCase();
    return words.every(word=>label.includes(word));
   });
   if(!matches.length)continue;
   addNode(list,'h3','eyebrow',tr(en,cn));
   for(const id of matches){
    const item=button(list,'topic',guides[id].title[zh],()=>openGuide(id));
    if(total===0)first=item;
    total++;
   }
  }
  if(!total)addNode(list,'p','',tr('No matching topics. Try another word or ask below.','没有匹配的主题。请换个关键词，或直接在下方提问。'));
  search.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&first){e.preventDefault();first.onclick()}};
 };
 search.oninput=()=>{topicQuery=search.value;draw()};draw();
}
function quickStart(topics){
 const intro=addNode(log,'div','welcome');
 const line=addNode(intro,'div','welcomeTitle');
 addNode(line,'h2','',tr('How can I help?','需要什么帮助？'));
 const more=button(line,'detailsToggle','',()=>{
  detail.hidden=!detail.hidden;
  more.setAttribute('aria-expanded',String(!detail.hidden));
 });
 more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/></svg>';
 more.title=tr('How answers and requests work','回答与额度说明');
 more.setAttribute('aria-label',more.title);more.setAttribute('aria-expanded','false');
 addNode(intro,'p','',tr('Pick a topic or ask in English or Chinese.','选择一个主题，或用中文或英文提问。'));
 const detail=addNode(intro,'div','usageDetail',tr('Topics are free. Complex questions and “Not helpful” may each use one request. I can explain steps, but I can’t view or change your records.','查看主题不消耗额度。复杂问题和点击「没帮助」可能各用一次额度。我可以介绍操作步骤，无法查看或更改你的记录。'));
 detail.hidden=true;
 const grid=addNode(log,'div','quickGrid');
 grid.setAttribute('role','group');grid.setAttribute('aria-label',tr('Quick start','快速入门'));
 const ids=[...new Set([...topics,'password','flow','all'])];
 for(const id of ids){
  const entry=shortcuts[id]||[...guides[id].title,shortcuts.flow[2]];
  const b=button(grid,'topic tile'+(id==='all'?' browse':''),'',id==='all'?browseTopics:()=>openGuide(id));
  b.title=id==='all'?entry[zh]:guides[id].title[zh];
  const mark=addNode(b,'span','tileIcon');
  mark.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+entry[2]+'"/></svg>';
  addNode(b,'span','tileText',entry[zh]);
 }
}
function paint(){
 log.replaceChildren();
 log.className=showAll?'directory':messages.length?'':'start';
 el('#clear').hidden=!messages.length;
 const topics=home[profile.role]||['tasks','assign','dashboard'];
 if(showAll){drawTopics();return}
 topicQuery='';
 if(!messages.length){
  log.scrollTop=0;
  quickStart(topics);
  return;
 }
 for(const row of messages){
  if(row.mine||row.topic){addNode(log,'div','msg mine',row.topic?guides[row.topic].title[zh]:row.mine);continue}
  const d=addNode(log,'div','msg'),g=guides[row.id],i=zh;
  if(row.answers){
   d.className='msg generated';
   addNode(d,'div','',row.answers[i]);
   addNode(d,'small','',tr('CargoLink AI · Generated answer','CargoLink AI · 生成回答'));
  }else if(row.kind==='greeting'||row.kind==='intro'){
   addNode(d,'div','',profile.role==='Manufacturing'?
    tr('Hi! I’m CargoLink AI. Would you like help requesting materials, updating production or something else?','你好！我是 CargoLink AI。你想申请采购材料、更新生产进度，还是需要其他帮助？'):
    tr('Hi! I’m CargoLink AI. What would you like to do in CargoLink today?','你好！我是 CargoLink AI。今天想在 CargoLink 里做什么？'));
   addNode(d,'small','',tr('CargoLink AI · Built-in answer','CargoLink AI · 内置回答'));
  }else if(g){
   addNode(d,'b','',g.title[i]);addNode(d,'div','',row.custom?.[i]||g.answer[i]);
   addNode(d,'small','',(row.learned?tr('CargoLink AI · Learned match','CargoLink AI · 示例匹配'):tr('CargoLink AI · Built-in answer','CargoLink AI · 内置回答')));
  }else if(row.kind==='private'){
   addNode(d,'div','',tr('Please remove names, links, codes and private details, then ask about the step you’re on.','请移除姓名、链接、代码和隐私信息，然后说明你正在操作的步骤。'));
  }else if(row.kind==='unrelated'){
   addNode(d,'div','',tr('I can only help with CargoLink. Which task are you working on?','我只能协助使用 CargoLink。你正在处理哪项任务？'));
  }else{
   addNode(d,'div','',profile.role==='Manufacturing'?
     tr('Are you checking stock, requesting materials or updating production? Tell me which step you’re on.','你是想查询库存、申请采购材料，还是更新生产进度？请告诉我你正在进行的步骤。'):
     tr('Which step are you on? Try asking how to use a button or choose a guide below.','你正在进行哪一步？可以询问按钮的用法，或者选择下方指南。'));
  }
  if(row.note)addNode(d,'small','why',row.note[zh]);
  if(!pending&&row===messages.at(-1))drawFeedback(d,row);
 }
 if(pending)addNode(log,'small','',tr('CargoLink AI is writing…','CargoLink AI 正在回答…'));
 else{
  const last=messages.at(-1),related=addNode(log,'div','related');
  const ids=last.id&&!['greeting','intro'].includes(last.kind)?[...last.more,guides[last.id].next]:topics;
  const options=[...new Set(ids)].slice(0,3);
  for(const id of options)button(related,'',guides[id].title[zh],()=>openGuide(id));
  button(related,'browse',tr('All topics','全部主题'),browseTopics);
 }
 log.scrollTop=log.scrollHeight;
}
function openGuide(id){
 if(pending)return;const prior=prev;prev=id;showAll=false;messages.push({topic:id},{id,prior,question:guides[id].title[zh],more:[]});messages=messages.slice(-28);paint();
}
// This short-lived demo pass survives CargoLink logout in the presenting tab.
// It is separate from login credentials and never sent to the model.
const presentationKey='cargo.ai.sg-presentation.v1';
async function api(action,body={}){
 const t=sessionStorage.getItem('cargo.v2.session');if(!t)throw Error();
 const pass=sessionStorage.getItem(presentationKey);
 const presentation=pass&&/^[a-f0-9]{64}$/.test(pass)?pass:undefined;
 const resp=await fetch('https://fqvrggkhcummmjmisipd.supabase.co/functions/v1/cargolink-ai?forceFunctionRegion=ap-southeast-1',{method:'POST',headers:{'Content-Type':'application/json','x-cargo-session':t},body:JSON.stringify({action,presentation,...body}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!resp.ok)throw Error();
 const data=await resp.json();
 if(action==='demoStart'){
  if(!data.settings?.presenting||!data.issued||!/^[a-f0-9]{64}$/.test(data.issued))throw Error();
  sessionStorage.setItem(presentationKey,data.issued);delete data.issued;
 }else if(action==='demoStop'||data.settings?.enabled===false)sessionStorage.removeItem(presentationKey);
 return data;
}
let statusPending=null;
function refresh(){
 const version=epoch;
 const request=api('status').catch(()=>({mode:'network'})).then(data=>{
  if(epoch===version&&statusPending===request){if(Array.isArray(data.examples))classify=trainLocal(data.examples);recordStatus(data);statusPending=null;update()}
 });
 statusPending=request;update();
}
function active(row){return row===messages.at(-1)&&!pane.hidden&&el('#manage').hidden&&!!profile}
function retryPlan(row){
 return generationRoute(row.question||'',profile.role,row.prior||'',true);
}
async function generateReply(row,plan,retry,version){
 if(statusPending)await statusPending;
 if(version!==epoch)return;
 if(!info.available||info.mode&&info.mode!=='ready'){
  row.note=notices[info.mode]||notices.off;return;
 }
 try{
  const response=await api('ask',{mode:'generate',question:row.question,prior:row.prior||'',retry});
  if(version!==epoch)return;
  recordStatus(response);
  if(plan.ids.includes(response.id)&&Array.isArray(response.answers)&&response.answers.length===2&&response.answers.every(v=>typeof v==='string'&&v.trim()&&!/gemini|google ai|chatgpt|谷歌/i.test(v))){
   row.answers=response.answers;row.id=response.id;row.note=null;
   row.more=plan.ids.filter(id=>id!==row.id);
  }else row.note=notices[response.reason==='off'?response.mode:response.reason]||notices[response.mode]||notices.provider;
 }catch{row.note=notices.network}
}
async function tryAnother(row){
 if(!active(row)||pending||row.retried)return;
 const plan=retryPlan(row);
 if(!plan.cloud){
  row.note=['Tell me which CargoLink screen or step you need help with. Please leave out private details.','请告诉我你需要帮助的 CargoLink 页面或步骤，勿提供隐私信息。'];paint();return;
 }
 const version=epoch;pending=true;row.retried=true;row.note=null;paint();update();
 const next={question:row.question,prior:row.prior,kind:plan.kind,retried:true,more:[]};
 await generateReply(next,plan,true,version);
 if(version!==epoch)return;
 pending=false;
 if(next.answers){
  if(!['fixed','greeting','intro'].includes(next.kind))prev=next.id;
  messages.push(next);messages=messages.slice(-28);
 }else{row.note=next.note||notices.uncertain;row.retried=false}
 paint();update();
}
async function voteOn(row,yes){
 if(pending||row.saving||row.helpful!==undefined||!active(row))return;
 const version=epoch;
 row.saving=true;row.error=null;row.helpful=yes;
 const rating=api('rate',{topic:row.id||'clarify',helpful:yes,source:row.answers?'generated':'local'})
  .then(data=>{if(!data.saved)throw Error()})
  .catch(()=>{row.error=['Rating not saved.','评分未保存。']})
  .finally(()=>{row.saving=false;if(epoch===version&&active(row))paint()});
 if(!yes&&!row.retried)await tryAnother(row);
 else paint();
 await rating;
}
async function ask(e){
 e.preventDefault();
 const q=box.value.trim();if(!q||q.length>500||pending)return;
 const version=epoch,prior=prev,last=messages.at(-1);
 if(last?.question&&!last.retried&&/^(?:not helpful|that (?:didn t|did not) help|this (?:doesn t|does not) help|that was not helpful|try again|没帮助|没用|没有帮助|还是不懂|换个说法)$/.test(norm(q))){
  if(showAll){showAll=false;paint()}
  box.value='';update();
  if(last.helpful===undefined)return voteOn(last,false);
  return tryAnother(last);
 }
 showAll=false;
 box.value='';messages.push({mine:q});pending=true;paint();update();
 if(statusPending)await statusPending;
 if(epoch!==version)return;
 const {local,remote,needCloud}=autoAnswer(q,profile.role,prior,classify);
 const r=local;
 const row={id:r.ids[0]||'',kind:r.kind,question:q,prior,more:r.ids.slice(1),custom:r.custom,learned:r.learned};
 if(needCloud){
  if(info.mode==='network')refresh();
  await generateReply(row,remote,false,version);
  if(epoch!==version)return;
 }
 if(!['greeting','intro','fixed','unrelated','private'].includes(row.kind))prev=row.id||prior;
 pending=false;messages.push(row);messages=messages.slice(-28);
 paint();update();if(!pane.hidden&&!el('#chat').hidden)box.focus();
}
function showChat(){
 el('#manage').hidden=true;el('#chat').hidden=false;el('#gear').hidden=profile?.role!=='Admin';adminData=null;learning=false;editing=null;settingsDraft=null;readDraft=null;paint();if(!globalThis.matchMedia?.('(pointer: coarse)').matches&&!showAll)box.focus();else el('#close').focus();if(!pending)refresh();
}
function back(parent){const b=button(parent,'',tr('‹  Back to help','‹  返回帮助'),showChat);b.id='back'}
async function manage(action='admin',body={}){
 if(locked||profile.role!=='Admin')return;
 const draft=action==='resetLimits'?readDraft?.():null;
 const version=epoch;locked=true;el('#gear').hidden=true;el('#chat').hidden=true;el('#manage').hidden=false;
 const opt=el('#options');setNotice('Updating…','正在更新…');opt.inert=true;
 try{
  const data=await api(action,body);
  if(epoch!==version||el('#manage').hidden)return;
  adminData=data;drawAdmin(draft);
  if(action==='resetLimits')setNotice('All CargoLink allowances restored.','已重置所有用户及共享额度。');
  else if(action==='admin')setNotice('','');else setNotice('Saved','已保存');
 }catch{
  if(epoch!==version)return;
  adminData=null;readDraft=null;
  if(action==='resetLimits')setNotice('Reset not confirmed. Reload to check the current limits.','无法确认重置结果，请刷新查看当前额度。');
  else setNotice('Could not confirm the settings. Check your connection and reload.','无法确认设置。请检查连接并刷新。');
  unavailable();
 }finally{if(epoch===version){locked=false;opt.inert=false}}
}
function drawAdmin(draft=null){
 const {settings:s,users,configured,model}=adminData;
 const opt=el('#options'),scroll=opt.scrollTop;opt.replaceChildren();back(opt);
 addNode(opt,'h2','',tr('AI management','AI 管理'));
 addNode(opt,'small','','CargoLink AI · '+(configured?tr('Key present','已设置密钥'):tr('Key missing','缺少密钥')));
 const awaiting=(adminData.samples||[]).filter(x=>!x.approved).length;
 button(opt,'topic training',tr('Feedback & learning','反馈与学习')+(awaiting?' · '+awaiting:''),openLearning);
 const quota=addNode(opt,'div','quota');
 const left=Math.max(0,s.daily_cap-Math.max(s.used,s.pacific));
 const usage=addNode(quota,'div','tools');
 addNode(usage,'b','',tr('Shared requests','共享请求'));
 addNode(usage,'strong','',tr(left+' of '+s.daily_cap+' left','剩余 '+left+' / '+s.daily_cap));
 const meter=addNode(quota,'progress');meter.max=s.daily_cap;meter.value=left;
 meter.setAttribute('aria-label',tr('Shared requests left','剩余共享次数'));
 addNode(quota,'small','',tr(s.user_cap+' per account. Everyone draws from the same pool of '+s.daily_cap+'.','每个账户上限为 '+s.user_cap+' 次。所有用户共用 '+s.daily_cap+' 次额度。'));
 const reset=button(quota,'resetAll',tr('Reset limits for everyone','重置所有用户额度'),()=>{
  if(locked||reset.disabled)return;
  if(!confirm(tr('Restore up to '+s.user_cap+' attempts per account and '+s.daily_cap+' shared attempts in CargoLink? Google’s quota stays unchanged. Check your free quota first. Extra requests may incur charges if billing is enabled.','确定要将每个账户的额度恢复至 '+s.user_cap+' 次，并将共享额度恢复至 '+s.daily_cap+' 次吗？Google 配额不变。请先检查免费配额，已启用计费时额外请求可能产生费用。')))return;
  return manage('resetLimits',{confirmed:true,sequence:s.reset_seq});
 });
 reset.disabled=!Number.isInteger(s.reset_seq)||!(s.used||s.pacific);
 addNode(quota,'small','',tr('This resets CargoLink limits only. Google’s quota and usage history stay unchanged.','只重置 CargoLink 额度。Google 配额和使用记录保持不变。'));
 if(s.last_reset)addNode(quota,'small','',tr('Last reset · ','上次重置 · ')+s.last_reset+' SGT');
 const demo=addNode(opt,'div','demo');
 addNode(demo,'b','',tr('Singapore FYP demo','新加坡毕业项目演示'));
 if(s.presenting){
  addNode(demo,'small','',tr('Active until '+s.ends+' SGT. Sign out and use a China-office staff account in this same tab.','有效至新加坡时间 '+s.ends+'。请在同一标签页退出并登录中国办公室员工账户。'));
 }else{
  addNode(demo,'small','',tr('For adult presenters in Singapore. Use China-office staff accounts in this tab for 4 hours.','仅限在新加坡进行演示的成年用户。在本标签页中，中国办公室员工账户可使用AI 回答4小时。'));
  if(s.ends)addNode(demo,'small','',tr('Another demo is active until '+s.ends+' SGT. Starting here will end it.','其他演示将在新加坡时间 '+s.ends+' 结束。在此启动会结束之前的演示。'));
  const start=button(demo,'primary',tr('Start Singapore demo','开始新加坡演示'),()=>{
    if(!s.ends||confirm(tr('End the other demonstration and start in this tab?','结束之前的演示并在此标签页开始？')))return manage('demoStart',{sgPresentation:true});
  });
  start.disabled=!configured||!s.enabled;
  if(start.disabled)addNode(demo,'small','',tr('Check the key and enable generated answers first.','请先检查密钥并启用生成回答。'));
 }
 if(s.ends)button(demo,'',tr('End demo','结束演示'),()=>manage('demoStop'));
 const summary=addNode(opt,'div','summary');
 for(const [name,value] of [[tr('Calls · SG','调用 · 新加坡'),s.used+(s.prior_sg||0)],[tr('Calls · Pacific','调用 · 太平洋'),s.pacific+(s.prior_pt||0)],[tr('Answers · SG','回答 · 新加坡'),users.reduce((v,u)=>v+u.answered,0)]]){
  const d=addNode(summary,'div');addNode(d,'small','',name);addNode(d,'b','',value);
 }
 addNode(opt,'small','',tr('Totals include attempts before resets and failed calls. Shared limits apply to both days. Built-in answers are free.','总数包含重置前和失败的请求。共享上限适用于两个时区。内置回答免费。'));
 const form=addNode(opt,'form');
 function field(parent,title,type,value,max){
  const label=addNode(parent,'label');addNode(label,'span','',title);const f=addNode(label,'input');f.type=type;
  if(type==='checkbox')f.checked=value;else{f.min=1;f.max=max;f.value=value;f.required=true}return f;
 }
 const enabled=field(form,tr('Enable generated answers','启用生成回答'),'checkbox',s.enabled);
 enabled.disabled=!configured&&!s.enabled;
 const cap=field(form,tr('Daily per account (max 10)','每账户每日上限（最多10次）'),'number',s.user_cap,10);
 const total=field(form,tr('Shared daily limit','每日共享上限'),'number',s.daily_cap,10000);
 const a=addNode(form,'a','note',tr('Check your Google AI Studio limits ↗','查看 Google AI Studio 配额 ↗'));a.target='_blank';a.rel='noopener noreferrer';a.href='https://aistudio.google.com/rate-limit';
 const free=field(form,tr('I verified free-tier billing and the shared quota.','已确认免费层级和共享配额。'),'checkbox',false);
 if(draft){enabled.checked=draft.enabled;cap.value=draft.cap;total.value=draft.total;free.checked=draft.free}
 readDraft=()=>({enabled:enabled.checked,cap:cap.value,total:total.value,free:free.checked});
 enabled.onchange=()=>{free.required=enabled.checked;free.parentNode.hidden=!enabled.checked};enabled.onchange();
 addNode(form,'button','primary',tr('Save settings','保存设置')).type='submit';
 form.onsubmit=e=>{e.preventDefault();manage('settings',{enabled:enabled.checked,user:+cap.value,daily:+total.value,freeConfirmed:free.checked})};
 addNode(opt,'h3','',tr('Account access','账户权限'));
 addNode(opt,'small','',tr('New Singapore staff accounts have access by default. Turn access off here for anyone ineligible. China staff have cloud access only in the Singapore demo. Clients use built-in answers. Figures show calls, answers and server-filtered requests today in Singapore.','新加坡员工新账户默认启用。如用户不符合条件，请在此关闭权限。中国员工仅在新加坡演示中可用AI 回答。客户仅使用内置回答。下方依次为新加坡今日调用、回答和服务器过滤次数。'));
 for(const user of users){
  const d=addNode(opt,'div','member');
  const check=field(d,user.username+' · '+roleName(user.role),'checkbox',user.allowed&&user.eligible);
  check.disabled=!user.eligible;
  check.onchange=()=>{
   if(check.checked&&!confirm(tr('Confirm this user is 18+ and using CargoLink in Singapore.','请确认此用户已满18岁并在新加坡使用系统。'))){check.checked=false;return}
   manage('access',{id:user.id,allow:check.checked,confirmed:check.checked});
  };
  addNode(d,'small','',(zh?({Singapore:'新加坡',Global:'全球',China:'中国',Client:'客户'}[user.office]||user.office):user.office)+' · '+[user.calls+(user.prior_calls||0),user.answered,user.blocked].join(' / ')+(user.eligible&&user.allowed?tr(' · '+Math.max(0,s.user_cap-user.calls)+' left',' · 剩余 '+Math.max(0,s.user_cap-user.calls)+' 次'):''));
 }
 opt.scrollTop=scroll;
}
function close(){hidePanel();el('#manage').hidden=true;adminData=null;learning=false;editing=null;settingsDraft=null;readDraft=null;el('#options').replaceChildren();launcher.focus({preventScroll:true})}
el('#switchLang').onclick=()=>{
 const next=zh?'en':'zh';
 if(typeof setLang==='function')setLang(next);else document.documentElement.lang=next==='zh'?'zh-CN':'en';
};
launcher.onclick=()=>{
 if(!pane.hidden){close();return}
 pane.hidden=host.hidden=false;
 launcher.setAttribute('aria-expanded','true');
 fitPanel();showChat();
 if(phonePanel.matches)el('#close').focus({preventScroll:true});
};
el('#close').onclick=close;el('#gear').onclick=()=>manage();
el('#clear').onclick=()=>{messages=[];prev='';showAll=false;box.value='';paint();update();if(!globalThis.matchMedia?.('(pointer: coarse)').matches)box.focus()};
box.oninput=update;el('.box').onsubmit=ask;
root.addEventListener('keydown',e=>{
 e.stopPropagation();if(e.isComposing)return;
 if(e.key==='Escape'){if(showAll&&el('#manage').hidden){e.preventDefault();exitTopics()}else close()}
 if(e.target===box&&e.key==='Enter'&&!e.shiftKey)ask(e);
});
function session(){
 const live=!document.getElementById('systemPage').classList.contains('hide')&&sessionStorage.getItem('cargo.v2.session')&&typeof me!=='undefined'&&me;
 if(!live){
  launcher.hidden=true;classify=baseClassifier;learning=false;editing=null;settingsDraft=null;box.readOnly=false;epoch++;statusPending=null;profile=null;prev='';messages=[];adminData=null;adminNote=null;readDraft=null;showAll=false;pending=false;locked=false;info={};box.value='';topicQuery='';log.replaceChildren();el('#options').replaceChildren();hidePanel();return;
 }
 profile={role:live.role||live.dept};launcher.hidden=false;localise();
}
new MutationObserver(session).observe(document.getElementById('systemPage'),{attributes:true,attributeFilter:['class']});
new MutationObserver(localise).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
session();

})();

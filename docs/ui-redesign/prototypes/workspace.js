// Phase 2 only. No persistence, uploads, analytics, authentication or API calls.
const $ = (s, node=document) => node.querySelector(s);
const root = document.documentElement;
const {concept} = root.dataset;
const options = new URLSearchParams(location.search);
if(['dark','light'].includes(options.get('theme'))) root.dataset.theme=options.get('theme');
const names = {a:'Precision Tech', b:'AI Native Studio', c:'Modern Productivity'};
const categories = {all:'全部工具',pdf:'PDF 文件',image:'图片',business:'业务',developer:'开发',text:'文本与转换',pinned:'已固定'};
const catIcons = {pdf:'file',image:'image',business:'folder',developer:'code',text:'text'};
const glyphs = {
 pdf_merge:'merge', pdf_split:'split',pdf_watermark:'stamp',pdf_rotate:'rotate',pdf_protect:'lock',pdf_compress:'compress',
 pdf_to_word:'file',word_to_pdf:'file',ai_image:'spark',image_compress:'compress',image_convert:'image',image_to_pdf:'gallery',
 qr_gen:'qr',fcst_merge:'layers',reimbursement:'receipt',invoice_printer:'print',json_formatter:'braces',timestamp:'clock',
 base64:'code',url_codec:'link',uuid_gen:'hash',hash_calc:'hash',regex_tester:'code',sql_formatter:'db',
 markdown_preview:'md',text_dedup:'text',unit_convert:'swap',color_convert:'color',data_convert:'db'
};
const brief = {
 pdf_merge:'按顺序合并多份 PDF',pdf_split:'按页码提取或拆分文件',pdf_watermark:'添加自定义文字水印',pdf_rotate:'调整页面方向',
 pdf_protect:'设置或移除打开密码',pdf_compress:'减小 PDF 文件体积',pdf_to_word:'转换为可编辑的 DOCX',word_to_pdf:'将 DOCX 导出为 PDF',
 ai_image:'用文字描述生成图片',image_compress:'调节画质并保留透明度',image_convert:'转换 JPG、PNG 等格式',image_to_pdf:'多张图片合为一个 PDF',
 qr_gen:'将文字或链接转为二维码',fcst_merge:'汇总预测并匹配料号',reimbursement:'管理票据与报销周期',invoice_printer:'批量提取、预览与打印',json_formatter:'美化、校验与压缩 JSON',
 timestamp:'时间戳与日期双向转换',base64:'处理文本、图片与文件',url_codec:'编码与解码网址',uuid_gen:'批量创建唯一标识',hash_calc:'计算文本或文件摘要',
 regex_tester:'查看匹配与捕获组',sql_formatter:'美化或压缩 SQL 语句',markdown_preview:'编辑与预览 Markdown',text_dedup:'逐行去重与排序',unit_convert:'常用计量单位换算',color_convert:'互转 HEX、RGB、HSL',data_convert:'转换 CSV、JSON 等格式'
};
const labels = {home:'工作台',library:'工具库',projects:'客户项目',gallery:'作品画廊',tasks:'任务中心',mine:'我的作品',favs:'我的收藏',account:'用户账户',billing:'积分与账单',admin:'统一管理后台',security:'账号安全',profile:'个人资料',create:'AI 作图',exchange:'实时汇率'};
const navIcons = {home:'work',library:'grid',projects:'folder',gallery:'gallery',tasks:'task',mine:'layers',favs:'star',account:'user',billing:'card',admin:'sliders',security:'lock',profile:'user',create:'spark',exchange:'swap'};
const roles = {guest:'游客',user:'普通用户',sales:'授权销售',admin:'管理员'};
let role = Object.hasOwn(roles,options.get('role')) ? options.get('role') : 'sales';
let category='all', view=concept==='c'?'list':'grid', draft='', aspect='1:1', noticeTimer;
const pinned=new Set(['pdf_merge','image_compress','json_formatter','invoice_printer']);
const first=['pdf_merge','image_compress','invoice_printer','json_formatter','pdf_to_word','qr_gen','reimbursement','markdown_preview','ai_image','timestamp','data_convert','fcst_merge'];
const ordered=first.concat(TOOLS.map(t=>t.id).filter(id=>!first.includes(id))).map(id=>TOOLS.find(t=>t.id===id));
const allowed=()=>role==='sales'||role==='admin';
const tools=()=>ordered.filter(t=>!t.restricted||allowed());
const primary=()=>['home','library',...(allowed()?['projects']:[]),'gallery'];
const personal=['tasks','mine','favs','billing'];
const portraits=['赤色日蚀','海边拱廊','午后肖像','晨雾雪峰'];
const dialog=$('dialog');
const act=(name,body,cls='',label='')=>`<button type="button" class="${cls}" data-action="${name}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${body}</button>`;
const ib=(action,glyph,label)=>act(action,icon(glyph),'icon-btn',label);
const nav=(keys,cls='')=>keys.map(k=>act(k,icon(navIcons[k])+'<span>'+labels[k]+'</span>',cls+' nav-item '+(k==='home'?'active':''))).join('');
const brand=()=>act('home','<img src="assets/mavis.svg" width="34" height="34" alt=""><span>MAVIS<small>AI TOOLBOX</small></span>','brand','MAVIS AI TOOLBOX · 工作台');
const account=()=>act('account',role==='guest'?icon('user'):'林','avatar','用户账户 · '+roles[role]);
const theme=()=>root.dataset.theme==='light'?ib('theme','moon','切换深色主题'):ib('theme','sun','切换浅色主题');
const preview=()=>act('preview',`<b>${concept.toUpperCase()}</b>设计预览<span> · 示例数据</span>${icon('down',14)}`,'preview','设计预览 · 切换方案和示例身份');
const search=(cls='')=>act('search',icon('search',20)+'<span>搜索工具或功能</span><kbd>Ctrl K</kbd>','search '+cls);
const picture=i=>`<span class="study art${i}" role="img" aria-label="示例图 · ${portraits[i]}"></span>`;
const photos=()=>[1,2,0,3].map(picture).join('');
const toolIcon=t=>`<span class="tool-icon ${t.category} ti-${t.id}">${icon(glyphs[t.id],22)}</span>`;
const linkIcon=(id)=>icon(navIcons[id])+labels[id];
const subhead=(title,extra='')=>`<div class="section-top"><h2>${title}</h2>${extra}</div>`;
const tagline='<p class="tagline" lang="en">Your Intelligent Workspace</p>';
function sidebar(){
 return `<aside>${brand()}${search()}<nav aria-label="主要导航">${nav(['home','library','create','gallery',...(allowed()?['projects']:[])])}</nav>
 <div class="side-label">个人空间</div>${nav(personal)}
 <div class="side-label">已固定${act('manage',icon('edit',14),'','管理固定工具')}</div>
 <div class="side-pins">${tools().filter(t=>pinned.has(t.id)).map(t=>act('tool:'+t.id,icon(glyphs[t.id],17)+t.name,'nav-item')).join('')||act('manage','添加常用工具','link')}</div>
 <div class="side-bottom">${account()}${act('account','<span>'+(role==='guest'?'游客':'林一')+'<small>示例 · '+roles[role]+'</small></span>'+icon('down',15))}</div></aside>`;
}
function topbar(){
 const isA=concept==='a';
 return `<header class="bar"><div class="bar-in">
 ${isA?'<div class="crumb">'+icon('panel',17)+'<span>工作空间</span>'+icon('right',13)+'工作台</div>':''}
 ${brand()}<nav aria-label="全局导航">${nav([...primary(),'tasks'])}</nav>
 <div class="controls">${preview()}${ib('search','search','搜索工具')}${theme()}${account()}${act('menu',icon('menu',21),'mobile-menu','浏览导航')}</div>
 </div></header>`;
}
// Projected rings, drawn locally. The curves carry no data.
function weave(){
 let paths='';
 for(let i=0;i<62;i++){
  const a=i*Math.PI/31;
  const x=165+71*Math.cos(a),y=97+41*Math.sin(a);
  paths+=`<ellipse cx="${x}" cy="${y}" rx="${44+17*Math.cos(3*a)}" ry="${28+10*Math.sin(2*a)}" transform="rotate(${a*57.296+36} ${x} ${y})"/>`;
 }
 return `<svg class="weave" viewBox="0 0 325 200" fill="none" stroke="currentColor" stroke-width=".9" aria-hidden="true"><g transform="rotate(-24 165 97)">${paths}</g></svg>`;
}
function stack(){
 return '<span class="stack" aria-hidden="true"><i></i><i></i><i></i></span>';
}
function project(){
 const id=allowed()?'projects':'tasks';
 return act(id,`<span class="space-copy"><strong>${linkIcon(id)}</strong><small>${allowed()?'客户、项目与跟进':'查看创作进度与结果'}</small></span>${stack()}${icon('up',17)}`,'project module');
}
function gallery(){
 return act('gallery',`<span class="space-copy"><strong>${linkIcon('gallery')}</strong>${concept==='c'?'<small>发现灵感与提示词</small>':''}</span><span class="photos">${photos()}</span>${icon('up',17)}`,'gallery module');
}
function hero(){
 if(concept==='a')return `<div class="a-intro"><h1>工作台</h1>${tagline}<div class="push"></div>${act('tasks',linkIcon('tasks')+icon('right',15),'quiet')}</div>
 <div class="a-spaces">${act('create',weave()+'<span class="space-copy"><strong>'+linkIcon('create')+'</strong><small>用文字描述画面，开始创作</small><span class="primary">进入创作 '+icon('arrow',16)+'</span></span>','module machine')}${project()}${gallery()}</div>`;
 if(concept==='b')return `<div class="b-intro"><h1>工作台<span>.</span></h1>${tagline}<div class="push"></div>${search()}</div>
 <div class="b-spaces">
 <section class="studio"><h2>${icon('spark',23)} AI 作图</h2><p>把灵感变成画面</p>
 <div class="prompt"><textarea maxlength="350" aria-label="创作描述" placeholder="描述你想创作的画面…" rows="2"></textarea>
 <div class="prompt-bar">${act('example',icon('compass',16)+'示例灵感')}${act('ratio',icon('image',16)+aspect+icon('down',13),'ratio','切换画面比例')}${act('create','开始创作'+icon('arrow',17),'primary')}</div></div></section>
 ${gallery()}${project()}</div>`;
 return `<div class="meadow"><div>${tagline}<h1>今天，想完成什么？</h1>${search()}</div></div>
 <div class="launch">${tools().filter(t=>pinned.has(t.id)).map(t=>act('tool:'+t.id,toolIcon(t)+'<span>'+(t.id==='invoice_printer'?'发票打印':t.name)+'</span>','app-icon',t.name)).join('')}${act('manage','<span class="add">'+icon('plus',23)+'</span><span>自定义</span>','app-icon')}</div>
 <div class="c-spaces">${act('create','<span class="space-copy"><strong>'+linkIcon('create')+'</strong><small>从一句描述开始</small></span><span class="artwork"></span>'+icon('up',17),'module create')}${project()}${gallery()}</div>`;
}
function render(){
 $('#app').innerHTML=`${concept==='a'?sidebar():''}${topbar()}
 <main><div id="hero">${hero()}</div><section id="catalog" tabindex="-1" aria-label="工具库"></section>
 <footer>${act('exchange',linkIcon('exchange'),'link')}<span>设计预览 · 全部为本地示例</span>${act('preview','切换方案 '+icon('down',14),'link')}</footer></main>
 <nav class="mobile-nav" aria-label="快捷导航">${nav(['home','library','create',allowed()?'projects':'tasks','gallery'])}</nav>`;
 if($('textarea'))$('textarea').value=draft;
 library();
 markSection();
}
function markSection(){
 const isLibrary=$('#catalog').getBoundingClientRect().top <= $('.bar').offsetHeight + 45;
 const section=isLibrary?'library':'home';
 for(const item of document.querySelectorAll('nav [data-action="home"], nav [data-action="library"]')){
   const current=item.dataset.action===section;
   item.classList.toggle('active',current);
   if(current)item.setAttribute('aria-current','location');else item.removeAttribute('aria-current');
 }
 if($('.crumb'))$('.crumb').lastChild.textContent=labels[section];
}
window.addEventListener('scroll',markSection,{passive:true});
function library(){
 const subset=tools().filter(t=>category==='all'||category===t.category||category==='pinned'&&pinned.has(t.id));
 const switcher=['grid','list'].map(i=>act('view:'+i,icon(i,16),view===i?'chosen':'',i==='grid'?'卡片视图':'列表视图')).join('');
 const filters=Object.entries(categories).map(([id,name])=>`<button data-action="filter:${id}" aria-pressed="${id===category}">${id==='pinned'?icon('pin',15):''}${name}</button>`).join('');
 const items=subset.map(t=>`<article class="tile">${act('tool:'+t.id,`${toolIcon(t)}<span class="tile-body"><strong>${t.name}${t.restricted?icon('lock',13):''}</strong><small>${brief[t.id]}</small></span>`,'open-tool')}
 ${act('pin:'+t.id,icon('pin',15),'pin '+(pinned.has(t.id)?'on':''),(pinned.has(t.id)?'取消固定':'固定')+t.name)}</article>`).join('');
 $('#catalog').innerHTML=subhead('工具库',`<div class="layout-switch">${switcher}</div>`)+`<div class="filters">${filters}</div><div class="tiles ${view}">${items}</div>${!items?act('manage','还没有固定工具，点击添加','quiet empty'):''}`;
}
function notify(text){
 const el=$('#notice'); el.textContent=text;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.textContent='',2300);
}
function modal(title,content,cls=''){
 dialog.className=cls;
 dialog.innerHTML=`<div class="dialog-top"><h2 id="dialog-title">${title}</h2>${ib('close','close','关闭')}</div>${content}<div class="disclaimer">设计预览 · 示例数据仅用于展示，不上传、不保存、不计费</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function switcher(){
 const links=Object.keys(names).map(c=>`<a class="row" href="${c}.html?theme=${root.dataset.theme}&role=${role}"><b>${c.toUpperCase()}</b>${names[c]}${icon(c===concept?'check':'right',16)}</a>`).join('');
 modal('设计预览',links+`<a href="index.html" class="row">${icon('grid')}三个方案对照${icon('up',16)}</a><h3>切换示例身份</h3><div class="choices">${Object.entries(roles).map(([id,name])=>act('role:'+id,name,role===id?'chosen':'')).join('')}</div><p>只有授权销售和管理员示例可以查看客户项目、FCST 与报销助手。</p>`);
}
function manage(){
 modal('固定工具',`<p>仅在本次预览中调整快捷入口。</p><div class="selections">${tools().map(t=>`<button class="row" data-action="pin:${t.id}" aria-pressed="${pinned.has(t.id)}">${toolIcon(t)}${t.name}${icon(pinned.has(t.id)?'check':'plus',18)}</button>`).join('')}</div>`);
}
function openSearch(){
 modal('搜索工具或功能',`<label class="query">${icon('search')}<input aria-label="输入工具或功能名称" type="search" autocomplete="off" placeholder="输入名称或关键词，例如「合并」"><kbd>Esc</kbd></label><div id="results"></div>`,'palette');
 const input=$('.query input');
 const sources=[...tools().map(t=>({id:'tool:'+t.id,text:t.name,info:categories[t.category],syn:t.id+' '+t.description,mark:toolIcon(t)})),
 ...[...primary().slice(1),...personal,'account','exchange',...(role==='admin'?['admin']:[])].map(id=>({id,text:labels[id],info:'工作空间',syn:id,mark:icon(navIcons[id])}))];
 let cursor=0;
 function paint(){
   const key=input.value.toLowerCase().replace(/\s/g,'');
   const hit=s=>s.toLowerCase().replace(/\s/g,'').includes(key);
   const found=sources.filter(s=>hit(s.text)||hit(s.syn)).sort((a,b)=>Number(hit(b.text))-Number(hit(a.text)));
   cursor=0;
   $('#results').innerHTML=found.map((s,i)=>act(s.id,s.mark+s.text+'<small>'+s.info+'</small>','row '+(!i?'selected':''))).join('')||'<p role="status">未找到匹配项，试试其他关键词。</p>';
   $('#results').scrollTop=0;
 }
 input.oninput=paint;
 input.onkeydown=e=>{
   const buttons=[...dialog.querySelectorAll('#results button')];
   if(e.isComposing||!buttons.length)return;
   if(e.key==='Enter'){e.preventDefault();buttons[cursor].click();return}
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();buttons[cursor].classList.remove('selected');
   cursor=(cursor+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
   buttons[cursor].classList.add('selected');buttons[cursor].scrollIntoView({block:'nearest'});
 };
 paint();input.focus();
}
function showSpace(key){
 const menu=keys=>nav(keys,'row');
 if(key==='account'&&role==='guest')return modal('用户账户','<p>当前为游客示例。正式站点支持登录、注册与找回密码。</p>'+act('preview','切换示例身份','primary'));
 if(key==='account')return modal('用户账户',`<div class="identity">${account()}${role==='guest'?'游客':'林一'} · ${roles[role]}示例${act('preview','切换身份','link')}</div>`+menu(['profile','security',...personal,...(role==='admin'?['admin']:[])]));
 if(key==='projects')return modal('客户项目',`<div class="detail"><h3>客户与项目</h3><p>示例电子　/　车载控制器</p><strong>下一步 · 确认样品数量</strong></div>`+act('customer',icon('folder')+'查看客户详情'+icon('right'),'row')+act('ledger',icon('list')+'项目台账'+icon('right'),'row'));
 if(key==='customer')return modal('示例电子',`<p>客户详情 · 项目「车载控制器」</p>`+act('new','为此客户新建项目 '+icon('plus'),'primary'));
 if(key==='new')return modal('新建项目','<div class="detail">所属客户　示例电子</div><p>已带入客户上下文。此处仅演示路径，不创建记录。</p>');
 if(key==='gallery')return modal('作品画廊',`<p>本地示例图 · 选择作品查看创作描述</p><div class="wall">${portraits.map((title,i)=>act('sample:'+i,picture(i)+title)).join('')}</div>`+act('create','AI 作图 '+icon('arrow'),'primary'));
 if(key==='create'){
   modal('AI 作图',`<label>创作描述<textarea rows="4" maxlength="350" placeholder="描述画面或选用示例…"></textarea></label><div class="prompt-bar">${act('example',icon('spark',16)+'示例灵感')}${act('ratio',aspect+icon('down',14),'ratio','切换画面比例')}${act('demo','预览示例效果','primary')}</div><p>只展示预置图，不会根据输入生成图片。</p>`);
   $('textarea',dialog).value=draft;return;
 }
 const info={
  tasks:['任务中心','当前示例没有进行中的任务。'],mine:['我的作品','示例账号暂无私人作品。'],favs:['我的收藏','示例账号还没有收藏作品。'],
  ledger:['项目台账','示例电子　/　车载控制器　·　评估中'],profile:['个人资料','示例昵称　林一'],security:['账号安全','邮箱验证、密码管理与会话撤销仅在正式站点可用。'],
  billing:['积分与账单','免费积分与会员积分分别结算。本预览不读取余额和交易记录。'],
  admin:['统一管理后台','用户、工具、日志、设置、兑换码、AI 作图管理与客户项目共用现有后台。'],exchange:['实时汇率','USD ⇄ CNY　·　设计预览未连接实时行情。']
 }[key];
 if(info)modal(info[0],'<div class="detail">'+(role==='guest'&&personal.includes(key)?'登录后查看个人内容。可切换预览身份。':info[1])+'</div>'+menu(personal.includes(key)?['create','gallery']:['home']));
}
let sample=0;
const prompts=['橘红色日蚀下，孤独的宇航员站在岩石上','光线穿过海边的白色拱门，远处是蓝天与海面','午后暖光下的短发人像，浅绿色背景','松林、晨雾与雪山，日出时的柔和光线'];
function sampleView(i){
 sample=i;
 modal('示例作品 · '+portraits[i],picture(i)+'<p>'+prompts[i]+'</p>'+act('reuse','使用这段描述 '+icon('arrow'),'primary'));
}
function handle(key,id){
 const at=['home','library'].includes(key);
 if(at){
   dialog.close(); if(key==='library'){category='all';library();$('#catalog').focus({preventScroll:true});$('#catalog').scrollIntoView()}
   else scrollTo(0,0);
   return;
 }
 if(key==='preview')return switcher();
 if(key==='theme'){
   root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
   const el=$('[data-action="theme"]'); el.outerHTML=theme();$('[data-action="theme"]').focus({preventScroll:true});return;
 }
 if(key==='menu')return modal('工作空间',nav([...primary(),'create',...personal,'account',...(role==='admin'?['admin']:[])],'row')+act('preview','切换方案或身份','row'));
 if(key==='role'){
   role=id;category='all';draft='';dialog.close();render();scrollTo(0,0);notify('设计预览 · '+roles[role]);return;
 }
 if(key==='search')return openSearch();
 if(key==='filter'||key==='view'){
   if(key==='filter')category=id;else view=id;
   library();const target=$('[data-action="'+key+':'+id+'"]');target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',inline:'nearest'});return;
 }
 if(key==='pin'){
   const active=pinned.has(id); if(active)pinned.delete(id);else pinned.add(id);
   const scroll=$('.selections',dialog)?.scrollTop;
   const fromCatalog=document.activeElement.closest('#catalog');
   render();
   if(scroll!==undefined){
     manage();$('.selections',dialog).scrollTop=scroll;
     $('[data-action="pin:'+id+'"]',dialog).focus({preventScroll:true});
   }else{
     dialog.close();notify(active?'已取消固定':'已固定到常用工具');
     if(fromCatalog)$('#catalog [data-action="pin:'+id+'"]')?.focus({preventScroll:true});
   }
   return;
 }
 if(key==='manage')return manage();
 if(key==='close')return dialog.close();
 if(key==='ratio'){
   aspect={'1:1':'16:9','16:9':'9:16','9:16':'1:1'}[aspect];
   document.querySelectorAll('.ratio').forEach(b=>b.innerHTML=icon('image',16)+aspect+icon('down',13));return;
 }
 if(key==='example'||key==='reuse'){
   if(key==='example')sample=(sample+1)%4;
   draft=prompts[sample]; document.querySelectorAll('textarea').forEach(t=>t.value=draft);
   if(key==='reuse')showSpace('create');return;
 }
 if(key==='sample'||key==='demo')return sampleView(key==='demo'?sample:Number(id));
 if(key==='tool'){
   const t=tools().find(x=>x.id===id);if(!t)return;
   if(id==='ai_image')return showSpace('create');
   return modal(t.name,`<div class="detail">${toolIcon(t)}<p>${t.description}</p><small>这里只预览工具入口与用途。实际处理需进入正式工具。</small></div>`+act('pin:'+id,icon('pin',16)+(pinned.has(id)?'取消固定':'固定到常用工具'),'primary'));
 }
 showSpace(key);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');
 if(b)handle(...b.dataset.action.split(':'));
 else if(e.target===dialog&&e.target.getBoundingClientRect().width){
   const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 }
});
document.addEventListener('input',e=>{
 if(e.target.matches('textarea')){draft=e.target.value;document.querySelectorAll('textarea').forEach(t=>{if(t!==e.target)t.value=draft})}
});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}
});
render();

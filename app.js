const $=s=>document.querySelector(s), dlg=$('#dlg');
let people=[], conf={bg:0,photo:'',days:[0,1],time:'09:00'}, db;
const dots=(c,a)=>`radial-gradient(circle,${c} 6px,transparent 7px) 0 0/58px 58px,radial-gradient(circle,${c} 4px,transparent 5px) 29px 29px/58px 58px,${a}`;
const themes=[
['奶油蛋糕',dots('#fff9','linear-gradient(#f8ded8,#fbeccb)')],
['晴空',dots('#fffb','linear-gradient(#bfe3f7,#eaf7ff)')],
['薄荷',`repeating-linear-gradient(45deg,#d5eedc 0 22px,#e6f6e9 22px 44px)`],
['葡萄汽水',dots('#fff7','linear-gradient(160deg,#d9ccf3,#f6cfe4)')],
['格子野餐',`repeating-linear-gradient(0deg,#f2a9a044 0 26px,transparent 26px 52px),repeating-linear-gradient(90deg,#f2a9a044 0 26px,#fff8f3 26px 52px)`],
['星空',dots('#fbe298aa','linear-gradient(#2f3561,#6b5b8c)')]];

const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=m=>db.transaction('kv',m).objectStore('kv');
async function save(){try{await req(store('readwrite').put({people,conf},'data'))}catch(e){alert('保存失败：'+e.message)}}
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

function next(p){
  const [y,m,d]=p.date.split('-').map(Number), now=new Date(), t=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const on=Y=>new Date(Y,m-1,Math.min(d,new Date(Y,m,0).getDate()));
  let n=on(t.getFullYear()); if(n<t)n=on(t.getFullYear()+1);
  return {n,m,d,days:Math.round((n-t)/864e5),age:p.noYear?null:n.getFullYear()-y};
}
function render(){
  const t=themes[conf.bg];
  $('#bg').style.setProperty('--b',conf.bg<0&&conf.photo?`url(${conf.photo})`:(t||themes[0])[1]);
  const q=$('#q').value.trim().toLowerCase();
  const all=people.map(p=>({p,...next(p)})).sort((a,b)=>a.days-b.days);
  const soon=all.filter(x=>x.days==0||conf.days.includes(x.days));
  $('#today').innerHTML=soon.length?`<div class="box" style="background:var(--sun)">${soon.map(x=>x.days?`⏰ 还有 ${x.days} 天是 ${esc(x.p.name)} 的生日`:`🎉 今天是 ${esc(x.p.name)} 的生日！`).join('<br>')}</div>`:'';
  const list=all.filter(x=>(x.p.name+x.p.rel).toLowerCase().includes(q));
  $('#list').innerHTML=list.map(x=>`<button class="box row" data-id="${x.p.id}">${x.p.photo?`<img class="pic" src="${x.p.photo}" alt="">`:'<span class="pic">🎂</span>'}
  <span class="grow">${esc(x.p.name)}<small>${x.m}月${x.d}日 ${esc(x.p.rel)}${x.age>0?`，将满 ${x.age} 岁`:''}</small></span>
  <span class="days">${x.days?x.days+' 天':'今天'}</span></button>`).join('')||`<div class="box">${people.length?'找不到这个人，换个关键字试试。':'还没有记录。点下面的「添加生日」记下第一个人吧。'}</div>`;
}
function shrink(file,max){return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(file);
  i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};
  i.onerror=no;i.src=u})}
function open_(html){dlg.innerHTML=html;dlg.showModal()}

function edit(p){
  const isNew=!p; p=p||{id:uid(),name:'',date:'',rel:'',phone:'',like:'',note:'',photo:''};
  const f=(k,l,type='text')=>`<label>${l}<input id="f_${k}" type="${type}" value="${esc(p[k])}"></label>`;
  open_(`<h2>${isNew?'添加生日':'个人资料'}</h2>
  <div class="row" style="margin:12px 0"><img class="pic" id="pv" alt="" src="${p.photo||'icon-192.png'}"><label class="grow">照片<input id="file" type="file" accept="image/*"></label></div>
  ${f('name','名字')}${f('date','生日','date')}<p><label><input id="ny" type="checkbox" ${p.noYear?'checked':''}>不知道出生年份（年份随便选）</label></p><br>
  ${f('rel','关系（朋友、家人…）')}${f('phone','电话','tel')}${f('like','喜欢的东西 / 礼物点子')}
  <label>备注<textarea id="f_note" rows="3">${esc(p.note)}</textarea></label>
  <div class="btns"><button class="main" id="ok">保存</button><button id="no">取消</button>${isNew?'':'<button id="cal">加入日历提醒</button><button id="del">删除</button>'}</div>`);
  let photo=p.photo;
  $('#file').onchange=async e=>{try{photo=await shrink(e.target.files[0],400);$('#pv').src=photo}catch{alert('这张图片读取不了，请换一张。')}};
  const read=()=>{const o={...p,photo,noYear:$('#ny').checked};for(const k of ['name','date','rel','phone','like','note'])o[k]=$('#f_'+k).value.trim();return o};
  $('#ok').onclick=async()=>{const o=read();if(!o.name||!o.date)return alert('请填写名字和生日。');
    people=people.filter(x=>x.id!==o.id).concat(o);await save();dlg.close();render()};
  $('#no').onclick=()=>dlg.close();
  if(!isNew){$('#cal').onclick=()=>remind([read()]);
    $('#del').onclick=async()=>{if(confirm(`删除 ${p.name}？`)){people=people.filter(x=>x.id!==p.id);await save();dlg.close();render()}}}
}

const stamp=d=>d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
const ics=s=>String(s).replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n');
function calendar(list){
  const t=conf.time.replace(':','')+'00';
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//birthday//CN',...list.flatMap(p=>{const x=next(p);
    return ['BEGIN:VEVENT',`UID:${p.id}@birthday`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,
    `DTSTART:${stamp(x.n)}T${t}`,'DURATION:PT30M',
    'RRULE:FREQ=YEARLY'+(x.m==2&&x.d==29?';BYMONTH=2;BYMONTHDAY=-1':''),
    `SUMMARY:${ics('🎂 '+p.name+' 生日')}`,`DESCRIPTION:${ics([p.rel,p.like,p.note].filter(Boolean).join('\n'))}`,
    ...conf.days.flatMap(n=>['BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${ics(p.name+(n?` ${n} 天后生日`:' 今天生日'))}`,`TRIGGER:${n?`-P${n}D`:'PT0M'}`,'END:VALARM']),
    'END:VEVENT']}),'END:VCALENDAR',''].join('\r\n');
}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove()}
function remind(list){
  if(!list.length)return alert('请先添加生日。');
  if(!conf.days.length)return alert('请先在设置里选择几时通知。');
  download('birthday.ics',calendar(list),'text/calendar;charset=utf-8');
}
function settings(){
  open_(`<h2>通知时间</h2><div class="checks" style="margin:10px 0">${[[0,'当天'],[1,'前 1 天'],[3,'前 3 天'],[7,'前 7 天'],[14,'前 14 天']].map(([n,l])=>`<label><input type="checkbox" value="${n}" ${conf.days.includes(n)?'checked':''}>${l}</label>`).join('')}</div>
  <label>几点通知<input id="time" type="time" value="${conf.time}"></label>
  <button class="main" id="all">把全部生日加入日历</button><small style="margin:8px 0 18px">改了时间或添加了新的人，要再加入一次。</small>
  <h2>背景</h2><div class="btns">${themes.map((t,i)=>`<button data-bg="${i}">${t[0]}</button>`).join('')}</div>
  <label style="display:block;margin-top:12px">或用自己的照片<input id="bgf" type="file" accept="image/*"></label>
  <h2>备份</h2><div class="btns"><button id="exp">导出备份</button></div><label>导入备份<input id="imp" type="file" accept=".json"></label>
  <button id="no">完成</button>`);
  const keep=async()=>{await save();render()};
  dlg.querySelectorAll('.checks input').forEach(c=>c.onchange=()=>{conf.days=[...dlg.querySelectorAll('.checks input:checked')].map(i=>+i.value);keep()});
  $('#time').onchange=e=>{conf.time=e.target.value||'09:00';keep()};
  dlg.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>{conf.bg=+b.dataset.bg;keep()});
  $('#bgf').onchange=async e=>{try{conf.photo=await shrink(e.target.files[0],1200);conf.bg=-1;keep()}catch{alert('这张图片读取不了。')}};
  $('#all').onclick=()=>remind(people);
  $('#exp').onclick=()=>download('birthday-backup.json',JSON.stringify({people,conf}),'application/json');
  $('#imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
    if(!d.people.every(p=>p.id&&p.name&&/^\d{4}-\d\d-\d\d$/.test(p.date)&&/^\w+$/.test(p.id)&&(!p.photo||/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.photo))))throw 0;
    if(!confirm('导入会覆盖现在的资料，继续吗？'))return;people=d.people;conf={...conf,...d.conf};await keep();dlg.close()}catch{alert('这不是有效的备份文件。')}};
  $('#no').onclick=()=>dlg.close();
}
$('#add').onclick=()=>edit();
$('#set').onclick=settings;
$('#q').oninput=render;
$('#list').onclick=e=>{const b=e.target.closest('[data-id]');if(b)edit(people.find(p=>p.id===b.dataset.id))};
setTimeout(()=>{$('#splash').style.opacity=0;setTimeout(()=>$('#splash').remove(),400)},1200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db)render()});
(async()=>{try{const r=indexedDB.open('birthday',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');db=await req(r);
  const d=await req(store('readonly').get('data'));if(d){people=d.people;conf={...conf,...d.conf}}render()}
  catch(e){alert('读取资料失败，请关掉再打开。'+e.message)}})();
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

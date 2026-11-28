seedDemo();
// ---------- الأطباء ----------
function renderDocs(){
  const q = (document.getElementById('searchDoc').value||'').trim();
  const grid = document.getElementById('docsGrid'); grid.innerHTML='';
  DOCTORS.filter(d=> !q || d.spec.includes(q) || d.name.includes(q)).forEach(d=>{
    grid.innerHTML += `
    <div class="card" style="text-align:center">
      <div class="avatar" style="background:${d.color};margin-inline:auto">${d.name.replace('د. ','')}</div>
      <div class="doc-name">${d.name}</div>
      <div class="doc-spec">${d.spec}</div>
      <div class="stars">★ ${d.rating} · <span class="badge b-ok">متاح</span></div>
      <div class="price-row"><span>كشفية العيادة</span><b>${fmt(d.price)}</b></div>
      <div class="price-row"><span>تغطية الضمان (~${d.ins}%)</span><b style="color:var(--ok)">- ${fmt(d.price*d.ins/100)}</b></div>
      <div class="price-row"><span>اللي تخلصو أنت</span><b style="color:var(--danger)">${fmt(d.price*(1-d.ins/100))}</b></div>
      <button class="btn btn-p" onclick="openBook(${d.id})">احجز موعد</button>
    </div>`;
  });
  if(!grid.innerHTML) grid.innerHTML='<p style="color:var(--muted)">لا نتائج مطابقة.</p>';
}
// ---------- الحجز ----------
let curDoc=null;
function openBook(docId, prefillSpec){
  curDoc = doctorById(docId);
  document.getElementById('bookDoc').innerHTML = `
    <div class="alert alert-info"><b>${curDoc.name}</b> · ${curDoc.spec} · ★ ${curDoc.rating}</div>`;
  const d = document.getElementById('bDate'); d.min=today(); d.value=today();
  const s = document.getElementById('bSlot'); s.innerHTML = SLOTS.map(x=>`<option>${x}</option>`).join('');
  document.getElementById('bFor').innerHTML = famOptions();
  document.getElementById('bSym').value = prefillSpec || '';
  updateSum();
  ['bSlot','bDate','bFor'].forEach(id=>document.getElementById(id).onchange=updateSum);
  document.getElementById('bookModal').classList.add('open');
}
function updateSum(){
  const pay = curDoc.price*(1-curDoc.ins/100);
  document.getElementById('bSum').innerHTML = `
    <div class="row"><span>الكشفية الكاملة</span><span>${fmt(curDoc.price)}</span></div>
    <div class="row"><span>يغطيها الضمان (${curDoc.ins}%)</span><span>${fmt(curDoc.price*curDoc.ins/100)}</span></div>
    <div class="row total"><span>تدفع عند العيادة</span><span>${fmt(pay)}</span></div>
    <small style="color:var(--muted)">السعر نهائي قبل تأكيد الحجز - بلا مفاجآت مالية.</small>`;
}
function closeBook(){ document.getElementById('bookModal').classList.remove('open'); }
function confirmBooking(){
  const a = addAppt({doctorId:curDoc.id, date:bDate.value, slot:bSlot.value,
    for:bFor.value, symptoms:bSym.value.trim(), price:curDoc.price,
    pay:curDoc.price*(1-curDoc.ins/100)});
  closeBook();
  toast(`تم تأكيد حجزك مع <b>${curDoc.name}</b> يوم ${a.date} على ${a.slot}.<br>تدفع <b>${fmt(a.pay)}</b> فقط عند العيادة.`);
  renderAppts(); renderQueue();
}
// ---------- المواعيد والطابور ----------
function renderAppts(){
  const list = getAppts().sort((a,b)=>(a.date+a.slot).localeCompare(b.date+b.slot));
  const el = document.getElementById('apptList');
  if(!list.length){ el.innerHTML='<div class="alert alert-info">ما عندك حتى موعد لحد الآن - احجز من الصفحة الرئيسية.</div>'; return; }
  el.innerHTML = `<table><tr><th>الطبيب</th><th>التاريخ</th><th>التوقيت</th><th>عن</th><th>الأعراض</th><th>تدفع</th><th></th></tr>` +
    list.map(a=>{const d=doctorById(a.doctorId); return `<tr>
      <td><b>${d.name}</b><br><small style="color:var(--muted)">${d.spec}</small></td>
      <td>${a.date===today()?'<b>اليوم</b>':a.date}</td><td>${a.slot}</td><td>${a.for}</td>
      <td>${a.symptoms||'-'}</td><td><b style="color:var(--danger)">${fmt(a.pay)}</b></td>
      <td><button class="btn btn-danger btn-sm" onclick="cancelAppt('${a.id}')">إلغاء</button></td></tr>`;}).join('') + '</table>';
}
function cancelAppt(id){ saveAppts(getAppts().filter(a=>a.id!==id)); renderAppts(); renderQueue(); toast('تم إلغاء الموعد - سيتم إشعار العيادة لملء الفراغ آلياً.'); }
function renderQueue(){
  const el = document.getElementById('queueLive'); el.innerHTML='';
  const mine = getAppts().filter(a=>a.date===today());
  if(!mine.length){ el.innerHTML='<div class="alert alert-info">ما عندك مواعيد اليوم.</div>'; return; }
  mine.forEach(a=>{
    const d = doctorById(a.doctorId);
    const p = queuePosition(a);
    let inner;
    if(!p){ inner = `<span class="badge b-info">${statusLabel(a.status)}</span>`; }
    else {
      inner = `<span class="badge b-warn">دورك: ${p.pos} من ${p.total}</span>
        <div class="qtime">الوقت المتوقع للدخول: بعد ~${p.waitMin} دقيقة</div>`;
    }
    el.innerHTML += `<div class="queue-card">
      <div class="qnum">${d.name.replace('د. ','').split(' ')[0][0]}${d.name.replace('د. ','').split(' ')[1][0]}</div>
      <div class="qinfo"><div class="qname">${d.name} - ${d.spec}</div>
      <div class="qsub">${a.slot} · عن: ${a.for}</div>${inner}</div></div>`;
  });
}
function statusLabel(s){ return {scheduled:'مجدول',waiting:'في الانتظار','in-progress':'داخل مع الطبيب',done:'انتهى','no-show':'لم يحضر'}[s]||s; }
// ---------- العائلة ----------
function addFamily(){
  const n=famName.value.trim(); if(!n) return toast('اكتب الاسم أولاً.');
  const f=getFam(); f.push({name:n, rel:famRel.value}); DB.set('kl_fam',f);
  famName.value=''; renderFam(); toast(`تمت إضافة <b>${n}</b> - تنجم تحجزلو/لها من حجز موعد.`);
}
function renderFam(){
  const f=getFam(); const el=document.getElementById('famList');
  el.innerHTML = f.length? f.map(x=>`<div class="price-row"><span>${x.name}</span><span class="badge b-info">${x.rel}</span></div>`).join('')
    : '<p style="color:var(--muted)">ما زدت حتى فرد عائلة.</p>';
}
// ---------- الفرز الذكي ----------
const TRIAGE = [
 {area:'ألم صدر أو خفقان', spec:'أخصائي قلب', syms:['ألم صدر شديد','خفقان','ضيق في التنفس','تعب عند المجهود']},
 {area:'أسنان ولسان', spec:'طبيب أسنان', syms:['ألم ضرس','تسوس','نزيف لثة','حساسية من البارد']},
 {area:'رأس وأعصاب', spec:'أخصائية أعصاب', syms:['صداع مستمر','دوخة','تنميل','أرق مزمن']},
 {area:'حالة عامة', spec:'طبيب عام', syms:['حمى','سعال','ألم عضلات','إرهاق عام']},
];
let tStep=1, tSel={area:null,syms:[],since:'',sev:''};
function renderTriage(){
  const b=document.getElementById('triageBody');
  document.querySelectorAll('#tsteps .step').forEach((s,i)=>s.classList.toggle('on', i<tStep));
  if(tStep===1){
    b.innerHTML=`<label>وين حاس المشكلة؟</label><div class="sym-grid">`+
      TRIAGE.map((t,i)=>`<div class="sym ${tSel.area===i?'sel':''}" onclick="tSel.area=${i};renderTriage()">${t.area}</div>`).join('')+`</div>
      <button class="btn btn-p" style="margin-top:16px" onclick="tStep=2;renderTriage()">التالي</button>`;
  } else if(tStep===2){
    if(tSel.area===null){tStep=1; return renderTriage();}
    b.innerHTML=`<label>اختار الأعراض اللي عندك:</label><div class="sym-grid">`+
      TRIAGE[tSel.area].syms.map(s=>`<div class="sym ${tSel.syms.includes(s)?'sel':''}" onclick="toggleSym('${s}')">${s}</div>`).join('')+`</div>
      <label>منذ متى؟</label><select onchange="tSel.since=this.value">
        <option value="">اختار...</option><option>اليوم</option><option>منذ 2-3 أيام</option><option>منذ أسبوع</option><option>أكثر من أسبوع</option></select>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button class="btn btn-s" onclick="tStep=1;renderTriage()">رجوع</button>
        <button class="btn btn-p" style="flex:1" onclick="tStep=3;renderTriage()">عرض النتيجة</button></div>`;
  } else {
    const red = tSel.syms.filter(s=>RED_FLAGS.includes(s));
    const spec = TRIAGE[tSel.area].spec;
    const doc = DOCTORS.find(d=>d.spec===spec);
    b.innerHTML = red.length
      ? `<div class="alert alert-danger">تنبيه طارئ: الأعراض اللي وصفتها (${red.join('، ')}) قد تكون علامات خطر.<br>اتصل بالإسعاف فوراً (190 أو 141) ولا اذهب لأقرب مصلحة استعجالات.</div>
         <button class="btn btn-s" onclick="tStep=1;tSel={area:null,syms:[],since:'',sev:''};renderTriage()">إعادة الفرز</button>`
      : `<div class="alert alert-ok">بناءً على أعراضك، التخصص الأنسب: <b>${spec}</b></div>
         <div class="card" style="box-shadow:none;border:1px solid #e2e8f0">
           <div class="doc-name">${doc.name} · ${doc.spec} · ★ ${doc.rating}</div>
           <div class="price-row"><span>تدفع أنت</span><b style="color:var(--danger)">${fmt(doc.price*(1-doc.ins/100))}</b></div>
         </div>
         <div style="display:flex;gap:10px;margin-top:14px">
           <button class="btn btn-p" style="flex:1" onclick="navShow('home');openBook(${doc.id},'${tSel.syms.join('، ')}')">احجز عند ${doc.name}</button>
           <button class="btn btn-s" onclick="tStep=1;tSel={area:null,syms:[],since:'',sev:''};renderTriage()">إعادة الفرز</button></div>`;
  }
}
function toggleSym(s){
  const i=tSel.syms.indexOf(s);
  i<0? tSel.syms.push(s) : tSel.syms.splice(i,1);
  renderTriage();
}
// ---------- تشغيل ----------
renderDocs(); renderAppts(); renderQueue(); renderFam(); renderTriage();
setInterval(renderQueue, 15000);
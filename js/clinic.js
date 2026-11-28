function bootDay(){
  // فتح اليوم: المواعيد المجدولة لليوم تصبح "في الانتظار" تلقائياً
  const all=getAppts(); let ch=false;
  all.forEach(a=>{ if(a.date===today() && a.status==='scheduled'){a.status='waiting'; ch=true;} });
  if(ch) saveAppts(all);
}
function renderStats(){
  const t=getAppts().filter(a=>a.date===today());
  const done=t.filter(a=>a.status==='done').length;
  const no=t.filter(a=>a.status==='no-show').length;
  const wait=t.filter(a=>a.status==='waiting').length;
  const rev=t.filter(a=>a.status==='done').reduce((s,a)=>s+a.pay,0);
  stats.innerHTML=`
    <div class="stat"><div class="num">${t.length}</div><div class="lbl">مواعيد اليوم</div></div>
    <div class="stat"><div class="num" style="color:var(--ok)">${done}</div><div class="lbl">تمت الكشف</div></div>
    <div class="stat"><div class="num" style="color:var(--warn)">${wait}</div><div class="lbl">في الانتظار الآن</div></div>
    <div class="stat"><div class="num" style="color:var(--danger)">${no}</div><div class="lbl">عدم حضور</div></div>
    <div class="stat"><div class="num" style="color:var(--primary-d)">${fmt(rev)}</div><div class="lbl">إيراد اليوم</div></div>`;
}
function renderBoards(){
  const el=document.getElementById('boards'); el.innerHTML='';
  DOCTORS.forEach(d=>{
    const q=todayQueue(d.id);
    el.innerHTML+=`<div class="card" style="margin-bottom:18px">
      <h3 style="margin-bottom:12px">${d.name} <span class="badge b-info">${d.spec}</span>
      <span style="font-size:.8rem;color:var(--muted)">· ${q.filter(a=>a.status==='waiting').length} في الانتظار</span></h3>
      ${q.length? q.map((a,i)=>`
        <div class="queue-card" style="box-shadow:none;border-color:${a.status==='in-progress'?'var(--primary)':a.status==='done'?'#86efac':a.status==='no-show'?'#fca5a5':'#e2e8f0'}">
          <div class="qnum">${i+1}</div>
          <div class="qinfo"><div class="qname">${a.for}</div>
            <div class="qsub">${a.slot} · ${a.symptoms||''}</div></div>
          <span class="badge ${a.status==='done'?'b-ok':a.status==='no-show'?'b-danger':a.status==='in-progress'?'b-info':'b-warn'}">${statusLabel(a.status)}</span>
          ${a.status==='waiting'?`<button class="btn btn-p btn-sm" onclick="callNext('${d.id}','${a.id}')">استدعاء</button>
          <button class="btn btn-danger btn-sm" onclick="noShow('${d.id}','${a.id}')">غياب</button>`:''}
          ${a.status==='in-progress'?`<button class="btn btn-s btn-sm" onclick="finish('${d.id}','${a.id}')">إنهاء</button>`:''}
        </div>`).join('') : '<p style="color:var(--muted);font-size:.88rem">لا مواعيد لهذا الطبيب اليوم.</p>'}
    </div>`;
  });
}
function callNext(docId, apptId){
  const all=getAppts();
  const busy=all.find(a=>a.doctorId==docId && a.status==='in-progress');
  if(busy) return toast('الطبيب مشغول مع مريض آخر - أنهِ الكشف الحالي أولاً.');
  const a=all.find(x=>x.id===apptId); if(a) a.status='in-progress'; saveAppts(all);
  renderAll(); toast(`تم استدعاء <b>${a.for}</b> - وصله إشعار: "أنت التالي، تفضل بالدخول".`);
}
function finish(docId, apptId){
  const all=getAppts(); const a=all.find(x=>x.id===apptId);
  if(a) a.status='done'; saveAppts(all); renderAll();
  toast(`انتهى كشف <b>${a.for}</b> · الإيراد المضاف: <b>${fmt(a.pay)}</b>`);
}
function noShow(docId, apptId){
  const all=getAppts(); const a=all.find(x=>x.id===apptId);
  if(a) a.status='no-show'; saveAppts(all); renderAll();
  // Auto-Backfill: ابحث عن أقمر مرشح في قائمة الانتظار (موعد مجدول لنفس الطبيب اليوم أو أي موعد مستقبلي)
  const cand = all.find(x=>x.doctorId==docId && x.status==='scheduled' && x.date>=today());
  if(cand){
    cand.status='waiting'; saveAppts(all); renderAll();
    toast(`غياب <b>${a.for}</b>...<br>تم ملء الفراغ آلياً: استُدعي <b>${cand.for}</b> (${cand.slot}) خلال ثوانٍ بدل ضياع وقت الطبيب.`, 6000);
  } else {
    toast(`غياب <b>${a.for}</b> - لا يوجد مرشحون في قائمة الانتظار حالياً.`);
  }
}
function renderAll(){ renderStats(); renderBoards(); }
bootDay(); renderAll(); setInterval(renderBoards, 10000);
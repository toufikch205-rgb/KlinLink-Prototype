const ME = DOCTORS[0]; // الطبيب المتصل (قابل للتغيير)
docHello.textContent = ME.name;
todayStr.textContent = new Date().toLocaleDateString('ar-TN',{weekday:'long', day:'numeric', month:'long'});

function renderSchedule(){
  const appts = todayQueue(ME.id);
  const el = document.getElementById('schedule');
  if(!appts.length){ el.innerHTML='<div class="alert alert-info">لا مواعيد اليوم.</div>'; return; }
  el.innerHTML = `<h2 class="section-title">مواعيد اليوم (${appts.length})</h2><table>
    <tr><th>الوقت</th><th>المريض</th><th>الأعراض المسجلة</th><th>الحالة</th><th></th></tr>` +
    appts.map(a=>`<tr>
      <td><b>${a.slot}</b></td><td>${a.for}</td><td>${a.symptoms||'-'}</td>
      <td><span class="badge ${a.status==='done'?'b-ok':a.status==='no-show'?'b-danger':a.status==='in-progress'?'b-info':'b-warn'}">${statusLabel(a.status)}</span></td>
      <td>${a.status!=='done'&&a.status!=='no-show'? `<button class="btn btn-p btn-sm" onclick="openConsult('${a.id}')">فتح الملف</button>`:'—'}</td>
    </tr>`).join('')+'</table>';
}
function openConsult(id){
  const a = getAppts().find(x=>x.id===id); if(!a) return;
  const meds = DB.get('kl_rx_'+id, []);
  document.getElementById('workArea').innerHTML = `
  <h2 class="section-title">ملف الكشف - ${a.for} (${a.slot})</h2>
  <div class="two-col">
    <div class="card">
      <h3>ملخص ما قبل الكشف (تلقائي)</h3>
      <div class="alert alert-info" style="margin-top:10px">
        <b>الأعراض (زمنياً):</b> ${a.symptoms||'غير مسجلة'}<br>
        <b>منذ:</b> حسب تسجيل المريض · <b>حساسية معروفة:</b> لا شيء مسجل<br>
        <b>تحاليل سابقة:</b> لا يوجد · <b>أدوية حالية:</b> <span id="curMeds">${meds.map(m=>m.name).join('، ')||'لا شيء'}</span>
      </div>
      <h3 style="margin-top:14px">تقرير الكشف (SOAP)</h3>
      <label>الشكوى والأعراض (S)</label><textarea id="soapS">${a.symptoms||''}</textarea>
      <label>الفحص (O)</label><textarea id="soapO" placeholder="ضغط، نبض، فحص سريري..."></textarea>
      <label>التقييم (A)</label><textarea id="soapA" placeholder="التشخيص..."></textarea>
      <label>الخطة (P)</label><textarea id="soapP" placeholder="المتابعة، تحاليل..."></textarea>
      <button class="btn btn-p" style="margin-top:12px" onclick="saveSoap('${id}')">حفظ التقرير</button>
    </div>
    <div class="card">
      <h3>وصفة إلكترونية ذكية</h3>
      <div id="rxList">${meds.map((m,i)=>rxRow(m,i,id)).join('')||'<p style="color:var(--muted);font-size:.85rem">لا أدوية بعد.</p>'}</div>
      <div class="rx-item" style="margin-top:10px">
        <input id="rxName" list="medList" placeholder="اسم الدواء...">
        <datalist id="medList"><option>إيبوبروفين</option><option>باراسيتامول</option><option>أموكسيسيلين</option><option>وارفارين</option><option>أسبرين</option><option>أوميبرازول</option><option>فيتامين د</option></datalist>
        <input id="rxDose" placeholder="الجرعة" style="max-width:110px">
        <button class="btn btn-p btn-sm" onclick="addRx('${id}')">إضافة</button>
      </div>
      <div id="rxWarn"></div>
      <button class="btn btn-s" style="margin-top:12px" onclick="finishAppt('${id}')">إنهاء الكشف وإرسال الوصفة</button>
    </div>
  </div>`;
  window.scrollTo({top:document.getElementById('workArea').offsetTop-80, behavior:'smooth'});
}
function rxRow(m,i,aid){
  return `<div class="rx-item"><input value="${m.name} - ${m.dose}" disabled>
    <button class="btn btn-danger btn-sm" onclick="delRx(${i},'${aid}')">حذف</button></div>`;
}
function addRx(aid){
  const n=rxName.value.trim(); if(!n) return;
  const meds=DB.get('kl_rx_'+aid,[]); meds.push({name:n,dose:rxDose.value||'حسب الحاجة'});
  DB.set('kl_rx_'+aid, meds); rxName.value=''; rxDose.value='';
  checkInteractions(meds); openConsult(aid);
}
function delRx(i,aid){ const meds=DB.get('kl_rx_'+aid,[]); meds.splice(i,1); DB.set('kl_rx_'+aid,meds); openConsult(aid); }
function checkInteractions(meds){
  const names = meds.map(m=>m.name); const w=document.getElementById('rxWarn'); if(!w) return;
  let html='';
  Object.keys(INTERACTIONS).forEach(pair=>{
    const [x,y]=pair.split('+');
    if(names.includes(x)&&names.includes(y)) html+=`<div class="alert alert-danger">${INTERACTIONS[pair]}</div>`;
  });
  if(!html && meds.some(m=>['إيبوبروفين','أسبرين'].includes(m.name)))
    html='<div class="alert alert-warn">تنبيه: مضاد التهاب قد يؤثر على المعدة - يفضل مع الطعام.</div>';
  w.innerHTML=html;
}
function saveSoap(aid){
  DB.set('kl_soap_'+aid, {s:soapS.value,o:soapO.value,a:soapA.value,p:soapP.value});
  toast('تم حفظ التقرير - سيصل للمريض كـ"خطة خروج مبسطة".');
}
function finishAppt(aid){
  const all=getAppts(); const a=all.find(x=>x.id===aid);
  if(a) a.status='done'; saveAppts(all);
  document.getElementById('workArea').innerHTML=`<div class="alert alert-ok">تم إنهاء كشف <b>${a.for}</b>.<br>
    أُرسلت الوصفة إلكترونياً للمريض وتحولت لمنبهات دواء في تطبيقه.</div>`;
  renderSchedule(); toast('تم إرسال الوصفة + خطة الخروج للمريض آلياً.');
}
renderSchedule();
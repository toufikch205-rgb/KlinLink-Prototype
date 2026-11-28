// ===== KlinLink - النواة المشتركة =====
const DOCTORS = [
  {id:1, name:'د. هالة منصور',  spec:'طبيب عام',    price:60,  ins:80, rating:4.9, color:'#0e7490'},
  {id:2, name:'د. سلمان بيشوكو', spec:'طبيب أسنان',  price:90,  ins:70, rating:4.8, color:'#7c3aed'},
  {id:3, name:'د. آدم كارتر',   spec:'أخصائي قلب',   price:120, ins:75, rating:4.9, color:'#dc2626'},
  {id:4, name:'د. صوفيا ريد',   spec:'أخصائية أعصاب', price:110, ins:75, rating:4.7, color:'#0d9488'},
];
const SLOTS = ['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','13:00','13:30','14:00','14:30'];
const SPEC_MAP = {'قلب':'أخصائي قلب','أسنان':'طبيب أسنان','أعصاب':'أخصائية أعصاب','عام':'طبيب عام'};
const RED_FLAGS = ['ألم صدر شديد','ضيق في التنفس','فقدان وعي','نزيف حاد','ألم صدر يمتد للذراع'];
const INTERACTIONS = {
  'إيبوبروفين+وارفارين':'تحذير: تداخل خطير - إيبوبروفين يزيد خطر النزيف مع الوارفارين',
  'أسبرين+وارفارين':'تحذير: تداخل خطير - يجب مراجعة الطبيب قبل الجمع بينهما',
};

const DB = {
  get(k, d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d }catch(e){ return d } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)) }
};
const uid = () => Math.random().toString(36).slice(2,9);
const today = () => new Date().toISOString().slice(0,10);
const doctorById = id => DOCTORS.find(d=>d.id==id);
const fmt = n => n.toLocaleString('ar-TN') + ' د.ت';

function toast(msg, ms=4500){
  let t = document.querySelector('.toast');
  if(!t){ t=document.createElement('div'); t.className='toast'; document.body.appendChild(t); }
  t.innerHTML = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), ms);
}
function navShow(id){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.querySelectorAll('nav button[data-v]').forEach(b=>b.classList.toggle('active', b.dataset.v===id));
  window.scrollTo({top:0});
}
function getAppts(){ return DB.get('kl_appts', []); }
function saveAppts(a){ DB.set('kl_appts', a); }
function getFam(){ return DB.get('kl_fam', []); }
function addAppt(a){
  const all = getAppts(); a.id = uid(); a.status='scheduled'; a.queueNo = null;
  all.push(a); saveAppts(all); return a;
}
// حالة الطابور: المواعيد المؤكدة ليوم اليوم تصبح في الانتظار
function todayQueue(doctorId){
  return getAppts()
    .filter(a=>a.date===today() && a.doctorId==doctorId)
    .sort((x,y)=>x.slot.localeCompare(y.slot));
}
function queuePosition(a){
  const q = todayQueue(a.doctorId).filter(x=>['waiting','in-progress'].includes(x.status));
  const i = q.findIndex(x=>x.id===a.id);
  return i<0 ? null : {pos:i+1, total:q.length, waitMin:i*15};
}
function famOptions(sel){
  let h = '<option value="أنا">عن نفسي</option>';
  getFam().forEach(f=> h += `<option value="${f.name}">${f.name} (${f.rel})</option>`);
  return h;
}
function seedDemo(){
  if(DB.get('kl_seeded')) return;
  const t = today();
  addAppt({doctorId:2, date:t, slot:'09:00', for:'أنا', symptoms:'ألم في الضرس السفلي', price:90, pay:27, status:'scheduled'});
  addAppt({doctorId:1, date:t, slot:'10:30', for:'الوالدة', symptoms:'ارتفاع ضغط - متابعة', price:60, pay:12, status:'scheduled'});
  addAppt({doctorId:3, date:t, slot:'11:00', for:'أنا', symptoms:'خفقان ودوخة خفيفة', price:120, pay:30, status:'scheduled'});
  DB.set('kl_seeded', true);
}
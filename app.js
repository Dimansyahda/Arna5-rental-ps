'use strict';
/* ===== Data awal (ubah sesuai kondisi rental) ===== */
const UNITS=[
 {id:1,name:'Unit 01',type:'PS5',rate:15000,games:['EA FC 26','Spider-Man 2','God of War Ragnarök','Tekken 8']},
 {id:2,name:'Unit 02',type:'PS5',rate:15000,games:['Gran Turismo 7','Astro Bot','It Takes Two']},
 {id:3,name:'Unit 03',type:'PS4',rate:10000,games:['FIFA 23','GTA V','Mortal Kombat 11']},
 {id:4,name:'Unit 04',type:'PS4',rate:10000,games:['PES 2021','Need for Speed','Overcooked 2']},
 {id:5,name:'Unit 05',type:'PS3',rate:6000,games:['Winning Eleven','God of War 3','Street Fighter IV']},
 {id:6,name:'Unit 06',type:'PS3',rate:6000,games:['Tekken Tag 2','Dragon Ball Xenoverse']}
];
const METHODS=['QRIS','Transfer Bank','E-Wallet','Tunai di Tempat'];
const KEY='arma5-v1';

/* ===== Helper ===== */
const $=(s,r=document)=>r.querySelector(s);
const rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const toMin=t=>{const[h,m]=t.split(':');return +h*60+ +m};
const fromMin=m=>`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`;
const unit=id=>UNITS.find(u=>u.id===+id);
const est=r=>unit(r.unitId).rate*r.minutes/60;
const dur=m=>m%60?`${Math.floor(m/60)}j ${m%60}m`:`${m/60} jam`;
const fdate=s=>new Date(s+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});

/* ===== Penyimpanan ===== */
function seed(){
  const users=[
    {id:'u1',name:'Ibu Hidayah',email:'pemilik@arma5.id',pw:'pemilik123',role:'pemilik'},
    {id:'u2',name:'Operator Arma5',email:'operator@arma5.id',pw:'operator123',role:'operator'},
    {id:'u3',name:'Pelanggan Demo',email:'demo@arma5.id',pw:'demo123',role:'pelanggan'}];
  const res=[];let s=7;const rnd=()=>(s=(s*9301+49297)%233280)/233280;
  for(let d=1;d<=14;d++){
    const day=new Date();day.setDate(day.getDate()-d);
    const n=3+Math.floor(rnd()*4);
    for(let k=0;k<n;k++){
      const u=UNITS[Math.floor(rnd()*UNITS.length)],mins=60*(1+Math.floor(rnd()*3));
      res.push({id:`s${d}-${k}`,userId:'u3',unitId:u.id,date:dstr(day),start:fromMin((10+Math.floor(rnd()*12))*60),
        minutes:mins,method:METHODS[Math.floor(rnd()*4)],status:'Selesai',paid:true,cost:u.rate*mins/60});
    }
  }
  return {users,res,me:null};
}
let db;
try{db=JSON.parse(localStorage.getItem(KEY))}catch(e){db=null}
db=db||seed();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}};
const me=()=>db.users.find(u=>u.id===db.me);
const active=id=>db.res.find(r=>r.unitId===+id&&r.status==='Berjalan');
const status=u=>active(u.id)?'Digunakan':'Tersedia';

/* Cek bentrok jadwal pada unit yang sama */
function conflict(unitId,date,start,minutes,ignore){
  const a=toMin(start),b=a+minutes;
  return db.res.find(r=>r.id!==ignore&&r.unitId===+unitId&&r.date===date&&['Dipesan','Berjalan'].includes(r.status)
    &&a<toMin(r.start)+r.minutes&&toMin(r.start)<b);
}
function freeSlots(unitId,date,minutes){
  const out=[];
  for(let m=600;m+minutes<=1380&&out.length<4;m+=30)if(!conflict(unitId,date,fromMin(m),minutes))out.push(fromMin(m));
  return out;
}

/* ===== UI umum ===== */
function toast(msg,type){
  const t=$('#toast');t.textContent=msg;t.className='show '+(type||'');
  clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',3600);
}
const badge=s=>`<span class="badge ${{Tersedia:'ok',Selesai:'ok',Digunakan:'bad',Berjalan:'bad',Dipesan:'warn',Dibatalkan:'bad'}[s]||''}">${s}</span>`;

function nav(route){
  const u=me();
  const L=[['unit','Unit & Tarif']];
  if(!u)L.push(['masuk','Masuk / Daftar']);
  if(u?.role==='pelanggan')L.push(['riwayat','Riwayat']);
  if(u?.role==='operator')L.push(['operator','Sesi & Kasir']);
  if(u?.role==='pemilik')L.push(['dashboard','Dashboard']);
  $('#nav').innerHTML=L.map(([r,t])=>`<a href="#/${r}" ${r===route?'aria-current="page"':''}>${t}</a>`).join('')
    +(u?`<button data-act="logout">Keluar (${esc(u.name.split(' ')[0])})</button>`:'');
}

/* ===== Halaman: Unit ===== */
const F={q:'',type:'',max:'',st:''};
function listHTML(){
  const l=UNITS.filter(u=>(!F.type||u.type===F.type)&&(!F.max||u.rate<=+F.max)&&(!F.st||status(u)===F.st)
    &&(!F.q||(u.name+' '+u.type+' '+u.games.join(' ')).toLowerCase().includes(F.q.toLowerCase())));
  const canBook=!me()||me().role==='pelanggan';
  return l.map(u=>`<article class="card glow">
    <div class="row"><span class="chip type">${u.type}</span>${badge(status(u))}</div>
    <h3>${u.name}</h3>
    <div class="price">${rp(u.rate)} <small>/ jam</small></div>
    <div class="chips">${u.games.map(g=>`<span class="chip">${esc(g)}</span>`).join('')}</div>
    ${canBook?`<button class="btn pri" data-act="book" data-id="${u.id}">Reservasi</button>`:''}
  </article>`).join('')||'<p class="empty">Unit tidak ditemukan. Coba ubah kata kunci atau filter.</p>';
}
function vUnit(){
  return `<section class="hero"><h1>Main PlayStation, <span style="color:var(--ac)">tanpa antre.</span></h1>
    <p>Cek unit, game, tarif, dan ketersediaan. Pilih jadwal, lalu reservasi dari HP atau laptop.</p></section>
  <form class="filters" id="flt" onsubmit="return false">
    <label>Cari unit atau game<input id="fq" type="search" placeholder="mis. Tekken, PS5" value="${esc(F.q)}"></label>
    <label>Konsol<select id="ft"><option value="">Semua</option>${['PS5','PS4','PS3'].map(t=>`<option ${F.type===t?'selected':''}>${t}</option>`).join('')}</select></label>
    <label>Tarif maks.<select id="fm"><option value="">Semua</option>${[6000,10000,15000].map(v=>`<option value="${v}" ${F.max==v?'selected':''}>${rp(v)}/jam</option>`).join('')}</select></label>
    <label>Status<select id="fs"><option value="">Semua</option>${['Tersedia','Digunakan'].map(t=>`<option ${F.st===t?'selected':''}>${t}</option>`).join('')}</select></label>
  </form><div class="grid" id="list">${listHTML()}</div>`;
}

/* ===== Reservasi (dialog) ===== */
function openBook(id){
  const u=me();
  if(!u){toast('Silakan masuk dulu untuk reservasi','bad');location.hash='#/masuk';return}
  const x=unit(id),today=dstr(new Date());
  $('#dlg').innerHTML=`<h2>Reservasi ${x.name} <span class="chip type">${x.type}</span></h2>
  <form id="bk">
    <label>Tanggal<select name="date">${Array.from({length:15},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i);
      return `<option value="${dstr(d)}">${d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${i?'':' (hari ini)'}</option>`}).join('')}</select></label>
    <label>Jam mulai<select name="start"></select></label>
    <label>Durasi<select name="min">${[60,90,120,180,240].map(m=>`<option value="${m}">${dur(m)}</option>`).join('')}</select></label>
    <label>Metode pembayaran<select name="method">${METHODS.map(m=>`<option>${m}</option>`).join('')}</select></label>
    <p class="price" id="est"></p><p class="err" id="berr" role="alert"></p>
    <div class="row"><button type="button" class="btn" data-act="close">Batal</button><button class="btn pri">Konfirmasi reservasi</button></div>
  </form>`;
  const f=$('#bk'),upd=()=>{$('#est').textContent='Perkiraan biaya: '+rp(x.rate*f.min.value/60)};
  /* Pilihan jam: 10:00–23:00 per 30 menit; jam yang lewat/terisi dinonaktifkan */
  const fillTimes=()=>{
    const m=+f.min.value,date=f.date.value,keep=f.start.value||'16:00';let h='';
    for(let t=600;t+m<=1380;t+=30){
      const s=fromMin(t),past=new Date(date+'T'+s)<new Date(),busy=!past&&conflict(id,date,s,m);
      h+=`<option value="${s}" ${past||busy?'disabled':''}>${s}${past?' (lewat)':busy?' (terisi)':''}</option>`;
    }
    f.start.innerHTML=h;
    const ok=[...f.start.options].filter(o=>!o.disabled);
    f.start.value=ok.some(o=>o.value===keep)?keep:(ok[0]?ok[0].value:'');
    $('#berr').textContent=ok.length?'':'Tidak ada jam kosong untuk tanggal dan durasi ini. Coba tanggal atau durasi lain.';
  };
  f.oninput=e=>{if(e.target.name==='date'||e.target.name==='min')fillTimes();upd()};
  fillTimes();upd();
  f.onsubmit=e=>{
    e.preventDefault();
    const m=+f.min.value,date=f.date.value,st=f.start.value;
    if(!date||!st||toMin(st)<600||toMin(st)+m>1380)return $('#berr').textContent='Jam operasional 10:00–23:00. Pilih jam lain.';
    if(new Date(date+'T'+st)<new Date())return $('#berr').textContent='Waktu sudah lewat. Pilih jadwal berikutnya.';
    if(conflict(id,date,st,m)){const s=freeSlots(id,date,m);
      return $('#berr').textContent='Unit sudah dipesan pada jadwal itu. '+(s.length?'Jam tersedia: '+s.join(', ')+'.':'Tidak ada jam kosong hari itu.')}
    db.res.push({id:'r'+Date.now(),userId:u.id,unitId:id,date,start:st,minutes:m,method:f.method.value,status:'Dipesan',paid:false});
    save();$('#dlg').close();toast('Reservasi berhasil dibuat');location.hash='#/riwayat';render();
  };
  $('#dlg').showModal();
}

/* ===== Halaman: Riwayat pelanggan ===== */
function vRiwayat(){
  const l=db.res.filter(r=>r.userId===db.me).sort((a,b)=>(b.date+b.start).localeCompare(a.date+a.start));
  return `<h1>Riwayat Penyewaan</h1>`+(l.length?`<div class="scroll"><table><thead><tr><th>Tanggal</th><th>Jam</th><th>Unit</th><th>Durasi</th><th>Biaya</th><th>Bayar</th><th>Status</th><th></th></tr></thead><tbody>
  ${l.map(r=>`<tr><td>${fdate(r.date)}</td><td>${r.start}</td><td>${unit(r.unitId).name}</td><td>${dur(r.minutes)}</td><td>${rp(r.paid?r.cost:est(r))}</td>
  <td>${esc(r.method)} ${r.paid?'<span class="badge ok">Lunas</span>':''}</td><td>${badge(r.status)}</td>
  <td>${r.status==='Dipesan'?`<button class="btn sm dng" data-act="cancel" data-id="${r.id}">Batalkan</button>`:''}</td></tr>`).join('')}
  </tbody></table></div>`:'<p class="empty">Belum ada riwayat penyewaan.</p>');
}

/* ===== Halaman: Operator ===== */
function vOperator(){
  const run=db.res.filter(r=>r.status==='Berjalan'),wait=db.res.filter(r=>r.status==='Dipesan').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)),
    due=db.res.filter(r=>!r.paid&&['Berjalan','Selesai'].includes(r.status));
  return `<h1>Sesi & Kasir</h1><h2>Sesi berjalan</h2><div class="grid">
  ${run.map(r=>`<article class="card"><div class="row"><h3>${unit(r.unitId).name}</h3><span class="chip type">${unit(r.unitId).type}</span></div>
    <div class="timer" data-end="${r.endsAt}">--:--:--</div><p class="mut">Mulai ${r.start} · ${dur(r.minutes)} · ${rp(est(r))}</p>
    <div class="row"><button class="btn sm" data-act="ext" data-id="${r.id}" data-m="30">+30 mnt</button><button class="btn sm" data-act="ext" data-id="${r.id}" data-m="60">+60 mnt</button>
    <button class="btn sm dng" data-act="end" data-id="${r.id}">Akhiri</button></div></article>`).join('')||'<p class="empty">Tidak ada sesi berjalan.</p>'}</div>
  <h2 style="margin-top:1.5rem">Reservasi menunggu</h2><div class="grid">
  ${wait.map(r=>`<article class="card"><h3>${unit(r.unitId).name} · ${r.start}</h3><p class="mut">${fdate(r.date)} · ${dur(r.minutes)} · ${esc(r.method)}</p>
    <button class="btn pri" data-act="start" data-id="${r.id}">Mulai sesi</button></article>`).join('')||'<p class="empty">Tidak ada reservasi menunggu.</p>'}</div>
  <h2 style="margin-top:1.5rem">Pembayaran belum lunas</h2><div class="grid">
  ${due.map(r=>`<article class="card"><h3>${unit(r.unitId).name} · ${rp(est(r))}</h3><p class="mut">${fdate(r.date)} · ${dur(r.minutes)} · ${esc(r.method)}</p>
    <button class="btn pri" data-act="pay" data-id="${r.id}">Konfirmasi lunas</button></article>`).join('')||'<p class="empty">Semua pembayaran sudah tercatat.</p>'}</div>`;
}

/* ===== Halaman: Dashboard & laporan pemilik ===== */
const R={from:dstr(new Date(Date.now()-6*864e5)),to:dstr(new Date())};
function reportRows(){return db.res.filter(r=>r.status==='Selesai'&&r.date>=R.from&&r.date<=R.to)}
function report(){
  const rows=reportRows();
  if(!rows.length)return '<p class="empty">Data tidak tersedia pada rentang tanggal tersebut.</p>';
  const rev=rows.filter(r=>r.paid).reduce((a,r)=>a+r.cost,0),hrs=rows.reduce((a,r)=>a+r.minutes,0)/60;
  const H={},U={},D={};
  rows.forEach(r=>{const h=Math.floor(toMin(r.start)/60);H[h]=(H[h]||0)+1;
    const u=U[r.unitId]=U[r.unitId]||{n:0,h:0,v:0},d=D[r.date]=D[r.date]||{n:0,h:0,v:0};
    [u,d].forEach(o=>{o.n++;o.h+=r.minutes/60;o.v+=r.paid?r.cost:0})});
  const mx=Math.max(...Object.values(H)),peak=Object.keys(H).find(h=>H[h]===mx);
  const top=Object.entries(U).sort((a,b)=>b[1].h-a[1].h),th=top[0][1].h;
  return `<div class="stats">
    <div class="card stat"><span class="mut">Pendapatan</span><b>${rp(rev)}</b></div>
    <div class="card stat"><span class="mut">Total sesi</span><b>${rows.length}</b></div>
    <div class="card stat"><span class="mut">Jam terpakai</span><b>${hrs.toFixed(1)} jam</b></div>
    <div class="card stat"><span class="mut">Jam tersibuk</span><b>${peak}:00</b></div></div>
  <div class="cols"><div class="card"><h3>Jam sibuk (jumlah sesi)</h3><div class="bars">
    ${Array.from({length:13},(_,i)=>i+10).map(h=>`<div title="${h}:00 – ${H[h]||0} sesi"><i style="--v:${(H[h]||0)/mx*100}%"></i>${h}</div>`).join('')}</div></div>
  <div class="card"><h3>Unit paling banyak digunakan</h3>
    ${top.map(([id,o])=>`<div><div class="row"><span>${unit(id).name} · ${unit(id).type}</span><span class="mut">${o.h.toFixed(1)} jam</span></div><div class="meter"><i style="--v:${o.h/th*100}%"></i></div></div>`).join('')}</div></div>
  <div class="scroll"><table><thead><tr><th>Tanggal</th><th>Sesi</th><th>Jam</th><th>Pendapatan</th></tr></thead><tbody>
  ${Object.entries(D).sort().map(([d,o])=>`<tr><td>${fdate(d)}</td><td>${o.n}</td><td>${o.h.toFixed(1)}</td><td>${rp(o.v)}</td></tr>`).join('')}</tbody></table></div>`;
}
function vDashboard(){
  return `<h1>Dashboard Pemilik</h1><form class="filters" onsubmit="return false">
    <label>Dari<input id="rf" type="date" value="${R.from}"></label><label>Sampai<input id="rt" type="date" value="${R.to}"></label>
    <label>&nbsp;<button class="btn" data-act="csv" type="button">Ekspor CSV</button></label></form><div id="rep">${report()}</div>`;
}

/* ===== Halaman: Masuk / Daftar ===== */
let tab='masuk';
function vMasuk(){
  return `<div style="max-width:28rem;margin-inline:auto"><h1>${tab==='masuk'?'Masuk':'Daftar Akun'}</h1>
  <div class="tabs"><button class="btn" data-act="tab" data-t="masuk" aria-pressed="${tab==='masuk'}">Masuk</button><button class="btn" data-act="tab" data-t="daftar" aria-pressed="${tab==='daftar'}">Daftar</button></div>
  <form id="auth" class="card">${tab==='daftar'?'<label>Nama<input name="name" required autocomplete="name"></label>':''}
    <label>Email<input name="email" type="email" required autocomplete="email"></label>
    <label>Kata sandi<input name="pw" type="password" required minlength="6" autocomplete="${tab==='masuk'?'current-password':'new-password'}"></label>
    <p class="err" id="aerr" role="alert"></p><button class="btn pri">${tab==='masuk'?'Masuk':'Buat akun'}</button></form>
  <p class="mut" style="margin-top:1rem">Akun demo: <code>demo@arma5.id</code> / demo123 (pelanggan), <code>operator@arma5.id</code> / operator123, <code>pemilik@arma5.id</code> / pemilik123</p></div>`;
}
function bindAuth(){
  const f=$('#auth');if(!f)return;
  f.onsubmit=e=>{
    e.preventDefault();
    const email=f.email.value.trim().toLowerCase(),pw=f.pw.value,err=m=>$('#aerr').textContent=m;
    const ex=db.users.find(u=>u.email===email);
    if(tab==='daftar'){
      if(!f.name.value.trim())return err('Nama wajib diisi.');
      if(!/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(pw))return err('Kata sandi minimal 6 karakter, kombinasi huruf dan angka.');
      if(ex)return err('Email sudah terdaftar.');
      const u={id:'u'+Date.now(),name:f.name.value.trim(),email,pw,role:'pelanggan'};db.users.push(u);db.me=u.id;
    }else{
      if(!ex||ex.pw!==pw)return err('Email atau kata sandi salah.');
      db.me=ex.id;
    }
    save();toast('Selamat datang, '+me().name);
    location.hash={pelanggan:'#/unit',operator:'#/operator',pemilik:'#/dashboard'}[me().role];render();
  };
}

/* ===== Aksi ===== */
const find=id=>db.res.find(r=>r.id===id);
const act={
  book:d=>openBook(+d.id),
  close:()=>$('#dlg').close(),
  tab:d=>{tab=d.t;render()},
  logout:()=>{db.me=null;save();location.hash='#/unit';render();toast('Anda sudah keluar')},
  cancel:d=>{find(d.id).status='Dibatalkan';save();render();toast('Reservasi dibatalkan')},
  start:d=>{
    const r=find(d.id);if(active(r.unitId))return toast('Unit masih digunakan sesi lain','bad');
    const n=new Date();Object.assign(r,{status:'Berjalan',date:dstr(n),start:fromMin(n.getHours()*60+n.getMinutes()),startedAt:Date.now(),endsAt:Date.now()+r.minutes*6e4});
    save();render();toast('Sesi dimulai');
  },
  ext:d=>{
    const r=find(d.id),add=+d.m,end=toMin(r.start)+r.minutes;
    const nx=db.res.filter(x=>x.id!==r.id&&x.unitId===r.unitId&&x.status==='Dipesan'&&x.date===r.date&&toMin(x.start)>=toMin(r.start)).sort((a,b)=>toMin(a.start)-toMin(b.start))[0];
    if(nx&&end+add>toMin(nx.start)){const max=toMin(nx.start)-end;
      return toast(max>0?`Bentrok dengan reservasi ${nx.start}. Maksimal tambah ${max} menit.`:`Bentrok dengan reservasi ${nx.start}. Perpanjangan ditolak.`,'bad')}
    r.minutes+=add;r.endsAt+=add*6e4;save();render();toast(`Waktu ditambah ${add} menit`);
  },
  end:d=>{
    const r=find(d.id);r.minutes=Math.max(r.minutes,Math.ceil((Date.now()-r.startedAt)/6e4));
    r.status='Selesai';r.cost=est(r);save();render();toast('Sesi selesai. Total '+rp(r.cost));
  },
  pay:d=>{const r=find(d.id);r.paid=true;r.cost=est(r);save();render();toast('Pembayaran dicatat lunas')},
  csv:()=>{
    const l=['Tanggal,Jam,Unit,Durasi (menit),Metode,Lunas,Biaya',...reportRows().map(r=>[r.date,r.start,unit(r.unitId).name,r.minutes,r.method,r.paid?'Ya':'Tidak',Math.round(r.cost)].join(','))];
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([l.join('\n')],{type:'text/csv'}));a.download=`laporan-arma5_${R.from}_${R.to}.csv`;a.click();
  }
};

/* ===== Router ===== */
const ROUTES={unit:vUnit,masuk:vMasuk,riwayat:vRiwayat,operator:vOperator,dashboard:vDashboard};
const NEED={riwayat:'pelanggan',operator:'operator',dashboard:'pemilik'};
function render(){
  let r=(location.hash||'#/unit').slice(2);if(!ROUTES[r])r='unit';
  const u=me();
  if(NEED[r]&&u?.role!==NEED[r])r=u?'unit':'masuk';
  if(r==='masuk'&&u)r='unit';
  $('#app').innerHTML=ROUTES[r]();nav(r);bindAuth();tick();
  $('#nav').classList.remove('open');$('#burger').setAttribute('aria-expanded','false');
}
function tick(){
  document.querySelectorAll('[data-end]').forEach(el=>{
    const s=Math.round((+el.dataset.end-Date.now())/1000),a=Math.abs(s);
    el.textContent=(s<0?'+':'')+`${Math.floor(a/3600)}:${pad(Math.floor(a%3600/60))}:${pad(a%60)}`;
    el.classList.toggle('low',s<300);
  });
}

/* ===== Event ===== */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)act[b.dataset.act]?.(b.dataset)});
document.addEventListener('input',e=>{
  const i=e.target.id;
  if(['fq','ft','fm','fs'].includes(i)){F.q=$('#fq').value;F.type=$('#ft').value;F.max=$('#fm').value;F.st=$('#fs').value;$('#list').innerHTML=listHTML()}
  if(i==='rf'||i==='rt'){R.from=$('#rf').value;R.to=$('#rt').value;$('#rep').innerHTML=report()}
});
$('#burger').onclick=()=>{const o=$('#nav').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o)};
window.addEventListener('hashchange',render);
setInterval(tick,1000);

/* Logout otomatis setelah 10 menit tidak aktif (sesuai SKPL) */
let last=Date.now();
['click','keydown','touchstart','mousemove'].forEach(ev=>addEventListener(ev,()=>last=Date.now(),{passive:true}));
setInterval(()=>{if(db.me&&Date.now()-last>6e5){db.me=null;save();location.hash='#/masuk';render();toast('Sesi berakhir karena tidak aktif','bad')}},3e4);
render();

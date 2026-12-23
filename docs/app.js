//#LOGIC-START
const CAP = 1.2; // ASUMSI: batas atas rasio 120%, belum diputuskan
const YEAR = 2026;
// Periode dinamis: mulai Jul 2026, berakhir di bulan berjalan (minimal sampai Des 2026). Data contoh hanya mengisi 5 bulan pertama (SEED_N).
const SEED_N = 5;
const MONTHS = (()=>{const B=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],n=new Date(),idx=(n.getFullYear()-2026)*12+n.getMonth()-6,len=Math.max(6,Math.min(36,idx+1));return Array.from({length:len},(_,i)=>B[(6+i)%12])})();
const MONTH_YEAR=i=>2026+Math.floor((6+i)/12);
const monthName=i=>MONTHS[i]+' '+MONTH_YEAR(i);
const KCPS = ['TRSM','MIND','AHM','FARID','ICAL'];
const RUMPUN = ['Produksi','Sales','Support'];
const LIB = [
 {id:'B01',rumpun:'Sales',bawaan:true,nama:'Booking',tipe:'MAX',satuan:'unit',base:0,dec:0,definisi:'Jumlah unit yang di-booking konsumen (tanda jadi dibayar dan tercatat) pada periode berjalan.',rumus:'Total unit booking pada periode',sumber:'Rekap booking dan bukti tanda jadi',frek:'Bulanan'},
 {id:'L01',rumpun:'Sales',nama:'Realisasi akad unit',tipe:'MAX',satuan:'unit',base:12,dec:0,definisi:'Jumlah unit yang akad pada bulan berjalan.',rumus:'Jumlah unit akad pada periode',sumber:'Rekap akad dari tim penjualan',frek:'Bulanan'},
 {id:'L02',rumpun:'Sales',nama:'Konversi lead ke booking',tipe:'MAX',satuan:'%',base:18,dec:1,definisi:'Porsi lead valid yang menjadi booking.',rumus:'(Booking / Lead valid) x 100%',sumber:'Data lead dan data booking',frek:'Bulanan'},
 {id:'L03',rumpun:'Sales',nama:'Waktu tindak lanjut lead',tipe:'MIN',satuan:'jam',base:4,dec:1,definisi:'Rata-rata waktu dari lead masuk sampai kontak pertama.',rumus:'Rata-rata (waktu kontak pertama - waktu lead masuk)',sumber:'Log lead',frek:'Mingguan, dilaporkan Bulanan',rk:'rata',tb:'mingguan'},
 {id:'L04',rumpun:'Support',nama:'Akurasi input transaksi',tipe:'MAX',satuan:'%',base:98,dec:1,definisi:'Porsi transaksi yang diinput benar saat diperiksa.',rumus:'(Transaksi benar / Transaksi diperiksa) x 100%',sumber:'Hasil pemeriksaan transaksi',frek:'Bulanan'},
 {id:'L05',rumpun:'Support',nama:'Lama tutup buku bulanan',tipe:'MIN',satuan:'hari kerja',base:5,dec:0,definisi:'Hari kerja dari akhir bulan sampai tutup buku selesai.',rumus:'Tanggal tutup buku selesai - akhir bulan, dalam hari kerja',sumber:'Catatan penyelesaian tutup buku',frek:'Bulanan'},
 {id:'L06',rumpun:'Support',nama:'Selisih rekonsiliasi',tipe:'MIN',satuan:'%',base:1,dec:1,definisi:'Porsi selisih yang tersisa setelah rekonsiliasi.',rumus:'(Nilai selisih / Total saldo direkonsiliasi) x 100%',sumber:'Berkas rekonsiliasi',frek:'Bulanan'},
 {id:'L07',rumpun:'Produksi',nama:'Ketepatan waktu serah terima unit',tipe:'MAX',satuan:'%',base:90,dec:1,definisi:'Porsi unit selesai sesuai jadwal serah terima.',rumus:'(Unit tepat jadwal / Unit terjadwal) x 100%',sumber:'Jadwal dan berita acara serah terima',frek:'Bulanan'},
 {id:'L08',rumpun:'Produksi',nama:'Temuan cacat per 100 unit',tipe:'MIN',satuan:'temuan',base:5,dec:1,definisi:'Jumlah temuan cacat saat inspeksi serah terima per 100 unit.',rumus:'(Jumlah temuan / Unit diinspeksi) x 100',sumber:'Formulir inspeksi',frek:'Bulanan',tb:'mingguan'},
 {id:'L09',rumpun:'Produksi',nama:'Progres fisik sesuai rencana',tipe:'MAX',satuan:'%',base:95,dec:1,definisi:'Realisasi progres fisik dibanding rencana periode.',rumus:'(Progres realisasi / Progres rencana) x 100%',sumber:'Laporan progres lapangan',frek:'Mingguan, dilaporkan Bulanan',rk:'akhir'},
 {id:'L10',rumpun:'Support',nama:'Berkas legalitas lengkap tepat waktu',tipe:'MAX',satuan:'%',base:95,dec:1,definisi:'Porsi berkas legalitas yang lengkap sebelum batas waktu.',rumus:'(Berkas lengkap tepat waktu / Berkas jatuh tempo) x 100%',sumber:'Register berkas legalitas',frek:'Bulanan'},
 {id:'L11',rumpun:'Support',nama:'Lama proses berkas perizinan',tipe:'MIN',satuan:'hari',base:14,dec:0,definisi:'Rata-rata hari dari pengajuan sampai berkas terbit.',rumus:'Rata-rata (tanggal terbit - tanggal pengajuan)',sumber:'Register perizinan',frek:'Bulanan'},
 {id:'L12',rumpun:'Support',nama:'Dokumen akad lengkap saat akad',tipe:'MAX',satuan:'%',base:98,dec:1,definisi:'Porsi akad yang dokumennya lengkap saat dilaksanakan.',rumus:'(Akad dokumen lengkap / Total akad) x 100%',sumber:'Checklist dokumen akad',frek:'Bulanan'},
 {id:'L13',rumpun:'Support',nama:'Pemenuhan lowongan tepat waktu',tipe:'MAX',satuan:'%',base:85,dec:1,definisi:'Porsi posisi terisi dalam target waktu.',rumus:'(Posisi terisi tepat waktu / Posisi dibuka) x 100%',sumber:'Tracker rekrutmen',frek:'Bulanan'},
 {id:'L14',rumpun:'Support',nama:'Penilaian kinerja selesai sesuai kalender',tipe:'MAX',satuan:'%',base:100,dec:1,definisi:'Porsi penilaian karyawan yang selesai sebelum batas kalender.',rumus:'(Penilaian selesai tepat waktu / Total karyawan dinilai) x 100%',sumber:'Rekap penilaian',frek:'Bulanan'},
 {id:'L15',rumpun:'Support',nama:'Waktu penyelesaian permintaan layanan umum',tipe:'MIN',satuan:'hari kerja',base:3,dec:1,definisi:'Rata-rata hari kerja penyelesaian permintaan layanan.',rumus:'Rata-rata (tanggal selesai - tanggal diminta)',sumber:'Log permintaan layanan',frek:'Bulanan'}
];
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rnd2(v,d){const p=Math.pow(10,d);return Math.round(v*p)/p}
// ---------- Unit organisasi: 5 KCP dan Holding RSP ----------
const UNITS=KCPS.concat(['RSP']);
const UNIT_LABEL={RSP:'Holding RSP'};
const unitLabel=k=>UNIT_LABEL[k]||k;
const RUMPUN_ALL=RUMPUN.concat(['Belum dipetakan']);
const rumpunOf=e=>e.rumpun||'Belum dipetakan';
const kpiEmps=list=>list.filter(e=>e.wajib!==false&&aktifDi(e,curMi()));
// Pemetaan designation (Designation Baru di file plotting) ke rumpun perpustakaan KPI.
// s: 'jelas' bila nama designation cukup menunjuk rumpun, 'konfirmasi' bila ambigu. r: null bila belum ada rumpun yang cocok. w: saran Wajib KPI.
// Pemetaan designation (tanpa awalan PJS) ke 3 rumpun: Produksi, Sales, Support. s: jelas atau konfirmasi. w: saran Wajib KPI.
const normDesig=d=>String(d||'').trim().toLowerCase().replace(/^pjs\.?\s+/,'');
const DESIG_MAP={
 'sales':['Sales','jelas',1],
 'sales counter':['Sales','jelas',1],
 'sales supervisor':['Sales','jelas',1],
 'admin sales':['Sales','jelas',1],
 'admin sales & marketing':['Sales','jelas',1],
 'pdca sales & marketing':['Sales','jelas',1],
 'pdca sales & marketing intern':['Sales','jelas',1],
 'kpr strategy supervisor':['Sales','konfirmasi',1],
 'pdca kpr strategy':['Sales','konfirmasi',1],
 'branch manager':['Sales','konfirmasi',1],
 'admin kpr':['Sales','konfirmasi',1],
 'data collection':['Sales','konfirmasi',1],
 'data collection (verificator)':['Sales','konfirmasi',1],
 'bank relation':['Sales','konfirmasi',1],
 'bank relation (bekasi)':['Sales','konfirmasi',1],
 'pic bank':['Sales','konfirmasi',1],
 'pic bank & collect':['Sales','konfirmasi',1],
 'accounting & pdca sales':['Sales','konfirmasi',1],
 'tukang project':['Produksi','jelas',0],
 'tukang':['Produksi','jelas',0],
 'tukang estate':['Produksi','jelas',0],
 'tukang listirk':['Produksi','jelas',0],
 'tukang listrik':['Produksi','jelas',0],
 'tukang listrik estate':['Produksi','jelas',0],
 'helper project':['Produksi','jelas',0],
 'helper estate':['Produksi','jelas',0],
 'helper':['Produksi','jelas',0],
 'helper checker':['Produksi','jelas',0],
 'helper lapangan':['Produksi','jelas',0],
 'magot (helper)':['Produksi','jelas',0],
 'pelaksana project':['Produksi','jelas',1],
 'pelaksana':['Produksi','jelas',1],
 'pelaksana project operations':['Produksi','jelas',1],
 'project manager':['Produksi','jelas',1],
 'production manager':['Produksi','jelas',1],
 'site project supervisor':['Produksi','jelas',1],
 'mep':['Produksi','jelas',1],
 'estate':['Produksi','jelas',1],
 'estate officer':['Produksi','jelas',1],
 'estate & mep':['Produksi','jelas',1],
 'facility electrical & water':['Produksi','jelas',1],
 'infrastruktur material':['Produksi','jelas',1],
 'admin project':['Produksi','jelas',1],
 'admin estate':['Produksi','jelas',1],
 'pdca project':['Produksi','jelas',1],
 'purchasing housing':['Produksi','jelas',1],
 'purchasing infrastruktur supervisor':['Produksi','jelas',1],
 'purchasing operation housing':['Produksi','jelas',1],
 'accounting':['Support','jelas',1],
 'business control':['Support','jelas',1],
 'hr generalist':['Support','jelas',1],
 'talent acquisition':['Support','jelas',1],
 'security':['Support','jelas',0],
 'penjaga malam':['Support','jelas',0],
 'purchasing':['Produksi','jelas',1],
 'purchasing manager':['Produksi','jelas',1],
 'purchasing spv':['Produksi','jelas',1],
 'pdca':['Support','konfirmasi',1],
 'pdca regional':['Support','konfirmasi',1],
 'regional manager':['Support','konfirmasi',1],
 'regional general manager':['Support','konfirmasi',1],
 'management trainee (mt)':['Support','konfirmasi',1],
 'pkl':['Support','konfirmasi',0]
};
const MAP_NOTE={
 'sales:konfirmasi':'Sales atau Support (pendukung KPR).',
 'produksi:konfirmasi':'Produksi atau Support (pengadaan).',
 'support:konfirmasi':'Pimpinan wilayah, PDCA, atau magang.',
 'null':'Belum ada rumpun yang cocok. Perlu keputusan HR Holding.'
};
const LEVELS=['Staff/Officer','Supervisor','Manager','GM/Head'];
const LEVEL_ALL=LEVELS.concat(['Belum dipetakan']);
// ASUMSI: level diturunkan dari kata kunci designation; tanpa kata pimpinan dianggap Staff/Officer; PKL, MT, intern belum dipetakan.
function levelGuess(k){k=String(k||'').toLowerCase();if(/general manager|\bhead\b|\bgm\b/.test(k))return 'GM/Head';if(/manager/.test(k))return 'Manager';if(/supervisor|\bspv\b/.test(k))return 'Supervisor';if(/\bpkl\b|trainee|\(mt\)|intern/.test(k))return null;return 'Staff/Officer'}
const levelOf=e=>e.level||'Belum dipetakan';
function desigInfo(d,override,kcp){
  const k=normDesig(d);const o=override&&((kcp&&override[k+'@'+kcp])||override[k]);
  if(o)return {l:o.l!==undefined?o.l:levelGuess(k),r:o.r,s:o.s||'dikonfirmasi',w:o.w!==undefined?o.w:(DESIG_MAP[k]?DESIG_MAP[k][2]:1),note:'Dikonfirmasi HR Holding.'};
  const m=DESIG_MAP[k];
  if(!m)return {l:levelGuess(k),r:null,s:'konfirmasi',w:1,note:'Designation belum ada di pemetaan. Perlu keputusan HR Holding.'};
  return {l:levelGuess(k),r:m[0],s:m[1],w:m[2],note:m[0]===null?MAP_NOTE['null']:(m[1]==='konfirmasi'?(MAP_NOTE[m[0].toLowerCase()+':konfirmasi']||'Perlu konfirmasi.'):'Nama designation menunjuk rumpun ini.')};
}
function buildEmps(master,override){
  const cnt={},nk={};master.forEach(m=>{const n=m[1].trim().toLowerCase();(nk[n]=nk[n]||new Set()).add(m[0])});const lin=new Set(Object.keys(nk).filter(n=>nk[n].size>1));
  return master.map(m=>{
    const k=m[0];cnt[k]=(cnt[k]||0)+1;const di=desigInfo(m[2],override);
    return {pjs:/^pjs\b/i.test(String(m[2]).trim()),lintas:lin.has(m[1].trim().toLowerCase()),id:k+'-'+String(cnt[k]).padStart(3,'0'),kcp:k,nama:m[1],jabatan:m[2],jabatanLama:m[3]||'',deptLama:m[4]||'',rumpun:di.r,level:di.l,wajib:di.w===1,dept:null,siap:false,items:[]};
  });
}
function fillSampleKpi(emps){
  const rnd=mulberry32(20261218),bias={TRSM:0.02,MIND:-0.03,AHM:0,FARID:0.04,ICAL:-0.01,RSP:0};
  emps.forEach(e=>{
    e.items=[];e.siap=false;
    if(e.wajib===false||!e.rumpun)return;
    if(isSales(e)){e.items=salesDefault(e);return}
    const roll=rnd();if(roll<0.12)return;
    const W=[[40,30,30],[50,30,20],[35,35,30]][Math.floor(rnd()*3)];
    (p=>{const s=Math.floor(rnd()*p.length);return [0,1,2].map(i=>p[(s+i)%p.length])})(LIB.filter(l=>l.rumpun===e.rumpun&&!l.bawaan)).forEach((l,x)=>{e.items.push({id:e.id+'-'+(x+1),libId:l.id,nama:l.nama,tipe:l.tipe,satuan:l.satuan,target:rnd2(l.base*(0.9+rnd()*0.2),l.dec),bobot:W[x],akt:{}})});
    e.items.forEach(it=>{const l=LIB.find(x=>x.id===it.libId);if(l)frekInit(it,l.frek,l.satuan,l.rk)});
    if(roll<0.18){e.items[2].bobot-=10;return}
    if(roll<0.23)return;
    e.siap=true;
    MONTHS.slice(0,SEED_N).forEach((m,mi)=>{
      if(mi===SEED_N-1&&rnd()<0.2)return;
      e.items.forEach(it=>{const perf=0.82+rnd()*0.36+(bias[e.kcp]||0),dec=(LIB.find(l=>l.id===it.libId)||{dec:1}).dec;let a=it.tipe==='MAX'?it.target*perf:it.target/perf;if(it.satuan==='%'&&it.tipe==='MAX')a=Math.min(a,100);it.akt[mi]=rnd2(a,dec)});
    });
  });
  const rw=mulberry32(20261219);emps.forEach(e=>e.items.forEach(it=>{if(isW(it)){sampleWeeks(it,rw);const L=SEED_N-1;if(e.siap&&it.aw[L]&&rw()<0.35){it.aw[L].length=Math.max(1,it.aw[L].length-2);syncWk(it,L)}}}));
  return emps;
}
// KPI bawaan Sales: hanya Booking, bobot 100%. Target dikosongkan, diisi KCP.
const SALES_DESIG=['sales','sales counter','sales supervisor','pjs sales supervisor'];
const isSales=e=>SALES_DESIG.includes(String(e.jabatan||'').trim().toLowerCase());
function salesDefault(e){const l=LIB.find(x=>x.id==='B01');return [{id:e.id+'-1',libId:l.id,nama:l.nama,tipe:l.tipe,satuan:l.satuan,target:'',bobot:100,akt:{},bawaan:true}]}
function genData(){return seedProps(fillSampleKpi(buildEmps(MASTER,null)))}
function canEditDefs(a){return a.peran==='holding'}
function canSetWajib(a,k){return canWriteKcp(a,k)}
function canMap(a){return a.peran==='holding'||a.peran==='hr'||a.peran==='kepala'}

// ---------- Frekuensi KPI: Bulanan atau Mingguan ----------
// Aturan minggu (keputusan pengguna 19 Des 2026): Senin sampai Minggu, tiap minggu minimal 5 hari dalam bulan.
// Awal bulan: bila minggu pertama kurang dari 5 hari, W1 diperpanjang sampai Minggu berikutnya.
// Akhir bulan: sisa 5 hari atau lebih jadi minggu sendiri, sisa kurang dari 5 hari ditambahkan ke minggu terakhir.
const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const MONTH0=6;
function weekRanges(y,m){
  const last=new Date(y,m+1,0).getDate(),wd=new Date(y,m,1).getDay();
  let end=1+((7-wd)%7);if(end<5)end+=7;
  const out=[[1,Math.min(end,last)]];let cur=out[0][1];
  while(cur<last){const rem=last-cur;
    if(rem>=7){out.push([cur+1,cur+7]);cur+=7}
    else if(rem>=5){out.push([cur+1,last]);cur=last}
    else{out[out.length-1][1]=last;cur=last}}
  return out;
}
function weeksOf(mi){const m=MONTH0+mi;return weekRanges(YEAR,m).map(r=>({s:new Date(YEAR,m,r[0]),e:new Date(YEAR,m,r[1])}))}
const wkLabel=w=>w.s.getDate()+'-'+w.e.getDate()+' '+BLN[w.s.getMonth()];
const REKAP={jumlah:'jumlah',rata:'rata-rata',akhir:'terakhir'};
const isW=it=>true; // semua KPI diisi per minggu
const tbOf=it=>(S.tbi&&it.id&&S.tbi[it.id])||(S.tb&&S.tb[it.libId])||(LIB.find(l=>l.id===it.libId)||{}).tb||'bulanan';
const isWB=it=>tbOf(it)==='mingguan';
const wkTarget=(it,mi,k)=>{const x=it.tw&&it.tw[mi]&&it.tw[mi][k];return x===''||x===undefined||x===null?+it.target:+x};
const rekapOf=it=>(S.rk&&S.rk[it.libId])||it.rekap||rekapDefault(it.satuan);
const rekapDefault=sat=>/%|jam|hari|rating|skor/i.test(String(sat||''))?'rata':'jumlah';
const frekFromText=t=>{const s=String(t||'').trim();return /^(mingguan|harian|weekly)/i.test(s)?'Mingguan':'Bulanan'};
const frekTxt=it=>'Rekap bulan: '+REKAP[rekapOf(it)];
function frekInit(it,frekText,sat,rk){delete it.frek;it.rekap=rk||rekapDefault(sat||it.satuan);return it}
function wkAgg(it,mi){
  if(it.im&&it.im[mi]&&it.akt[mi]!==undefined&&!(it.aw&&it.aw[mi]&&it.aw[mi].some(x=>x!==null&&x!==undefined&&x!==''))){const n=weeksOf(mi).length;return {n,tot:n,val:+it.akt[mi],done:true,miss:[],imp:true}}
  if(isWB(it)){const ws=weeksOf(mi),sk=wkSkip(it,mi)||new Set(),v=(it.aw&&it.aw[mi])||[],f=ws.map((w,k)=>{const x=v[k];return sk.has(k)||x===''||x===undefined||x===null?null:+x}),got=f.filter(x=>x!==null),n=got.length;
    const rs=f.map((x,k)=>x===null?null:ratio({tipe:it.tipe,target:wkTarget(it,mi,k)},x)).filter(x=>x!==null);
    const val=n?Math.round(got.reduce((a,b)=>a+b,0)/n*100)/100:null,cap=rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null;
    return {n,tot:ws.length-sk.size,val,cap,wb:true,done:n===ws.length-sk.size,miss:f.map((x,k)=>x===null&&!sk.has(k)?k+1:0).filter(Boolean)}}
  const ws=weeksOf(mi),sk=wkSkip(it,mi)||new Set(),v=(it.aw&&it.aw[mi])||[],f=ws.map((w,k)=>{const x=v[k];return sk.has(k)||x===''||x===undefined||x===null?null:+x}),got=f.filter(x=>x!==null),n=got.length;
  let val=null;
  if(n){const r=rekapOf(it);if(r==='rata')val=got.reduce((a,b)=>a+b,0)/n;else if(r==='akhir'){for(let k=f.length-1;k>=0;k--)if(f[k]!==null){val=f[k];break}}else val=got.reduce((a,b)=>a+b,0)}
  return {n,tot:ws.length-sk.size,val:val===null?null:Math.round(val*100)/100,done:n===ws.length-sk.size,miss:f.map((x,k)=>x===null&&!sk.has(k)?k+1:0).filter(Boolean)};
}
function syncWk(it,mi){const a=wkAgg(it,mi);if(a.imp)return;if(a.done)it.akt[mi]=a.val;else delete it.akt[mi]}
function wkNote(it,mi){const a=wkAgg(it,mi);if(a.wb)return a.done?'Semua minggu terisi':(a.n?'Sementara '+(a.cap===null?'-':pct(a.cap))+', '+a.n+' dari '+a.tot+' minggu':'Belum ada isian, '+a.tot+' minggu');if(a.imp)return 'Nilai bulan dari impor Excel. Isi minggu untuk menggantinya.';return a.done?'Semua minggu terisi':(a.n?'Sementara '+fmt(a.val,2).replace(/,00$/,'')+' '+esc(it.satuan||'')+', '+a.n+' dari '+a.tot+' minggu':'Belum ada isian, '+a.tot+' minggu')}
const rekapLbl=it=>isWB(it)?'rata-rata capaian':({jumlah:'jumlah',rata:'rata-rata',akhir:'W terakhir'})[rekapOf(it)];
function itRatio(it,mi){if(isWB(it)&&!(it.im&&it.im[mi]&&it.akt[mi]!==undefined&&!(it.aw&&it.aw[mi]&&it.aw[mi].some(x=>x!==null&&x!==undefined&&x!=='')))){const a=wkAgg(it,mi);return a.done&&a.cap!==null?a.cap:null}{const sk=wkSkip(it,mi);if(sk&&rekapOf(it)==='jumlah'){const n=weeksOf(mi).length;return ratio(Object.assign({},it,{target:(+it.target)*(n-sk.size)/n}),it.akt[mi])}}return ratio(it,it.akt[mi])}
function wkMonthly(it,mi){const a=wkAgg(it,mi);if(a.wb)return a.done&&a.cap!==null?pct(a.cap):'-';return a.done&&a.val!==null?fmt(a.val,2).replace(/,00$/,''):'-'}
function wkInputs(e,it,i){
  const ws=weeksOf(S.mi),sk=wkSkip(it,S.mi),wb=isWB(it),tv=(it.tw&&it.tw[S.mi])||[],v=(it.aw&&it.aw[S.mi])||[],fv=x=>x===''||x===undefined||x===null?'':String(x).replace('.',',');
  return '<div class="wk" style="--n:'+ws.length+'" role="group" aria-label="Aktual per minggu baris '+(i+1)+'">'+ws.map((w,k)=>'<label class="wkc'+(wb?' two':'')+'"><span>W'+(k+1)+'<small>'+w.s.getDate()+'-'+w.e.getDate()+'</small></span>'+(wb?'<input type="text" inputmode="decimal" class="wkt" data-f="tw" data-i="'+i+'" data-w="'+k+'" id="f-tw-'+i+'-'+k+'" value="'+esc(fv(tv[k]===undefined||tv[k]===null||tv[k]===''?it.target:tv[k]))+'" placeholder="Target" aria-label="Target W'+(k+1)+', '+wkLabel(w)+'"'+(e.siap&&!(sk&&sk.has(k))?'':' disabled')+'>':'')+'<input type="text" inputmode="decimal" data-f="aw" data-i="'+i+'" data-w="'+k+'" id="f-aw-'+i+'-'+k+'" value="'+esc(fv(v[k]))+'" placeholder="-" aria-label="Aktual W'+(k+1)+', '+wkLabel(w)+'"'+(e.siap&&!(sk&&sk.has(k))?'':' disabled')+'></label>').join('')
   +'<div class="wkm" role="group" aria-label="Nilai Monthly baris '+(i+1)+'"><span>Monthly<small>'+esc(rekapLbl(it))+'</small></span><output class="num" id="wkm-'+i+'">'+wkMonthly(it,S.mi)+'</output></div></div>'
   +'<div class="wkr unit"><span id="wkr-'+i+'">'+wkNote(it,S.mi)+'</span>'+(wb?'<span class="unit">Isian atas target W, bawah aktual W</span>':wkSameBtn(e,it,i))+'</div>';
}
function wkSameBtn(e,it,i){
  const v=(it.aw&&it.aw[S.mi])||[],ws=weeksOf(S.mi),sk=wkSkip(it,S.mi),has=x=>x!==null&&x!==undefined&&x!=='',got=ws.some((w,k)=>has(v[k])),empty=ws.some((w,k)=>!has(v[k])&&!(sk&&sk.has(k))),jml=rekapOf(it)==='jumlah';
  const why=!e.siap?'':(jml?'Tidak tersedia untuk rekap jumlah. Isi tiap minggu.':(!got?'Isi minimal satu minggu dulu.':(!empty?'Semua minggu sudah terisi.':'')));
  return '<button class="btn sm wksame" data-action="wk-same" data-i="'+i+'" id="wks-'+i+'"'+(!e.siap||why?' disabled':'')+(why?' title="'+esc(why)+'"':'')+'>Samakan dengan W terakhir</button>'+(why&&e.siap?'<span class="sr">'+esc(why)+'</span>':'');
}
function wkLegend(e){
  const ws=weeksOf(S.mi);
  return '<p class="wkleg">'+ico('clock')+'<span><b>'+monthName(S.mi)+': '+ws.length+' minggu.</b> '+ws.map((w,k)=>'W'+(k+1)+' '+w.s.getDate()+'-'+w.e.getDate()).join(', ')+'. Monthly dihitung otomatis dari W.'+(wkSkipFor(e,S.mi)?' Minggu abu-abu tidak dihitung (belum masuk, nonaktif sementara, atau sudah pindah).':'')+'</span></p>';
}
function sampleWeeks(it,rw){
  const dec=(LIB.find(l=>l.id===it.libId)||{dec:1}).dec;it.aw={};
  MONTHS.forEach((m,mi)=>{const A=it.akt[mi];if(A===undefined||A==='')return;const n=weeksOf(mi).length;let v;
    if(isWB(it)&&+it.target>0){const T=+it.target,tw=Array.from({length:n},(x,k)=>k===1?rnd2(T*1.1,dec):null);it.tw=it.tw||{};if(n>2)it.tw[mi]=tw;v=Array.from({length:n},(x,k)=>rnd2((tw[k]||T)*(1+(rw()-0.5)*0.3),dec));it.aw[mi]=v;syncWk(it,mi);return}
    if(rekapOf(it)==='akhir')v=Array.from({length:n},(x,k)=>rnd2(A*(0.8+0.2*(k+1)/n),dec));
    else if(rekapOf(it)==='rata'){const z=Array.from({length:n},()=>1+(rw()-0.5)*0.25),mz=z.reduce((a,b)=>a+b,0)/n;v=z.map(x=>rnd2(A*x/mz,dec))}
    else{const z=Array.from({length:n},()=>0.6+rw()*0.8),sz=z.reduce((a,b)=>a+b,0);v=z.map(x=>rnd2(A*x/sz,dec))}
    it.aw[mi]=v;syncWk(it,mi)});
}
function ratio(it,a){
  if(a===null||a===undefined||a==='')return null;
  const A=+a,P=+it.target; if(!isFinite(A)||!isFinite(P)||P<=0||A<0)return null;
  let r; if(it.tipe==='MAX')r=A/P; else if(it.tipe==='MIN')r=(A===0?CAP:P/A); else return null;
  return Math.min(r,CAP);
}
function sumB(e){return e.items.reduce((s,i)=>s+(+i.bobot||0),0)}
// ---------- Pengajuan perubahan KPI per karyawan (HR KCP mengajukan, HR Holding memvalidasi) ----------
const sumBI=a=>a.reduce((s,i)=>s+(+i.bobot||0),0);
function fi(e){return S.mode!=='real'&&e.prop&&S.acct.peran!=='holding'?e.prop.items:e.items}
const propWait=e=>!!(e&&e.prop&&e.prop.st==='diajukan');
function canStr(e){return S.acct.peran==='holding'||(S.acct.peran==='hr'&&canWriteKcp(S.acct,e.kcp)&&!propWait(e)&&!e.items.some(i=>i.bawaan))}
function ensureProp(e){if(S.acct.peran==='hr'&&!e.prop){e.prop={items:JSON.parse(JSON.stringify(e.items)),st:'draft',alasan:'',note:'',at:'',hist:[]};return true}return false}
function touch(e){if(!(e.prop&&S.acct.peran!=='holding'))e.siap=false}
const newItemId=e=>e.id+'-n'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
const todayTxt=()=>new Date().toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
function propDiff(e){
  const P=e.prop?e.prop.items:[],B=e.items,bi={},pi={};B.forEach(x=>bi[x.id]=x);P.forEach(x=>pi[x.id]=x);
  const rows=[];
  P.forEach(x=>{const o=bi[x.id];if(!o){rows.push({k:'baru',a:null,b:x,ch:[]});return}
    const ch=[];if(String(o.nama).trim()!==String(x.nama).trim())ch.push('KPI');if(o.tipe!==x.tipe)ch.push('tipe');if(x.cus&&(String(o.satuan||'')!==String(x.satuan||'')||String(o.def||'')!==String(x.def||'')))ch.push('satuan atau definisi');if((+o.bobot||0)!==(+x.bobot||0))ch.push('bobot');
    rows.push({k:ch.length?'ubah':'tetap',a:o,b:x,ch})});
  B.forEach(o=>{if(!pi[o.id])rows.push({k:'hapus',a:o,b:null,ch:[]})});
  const c={baru:0,ubah:0,hapus:0,tetap:0};rows.forEach(r=>c[r.k]++);return {rows,c};
}
const propInit=e=>!e.items.length;
function propChanged(e){const c=propDiff(e).c;return c.baru+c.ubah+c.hapus>0}
function propSummary(e){if(propInit(e))return 'Pengajuan awal, '+e.prop.items.length+' KPI';const c=propDiff(e).c,t=[];if(c.baru)t.push(c.baru+' KPI baru');if(c.hapus)t.push(c.hapus+' dihapus');if(c.ubah)t.push(c.ubah+' berubah');return t.join(', ')||'Belum ada perubahan indikator'}
function propSig(e){return JSON.stringify(propDiff(e).rows.filter(r=>r.k!=='tetap').map(r=>[r.k,r.a?String(r.a.nama).trim().toLowerCase():'',r.b?[String(r.b.nama).trim().toLowerCase(),r.b.tipe,+r.b.bobot||0]:'']).sort())}
function propProblems(e){
  const m=[],L=e.prop.items;if(!L.length)m.push('Tambahkan minimal satu KPI.');
  L.forEach((it,i)=>itemErrors(it).forEach(x=>m.push('Baris '+(i+1)+': '+x[1])));
  if(L.length&&Math.round(sumBI(L)*100)!==10000)m.push('Total bobot harus tepat 100%. Saat ini '+fmt(sumBI(L),0)+'%.');
  L.forEach((it,i)=>{const k=simOpen(it);if(k)m.push('Baris '+(i+1)+': mirip "'+k.n+'" di Kamus. Pilih Pakai KPI Kamus atau Tetap KPI baru.')});
  if(!propChanged(e))m.push('Belum ada perubahan KPI, tipe, atau bobot.');
  if(!propInit(e)&&!String(e.prop.alasan||'').trim())m.push('Tulis alasan perubahan untuk HR Holding.');
  return m;
}
function propApprove(e){
  if(!e.prop)return;const h=(e.prop.hist||[]).concat([{at:todayTxt(),st:'Disetujui'}]);
  e.items=e.prop.items.map(it=>{delete it._t;return it});const nk=kamusIngest(e,e.items);if(nk)h.push({at:todayTxt(),st:nk+' KPI baru masuk Kamus'});
  e.vlog=(e.vlog||[]).concat([{at:todayTxt(),ringkas:'Disetujui',hist:h}]);e.prop=null;
  e.siap=e.items.length>0&&e.items.every(it=>!itemErrors(it).length)&&Math.round(sumBI(e.items)*100)===10000;
}
function propReturn(e,note){if(!e.prop)return;e.prop.st='dikembalikan';e.prop.note=note;e.prop.hist=(e.prop.hist||[]).concat([{at:todayTxt(),st:'Dikembalikan',note}])}
function propChip(e){if(!e.prop)return '';const s=e.prop.st;return s==='diajukan'?' <span class="chip warn">Menunggu validasi</span>':(s==='dikembalikan'?' <span class="chip bad">Dikembalikan</span>':' <span class="chip neu">Perubahan belum diajukan</span>')}
function seedProps(emps){
  const pick=(k,n)=>emps.filter(e=>e.kcp===k&&e.siap&&!isSales(e)&&e.items.length===3).slice(0,n);
  const mk=(e,st,alasan,fn,note)=>{const items=JSON.parse(JSON.stringify(e.items));fn(items,e);e.prop={items,st,alasan,note:note||'',at:'17 Des 2026',hist:[{at:'17 Des 2026',st:'Diajukan'}].concat(st==='dikembalikan'?[{at:'18 Des 2026',st:'Dikembalikan',note}]:[])}};
  const shift=items=>{items[0].bobot=+items[0].bobot+10;items[2].bobot=+items[2].bobot-10};
  pick('TRSM',2).forEach(e=>mk(e,'diajukan','Fokus bulan depan pada KPI utama tim, bobot KPI pertama dinaikkan.',shift));
  pick('MIND',1).forEach(e=>mk(e,'diajukan','Fokus bulan depan pada KPI utama tim, bobot KPI pertama dinaikkan.',shift));
  pick('FARID',1).forEach(e=>mk(e,'diajukan','KPI ketiga diganti dengan KPI buatan KCP agar sesuai tugas baru.',(items,x)=>{const w=items[2].bobot;items.splice(2,1,{id:x.id+'-n1',libId:null,cus:true,nama:'Kunjungan lapangan sesuai jadwal',tipe:'MAX',satuan:'kali',def:'Jumlah kunjungan lapangan yang terlaksana sesuai jadwal pada bulan berjalan.',target:8,bobot:w,akt:{}})}));
  pick('AHM',1).forEach(e=>mk(e,'dikembalikan','Bobot disesuaikan.',shift,'Jelaskan dasar kenaikan bobot KPI pertama.'));
  return emps;
}

const normKpi=x=>String(x||'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const KSTOP=new Set(['dan','yang','per','di','ke','untuk','dari','dengan','atau','tepat','sesuai','jumlah']);
const kTok=x=>new Set(normKpi(x).split(' ').filter(w=>w&&!KSTOP.has(w)));
function similarKamus(nm){const a=normKpi(nm);if(a.length<4)return null;const ta=kTok(nm);let best=null,bs=0;
  kamusRows().forEach(k=>{const b=normKpi(k.n);if(b===a)return;const tb=kTok(k.n);let inter=0;ta.forEach(w=>{if(tb.has(w))inter++});const uni=ta.size+tb.size-inter;let sc=uni?inter/uni:0;if(a.length>=6&&(b.includes(a)||a.includes(b)))sc=Math.max(sc,0.8);if(sc>=0.6&&sc>bs){bs=sc;best=k}});
  return best}
const simOpen=it=>it.cus&&!it.libId&&!it.simOk?similarKamus(it.nama):null;
const KUNITS=['%','unit','hari','jam','Rp','kali','orang','kasus','dokumen','skor'];
function kamusIngest(e,items){let n=0;items.forEach(it=>{if(!it.cus||it.libId)return;const nm=normKpi(it.nama),ex=kamusRows().find(k=>normKpi(k.n)===nm);
    if(ex){it.libId=kLib(ex);delete it.cus;return}
    S.kc=S.kc||[];const code='KCP-'+String(S.kc.length+1).padStart(3,'0'),pos=String(e.jabatan||'').replace(/^pjs\s+/i,'').trim();
    S.kc.push({k:code,n:String(it.nama).trim(),v:[],dv:'KPI dari KCP',lv:'KPI dari KCP',d:String(it.def||'').trim(),r:'',t:it.tipe,s:String(it.satuan||'').trim(),sd:'',f:'Bulanan',p:pos?[pos]:[],ds:pos?[pos]:[],lvl:[LEVELS_OK.includes(e.level)?e.level:'Staff/Officer'],tg:'',bb:'',src:[['KCP '+e.kcp,'Diajukan HR KCP, disetujui '+todayTxt()]],rp:e.rumpun||'Support',asal:e.kcp});
    it.libId=code;delete it.cus;n++});return n}
const LEVELS_OK=['Staff/Officer','Supervisor','Manager','GM/Head'];
function itemErrors(it){
  const er=[];
  if(!String(it.nama||'').trim())er.push(['nama','Isi nama KPI.']);
  if(it.tipe!=='MAX'&&it.tipe!=='MIN')er.push(['tipe','Pilih tipe MAX atau MIN.']);
  if(!(+it.target>0))er.push(['target','Target harus lebih dari 0.']);
  if(!(+it.bobot>0&&+it.bobot<=100))er.push(['bobot','Bobot harus lebih dari 0 dan paling besar 100.']);
  if(it.cus&&!it.libId){if(!String(it.satuan||'').trim())er.push(['satuan','Isi satuan target.']);if(!String(it.def||'').trim())er.push(['def','Isi definisi singkat.'])}
  return er;
}
function empStatus(e){
  if(!e.items.length)return 'belum';
  return e.siap?'siap':'draft';
}
function score(e,mi){
  if(!e.items.length)return {state:'nokpi'};
  if(!e.siap)return {state:'draft'};
  if(Math.round(sumB(e)*100)!==10000)return {state:'bobot'};
  let tot=0,f=0;
  e.items.forEach(i=>{const r=itRatio(i,mi);if(r!==null){f++;tot+=i.bobot*r}});
  if(f<e.items.length)return {state:'partial',filled:f,total:e.items.length};
  return {state:'ok',value:tot,filled:f,total:e.items.length};
}
function avg(a){return a.length?a.reduce((s,v)=>s+v,0)/a.length:null}
function stats(list,mi){
  const s={n:list.length,withItems:0,bobotOK:0,siap:0,structOK:0,kpiTotal:0,siapItems:0,filled:0,below:0,scores:[]};
  list.forEach(e=>{
    if(e.items.length){s.withItems++;s.kpiTotal+=e.items.length;
      if(Math.round(sumB(e)*100)===10000)s.bobotOK++;
      if(e.items.every(i=>itemErrors(i).length===0))s.structOK++;}
    if(e.siap){s.siap++;e.items.forEach(i=>{s.siapItems++;const r=itRatio(i,mi);if(r!==null){s.filled++;if(r<1)s.below++}})}
    const sc=score(e,mi);if(sc.state==='ok')s.scores.push(sc.value);
  });
  s.avgScore=avg(s.scores);return s;
}
function runTests(emps){
  const T=[]; const eq=(a,b)=>Math.abs(a-b)<1e-9;
  const t=(nama,ok,detail)=>T.push({nama,ok:!!ok,detail});
  t('MAX: A=95, P=100, bobot 20 memberi 19',eq(20*ratio({tipe:'MAX',target:100},95),19),'20 x 0,95');
  t('MIN: A=2, P=1, bobot 10 memberi 5',eq(10*ratio({tipe:'MIN',target:1},2),5),'10 x (1/2)');
  t('MAX di atas cap dibatasi 120%',eq(ratio({tipe:'MAX',target:100},150),CAP),'150/100 = 1,5 menjadi 1,2');
  t('MIN dengan aktual 0 dibatasi cap, tanpa bagi nol',eq(ratio({tipe:'MIN',target:1},0),CAP),'0 menjadi 1,2');
  t('Aktual kosong tidak dihitung',ratio({tipe:'MAX',target:100},'')===null,'null');
  t('Target 0 ditolak',ratio({tipe:'MAX',target:0},5)===null,'null');
  const e1={siap:true,items:[{tipe:'MAX',target:10,bobot:40,akt:{0:10}},{tipe:'MAX',target:10,bobot:30,akt:{0:9}},{tipe:'MAX',target:10,bobot:30,akt:{0:11}}]};
  t('Nilai akhir 40/30/30 dengan rasio 1,0 / 0,9 / 1,1 = 100',eq(score(e1,0).value,100),'40+27+33');
  const e2={siap:true,items:[{tipe:'MAX',target:10,bobot:50,akt:{0:10}},{tipe:'MAX',target:10,bobot:40,akt:{0:10}}]};
  t('Total bobot 90 tidak dinilai',score(e2,0).state==='bobot','state bobot');
  const e3={siap:true,items:[{tipe:'MAX',target:10,bobot:50,akt:{0:10}},{tipe:'MAX',target:10,bobot:50,akt:{}}]};
  t('Aktual belum lengkap tidak menghasilkan nilai akhir',score(e3,0).state==='partial','state partial');
  t('Jumlah W (minimal 5 hari): Jul 5, Agu 4, Sep 4, Okt 4, Nov 4',MONTHS.slice(0,5).map((m,i)=>weeksOf(i).length).join()==='5,4,4,4,4',MONTHS.slice(0,5).map((m,i)=>weeksOf(i).length).join());
  const wj={tipe:'MAX',target:10,rekap:'jumlah',frek:'Mingguan',aw:{0:[1,2,3,4,5]},akt:{}};syncWk(wj,0);
  const wr={tipe:'MAX',target:10,rekap:'rata',frek:'Mingguan',aw:{3:[8,10,12,10]},akt:{}};syncWk(wr,3);
  const wa={tipe:'MAX',target:10,rekap:'akhir',frek:'Mingguan',aw:{0:[20,40,60,80,90]},akt:{}};syncWk(wa,0);
  t('Rekap mingguan: jumlah 15, rata-rata 10, nilai terakhir 90',wj.akt[0]===15&&wr.akt[3]===10&&wa.akt[0]===90,'1+2+3+4+5; (8+10+12+10)/4; W5');
  const wp={tipe:'MAX',target:10,rekap:'jumlah',frek:'Mingguan',aw:{0:[1,2,3]},akt:{}};syncWk(wp,0);
  t('Minggu belum lengkap: aktual bulan belum dihitung',wp.akt[0]===undefined&&itRatio(wp,0)===null,'3 dari 5 minggu');
  const sbk=scoreBreakdown(emps,MONTHS.length-1);t('Jumlah kontribusi per KPI sama dengan rata-rata nilai akhir',sbk.n===0||Math.abs(sbk.rows.reduce((s,r)=>s+r.contrib,0)-sbk.avg)<1e-9,'komponen drill-down');
  const okAll=emps.every(e=>{const sc=score(e,MONTHS.length-1);return sc.state!=='ok'||(sc.value>=0&&sc.value<=CAP*100+1e-9)});
  t('Semua nilai akhir data contoh berada di 0 sampai 120',okAll,'rentang');
  return T.concat(accessTests(emps));
}

function scoreBreakdown(list,mi){
  const g={};let n=0,total=0;
  list.forEach(e=>{
    const sc=score(e,mi);if(sc.state!=='ok')return;n++;total+=sc.value;
    e.items.forEach(i=>{const r=itRatio(i,mi);const x=g[i.nama]||(g[i.nama]={nama:i.nama,tipe:i.tipe,c:0,b:0,who:0});x.c+=i.bobot*r;x.b+=i.bobot;x.who++});
  });
  const rows=Object.values(g).map(x=>({nama:x.nama,tipe:x.tipe,who:x.who,contrib:x.c/n,full:x.b/n,gap:(x.b-x.c)/n})).sort((p,q)=>q.gap-p.gap);
  return {n,avg:n?total/n:null,rows};
}
function kpiHistory(list,nama,upto){
  const out=[];
  list.forEach(e=>{if(!e.siap)return;e.items.forEach(i=>{if(i.nama!==nama)return;const h=[];for(let m=0;m<=upto;m++)h.push(itRatio(i,m));out.push({e,i,h})})});
  return out;
}
// ---------- Akses berbasis peran (simulasi; penegakan sebenarnya wajib di server) ----------
const ACCOUNTS=[{id:'pm',nama:'HR Holding',peran:'holding',kcp:null}]
  .concat(KCPS.map(k=>({id:'kepala-'+k,nama:'Kepala KCP '+k,peran:'kepala',kcp:k})))
  .concat(KCPS.map(k=>({id:'hr-'+k,nama:'HR KCP '+k,peran:'hr',kcp:k})))
  .concat([{id:'sa',nama:'Superadmin Holding',peran:'holding',kcp:null,super:true}]); // Superadmin = HR Holding + kelola semua PIN
const PERAN_LABEL={holding:'HR Holding',kepala:'Kepala KCP',hr:'HR KCP'};
const VIEW_ACCESS={karyawan:['holding','kepala','hr'],beranda:['holding','kepala','hr'],operasional:['holding','kepala','hr'],manajemen:['holding','kepala','hr'],holding:['holding'],form:['holding','kepala','hr'],validasi:['holding','kepala','hr'],impor:['holding','kepala','hr'],perpustakaan:['holding','kepala','hr'],akses:['holding','kepala','hr'],pin:['holding']};
const WRITE_ROLES=['holding','kepala','hr']; // ASUMSI: kepala KCP ikut boleh mengubah KPI KCP-nya; PM Holding boleh input semua KCP
function scopeKcps(a){return a.peran==='holding'?UNITS.slice():[a.kcp]}
function canView(a,route){return (VIEW_ACCESS[route]||[]).includes(a.peran)&&(route!=='pin'||!!a.super)}
function canReadKcp(a,k){return scopeKcps(a).includes(k)}
function canWriteKcp(a,k){return WRITE_ROLES.includes(a.peran)&&canReadKcp(a,k)}
function visibleEmps(a,emps){return emps.filter(e=>canReadKcp(a,e.kcp))}

// ---------- Impor Excel: dua jenis ----------
// ind = Indikator dan bobot: hasilnya pengajuan per karyawan (HR KCP) atau langsung berlaku (HR Holding).
// rea = Target dan aktual per periode (W1..Wn): langsung tersimpan, hanya untuk KPI yang sudah disetujui.
// Kunci pencocokan: ID karyawan + Kode KPI + Periode. File hanya dibaca nilainya, tanpa rumus atau makro.
const IMP_KIND={ind:'Indikator dan bobot',rea:'Target dan aktual',mas:'Master karyawan'};
const IMP_COLS={
  ind:[['id','ID Karyawan',true],['nama','Nama',false],['jabatan','Jabatan',false],['kode','Kode KPI',false],['kpi','KPI',false],['tipe','Tipe',true],['satuan','Satuan',false],['def','Definisi',false],['bobot','Bobot',true],['alasan','Alasan',false]],
  mas:[['id','ID Karyawan',false],['nama','Nama',true],['des','Designation',true],['kcp','KCP',true],['masuk','Tanggal masuk',false],['status','Status',false],['tglstatus','Tanggal status',false],['sampai','Cuti sampai',false],['alasan','Alasan',false]],
  rea:[['id','ID Karyawan',true],['nama','Nama',false],['jabatan','Jabatan',false],['kode','Kode KPI',false],['kpi','KPI',false],['tipe','Tipe',false],['satuan','Satuan',false],['periode','Periode',true],['target','Target',false]]
};
const HEADER_ALIAS={id:['idkaryawan','id','nik'],nama:['nama','namakaryawan'],jabatan:['jabatan'],kode:['kodekpi','kode'],kpi:['kpi','namakpi'],tipe:['tipe','tipekpi'],satuan:['satuan'],def:['definisi'],bobot:['bobot'],target:['target'],alasan:['alasan','alasanperubahan'],periode:['periode','bulan'],des:['designation','jabatan'],kcp:['kcp','unit','kcpkode'],masuk:['tanggalmasuk','masuk','tglmasuk'],status:['status','statuskerja'],tglstatus:['tanggalstatus','tglstatus','tanggalkeluar'],sampai:['cutisampai','sampai']};
const PERIODS=MONTHS.map((m,i)=>monthName(i));
const BLN_FULL=['januari','februari','maret','april','mei','juni','juli','agustus','september','oktober','november','desember'];
function normHeader(h){return String(h==null?'':h).toLowerCase().replace(/[^a-z0-9]/g,'')}
function mapHeaders(headerRow,kind){
  const norm=headerRow.map(normHeader),map={},missing=[],aw={},tw={};
  IMP_COLS[kind].forEach(c=>{const idx=norm.findIndex(h=>HEADER_ALIAS[c[0]].includes(h));if(idx>=0)map[c[0]]=idx;else if(c[2])missing.push(c[1])});
  norm.forEach((h,i)=>{let m=/^aktualw(\d)$/.exec(h);if(m)aw[+m[1]-1]=i;m=/^targetw(\d)$/.exec(h);if(m)tw[+m[1]-1]=i});
  return {map,missing,aw,tw,hasPeriode:norm.includes('periode')||Object.keys(aw).length>0};
}
function parseNum(v){
  if(v===null||v===undefined)return null;
  if(typeof v==='number')return isFinite(v)?v:NaN;
  const s=String(v).trim().replace('%','').replace(/\s/g,'');if(s==='')return null;
  const t=s.includes(',')?s.replace(/\./g,'').replace(',','.'):s;const n=Number(t);return isFinite(n)?n:NaN;
}
function parseCsv(text){
  const first=text.split(/\r?\n/)[0]||'';const d=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true;
    else if(c===d){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);cur='';rows.push(row);row=[]}
    else cur+=c;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row)}
  return rows.filter(r=>r.some(x=>String(x).trim()!==''));
}

const hasV=v=>!(v===''||v===null||v===undefined||String(v).trim()==='');
const nkey=s=>String(s==null?'':s).trim().toLowerCase();
function periodIdx(v){
  const s=nkey(v).replace(/\s+/g,' ');if(!s)return -1;
  return MONTHS.findIndex((m,i)=>{const mm=m.toLowerCase(),full=BLN_FULL[(MONTH0+i)%12],Y=MONTH_YEAR(i);return s===mm||s===full||s===mm+' '+Y||s===full+' '+Y||s===mm+'-'+Y||s===mm+' '+String(Y).slice(2)});
}
function readTable(table,kind){
  if(!table||!table.length)return {error:'File kosong.',rows:[],skipped:0};
  let hi=-1,mp=null;
  for(let i=0;i<Math.min(5,table.length);i++){const m=mapHeaders(table[i],kind);if(!m.missing.length){hi=i;mp=m;break}}
  if(hi<0){
    const m0=mapHeaders(table[0],kind),other=kind==='ind'?'rea':'ind',mo=mapHeaders(table[0],other);
    if(!mo.missing.length&&(kind==='ind'?m0.hasPeriode:!m0.hasPeriode))return {error:'File ini berisi '+IMP_KIND[other].toLowerCase()+', bukan '+IMP_KIND[kind].toLowerCase()+'. Pindah ke tab "'+IMP_KIND[other]+'".',rows:[],skipped:0};
    return {error:'Kolom wajib tidak ditemukan di baris pertama: '+m0.missing.join(', ')+'. Gunakan template dari tombol Unduh template.',rows:[],skipped:0};
  }
  const cell=(t,i)=>i===undefined||t[i]===undefined||t[i]===null?'':t[i];
  const rows=[];let skipped=0;
  for(let i=hi+1;i<table.length;i++){
    const t=table[i];if(!t||!t.some(x=>String(x==null?'':x).trim()!==''))continue;
    const r={_n:i+1};IMP_COLS[kind].forEach(c=>{r[c[0]]=cell(t,mp.map[c[0]])});
    if(kind==='rea'){r.aw=[];r.tw=[];for(let k=0;k<5;k++){r.aw[k]=cell(t,mp.aw[k]);r.tw[k]=cell(t,mp.tw[k])}
      if(!hasV(r.target)&&!r.aw.some(hasV)&&!r.tw.some(hasV)){skipped++;continue}}
    else if(kind==='mas'){if(['id','nama','des','kcp'].every(f=>!hasV(r[f]))){skipped++;continue}}
    else if(['kode','kpi','tipe','satuan','def','bobot','alasan'].every(f=>!hasV(r[f]))){skipped++;continue}
    rows.push(r);
  }
  return {error:rows.length?null:'Tidak ada baris yang berisi data di bawah header.',rows,skipped};
}
function kodeOf(it){if(!it.libId)return '';const k=kamusRows().find(x=>kLib(x)===it.libId);return k?k.k:it.libId}
function itemByCode(e,kode,nama){
  const c=nkey(kode);
  if(c)return e.items.find(it=>nkey(kodeOf(it))===c||nkey(it.libId)===c||nkey(it.id)===c)||null;
  const n=nkey(nama);return n?(e.items.find(it=>nkey(it.nama)===n)||null):null;
}
function impEmp(emps,acct,id,mayWrite){
  if(!id)return {err:'ID karyawan kosong.'};
  const e=emps.find(x=>x.id===id);
  if(!e||!canReadKcp(acct,e.kcp))return {err:'ID '+id+' tidak ditemukan di unit yang bisa Anda akses.'};
  if(!canWriteKcp(acct,e.kcp)||!mayWrite)return {err:'Akun Anda tidak boleh mengubah data karyawan ini.'};
  return {e};
}
const snapEmp=e=>({id:e.id,items:JSON.stringify(e.items),siap:e.siap,prop:JSON.stringify(e.prop||null),vlog:JSON.stringify(e.vlog||null)});
function undoSnap(snap,emps){snap.forEach(s=>{const e=emps.find(x=>x.id===s.id);if(!e)return;e.items=JSON.parse(s.items);e.siap=s.siap;e.prop=JSON.parse(s.prop);const v=JSON.parse(s.vlog);if(v)e.vlog=v;else delete e.vlog})}

// ----- Jenis 1: indikator dan bobot -----
function buildInd(g){
  const e=g.emp;
  return g.rows.map((r,i)=>{
    const m=r.map;
    if(m.kind==='ada'){const it=JSON.parse(JSON.stringify(m.it));it.tipe=r.tipeN;it.bobot=r.bobotN;return it}
    const it={id:e.id+'-n'+Date.now().toString(36)+i+Math.floor(Math.random()*1e4).toString(36),libId:m.kind==='kamus'?m.libId:null,nama:m.kind==='kamus'?m.nama:r.kpiN,tipe:r.tipeN,satuan:m.kind==='kamus'?(m.satuan||''):String(r.satuan).trim(),target:'',bobot:r.bobotN,akt:{}};
    if(m.kind==='cus'){it.cus=true;it.def=String(r.def).trim();it.simOk=true}
    return frekInit(it,null,it.satuan);
  });
}
function validateInd(rows,emps,acct){
  const mayStr=acct.peran==='holding'||acct.peran==='hr',hold=acct.peran==='holding';
  const out=rows.map(r=>Object.assign({},r,{err:[],warn:[]})),gm={},groups=[];
  out.forEach(r=>{
    r.idN=String(r.id==null?'':r.id).trim();
    const x=impEmp(emps,acct,r.idN,mayStr);if(x.err)r.err.push(x.err);else r.emp=x.e;
    r.kodeN=String(r.kode==null?'':r.kode).trim();r.kpiN=String(r.kpi==null?'':r.kpi).trim();
    r.tipeN=String(r.tipe==null?'':r.tipe).trim().toUpperCase();
    if(r.tipeN!=='MAX'&&r.tipeN!=='MIN')r.err.push('Tipe harus MAX atau MIN.');
    r.bobotN=parseNum(r.bobot);if(!(typeof r.bobotN==='number'&&r.bobotN>0&&r.bobotN<=100))r.err.push('Bobot harus angka lebih dari 0 sampai 100.');
    if(!r.kodeN&&!r.kpiN)r.err.push('Isi Kode KPI atau nama KPI.');
    if(r.emp){
      if(r.emp.wajib===false)r.err.push('Karyawan ini tidak wajib KPI.');
      const ex=(r.kodeN||r.kpiN)?itemByCode(r.emp,r.kodeN,r.kpiN):null;
      if(ex)r.map={kind:'ada',it:ex};
      else if(r.kodeN){
        const k=kamusRows().find(z=>nkey(z.k)===nkey(r.kodeN)||nkey(kLib(z))===nkey(r.kodeN)),l=LIB.find(z=>nkey(z.id)===nkey(r.kodeN));
        if(k)r.map={kind:'kamus',libId:kLib(k),nama:k.n,satuan:k.s};
        else if(l)r.map={kind:'kamus',libId:l.id,nama:l.nama,satuan:l.satuan};
        else r.err.push('Kode KPI '+r.kodeN+' tidak ada di Kamus. Kosongkan kode untuk KPI buatan KCP.');
      }else if(r.kpiN){
        const k=kamusRows().find(z=>normKpi(z.n)===normKpi(r.kpiN));
        if(k)r.map={kind:'kamus',libId:kLib(k),nama:k.n,satuan:k.s};
        else{r.map={kind:'cus'};
          if(!hasV(r.satuan))r.err.push('KPI buatan KCP wajib diisi Satuan.');
          if(!hasV(r.def))r.err.push('KPI buatan KCP wajib diisi Definisi singkat.');
          const s=similarKamus(r.kpiN);if(s)r.warn.push('Mirip "'+s.n+'" di Kamus ('+s.k+'). HR Holding akan memeriksa.')}
      }
    }
    const gk=r.idN||('#'+r._n);let g=gm[gk];if(!g){g=gm[gk]={id:r.idN,emp:r.emp||null,rows:[],err:[],warn:[]};groups.push(g)}g.rows.push(r);r.gk=gk;
  });
  groups.forEach(g=>{
    const e=g.emp,rs=g.rows;
    if(!e){g.ok=false;return}
    if(e.prop&&e.prop.st==='diajukan')g.err.push('Masih ada pengajuan yang menunggu validasi. Tunggu hasilnya atau tarik di Input KPI.');
    if(!hold&&e.items.some(i=>i.bawaan))g.err.push('KPI bawaan (Booking) terkunci. Hanya HR Holding yang bisa mengubahnya.');
    const seen={};
    rs.forEach(r=>{if(!r.map)return;const k=r.map.kind==='ada'?'i:'+r.map.it.id:(r.map.kind==='kamus'?'l:'+r.map.libId:'n:'+normKpi(r.kpiN));if(seen[k])r.err.push('KPI ganda untuk karyawan ini.');seen[k]=1});
    const sum=rs.reduce((s,r)=>s+(typeof r.bobotN==='number'&&isFinite(r.bobotN)?r.bobotN:0),0);g.sum=Math.round(sum*100)/100;
    if(Math.round(sum*100)!==10000)g.err.push('Total bobot '+g.sum+'%, harus 100%.');
    g.alasan=(rs.map(r=>String(r.alasan==null?'':r.alasan).trim()).find(x=>x))||'';
    g.ok=rs.every(r=>!r.err.length)&&!g.err.length;
    if(!g.ok)return;
    g.items=buildInd(g);
    const d=propDiff({items:e.items,prop:{items:g.items}});g.diff=d;
    const byId={};d.rows.forEach(x=>{if(x.b)byId[x.b.id]=x});
    rs.forEach((r,i)=>{r.chg=(byId[g.items[i].id]||{}).k||'tetap'});
    g.nochange=d.c.baru+d.c.ubah+d.c.hapus===0;
    if(!g.nochange&&!hold&&e.items.length&&!g.alasan){g.err.push('Alasan perubahan wajib diisi di kolom Alasan (cukup satu baris per karyawan).');g.ok=false}
    if(e.prop&&e.prop.st==='draft')g.warn.push('Menggantikan perubahan yang belum diajukan.');
    if(e.prop&&e.prop.st==='dikembalikan')g.warn.push('Menjawab pengajuan yang dikembalikan HR Holding.');
  });
  out.forEach(r=>{const g=gm[r.gk];r.g=g;r.ok=!!(g&&g.ok);r.hold=!!(g&&g.emp&&!r.err.length&&!r.ok)});
  return {kind:'ind',rows:out,groups};
}
function summaryInd(v){const G=v.groups;return {rows:v.rows.length,emp:G.length,ok:G.filter(g=>g.ok&&!g.nochange).length,same:G.filter(g=>g.ok&&g.nochange).length,bad:G.filter(g=>!g.ok).length}}
function applyInd(v,emps,acct){
  const snap=[];let nEmp=0,nKpi=0,direct=0,denied=0;
  v.groups.forEach(g=>{
    if(!g.ok||g.nochange)return;
    const e=emps.find(x=>x.id===g.id);
    if(!e||!canWriteKcp(acct,e.kcp)||!(acct.peran==='holding'||acct.peran==='hr')){denied++;return}
    snap.push(snapEmp(e));
    const at=todayTxt();
    e.prop={items:g.items,st:'diajukan',alasan:g.alasan||'',note:'',at,hist:[{at,st:'Diajukan lewat impor Excel'}]};
    if(acct.peran==='holding'){propApprove(e);direct++}
    nEmp++;nKpi+=g.items.length;
  });
  return {nEmp,nKpi,direct,denied,snap};
}

// ----- Jenis 2: target dan aktual per periode -----
function validateRea(rows,emps,acct){
  const out=rows.map(r=>Object.assign({},r,{err:[],warn:[]})),seen={};
  out.forEach(r=>{
    r.aw=r.aw||[];r.tw=r.tw||[];
    r.idN=String(r.id==null?'':r.id).trim();
    const x=impEmp(emps,acct,r.idN,true);if(x.err)r.err.push(x.err);else r.emp=x.e;
    r.kodeN=String(r.kode==null?'':r.kode).trim();r.kpiN=String(r.kpi==null?'':r.kpi).trim();
    r.pi=periodIdx(r.periode);
    if(r.pi<0)r.err.push(hasV(r.periode)?'Periode "'+String(r.periode).trim()+'" tidak dikenal. Tulis seperti "'+PERIODS[PERIODS.length-1]+'".':'Periode kosong.');
    if(!r.kodeN&&!r.kpiN)r.err.push('Isi Kode KPI atau nama KPI.');
    if(r.emp&&(r.kodeN||r.kpiN)){
      const it=itemByCode(r.emp,r.kodeN,r.kpiN);
      if(!it){
        const pend=r.emp.prop&&r.emp.prop.items.some(z=>r.kodeN?(nkey(kodeOf(z))===nkey(r.kodeN)||nkey(z.libId)===nkey(r.kodeN)):nkey(z.nama)===nkey(r.kpiN));
        r.err.push(pend?'KPI ini belum disetujui HR Holding. Target dan aktual bisa diisi setelah disetujui.':'KPI tidak ada pada karyawan ini. Cek Kode KPI di template.');
      }else r.it=it;
    }
    r.targetN=null;
    if(hasV(r.target)){const t=parseNum(r.target);if(typeof t==='number'&&isFinite(t)&&t>0)r.targetN=t;else r.err.push('Target harus angka lebih dari 0.')}
    const nW=r.pi>=0?weeksOf(r.pi).length:5;r.nW=nW;r.awN=[];r.twN=[];
    for(let k=0;k<5;k++){
      if(hasV(r.aw[k])){const v=parseNum(r.aw[k]);
        if(k>=nW)r.err.push((r.pi>=0?PERIODS[r.pi]:'Periode')+' hanya punya '+nW+' minggu. Kosongkan Aktual W'+(k+1)+'.');
        else if(typeof v==='number'&&isFinite(v)&&v>=0)r.awN[k]=v;else r.err.push('Aktual W'+(k+1)+' harus angka 0 atau lebih.')}
      if(hasV(r.tw[k])){const v=parseNum(r.tw[k]);
        if(k>=nW)r.err.push('Target W'+(k+1)+' di luar jumlah minggu '+(r.pi>=0?PERIODS[r.pi]:'periode')+'.');
        else if(r.it&&!isWB(r.it))r.err.push('KPI ini memakai target bulanan. Kosongkan Target W'+(k+1)+'.');
        else if(typeof v==='number'&&isFinite(v)&&v>0)r.twN[k]=v;else r.err.push('Target W'+(k+1)+' harus angka lebih dari 0.')}
    }
    r.diff=0;r.over=0;
    if(r.it&&r.pi>=0){
      const key=r.emp.id+'|'+r.it.id+'|'+r.pi;
      if(seen[key])r.err.push('Baris ganda untuk karyawan, KPI, dan periode yang sama (lihat baris '+seen[key]+').');else seen[key]=r._n;
      const it=r.it,av=(it.aw&&it.aw[r.pi])||[],tv=(it.tw&&it.tw[r.pi])||[];
      if(r.targetN!==null&&+it.target!==r.targetN){r.diff++;if(hasV(it.target)&&+it.target>0)r.over++}
      r.awN.forEach((v,k)=>{const o=av[k];if(!hasV(o)||+o!==v){r.diff++;if(hasV(o))r.over++}});
      r.twN.forEach((v,k)=>{const o=tv[k],base=hasV(o)?+o:+it.target;if(base!==v){r.diff++;if(hasV(o))r.over++}});
    }
    r.ok=!r.err.length;r.same=r.ok&&r.diff===0;
  });
  return {kind:'rea',rows:out};
}
function summaryRea(v){const R=v.rows,ok=R.filter(r=>r.ok&&!r.same);return {rows:R.length,ok:ok.length,same:R.filter(r=>r.same).length,bad:R.filter(r=>!r.ok).length,over:ok.reduce((s,r)=>s+r.over,0),emp:new Set(ok.map(r=>r.idN)).size}}
function applyRea(v,emps,acct){
  const snaps={};let nRow=0,over=0,denied=0,siapAuto=0;
  v.rows.forEach(r=>{
    if(!r.ok||r.same)return;
    const e=emps.find(x=>x.id===r.idN);if(!e||!canWriteKcp(acct,e.kcp)){denied++;return}
    const it=e.items.find(x=>x.id===r.it.id);if(!it){denied++;return}
    if(!snaps[e.id])snaps[e.id]=snapEmp(e);
    const pi=r.pi,fill=a=>{for(let k=0;k<a.length;k++)if(a[k]===undefined)a[k]=null;return a};
    if(r.targetN!==null)it.target=r.targetN;
    if(r.awN.some(x=>x!==undefined)){it.aw=it.aw||{};const a=(it.aw[pi]||[]).slice();r.awN.forEach((x,k)=>{if(x!==undefined)a[k]=x});it.aw[pi]=fill(a);syncWk(it,pi)}
    if(r.twN.some(x=>x!==undefined)){it.tw=it.tw||{};const a=(it.tw[pi]||[]).slice();r.twN.forEach((x,k)=>{if(x!==undefined)a[k]=x});it.tw[pi]=fill(a)}
    nRow++;over+=r.over;
  });
  Object.keys(snaps).forEach(id=>{
    const e=emps.find(x=>x.id===id);
    if(!e.siap&&!propWait(e)&&e.items.length&&e.items.every(i=>!itemErrors(i).length)&&Math.round(sumB(e)*100)===10000){e.siap=true;siapAuto++}
  });
  return {nRow,over,denied,siapAuto,nEmp:Object.keys(snaps).length,snap:Object.values(snaps)};
}

// ----- Template terisi -----
const impMine=(emps,acct,unit)=>emps.filter(e=>canWriteKcp(acct,e.kcp)&&(!unit||unit==='semua'||e.kcp===unit)&&e.wajib!==false);
function tplInd(emps,acct,unit){
  const head=IMP_COLS.ind.map(c=>c[1]),rows=[];
  impMine(emps,acct,unit).filter(e=>!propWait(e)&&(acct.peran==='holding'||!e.items.some(i=>i.bawaan))).forEach(e=>{
    if(!e.items.length){rows.push([e.id,e.nama,e.jabatan,'','','','','','','']);return}
    e.items.forEach(it=>rows.push([e.id,e.nama,e.jabatan,kodeOf(it),it.nama,it.tipe,it.satuan||'',it.cus?(it.def||''):'',it.bobot,'']));
  });
  return {head,rows};
}
function tplRea(emps,acct,unit,pi){
  const n=weeksOf(pi).length,list=impMine(emps,acct,unit).filter(e=>e.items.length),anyWB=list.some(e=>e.items.some(isWB));
  const head=['ID Karyawan','Nama','Jabatan','Kode KPI','KPI','Tipe','Satuan','Periode','Target'];
  if(anyWB)for(let k=0;k<n;k++)head.push('Target W'+(k+1));
  for(let k=0;k<n;k++)head.push('Aktual W'+(k+1));
  const rows=[];
  list.forEach(e=>e.items.forEach(it=>{
    const av=(it.aw&&it.aw[pi])||[],tv=(it.tw&&it.tw[pi])||[];
    const r=[e.id,e.nama,e.jabatan,kodeOf(it),it.nama,it.tipe,it.satuan||'',PERIODS[pi],it.target===''?'':it.target];
    if(anyWB)for(let k=0;k<n;k++)r.push(isWB(it)?(hasV(tv[k])?tv[k]:(it.target===''?'':it.target)):'');
    for(let k=0;k<n;k++)r.push(hasV(av[k])?av[k]:'');
    rows.push(r);
  }));
  return {head,rows,n};
}

function accessTests(emps){
  const T=[];const t=(n,ok,d)=>T.push({nama:n,ok:!!ok,detail:d||''});
  const pm=ACCOUNTS[0],kt=ACCOUNTS.find(a=>a.id==='kepala-TRSM'),hm=ACCOUNTS.find(a=>a.id==='hr-MIND');
  t('HR Holding membaca dan menulis semua unit termasuk Holding RSP',UNITS.every(k=>canReadKcp(pm,k)&&canWriteKcp(pm,k)),UNITS.length+' unit');
  t('Kepala KCP hanya membaca KCP sendiri',UNITS.filter(k=>canReadKcp(kt,k)).join()==='TRSM','TRSM');
  t('HR KCP hanya menulis KCP sendiri',UNITS.filter(k=>canWriteKcp(hm,k)).join()==='MIND','MIND');
  t('Hanya HR Holding boleh mengubah indikator dan bobot',canEditDefs(pm)&&!canEditDefs(kt)&&!canEditDefs(hm),'canEditDefs');
  t('Holding RSP tidak terlihat oleh akun KCP',!canReadKcp(hm,'RSP')&&!canReadKcp(kt,'RSP'),'RSP');
  t('Data yang terlihat oleh HR MIND hanya milik MIND',visibleEmps(hm,emps).every(e=>e.kcp==='MIND')&&visibleEmps(hm,emps).length>0,'filter di lapisan data');
  t('Tampilan Holding hanya untuk HR Holding',canView(pm,'holding')&&!canView(kt,'holding')&&!canView(hm,'holding'),'rute holding');
  // ----- impor Excel -----
  const cpE=()=>JSON.parse(JSON.stringify(emps));
  const hrT=ACCOUNTS.find(a=>a.id==='hr-TRSM'),hrF=ACCOUNTS.find(a=>a.id==='hr-FARID');
  const kc0=JSON.stringify(S.kc||[]);
  const pickE=(list,acct)=>list.find(e=>e.kcp===acct.kcp&&e.siap&&!e.prop&&!e.items.some(i=>i.bawaan)&&e.items.length>=3);
  const indRows=(e,ov)=>e.items.map((it,i)=>Object.assign({_n:i+2,id:e.id,nama:e.nama,jabatan:e.jabatan,kode:kodeOf(it),kpi:it.nama,tipe:it.tipe,satuan:it.satuan,def:'',bobot:it.bobot,alasan:''},(ov&&ov[i])||{}));
  const reaRow=(e,it,o)=>Object.assign({_n:2,id:e.id,kode:kodeOf(it),kpi:it.nama,periode:'Nov 2026',target:'',aw:['','','','',''],tw:['','','','','']},o||{});
  t('Periode dibaca dari "Nov 2026", "nov", dan "November"; Des 2026 dikenal, Jun 2026 belum',periodIdx('Nov 2026')===4&&periodIdx('nov')===4&&periodIdx('November')===4&&periodIdx('Des 2026')===5&&periodIdx('Jun 2026')===-1,'periodIdx');
  t('Daftar periode dinamis: minimal sampai Des 2026 dan berakhir di bulan berjalan',MONTHS.length>=6&&monthName(5)==='Des 2026'&&(new Date().getFullYear()-2026)*12+new Date().getMonth()-6<MONTHS.length,MONTHS.length+' periode, terakhir '+monthName(MONTHS.length-1));
  t('File indikator di tab Target dan aktual (dan sebaliknya) ditolak dengan petunjuk',/Indikator dan bobot/.test(readTable([['ID Karyawan','KPI','Tipe','Bobot']],'rea').error||'')&&/Target dan aktual/.test(readTable([['ID Karyawan','Periode','Aktual W1']],'ind').error||''),'deteksi jenis');
  t('Angka desimal berkoma dan persen dibaca benar',parseNum('1.234,5')===1234.5&&parseNum('12,5%')===12.5&&parseNum('7.5')===7.5&&isNaN(parseNum('abc')),'parseNum');
  t('Header wajib hilang ditolak',readTable([['KCP','KPI']],'ind').error!==null,'kolom wajib');
  const csv=parseCsv('ID Karyawan;Kode KPI;Periode;Target;Aktual W1\nMIND-001;L01;Nov 2026;98,5;12\nMIND-002;L01;Nov 2026;;\n');
  const rfc=readTable(csv,'rea');
  t('CSV titik koma terbaca, baris kosong dilewati dan dihitung',rfc.rows.length===1&&rfc.rows[0].target==='98,5'&&rfc.skipped===1,JSON.stringify(rfc.rows[0]));
  const E=pickE(emps,hm);
  {
    const c=cpE(),e=c.find(x=>x.id===E.id),tpl=tplInd(c,hm,'MIND'),rf=readTable([tpl.head].concat(tpl.rows),'ind'),v=validateInd(rf.rows,c,hm);
    t('Template Indikator yang tidak diubah diunggah ulang: tanpa perubahan, kecuali karyawan yang bobotnya memang belum 100 (ditandai)',v.groups.length>0&&v.groups.every(g=>(g.ok&&g.nochange)||(!g.ok&&Math.round(sumB(c.find(x=>x.id===g.id))*100)!==10000))&&v.groups.length===new Set(tpl.rows.filter(r=>r[4]).map(r=>r[0])).size,v.groups.length+' karyawan');
    t('Template Indikator HR KCP tidak memuat KPI bawaan terkunci dan pengajuan yang menunggu',!tplInd(c,hm,'MIND').rows.some(r=>c.find(x=>x.id===r[0]).items.some(i=>i.bawaan)),'bawaan dikecualikan');
    const ch=indRows(e,[{bobot:e.items[0].bobot+10},null,{bobot:e.items[2].bobot-10}]),v1=validateInd(ch,c,hm);
    t('Impor Indikator oleh HR KCP: ubah bobot tanpa alasan ditolak',!v1.groups[0].ok&&/Alasan/.test(v1.groups[0].err.join()),v1.groups[0].err.join());
    ch[0].alasan='Fokus bulan depan.';const v2=validateInd(ch,c,hm);
    t('Dengan alasan: sah dan terbaca sebagai 2 KPI berubah',v2.groups[0].ok&&!v2.groups[0].nochange&&v2.groups[0].diff.c.ubah===2,JSON.stringify(v2.groups[0].diff&&v2.groups[0].diff.c));
    const b0=e.items[0].bobot,r2=applyInd(v2,c,hm);
    t('Hasil impor HR KCP = pengajuan Menunggu validasi, KPI berlaku belum berubah',r2.nEmp===1&&e.prop&&e.prop.st==='diajukan'&&e.prop.alasan==='Fokus bulan depan.'&&e.items[0].bobot===b0&&e.prop.items[0].bobot===b0+10,'prop diajukan');
    const v3=validateInd(indRows(e),c,hm);
    t('Karyawan yang masih menunggu validasi tidak bisa diimpor lagi',!v3.groups[0].ok&&/menunggu validasi/.test(v3.groups[0].err.join()),v3.groups[0].err.join());
    const c2=cpE(),e2=c2.find(x=>x.id===E.id),bad=indRows(e2,[{bobot:e2.items[0].bobot+5}]);bad[0].alasan='x';
    t('Total bobot bukan 100 ditolak',/harus 100%/.test(validateInd(bad,c2,hm).groups[0].err.join()),'total');
    t('Kode KPI yang tidak ada di Kamus ditolak',/tidak ada di Kamus/.test(validateInd(indRows(e2,[{kode:'ZZZ-999',kpi:''}]),c2,hm).rows[0].err.join()),'kode');
    const cus=indRows(e2,[{kode:'',kpi:'KPI buatan uji',satuan:'',def:''}]);cus[0].alasan='x';const vc=validateInd(cus,c2,hm);
    t('KPI buatan KCP wajib Satuan dan Definisi',/Satuan/.test(vc.rows[0].err.join())&&/Definisi/.test(vc.rows[0].err.join()),vc.rows[0].err.join());
    cus[0].satuan='kali';cus[0].def='Jumlah uji.';cus[0].bobot=e2.items[0].bobot;const vc2=validateInd(cus,c2,hm);applyInd(vc2,c2,hm);
    t('KPI buatan KCP lengkap sah dan masuk pengajuan sebagai KPI baru',vc2.groups[0].ok&&e2.prop.items.some(i=>i.cus&&i.nama==='KPI buatan uji'),'cus');
    const tr=c.find(x=>x.kcp==='TRSM');
    t('Baris untuk unit lain dibaca sebagai tidak ditemukan (tanpa membocorkan data)',/tidak ditemukan/.test(validateInd(indRows(tr),c,hm).rows[0].err.join()),'unit lain');
    const pend=c.find(x=>x.kcp==='TRSM'&&x.prop&&x.prop.st==='diajukan');
    t('Pengajuan TRSM yang menunggu: impor oleh HR TRSM diblok',!!pend&&!validateInd(indRows(pend),c,hrT).groups[0].ok,'blok');
    const kt2=ACCOUNTS.find(a=>a.id==='kepala-TRSM');
    t('Kepala KCP tidak boleh impor Indikator',/tidak boleh/.test(validateInd(indRows(pend),c,kt2).rows[0].err.join()),'kepala');
    const sl=c.find(x=>x.kcp==='MIND'&&x.items.some(i=>i.bawaan));
    t('KPI bawaan Booking: ditolak untuk HR KCP, boleh untuk HR Holding',!validateInd(indRows(sl),c,hm).groups[0].ok&&validateInd(indRows(sl),c,pm).groups[0].ok,'bawaan');
    const c3=cpE(),e3=c3.find(x=>x.id===E.id),w3=indRows(e3,[{bobot:e3.items[0].bobot+10},null,{bobot:e3.items[2].bobot-10}]),v4=validateInd(w3,c3,pm),kcB=JSON.stringify(S.kc||[]);applyInd(v4,c3,pm);S.kc=JSON.parse(kcB);
    t('Impor Indikator oleh HR Holding langsung berlaku tanpa alasan',v4.groups[0].ok&&!e3.prop&&e3.items[0].bobot===b0+10&&(e3.vlog||[]).length>0,'langsung berlaku');
    const c4=cpE(),e4=c4.find(x=>x.id===E.id);e4.items=[];e4.siap=false;const lib=LIB.filter(l=>l.rumpun===e4.rumpun&&!l.bawaan);
    if(lib.length>=2){const ini=[{_n:2,id:e4.id,kode:lib[0].id,tipe:lib[0].tipe,bobot:60},{_n:3,id:e4.id,kode:lib[1].id,tipe:lib[1].tipe,bobot:40}],v5=validateInd(ini,c4,hm);
      t('Pengajuan awal (karyawan belum punya KPI) sah tanpa alasan',v5.groups[0].ok&&v5.groups[0].diff.c.baru===2,JSON.stringify(v5.groups[0].err))}
  }
  const mm=pickE(emps,hm);
  {
    const c=cpE(),e=c.find(x=>x.id===mm.id),it=e.items[0];
    const rowsA=[reaRow(e,it,{target:it.target,aw:[5,6,7,8,'']})],vA=validateRea(rowsA,c,hm);
    t('Impor Target dan aktual: W1 sampai W4 untuk Nov 2026 sah',vA.rows[0].ok&&vA.rows[0].nW===4,vA.rows[0].err.join());
    const rA=applyRea(vA,c,hm),a=wkAgg(it,4);
    t('Tersimpan per minggu dan Monthly dihitung otomatis dari W',rA.nRow===1&&it.aw[4].slice(0,4).join()==='5,6,7,8'&&a.done&&it.akt[4]===a.val,'akt bulan '+it.akt[4]);
    t('Impor ulang periode yang sama: isian yang berbeda ditandai menimpa',validateRea([reaRow(e,it,{aw:[9,6,7,8,'']})],c,hm).rows[0].over===1,'1 isian menimpa');
    t('Impor ulang dengan nilai yang sama = tanpa perubahan',validateRea([reaRow(e,it,{aw:[5,6,7,8,'']})],c,hm).rows[0].same===true,'same');
    const sn=applyRea(validateRea([reaRow(e,it,{aw:[9,'','','','']})],c,hm),c,hm);
    t('Impor ulang menimpa nilai lama',it.aw[4][0]===9&&sn.over===1,'W1 menjadi 9');
    undoSnap(sn.snap,c);
    t('Urungkan mengembalikan nilai sebelum impor',c.find(x=>x.id===e.id).items[0].aw[4][0]===5,'W1 kembali 5');
    t('Kolom W5 pada bulan 4 minggu ditolak, pada Jul (5 minggu) sah',/hanya punya 4 minggu/.test(validateRea([reaRow(e,it,{aw:[1,1,1,1,1]})],c,hm).rows[0].err.join())&&validateRea([reaRow(e,it,{periode:'Jul 2026',aw:[1,1,1,1,1]})],c,hm).rows[0].ok,'W5');
    t('Periode salah dan aktual bukan angka ditolak',/tidak dikenal/.test(validateRea([reaRow(e,it,{periode:'Jun 2026',aw:[1,'','','','']})],c,hm).rows[0].err.join())&&/angka/.test(validateRea([reaRow(e,it,{aw:['abc','','','','']})],c,hm).rows[0].err.join()),'periode, angka');
    const dup=validateRea([reaRow(e,it,{_n:2,aw:[1,'','','','']}),reaRow(e,it,{_n:3,aw:[2,'','','','']})],c,hm);
    t('Baris ganda (karyawan, KPI, periode sama) ditolak',dup.rows[0].ok&&/ganda/.test(dup.rows[1].err.join()),dup.rows[1].err.join());
    t('Target W untuk KPI berbasis bulanan ditolak',/target bulanan/.test(validateRea([reaRow(e,it,{tw:[10,'','','','']})],c,hm).rows[0].err.join()),'tw bulanan');
    S.tbi=S.tbi||{};const tb0=S.tbi[it.id];S.tbi[it.id]='mingguan';
    const vW=validateRea([reaRow(e,it,{tw:[10,'','','',''],aw:[12,'','','','']})],c,hm);if(tb0===undefined)delete S.tbi[it.id];else S.tbi[it.id]=tb0;
    t('Target W untuk KPI berbasis mingguan sah',vW.rows[0].ok,vW.rows[0].err.join());
    t('Baris untuk unit lain ditolak',!validateRea([reaRow(e,it)],c,hrT).rows[0].ok,'unit lain');
    const kt3=ACCOUNTS.find(a=>a.id==='kepala-MIND');
    t('Kepala KCP boleh impor Target dan aktual di KCP sendiri',!!kt3&&validateRea([reaRow(e,it,{aw:[1,'','','','']})],c,kt3).rows[0].ok,'kepala MIND');
    const pe=cpE().find(x=>x.prop&&x.prop.items.some(i=>i.cus&&!x.items.some(o=>o.id===i.id)));
    if(pe){const pc=cpE(),pe2=pc.find(x=>x.id===pe.id),pit=pe2.prop.items.find(i=>i.cus&&!pe2.items.some(o=>o.id===i.id)),ac=ACCOUNTS.find(a=>a.id==='hr-'+pe2.kcp);
      t('KPI yang belum disetujui HR Holding tidak bisa diisi target dan aktual',/belum disetujui/.test(validateRea([{_n:2,id:pe2.id,kode:'',kpi:pit.nama,periode:'Nov 2026',target:5,aw:['','','','',''],tw:['','','','','']}],pc,ac).rows[0].err.join()),pit.nama)}
    const tp=tplRea(c,hm,'MIND',4),rfT=readTable([tp.head].concat(tp.rows),'rea'),vT=validateRea(rfT.rows,c,hm);
    t('Template Target dan aktual: 4 kolom Aktual untuk Nov, dan unggah ulang tanpa ubah = semua tanpa perubahan',tp.head.filter(h=>/^Aktual W/.test(h)).length===4&&vT.rows.length>0&&vT.rows.every(r=>r.ok&&r.same),vT.rows.length+' baris');
    t('Template Target dan aktual Jul memuat 5 kolom Aktual',tplRea(c,hm,'MIND',0).head.filter(h=>/^Aktual W/.test(h)).length===5,'Jul 5 W');
  }
  {
    const c=cpE(),sl=c.find(x=>x.kcp==='MIND'&&x.items.some(i=>i.bawaan)),it=sl.items[0];sl.siap=false;it.target='';
    const v=validateRea([reaRow(sl,it,{target:12,aw:[3,2,4,3,'']})],c,hm),r=applyRea(v,c,hm);
    t('Target terisi lengkap: karyawan otomatis berstatus Siap, nilai muncul',v.rows[0].ok&&r.siapAuto===1&&sl.siap===true&&it.target===12,'Booking target 12');
  }
  t('Tes impor tidak mengubah Kamus atau data asli',JSON.stringify(S.kc||[])===kc0,'S.kc');
  const noKpi=emps.filter(e=>e.wajib===false);const lst=emps.filter(e=>e.kcp==='MIND');
  t('Karyawan Wajib KPI Tidak dikeluarkan dari penyebut rasio',noKpi.length>0&&stats(kpiEmps(lst),MONTHS.length-1).n===lst.filter(e=>e.wajib!==false).length&&kpiEmps(lst).every(e=>e.wajib!==false),noKpi.length+' karyawan Tidak');
  t('Semua designation di file memiliki entri pemetaan',MASTER.every(m=>DESIG_MAP[normDesig(m[2])]),MASTER.length+' baris master');
  t('Jumlah karyawan per unit sama dengan baris master',KCPS.every(k=>emps.filter(e=>e.kcp===k).length===MASTER.filter(m=>m[0]===k).length),'5 KCP');
  {const bak=S.mut,ids=[];S.mut=[];
   try{
    const H={peran:'holding',kcp:null,nama:'uji'},ok=(x)=>!!x;
    const e0=addEmp('TRSM','Uji Mutasi Satu','Sales','2026-07-01','uji');ids.push(e0.id);
    const ef='2026-11-01';
    const m=mutAjukan(e0,{tuj:'MIND',desb:'Sales',efek:ef,alasan:'uji'},H);
    t('Mutasi oleh HR Holding langsung disetujui, belum selesai sebelum HR tujuan menerima',m.st==='disetujui'&&!e0.pindah,m.st);
    mutTerima(m);const e1=S.emps.find(x=>x.id===m.baruId);if(e1)ids.push(e1.id);
    t('Mutasi selesai: catatan baru di KCP tujuan, catatan lama tetap di KCP asal',m.st==='selesai'&&e1&&e1.kcp==='MIND'&&e0.kcp==='TRSM'&&e0.pindah&&e0.pindah.ke==='MIND','baru '+(e1?e1.id:'-'));
    t('Periode dipotong di tanggal efektif: KCP lama aktif sebelum, KCP baru aktif sesudah',aktifDi(e0,3)&&!aktifDi(e0,4)&&!aktifDi(e1,3)&&aktifDi(e1,4),'efektif 1 Nov 2026');
    t('KPI lama diakhiri dan KPI baru diajukan dari awal (catatan baru tanpa pengajuan, KPI bawaan Sales saja)',e1&&!e1.prop&&e1.items.every(i=>i.bawaan),'catatan baru');
    const e2=addEmp('AHM','Uji Mutasi Dua','Sales Supervisor','2026-07-01','uji');ids.push(e2.id);
    const m2=mutAjukan(e2,{tuj:'AHM',desb:'Sales',efek:'2026-10-01',alasan:'uji'},H);if(m2.baruId)ids.push(m2.baruId);
    t('Pindah posisi di KCP sama selesai begitu disetujui HR Holding',m2.st==='selesai'&&e2.pindah&&e2.pindah.ke==='AHM'&&!aktifDi(e2,4),m2.st);
    t('Mutasi diblok bila KCP dan designation sama atau alasan kosong',mutProblems(e2,{tuj:'AHM',desb:'Sales Supervisor',efek:'2026-10-01',alasan:''}).length>=2,'validasi');
    const e3=addEmp('ICAL','Uji Keluar','Sales','2026-07-01','uji');ids.push(e3.id);setKeluar(e3,'2026-09-10','Resign','uji');
    t('Keluar dihitung sampai bulan keluarnya, keluar dari pembagi mulai periode berikutnya',aktifDi(e3,2)&&!aktifDi(e3,3)&&statusKerja(e3,3)==='keluar','keluar 10 Sep 2026');
    const e4=addEmp('ICAL','Uji Cuti','Sales','2026-07-01','uji');ids.push(e4.id);setCuti(e4,'2026-10-01','','Sakit','uji');
    t('Nonaktif sementara: periode dikecualikan dari pembagi, bukan nol',aktifDi(e4,2)&&!aktifDi(e4,3)&&statusKerja(e4,3)==='cuti','mulai 1 Okt 2026');
    const e5=addEmp('FARID','Uji Baru','Sales','2026-11-16','uji');ids.push(e5.id);
    const sk=wkSkipFor(e5,4),nw=weeksOf(4).length;
    t('Karyawan baru: minggu sebelum tanggal masuk tidak dihitung',sk&&sk.size>0&&sk.size<nw&&!sk.has(nw-1)&&aktifDi(e5,4)&&!aktifDi(e5,3),(sk?sk.size:0)+' dari '+nw+' minggu dilewati');
    {const sc=(nw-sk.size)/nw,it={id:'uji-1',nama:'Uji',tipe:'MAX',satuan:'unit',target:100,bobot:100,akt:{},rekap:'jumlah'};e5.items=[it];OWN=null;
     it.aw={4:weeksOf(4).map((w,k)=>sk.has(k)?null:100*sc/(nw-sk.size))};syncWk(it,4);
     t('Karyawan baru dinilai proporsional (target bulan dikecilkan sesuai minggu aktif)',Math.abs((itRatio(it,4)||0)-1)<1e-6,'rasio '+itRatio(it,4));}
    const rows=[{_n:2,id:'',nama:'Baru Impor',des:'Sales',kcp:'ICAL',masuk:'2026-11-02',status:'',tglstatus:'',sampai:'',alasan:''},{_n:3,id:'',nama:'Salah KCP',des:'Sales',kcp:'XXX',masuk:'2026-11-02',status:'',tglstatus:'',sampai:'',alasan:''},{_n:4,id:e3.id,nama:e3.nama,des:e3.jabatan,kcp:'TRSM',masuk:'',status:'',tglstatus:'',sampai:'',alasan:''},{_n:5,id:e3.id,nama:e3.nama,des:e3.jabatan,kcp:e3.kcp,masuk:'',status:'Keluar',tglstatus:'',sampai:'',alasan:''}];
    const v=validateMas(rows,S.emps,H);
    t('Impor master: baru sah, KCP tidak dikenal ditolak, KCP beda dengan ID ditolak, status Keluar tanpa tanggal ditolak',v.rows[0].ok&&v.rows[0].act==='baru'&&!v.rows[1].ok&&!v.rows[2].ok&&!v.rows[3].ok,v.rows.map(r=>r.ok?'ok':'x').join(','));
    t('Impor master: HR KCP tidak boleh mengubah KCP lain',!validateMas([rows[0]],S.emps,{peran:'hr',kcp:'TRSM',nama:'HR TRSM'}).rows[0].ok,'hak akses');
    t('Tanggal Excel (serial dan teks) terbaca',parseTgl(46327)==='2026-11-01'&&parseTgl('02/11/2026')==='2026-11-02'&&parseTgl('2026-11-3')==='2026-11-03'&&parseTgl('31/02/2026')===null,'serial 46327');
   }finally{S.emps=S.emps.filter(x=>!ids.includes(x.id));S.mut=bak;OWN=null}}
  return T;
}
// ---------- Keluar-masuk dan mutasi: logika ----------
// Karyawan tidak pernah dihapus. Tiap catatan punya tanggal masuk (masuk), tanggal keluar (keluar), nonaktif sementara (cuti),
// dan tanda pindah (pindah). Mutasi membuat catatan baru di KCP tujuan; catatan lama tetap di KCP asal sebagai riwayat.
const DAY=864e5;
let OWN=null;
const curMi=()=>{try{return S.mi}catch(x){return MONTHS.length-1}};
function isoDate(s){if(!s)return null;const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));if(!m)return null;const d=new Date(+m[1],+m[2]-1,+m[3]);return d.getFullYear()===+m[1]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[3]?d:null}
const toIso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmtTgl=s=>{const d=isoDate(s);return d?d.getDate()+' '+BLN[d.getMonth()]+' '+d.getFullYear():'-'};
const monthIdx=s=>{const d=isoDate(s);return d?(d.getFullYear()-YEAR)*12+d.getMonth()-MONTH0:null};
const monthLbl=mi=>mi>=0&&mi<MONTHS.length?monthName(mi):(mi>=MONTHS.length?'periode setelah '+monthName(MONTHS.length-1):'periode sebelum '+monthName(0));
// Rentang tidak aktif: sebelum masuk, sejak efektif pindah, dan masa nonaktif sementara.
function inactiveRanges(e){
  const r=[],m=isoDate(e.masuk);if(m)r.push([-Infinity,m.getTime()-1]);
  if(e.pindah){const d=isoDate(e.pindah.efektif);if(d)r.push([d.getTime(),Infinity])}
  if(e.cuti){const a=isoDate(e.cuti.dari),b=e.cuti.sampai?isoDate(e.cuti.sampai):null;if(a)r.push([a.getTime(),b?b.getTime()+DAY-1:Infinity])}
  return r;
}
// Minggu yang seluruhnya di luar masa aktif tidak dihitung (W sebelum masuk, W sesudah pindah, W saat nonaktif sementara).
function wkSkipFor(e,mi){
  if(!e.masuk&&!e.pindah&&!e.cuti)return null;
  const R=inactiveRanges(e);if(!R.length)return null;const sk=new Set();
  weeksOf(mi).forEach((w,k)=>{const a=w.s.getTime(),b=w.e.getTime()+DAY-1;if(R.some(x=>x[0]<=a&&x[1]>=b))sk.add(k)});
  return sk.size?sk:null;
}
function ownerOf(it){
  if(!S.emps)return null;
  if(!OWN){OWN=new WeakMap();S.emps.forEach(x=>{x.items.forEach(i=>OWN.set(i,x));if(x.prop&&x.prop.items)x.prop.items.forEach(i=>OWN.set(i,x))})}
  return OWN.get(it)||null;
}
const wkSkip=(it,mi)=>{const e=ownerOf(it);return e?wkSkipFor(e,mi):null};
// Aktif di periode mi: sudah masuk, belum lewat bulan keluar, dan punya minggu aktif. Keluar dihitung sampai bulan keluarnya, keluar dari pembagi mulai periode berikutnya.
function aktifDi(e,mi){
  if(!e.masuk&&!e.keluar&&!e.cuti&&!e.pindah)return true;
  const a=monthIdx(e.masuk);if(a!==null&&mi<a)return false;
  const k=monthIdx(e.keluar);if(k!==null&&mi>k)return false;
  const sk=wkSkipFor(e,mi);return !(sk&&sk.size>=weeksOf(mi).length);
}
function statusKerja(e,mi){
  const a=monthIdx(e.masuk);if(a!==null&&mi<a)return 'belum';
  const k=monthIdx(e.keluar);if(k!==null&&mi>k)return 'keluar';
  if(!aktifDi(e,mi)){const p=e.pindah?monthIdx(e.pindah.efektif):null;return p!==null&&mi>=p?'pindah':'cuti'}
  return 'aktif';
}
const STATUS_KERJA_LBL={aktif:'Aktif',keluar:'Keluar',cuti:'Nonaktif sementara',belum:'Belum mulai',pindah:'Sudah pindah'};
function newEmpId(kcp){const mx=S.emps.filter(e=>e.kcp===kcp).reduce((m,e)=>Math.max(m,+String(e.id).slice(kcp.length+1)||0),0);return kcp+'-'+String(mx+1).padStart(3,'0')}
const normNama=s=>String(s||'').trim().replace(/\s+/g,' ');
// Karyawan baru: rumpun, level, dan Wajib KPI diusulkan dari designation. KPI diajukan ke HR Holding lewat alur Input KPI seperti biasa.
function addEmp(kcp,nama,jab,masuk,oleh,ket,dept){
  const di=desigInfo(jab,S.override,kcp);
  const e={pjs:/^pjs\b/i.test(jab),lintas:false,id:newEmpId(kcp),kcp,nama,jabatan:jab,jabatanLama:'',deptLama:'',rumpun:di.r,level:di.l,wajib:di.w===1,dept:dept||null,siap:false,items:[],masuk,hist:[{t:'masuk',kcp,jabatan:jab,tgl:masuk,oleh,ket:ket||''}]};
  if(isSales(e)&&e.wajib)e.items=salesDefault(e);
  S.emps.push(e);OWN=null;return e;
}
function setKeluar(e,tgl,alasan,oleh){e.keluar=tgl;e.alasanKeluar=alasan;delete e.cuti;e.hist=(e.hist||[]).concat([{t:'keluar',tgl,alasan,oleh}])}
function setCuti(e,dari,sampai,alasan,oleh){e.cuti={dari,sampai:sampai||'',alasan};delete e.keluar;delete e.alasanKeluar;e.hist=(e.hist||[]).concat([{t:'cuti',tgl:dari,sampai:sampai||'',alasan,oleh}])}
function aktifkanLagi(e,tgl,oleh){delete e.keluar;delete e.alasanKeluar;delete e.cuti;e.hist=(e.hist||[]).concat([{t:'aktif',tgl,oleh}])}
const mutBy=(e)=>(S.mut||[]).find(m=>m.empId===e.id&&(m.st==='diajukan'||m.st==='disetujui'));
function mutProblems(e,f){
  const p=[],ef=isoDate(f.efek),sama=f.tuj===e.kcp,jb=normNama(f.desb||e.jabatan);
  if(e.pindah)p.push('Karyawan ini sudah dimutasi.');
  if(e.keluar||e.cuti)p.push('Aktifkan kembali karyawan dulu sebelum dimutasi.');
  if(mutBy(e))p.push('Masih ada mutasi yang berjalan untuk karyawan ini.');
  if(propWait(e))p.push('Pengajuan KPI karyawan ini masih divalidasi. Selesaikan dulu.');
  if(!f.tuj||!UNITS.includes(f.tuj))p.push('Pilih unit tujuan.');
  if(!jb)p.push('Isi designation di tujuan.');
  if(sama&&keyOf(jb)===keyOf(e.jabatan))p.push('Pilih KCP lain, atau ubah designation untuk pindah posisi.');
  if(!ef)p.push('Isi tanggal efektif.');
  else if(e.masuk&&ef<=isoDate(e.masuk))p.push('Tanggal efektif harus setelah tanggal masuk.');
  if(normNama(f.alasan).length<3)p.push('Isi alasan mutasi.');
  return p;
}
function mutAjukan(e,f,a){
  const id='M'+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36),now=todayTxt(),hold=a.peran==='holding';
  const m={id,empId:e.id,nama:e.nama,dari:{kcp:e.kcp,jabatan:e.jabatan},ke:{kcp:f.tuj,jabatan:normNama(f.desb||e.jabatan)},efektif:f.efek,alasan:normNama(f.alasan),st:'diajukan',oleh:a.peran==='holding'?'HR Holding':'HR '+a.kcp,at:now,hist:[{at:now,st:'Diajukan',oleh:a.peran==='holding'?'HR Holding':'HR '+a.kcp}]};
  S.mut=(S.mut||[]).concat([m]);
  if(hold)mutSetuju(m,a);
  return m;
}
function mutSetuju(m,a){m.st='disetujui';m.hist.push({at:todayTxt(),st:'Disetujui HR Holding',oleh:'HR Holding'});if(m.dari.kcp===m.ke.kcp||m.ke.kcp==='RSP')mutTerapkan(m)}
function mutTolak(m,note){m.st='ditolak';m.note=note;m.hist.push({at:todayTxt(),st:'Ditolak HR Holding',oleh:'HR Holding',note})}
function mutTerima(m){m.hist.push({at:todayTxt(),st:'Diterima HR '+m.ke.kcp,oleh:'HR '+m.ke.kcp});mutTerapkan(m)}
// Mutasi selesai: catatan lama diberi tanda pindah (periode dipotong di tanggal efektif), catatan baru dibuat di tujuan.
// KPI lama tetap di catatan lama, KPI baru diajukan dari awal. Realisasi sebelum tanggal efektif tetap di KCP lama.
function mutTerapkan(m){
  const old=S.emps.find(x=>x.id===m.empId);if(!old)return;
  old.pindah={ke:m.ke.kcp,efektif:m.efektif,mut:m.id};
  const same=m.dari.kcp===m.ke.kcp,ne=addEmp(m.ke.kcp,old.nama,m.ke.jabatan,m.efektif,'Mutasi');
  ne.jabatanLama=old.jabatan;ne.dari=old.id;old.ke=ne.id;
  ne.hist=(old.hist||[{t:'masuk',kcp:old.kcp,jabatan:old.jabatan,tgl:'',oleh:''}]).concat([{t:'mutasi',tgl:m.efektif,dari:m.dari.kcp,jabDari:m.dari.jabatan,ke:m.ke.kcp,jabatan:m.ke.jabatan,same,oleh:'HR Holding'}]);
  old.hist=(old.hist||[]).concat([{t:'mutasi',tgl:m.efektif,dari:m.dari.kcp,jabDari:m.dari.jabatan,ke:m.ke.kcp,jabatan:m.ke.jabatan,same,oleh:'HR Holding'}]);
  m.st='selesai';m.baruId=ne.id;m.hist.push({at:todayTxt(),st:'Selesai, catatan baru '+ne.id,oleh:'Sistem'});
  OWN=null;return ne;
}
// ---- impor master karyawan ----
function parseTgl(v){
  if(v===null||v===undefined||v==='')return null;
  if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*DAY));return toIso(new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()))}
  const s=String(v).trim();let m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if(m){const d=isoDate(m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'));return d?toIso(d):null}
  m=/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(s);
  if(m){const d=isoDate(m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'));return d?toIso(d):null}
  return null;
}
function statusNorm(v){const s=nkey(v).replace(/\s+/g,' ');if(!s||s==='aktif')return 'aktif';if(s==='keluar'||s==='resign')return 'keluar';if(['nonaktif sementara','nonaktif','cuti','cuti panjang'].includes(s))return 'cuti';return null}
function validateMas(rows,emps,acct){
  const seenId=new Set(),seenNew=new Set(),out=[];
  rows.forEach(r=>{
    const o={_n:r._n,err:[],warn:[]},id=String(r.id==null?'':r.id).trim().toUpperCase(),kcp=String(r.kcp==null?'':r.kcp).trim().toUpperCase(),nama=normNama(r.nama),des=normNama(r.des);
    Object.assign(o,{id,kcp,nama,des});
    const st=statusNorm(r.status),mas=hasV(r.masuk)?parseTgl(r.masuk):null,ts=hasV(r.tglstatus)?parseTgl(r.tglstatus):null,sm=hasV(r.sampai)?parseTgl(r.sampai):null;
    Object.assign(o,{st,masuk:mas,tglstatus:ts,sampai:sm,alasan:normNama(r.alasan)});
    if(!nama)o.err.push('Nama kosong.');
    if(!des)o.err.push('Designation kosong.');
    if(!UNITS.includes(kcp))o.err.push('Unit tidak dikenal. Isi TRSM, MIND, AHM, FARID, ICAL, atau RSP (Holding).');
    else if(!canKelola(acct,kcp))o.err.push('Di luar hak akses: akun Anda tidak boleh mengubah karyawan '+unitLabel(kcp)+'.');
    if(hasV(r.masuk)&&!mas)o.err.push('Tanggal masuk tidak terbaca. Pakai yyyy-mm-dd atau dd/mm/yyyy.');
    if(st===null)o.err.push('Status harus Aktif, Keluar, atau Nonaktif sementara.');
    if((st==='keluar'||st==='cuti')&&!ts)o.err.push('Tanggal status wajib untuk status '+(st==='keluar'?'Keluar':'Nonaktif sementara')+' (format yyyy-mm-dd).');
    if(hasV(r.tglstatus)&&!ts)o.err.push('Tanggal status tidak terbaca.');
    if(hasV(r.sampai)&&!sm)o.err.push('Tanggal Cuti sampai tidak terbaca.');
    if(st==='cuti'&&sm&&ts&&sm<ts)o.err.push('Cuti sampai tidak boleh sebelum tanggal status.');
    if(st==='aktif'&&(ts||sm))o.warn.push('Tanggal status diabaikan untuk status Aktif.');
    let e=null;
    if(id){
      if(seenId.has(id))o.err.push('ID '+id+' muncul lebih dari satu kali di file.');seenId.add(id);
      e=emps.find(x=>x.id===id)||null;
      if(!e)o.err.push('ID tidak ditemukan. Kosongkan ID untuk karyawan baru.');
      else{
        if(e.kcp!==kcp)o.err.push('KCP di file ('+kcp+') beda dengan data ('+e.kcp+'). Pindah KCP lewat Mutasi.');
        if(nama&&nama.toLowerCase()!==e.nama.trim().toLowerCase())o.err.push('Nama tidak cocok dengan ID ini ('+e.nama+').');
        if(des&&keyOf(des)!==keyOf(e.jabatan))o.err.push('Designation beda dengan data ('+e.jabatan+'). Pindah posisi lewat Mutasi.');
        if(e.pindah)o.err.push('Karyawan ini sudah dimutasi. Ubah di catatan barunya ('+e.ke+').');
        if(mutBy(e))o.err.push('Ada mutasi yang sedang berjalan untuk karyawan ini.');
      }
      o.emp=e;
      if(e&&!o.err.length){
        const same=(e.masuk||'')===(mas||e.masuk||'')&&(st==='aktif'?(!e.keluar&&!e.cuti):(st==='keluar'?(e.keluar||'')===ts:(e.cuti&&e.cuti.dari===ts&&(e.cuti.sampai||'')===(sm||''))));
        o.act=same?'sama':'ubah';
      }
    }else{
      o.act='baru';
      if(!mas)o.err.push('Tanggal masuk wajib untuk karyawan baru.');
      if(st&&st!=='aktif')o.err.push('Karyawan baru harus berstatus Aktif.');
      const key=kcp+'|'+nama.toLowerCase()+'|'+keyOf(des);
      if(emps.some(x=>x.kcp===kcp&&x.nama.trim().toLowerCase()===nama.toLowerCase()&&keyOf(x.jabatan)===keyOf(des)&&!x.pindah))o.err.push('Karyawan dengan nama dan designation yang sama sudah ada di '+kcp+'.');
      else if(seenNew.has(key))o.err.push('Baris ganda di file (nama, designation, dan KCP sama).');
      seenNew.add(key);
      if(des&&!o.err.length){const di=desigInfo(des,S.override,kcp);if(!di.r)o.warn.push('Designation belum dipetakan ke rumpun. HR Holding perlu mengonfirmasi.')}
    }
    o.ok=!o.err.length;out.push(o);
  });
  return {rows:out};
}
const summaryMas=v=>{const R=v.rows;return {rows:R.length,ok:R.filter(r=>r.ok&&r.act!=='sama').length,same:R.filter(r=>r.ok&&r.act==='sama').length,baru:R.filter(r=>r.ok&&r.act==='baru').length,ubah:R.filter(r=>r.ok&&r.act==='ubah').length,bad:R.filter(r=>!r.ok).length}};
function applyMas(v,emps,acct){
  const by=acct.peran==='holding'?'HR Holding':'HR '+acct.kcp,snap=[],added=[];let nBaru=0,nUbah=0;
  v.rows.forEach(r=>{
    if(!r.ok||r.act==='sama')return;
    if(r.act==='baru'){const e=addEmp(r.kcp,r.nama,r.des,r.masuk,by,'Impor Excel');added.push(e.id);nBaru++;return}
    const e=r.emp;snap.push({id:e.id,masuk:e.masuk,keluar:e.keluar,alasanKeluar:e.alasanKeluar,cuti:e.cuti?JSON.stringify(e.cuti):null,hist:JSON.stringify(e.hist||null)});
    if(r.masuk&&r.masuk!==e.masuk)e.masuk=r.masuk;
    if(r.st==='keluar')setKeluar(e,r.tglstatus,r.alasan||'Impor Excel',by);
    else if(r.st==='cuti')setCuti(e,r.tglstatus,r.sampai,r.alasan||'Impor Excel',by);
    else if(e.keluar||e.cuti)aktifkanLagi(e,toIso(new Date()),by);
    nUbah++;
  });
  OWN=null;return {nBaru,nUbah,snap,added};
}
function undoMas(u,emps){
  S.emps=S.emps.filter(e=>!u.added.includes(e.id));
  u.snap.forEach(s=>{const e=S.emps.find(x=>x.id===s.id);if(!e)return;
    if(s.masuk===undefined)delete e.masuk;else e.masuk=s.masuk;
    if(s.keluar===undefined)delete e.keluar;else e.keluar=s.keluar;
    if(s.alasanKeluar===undefined)delete e.alasanKeluar;else e.alasanKeluar=s.alasanKeluar;
    if(s.cuti)e.cuti=JSON.parse(s.cuti);else delete e.cuti;
    const h=JSON.parse(s.hist);if(h)e.hist=h;else delete e.hist});
  OWN=null;
}

//#LOGIC-END

// ---------- UI ----------
const MASTER=[]; // data karyawan dimuat dari server setelah masuk, tidak ada di kode statis
const DQ={dupin:[],dupx:[],ws:0,blankold:{},blankdep:{},mism:{}};
const LS_KEY='kpi-mockup-v12';
const S={emps:null,acct:ACCOUNTS[0],kcp:'TRSM',mi:MONTHS.length-1,route:'beranda',view:'normal',empId:null,mode:'susun',filter:'semua',q:'',lq:'',ksel:[],asg:null,kres:null,lr:'semua',ld:'semua',lp:'semua',lview:'pos',lpage:0,rk:{},tb:{},tbi:{},kc:[],val:{st:'diajukan',u:'semua',q:'',page:0,sel:[]},confirmClear:false,drill:null,stack:[],opener:null,navOpen:true,imp:impInit(),il:[],override:{},depts:[],ku:'semua',kq:'',kw:'semua',kr:'semua',kpage:0,rspMsg:'',kmap:'perlu',kl:'semua',ks:'semua',fpOpen:true,fp:{u:'semua',r:'semua',l:'semua',st:'belum',q:'',page:0,sel:[],confirm:false},mut:[],kg:'aktif',mx:null};

if(!S.emps)S.emps=[];
// ---------- Penyimpanan ke server (Google Sheets lewat Apps Script) ----------
// Data dimuat dari server setelah masuk. Setiap perubahan dikirim sebagai selisih (hanya yang berubah).
// Server memeriksa peran, KCP, dan versi (rev) tiap baris. Bila ditolak atau bentrok, data dimuat ulang dari server.
const SY={t:null,busy:false,again:false,dirty:false,fail:0,loadedAt:0,sig:{}};
const sigE=o=>JSON.stringify(o,(k,v)=>k==='_rev'?undefined:v);
const sigMap=m=>{const o={};Object.keys(m||{}).forEach(k=>o[k]=JSON.stringify(m[k]));return o};
const sigList=(l,key)=>{const o={};(l||[]).forEach(x=>o[x[key]]=sigE(x));return o};
function syncBaseline(){SY.sig={emps:sigList(S.emps,'id'),mut:sigList(S.mut,'id'),il:sigList(S.il,'id'),kc:sigList(S.kc,'k'),tbi:sigMap(S.tbi),rk:sigMap(S.rk),tb:sigMap(S.tb),override:sigMap(S.override),depts:sigE(S.depts)};SY.fail=0;SY.again=false;SY.dirty=false}
function syncDiff(){
  const d={},sent={emps:{},mut:{},il:{},kc:{},tbi:{},rk:{},tb:{},override:{},hapusMut:[]};let n=0;
  const lst=(nm,key,list)=>{const ch=list.filter(x=>{const s=sigE(x);if(SY.sig[nm][x[key]]!==s){sent[nm][x[key]]=s;return true}return false});if(ch.length){d[nm]=ch;n+=ch.length}};
  lst('emps','id',S.emps);lst('mut','id',S.mut);lst('il','id',S.il);lst('kc','k',S.kc);
  const gone=Object.keys(SY.sig.mut).filter(id=>!S.mut.some(m=>String(m.id)===id));if(gone.length){d.hapusMut=gone;sent.hapusMut=gone;n+=gone.length}
  ['tbi','rk','tb','override'].forEach(nm=>{const cur=S[nm]||{},old=SY.sig[nm],df={};
    Object.keys(cur).forEach(k=>{const s=JSON.stringify(cur[k]);if(old[k]!==s){df[k]=cur[k];sent[nm][k]=s}});
    Object.keys(old).forEach(k=>{if(!(k in cur)){df[k]=null;sent[nm][k]=null}});
    const c=Object.keys(df).length;if(c){d[nm]=df;n+=c}});
  const ds=sigE(S.depts);if(ds!==SY.sig.depts){d.depts=S.depts;sent.depts=ds;n++}
  return {d,sent,n};
}
function syncApply(df,r){
  const rej=new Set((r.tolak||[]).map(x=>x.jenis+':'+x.id));
  ['emps','mut','il','kc'].forEach(nm=>Object.keys(df.sent[nm]).forEach(id=>{if((nm==='emps'&&rej.has('emp:'+id))||(nm==='mut'&&rej.has('mut:'+id)))return;SY.sig[nm][id]=df.sent[nm][id]}));
  Object.keys((r.rev&&r.rev.emps)||{}).forEach(id=>{const e=S.emps.find(x=>x.id===id);if(e)e._rev=r.rev.emps[id]});
  Object.keys((r.rev&&r.rev.mut)||{}).forEach(id=>{const m=S.mut.find(x=>String(x.id)===id);if(m)m._rev=r.rev.mut[id]});
  ['tbi','rk','tb','override'].forEach(nm=>Object.keys(df.sent[nm]).forEach(k=>{if(df.sent[nm][k]===null)delete SY.sig[nm][k];else SY.sig[nm][k]=df.sent[nm][k]}));
  if(df.sent.depts!==undefined)SY.sig.depts=df.sent.depts;
  (df.sent.hapusMut||[]).forEach(id=>delete SY.sig.mut[id]);
}
function setSync(st,msg){const b=$('sync');if(!b)return;b.dataset.st=st;b.textContent=({ok:'Tersimpan',pending:'Menyimpan...',saving:'Menyimpan...',fail:'Gagal menyimpan. Ketuk untuk coba lagi'})[st]||'';b.title=msg||(st==='ok'?'Ketuk untuk memuat ulang data dari server':'')}
function persist(){OWN=null;if(!S.auth)return;SY.dirty=true;setSync('pending');clearTimeout(SY.t);SY.t=setTimeout(()=>syncFlush(),700)}
async function syncFlush(keepalive){
  clearTimeout(SY.t);SY.t=null;
  if(!S.auth||!API.getToken())return;
  if(SY.busy){SY.again=true;return}
  const df=syncDiff();
  if(!df.n){SY.dirty=false;setSync('ok');return}
  SY.busy=true;setSync('saving');
  let r;
  try{r=await API.call('simpan',{d:df.d},{keepalive:!!keepalive})}
  catch(err){SY.busy=false;if(err.kode==='sesi')return;SY.fail++;setSync('fail',err.message);
    if(SY.fail<=3)SY.t=setTimeout(()=>syncFlush(),[3000,8000,20000][SY.fail-1]);else toast('Perubahan belum tersimpan: '+err.message);return}
  SY.busy=false;SY.fail=0;syncApply(df,r);
  if(r.tolak&&r.tolak.length){toast(r.tolak[0].msg+(r.tolak.length>1?' (dan '+(r.tolak.length-1)+' lainnya)':'')+' Data dimuat ulang dari server.');setSync('ok');await muatUlang(true);return}
  if(SY.again){SY.again=false;return syncFlush()}
  const rest=syncDiff();SY.dirty=rest.n>0;setSync(SY.dirty?'pending':'ok');if(SY.dirty)SY.t=setTimeout(()=>syncFlush(),700);
}
async function muatData(){
  const r=await API.call('muat');
  S.emps=r.emps||[];S.mut=r.mut||[];S.override=r.override||{};S.rk=r.rk||{};S.tb=r.tb||{};S.tbi=r.tbi||{};S.kc=r.kc||[];S.il=r.il||[];S.depts=r.depts||[];
  KAMUS_PRD=(r.kamus&&r.kamus.prd)||[];KAMUS_SUP=(r.kamus&&r.kamus.sup)||[];
  OWN=null;syncBaseline();SY.loadedAt=Date.now();return r}
async function muatUlang(diam){
  try{await muatData();if(S.auth){if(S.empId&&!S.emps.some(e=>e.id===S.empId))S.empId=null;setSync('ok');render();if(!diam)toast('Data dimuat ulang dari server.')}}
  catch(err){if(err.kode!=='sesi')toast(API.pesan(err))}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('#sync');if(!b)return;const st=b.dataset.st;if(st==='fail'){SY.fail=0;syncFlush()}else if(st==='ok'&&!SY.dirty&&!SY.busy)muatUlang()});
document.addEventListener('visibilitychange',()=>{if(!S.auth)return;
  if(document.hidden){if(SY.dirty||SY.t)syncFlush(true)}
  else if(Date.now()-SY.loadedAt>3*60000&&!SY.dirty&&!SY.busy&&!S.mx&&!S.drill&&!Object.values(S.imp||{}).some(p=>p&&typeof p==='object'&&p.v))muatUlang(true)});
window.addEventListener('beforeunload',ev=>{if(SY.dirty||SY.busy){ev.preventDefault();ev.returnValue=''}});

const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=1)=>(n===null||n===undefined||isNaN(n))?'-':Number(n).toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=(r,d=1)=>r===null||r===undefined?'-':fmt(r*100,d)+'%';
// Lapisan data: semua tampilan hanya menerima data yang boleh dibaca akun aktif (di sistem nyata: difilter di server)
const allRaw=()=>S.view==='kosong'?[]:visibleEmps(S.acct,S.emps);
const allData=()=>allRaw().filter(e=>aktifDi(e,S.mi));
const data=()=>kpiEmps(allData());
const deptName=id=>{const d=S.depts.find(x=>x.id===id);return d?d.nama:''};
const kcpEmps=()=>data().filter(e=>e.kcp===S.kcp);
const empById=id=>visibleEmps(S.acct,S.emps).find(e=>e.id===id);
let toastT;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),3600)}
const MO=()=>monthName(S.mi);
const HERO_SRC='data:image/jpeg;base64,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';
const ICONS={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',book:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>',shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/>',check:'<path d="M5 12l5 5 9-10"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',chev:'<path d="M6 9l6 6 6-6"/>',pct:'<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'};
const ico=n=>'<span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24">'+(ICONS[n]||'')+'</svg></span>';
const ROUTES=[['beranda','Beranda'],['operasional','Dashboard Operasional'],['manajemen','Dashboard Manajemen'],['holding','Dashboard Holding'],['form','Input KPI'],['validasi','Validasi KPI'],['impor','Impor dari Excel'],['karyawan','Master karyawan'],['perpustakaan','Kamus KPI'],['akses','Hak akses dan skema data'],['pin','Kelola PIN']];
function routeFromHash(){const h=(location.hash||'').slice(1);return ROUTES.some(r=>r[0]===h)?h:'beranda'}
function chipStatus(e){const st=empStatus(e);
  if(st==='belum')return '<span class="chip neu">Belum disusun</span>';
  if(st==='siap')return '<span class="chip ok">Siap</span>'+propChip(e);
  return '<span class="chip warn">Draft</span>'+propChip(e)}
function bobotChip(e){if(!e.items.length)return '<span class="muted">-</span>';const b=sumB(e);
  return Math.round(b*100)===10000?'<span class="chip ok">'+fmt(b,0)+'%</span>':'<span class="chip bad">'+fmt(b,0)+'%, harus 100%</span>'}
function reason(e,mi){const s=score(e,mi);
  if(s.state==='nokpi')return 'Belum disusun';
  if(s.state==='draft')return 'Masih Draft';
  if(s.state==='bobot')return 'Bobot '+fmt(sumB(e),0)+'%, harus 100%';
  if(s.state==='partial')return 'Aktual '+s.filled+' dari '+s.total+' terisi';
  return 'Lengkap'}
function scoreCell(e,mi){const s=score(e,mi);
  if(s.state==='ok')return '<span class="num">'+fmt(s.value,1)+'%</span>';
  return '<span class="muted">'+esc(reason(e,mi))+'</span>'}
const drillBtn=(id,label,cls)=>'<button class="'+(cls||'btn sm')+'" data-drill="'+esc(id)+'">'+esc(label)+'</button>';

// ---------- states ----------
function stateLoading(){return '<div class="card" aria-busy="true"><p class="sr">Memuat data</p><div class="skel" style="height:24px;width:40%"></div><div class="grid g4" style="margin-top:16px"><div class="skel" style="height:90px"></div><div class="skel" style="height:90px"></div><div class="skel" style="height:90px"></div><div class="skel" style="height:90px"></div></div><div class="skel" style="height:220px;margin-top:16px"></div></div>'}
function stateError(){return '<div class="card"><div class="callout bad" role="alert"><h3>Data tidak dapat dimuat</h3><p>Koneksi ke server gagal. Perubahan yang sudah tersimpan tetap aman.</p></div><p style="margin-top:12px"><button class="btn pri" data-action="retry">Coba lagi</button></p></div>'}
function stateEmpty(what){return '<div class="card state"><h2>Belum ada data</h2><p class="muted" style="max-width:52ch">'+esc(what)+'</p><div class="inline"><button class="btn pri" data-action="reload-data">Muat ulang data</button></div></div>'}

// ---------- charts ----------
function nudge(ys,gap){const idx=ys.map((y,i)=>i).sort((a,b)=>ys[a]-ys[b]);let last=-1e9;const out=ys.slice();idx.forEach(i=>{if(out[i]<last+gap)out[i]=last+gap;last=out[i]});return out}
function lineChart(series,label){
  const vals=series.flatMap(s=>s.pts.filter(v=>v!==null));
  if(!vals.length)return '<p class="muted">Belum ada nilai akhir lengkap untuk digambar.</p>';
  const W=640,H=260,m={l:44,r:100,t:12,b:28};
  let lo=Math.floor((Math.min(...vals)-2)/10)*10,hi=Math.ceil((Math.max(...vals)+2)/10)*10;if(hi<=lo)hi=lo+10;
  const x=i=>m.l+i*(W-m.l-m.r)/(MONTHS.length-1), y=v=>m.t+(hi-v)*(H-m.t-m.b)/(hi-lo);
  let g='';for(let t=lo;t<=hi;t+=10)g+='<line x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+y(t)+'" y2="'+y(t)+'" stroke="var(--grid)"/><text x="'+(m.l-6)+'" y="'+(y(t)+4)+'" text-anchor="end">'+t+'%</text>';
  MONTHS.forEach((mo,i)=>{g+='<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+mo+'</text>'});
  const ends=[];let body='';
  series.forEach(s=>{
    let d='',pen=false;
    s.pts.forEach((v,i)=>{if(v===null){pen=false;return}d+=(pen?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)+' ';pen=true});
    body+='<path d="'+d+'" fill="none" stroke="'+s.color+'" stroke-width="'+(s.thick?3:2)+'"'+(s.dash?' stroke-dasharray="5 4"':'')+'/>';
    s.pts.forEach((v,i)=>{if(v!==null&&!s.dash)body+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3" fill="'+s.color+'"/>'});
    let li=-1;s.pts.forEach((v,i)=>{if(v!==null)li=i});
    if(li>=0)ends.push({name:s.name,y:y(s.pts[li]),x:x(li)});
  });
  const ny=nudge(ends.map(e=>e.y),12);
  ends.forEach((e,k)=>{body+='<text x="'+(e.x+8)+'" y="'+(ny[k]+4)+'" style="font-weight:600">'+esc(e.name)+'</text>'});
  const tbl='<details><summary>Lihat angka grafik</summary><div class="tw"><table><thead><tr><th>Seri</th>'+MONTHS.map(mo=>'<th class="r">'+mo+'</th>').join('')+'</tr></thead><tbody>'+series.map(s=>'<tr><td>'+esc(s.name)+'</td>'+s.pts.map(v=>'<td class="r num">'+(v===null?'-':fmt(v,1)+'%')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>';
  return '<div class="chartbox"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(label)+'">'+g+body+'</svg></div>'+tbl;
}
// Bubble: titik = {id,label,x,y,r (nilai ukuran),drill,desc}
function bubbleChart(pts,xLab,yLab,label){
  pts=pts.filter(p=>p.x!==null&&p.y!==null);
  if(!pts.length)return '<p class="muted">Belum ada titik yang bisa digambar karena nilai akhir belum lengkap.</p>';
  const W=640,H=300,m={l:52,r:20,t:16,b:44};
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  let x0=Math.max(0,Math.floor((Math.min(...xs)-5)/10)*10),x1=Math.ceil((Math.max(...xs)+5)/10)*10;if(x1<=x0)x1=x0+10;
  let y0=Math.floor((Math.min(...ys)-3)/5)*5,y1=Math.ceil((Math.max(...ys)+3)/5)*5;if(y1<=y0)y1=y0+5;
  const X=v=>m.l+(v-x0)*(W-m.l-m.r)/(x1-x0),Y=v=>m.t+(y1-v)*(H-m.t-m.b)/(y1-y0);
  const rmax=Math.max(...pts.map(p=>p.r)),R=v=>10+18*Math.sqrt(v/rmax);
  let g='';
  for(let t=y0;t<=y1;t+=5)g+='<line x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+Y(t)+'" y2="'+Y(t)+'" stroke="var(--grid)"/><text x="'+(m.l-6)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+t+'%</text>';
  for(let t=x0;t<=x1;t+=10)g+='<line y1="'+m.t+'" y2="'+(H-m.b)+'" x1="'+X(t)+'" x2="'+X(t)+'" stroke="var(--grid)"/><text x="'+X(t)+'" y="'+(H-m.b+16)+'" text-anchor="middle">'+t+'%</text>';
  g+='<text x="'+((m.l+W-m.r)/2)+'" y="'+(H-6)+'" text-anchor="middle" style="font-weight:600">'+esc(xLab)+'</text><text transform="rotate(-90)" x="'+(-(m.t+H-m.b)/2)+'" y="12" text-anchor="middle" style="font-weight:600">'+esc(yLab)+'</text>';
  if(y0<100&&y1>100)g+='<line x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+Y(100)+'" y2="'+Y(100)+'" stroke="var(--text)" stroke-dasharray="4 3"/>';
  let b='';
  const placed=[];
  pts.forEach(p=>{let cx=X(p.x);const cy=Y(p.y),r=R(p.r);
    placed.forEach(q=>{if(Math.hypot(cx-q.cx,cy-q.cy)<(r+q.r)*0.9)cx=Math.min(W-m.r-r,q.cx+r+q.r+2)});placed.push({cx,cy,r});
    b+='<g data-drill="'+esc(p.drill)+'" role="button" tabindex="0" aria-label="'+esc(p.label+': '+p.desc+'. Buka rincian')+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="var(--accent)" fill-opacity=".22" stroke="var(--accent)" stroke-width="2"/><text x="'+cx+'" y="'+(cy-r-6<m.t+10?cy+r+14:cy-r-6)+'" text-anchor="middle" style="font-weight:600">'+esc(p.label)+'</text></g>'});
  const tbl='<details><summary>Lihat angka bubble</summary><div class="tw"><table><thead><tr><th>Titik</th><th class="r">'+esc(xLab)+'</th><th class="r">'+esc(yLab)+'</th><th class="r">Karyawan</th></tr></thead><tbody>'+pts.map(p=>'<tr><td>'+esc(p.label)+'</td><td class="r num">'+fmt(p.x,0)+'%</td><td class="r num">'+fmt(p.y,1)+'%</td><td class="r num">'+p.r+'</td></tr>').join('')+'</tbody></table></div></details>';
  return '<div class="chartbox"><svg viewBox="0 0 '+W+' '+H+'" role="group" aria-label="'+esc(label)+'">'+g+b+'</svg></div><p class="unit">Ukuran bubble = jumlah karyawan. Garis putus-putus = nilai akhir 100%. Bubble yang nilainya sama digeser sedikit ke kanan agar tidak bertumpuk. Klik bubble untuk rincian.</p>'+tbl;
}
function barRow(label,v,sub,drill){
  const w=v===null?0:Math.min(v,120)/120*100;
  return '<button class="bar" data-drill="'+esc(drill)+'" aria-label="'+esc(label+', '+(v===null?'belum ada nilai':fmt(v,1)+'%')+'. Buka rincian')+'"><span>'+esc(label)+'</span><div class="track"><div class="fill" style="width:'+w+'%"></div><div class="mark" style="left:'+(100/120*100)+'%"></div></div><span class="num" style="text-align:right">'+(v===null?'-':fmt(v,1)+'%')+'</span></button>'+(sub?'<p class="muted" style="font-size:12px;margin:-2px 0 4px 8px">'+esc(sub)+'</p>':'');
}
function tile(l,v,s,drill,icon){
  const inner=(icon?'<span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" style="stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round">'+(ICONS[icon]||'')+'</svg></span>':'')+'<span class="l">'+esc(l)+'</span><span class="v">'+v+'</span><span class="s">'+esc(s||'')+'</span>';
  return drill?'<button class="tile" data-drill="'+esc(drill)+'" aria-label="'+esc(l+': '+String(v).replace(/<[^>]+>/g,'')+'. '+(s||'')+'. Buka rincian')+'">'+inner+'<span class="more">Lihat rincian &gt;</span></button>':'<div class="tile">'+inner+'</div>';
}
function insightCard(items){
  if(!items.length)return '';
  return '<div class="card"><h2>Ringkasan utama</h2><p class="hint">Temuan otomatis dari data bulan '+esc(MO())+'. Klik "Lihat rincian" untuk melihat siapa dan apa yang terlibat.</p><div class="insights">'
   +items.map((it,i)=>'<div class="ins"><span class="n" aria-hidden="true">'+(i+1)+'</span><div><div class="t">'+esc(it.t)+'</div><div class="a">Tindakan disarankan: '+esc(it.a)+'</div></div>'+drillBtn(it.d,'Lihat rincian')+'</div>').join('')+'</div></div>';
}
function monthSeries(list){return MONTHS.map((m,i)=>stats(list,i).avgScore)}
function belowList(list,mi){const o=[];list.forEach(e=>{if(e.siap)e.items.forEach((i,ix)=>{const r=itRatio(i,mi);if(r!==null&&r<1)o.push({e,i,ix,r})})});return o.sort((a,b)=>a.r-b.r)}
function topKpi(list,upto){
  const agg={};list.forEach(e=>{if(e.siap)e.items.forEach(i=>{for(let m=0;m<=upto;m++){const r=itRatio(i,m);if(r===null)continue;const a=agg[i.nama]||(agg[i.nama]={nama:i.nama,tipe:i.tipe,n:0,b:0,emp:new Set()});a.n++;if(r<1){a.b++;a.emp.add(e.id)}}})});
  return Object.values(agg).map(a=>({...a,p:a.b/a.n})).sort((a,b)=>b.p-a.p||b.n-a.n);
}

// ---------- views ----------
function viewOps(){
  const L=kcpEmps(); if(!L.length)return stateEmpty('Belum ada karyawan untuk '+S.kcp+'. Data belum tersedia. Muat ulang atau hubungi HR Holding.');
  const st=stats(L,S.mi),mo=MO();
  const need=L.filter(e=>score(e,S.mi).state!=='ok');
  const bobotBad=L.filter(e=>e.items.length&&Math.round(sumB(e)*100)!==10000).length;
  const belum=L.filter(e=>!e.items.length).length;
  const missing=st.siapItems-st.filled;
  const below=belowList(L,S.mi),tk=topKpi(L,S.mi)[0];
  const tiles='<div class="grid g4">'
   +tile('KPI siap',fmt(st.siap,0)+' dari '+st.n,'karyawan '+S.kcp+' berstatus Siap','ops-siap','check')
   +tile('Perlu tindakan',fmt(need.length,0),belum+' belum disusun, '+bobotBad+' bobot bukan 100%, '+(need.length-belum-bobotBad)+' lainnya','ops-need','alert')
   +tile('Realisasi '+MONTHS[S.mi],st.siapItems?fmt(st.filled/st.siapItems*100,0)+'%':'-',st.filled+' dari '+st.siapItems+' KPI siap terisi','ops-real','clock')+'</div>';
  const ins=[];
  if(need.length)ins.push({t:need.length+' dari '+st.n+' karyawan '+S.kcp+' belum punya nilai akhir '+mo+'. Penyebab: '+belum+' belum menyusun KPI, '+bobotBad+' berbobot bukan 100%, sisanya Draft atau aktual belum lengkap.',a:'Selesaikan penyusunan KPI yang masih Draft, lalu minta pemilik KPI mengisi Aktual beserta dokumen pendukung.',d:'ops-need'});
  else ins.push({t:'Semua karyawan '+S.kcp+' sudah punya nilai akhir untuk '+mo+'.',a:'Lanjutkan ke meeting progres bulanan dan bahas KPI yang di bawah target.',d:'ops-siap'});
  if(missing>0)ins.push({t:missing+' KPI milik karyawan berstatus Siap belum terisi aktualnya pada '+mo+'.',a:'Ingatkan pemilik KPI melengkapi Aktual. Data harus didukung dokumen ("speak by data").',d:'ops-real'});
  if(below.length)ins.push({t:below.length+' KPI di bawah target pada '+mo+(tk&&tk.b?'. Paling sering di bawah target sejak Jul: '+tk.nama+' ('+tk.b+' dari '+tk.n+' pengukuran).':'.'),a:'Atasan melakukan coaching dan konseling, lalu isi Form Tindakan Perbaikan dan Pencegahan untuk KPI yang berulang.',d:tk?'kpi|'+tk.nama:'ops-below'});
  return tiles+insightCard(ins)
   +'<div class="card"><h2>Daftar kerja pengisian '+S.kcp+'</h2><p class="hint">'+esc(mo)+' &middot; Di-KPI-kan <b>'+L.length+' dari '+allData().filter(e=>e.kcp===S.kcp).length+'</b> per '+tglLap()+' &middot; <a href="#karyawan">Atur Wajib KPI</a> &middot; <a href="#impor">Impor Excel</a></p><div class="filters" role="group" aria-label="Filter karyawan" id="ops-filters"></div><div id="ops-table"></div>'
   +(below.length?'<p style="margin-top:12px">'+drillBtn('ops-below','Lihat '+below.length+' KPI di bawah target')+'</p>':'')+'</div>';
}
function opsFilterList(){
  const L=kcpEmps();let r=L;
  if(S.filter==='tindakan')r=L.filter(e=>score(e,S.mi).state!=='ok');
  if(S.filter==='siap')r=L.filter(e=>e.siap);
  if(S.q.trim()){const q=S.q.trim().toLowerCase();r=r.filter(e=>(e.nama+' '+e.jabatan).toLowerCase().includes(q))}
  return r;
}
function renderOpsTable(){
  const L=kcpEmps(),r0=opsFilterList(),host=$('ops-table');if(!host)return;const OP=15,opages=Math.max(1,Math.ceil(r0.length/OP));if(!(S.opage>=0))S.opage=0;if(S.opage>=opages)S.opage=opages-1;const r=r0.slice(S.opage*OP,S.opage*OP+OP);
  const cnt={semua:L.length,tindakan:L.filter(e=>score(e,S.mi).state!=='ok').length,siap:L.filter(e=>e.siap).length};
  $('ops-filters').innerHTML=[['semua','Semua'],['tindakan','Perlu tindakan'],['siap','Siap']].map(f=>'<button class="fbtn" data-action="filter" data-f="'+f[0]+'" aria-pressed="'+(S.filter===f[0])+'">'+f[1]+' ('+cnt[f[0]]+')</button>').join('')
    +'<span class="field grow" style="margin-left:auto;flex:0 1 260px"><label for="ops-q">Cari nama atau jabatan</label><input type="search" id="ops-q" value="'+esc(S.q)+'" autocomplete="off"></span>';
  host.innerHTML=r0.length?'<div class="tw"><table><caption class="sr">Status pengisian KPI karyawan</caption><thead><tr><th>Karyawan</th><th>Jabatan</th><th>Status KPI</th><th>Total bobot</th><th class="r">KPI</th><th>Nilai akhir '+MONTHS[S.mi]+'</th><th>Aksi</th></tr></thead><tbody>'
   +r.map(e=>'<tr><td><button class="link" data-drill="emp|'+e.id+'">'+esc(e.nama)+'</button></td><td>'+esc(e.jabatan)+(e.kcp==='RSP'&&e.dept?'<br><span class="unit">'+esc(deptName(e.dept))+'</span>':'')+'</td><td>'+chipStatus(e)+'</td><td>'+bobotChip(e)+'</td><td class="r num">'+e.items.length+'</td><td>'+scoreCell(e,S.mi)+'</td><td><button class="btn sm" data-action="open" data-id="'+e.id+'">Buka form</button></td></tr>').join('')+'</tbody></table></div>'+(opages>1?'<div class="inline" style="margin-top:10px;justify-content:flex-end"><span class="unit" style="margin-right:auto">'+r0.length+' karyawan</span><button class="btn sm" data-action="ops-page" data-d="-1"'+(S.opage<=0?' disabled':'')+'>Sebelumnya</button><span class="unit">Halaman '+(S.opage+1)+' dari '+opages+'</span><button class="btn sm" data-action="ops-page" data-d="1"'+(S.opage>=opages-1?' disabled':'')+'>Berikutnya</button></div>':'')
   :'<div class="state"><p class="muted">Tidak ada karyawan yang cocok dengan filter ini.</p><button class="btn" data-action="reset-filter">Hapus filter</button></div>';
}

function viewMgmt(){
  const L=kcpEmps(); if(!L.length)return stateEmpty('Belum ada karyawan untuk '+S.kcp+'.');
  const st=stats(L,S.mi),mo=MO();
  const prev=S.mi>0?stats(L,S.mi-1).avgScore:null;
  const delta=(st.avgScore!==null&&prev!==null)?st.avgScore-prev:null;
  const belowPct=st.filled?st.below/st.filled*100:null;
  const tiles='<div class="grid g4">'
   +tile('Rata-rata nilai akhir',st.avgScore===null?'-':fmt(st.avgScore,1)+'%','dari '+st.scores.length+' dari '+st.n+' karyawan bernilai lengkap, '+MONTHS[S.mi],'mg-score','chart')
   +tile('Perubahan dari bulan lalu',delta===null?'-':(delta>=0?'+':'-')+fmt(Math.abs(delta),1)+' poin',S.mi>0?'dibanding '+MONTHS[S.mi-1]:'belum ada bulan pembanding','mg-trend','pct')
   +tile('KPI di bawah target',belowPct===null?'-':fmt(belowPct,0)+'%',st.below+' dari '+st.filled+' KPI terukur','mg-below','alert')+'</div>';
  const rump=RUMPUN.map(r=>{const l=L.filter(e=>e.rumpun===r);const s=stats(l,S.mi);return {r,n:l.length,v:s.avgScore,k:s.scores.length,b:s.filled?s.below/s.filled*100:null}}).filter(x=>x.n>0);
  const withV=rump.filter(x=>x.v!==null).sort((a,b)=>a.v-b.v);
  const tk=topKpi(L,S.mi)[0],sb=scoreBreakdown(L,S.mi);
  const ins=[];
  if(st.avgScore!==null)ins.push({t:'Rata-rata nilai akhir '+S.kcp+' '+fmt(st.avgScore,1)+'%'+(delta!==null?', '+(delta>=0?'naik ':'turun ')+fmt(Math.abs(delta),1)+' poin dari '+MONTHS[S.mi-1]:'')+'.',a:sb.rows.length?'Bahas KPI dengan selisih terbesar dari bobot penuh ('+sb.rows[0].nama+') di meeting progres bulanan.':'Lengkapi realisasi dulu agar komponen nilai bisa dibaca.',d:'mg-score'});
  else ins.push({t:'Belum ada karyawan '+S.kcp+' dengan nilai akhir lengkap pada '+mo+'.',a:'Minta HR KCP melengkapi Aktual semua KPI.',d:'mg-complete'});
  if(withV.length>1)ins.push({t:'Rumpun '+withV[0].r+' paling rendah ('+fmt(withV[0].v,1)+'%), '+fmt(withV[withV.length-1].v-withV[0].v,1)+' poin di bawah rumpun tertinggi ('+withV[withV.length-1].r+').',a:'Cek akar masalah di rumpun tersebut: target terlalu agresif, hambatan proses, atau kebutuhan pendampingan.',d:'rump|'+withV[0].r});
  if(tk&&tk.b)ins.push({t:tk.nama+' paling sering di bawah target: '+tk.b+' dari '+tk.n+' pengukuran sejak Jul, menyentuh '+tk.emp.size+' karyawan.',a:'Lakukan coaching dan isi Form Tindakan Perbaikan dan Pencegahan, lalu tinjau kewajaran target.',d:'kpi|'+tk.nama});
  const trend=lineChart([{name:S.kcp,color:'var(--accent)',thick:true,pts:monthSeries(L)}],'Tren rata-rata nilai akhir '+S.kcp);
  const bub=bubbleChart(rump.map(x=>({label:x.r,full:x.r,x:x.b,y:x.v,r:x.n,drill:'rump|'+x.r,desc:x.r+', nilai '+fmt(x.v,1)+'%, KPI di bawah target '+fmt(x.b,0)+'%'})),'KPI di bawah target (%)','Rata-rata nilai akhir (%)','Bubble rumpun '+S.kcp);
  const freq=topKpi(L,S.mi).slice(0,5);
  const ft=freq.length?'<div class="tw"><table><caption class="sr">KPI yang sering di bawah target</caption><thead><tr><th>KPI</th><th class="r">Pengukuran di bawah target</th><th class="r">Karyawan terdampak</th></tr></thead><tbody>'+freq.map(a=>'<tr class="rowclick" tabindex="0" data-drill="kpi|'+esc(a.nama)+'" aria-label="'+esc(a.nama+'. Buka rincian')+'"><td>'+esc(a.nama)+' <span class="unit">'+a.tipe+'</span></td><td class="r"><span class="num">'+fmt(a.p*100,0)+'%</span> <span class="unit">('+a.b+' dari '+a.n+')</span></td><td class="r num">'+a.emp.size+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Belum ada realisasi terukur.</p>';
  return tiles+insightCard(ins)
   +'<div class="grid g2"><div class="card"><h2>Tren nilai akhir bulanan</h2><p class="hint">Rata-rata nilai akhir karyawan yang realisasinya lengkap, '+monthName(0)+' sampai '+monthName(MONTHS.length-1)+'. Klik angka grafik untuk tabelnya.</p>'+trend+'</div>'
   +'<div class="card"><h2>Peta rumpun, '+esc(mo)+'</h2><p class="hint">Makin ke atas makin tinggi nilai akhir, makin ke kanan makin banyak KPI di bawah target.</p>'+bub+'</div></div>'
   +'<div class="card"><h2>KPI yang sering di bawah target</h2><p class="hint">Pengukuran Jul sampai '+MONTHS[S.mi]+' dengan capaian di bawah 100%. Lima teratas, klik baris untuk rincian.</p>'+ft+'</div>';
}

function viewHolding(){
  const D=data(); if(!D.length)return stateEmpty('Belum ada data karyawan dan KPI di lima KCP.');
  const rows=KCPS.map(k=>{const l=D.filter(e=>e.kcp===k);return {k,l,s:stats(l,S.mi),tot:allData().filter(e=>e.kcp===k).length}});
  const colors=['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--c5)'];
  const p=(a,b)=>b?fmt(a/b*100,0)+'%':'-';
  const cell=(k,m,txt)=>'<td class="r"><button class="link num" data-drill="kcp|'+k+'|'+m+'">'+txt+'</button></td>';
  const uniOk=r=>r.s.withItems>0&&r.s.structOK===r.s.withItems&&r.s.bobotOK===r.s.withItems;
  const cmp='<div class="tw"><table><caption class="sr">Perbandingan lima KCP</caption><thead><tr><th>KCP</th><th class="r">Di-KPI-kan</th><th class="r">KPI siap</th><th class="r">Realisasi terisi</th><th class="r">KPI di bawah target</th><th class="r">Rata-rata nilai akhir</th><th>Struktur seragam</th></tr></thead><tbody>'
   +rows.map(r=>'<tr><td><button class="link" data-drill="kcp|'+r.k+'|nilai"><strong>'+r.k+'</strong></button></td>'+cell(r.k,'emp',r.s.n+' dari '+r.tot)+cell(r.k,'siap',p(r.s.siap,r.s.n))+cell(r.k,'real',p(r.s.filled,r.s.siapItems))+cell(r.k,'below',p(r.s.below,r.s.filled))+cell(r.k,'nilai',r.s.avgScore===null?'-':fmt(r.s.avgScore,1)+'%')+'<td><button class="link" data-drill="kcp|'+r.k+'|bobot">'+(uniOk(r)?'<span class="chip ok">Seragam</span>':'<span class="chip warn">Perlu dirapikan</span>')+'</button></td></tr>').join('')+'</tbody></table></div>'
   +'<details class="help" style="margin:10px 0 0"><summary>'+ico('alert')+'Cara baca angka</summary><p class="muted" style="font-size:13px;margin-top:8px;max-width:70ch">Semua rasio atau per karyawan, bukan angka mentah. Di-KPI-kan = karyawan wajib KPI dari total karyawan; yang tidak wajib KPI dikeluarkan dari semua rasio. KPI siap = karyawan siap / seluruh karyawan. Realisasi terisi = KPI terisi / KPI karyawan siap. KPI di bawah target = KPI capaian di bawah 100% / KPI terukur. Struktur seragam = lima kolom wajib terisi dan total bobot 100%. Kalender penilaian belum ditetapkan, jadi ketepatan waktu belum diukur.</p></details>';
  const withReal=rows.filter(r=>r.s.siapItems).map(r=>({k:r.k,v:r.s.filled/r.s.siapItems})).sort((a,b)=>a.v-b.v);
  const notUni=rows.filter(r=>r.s.withItems&&!uniOk(r));
  const sc=rows.filter(r=>r.s.avgScore!==null).sort((a,b)=>a.s.avgScore-b.s.avgScore);
  const ins=[];
  if(withReal.length)ins.push({t:'Pengisian realisasi '+MONTHS[S.mi]+' terendah di '+withReal[0].k+' ('+fmt(withReal[0].v*100,0)+'%), tertinggi di '+withReal[withReal.length-1].k+' ('+fmt(withReal[withReal.length-1].v*100,0)+'%).',a:'Minta HR '+withReal[0].k+' menagih Aktual yang belum masuk sebelum batas kalender (tanggal belum ditetapkan HR Holding).',d:'kcp|'+withReal[0].k+'|real'});
  ins.push(notUni.length?{t:notUni.length+' KCP punya karyawan dengan struktur belum seragam: '+notUni.map(r=>r.k).join(', ')+'.',a:'Rapikan sebelum rekap, karena total bobot 100% wajib sama di semua KCP.',d:'kcp|'+notUni[0].k+'|bobot'}:{t:'Struktur template seragam di semua KCP yang sudah punya KPI.',a:'Pertahankan. Cek lagi setiap awal periode.',d:'kcp|'+rows[0].k+'|bobot'});
  if(sc.length>1)ins.push({t:'Rata-rata nilai akhir berkisar '+fmt(sc[0].s.avgScore,1)+'% ('+sc[0].k+') sampai '+fmt(sc[sc.length-1].s.avgScore,1)+'% ('+sc[sc.length-1].k+'), selisih '+fmt(sc[sc.length-1].s.avgScore-sc[0].s.avgScore,1)+' poin.',a:'Jangan simpulkan KCP mana lebih baik dari angka ini saja. Bahas di sesi kalibrasi dengan melihat kesulitan target tiap KCP.',d:'kcp|'+sc[0].k+'|nilai'});
  const trend=lineChart(rows.map((r,i)=>({name:r.k,color:colors[i],pts:monthSeries(r.l)})),'Tren rata-rata nilai akhir lima KCP');
  const bub=bubbleChart(rows.map(r=>({label:r.k,x:r.s.siapItems?r.s.filled/r.s.siapItems*100:null,y:r.s.avgScore,r:r.s.n,drill:'kcp|'+r.k+'|nilai',desc:'nilai '+fmt(r.s.avgScore,1)+'%, realisasi terisi '+(r.s.siapItems?fmt(r.s.filled/r.s.siapItems*100,0):'-')+'%'})),'Realisasi terisi (%)','Rata-rata nilai akhir (%)','Bubble lima KCP');
  const lg='<div class="legend">'+rows.map((r,i)=>'<span><i style="background:'+colors[i]+'"></i>'+r.k+'</span>').join('')+'</div>';
  return '<div class="callout warn"><strong>Catatan:</strong> target tiap KCP berbeda, jadi nilai akhir antar KCP belum tentu setara. Bahas di kalibrasi.</div>'
   +insightCard(ins)
   +'<div class="card"><h2>Perbandingan 5 KCP, '+esc(MO())+'</h2><p class="hint">Rasio dan per karyawan. Klik angka untuk rincian.</p>'+cmp+'</div>'
   +rspCardHtml()+'<div class="grid g2"><div class="card"><h2>Peta 5 KCP</h2><p class="hint">Hubungan kelengkapan realisasi dengan nilai akhir.</p>'+bub+'</div><div class="card"><h2>Tren rata-rata nilai akhir</h2><p class="hint">Karyawan dengan realisasi lengkap.</p>'+trend+lg+'</div></div>';
}

// ---------- drill-down panel ----------
function empRows(items,extraHead,extraFn){
  if(!items.length)return '<p class="muted">Tidak ada data pada kategori ini.</p>';
  return '<div class="tw"><table><thead><tr><th>Karyawan</th><th>'+esc(extraHead)+'</th><th>Aksi</th></tr></thead><tbody>'+items.map(e=>'<tr><td>'+esc(e.nama)+'<br><span class="unit">'+esc(e.jabatan)+(S.acct.peran==='holding'?', '+e.kcp:'')+'</span></td><td>'+extraFn(e)+'</td><td><button class="btn sm" data-action="open" data-id="'+e.id+'" data-mode="'+(e.siap?'real':'susun')+'">Buka form</button></td></tr>').join('')+'</tbody></table></div>';
}
function breakdownTable(sb){
  if(!sb.n)return '<p class="muted">Belum ada karyawan dengan nilai akhir lengkap, jadi komponen belum bisa dihitung.</p>';
  return '<p class="muted" style="font-size:13px;margin-bottom:8px">Dihitung dari '+sb.n+' karyawan bernilai lengkap. Kontribusi = rata-rata bobot x rasio per KPI. Jumlah kontribusi sama dengan rata-rata nilai akhir ('+fmt(sb.avg,1)+'%).</p><div class="tw"><table><thead><tr><th>KPI</th><th class="r">Bobot rata-rata</th><th class="r">Kontribusi</th><th class="r">Selisih dari bobot</th></tr></thead><tbody>'
   +sb.rows.map(r=>'<tr class="rowclick" tabindex="0" data-drill="kpi|'+esc(r.nama)+'"><td>'+esc(r.nama)+' <span class="unit">'+r.tipe+'</span></td><td class="r num">'+fmt(r.full,2)+'</td><td class="r num">'+fmt(r.contrib,2)+'</td><td class="r num"><span class="chip '+(r.gap>0.05?'bad':'ok')+'">'+(r.gap>0?'-':'+')+fmt(Math.abs(r.gap),2)+'</span></td></tr>').join('')+'</tbody></table></div>';
}
function belowTable(list,showKcp){
  if(!list.length)return '<p class="muted">Tidak ada KPI di bawah target pada bulan ini.</p>';
  return '<div class="tw"><table><thead><tr><th>KPI</th><th>Karyawan</th><th class="r">Capaian</th></tr></thead><tbody>'+list.map(b=>'<tr class="rowclick" tabindex="0" data-drill="eki|'+b.e.id+'|'+b.ix+'"><td>'+esc(b.i.nama)+'<br><span class="unit">target '+fmt(b.i.target,1)+', aktual '+fmt(b.i.akt[S.mi],1)+' '+esc(b.i.satuan)+'</span></td><td>'+esc(b.e.nama)+(showKcp?'<br><span class="unit">'+b.e.kcp+'</span>':'')+'</td><td class="r"><span class="chip bad">'+pct(b.r)+'</span></td></tr>').join('')+'</tbody></table></div>';
}
function drillPanel(id){
  if(id.startsWith('kam|'))return kamusDetail(id.slice(4));
  if(id.startsWith('val|'))return valDetail(id.slice(4));
  const [t,a,b]=id.split('|'),L=kcpEmps(),mi=S.mi,mo=MO();
  const P=(o)=>o;
  if(t.startsWith('sc-')){
    const SL=data(),st=stats(SL,mi);
    if(t==='sc-siap')return P({title:'KPI siap: '+SL.filter(e=>e.siap).length+' dari '+SL.length,arti:'Karyawan berstatus Siap sudah punya KPI lengkap dengan total bobot 100%. Berikut yang belum Siap di wilayah akses Anda.',tindak:'Selesaikan penyusunan bersama atasan langsung, lalu tandai Siap.',body:empRows(SL.filter(e=>!e.siap),'Masalah',e=>esc(reason(e,mi)))});
    if(t==='sc-need'){const n=SL.filter(e=>score(e,mi).state!=='ok');return P({title:'Perlu tindakan: '+n.length+' karyawan',arti:'Karyawan yang belum punya nilai akhir untuk '+mo+', beserta penyebabnya.',tindak:'Urutkan: selesaikan penyusunan, perbaiki bobot ke 100%, lalu lengkapi Aktual.',body:empRows(n,'Penyebab',e=>esc(reason(e,mi)))})}
    if(t==='sc-real')return P({title:'Realisasi '+MONTHS[mi]+': '+st.filled+' dari '+st.siapItems+' KPI',arti:'KPI milik karyawan berstatus Siap yang aktualnya sudah terisi. Berikut karyawan yang belum lengkap.',tindak:'Ingatkan pemilik KPI mengisi Aktual dengan dokumen pendukung.',body:empRows(SL.filter(e=>e.siap&&score(e,mi).state==='partial'),'Terisi',e=>esc(reason(e,mi)))});
    if(S.acct.peran==='holding')return drillPanel('mg-all');
    return drillPanel('mg-score');
  }
  if(t==='mg-trend'){return P({title:'Tren rata-rata nilai akhir '+S.kcp,arti:'Rata-rata nilai akhir per bulan dari karyawan yang realisasinya lengkap. Jumlah karyawan bisa berbeda tiap bulan, jadi bandingkan dengan hati-hati.',tindak:'Jika turun dua bulan berturut-turut, telusuri KPI penyebabnya di komponen nilai (usulan, belum menjadi aturan).',body:'<div class="tw"><table><thead><tr><th>Bulan</th><th class="r">Rata-rata</th><th class="r">Bernilai lengkap</th></tr></thead><tbody>'+MONTHS.map((m,i)=>{const s=stats(L,i);return '<tr><td>'+m+' '+YEAR+'</td><td class="r num">'+(s.avgScore===null?'-':fmt(s.avgScore,1)+'%')+'</td><td class="r num">'+s.scores.length+' dari '+s.n+'</td></tr>'}).join('')+'</tbody></table></div>'})}
  if(t==='ops-emp'){return P({title:'Karyawan '+S.kcp,arti:'Seluruh karyawan '+S.kcp+' lengkap dengan status KPI dan alasannya.',tindak:'Mulai dari yang berstatus Belum disusun atau Draft.',body:empRows(L,'Status',e=>chipStatus(e)+' <span class="unit">'+esc(reason(e,mi))+'</span>')})}
  if(t==='ops-siap'){const n=L.filter(e=>!e.siap);return P({title:'KPI siap: '+L.filter(e=>e.siap).length+' dari '+L.length,arti:'Karyawan berstatus Siap sudah punya KPI lengkap dengan total bobot 100% dan bisa diisi realisasinya. Berikut yang belum Siap.',tindak:'Selesaikan penyusunan bersama atasan langsung, lalu tandai Siap.',body:empRows(n,'Masalah',e=>esc(reason(e,mi)))})}
  if(t==='ops-need'){const n=L.filter(e=>score(e,mi).state!=='ok');return P({title:'Perlu tindakan: '+n.length+' karyawan',arti:'Karyawan yang belum punya nilai akhir untuk '+mo+', beserta penyebabnya.',tindak:'Urutkan: selesaikan penyusunan, perbaiki bobot ke 100%, lalu lengkapi Aktual.',body:empRows(n,'Penyebab',e=>esc(reason(e,mi)))})}
  if(t==='ops-real'){const n=L.filter(e=>e.siap&&score(e,mi).state==='partial');const st=stats(L,mi);return P({title:'Realisasi '+MONTHS[mi]+': '+st.filled+' dari '+st.siapItems+' KPI',arti:'KPI milik karyawan berstatus Siap yang aktualnya sudah terisi. Berikut karyawan yang belum lengkap.',tindak:'Ingatkan pemilik KPI mengisi Aktual dengan dokumen pendukung.',body:empRows(n,'Terisi',e=>esc(reason(e,mi)))})}
  if(t==='ops-below'||t==='mg-below'){const bl=belowList(L,mi),st=stats(L,mi);return P({title:'KPI di bawah target, '+mo,arti:'KPI dengan capaian di bawah 100% setelah rumus MAX A/P atau MIN P/A. '+bl.length+' dari '+st.filled+' KPI terukur.',tindak:'Atasan menggelar coaching dan konseling. Untuk yang berulang, isi Form Tindakan Perbaikan dan Pencegahan.',body:belowTable(bl,false)})}
  if(t==='mg-score'){const sb=scoreBreakdown(L,mi);return P({title:'Komponen nilai akhir '+S.kcp,arti:'Nilai akhir rata-rata dipecah per KPI. Selisih dari bobot menunjukkan KPI mana yang paling menarik nilai turun.',tindak:'Bahas KPI dengan selisih terbesar di meeting progres bulanan, bukan nilai akhirnya saja.',body:breakdownTable(sb)})}
  if(t==='mg-complete'){const n=L.filter(e=>score(e,mi).state!=='ok');return P({title:'Karyawan yang belum bernilai lengkap',arti:'Nilai akhir hanya dihitung bila KPI berstatus Siap, bobot 100%, dan semua Aktual terisi, agar rata-rata tidak menyesatkan.',tindak:'Minta HR KCP melengkapi. Jangan menilai karyawan dari data yang belum lengkap.',body:empRows(n,'Penyebab',e=>esc(reason(e,mi)))})}
  if(t==='mg-all'){const rows=KCPS.map(k=>({k,s:stats(data().filter(e=>e.kcp===k),mi)}));return P({title:'Rata-rata nilai akhir 5 KCP',arti:'Pembanding untuk '+S.kcp+'. Bukan target, karena KPI tiap KCP berbeda.',tindak:'Pakai untuk memulai diskusi kalibrasi, bukan untuk peringkat.',body:'<div class="tw"><table><thead><tr><th>KCP</th><th class="r">Rata-rata</th><th class="r">Bernilai lengkap</th></tr></thead><tbody>'+rows.map(r=>'<tr class="rowclick" tabindex="0" data-drill="kcp|'+r.k+'|nilai"><td><strong>'+r.k+'</strong></td><td class="r num">'+(r.s.avgScore===null?'-':fmt(r.s.avgScore,1)+'%')+'</td><td class="r num">'+r.s.scores.length+' dari '+r.s.n+'</td></tr>').join('')+'</tbody></table></div>'})}
  if(t==='kcp'){
    const k=a,m=b||'nilai',l=data().filter(e=>e.kcp===k),st=stats(l,mi);let body,arti,tindak,title='KCP '+k;
    if(m==='emp'||m==='kpi'){title+=': karyawan dan jumlah KPI';arti='Jumlah karyawan sebagai konteks pembanding. Per karyawan rata-rata '+(st.withItems?fmt(st.kpiTotal/st.withItems,1):'-')+' KPI.';tindak='Pastikan jumlah KPI per karyawan wajar dan sama polanya antar KCP.';body=empRows(l,'Jumlah KPI',e=>String(e.items.length))}
    else if(m==='siap'){title+=': yang belum Siap';arti='Karyawan yang KPI-nya belum berstatus Siap.';tindak='HR KCP mendampingi penyusunan sampai bobot 100% dan menandai Siap.';body=empRows(l.filter(e=>!e.siap),'Masalah',e=>esc(reason(e,mi)))}
    else if(m==='bobot'){title+=': kepatuhan struktur';arti='Struktur seragam: lima kolom wajib terisi dan total bobot 100%. Berikut karyawan yang belum memenuhi.';tindak='Rapikan bobot dan kolom wajib sebelum rekap bulanan.';body=empRows(l.filter(e=>e.items.length===0||Math.round(sumB(e)*100)!==10000||!e.items.every(i=>itemErrors(i).length===0)),'Masalah',e=>e.items.length?'Total bobot '+fmt(sumB(e),0)+'%':'Belum disusun')}
    else if(m==='real'){title+=': realisasi belum lengkap';arti='KPI karyawan Siap yang aktualnya belum terisi pada '+mo+'.';tindak='HR KCP menagih Aktual beserta dokumen pendukung.';body=empRows(l.filter(e=>e.siap&&score(e,mi).state==='partial'),'Terisi',e=>esc(reason(e,mi)))}
    else if(m==='below'){title+=': KPI di bawah target';arti='KPI capaian di bawah 100% pada '+mo+'.';tindak='Minta kepala KCP meninjau KPI yang berulang dan kewajaran target.';body=belowTable(belowList(l,mi),false)}
    else{title+=': komponen nilai akhir';arti='Rata-rata nilai akhir '+k+' dipecah per KPI.';tindak='Bandingkan dengan KCP lain hanya setelah memahami perbedaan target.';body=breakdownTable(scoreBreakdown(l,mi))}
    body+='<p style="margin-top:12px"><button class="btn" data-action="go-mgmt" data-kcp="'+k+'">Buka dashboard Manajemen '+k+'</button></p>';
    return P({title,arti,tindak,body});
  }
  if(t==='rump'){
    const l=L.filter(e=>e.rumpun===a),sb=scoreBreakdown(l,mi),st=stats(l,mi);
    return P({title:'Rumpun '+a+', '+S.kcp,arti:'Rata-rata nilai akhir '+(st.avgScore===null?'belum tersedia':fmt(st.avgScore,1)+'%')+' dari '+st.scores.length+' dari '+l.length+' karyawan.',tindak:'Telusuri KPI dengan selisih terbesar, lalu cek hambatan proses dan kewajaran target.',body:breakdownTable(sb)+'<h3 style="margin:14px 0 6px">Karyawan</h3>'+empRows(l,'Nilai akhir',e=>scoreCell(e,mi))});
  }
  if(t==='kpi'){
    const l=data().filter(e=>e.kcp===S.kcp),h=kpiHistory(l,a,mi);
    const tot=h.reduce((s,x)=>s+x.h.filter(r=>r!==null).length,0),bel=h.reduce((s,x)=>s+x.h.filter(r=>r!==null&&r<1).length,0);
    return P({title:a,arti:'Riwayat capaian KPI ini di '+S.kcp+' per bulan. '+bel+' dari '+tot+' pengukuran di bawah 100%.',tindak:'Jika berulang di banyak karyawan, tinjau target atau proses. Jika hanya satu orang, lakukan coaching individu.',
      body:h.length?'<div class="tw"><table><thead><tr><th>Karyawan</th>'+MONTHS.slice(0,mi+1).map(m=>'<th class="r">'+m+'</th>').join('')+'</tr></thead><tbody>'+h.map(x=>'<tr><td>'+esc(x.e.nama)+'</td>'+x.h.map(r=>'<td class="r num">'+(r===null?'-':'<span class="chip '+(r<1?'bad':'ok')+'">'+fmt(r*100,0)+'%</span>')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="muted">Belum ada data.</p>'});
  }
  if(t==='eki'){
    const e=empById(a),i=e&&e.items[+b];if(!e||!i)return P({title:'Data tidak tersedia',arti:'Data ini sudah berubah atau berada di luar hak akses akun Anda.',tindak:'Tutup panel dan coba lagi.',body:''});
    return P({title:i.nama,arti:'Riwayat capaian '+e.nama+' ('+e.jabatan+'). Tipe '+i.tipe+', target '+fmt(i.target,1)+' '+i.satuan+', bobot '+fmt(i.bobot,0)+'%.',tindak:'Isi Form Tindakan Perbaikan dan Pencegahan jika di bawah target dua bulan berturut-turut (usulan, belum menjadi aturan).',
      body:'<div class="tw"><table><thead><tr><th>Bulan</th><th class="r">Aktual</th><th class="r">Capaian</th><th class="r">Nilai</th></tr></thead><tbody>'+MONTHS.slice(0,mi+1).map((m,x)=>{const r=itRatio(i,x);return '<tr><td>'+m+'</td><td class="r num">'+(i.akt[x]===undefined?'-':fmt(i.akt[x],1))+'</td><td class="r num">'+(r===null?'-':'<span class="chip '+(r<1?'bad':'ok')+'">'+pct(r)+'</span>')+'</td><td class="r num">'+(r===null?'-':fmt(i.bobot*r,2))+'</td></tr>'}).join('')+'</tbody></table></div><p style="margin-top:12px"><button class="btn" data-action="open" data-id="'+e.id+'" data-mode="real">Buka form realisasi</button></p>'});
  }
  if(t==='emp'){
    const e=empById(a);if(!e)return P({title:'Data tidak tersedia',arti:'Data ini sudah berubah atau berada di luar hak akses akun Anda.',tindak:'Tutup panel dan coba lagi.',body:''});
    const sc=score(e,mi);
    return P({title:e.nama,arti:e.jabatan+', KCP '+e.kcp+'. Nilai akhir '+mo+': '+(sc.state==='ok'?fmt(sc.value,1)+'%':reason(e,mi))+'.',tindak:sc.state==='ok'?'Bahas KPI dengan capaian terendah saat coaching bulanan.':'Lengkapi dulu: '+reason(e,mi)+'.',
      body:(e.items.length?'<div class="tw"><table><thead><tr><th>KPI</th><th class="r">Target</th><th class="r">Bobot</th><th class="r">Aktual</th><th class="r">Capaian</th></tr></thead><tbody>'+e.items.map(i=>{const r=itRatio(i,mi);return '<tr><td>'+esc(i.nama)+'<br><span class="unit">'+i.tipe+', '+esc(i.satuan)+'</span></td><td class="r num">'+fmt(i.target,1)+'</td><td class="r num">'+fmt(i.bobot,0)+'%</td><td class="r num">'+(i.akt[mi]===undefined?'-':fmt(i.akt[mi],1))+'</td><td class="r num">'+(r===null?'-':'<span class="chip '+(r<1?'bad':'ok')+'">'+pct(r)+'</span>')+'</td></tr>'}).join('')+'</tbody></table></div>':'<p class="muted">Belum ada KPI.</p>')+'<p style="margin-top:12px"><button class="btn pri" data-action="open" data-id="'+e.id+'" data-mode="'+(e.siap?'real':'susun')+'">Buka form</button></p>'});
  }
  return P({title:'Rincian',arti:'',tindak:'',body:'<p class="muted">Rincian tidak tersedia.</p>'});
}
function renderDrawer(){
  const h=$('drawer');
  if(!S.drill){h.hidden=true;h.innerHTML='';document.body.classList.remove('lock');return}
  const p=drillPanel(S.drill);
  h.hidden=false;document.body.classList.add('lock');
  h.innerHTML='<div class="scrim" data-action="close-drill"></div><aside class="panel" role="dialog" aria-modal="true" aria-labelledby="dr-t" tabindex="-1"><div class="ph"><div><h2 id="dr-t">'+esc(p.title)+'</h2><p class="unit">'+(S.drill.startsWith('kam|')?'Kamus KPI, siap pakai':S.drill.startsWith('val|')?'Validasi perubahan KPI':esc(MO())+(S.route==='holding'?', 5 KCP':'')+'')+'</p></div><div class="inline">'+(S.stack.length?'<button class="btn sm" data-action="drill-back">Kembali</button>':'')+'<button class="btn sm" data-action="close-drill" id="dr-close">Tutup</button></div></div>'
   +(p.arti?'<div class="box"><b>Artinya</b>'+esc(p.arti)+'</div>':'')+(p.tindak?'<div class="box"><b>Tindakan disarankan</b>'+esc(p.tindak)+'</div>':'')+'<div>'+p.body+'</div></aside>';
  const panel=h.querySelector('.panel');panel.focus();
}
function openDrill(id,opener){
  if(S.drill)S.stack.push(S.drill);else{S.stack=[];S.opener=opener||null}
  S.drill=id;renderDrawer();
}
function closeDrill(){const op=S.opener;S.drill=null;S.stack=[];renderDrawer();if(op&&document.contains(op))op.focus();S.opener=null}

// ---------- Kamus KPI: KPI standar siap pakai, disusun dari file KPI lama dan dikelompokkan per posisi ----------

let KAMUS_PRD=[]; // dimuat dari server
let KAMUS_SUP=[]; // dimuat dari server



function kamusRows(){
  const b=LIB.filter(l=>l.bawaan).map((l,i)=>({k:'SLS-'+String(i+1).padStart(3,'0'),n:l.nama,v:[],dv:'Sales',lv:'KPI bawaan',d:l.definisi,r:l.rumus,t:l.tipe,s:l.satuan,sd:l.sumber,f:l.frek,p:['Semua posisi Sales'],ds:['Sales','Sales Counter','Sales Supervisor'],lvl:['Staff/Officer','Supervisor'],tg:'Diisi KCP',bb:'100%',src:[['Keputusan HR Holding','KPI bawaan Sales']],rp:'Sales',lib:l.id}));
  return b.concat(KAMUS_PRD.map(x=>Object.assign({rp:'Produksi'},x)),KAMUS_SUP.map(x=>Object.assign({rp:'Support'},x)),(S.kc||[]).map(x=>Object.assign({},x)));
}
const KDIV=()=>{const m={};kamusRows().forEach(k=>{m[k.dv]=(m[k.dv]||0)+1});return m};
const K_PER=15;
const K_GPER=5;
const posLevel=p=>p==='Semua posisi Sales'?'Staff/Officer, Supervisor':/intern|internship|\bmt\b|\(mt\)|\bpkl\b/i.test(p)?'Magang/MT':(levelGuess(p)||'Staff/Officer');
const LV_RANK={'Staff/Officer, Supervisor':0,'GM/Head':0,'Manager':1,'Supervisor':2,'Staff/Officer':3,'Magang/MT':4};
function kamusBase(){
  let r=kamusRows().filter(k=>(S.lr==='semua'||k.rp===S.lr)&&(S.ld==='semua'||k.dv===S.ld));
  if(S.lq.trim()){const q=S.lq.trim().toLowerCase();r=r.filter(k=>[k.k,k.n,k.d,k.dv,k.s].concat(k.v,k.p,k.ds).join(' ').toLowerCase().includes(q))}
  return r;
}
function kamusFiltered(){const r=kamusBase();return S.lp==='semua'?r:r.filter(k=>k.p.includes(S.lp))}
function kamusGroups(rows){
  const m={},RO={Sales:0,Produksi:1,Support:2};
  rows.forEach(k=>k.p.forEach(p=>{if(S.lp!=='semua'&&p!==S.lp)return;(m[p]=m[p]||{p,ks:[],dv:{},rp:k.rp}).ks.push(k);m[p].dv[k.dv]=(m[p].dv[k.dv]||0)+1}));
  return Object.values(m).map(g=>Object.assign(g,{dvs:Object.keys(g.dv).sort((a,b)=>g.dv[b]-g.dv[a]),lv:posLevel(g.p)}))
   .sort((a,b)=>(RO[a.rp]-RO[b.rp])||a.dvs[0].localeCompare(b.dvs[0])||(LV_RANK[a.lv]-LV_RANK[b.lv])||a.p.localeCompare(b.p));
}
function kamusPositions(){const s=new Set();kamusBase().forEach(k=>k.p.forEach(p=>s.add(p)));return [...s].sort((a,b)=>a.localeCompare(b))}
function viewLib(){
  const K=kamusRows(),dv=KDIV(),nPos=new Set(K.flatMap(k=>k.p)).size,pos=kamusPositions();
  if(S.lp!=='semua'&&!pos.includes(S.lp))S.lp='semua';
  const sel=(id,lab,cur,opts)=>'<span class="field"><label for="'+id+'">'+lab+'</label><select id="'+id+'">'+opts.map(o=>'<option value="'+esc(o[0])+'"'+(cur===o[0]?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></span>';
  return '<div class="card"><div class="fphead"><div><h2>'+ico('book')+' Kamus KPI</h2><span class="unit" style="display:block;margin:4px 0 0">'+K.length+' KPI siap pakai untuk '+nPos+' posisi. Target diisi KCP sesuai strategi.</span></div>'
   +'<div class="seg" role="group" aria-label="Tampilan kamus"><button data-action="lib-view" data-v="pos" aria-pressed="'+(S.lview!=='all')+'">'+ico('users')+'Per posisi</button><button data-action="lib-view" data-v="all" aria-pressed="'+(S.lview==='all')+'">'+ico('book')+'Semua KPI</button></div></div>'
   +'<div class="filters" style="margin-top:10px" role="group" aria-label="Pilih rumpun"><button class="fbtn" data-action="lib-rp" data-v="semua" aria-pressed="'+(S.lr==='semua')+'">Semua '+K.length+'</button>'+RUMPUN.map(r=>'<button class="fbtn" data-action="lib-rp" data-v="'+esc(r)+'" aria-pressed="'+(S.lr===r)+'">'+esc(r)+' '+K.filter(k=>k.rp===r).length+'</button>').join('')+'</div>'
   +'<div class="filters"><span class="field grow"><label for="lib-q">Cari KPI atau posisi</label><input type="search" id="lib-q" value="'+esc(S.lq)+'" placeholder="Contoh: QC, biaya, Legal Perizinan" autocomplete="off"></span>'
   +sel('lib-d','Divisi',S.ld,[['semua','Semua divisi']].concat(Object.keys(dv).filter(d=>S.lr==='semua'||K.some(k=>k.dv===d&&k.rp===S.lr)).sort((a,b)=>a.localeCompare(b)).map(d=>[d,d+' ('+dv[d]+')'])))
   +sel('lib-p','Posisi',S.lp,[['semua','Semua posisi ('+pos.length+')']].concat(pos.map(p=>[p,p])))+'</div><div id="lib-list"></div></div>'
   +'<div id="asg-host"></div>'
   +'<details class="card fold"><summary><h2>Sumber file kamus</h2></summary>'+kamusSources()+'</details>';
}
const KAMUS_FILES=[['GRD PRODUKSI 2026','Project, After Sales, Estate & MEP, Purchasing, PDCA','RESUME KPI 2026, GRD DIV. Produksi, GRD Project PM, GRD PM per PM, GRD AFS/AFTERSALES, GRD ESTATE MEP, PURCHASING, PDCA PROJECT'],['GRD Pricing & Improvement November 2026','Purchasing, Pricing & Improvement','GRD Pricing Improvement, KPI Pricing & Improvement, Purchasing Infra Material & Improvement, KPI ALL AREA, KPI, Rekap KPI, PURCHASING'],['Review Kinerja RnD dan Perencana','Perencana & Surveyor, RnD, Fabrikasi','Review Kinerja Perencana, RnD, Fabrikasi (bulan terakhir dan Juni)'],['GRD Dept. Quality Control','QC','GRD QC Des 2026, KPI QC_Des 26, Resume KPI Staff QC'],['KPI PM Swakelola','Swakelola','KPI Swakelola Desember 2026, KPI Breakdown November'],['[RSP] Plan, strategy, acv Konten November 2026','Marketing Communication','KPI Divisi, KPI Tim, New Target & Tasklist'],['Report Review Kinerja Tim HR Rekrutmen','HR Rekrutmen','Weekly Desember 2026, Summ Des 26, Monthly Mei 2026'],['Keterlaksanaan Fungsi HR Training RSP 2026','HR Training, Performance Management, OD','Keterlaksanaan KPI HR Support, HR Sales, HR Project Desember; Quarter Final PICA HR Sales'],['Review user 2026 (Buspro)','Buspro','Review Head, Bank Relation, Collection Desember; GRD Buspro November; CRM Juni'],['10. Daily PDCA 2026','PDCA, IT','GRD Desember, Rekap Monthly Officer, tab per PDCA Officer, KPI IT Versi A dan B'],['GRD IVR 2026','Investor Relation','GRD DEC26, KPI NOV26'],['Audit November 2026','Internal Audit','KPI'],['GRD KPI Legal FIX 2026.xlsx','Legal','Semua sheet (dibaca lewat ekspor teks Drive karena berformat Excel)'],['KPI General Affair','General Affair','Kamus KPI, KPI Desember GA 2026'],['[NOV] Review Kinerja Digital Marketing','Digital Marketing','KPI Digital Marketing, KPI Tim Live, KPI Referral, tab per tim konten'],['File KPI Finance','Finance','Tidak bisa dibuka: akses belum diberikan. Belum ada KPI Finance di kamus.']];
function kamusSources(){
  return '<div class="tw"><table><caption class="sr">File sumber</caption><thead><tr><th>File</th><th>Divisi</th><th>Tab yang dibaca</th></tr></thead><tbody>'+KAMUS_FILES.map(f=>'<tr><td><strong>'+esc(f[0])+'</strong></td><td>'+esc(f[1])+'</td><td class="unit">'+esc(f[2])+'</td></tr>').join('')+'</tbody></table></div>'
   +'<ul style="margin:12px 0 0;padding-left:20px;display:grid;gap:6px"><li>File dibaca saja, tidak ada yang diubah.</li><li>Tab bulanan lain dicek sebagai pembanding varian nama.</li><li>KPI Finance belum masuk kamus.</li><li>KPI bernama serupa digabung; nama lama tetap tercatat di rincian KPI.</li><li>KPI yang semula berupa aktivitas atau kompetensi diubah menjadi ukuran hasil kerja.</li><li>Definisi, rumus, tipe, sumber data, dan frekuensi dilengkapi sebagai standar kamus. Target dan bobot lama hanya referensi.</li><li>Nama orang di file lama tidak disalin ke kamus.</li></ul>';
}
// ---------- Tetapkan KPI dari kamus ke karyawan (HR Holding) ----------
const ASG_PAGE=10;
const kByCode=c=>kamusRows().find(x=>x.k===c);
const kLib=k=>k.lib||k.k;
const kDup=(e,k)=>e.items.some(i=>i.libId===kLib(k)||String(i.nama||'').trim().toLowerCase()===k.n.toLowerCase());
function asgRel(){const s=new Set();S.asg.kpis.map(kByCode).filter(Boolean).forEach(k=>k.ds.forEach(d=>s.add(normDesig(d))));return s}
function asgOpen(codes,opener){
  if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang boleh menetapkan KPI.');return}
  const ks=codes.map(kByCode).filter(k=>k&&k.t);
  if(!ks.length){toast('Pilih minimal satu KPI.');return}
  const rp=[...new Set(ks.map(k=>k.rp))];
  S.asg={step:1,kpis:ks.map(k=>k.k),f:{u:'semua',r:rp.length===1?rp[0]:'semua',l:'semua',st:'semua',q:'',rel:true},sel:[],page:0,bmode:'kosong',bobot:'',opener:opener||null};
  if(!asgRel().size)S.asg.f.rel=false;
  renderAsg();const x=$('asg-x');if(x)x.focus();
}
function asgClose(){const o=S.asg&&S.asg.opener;S.asg=null;renderAsg();document.body.classList.remove('fmlock');const b=o&&document.querySelector(o);if(b)b.focus()}
function asgCands(){
  const f=S.asg.f,rel=asgRel();let r=data().filter(e=>canWriteKcp(S.acct,e.kcp));
  if(f.u!=='semua')r=r.filter(e=>e.kcp===f.u);
  if(f.r!=='semua')r=r.filter(e=>rumpunOf(e)===f.r);
  if(f.l!=='semua')r=r.filter(e=>levelOf(e)===f.l);
  if(f.st!=='semua')r=r.filter(e=>empStatus(e)===f.st);
  if(f.rel&&rel.size)r=r.filter(e=>rel.has(keyOf(e.jabatan)));
  if(f.q.trim()){const q=f.q.trim().toLowerCase();r=r.filter(e=>(e.nama+' '+e.jabatan).toLowerCase().includes(q))}
  return r;
}
function asgBobot(){if(S.asg.bmode!=='isi')return '';const n=parseFloat(String(S.asg.bobot).replace(',','.'));return n>0&&n<=100?n:null}
function asgPlan(){
  const ks=S.asg.kpis.map(kByCode).filter(Boolean),b=asgBobot();
  return S.asg.sel.map(empById).filter(e=>e&&canWriteKcp(S.acct,e.kcp)).map(e=>{
    const add=ks.filter(k=>!kDup(e,k)),skip=ks.filter(k=>kDup(e,k)),before=sumB(e),after=before+(typeof b==='number'?b*add.length:0);
    return {e,add,skip,before,after};
  });
}
function asgSteps(){
  const st=[['Pilih KPI',S.asg.kpis.length+' KPI'],['Pilih penerima',S.asg.sel.length+' karyawan'],['Periksa dan tetapkan','Status jadi Draft']];
  return '<ol class="steps asg-steps" id="asg-steps" aria-label="Langkah penetapan">'+st.map((s,i)=>{const n=i+1,done=n<S.asg.step,cur=n===S.asg.step;
    return '<li class="'+(done?'done':(cur?'cur':''))+'"'+(cur?' aria-current="step"':'')+'><span class="dot" aria-hidden="true">'+(done?ico('check'):n)+'</span><span><b>'+s[0]+'</b><small>'+esc(s[1])+'</small></span></li>'}).join('')+'</ol>';
}
function asgStep1(){
  const ks=S.asg.kpis.map(kByCode).filter(Boolean);
  return '<p class="unit">Indikator, tipe, dan satuan mengikuti kamus. Target diisi KCP. Bobot diatur per karyawan.</p>'
   +'<ul class="asg-k">'+ks.map(k=>'<li><div><span class="mono">'+k.k+'</span> <strong>'+esc(k.n)+'</strong><br><span class="unit">'+esc(k.rp+', '+k.dv)+(k.s?', satuan '+esc(k.s):'')+', rekap bulan '+REKAP[kRekap(k)]+(k.ds.length?', cocok untuk '+esc(k.ds.slice(0,3).join(', '))+(k.ds.length>3?' dan '+(k.ds.length-3)+' lainnya':''):'')+'</span></div><span class="chip neu">'+(k.t==='MAX'?'&uarr; MAX':'&darr; MIN')+'</span>'
     +(ks.length>1?'<button class="btn sm" data-action="asg-rmk" data-id="'+k.k+'" aria-label="Keluarkan '+esc(k.n)+'">Keluarkan</button>':'')+'</li>').join('')+'</ul>';
}
function asgStep2(){
  const f=S.asg.f,rel=asgRel(),sc=scopeKcps(S.acct),sel=(id,lab,opts,v)=>'<span class="field"><label for="'+id+'">'+lab+'</label><select id="'+id+'">'+opts.map(o=>'<option value="'+esc(o[0])+'"'+(o[0]===v?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></span>';
  return '<div class="filters">'
   +sel('asg-u','Unit',[['semua','Semua unit']].concat(sc.map(k=>[k,unitLabel(k)])),f.u)
   +sel('asg-r','Rumpun',[['semua','Semua']].concat(RUMPUN_ALL.map(x=>[x,x])),f.r)
   +sel('asg-l','Level',[['semua','Semua']].concat(LEVEL_ALL.map(x=>[x,x])),f.l)
   +sel('asg-st','Status',[['semua','Semua'],['belum','Belum disusun'],['draft','Draft'],['siap','Siap']],f.st)
   +'<span class="field grow"><label for="asg-q">Cari</label><input type="search" id="asg-q" value="'+esc(f.q)+'" placeholder="Nama atau designation" autocomplete="off"></span></div>'
   +(rel.size?'<label class="chkl" style="margin:2px 0 8px"><input type="checkbox" class="chk" id="asg-rel"'+(f.rel?' checked':'')+'> Hanya designation yang cocok di kamus ('+rel.size+' designation)</label>':'<p class="unit" style="margin:2px 0 8px">KPI ini belum ditautkan ke designation. Saring dengan unit, rumpun, atau level.</p>')
   +'<div id="asg-list"></div>';
}
function renderAsgList(){
  const h=$('asg-list');if(!h)return;
  const r=asgCands(),n=r.length,pages=Math.max(1,Math.ceil(n/ASG_PAGE));
  if(S.asg.page>=pages)S.asg.page=pages-1;if(S.asg.page<0)S.asg.page=0;
  const sl=r.slice(S.asg.page*ASG_PAGE,S.asg.page*ASG_PAGE+ASG_PAGE),allOn=sl.length&&sl.every(e=>S.asg.sel.includes(e.id));
  if(!n){h.innerHTML='<div class="state"><p class="muted">Tidak ada karyawan Wajib KPI dengan filter ini.</p><button class="btn" data-action="asg-reset">Hapus filter</button></div>';asgFoot();return}
  h.innerHTML='<p class="unit" style="margin-bottom:6px">'+n+' karyawan cocok. Centang penerima.</p><div class="tw"><table class="fpt"><caption class="sr">Calon penerima KPI</caption><thead><tr><th><input type="checkbox" class="chk" id="asg-all" aria-label="Pilih semua di halaman ini"'+(allOn?' checked':'')+'></th><th>Nama</th><th>Unit</th><th>Designation</th><th>Level</th><th>KPI saat ini</th></tr></thead><tbody>'
   +sl.map(e=>{const dup=S.asg.kpis.map(kByCode).filter(k=>k&&kDup(e,k)).length;
     return '<tr><td><input type="checkbox" class="chk" data-asgsel="'+esc(e.id)+'"'+(S.asg.sel.includes(e.id)?' checked':'')+' aria-label="Pilih '+esc(e.nama)+'"></td><td>'+esc(e.nama)+'</td><td>'+esc(unitLabel(e.kcp))+'</td><td>'+esc(e.jabatan)+(e.pjs?' <span class="chip neu" title="Penjabat Sementara">PJS</span>':'')+'</td><td>'+esc(levelOf(e))+'</td><td>'+(e.items.length?e.items.length+' KPI, bobot '+fmt(sumB(e),0)+'%':'<span class="unit">Belum ada</span>')+(dup?' <span class="chip warn">'+dup+' sudah dimiliki</span>':'')+'</td></tr>'}).join('')+'</tbody></table></div>'
   +'<div class="inline" style="margin-top:8px"><button class="btn sm" data-action="asg-page" data-d="-1"'+(S.asg.page<=0?' disabled':'')+'>Sebelumnya</button><span class="unit">Halaman '+(S.asg.page+1)+' dari '+pages+'</span><button class="btn sm" data-action="asg-page" data-d="1"'+(S.asg.page>=pages-1?' disabled':'')+'>Berikutnya</button><button class="btn sm" data-action="asg-selall">Pilih semua '+n+' hasil filter</button>'+(S.asg.sel.length?'<button class="btn sm" data-action="asg-selnone">Batal pilih ('+S.asg.sel.length+')</button>':'')+'</div>';
  const so=$('asg-steps');if(so)so.outerHTML=asgSteps();
  asgFoot();
}
function asgStep3(){
  const p=asgPlan(),add=p.reduce((s,x)=>s+x.add.length,0),skip=p.reduce((s,x)=>s+x.skip.length,0),nE=p.filter(x=>x.add.length).length,b=asgBobot();
  const note=x=>{const m=[];if(!x.add.length)m.push('Semua KPI sudah dimiliki, dilewati');if(x.e.items.some(i=>i.bawaan))m.push('Ada KPI bawaan Booking 100%');if(x.add.length&&typeof b!=='number')m.push('Bobot KPI baru kosong, atur di form');else if(x.add.length&&Math.round(x.after)!==100)m.push('Total bobot '+fmt(x.after,0)+'%, perlu 100%');return m.length?m.map(t=>'<span class="chip warn">'+t+'</span>').join(' '):'<span class="chip ok">Bobot 100%</span>'};
  return '<div class="asg-sum"><div><b class="num">'+add+'</b><span>KPI ditambahkan</span></div><div><b class="num">'+nE+'</b><span>karyawan berubah</span></div><div><b class="num">'+skip+'</b><span>dilewati, sudah dimiliki</span></div></div>'
   +'<fieldset class="asg-b"><legend>Bobot KPI baru</legend><label class="chkl"><input type="radio" name="asg-bm" value="kosong"'+(S.asg.bmode!=='isi'?' checked':'')+'> Kosongkan, saya atur di form tiap karyawan</label><label class="chkl"><input type="radio" name="asg-bm" value="isi"'+(S.asg.bmode==='isi'?' checked':'')+'> Isi bobot awal <input type="text" inputmode="decimal" id="asg-bobot" value="'+esc(S.asg.bobot)+'" aria-label="Bobot awal per KPI baru dalam persen" style="width:80px"'+(S.asg.bmode==='isi'?'':' disabled')+'> % per KPI baru</label>'+(S.asg.bmode==='isi'&&b===null?'<p class="err" role="alert">Isi angka lebih dari 0 sampai 100.</p>':'')+'</fieldset>'
   +'<div class="tw"><table><caption class="sr">Pratinjau perubahan per karyawan</caption><thead><tr><th>Karyawan</th><th>Unit</th><th class="r">Sebelum</th><th>Ditambahkan</th><th class="r">Bobot sesudah</th><th>Catatan</th></tr></thead><tbody>'
   +p.map(x=>'<tr><td><strong>'+esc(x.e.nama)+'</strong><br><span class="unit">'+esc(x.e.jabatan)+'</span></td><td>'+esc(unitLabel(x.e.kcp))+'</td><td class="r num">'+x.e.items.length+' KPI, '+fmt(x.before,0)+'%</td><td>'+(x.add.length?x.add.map(k=>esc(k.n)).join('<br>'):'<span class="unit">-</span>')+'</td><td class="r num">'+fmt(x.after,0)+'%</td><td>'+note(x)+'</td></tr>').join('')+'</tbody></table></div>'
   +'<p class="lockline">'+ico('lock')+'<span>KPI lama tidak dihapus. Karyawan yang berubah menjadi Draft dan perlu Tandai siap ulang.</span></p>';
}
function asgFoot(){
  const h=$('asg-foot');if(!h||!S.asg)return;const s=S.asg.step,p=s===3?asgPlan():null;
  let why='',next='';
  if(s===1)next='<button class="btn pri" data-action="asg-next">Lanjut: pilih penerima</button>';
  if(s===2){if(!S.asg.sel.length)why='Centang minimal satu karyawan.';next='<button class="btn pri" data-action="asg-next"'+(why?' disabled':'')+'>Lanjut: periksa ('+S.asg.sel.length+')</button>'}
  if(s===3){const add=p.reduce((a,x)=>a+x.add.length,0),nE=p.filter(x=>x.add.length).length;
    if(!add)why='Semua karyawan terpilih sudah memiliki KPI ini.';else if(S.asg.bmode==='isi'&&asgBobot()===null)why='Perbaiki bobot awal.';
    next='<button class="btn pri" data-action="asg-apply"'+(why?' disabled':'')+'>'+ico('check')+'Tetapkan ke '+nE+' karyawan</button>'}
  h.innerHTML=(s>1?'<button class="btn" data-action="asg-back">Kembali</button>':'<button class="btn" data-action="asg-close">Batal</button>')+'<span class="unit" id="asg-why" role="status">'+why+'</span>'+next;
}
function renderAsg(){
  let host=$('asg-host');
  if(!S.asg||S.route!=='perpustakaan'||!canEditDefs(S.acct)){if(host)host.innerHTML='';if(S.asg&&S.route!=='perpustakaan')S.asg=null;document.body.classList.toggle('fmlock',!!(S.formOpen&&S.route==='form'));return}
  if(!host)return;
  document.body.classList.add('fmlock');
  const s=S.asg.step,title=['','KPI yang akan ditetapkan','Pilih karyawan penerima','Periksa sebelum menetapkan'][s];
  host.innerHTML='<div class="fm-scrim" data-action="asg-close"></div><div class="fm-panel asg" role="dialog" aria-modal="true" aria-labelledby="asg-title" id="asg-panel"><div class="fm-bar"><h2 id="asg-title">'+ico('book')+' Tetapkan KPI ke karyawan</h2><button class="btn icon" data-action="asg-close" id="asg-x" aria-label="Tutup" title="Tutup (Esc)">&times;</button></div>'
   +asgSteps()+'<div class="card"><h3 style="margin-bottom:10px">'+title+'</h3>'+(s===1?asgStep1():s===2?asgStep2():asgStep3())+'</div><div class="actbar asg-foot" id="asg-foot"></div></div>';
  if(s===2)renderAsgList();else asgFoot();
}
function asgApply(){
  const p=asgPlan(),b=asgBobot();let nE=0,nK=0,skip=0;
  p.forEach(x=>{skip+=x.skip.length;if(!x.add.length)return;nE++;x.add.forEach(k=>{x.e.items.push(frekInit({id:x.e.id+'-'+(x.e.items.length+1),libId:kLib(k),nama:k.n,tipe:k.t,satuan:k.s||'',target:'',bobot:typeof b==='number'?b:'',akt:{}},k.f,k.s));nK++});x.e.siap=false});
  persist();S.kres={k:S.asg.kpis.length,e:nE,n:nK,skip};S.asg=null;S.ksel=[];document.body.classList.remove('fmlock');render();
  const r=$('kres');if(r)r.focus();
}
function kamusResult(){
  if(!S.kres)return '';const r=S.kres;
  return '<div class="kres" id="kres" tabindex="-1" role="status">'+ico('check')+'<span><b>'+r.n+' KPI ditetapkan ke '+r.e+' karyawan</b> sebagai Draft'+(r.skip?', '+r.skip+' dilewati karena sudah dimiliki':'')+'. Lanjutkan target dan bobot di Input KPI.</span><a class="btn sm" href="#form">Buka Input KPI</a><button class="btn sm" data-action="kres-x" aria-label="Tutup pemberitahuan">Tutup</button></div>';
}
function kamusSelBar(can){
  if(!can)return '<p class="lockline" style="margin-bottom:8px">'+ico('lock')+'<span>Penetapan KPI ke karyawan hanya oleh HR Holding. Anda dapat melihat dan mencari kamus.</span></p>';
  const n=S.ksel.length;
  return '<div class="ksel'+(n?' on':'')+'" role="region" aria-label="KPI terpilih">'+(n?'<span><b>'+n+' KPI dipilih</b></span><button class="btn pri" data-action="asg-open">Tetapkan ke karyawan</button><button class="btn sm" data-action="ksel-none">Batal pilih</button>':'<span class="unit">Centang satu atau beberapa KPI, lalu Tetapkan ke karyawan. Klik baris untuk rincian.</span>')+'</div>';
}
const kBasis=k=>(S.tb&&S.tb[kLib(k)])||(LIB.find(l=>l.id===kLib(k))||{}).tb||'bulanan';
const kRekap=k=>(S.rk&&S.rk[kLib(k)])||rekapDefault(k.s);
function kamusTable(rows,can,opt){
  opt=opt||{};const codes=rows.map(k=>k.k),all=codes.length&&codes.every(c=>S.ksel.includes(c));
  const tipe=k=>'<span class="chip neu">'+(k.t==='MAX'?'&uarr; MAX':'&darr; MIN')+'</span>';
  return '<div class="tw"><table class="ktab"><caption class="sr">'+esc(opt.cap||'Kamus KPI')+'</caption><thead><tr>'+(can?'<th class="kc"><input type="checkbox" class="chk"'+(opt.allId?' id="'+opt.allId+'"':'')+' data-kall="'+esc(codes.join(','))+'" aria-label="Pilih semua KPI '+esc(opt.cap||'di halaman ini')+'"'+(all?' checked':'')+'></th>':'')+'<th class="kk">Kode</th><th>KPI</th>'+(opt.dv?'<th class="kd">Divisi</th>':'')+'<th class="kt">Tipe</th><th class="ks">Satuan</th><th class="kf">Rekap bulan</th>'+(can?'<th class="ka">Aksi</th>':'')+'</tr></thead><tbody>'
   +rows.map(k=>'<tr class="rowclick" tabindex="0" data-drill="kam|'+k.k+'">'+(can?'<td class="kc"><input type="checkbox" class="chk" data-ksel="'+k.k+'"'+(S.ksel.includes(k.k)?' checked':'')+' aria-label="Pilih '+esc(k.n)+'"></td>':'')+'<td class="mono kk">'+k.k+'</td><td><strong>'+esc(k.n)+'</strong>'+(k.lib?' <span><span class="chip neu">Bawaan Sales</span></span>':'')+(k.asal?' <span><span class="chip warn">Asal KCP '+esc(k.asal)+'</span></span>':'')+'<br><span class="unit kdef">'+esc(k.d)+'</span></td>'+(opt.dv?'<td class="kd">'+esc(k.dv)+'</td>':'')+'<td class="kt">'+tipe(k)+'</td><td class="ks">'+esc(k.s)+'</td><td class="kf">'+esc(REKAP[kRekap(k)])+'</td>'+(can?'<td class="ka"><button class="btn sm" data-action="asg-one" data-id="'+k.k+'" aria-label="Tetapkan '+esc(k.n)+' ke karyawan">Tetapkan</button></td>':'')+'</tr>').join('')+'</tbody></table></div>';
}
function libPager(page,pages,lab){return pages>1?'<div class="inline" style="margin-top:10px;justify-content:flex-end"><button class="btn sm" data-action="lib-page" data-v="-1"'+(page===0?' disabled':'')+'>Sebelumnya</button><span class="unit">Halaman '+(page+1)+' dari '+pages+lab+'</span><button class="btn sm" data-action="lib-page" data-v="1"'+(page>=pages-1?' disabled':'')+'>Berikutnya</button></div>':''}
function renderLibList(){
  const host=$('lib-list');if(!host)return;
  const r=kamusFiltered(),can=canEditDefs(S.acct);let html;
  if(!r.length)html='<div class="state"><p class="muted">Tidak ada KPI yang cocok dengan filter ini.</p><button class="btn" data-action="reset-lib">Hapus filter</button></div>';
  else if(S.lview==='all'){
    const pages=Math.max(1,Math.ceil(r.length/K_PER));if(S.lpage>=pages)S.lpage=pages-1;
    const rows=r.slice(S.lpage*K_PER,S.lpage*K_PER+K_PER);
    html='<p class="unit" style="margin-bottom:8px">'+r.length+' KPI cocok.</p>'+kamusTable(rows,can,{dv:true,allId:'ksel-all',cap:'di halaman ini'})+libPager(S.lpage,pages,'');
  }else{
    const G=kamusGroups(r),pages=Math.max(1,Math.ceil(G.length/K_GPER));if(S.lpage>=pages)S.lpage=pages-1;
    const gs=G.slice(S.lpage*K_GPER,S.lpage*K_GPER+K_GPER);
    html='<p class="unit" style="margin-bottom:8px">'+G.length+' posisi, '+r.length+' KPI cocok.</p>'
     +gs.map((g,i)=>'<section class="kgrp" aria-labelledby="kg-'+i+'"><div class="kgh"><div><h3 id="kg-'+i+'">'+esc(g.p)+'</h3><span class="unit">'+esc(g.dvs.length===1&&g.dvs[0]===g.rp?g.rp:g.rp+', '+g.dvs.join(', '))+'</span></div><span class="chip neu">'+esc(g.lv)+'</span><span class="chip neu">'+g.ks.length+' KPI</span>'
       +(can?'<button class="btn pri sm kgbtn" data-action="asg-pkg" data-i="'+i+'" data-v="'+esc(g.ks.map(k=>k.k).join(','))+'">'+ico('check')+'Tetapkan paket posisi ini</button>':'')+'</div>'
       +kamusTable(g.ks,can,{cap:'posisi '+g.p})+'</section>').join('')
     +libPager(S.lpage,pages,' ('+G.length+' posisi)');
  }
  host.innerHTML=kamusResult()+kamusSelBar(can)+html;
}
function basisCell(k){
  const cur=kBasis(k),lb=x=>x==='mingguan'?'Mingguan (target per W)':'Bulanan (satu target sebulan)';
  if(canEditDefs(S.acct))return '<select id="kam-tb" data-code="'+esc(kLib(k))+'" aria-label="Basis target">'+['bulanan','mingguan'].map(x=>'<option value="'+x+'"'+(x===cur?' selected':'')+'>'+lb(x)+'</option>').join('')+'</select> <span class="unit">Bawaan untuk semua KCP. HR KCP dapat menggantinya per karyawan.</span>';
  return esc(lb(cur))+' <span class="unit">(bawaan Kamus, HR KCP dapat menggantinya per karyawan)</span>';
}
function rekapCell(k){
  const cur=kRekap(k);
  if(kBasis(k)==='mingguan')return 'Rata-rata capaian W <span class="unit">(basis target mingguan)</span>';
  if(canEditDefs(S.acct))return '<select id="kam-rk" data-code="'+esc(kLib(k))+'" aria-label="Cara rekap ke nilai bulan">'+Object.keys(REKAP).map(x=>'<option value="'+x+'"'+(x===cur?' selected':'')+'>'+(x==='akhir'?'Nilai minggu terakhir':x==='rata'?'Rata-rata minggu':'Jumlah minggu')+'</option>').join('')+'</select> <span class="unit">Bawaan dari satuan</span>';
  return esc(cur==='akhir'?'Nilai minggu terakhir':cur==='rata'?'Rata-rata minggu':'Jumlah minggu')+' <span class="unit">(diatur HR Holding)</span>';
}
function kamusDetail(code){
  const k=kamusRows().find(x=>x.k===code);
  if(!k)return {title:'Data tidak tersedia',arti:'KPI ini tidak ada di kamus.',tindak:'Tutup panel.',body:''};
  const v=x=>x?esc(x):'-';
  const dsTxt=k.ds.length?esc(k.ds.join(', '))+' <span class="unit">(termasuk PJS)</span>':'<span class="unit">Posisi ini belum ada di plotting 5 KCP.</span>';
  const row=(a,b)=>'<tr><th scope="row">'+a+'</th><td>'+b+'</td></tr>';
  return {title:k.n,arti:k.d,tindak:'Tetapkan KPI ini ke karyawan dengan posisi terkait. Target diisi KCP sesuai strategi; bobot mengikuti penetapan HR Holding.',
   body:'<div class="tw"><table><caption class="sr">Rincian KPI '+esc(k.k)+'</caption><tbody>'
   +row('Kode','<span class="mono">'+k.k+'</span>')+row('Rumpun, divisi',esc(k.rp+', '+k.dv))
   +(k.asal?row('Asal','KPI dari KCP '+esc(k.asal)+', masuk Kamus setelah disetujui HR Holding'):'')+row('Rumus',k.asal&&canEditDefs(S.acct)?'<input type="text" id="kam-r" value="'+esc(k.r)+'" maxlength="160" placeholder="Contoh: (A / B) x 100" aria-label="Rumus">':(k.asal&&!k.r?'<span class="unit">Belum dilengkapi HR Holding</span>':'<span class="mono">'+v(k.r)+'</span>'))+row('Tipe',k.t==='MAX'?'MAX, makin tinggi makin baik (capaian = aktual / target)':'MIN, makin rendah makin baik (capaian = target / aktual)')+row('Satuan',v(k.s))+row('Sumber data',k.asal&&canEditDefs(S.acct)?'<input type="text" id="kam-sd" value="'+esc(k.sd)+'" maxlength="160" placeholder="Contoh: laporan bulanan KCP" aria-label="Sumber data"> <button class="btn sm pri" data-action="kam-save" data-code="'+esc(k.k)+'">Simpan</button>':(k.asal&&!k.sd?'<span class="unit">Belum dilengkapi HR Holding</span>':v(k.sd)))+row('Basis target',basisCell(k))+row('Rekap ke nilai bulan',rekapCell(k))
   +row('Posisi',esc(k.p.join(', '))||'-')+row('Designation KCP',dsTxt)+row('Level',esc([...new Set(k.p.map(posLevel))].join(', ')))
   +(k.tg||k.bb?row('Referensi lama',(k.tg?'Target '+esc(k.tg):'')+(k.tg&&k.bb?', ':'')+(k.bb?'bobot '+esc(k.bb):'')):'')
   +row('Sumber asal',k.src.map(s=>esc(s[0])+' <span class="unit">tab '+esc(s[1])+'</span>').join('<br>'))
   +(k.v.length?row('Nama di file lama','<ul style="margin:0;padding-left:18px">'+k.v.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'):'')
   +'</tbody></table></div>'};
}

// ---------- Halaman Validasi KPI ----------
const V_PER=10;
function valCountTxt(){const n=S.emps.filter(e=>propWait(e)).length;return n?' ('+n+')':''}
function valAll(){return allData().filter(e=>e.prop&&(S.acct.peran!=='holding'||e.prop.st!=='draft'))}
function valFiltered(){const f=S.val;let r=valAll();if(f.st!=='semua')r=r.filter(e=>e.prop.st===f.st);if(f.u!=='semua')r=r.filter(e=>e.kcp===f.u);
  if(f.q.trim()){const q=f.q.trim().toLowerCase();r=r.filter(e=>(e.nama+' '+e.jabatan).toLowerCase().includes(q))}return r}
function viewViewValidasiNote(){return S.acct.peran==='holding'?'Periksa perubahan per karyawan, lalu Setujui atau Kembalikan dengan catatan. Selama menunggu, KPI lama tetap berlaku.':'Status pengajuan perubahan KPI di '+esc(unitLabel(S.acct.kcp))+'. Ubah KPI lewat Input KPI; perubahan dikirim ke HR Holding untuk divalidasi.'}
function viewValidasi(){
  const A=valAll(),c={semua:A.length,diajukan:0,dikembalikan:0,draft:0};A.forEach(e=>c[e.prop.st]++);
  const units=[...new Set(A.map(e=>e.kcp))];if(S.val.u!=='semua'&&!units.includes(S.val.u))S.val.u='semua';
  const chips=[['diajukan','Menunggu validasi'],['dikembalikan','Dikembalikan']].concat(S.acct.peran==='holding'?[]:[['draft','Belum diajukan']]).concat([['semua','Semua']]);
  return '<div class="card"><div class="fphead"><div><h2>'+ico('check')+' Validasi KPI</h2><span class="unit" style="display:block;margin:4px 0 0">'+viewViewValidasiNote()+'</span></div></div>'
   +'<div class="filters" style="margin-top:10px" role="group" aria-label="Status pengajuan">'+chips.map(x=>'<button class="fbtn" data-action="val-st" data-v="'+x[0]+'" aria-pressed="'+(S.val.st===x[0])+'">'+x[1]+' '+c[x[0]]+'</button>').join('')+'</div>'
   +'<div class="filters"><span class="field grow"><label for="val-q">Cari karyawan</label><input type="search" id="val-q" value="'+esc(S.val.q)+'" placeholder="Nama atau designation" autocomplete="off"></span>'
   +(S.acct.peran==='holding'?'<span class="field"><label for="val-u">Unit</label><select id="val-u"><option value="semua">Semua unit</option>'+units.map(u=>'<option value="'+u+'"'+(S.val.u===u?' selected':'')+'>'+esc(unitLabel(u))+'</option>').join('')+'</select></span>':'')+'</div>'
   +'<div id="val-list"></div></div>';
}
function renderValList(){
  const h=$('val-list');if(!h)return;const r=valFiltered(),hold=S.acct.peran==='holding',pages=Math.max(1,Math.ceil(r.length/V_PER));if(S.val.page>=pages)S.val.page=pages-1;
  const rows=r.slice(S.val.page*V_PER,S.val.page*V_PER+V_PER),wait=rows.filter(e=>propWait(e));
  S.val.sel=S.val.sel.filter(id=>{const e=empById(id);return e&&propWait(e)});
  const sig={};valAll().filter(propWait).forEach(e=>{const s=propSig(e);sig[s]=(sig[s]||0)+1});
  const lab={diajukan:'<span class="chip warn">Menunggu validasi</span>',dikembalikan:'<span class="chip bad">Dikembalikan</span>',draft:'<span class="chip neu">Belum diajukan</span>'};
  const bar=hold?'<div class="ksel'+(S.val.sel.length?' on':'')+'" role="region" aria-label="Pengajuan terpilih">'+(S.val.sel.length?'<span><b>'+S.val.sel.length+' pengajuan dipilih</b></span><button class="btn pri" data-action="val-bulk">'+ico('check')+'Setujui '+S.val.sel.length+' pengajuan</button><button class="btn sm" data-action="val-none">Batal pilih</button>':'<span class="unit">Centang pengajuan untuk disetujui sekaligus. Klik baris untuk melihat sebelum dan sesudah.</span>')+'</div>':'';
  if(!r.length){h.innerHTML=bar+'<div class="state"><p class="muted">'+(S.val.st==='diajukan'?'Tidak ada pengajuan yang menunggu validasi.':'Tidak ada pengajuan dengan filter ini.')+'</p></div>';return}
  h.innerHTML=bar+'<div class="tw"><table class="vtab"><caption class="sr">Daftar pengajuan perubahan KPI</caption><thead><tr>'+(hold?'<th class="kc"><input type="checkbox" class="chk" id="val-all" aria-label="Pilih semua pengajuan menunggu di halaman ini"'+(wait.length&&wait.every(e=>S.val.sel.includes(e.id))?' checked':'')+(wait.length?'':' disabled')+'></th>':'')+'<th>Karyawan</th><th class="vu">Unit</th><th>Perubahan</th><th class="va">Alasan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'
   +rows.map(e=>{const w=propWait(e),s=w?sig[propSig(e)]:0;return '<tr class="rowclick" tabindex="0" data-drill="val|'+e.id+'">'+(hold?'<td class="kc">'+(w?'<input type="checkbox" class="chk" data-valsel="'+e.id+'"'+(S.val.sel.includes(e.id)?' checked':'')+' aria-label="Pilih pengajuan '+esc(e.nama)+'">':'')+'</td>':'')
     +'<td><strong>'+esc(e.nama)+'</strong><br><span class="unit">'+esc(e.jabatan)+'</span></td><td class="vu">'+esc(unitLabel(e.kcp))+'</td><td>'+esc(propSummary(e))+(hold&&s>1?'<br><button class="linkbtn" data-action="val-same" data-id="'+e.id+'">Sama dengan '+(s-1)+' pengajuan lain, pilih semua</button>':'')+'</td><td class="va"><span class="vclamp">'+esc(e.prop.alasan||'-')+'</span></td><td>'+lab[e.prop.st]+'<br><span class="unit">'+esc(e.prop.at||'')+'</span></td>'
     +'<td>'+(hold?'<button class="btn sm" data-action="val-open" data-id="'+e.id+'">Periksa</button>':'<button class="btn sm" data-action="val-open" data-id="'+e.id+'">Buka form</button>')+'</td></tr>'}).join('')+'</tbody></table></div>'
   +(pages>1?'<div class="inline" style="margin-top:10px;justify-content:flex-end"><button class="btn sm" data-action="val-page" data-v="-1"'+(S.val.page===0?' disabled':'')+'>Sebelumnya</button><span class="unit">Halaman '+(S.val.page+1)+' dari '+pages+'</span><button class="btn sm" data-action="val-page" data-v="1"'+(S.val.page>=pages-1?' disabled':'')+'>Berikutnya</button></div>':'');
}
function valDetail(id){
  const e=empById(id);if(!e||!e.prop||!canReadKcp(S.acct,e.kcp))return {title:'Pengajuan tidak tersedia',arti:'Pengajuan ini sudah diproses atau di luar akses Anda.',tindak:'Tutup panel.',body:''};
  const hold=S.acct.peran==='holding',w=propWait(e),prob=propProblemsHold(e);
  return {title:e.nama,arti:e.jabatan+', '+unitLabel(e.kcp)+'. '+propSummary(e)+'. Alasan: '+(e.prop.alasan||'-'),
   tindak:w?(hold?'Setujui bila perubahan sesuai strategi KCP dan standar holding. Bila belum, Kembalikan dengan catatan yang jelas.':'Menunggu HR Holding.'):(e.prop.st==='dikembalikan'?'HR KCP memperbaiki sesuai catatan lalu mengajukan ulang.':'HR KCP belum mengajukan perubahan ini.'),
   body:propDiffTable(e)
    +(e.prop.note?'<div class="callout warn" style="margin-top:10px"><strong>Catatan HR Holding</strong><p>'+esc(e.prop.note)+'</p></div>':'')
    +((e.prop.hist||[]).length?'<p class="unit" style="margin-top:10px">Riwayat: '+e.prop.hist.map(x=>esc(x.at+' '+x.st)).join(', ')+'</p>':'')
    +(hold&&w?(prob.length?'<div class="callout bad" style="margin-top:10px" role="alert"><strong>Belum bisa disetujui</strong><ul style="margin:4px 0 0;padding-left:20px">'+prob.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul></div>':'')
      +'<div class="vact"><span class="field grow"><label for="val-note">Catatan untuk HR KCP (wajib bila dikembalikan)</label><textarea id="val-note" rows="2" maxlength="300"></textarea></span><p class="err" id="val-note-err" role="alert"></p>'
      +'<div class="inline"><button class="btn pri" data-action="val-approve" data-id="'+e.id+'"'+(prob.length?' disabled':'')+'>'+ico('check')+'Setujui</button><button class="btn" data-action="val-return" data-id="'+e.id+'">Kembalikan</button></div></div>':'')};
}
function propProblemsHold(e){const L=e.prop.items,m=[];L.forEach((it,i)=>itemErrors(it).filter(x=>x[0]!=='target').forEach(x=>m.push('Baris '+(i+1)+': '+x[1])));if(L.length&&Math.round(sumBI(L)*100)!==10000)m.push('Total bobot '+fmt(sumBI(L),0)+'%, harus 100%.');if(!L.length)m.push('Tidak ada KPI.');return m}
function valAction(a,b){
  const hold=S.acct.peran==='holding';
  if(a==='val-st'){S.val.st=b.dataset.v;S.val.page=0;render();const n=document.querySelector('[data-action="val-st"][data-v="'+S.val.st+'"]');if(n)n.focus();return}
  if(a==='val-page'){S.val.page=Math.max(0,S.val.page+(+b.dataset.v));renderValList();return}
  if(a==='val-none'){S.val.sel=[];renderValList();return}
  if(a==='val-open'){const e=empById(b.dataset.id);if(!e)return;if(hold){openDrill('val|'+e.id,b);return}S.empId=e.id;S.formOpen=true;S.mode='susun';location.hash='#form';render();const x=$('fm-x');if(x)x.focus();return}
  if(!hold){toast('Akses ditolak: validasi hanya oleh HR Holding.');return}
  if(a==='val-same'){const e=empById(b.dataset.id);if(!e)return;const s=propSig(e);S.val.sel=[...new Set(S.val.sel.concat(valAll().filter(x=>propWait(x)&&propSig(x)===s).map(x=>x.id)))];renderValList();toast(S.val.sel.length+' pengajuan dipilih.');return}
  if(a==='val-bulk'){const ok=[],skip=[];S.val.sel.map(empById).filter(e=>e&&propWait(e)).forEach(e=>{if(propProblemsHold(e).length)skip.push(e);else{propApprove(e);ok.push(e)}});S.val.sel=[];persist();render();toast(ok.length+' pengajuan disetujui'+(skip.length?', '+skip.length+' dilewati karena belum valid':'')+'.');return}
  const e=empById(b.dataset.id);if(!e||!propWait(e)){toast('Pengajuan sudah diproses.');closeDrill();render();return}
  if(a==='val-approve'){if(propProblemsHold(e).length)return;propApprove(e);S.val.sel=S.val.sel.filter(x=>x!==e.id);persist();closeDrill();render();toast('Perubahan KPI '+e.nama+' disetujui dan berlaku.');return}
  if(a==='val-return'){const t=$('val-note'),note=t?t.value.trim():'';if(!note){const er=$('val-note-err');if(er)er.textContent='Tulis catatan agar HR KCP tahu apa yang perlu diperbaiki.';if(t)t.focus();return}
    propReturn(e,note);S.val.sel=S.val.sel.filter(x=>x!==e.id);persist();closeDrill();render();toast('Pengajuan '+e.nama+' dikembalikan ke HR KCP.');return}
}
function viewDenied(){
  const lab=(ROUTES.find(r=>r[0]===S.route)||[])[1]||'halaman ini';
  return '<div class="card state"><span class="tile" style="border:0;box-shadow:none;align-items:center">'+ico('lock').replace('class="ic"','class="ic" style="color:var(--accent)"')+'</span><h2>'+esc(lab)+' tidak tersedia untuk peran '+esc(PERAN_LABEL[S.acct.peran])+'</h2><p class="muted" style="max-width:60ch">Akun aktif: '+esc(S.acct.nama)+'. Server menolak permintaan ini dan tidak mengirim data apa pun, bukan hanya menyembunyikan menu.</p><div class="inline"><a class="btn pri" href="#beranda" style="text-decoration:none">Kembali ke Beranda</a><a class="btn" href="#akses" style="text-decoration:none">Lihat matriks hak akses</a></div></div>';
}
function viewBeranda(){
  const A=S.acct,L=data();
  const hero='<div class="card hero"><div class="hl"><span class="muted">Selamat datang, '+esc(A.nama)+'</span><div class="big">Trusmi <b>Performance Hub</b></div><p class="muted">Susun, impor, dan pantau KPI '+(A.peran==='holding'?'seluruh KCP dan Holding RSP':'KCP '+esc(A.kcp))+' di satu tempat.</p><div class="pills"><span class="pill">'+ico('check')+'Struktur seragam</span><span class="pill">'+ico('lock')+'Akses per KCP</span><span class="pill">'+ico('upload')+'Impor Excel</span></div></div><div class="hr"><img src="'+HERO_SRC+'" alt=""></div></div>';
  if(!L.length)return hero+stateEmpty('Belum ada data di wilayah akses Anda.');
  const st=stats(L,S.mi),need=L.filter(e=>score(e,S.mi).state!=='ok').length;
  const tiles='<div class="grid g4">'
   +tile('KPI siap',fmt(st.siap,0)+' dari '+st.n,'karyawan berstatus Siap','sc-siap','check')
   +tile('Perlu tindakan',fmt(need,0),'belum punya nilai akhir '+MONTHS[S.mi],'sc-need','alert')
   +tile('Realisasi '+MONTHS[S.mi],st.siapItems?fmt(st.filled/st.siapItems*100,0)+'%':'-',st.filled+' dari '+st.siapItems+' KPI siap terisi','sc-real','clock')
   +tile('Rata-rata nilai akhir',st.avgScore===null?'-':fmt(st.avgScore,1)+'%','dari '+st.scores.length+' karyawan bernilai lengkap','sc-nilai','chart')+'</div>';
  const ql=[['impor','Impor dari Excel','Indikator, target, dan aktual','upload'],['form','Input KPI','Susun atau isi realisasi','edit'],[A.peran==='holding'?'holding':(A.peran==='kepala'?'manajemen':'operasional'),A.peran==='holding'?'Dashboard Holding':(A.peran==='kepala'?'Dashboard Manajemen':'Dashboard Operasional'),'Ringkasan dan rincian','grid']];
  const q='<div class="card"><h2>Akses cepat</h2><p class="hint">Pintasan sesuai peran Anda.</p><div class="qlinks">'+ql.map(x=>'<a class="qlink" href="#'+x[0]+'" style="text-decoration:none"><span class="ti">'+ico(x[3])+'</span><span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span></a>').join('')+'</div></div>';
  const acc='<div class="card"><h2>Akun dan hak akses Anda</h2><p class="hint">Ganti akun lewat tombol Keluar di kanan atas, lalu masuk dengan PIN akun lain.</p><dl class="kv"><dt>Akun</dt><dd>'+esc(A.nama)+'</dd><dt>Peran</dt><dd>'+esc(PERAN_LABEL[A.peran])+'</dd><dt>KCP yang bisa dilihat</dt><dd>'+scopeKcps(A).map(unitLabel).join(', ')+'</dd><dt>KCP yang bisa diinput</dt><dd>'+UNITS.filter(k=>canWriteKcp(A,k)).map(unitLabel).join(', ')+'</dd><dt>Ubah indikator dan bobot</dt><dd>'+(canEditDefs(A)?'Ya':'Tidak, hanya HR Holding')+'</dd><dt>Dashboard</dt><dd>'+['operasional','manajemen','holding'].filter(r=>canView(A,r)).map(r=>(ROUTES.find(x=>x[0]===r)||[])[1]).join(', ')+'</dd></dl></div>';
  return hero+tiles+q+acc;
}


// ---------- Keluar-masuk dan mutasi: tampilan ----------
const canKelola=(a,k)=>a.peran==='holding'||(a.peran==='hr'&&a.kcp===k);
const ALASAN_KELUAR=['Resign','Kontrak berakhir','PHK','Pensiun','Meninggal dunia','Lainnya'];
const ALASAN_CUTI=['Cuti panjang','Sakit','Studi atau tugas luar','Lainnya'];
const MUT_ST_LBL={diajukan:['warn','Menunggu HR Holding'],disetujui:['warn','Menunggu HR KCP tujuan'],selesai:['ok','Selesai'],ditolak:['bad','Ditolak']};
const firstOfMonth=()=>toIso(new Date(YEAR,MONTH0+S.mi,1));
const tglLap=()=>{const d=new Date(YEAR,MONTH0+S.mi+1,0);return d.getDate()+' '+BLN[d.getMonth()]+' '+d.getFullYear()};
function kerjaChip(e){
  const st=statusKerja(e,S.mi);
  if(st==='belum')return '<span class="chip neu">Mulai '+esc(fmtTgl(e.masuk))+'</span>';
  if(st==='keluar')return '<span class="chip neu">Keluar '+esc(fmtTgl(e.keluar))+'</span>';
  if(st==='cuti')return '<span class="chip warn">Nonaktif sementara</span>';
  if(st==='pindah')return '<span class="chip neu">Pindah ke '+esc(e.pindah.ke)+'</span>';
  if(e.keluar)return '<span class="chip warn">Keluar '+esc(fmtTgl(e.keluar))+'</span>';
  if(e.pindah)return '<span class="chip warn">Pindah '+esc(fmtTgl(e.pindah.efektif))+'</span>';
  if(e.masuk&&monthIdx(e.masuk)===S.mi)return '<span class="chip ok">Baru '+esc(fmtTgl(e.masuk))+'</span>';
  return '<span class="chip ok">Aktif</span>';
}
function kerjaCounts(list){const c={aktif:0,keluar:0,cuti:0,belum:0,pindah:0};list.forEach(e=>{c[statusKerja(e,S.mi)]++});return c}
function mutVisible(m,a){return a.peran==='holding'||a.kcp===m.dari.kcp||a.kcp===m.ke.kcp}
function mutPending(){const a=S.acct;return (S.mut||[]).filter(m=>a.peran==='holding'?m.st==='diajukan':(a.peran==='hr'&&m.st==='disetujui'&&m.ke.kcp===a.kcp)).length}
const mutPendTxt=()=>{const n=S.emps?mutPending():0;return n?' ('+n+')':''};
// ---- modal ----
function mxOpen(mode,id,extra){
  const e=id?S.emps.find(x=>x.id===id):null;
  const f=Object.assign({},extra||{});
  if(mode==='tambah'){f.unit=S.acct.peran==='holding'?(S.ku&&UNITS.includes(S.ku)?S.ku:KCPS[0]):S.acct.kcp;f.dept='';f.nama='';f.des='';f.masuk=firstOfMonth()}
  if(mode==='mutasi'&&e){f.tuj=UNITS.find(k=>k!==e.kcp);f.desb=e.jabatan;f.efek=firstOfMonth();f.alasan=''}
  if(mode==='nonaktif'&&e){f.jenis='keluar';f.tgl=toIso(new Date(YEAR,MONTH0+S.mi+1,0));f.sampai='';f.alk=ALASAN_KELUAR[0]}
  S.mx={mode,id:id||null,f,err:[],opener:document.activeElement};mxRender(true);
}
function mxClose(){const o=S.mx&&S.mx.opener;S.mx=null;const m=$('mxmodal');if(m){m.hidden=true;$('mx-card').innerHTML=''}document.body.classList.remove('fmlock');if(o&&document.contains(o))o.focus()}
function mxRead(){if(!S.mx)return;['unit','dept','nama','des','masuk','tuj','desb','efek','alasan','tgl','sampai','alk','note'].forEach(k=>{const n=$('mx-'+k);if(n)S.mx.f[k]=n.value})}
const mxOpt=(list,cur)=>list.map(o=>'<option value="'+esc(o[0])+'"'+(o[0]===cur?' selected':'')+'>'+esc(o[1])+'</option>').join('');
const mxField=(id,label,inner,hint)=>'<span class="field"><label for="mx-'+id+'">'+label+'</label>'+inner+(hint?'<span class="unit">'+hint+'</span>':'')+'</span>';
function histLine(h){
  const d=h.tgl?'<span class="num">'+esc(fmtTgl(h.tgl))+'</span> ':'';
  if(h.t==='masuk')return d+'Masuk di '+esc(h.kcp)+' sebagai '+esc(h.jabatan);
  if(h.t==='keluar')return d+'Keluar ('+esc(h.alasan)+')';
  if(h.t==='cuti')return d+'Nonaktif sementara ('+esc(h.alasan)+'), sampai '+(h.sampai?esc(fmtTgl(h.sampai)):'belum ditentukan');
  if(h.t==='aktif')return d+'Diaktifkan kembali';
  if(h.t==='mutasi')return d+(h.same?'Pindah posisi: '+esc(h.jabDari)+' menjadi '+esc(h.jabatan):'Mutasi '+esc(h.dari)+' ke '+esc(h.ke)+' ('+esc(h.jabatan)+')');
  return esc(h.t);
}
function mxHead(e,sub){
  return '<div class="mxh"><div><h2 id="mx-t">'+esc(e?e.nama:'Tambah karyawan')+'</h2><p class="unit">'+(e?esc(e.id)+' &middot; '+esc(e.jabatan)+' &middot; '+esc(unitLabel(e.kcp)):esc(sub||''))+'</p></div><button class="btn sm" type="button" data-action="mx-close" aria-label="Tutup">Tutup</button></div>';
}
function mxPrevTambah(f){
  const nm=normNama(f.des);if(!nm)return '<p class="unit">Isi designation untuk melihat usulan rumpun dan level.</p>';
  const kc=f.unit||KCPS[0],di=desigInfo(nm,S.override,kc);
  return '<div class="inline" style="gap:6px"><span class="unit">Usulan dari designation:</span><span class="chip '+(di.r?'ok':'warn')+'">'+esc(di.r||'Rumpun belum dipetakan')+'</span><span class="chip '+(di.l?'ok':'warn')+'">'+esc(di.l||'Level belum dipetakan')+'</span><span class="chip neu">Wajib KPI: '+(di.w===1?'Ya':'Tidak')+'</span></div>';
}
function mxPrevMutasi(e,f){
  const ef=isoDate(f.efek);if(!ef)return '<p class="unit">Isi tanggal efektif.</p>';
  const mi=monthIdx(f.efek);if(mi<0||mi>=MONTHS.length)return '<p class="unit">Efektif di '+esc(monthLbl(mi))+', di luar periode yang tampil di mockup ini.</p>';
  const ws=weeksOf(mi),a=ef.getTime(),oldN=ws.filter(w=>!(w.s.getTime()>=a)).length,newN=ws.filter(w=>!(w.e.getTime()+DAY-1<a)).length;
  const sama=f.tuj===e.kcp;
  return '<p class="unit">Nilai '+esc(monthName(mi))+' dibagi per minggu: '+(sama?'posisi lama ':esc(e.kcp)+' ')+'<b>'+oldN+' dari '+ws.length+'</b>, '+(sama?'posisi baru ':esc(f.tuj||'tujuan')+' ')+'<b>'+newN+' dari '+ws.length+'</b> minggu. Realisasi sebelum tanggal efektif tetap di '+(sama?'posisi lama':esc(e.kcp))+'.</p>';
}
function mxPrevNon(f){
  if(f.jenis==='cuti')return '<p class="unit">Periode yang tercakup dikecualikan dari penilaian dan pembagi rasio, bukan dihitung nol.</p>';
  const k=monthIdx(f.tgl);if(k===null)return '<p class="unit">Isi tanggal terakhir bekerja.</p>';
  return '<p class="unit">Keluar dari pembagi rasio dan hitungan kepatuhan mulai '+esc(monthLbl(k+1))+'. Data lama tetap tersimpan. Nilai akhir pribadi tidak dihitung kecuali HR memutuskan lain.</p>';
}
function mxRender(focus){
  const m=$('mxmodal'),c=$('mx-card');if(!S.mx||!m){return}
  const X=S.mx,f=X.f,e=X.id?S.emps.find(x=>x.id===X.id):null,hold=S.acct.peran==='holding';
  let h='',first='';
  const err=X.err&&X.err.length?'<div class="callout bad" role="alert" id="mx-err"><ul class="imperr">'+X.err.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'';
  const foot=(ok,lbl)=>'<div class="inline mxf"><button class="btn pri" type="button" data-action="mx-save">'+lbl+'</button><button class="btn" type="button" data-action="'+(ok||'mx-close')+'">Batal</button></div>';
  if(X.mode==='tambah'){
    const units=hold?mxField('unit','KCP atau Holding','<select id="mx-unit">'+mxOpt(UNITS.map(k=>[k,unitLabel(k)]),f.unit)+'</select>'):mxField('unit','KCP','<input id="mx-unit" value="'+esc(f.unit)+'" readonly>');
    const known=[...new Set(desigRows().map(x=>x.label))].sort();
    h=mxHead(null,'Karyawan baru masuk')+err+units
     +(f.unit==='RSP'&&S.depts.length?mxField('dept','Departemen (boleh kosong)','<select id="mx-dept"><option value="">Belum ditetapkan</option>'+S.depts.map(d=>'<option value="'+esc(d.id)+'"'+(f.dept===d.id?' selected':'')+'>'+esc(d.nama)+'</option>').join('')+'</select>'):'')
     +mxField('nama','Nama','<input id="mx-nama" type="text" maxlength="80" autocomplete="off" value="'+esc(f.nama)+'">')
     +mxField('des','Designation','<input id="mx-des" type="text" list="mx-dl" maxlength="80" autocomplete="off" value="'+esc(f.des)+'"><datalist id="mx-dl">'+known.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>')
     +mxField('masuk','Tanggal masuk','<input id="mx-masuk" type="date" value="'+esc(f.masuk)+'">','Dinilai proporsional sejak tanggal ini. Minggu sebelum masuk tidak dihitung.')
     +'<div id="mx-prev">'+mxPrevTambah(f)+'</div>'
     +'<p class="unit">ID dibuat otomatis. Setelah disimpan, susun KPI di Input KPI lalu ajukan ke HR Holding.</p>'
     +foot(null,'Simpan karyawan');first='mx-nama';
  }else if(X.mode==='kelola'&&e){
    const can=canKelola(S.acct,e.kcp),hist=(e.hist&&e.hist.length?e.hist:[{t:'masuk',kcp:e.kcp,jabatan:e.jabatan,tgl:e.masuk||''}]);
    const mb=mutBy(e);
    let acts='';
    if(e.pindah)acts='<p class="unit">Sudah pindah ke '+esc(e.pindah.ke)+' mulai '+esc(fmtTgl(e.pindah.efektif))+'. Kelola di catatan barunya ('+esc(e.ke)+').</p>';
    else if(!can)acts='<p class="unit">Hanya HR KCP unit ini dan HR Holding yang bisa mengubah.</p>';
    else{
      acts='<div class="inline">'
       +'<button class="btn" type="button" data-action="mx-to" data-m="mutasi"'+(e.keluar||e.cuti||mb?' disabled':'')+'>Mutasi atau pindah posisi</button>'
       +((e.keluar||e.cuti)?'<button class="btn" type="button" data-action="mx-react">Aktifkan kembali</button>':'<button class="btn danger" type="button" data-action="mx-to" data-m="nonaktif">Nonaktifkan</button>')+'</div>'
       +(mb?'<p class="unit">Mutasi berjalan: '+esc(mb.dari.kcp)+' ke '+esc(mb.ke.kcp)+' ('+esc(MUT_ST_LBL[mb.st][1])+').</p>':'');
    }
    h=mxHead(e)+'<div class="inline" style="gap:8px">'+kerjaChip(e)+(e.masuk?'<span class="unit">Masuk '+esc(fmtTgl(e.masuk))+'</span>':'')+'</div>'
     +acts+'<h3 style="margin:4px 0 0">Riwayat penempatan</h3><ul class="tl">'+hist.map(x=>'<li>'+histLine(x)+'</li>').join('')+'</ul>';first='mx-close-b';
  }else if(X.mode==='mutasi'&&e){
    const opts=[[e.kcp,unitLabel(e.kcp)+' (unit sama, pindah posisi)']].concat(UNITS.filter(k=>k!==e.kcp).map(k=>[k,unitLabel(k)]));
    h=mxHead(e)+'<h3 style="margin:0">Mutasi atau pindah posisi</h3>'+err
     +mxField('tuj','Unit tujuan','<select id="mx-tuj">'+mxOpt(opts,f.tuj)+'</select>')
     +mxField('desb','Designation di tujuan','<input id="mx-desb" type="text" list="mx-dl" maxlength="80" autocomplete="off" value="'+esc(f.desb)+'"><datalist id="mx-dl">'+[...new Set(desigRows().map(x=>x.label))].sort().map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>')
     +mxField('efek','Tanggal efektif','<input id="mx-efek" type="date" value="'+esc(f.efek)+'">')
     +mxField('alasan','Alasan','<textarea id="mx-alasan" rows="2" maxlength="200">'+esc(f.alasan)+'</textarea>')
     +'<div id="mx-prev">'+mxPrevMutasi(e,f)+'</div>'
     +'<p class="unit">'+(hold?'Diajukan HR Holding, langsung disetujui.':'HR Holding menyetujui')+(f.tuj===e.kcp?'. Selesai begitu disetujui.':(hold?', lalu HR KCP tujuan menerima.':', lalu HR KCP tujuan menerima.'))+' Kepala KCP asal dan tujuan hanya mendapat pemberitahuan. KPI lama diakhiri, KPI baru diajukan dari awal.</p>'
     +foot('mx-back',hold?'Setujui dan kirim':'Ajukan mutasi');first='mx-tuj';
  }else if(X.mode==='nonaktif'&&e){
    h=mxHead(e)+'<h3 style="margin:0">Nonaktifkan karyawan</h3>'+err
     +'<div class="seg" role="group" aria-label="Jenis"><button type="button" data-action="mx-jenis" data-v="keluar" aria-pressed="'+(f.jenis==='keluar')+'">Keluar</button><button type="button" data-action="mx-jenis" data-v="cuti" aria-pressed="'+(f.jenis==='cuti')+'">Nonaktif sementara</button></div>'
     +mxField('tgl',f.jenis==='keluar'?'Tanggal terakhir bekerja':'Mulai nonaktif','<input id="mx-tgl" type="date" value="'+esc(f.tgl)+'">')
     +(f.jenis==='cuti'?mxField('sampai','Sampai (boleh kosong)','<input id="mx-sampai" type="date" value="'+esc(f.sampai)+'">'):'')
     +mxField('alk','Alasan','<select id="mx-alk">'+mxOpt((f.jenis==='keluar'?ALASAN_KELUAR:ALASAN_CUTI).map(x=>[x,x]),f.alk)+'</select>')
     +'<div id="mx-prev">'+mxPrevNon(f)+'</div>'
     +foot('mx-back','Nonaktifkan');first='mx-tgl';
  }else if(X.mode==='tolak'){
    const mm=(S.mut||[]).find(x=>x.id===X.id);
    h='<div class="mxh"><div><h2 id="mx-t">Tolak mutasi</h2><p class="unit">'+esc(mm?mm.nama+', '+mm.dari.kcp+' ke '+mm.ke.kcp:'')+'</p></div></div>'+err
     +mxField('note','Catatan untuk HR KCP asal (wajib)','<textarea id="mx-note" rows="3" maxlength="200">'+esc(f.note||'')+'</textarea>')
     +foot(null,'Tolak mutasi');first='mx-note';
  }else{mxClose();return}
  c.innerHTML=h;m.hidden=false;document.body.classList.add('fmlock');
  const cb=c.querySelector('[data-action="mx-close"]');if(cb)cb.id='mx-close-b';
  if(focus){const n=$(first);if(n)n.focus()}
}
function mxPrevRefresh(){
  if(!S.mx)return;mxRead();const X=S.mx,e=X.id?S.emps.find(x=>x.id===X.id):null,p=$('mx-prev');if(!p)return;
  if(X.mode==='tambah')p.innerHTML=mxPrevTambah(X.f);else if(X.mode==='mutasi'&&e)p.innerHTML=mxPrevMutasi(e,X.f);else if(X.mode==='nonaktif')p.innerHTML=mxPrevNon(X.f);
}
function mxSave(){
  mxRead();const X=S.mx,f=X.f,A=S.acct,e=X.id?S.emps.find(x=>x.id===X.id):null,by=A.peran==='holding'?'HR Holding':'HR '+A.kcp;
  X.err=[];
  if(X.mode==='tambah'){
    const kc=A.peran==='holding'?(UNITS.includes(f.unit)?f.unit:KCPS[0]):A.kcp,nm=normNama(f.nama),dg=normNama(f.des);
    if(!canKelola(A,kc))X.err.push('Akses ditolak: akun Anda tidak boleh menambah karyawan di '+kc+'.');
    if(nm.length<2)X.err.push('Isi nama karyawan.');
    if(!dg)X.err.push('Isi designation.');
    if(!isoDate(f.masuk))X.err.push('Isi tanggal masuk.');
    if(nm&&dg&&S.emps.some(x=>x.kcp===kc&&x.nama.trim().toLowerCase()===nm.toLowerCase()&&keyOf(x.jabatan)===keyOf(dg)&&!x.pindah))X.err.push('Karyawan dengan nama dan designation yang sama sudah ada di '+kc+'.');
    if(X.err.length){mxRender();return}
    const dp=kc==='RSP'&&f.dept&&S.depts.some(d=>d.id===f.dept)?f.dept:null,ne=addEmp(kc,nm,dg,f.masuk,by,'',dp);persist();mxClose();render();
    toast('Karyawan ditambahkan ('+ne.id+'). Susun KPI di Input KPI lalu ajukan ke HR Holding.');return;
  }
  if(X.mode==='mutasi'&&e){
    if(!canKelola(A,e.kcp)){X.err=['Akses ditolak.'];mxRender();return}
    X.err=mutProblems(e,f);if(X.err.length){mxRender();return}
    const m=mutAjukan(e,f,A);persist();mxClose();render();
    toast(m.st==='selesai'?'Pindah posisi disetujui. Catatan baru '+m.baruId+' dibuat.':(A.peran==='holding'?'Mutasi disetujui. Menunggu HR '+m.ke.kcp+' menerima.':'Mutasi diajukan ke HR Holding.'));return;
  }
  if(X.mode==='nonaktif'&&e){
    if(!canKelola(A,e.kcp)){X.err=['Akses ditolak.'];mxRender();return}
    const d=isoDate(f.tgl),s=f.sampai?isoDate(f.sampai):null;
    if(!d)X.err.push('Isi tanggal.');
    if(f.sampai&&!s)X.err.push('Tanggal sampai tidak terbaca.');
    if(d&&s&&s<d)X.err.push('Sampai tidak boleh sebelum tanggal mulai.');
    if(d&&e.masuk&&d<isoDate(e.masuk))X.err.push('Tanggal tidak boleh sebelum tanggal masuk.');
    if(mutBy(e))X.err.push('Ada mutasi yang berjalan untuk karyawan ini.');
    if(X.err.length){mxRender();return}
    if(f.jenis==='keluar')setKeluar(e,f.tgl,f.alk,by);else setCuti(e,f.tgl,f.sampai,f.alk,by);
    persist();mxClose();render();
    toast(f.jenis==='keluar'?e.nama+' ditandai keluar. Keluar dari pembagi rasio mulai periode berikutnya.':e.nama+' nonaktif sementara. Periodenya dikecualikan.');return;
  }
  if(X.mode==='tolak'){
    const m=(S.mut||[]).find(x=>x.id===X.id);
    if(A.peran!=='holding'||!m||m.st!=='diajukan'){X.err=['Akses ditolak.'];mxRender();return}
    if(normNama(f.note).length<3){X.err=['Catatan wajib diisi.'];mxRender();return}
    mutTolak(m,normNama(f.note));persist();mxClose();render();toast('Mutasi ditolak. Catatan dikirim ke HR '+m.dari.kcp+'.');
  }
}
function mxAction(a,b){
  const A=S.acct;
  if(a==='mx-close'){mxClose();return}
  if(a==='mx-add'){if(!(A.peran==='holding'||A.peran==='hr')){toast('Akses ditolak: hanya HR KCP dan HR Holding yang menambah karyawan.');return}mxOpen('tambah');return}
  if(a==='mx-open'){mxOpen('kelola',b.dataset.id);return}
  if(a==='mx-back'){const id=S.mx&&S.mx.id,op=S.mx&&S.mx.opener;S.mx={mode:'kelola',id,f:{},err:[],opener:op};mxRender(true);return}
  if(a==='mx-to'){const id=S.mx.id,e=S.emps.find(x=>x.id===id),op=S.mx.opener;if(!e||!canKelola(A,e.kcp)){toast('Akses ditolak.');return}mxOpen(b.dataset.m,id);S.mx.opener=op;return}
  if(a==='mx-jenis'){mxRead();S.mx.f.jenis=b.dataset.v;S.mx.f.alk=(b.dataset.v==='keluar'?ALASAN_KELUAR:ALASAN_CUTI)[0];mxRender();const n=document.querySelector('[data-action="mx-jenis"][data-v="'+b.dataset.v+'"]');if(n)n.focus();return}
  if(a==='mx-save'){mxSave();return}
  if(a==='mx-react'){
    const e=S.emps.find(x=>x.id===S.mx.id);if(!e||!canKelola(A,e.kcp)){toast('Akses ditolak.');return}
    aktifkanLagi(e,toIso(new Date()),A.peran==='holding'?'HR Holding':'HR '+A.kcp);persist();mxClose();render();toast(e.nama+' aktif kembali.');return}
  if(a==='mx-imp'){S.imp.k='mas';location.hash='#impor';return}
  const m=(S.mut||[]).find(x=>x.id===b.dataset.id);
  if(!m){return}
  if(a==='mut-ok'){if(A.peran!=='holding'||m.st!=='diajukan'){toast('Akses ditolak.');return}mutSetuju(m,A);persist();render();toast(m.st==='selesai'?'Pindah posisi disetujui. Catatan baru dibuat.':'Mutasi disetujui. Menunggu HR '+m.ke.kcp+' menerima.');return}
  if(a==='mut-no'){if(A.peran!=='holding'||m.st!=='diajukan'){toast('Akses ditolak.');return}S.mx={mode:'tolak',id:m.id,f:{},err:[],opener:b};mxRender(true);return}
  if(a==='mut-in'){if(!((A.peran==='hr'&&A.kcp===m.ke.kcp)||(A.peran==='holding'&&m.ke.kcp==='RSP'))||m.st!=='disetujui'){toast('Akses ditolak: hanya HR KCP tujuan yang menerima.');return}mutTerima(m);persist();render();toast('Mutasi diterima. '+m.nama+' tercatat di '+m.ke.kcp+' mulai '+fmtTgl(m.efektif)+'.');return}
  if(a==='mut-cancel'){if(!(A.peran==='hr'&&A.kcp===m.dari.kcp)||m.st!=='diajukan'){toast('Akses ditolak.');return}S.mut=S.mut.filter(x=>x.id!==m.id);persist();render();toast('Pengajuan mutasi dibatalkan.');return}
}
function mutCardHtml(){
  const A=S.acct,L=(S.mut||[]).filter(m=>mutVisible(m,A)).slice().reverse();
  if(!L.length)return '';
  const rows=L.slice(0,10).map(m=>{
    const st=MUT_ST_LBL[m.st];let act='';
    if(A.peran==='holding'&&m.st==='diajukan')act='<button class="btn sm pri" data-action="mut-ok" data-id="'+m.id+'">Setujui</button> <button class="btn sm" data-action="mut-no" data-id="'+m.id+'">Tolak</button>';
    else if(m.st==='disetujui'&&((A.peran==='hr'&&A.kcp===m.ke.kcp)||(A.peran==='holding'&&m.ke.kcp==='RSP')))act='<button class="btn sm pri" data-action="mut-in" data-id="'+m.id+'">Terima</button>';
    else if(A.peran==='hr'&&m.st==='diajukan'&&A.kcp===m.dari.kcp)act='<button class="btn sm" data-action="mut-cancel" data-id="'+m.id+'">Batalkan</button>';
    else if(A.peran==='kepala'&&m.st!=='ditolak')act='<span class="unit">Pemberitahuan</span>';
    const sama=m.dari.kcp===m.ke.kcp;
    return '<tr><td><strong>'+esc(m.nama)+'</strong></td><td>'+(sama?esc(m.dari.kcp)+': '+esc(m.dari.jabatan)+' ke '+esc(m.ke.jabatan):esc(m.dari.kcp)+' ke '+esc(m.ke.kcp))+'</td><td class="num">'+esc(fmtTgl(m.efektif))+'</td><td><span class="chip '+st[0]+'">'+esc(st[1])+'</span>'+(m.st==='ditolak'&&m.note?' <span class="unit">'+esc(m.note)+'</span>':'')+'</td><td>'+act+'</td></tr>';
  }).join('');
  return '<div class="card"><h2>Mutasi dan pindah posisi</h2><p class="hint">HR KCP asal mengajukan, HR Holding menyetujui, HR KCP tujuan menerima. Kepala KCP hanya mendapat pemberitahuan.</p><div class="tw"><table><caption class="sr">Mutasi</caption><thead><tr><th>Karyawan</th><th>Perpindahan</th><th>Efektif</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}
document.addEventListener('input',ev=>{const t=ev.target;if(S.mx&&t&&t.id&&t.id.startsWith('mx-')){if(t.id==='mx-unit'||t.id==='mx-des'||t.id==='mx-desb'||t.id==='mx-efek'||t.id==='mx-tgl')mxPrevRefresh()}});
document.addEventListener('change',ev=>{const t=ev.target;if(S.mx&&t&&t.id&&t.id.startsWith('mx-')){if(t.id==='mx-unit'&&S.mx.mode==='tambah'){mxRead();mxRender();const n=$('mx-unit');if(n)n.focus();return}mxPrevRefresh()}});
document.addEventListener('click',ev=>{if(S.mx&&ev.target&&ev.target.id==='mxmodal')mxClose()});
document.addEventListener('keydown',ev=>{
  if(!S.mx)return;
  if(ev.key==='Escape'){ev.preventDefault();mxClose();return}
  if(ev.key==='Tab'){const p=$('mx-card');if(!p)return;const f=[...p.querySelectorAll('button,a[href],input,select,textarea')].filter(x=>!x.disabled&&!x.readOnly&&x.offsetParent!==null);if(!f.length)return;const first=f[0],last=f[f.length-1];
    if(!p.contains(document.activeElement)||(ev.shiftKey&&document.activeElement===first)){ev.preventDefault();(ev.shiftKey?last:first).focus()}
    else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}}
});

// ---------- master karyawan, Holding RSP ----------
const K_PAGE=50;
const keyOf=d=>normDesig(d);
function unitSummary(list){
  return UNITS.filter(k=>canReadKcp(S.acct,k)).map(k=>{const l=list.filter(e=>e.kcp===k);const w=kpiEmps(l).length;
    return {k,tot:l.length,w,tidak:l.length-w,nomap:kpiEmps(l).filter(e=>!e.rumpun).length}});
}
function kFiltered(){
  let r=allRaw();
  if(S.kg==='aktif')r=r.filter(e=>aktifDi(e,S.mi));else if(S.kg!=='semua')r=r.filter(e=>statusKerja(e,S.mi)===S.kg);
  const ku=(S.ku==='semua'||canReadKcp(S.acct,S.ku))?S.ku:'semua';
  if(ku!=='semua')r=r.filter(e=>e.kcp===ku);
  if(S.kw==='ya')r=r.filter(e=>e.wajib!==false);
  if(S.kw==='tidak')r=r.filter(e=>e.wajib===false);
  if(S.kr!=='semua')r=r.filter(e=>rumpunOf(e)===S.kr);
  if(S.kl!=='semua')r=r.filter(e=>levelOf(e)===S.kl);
  if(S.ks!=='semua')r=r.filter(e=>empStatus(e)===S.ks);
  if(S.kq.trim()){const q=S.kq.trim().toLowerCase();r=r.filter(e=>(e.nama+' '+e.jabatan).toLowerCase().includes(q))}
  return r;
}
function renderKTable(){
  const host=$('k-table');if(!host)return;
  const r=kFiltered(),n=r.length,pages=Math.max(1,Math.ceil(n/K_PAGE));
  if(S.kpage>=pages)S.kpage=pages-1;if(S.kpage<0)S.kpage=0;
  const a=S.kpage*K_PAGE,sl=r.slice(a,a+K_PAGE),hold=S.acct.peran==='holding',multi=scopeKcps(S.acct).length>1;
  const canAll=r.length>0&&r.every(e=>canSetWajib(S.acct,e.kcp));
  const bulk='<div class="inline" style="margin-bottom:10px"><span class="unit">'+n+' karyawan sesuai filter.</span>'
    +'<button class="btn sm" data-action="k-bulk" data-v="1"'+(canAll?'':' disabled')+'>Set Wajib KPI = Ya untuk '+n+' hasil</button>'
    +'<button class="btn sm" data-action="k-bulk" data-v="0"'+(canAll?'':' disabled')+'>Set Wajib KPI = Tidak untuk '+n+' hasil</button></div>';
  if(!n){host.innerHTML=bulk+'<div class="state"><p class="muted">Tidak ada karyawan yang cocok dengan filter ini.</p><button class="btn" data-action="k-reset">Hapus filter</button></div>';return}
  const rows=sl.map(e=>{
    const can=canSetWajib(S.acct,e.kcp);
    const dep=e.kcp==='RSP'?(hold&&S.depts.length?'<select data-edept="'+esc(e.id)+'" aria-label="Departemen '+esc(e.nama)+'"><option value="">Belum ditetapkan</option>'+S.depts.map(d=>'<option value="'+d.id+'"'+(e.dept===d.id?' selected':'')+'>'+esc(d.nama)+'</option>').join('')+'</select>':esc(deptName(e.dept)||'Belum ditetapkan')):'<span class="muted">-</span>';
    return '<tr><td>'+esc(e.nama)+(e.lintas?' <span class="chip neu">Lintas KCP</span>':'')+'</td><td>'+esc(e.jabatan)+(e.pjs?' <span class="chip neu" title="Penjabat Sementara">PJS</span>':'')+'</td>'+(multi?'<td>'+esc(unitLabel(e.kcp))+'</td>':'')+(hold?'<td>'+dep+'</td>':'')+'<td>'+(levelOf(e)==='Belum dipetakan'?'<span class="chip warn">Belum dipetakan</span>':esc(levelOf(e)))+'</td><td>'+(e.rumpun?esc(e.rumpun):'<span class="chip warn">Belum dipetakan</span>')+'</td>'
     +'<td><label class="chkl"><input type="checkbox" class="chk" data-wajib="'+esc(e.id)+'"'+(e.wajib!==false?' checked':'')+(can?'':' disabled')+' aria-label="Wajib KPI untuk '+esc(e.nama)+'"><span>'+(e.wajib!==false?'Ya':'Tidak')+'</span></label></td>'
     +'<td>'+kerjaChip(e)+'</td><td><button class="btn sm" data-action="mx-open" data-id="'+esc(e.id)+'" aria-label="'+(canKelola(S.acct,e.kcp)?'Kelola ':'Riwayat ')+esc(e.nama)+'">'+(canKelola(S.acct,e.kcp)?'Kelola':'Riwayat')+'</button></td></tr>'}).join('');
  host.innerHTML=bulk+'<div class="tw"><table><caption class="sr">Master karyawan</caption><thead><tr><th>Nama</th><th>Designation</th>'+(multi?'<th>Unit</th>':'')+''+(hold?'<th>Departemen (RSP)</th>':'')+'<th>Level</th><th>Rumpun KPI</th><th>Wajib KPI</th><th>Status kerja</th><th>Aksi</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
   +'<div class="inline" style="margin-top:10px"><span class="unit">Menampilkan '+(a+1)+' sampai '+(a+sl.length)+' dari '+n+'.</span><button class="btn sm" data-action="kpage" data-d="-1"'+(S.kpage<=0?' disabled':'')+'>Sebelumnya</button><button class="btn sm" data-action="kpage" data-d="1"'+(S.kpage>=pages-1?' disabled':'')+'>Berikutnya</button><span class="unit">Halaman '+(S.kpage+1)+' dari '+pages+'</span></div>';
}
function desigRows(){
  const g={};
  allData().forEach(e=>{const k=keyOf(e.jabatan);if(!k)return;const o=g[k]||(g[k]={key:k,label:String(e.jabatan).trim().replace(/^PJS\.?\s+/i,''),n:0,nw:0});o.n++;if(e.wajib!==false)o.nw++});
  return Object.values(g).map(o=>Object.assign(o,{info:desigInfo(o.label,S.override,S.acct.peran==='holding'?null:S.acct.kcp)}));
}
function applyMap(key,patch){
  const hold=S.acct.peran==='holding',kc=hold?null:S.acct.kcp,sk=hold?key:key+'@'+kc;
  const cur=desigInfo(key,S.override,kc);
  S.override[sk]={r:patch.r!==undefined?patch.r:cur.r,w:patch.w!==undefined?patch.w:cur.w,l:patch.l!==undefined?patch.l:cur.l,s:'dikonfirmasi'};
  S.emps.forEach(e=>{if(keyOf(e.jabatan)===key&&(hold||e.kcp===kc)){e.rumpun=S.override[sk].r;e.level=S.override[sk].l;if(!e.wm)e.wajib=S.override[sk].w===1}});
  persist();render();
}
function mapCardHtml(){
  const hold=canMap(S.acct),all=desigRows();
  const pending=all.filter(x=>x.info.s==='konfirmasi'),nPend=pending.reduce((s,x)=>s+x.n,0),noR=all.filter(x=>!x.info.r),nNoR=noR.reduce((s,x)=>s+x.n,0);
  const show=(S.kmap==='semua'?all:pending).slice().sort((a,b)=>(a.info.s==='konfirmasi'?0:1)-(b.info.s==='konfirmasi'?0:1)||b.n-a.n||a.label.localeCompare(b.label));
  const chip=s=>s==='jelas'?'<span class="chip ok">Jelas</span>':(s==='dikonfirmasi'?'<span class="chip ok">Dikonfirmasi</span>':'<span class="chip warn">Perlu konfirmasi</span>');
  const rows=show.map(x=>{
    const r=x.info.r||'Belum dipetakan';
    const selR=hold?'<select data-map="r" data-key="'+esc(x.key)+'" aria-label="Rumpun untuk '+esc(x.label)+'">'+RUMPUN_ALL.map(o=>'<option'+(o===r?' selected':'')+'>'+o+'</option>').join('')+'</select>':esc(r);
    const lv=x.info.l||'Belum dipetakan',selL=hold?'<select data-map="l" data-key="'+esc(x.key)+'" aria-label="Level untuk '+esc(x.label)+'">'+LEVEL_ALL.map(o=>'<option'+(o===lv?' selected':'')+'>'+o+'</option>').join('')+'</select>':esc(lv);
    const selW=hold?'<select data-map="w" data-key="'+esc(x.key)+'" aria-label="Wajib KPI untuk '+esc(x.label)+'"><option value="1"'+(x.info.w===1?' selected':'')+'>Ya</option><option value="0"'+(x.info.w===1?'':' selected')+'>Tidak</option></select>':(x.info.w===1?'Ya':'Tidak');
    return '<tr><td><strong>'+esc(x.label)+'</strong><span class="unit" title="'+esc(x.info.note)+'">'+esc(x.info.note)+'</span></td><td class="r num">'+x.n+'</td><td>'+selR+'</td><td>'+selL+'</td><td>'+selW+'</td><td>'+chip(x.info.s)+'</td><td>'+(hold&&x.info.s==='konfirmasi'?'<button class="btn sm" data-action="map-ok" data-key="'+esc(x.key)+'" aria-label="Konfirmasi '+esc(x.label)+'">Konfirmasi</button>':'')+'</td></tr>'}).join('');
  return '<div class="card"><h2>Pemetaan designation ke rumpun dan level</h2><p class="hint">Pemetaan awal dari nama designation (ASUMSI). '+(S.acct.peran==='holding'?'Ubah dan konfirmasi untuk semua unit.':'Konfirmasi berlaku untuk KCP Anda saja.')+'</p>'
   +'<p style="margin-bottom:10px"><span class="chip ok">'+(all.length-pending.length)+' designation jelas atau dikonfirmasi</span> <span class="chip '+(pending.length?'warn':'neu')+'">'+pending.length+' perlu konfirmasi ('+nPend+' karyawan)</span> <span class="chip '+(nNoR?'warn':'neu')+'">'+nNoR+' karyawan belum punya rumpun</span></p>'
   +'<div class="filters"><span class="field"><label for="k-mapf">Tampilkan</label><select id="k-mapf"><option value="perlu"'+(S.kmap!=='semua'?' selected':'')+'>Hanya yang perlu konfirmasi</option><option value="semua"'+(S.kmap==='semua'?' selected':'')+'>Semua designation</option></select></span></div>'
   +(show.length?'<div class="tw"><table class="maptab"><caption class="sr">Pemetaan designation</caption><thead><tr><th>Designation</th><th class="r">Karyawan</th><th>Rumpun KPI</th><th>Level (ASUMSI)</th><th>Wajib KPI</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="state"><p class="muted">Tidak ada designation yang perlu dikonfirmasi.</p></div>')+'</div>';
}
function dqCardHtml(){return '';
  const q=DQ,mism=Object.keys(q.mism).map(k=>k+' '+q.mism[k][0]+' dari '+q.mism[k][1]).join(', ');
  const bo=Object.keys(q.blankold).map(k=>k+' '+q.blankold[k]).join(', '),bd=Object.keys(q.blankdep).map(k=>k+' '+q.blankdep[k]).join(', ');
  const li=a=>'<li>'+a+'</li>';
  return '<div class="card"><h2>Catatan data file plotting</h2><p class="hint">Temuan pemeriksaan file dan statusnya.</p><ul style="margin:0;padding-left:20px;display:grid;gap:6px">'
   +li('<span class="chip ok">Dikonfirmasi</span> Satu baris ganda di MIND dihapus. Satu orang bertugas di dua KCP (TRSM dan FARID): kedua baris dipertahankan dan ditandai Lintas KCP, dihitung satu kali di baris Total.')
   +li('<span class="chip ok">Dikonfirmasi</span> Satu salah ketik designation diperbaiki menjadi "Tukang Listrik". "Magot (Helper)" adalah posisi yang benar.')
   +li('<span class="chip warn">Terbuka</span> Designation (Baru) berbeda dari Designation lama: '+esc(mism)+'. Sistem memakai Designation (Baru) (ASUMSI).')
   +li('<span class="chip warn">Terbuka</span> Designation lama kosong: '+esc(bo)+'. Departemen lama kosong: '+esc(bd)+'. Satu baris TRSM tidak punya Head Cabang dan tidak punya data lama.')
   +li(q.ws+' designation punya spasi berlebih, dirapikan otomatis. Kolom Nama Pengguna (akun) sengaja tidak diimpor.')
   +'</ul></div>';
}
function rspAdminHtml(){
  const L=allData().filter(e=>e.kcp==='RSP');
  const dept='<div class="card"><h2>Master departemen Holding RSP</h2><p class="hint">Diisi HR Holding sesuai struktur yang sudah ditetapkan. Sistem tidak menyarankan atau mengisi nama departemen.</p>'
   +'<div class="inline"><span class="field"><label for="k-dname">Nama departemen</label><input type="text" id="k-dname" maxlength="60" autocomplete="off"></span><button class="btn pri" data-action="dept-add">Tambah departemen</button></div>'
   +(S.rspMsg?'<p class="callout bad" role="alert" style="margin-top:10px">'+esc(S.rspMsg)+'</p>':'')
   +(S.depts.length?'<div class="tw" style="margin-top:12px"><table><caption class="sr">Departemen Holding RSP</caption><thead><tr><th>Departemen</th><th class="r">Karyawan</th><th>Aksi</th></tr></thead><tbody>'+S.depts.map(d=>{const n=L.filter(e=>e.dept===d.id).length;return '<tr><td>'+esc(d.nama)+'</td><td class="r num">'+n+'</td><td><button class="btn sm danger" data-action="dept-del" data-id="'+d.id+'" aria-label="Hapus departemen '+esc(d.nama)+'">Hapus</button></td></tr>'}).join('')+'</tbody></table></div>'
    :'<div class="state"><p class="muted">Belum ada departemen. Tambahkan satu per satu. Karyawan Holding RSP bisa ditambahkan setelah ada departemen.</p></div>')+'</div>';
  const opts=S.depts.map(d=>'<option value="'+d.id+'">'+esc(d.nama)+'</option>').join('');
  const known=[...new Set(desigRows().map(x=>x.label))].sort();
  const emp='<div class="card"><h2>Tambah karyawan Holding RSP</h2><p class="hint">Karyawan Holding RSP belum ada di file plotting. Tambahkan satu per satu atau lewat impor setelah ID ditetapkan.</p>'
   +(S.depts.length?'<div class="inline" style="align-items:flex-end"><span class="field"><label for="k-en">Nama karyawan</label><input type="text" id="k-en" maxlength="80" autocomplete="off"></span><span class="field"><label for="k-ed">Designation</label><input type="text" id="k-ed" list="k-dlist" maxlength="80" autocomplete="off"></span><datalist id="k-dlist">'+known.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist><span class="field"><label for="k-edp">Departemen</label><select id="k-edp">'+opts+'</select></span><span class="field"><label for="k-ew">Wajib KPI</label><select id="k-ew"><option value="saran">Ikuti saran designation</option><option value="1">Ya</option><option value="0">Tidak</option></select></span><button class="btn pri" data-action="rsp-add">Tambah karyawan</button></div>'
    :'<div class="state"><p class="muted">Isi master departemen dulu di atas.</p></div>')+'</div>';
  return dept+emp;
}
function rspCardHtml(){
  const L=allData().filter(e=>e.kcp==='RSP');
  const head='<div class="card"><h2>Holding RSP, per departemen</h2><p class="hint">Staf holding dipantau per departemen. Ukuran setara: rasio dan per karyawan.</p>';
  if(!S.depts.length)return head+'<div class="state"><p class="muted">Master departemen Holding RSP belum diisi. Sengaja dikosongkan sampai HR Holding menetapkan departemennya.</p><a class="btn pri" href="#karyawan" style="text-decoration:none">Isi master departemen</a></div></div>';
  const g=S.depts.map(d=>({nama:d.nama,l:L.filter(e=>e.dept===d.id)}));
  const nd=L.filter(e=>!e.dept||!S.depts.some(d=>d.id===e.dept));if(nd.length)g.push({nama:'Belum ditetapkan departemen',l:nd});
  const p=(a,b)=>b?fmt(a/b*100,0)+'%':'-';
  return head+'<div class="tw"><table><caption class="sr">Holding RSP per departemen</caption><thead><tr><th>Departemen</th><th class="r">Di-KPI-kan</th><th class="r">KPI siap</th><th class="r">Realisasi terisi</th><th class="r">Rata-rata nilai akhir</th></tr></thead><tbody>'
   +g.map(x=>{const w=kpiEmps(x.l),s=stats(w,S.mi);return '<tr><td>'+esc(x.nama)+'</td><td class="r num">'+w.length+' dari '+x.l.length+'</td><td class="r num">'+p(s.siap,s.n)+'</td><td class="r num">'+p(s.filled,s.siapItems)+'</td><td class="r num">'+(s.avgScore===null?'-':fmt(s.avgScore,1)+'%')+'</td></tr>'}).join('')+'</tbody></table></div>'
   +(L.length?'':'<p class="muted" style="margin-top:8px">Belum ada karyawan Holding RSP. <a href="#karyawan">Tambahkan di Master karyawan</a>.</p>')+'</div>';
}
function viewKaryawan(){
  const A=S.acct,hold=A.peran==='holding',all=allData(),sum=unitSummary(all);
  if(!all.length)return stateEmpty('Belum ada karyawan di wilayah akses Anda. Muat ulang data atau hubungi HR Holding bila data belum terisi.');
  const uq=l=>new Set(l.map(e=>e.lintas?'L:'+e.nama.trim().toLowerCase():e.id)).size,tt=uq(all),tw=uq(kpiEmps(all)),nLin=all.filter(e=>e.lintas).length-new Set(all.filter(e=>e.lintas).map(e=>e.nama.trim().toLowerCase())).size;
  const kc=kerjaCounts(allRaw().filter(e=>e.kcp!=='RSP'||true)),kcnt='<p class="unit" style="margin-top:10px">Status kerja di '+MONTHS[S.mi]+': '+kc.aktif+' aktif'+(kc.belum?', '+kc.belum+' belum mulai':'')+(kc.keluar?', '+kc.keluar+' keluar':'')+(kc.cuti?', '+kc.cuti+' nonaktif sementara':'')+(kc.pindah?', '+kc.pindah+' sudah pindah':'')+'.</p>';
  const tbl='<div class="tw"><table><caption class="sr">Ringkasan per unit</caption><thead><tr><th>Unit</th><th class="r">Total karyawan</th><th class="r">Di-KPI-kan</th><th class="r">Tidak wajib KPI</th><th class="r">Wajib KPI, rumpun belum dipetakan</th></tr></thead><tbody>'
   +sum.map(x=>'<tr><td><strong>'+esc(unitLabel(x.k))+'</strong></td><td class="r num">'+x.tot+'</td><td class="r num">'+x.w+' dari '+x.tot+'</td><td class="r num">'+x.tidak+'</td><td class="r num">'+x.nomap+'</td></tr>').join('')
   +(sum.length>1?'<tr><td><strong>Total</strong></td><td class="r num">'+tt+'</td><td class="r num">'+tw+' dari '+tt+'</td><td class="r num">'+(tt-tw)+'</td><td class="r num">'+sum.reduce((s,x)=>s+x.nomap,0)+'</td></tr>':'')+'</tbody></table></div>';
  const sc=scopeKcps(A);
  const filters='<div class="filters">'+(sc.length>1?'<span class="field"><label for="k-u">Unit</label><select id="k-u"><option value="semua">Semua unit</option>'+sc.map(k=>'<option value="'+k+'"'+(S.ku===k?' selected':'')+'>'+esc(unitLabel(k))+'</option>').join('')+'</select></span>':'')
   +'<span class="field"><label for="k-w">Wajib KPI</label><select id="k-w"><option value="semua">Semua</option><option value="ya"'+(S.kw==='ya'?' selected':'')+'>Ya</option><option value="tidak"'+(S.kw==='tidak'?' selected':'')+'>Tidak</option></select></span>'
   +'<span class="field"><label for="k-r">Rumpun KPI</label><select id="k-r"><option value="semua">Semua rumpun</option>'+RUMPUN_ALL.map(o=>'<option'+(S.kr===o?' selected':'')+'>'+o+'</option>').join('')+'</select></span>'+'<span class="field"><label for="k-l">Level</label><select id="k-l"><option value="semua">Semua level</option>'+LEVEL_ALL.map(o=>'<option'+(S.kl===o?' selected':'')+'>'+o+'</option>').join('')+'</select></span>'+'<span class="field"><label for="k-g">Status kerja</label><select id="k-g">'+[['aktif','Aktif di '+MONTHS[S.mi]],['semua','Semua'],['keluar','Keluar'],['cuti','Nonaktif sementara'],['belum','Belum mulai'],['pindah','Sudah pindah']].map(o=>'<option value="'+o[0]+'"'+(S.kg===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></span>'+'<span class="field"><label for="k-s">Status KPI</label><select id="k-s"><option value="semua">Semua</option>'+[['belum','Belum disusun'],['draft','Draft'],['siap','Siap']].map(o=>'<option value="'+o[0]+'"'+(S.ks===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></span>'
   +'<span class="field" style="margin-left:auto;flex:1 1 240px"><label for="k-q">Cari nama atau designation</label><input type="search" id="k-q" value="'+esc(S.kq)+'" autocomplete="off"></span></div>';
  return '<p class="lockline">'+ico('check')+'<span>Centang <b>Wajib KPI</b> untuk karyawan yang punya KPI. Yang tidak dicentang tidak masuk hitungan rasio.</span></p>'
   +'<div class="card"><h2>Ringkasan Wajib KPI</h2><p class="hint">Di-KPI-kan = wajib KPI dari karyawan aktif, per '+tglLap()+'.'+(nLin?' Total menghitung orang lintas KCP satu kali.':'')+'</p>'+tbl+kcnt+'</div>'
   +mutCardHtml()
   +'<div class="card"><div class="grph"><div><h2>Daftar karyawan</h2><p class="hint">'+(hold?'Semua unit.':esc(unitLabel(A.kcp))+' saja.')+' Karyawan tidak dihapus, hanya dinonaktifkan.</p></div>'+((hold||A.peran==='hr')?'<span class="inline"><button class="btn pri sm" type="button" data-action="mx-add">Tambah karyawan</button><button class="btn sm" type="button" data-action="mx-imp">Impor Excel</button></span>':'')+'</div>'+filters+'<div id="k-table"></div></div>'
   +mapCardHtml()+(hold?dqCardHtml()+rspAdminHtml():'');
}
// ---------- Impor Excel: tampilan ----------
const IMP_PAGE={ind:8,rea:12,mas:12};
function impNew(){return {state:'idle',filter:'all',page:0,done:null,undo:null}}
function impInit(){return {k:'ind',unit:'semua',per:MONTHS.length-1,ind:impNew(),rea:impNew(),mas:impNew(),csv:null}}
const IMP_GUIDE={
  mas:['Petunjuk impor Master karyawan','1. Satu baris = satu karyawan. Karyawan tidak pernah dihapus. Untuk karyawan keluar, ubah Status menjadi Keluar dan isi Tanggal status.','2. Karyawan baru: kosongkan ID Karyawan, isi Nama, Designation, KCP, dan Tanggal masuk. ID dibuat otomatis.','3. Status: Aktif, Keluar, atau Nonaktif sementara. Tanggal status wajib untuk Keluar dan Nonaktif sementara. Cuti sampai boleh kosong.','4. Nama, Designation, dan KCP karyawan lama tidak bisa diubah di sini. Pindah KCP atau posisi lewat Mutasi di Master karyawan.','5. Tanggal ditulis yyyy-mm-dd atau dd/mm/yyyy.'],
  ind:['Petunjuk impor Indikator dan bobot','1. Satu baris = satu KPI satu karyawan. Hapus baris untuk menghapus KPI, tambah baris untuk KPI baru.','2. Kode KPI diambil dari Kamus KPI. Untuk KPI buatan KCP, kosongkan Kode KPI lalu isi KPI, Satuan, dan Definisi.','3. Total Bobot per karyawan harus 100. Tipe diisi MAX atau MIN.','4. Isi Alasan (cukup satu baris per karyawan) bila mengubah KPI yang sudah ada.','5. Kolom ID Karyawan, Nama, dan Jabatan jangan diubah.'],
  rea:['Petunjuk impor Target dan aktual','1. Satu baris = satu KPI satu karyawan untuk satu periode. Kunci baris: ID Karyawan + Kode KPI + Periode.','2. Isi Aktual per minggu (W1 dan seterusnya). Jumlah minggu mengikuti periode.','3. Sel kosong tidak mengubah nilai lama. Sel yang terisi menimpa nilai lama.','4. Target W hanya untuk KPI berbasis target mingguan. Target berlaku untuk semua periode.','5. Kolom ID Karyawan, Kode KPI, dan Periode jangan diubah.']
};
async function saveFile(name,u8,mime){
  const dl=(window.claude&&window.claude.use)?await window.claude.use('downloads'):null;
  if(dl){await dl.save({filename:name,data:u8});return}
  const url=URL.createObjectURL(new Blob([u8],{type:mime||'application/octet-stream'}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{a.remove();URL.revokeObjectURL(url)},1500);
}
function csvText(head,rows){const q=v=>{const s=v===null||v===undefined?'':(typeof v==='number'?String(v).replace('.',','):String(v));return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};return '\ufeff'+[head].concat(rows).map(r=>r.map(q).join(';')).join('\r\n')+'\r\n'}
async function exportSheet(filename,head,rows,guide){
  if(typeof XLSX!=='undefined'){
    const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([head].concat(rows));
    ws['!cols']=head.map((h,i)=>({wch:Math.min(42,Math.max(String(h).length+2,...rows.slice(0,60).map(r=>String(r[i]==null?'':r[i]).length+2)))}));
    XLSX.utils.book_append_sheet(wb,ws,'Data');
    if(guide){const g=XLSX.utils.aoa_to_sheet(guide.map(x=>[x]));g['!cols']=[{wch:110}];XLSX.utils.book_append_sheet(wb,g,'Petunjuk')}
    await saveFile(filename+'.xlsx',new Uint8Array(XLSX.write(wb,{type:'array',bookType:'xlsx'})),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');return 'xlsx';
  }
  await saveFile(filename+'.csv',new TextEncoder().encode(csvText(head,rows)),'text/csv');return 'csv';
}
function impUnit(){return S.acct.peran==='holding'?S.imp.unit:S.acct.kcp}
async function impDownload(){
  const k=S.imp.k,A=S.acct,unit=impUnit(),tag=unit==='semua'?'Semua_Unit':unit;
  let head,rows,name;
  if(k==='mas'){const t=tplMas(S.emps,A,unit);head=t.head;rows=t.rows;name='Template_Master_Karyawan_'+tag}
  else if(k==='ind'){const t=tplInd(S.emps,A,unit);head=t.head;rows=t.rows;name='Template_Indikator_'+tag}
  else{const t=tplRea(S.emps,A,unit,S.imp.per);head=t.head;rows=t.rows;name='Template_Target_Aktual_'+tag+'_'+PERIODS[S.imp.per].replace(' ','-')}
  if(!rows.length){toast(k==='mas'?'Belum ada karyawan di unit ini.':k==='ind'?'Tidak ada karyawan yang bisa diubah indikatornya di unit ini.':'Belum ada KPI yang disetujui di unit ini.');return}
  try{await exportSheet(name,head,rows,IMP_GUIDE[k]);toast('Template disimpan, '+rows.length+' baris.')}
  catch(e){if(e&&e.code==='declined'){toast('Unduhan dibatalkan.');return}S.imp.csv={name,text:csvText(head,rows)};render();toast('Unduhan tidak tersedia di tampilan ini. Salin teks di bawah ke Excel.')}
}
async function impDownloadBad(){
  const k=S.imp.k,P=S.imp[k];if(!P.v)return;
  const bad=P.v.rows.filter(r=>!r.ok),f=x=>x===undefined||x===null?'':x;let head,rows;
  if(k==='mas'){head=IMP_COLS.mas.map(c=>c[1]).concat(['Masalah']);rows=bad.map(r=>[f(r.id),f(r.nama),f(r.des),f(r.kcp),f(r.masuk),f(r.st),f(r.tglstatus),f(r.sampai),f(r.alasan),r.err.join(' | ')])}
  else if(k==='ind'){head=IMP_COLS.ind.map(c=>c[1]).concat(['Masalah']);rows=bad.map(r=>[f(r.id),f(r.nama),f(r.jabatan),f(r.kode),f(r.kpi),f(r.tipe),f(r.satuan),f(r.def),f(r.bobot),f(r.alasan),(r.err.length?r.err:(r.g?r.g.err:[])).join(' | ')||'Ikut tertahan karena baris lain karyawan ini bermasalah.'])}
  else{head=['ID Karyawan','Nama','Jabatan','Kode KPI','KPI','Tipe','Satuan','Periode','Target'];for(let i=1;i<=5;i++)head.push('Target W'+i);for(let i=1;i<=5;i++)head.push('Aktual W'+i);head.push('Masalah');
    rows=bad.map(r=>[f(r.id),f(r.nama),f(r.jabatan),f(r.kode),f(r.kpi),f(r.tipe),f(r.satuan),f(r.periode),f(r.target)].concat([0,1,2,3,4].map(i=>f(r.tw[i])),[0,1,2,3,4].map(i=>f(r.aw[i])),[r.err.join(' | ')]))}
  try{await exportSheet('Baris_bermasalah_'+(k==='ind'?'Indikator':(k==='mas'?'Master_Karyawan':'Target_Aktual')),head,rows,null);toast(rows.length+' baris bermasalah disimpan. Perbaiki lalu unggah lagi.')}
  catch(e){toast(e&&e.code==='declined'?'Unduhan dibatalkan.':'Unduhan gagal.')}
}
function impRun(k){const P=S.imp[k];P.v=k==='ind'?validateInd(P.raw,S.emps,S.acct):(k==='mas'?validateMas(P.raw,S.emps,S.acct):validateRea(P.raw,S.emps,S.acct))}
const impSum=k=>{const P=S.imp[k];return k==='ind'?summaryInd(P.v):(k==='mas'?summaryMas(P.v):summaryRea(P.v))};
async function handleFile(file){
  if(!file)return;
  const k=S.imp.k;S.imp[k]=Object.assign(impNew(),{state:'loading',name:file.name});render();
  try{
    if(file.size>5*1024*1024)throw new Error('Ukuran file lebih dari 5 MB. Pecah per unit.');
    const ext=(file.name.split('.').pop()||'').toLowerCase();let table;
    if(ext==='csv')table=parseCsv(await file.text());
    else if(ext==='xlsx'){
      if(typeof XLSX==='undefined')throw new Error('Pembaca Excel belum termuat. Simpan file sebagai CSV lalu unggah lagi, atau muat ulang halaman.');
      const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
      table=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames.includes('Data')?'Data':wb.SheetNames[0]],{header:1,raw:true,defval:''});
    }else throw new Error('Format .'+ext+' tidak didukung. Gunakan .xlsx atau .csv.');
    const rf=readTable(table,k);if(rf.error)throw new Error(rf.error);
    if(rf.rows.length>5000)throw new Error('Lebih dari 5000 baris. Pecah per unit.');
    const P=S.imp[k];P.state='ready';P.raw=rf.rows;P.skipped=rf.skipped;impRun(k);
    P.filter=impSum(k).bad?'bad':'all';
  }catch(e){S.imp[k]=Object.assign(impNew(),{state:'error',name:file.name,error:String(e.message||e)})}
  render();
}
const nowTxt=()=>new Date().toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function impSave(){
  if(S.imp.k==='mas'){impSaveMas();return}
  const k=S.imp.k,P=S.imp[k],A=S.acct;
  if(!P.v||!impSum(k).ok){toast('Belum ada baris sah yang bisa disimpan.');return}
  const kc0=(S.kc||[]).length,s=impSum(k),id=Date.now();
  const r=k==='ind'?applyInd(P.v,S.emps,A):applyRea(P.v,S.emps,A);
  const keep=P.raw.filter((x,i)=>!P.v.rows[i].ok),name=P.name;
  const done=k==='ind'?{nEmp:r.nEmp,nKpi:r.nKpi,direct:r.direct,denied:r.denied}:{nRow:r.nRow,over:r.over,nEmp:r.nEmp,siapAuto:r.siapAuto,denied:r.denied};
  S.il=S.il||[];S.il.unshift({id,at:nowTxt(),k,file:name,oleh:A.nama,kcp:A.peran==='holding'?'Holding':A.kcp,baris:s.rows,simpan:k==='ind'?r.nEmp:r.nRow,timpa:k==='rea'?r.over:0,bad:s.bad,direct:k==='ind'&&A.peran==='holding',undone:false});S.il=S.il.slice(0,40);
  const undo={snap:r.snap,kc0,logId:id};
  if(keep.length){P.raw=keep;impRun(k);P.filter='bad';P.page=0;P.done=done;P.undo=undo}
  else S.imp[k]=Object.assign(impNew(),{done,undo});
  persist();render();toast(k==='ind'?(A.peran==='holding'?r.nEmp+' karyawan langsung berlaku.':r.nEmp+' karyawan diajukan ke HR Holding.'):r.nRow+' baris tersimpan.');
}
function impUndo(){
  if(S.imp.k==='mas'){impUndoMas();return}
  const k=S.imp.k,P=S.imp[k],u=P.undo;if(!u)return;
  undoSnap(u.snap,S.emps);S.kc=(S.kc||[]).slice(0,u.kc0);
  const l=(S.il||[]).find(x=>x.id===u.logId);if(l)l.undone=true;
  P.undo=null;P.done={undone:true};if(P.raw){impRun(k)}
  persist();render();toast('Impor terakhir diurungkan.');
}
const impNum=v=>v===null||v===undefined||v===''?'-':fmt(+v,2).replace(/,00$/,'').replace(/(,\d)0$/,'$1');
const impMsgs=(l,c)=>'<ul class="'+(c||'imperr')+'">'+l.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>';
function impPager(page,pages){return pages>1?'<div class="inline" style="margin-top:10px;justify-content:flex-end"><button class="btn sm" type="button" data-action="imp-page" data-v="-1"'+(page===0?' disabled':'')+'>Sebelumnya</button><span class="unit">Halaman '+(page+1)+' dari '+pages+'</span><button class="btn sm" type="button" data-action="imp-page" data-v="1"'+(page>=pages-1?' disabled':'')+'>Berikutnya</button></div>':''}
function impIndGroup(g){
  const e=g.emp;let chips='';
  if(g.ok&&g.nochange)chips='<span class="chip neu">Tidak berubah</span>';
  else if(g.ok){const c=g.diff.c;chips=(c.baru?'<span class="chip ok">'+c.baru+' baru</span> ':'')+(c.ubah?'<span class="chip warn">'+c.ubah+' berubah</span> ':'')+(c.hapus?'<span class="chip bad">'+c.hapus+' dihapus</span> ':'')+'<span class="chip ok">Total bobot '+g.sum+'%</span>'}
  else chips=(g.sum!==undefined?'<span class="chip '+(Math.round(g.sum*100)===10000?'neu':'bad')+'">Total bobot '+g.sum+'%</span> ':'')+'<span class="chip bad">Bermasalah</span>';
  let h='<tr class="grp"><td colspan="6"><div class="grph"><span><strong>'+(e?esc(e.nama):'Baris tanpa karyawan sah')+'</strong> <span class="unit">'+(g.id?esc(g.id):'ID kosong')+(e?' &middot; '+esc(e.jabatan)+' &middot; '+esc(unitLabel(e.kcp)):'')+'</span></span><span class="inline">'+chips+'</span></div>'+(g.err.length?impMsgs(g.err):'')+(g.warn.length?impMsgs(g.warn,'impwarn'):'')+'</td></tr>';
  g.rows.forEach(r=>{
    const chg=r.chg?({baru:'<span class="chip ok">Baru</span>',ubah:'<span class="chip warn">Berubah</span>',tetap:'<span class="chip neu">Tetap</span>'})[r.chg]:'<span class="unit">-</span>';
    const nm=r.map&&r.map.kind==='ada'?r.map.it.nama:(r.map&&r.map.nama)||r.kpiN||'-';
    const st=r.err.length?impMsgs(r.err):(r.hold?'<span class="unit">-</span>':(r.ok?'<span class="chip ok">Sah</span>':'<span class="unit">-</span>'))+(r.warn.length?impMsgs(r.warn,'impwarn'):'');
    h+='<tr><td class="num" data-l="Baris">'+r._n+'</td><td class="full">'+esc(nm)+(r.kodeN?' <span class="unit">'+esc(r.kodeN)+'</span>':(r.map&&r.map.kind==='cus'?' <span class="unit">KPI buatan KCP</span>':''))+'</td><td data-l="Tipe">'+esc(r.tipeN||'-')+'</td><td class="num r" data-l="Bobot">'+(typeof r.bobotN==='number'&&isFinite(r.bobotN)?r.bobotN:'-')+'</td><td>'+chg+'</td><td class="full">'+st+'</td></tr>';
  });
  if(g.ok&&g.diff)g.diff.rows.filter(x=>x.k==='hapus').forEach(x=>{h+='<tr class="del"><td class="full" colspan="6"><span class="chip bad">Dihapus</span> '+esc(x.a.nama)+' <span class="unit">bobot '+x.a.bobot+'</span></td></tr>'});
  return h;
}
function impReaRow(r){
  const aw=[];for(let k=0;k<r.nW;k++)aw.push('<span class="wv"><i>W'+(k+1)+'</i>'+(r.awN&&r.awN[k]!==undefined?impNum(r.awN[k]):'-')+'</span>');
  const tws=(r.twN||[]).map((x,k)=>x===undefined?null:'W'+(k+1)+' '+impNum(x)).filter(Boolean);
  const nm=r.it?r.it.nama:(r.kpiN||'-');
  let st;
  if(r.err.length)st=impMsgs(r.err);
  else st=(r.same?'<span class="chip neu">Tidak berubah</span>':(r.over?'<span class="chip warn">Menimpa '+r.over+' isian</span>':'<span class="chip ok">Sah</span>'))+(r.warn.length?impMsgs(r.warn,'impwarn'):'');
  return '<tr><td class="num" data-l="Baris">'+r._n+'</td><td class="full" style="white-space:nowrap"><strong>'+esc(r.emp?r.emp.nama:(r.idN||'-'))+'</strong><br class="dsk"><span class="unit">'+esc(r.idN||'ID kosong')+'</span></td><td class="full" style="min-width:150px">'+esc(nm)+(r.kodeN?' <span class="unit">'+esc(r.kodeN)+'</span>':'')+'</td><td class="num" data-l="Periode">'+(r.pi>=0?esc(PERIODS[r.pi]):'-')+'</td><td class="num r" data-l="Target">'+impNum(r.targetN)+(tws.length?'<br><span class="unit">'+esc(tws.join(', '))+'</span>':'')+'</td><td class="full" style="min-width:200px">'+aw.join('')+'</td><td class="full" style="min-width:150px">'+st+'</td></tr>';
}
function impReviewHtml(k){
  if(k==='mas')return impReviewMas();
  const P=S.imp[k],s=impSum(k),v=P.v,f=P.filter;
  const chips=k==='ind'
    ?'<span class="chip neu">'+s.emp+' karyawan, '+s.rows+' baris</span> <span class="chip ok">'+s.ok+' siap</span> '+(s.same?'<span class="chip neu">'+s.same+' tanpa perubahan</span> ':'')+'<span class="chip '+(s.bad?'bad':'neu')+'">'+s.bad+' bermasalah</span>'
    :'<span class="chip neu">'+s.rows+' baris</span> <span class="chip ok">'+s.ok+' sah</span> '+(s.over?'<span class="chip warn">'+s.over+' isian menimpa</span> ':'')+(s.same?'<span class="chip neu">'+s.same+' tanpa perubahan</span> ':'')+'<span class="chip '+(s.bad?'bad':'neu')+'">'+s.bad+' bermasalah</span>'+(P.skipped?' <span class="unit">'+P.skipped+' baris kosong dilewati</span>':'');
  const items=k==='ind'?v.groups.filter(g=>f==='all'||!g.ok):v.rows.filter(r=>f==='all'||!r.ok);
  const per=IMP_PAGE[k],pages=Math.max(1,Math.ceil(items.length/per));if(P.page>=pages)P.page=pages-1;if(P.page<0)P.page=0;
  const cur=items.slice(P.page*per,P.page*per+per);
  let tbl;
  if(!cur.length)tbl='<div class="state"><p class="muted">Tidak ada baris bermasalah.</p></div>';
  else if(k==='ind')tbl='<div class="tw"><table class="imp stk"><caption class="sr">Pratinjau impor indikator dan bobot</caption><thead><tr><th>Baris</th><th>KPI</th><th>Tipe</th><th class="r">Bobot</th><th>Perubahan</th><th>Status</th></tr></thead><tbody>'+cur.map(impIndGroup).join('')+'</tbody></table></div>';
  else tbl='<div class="tw"><table class="imp stk"><caption class="sr">Pratinjau impor target dan aktual</caption><thead><tr><th>Baris</th><th>Karyawan</th><th>KPI</th><th>Periode</th><th class="r">Target</th><th>Aktual per minggu</th><th>Status</th></tr></thead><tbody>'+cur.map(impReaRow).join('')+'</tbody></table></div>';
  const hold=S.acct.peran==='holding';
  const label=k==='ind'?(hold?'Terapkan '+s.ok+' karyawan':'Ajukan '+s.ok+' karyawan ke HR Holding'):'Simpan '+s.ok+' baris';
  const note=k==='ind'?(hold?'Langsung berlaku. Karyawan bermasalah tidak ikut.':'Menunggu validasi HR Holding. Karyawan bermasalah tidak ikut.'):'Baris bermasalah tidak ikut. Isian yang sudah ada ditimpa.';
  return '<div class="card"><div class="grph" style="margin-bottom:10px"><span class="inline"><span class="chip neu" title="File yang diunggah">'+esc(P.name)+'</span>'+chips+'</span><span class="filters" style="margin:0"><button class="fbtn" type="button" data-action="imp-filter" data-f="all" aria-pressed="'+(f==='all')+'">Semua</button><button class="fbtn" type="button" data-action="imp-filter" data-f="bad" aria-pressed="'+(f==='bad')+'">Hanya bermasalah</button></span></div>'+tbl+impPager(P.page,pages)+'</div>'
   +'<div class="stickybar"><div class="inline"><button class="btn pri" type="button" id="imp-save" data-action="imp-save"'+(s.ok?'':' disabled')+'>'+label+'</button>'+(s.bad?'<button class="btn" type="button" data-action="imp-bad">Unduh baris bermasalah</button>':'')+'<button class="btn" type="button" data-action="imp-reset">Batal</button></div><span class="unit">'+note+'</span></div>';
}
function refreshRev(){const n=$('imp-rev');if(n)n.innerHTML=impReviewHtml(S.imp.k)}
function impDoneHtml(k,P){
  if(k==='mas')return impDoneMas(P);
  const d=P.done;if(!d)return '';
  if(d.undone)return '<div class="callout" role="status"><strong>Impor terakhir diurungkan.</strong> Data kembali seperti sebelum impor.</div>';
  const un=P.undo?' <button class="btn sm" type="button" data-action="imp-undo">Urungkan</button>':'';
  if(k==='ind')return '<div class="callout ok" role="status"><div class="inline"><span><strong>'+(S.acct.peran==='holding'?d.nEmp+' karyawan langsung berlaku.':d.nEmp+' karyawan diajukan ke HR Holding.')+'</strong> '+d.nKpi+' KPI. '+(S.acct.peran==='holding'?'Lengkapi target lewat tab Target dan aktual.':'<a href="#validasi">Lihat status di Validasi KPI</a>.')+'</span>'+un+'</div></div>';
  return '<div class="callout ok" role="status"><div class="inline"><span><strong>'+d.nRow+' baris tersimpan</strong> untuk '+d.nEmp+' karyawan'+(d.over?', '+d.over+' isian menimpa nilai lama':'')+(d.siapAuto?'. '+d.siapAuto+' karyawan otomatis berstatus Siap':'')+'. <a href="#form">Buka Input KPI</a>.</span>'+un+'</div></div>';
}
function impHistoryHtml(){
  const A=S.acct,L=(S.il||[]).filter(x=>A.peran==='holding'||x.kcp===A.kcp);
  const rows=L.length?'<div class="tw"><table><caption class="sr">Riwayat impor</caption><thead><tr><th>Waktu</th><th>Jenis</th><th>File</th><th>Oleh</th><th class="r">Baris</th><th>Hasil</th></tr></thead><tbody>'+L.slice(0,10).map(x=>'<tr><td class="num">'+esc(x.at)+'</td><td>'+esc(IMP_KIND[x.k])+'</td><td>'+esc(x.file)+'</td><td>'+esc(x.oleh)+'</td><td class="num r">'+x.baris+'</td><td>'+(x.undone?'<span class="chip neu">Diurungkan</span>':(x.k==='ind'?'<span class="chip ok">'+x.simpan+' karyawan '+(x.direct?'berlaku':'diajukan')+'</span>':'<span class="chip ok">'+x.simpan+' baris</span>'+(x.timpa?' <span class="chip warn">'+x.timpa+' menimpa</span>':'')))+(x.bad?' <span class="chip bad">'+x.bad+' bermasalah</span>':'')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="state"><p class="muted">Belum ada impor.</p></div>';
  return '<details class="card fold"><summary><h2>Riwayat impor ('+L.length+')</h2></summary>'+rows+'</details>';
}
function viewImpor(){
  const A=S.acct,I=S.imp,hold=A.peran==='holding',canInd=hold||A.peran==='hr';
  if(!canInd&&(I.k==='ind'||I.k==='mas'))I.k='rea';
  const k=I.k,P=I[k];
  const seg='<div class="seg" role="group" aria-label="Jenis impor"><button type="button" data-action="imp-kind" data-k="ind" aria-pressed="'+(k==='ind')+'"'+(canInd?'':' disabled title="Hanya HR Holding dan HR KCP"')+'>Indikator dan bobot</button><button type="button" data-action="imp-kind" data-k="rea" aria-pressed="'+(k==='rea')+'">Target dan aktual</button><button type="button" data-action="imp-kind" data-k="mas" aria-pressed="'+(k==='mas')+'"'+(canInd?'':' disabled title="Hanya HR Holding dan HR KCP"')+'>Master karyawan</button></div>';
  const hint=k==='mas'?'Karyawan baru dan status keluar atau nonaktif sementara. Langsung tersimpan, bisa diurungkan.':k==='ind'?(hold?'Hasilnya langsung berlaku.':'Hasilnya pengajuan per karyawan, menunggu validasi HR Holding.'):'Langsung tersimpan, tanpa validasi. Hanya untuk KPI yang sudah disetujui.';
  const top='<div class="card"><div class="segrow" style="align-items:center">'+seg+'<span class="unit">'+hint+'</span></div></div>';
  const rules=k==='mas'
    ?['ID kosong = karyawan baru (wajib Nama, Designation, KCP, Tanggal masuk).','Status Keluar atau Nonaktif sementara wajib Tanggal status. Karyawan tidak dihapus.','Nama, Designation, dan KCP karyawan lama tidak diubah di sini. Pakai Mutasi.']
    :k==='ind'
    ?['Kode KPI dari Kamus. Kosongkan untuk KPI buatan KCP, lalu isi KPI, Satuan, dan Definisi.','Total bobot per karyawan 100. Tipe MAX atau MIN.','KPI yang tidak ada di file dianggap dihapus. Alasan wajib bila mengubah KPI yang sudah ada.']
    :['Kunci baris: ID Karyawan + Kode KPI + Periode.','Sel kosong tidak mengubah nilai lama. Sel terisi menimpa.','Target W hanya untuk KPI berbasis target mingguan. Target berlaku untuk semua periode.'];
  const rulesHtml='<details class="card fold"><summary><h2>Aturan kolom</h2></summary><ul class="implist">'+rules.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>';
  let body,tplN=null;
  if(P.state!=='ready'){const u=impUnit(),t=k==='mas'?tplMas(S.emps,A,u):(k==='ind'?tplInd(S.emps,A,u):tplRea(S.emps,A,u,I.per));tplN={e:new Set(t.rows.map(r=>r[0])).size,r:t.rows.length}}
  if(P.state==='ready'){
    body=impDoneHtml(k,P)+'<div id="imp-rev">'+impReviewHtml(k)+'</div>';
  }else{
    const unitSel=hold?'<span class="field"><label for="imp-unit">Unit</label><select id="imp-unit">'+['semua'].concat(UNITS).map(u=>'<option value="'+u+'"'+(I.unit===u?' selected':'')+'>'+(u==='semua'?'Semua unit':esc(unitLabel(u)))+'</option>').join('')+'</select></span>':'';
    const perSel=k==='rea'?'<span class="field"><label for="imp-per">Periode</label><select id="imp-per">'+PERIODS.map((p,i)=>'<option value="'+i+'"'+(I.per===i?' selected':'')+'>'+p+'</option>').join('')+'</select></span>':'';
    const csv=I.csv?'<p class="hint" style="margin-top:12px">Salin teks ini ke Excel atau Google Sheets, lalu simpan sebagai .xlsx.</p><textarea class="csv" readonly aria-label="Template CSV">'+esc(I.csv.text)+'</textarea>':'';
    const st=P.state==='loading'?'<div class="card" aria-busy="true"><p class="sr">Membaca file</p><div class="skel" style="height:22px;width:50%"></div><div class="skel" style="height:120px;margin-top:12px"></div></div>'
      :(P.state==='error'?'<div class="callout bad" role="alert"><h3>File belum bisa dibaca</h3><p>'+esc(P.error)+'</p></div>':'');
    body=impDoneHtml(k,P)+st+'<div class="impgrid"><div class="card impstep"><h2>1. Unduh template</h2><p class="hint">'+(k==='mas'?'Berisi karyawan saat ini. Tambah baris untuk karyawan baru, ubah Status untuk yang keluar.':k==='ind'?'Berisi KPI yang berlaku. Ubah, tambah, atau hapus baris.':'Berisi target dan aktual periode ini. Isi Aktual per minggu.')+'</p>'+(tplN?'<p class="unit" style="margin-bottom:12px">Isi template: <b>'+tplN.e+' karyawan</b>, '+tplN.r+' baris.</p>':'')+'<div class="filters">'+unitSel+perSel+'<button class="btn pri" type="button" data-action="imp-dl">Unduh template terisi</button></div>'+csv+'</div>'
     +'<div class="card impstep"><h2>2. Unggah file</h2><p class="hint">Format .xlsx atau .csv, maksimal 5 MB.</p><label class="drop" id="drop" for="imp-file">'+ico('upload')+'<strong>Pilih file</strong><span class="muted">atau seret ke sini</span><input class="sr" type="file" id="imp-file" accept=".xlsx,.csv"></label></div></div>'+rulesHtml;
  }
  return top+body+impHistoryHtml();
}

// ---------- Impor master karyawan ----------
function tplMas(emps,acct,unit){
  const head=IMP_COLS.mas.map(c=>c[1]),rows=[];
  emps.filter(e=>canKelola(acct,e.kcp)&&(!unit||unit==='semua'||e.kcp===unit)&&!e.pindah).forEach(e=>{
    const st=e.keluar?'Keluar':(e.cuti?'Nonaktif sementara':'Aktif');
    rows.push([e.id,e.nama,e.jabatan,e.kcp,e.masuk||'',st,e.keluar||(e.cuti?e.cuti.dari:''),e.cuti?e.cuti.sampai||'':'',e.keluar?(e.alasanKeluar||''):(e.cuti?e.cuti.alasan||'':'')]);
  });
  return {head,rows};
}
function impSaveMas(){
  const P=S.imp.mas,A=S.acct,s=summaryMas(P.v);
  if(!s.ok){toast('Belum ada baris sah yang bisa disimpan.');return}
  const id=Date.now(),name=P.name,r=applyMas(P.v,S.emps,A);
  const keep=P.raw.filter((x,i)=>!P.v.rows[i].ok);
  S.il=S.il||[];S.il.unshift({id,at:nowTxt(),k:'mas',file:name,oleh:A.nama,kcp:A.peran==='holding'?'Holding':A.kcp,baris:s.rows,simpan:r.nBaru+r.nUbah,timpa:0,bad:s.bad,direct:true,undone:false,baru:r.nBaru,ubah:r.nUbah});S.il=S.il.slice(0,40);
  const done={nBaru:r.nBaru,nUbah:r.nUbah},undo={snap:r.snap,added:r.added,logId:id};
  if(keep.length){P.raw=keep;P.v=validateMas(P.raw,S.emps,S.acct);P.filter='bad';P.page=0;P.done=done;P.undo=undo}
  else S.imp.mas=Object.assign(impNew(),{done,undo});
  persist();render();toast(r.nBaru+' karyawan baru, '+r.nUbah+' diperbarui.');
}
function impUndoMas(){
  const P=S.imp.mas,u=P.undo;if(!u)return;
  undoMas(u,S.emps);const l=(S.il||[]).find(x=>x.id===u.logId);if(l)l.undone=true;
  P.undo=null;P.done={undone:true};if(P.raw)P.v=validateMas(P.raw,S.emps,S.acct);
  persist();render();toast('Impor terakhir diurungkan.');
}
function impMasRow(r){
  let st,act;
  if(r.err.length)st=impMsgs(r.err);
  else st=(r.act==='sama'?'<span class="chip neu">Tidak berubah</span>':'<span class="chip ok">Sah</span>')+(r.warn.length?impMsgs(r.warn,'impwarn'):'');
  act=r.err.length?'<span class="muted">-</span>':(r.act==='baru'?'<span class="chip ok">Karyawan baru</span>':(r.act==='sama'?'<span class="muted">-</span>':'<span class="chip warn">Ubah status</span>'));
  const stTxt=r.st==='keluar'?'Keluar '+(r.tglstatus?fmtTgl(r.tglstatus):''):(r.st==='cuti'?'Nonaktif sementara '+(r.tglstatus?fmtTgl(r.tglstatus):'')+(r.sampai?' sampai '+fmtTgl(r.sampai):''):(r.st==='aktif'?'Aktif':'-'));
  return '<tr><td class="num" data-l="Baris">'+r._n+'</td><td class="full" style="white-space:nowrap"><strong>'+esc(r.nama||'-')+'</strong> <br class="dsk"><span class="unit">'+esc(r.id||'ID baru')+' &middot; '+esc(r.kcp||'-')+'</span></td><td class="full" style="min-width:150px">'+esc(r.des||'-')+'</td><td data-l="Masuk" class="num">'+(r.masuk?esc(fmtTgl(r.masuk)):'-')+'</td><td data-l="Status">'+esc(stTxt)+'</td><td data-l="Aksi">'+act+'</td><td class="full" style="min-width:160px">'+st+'</td></tr>';
}
function impReviewMas(){
  const P=S.imp.mas,v=P.v,s=summaryMas(v),f=P.filter;
  const chips='<span class="chip neu">'+s.rows+' baris</span> <span class="chip ok">'+s.baru+' baru</span> <span class="chip ok">'+s.ubah+' ubah status</span> '+(s.same?'<span class="chip neu">'+s.same+' tanpa perubahan</span> ':'')+'<span class="chip '+(s.bad?'bad':'neu')+'">'+s.bad+' bermasalah</span>'+(P.skipped?' <span class="unit">'+P.skipped+' baris kosong dilewati</span>':'');
  const items=v.rows.filter(r=>f==='all'||!r.ok),per=IMP_PAGE.mas,pages=Math.max(1,Math.ceil(items.length/per));
  if(P.page>=pages)P.page=pages-1;if(P.page<0)P.page=0;
  const cur=items.slice(P.page*per,P.page*per+per);
  const tbl=cur.length?'<div class="tw"><table class="imp stk"><caption class="sr">Pratinjau impor master karyawan</caption><thead><tr><th>Baris</th><th>Karyawan</th><th>Designation</th><th>Masuk</th><th>Status</th><th>Aksi</th><th>Hasil cek</th></tr></thead><tbody>'+cur.map(impMasRow).join('')+'</tbody></table></div>':'<div class="state"><p class="muted">Tidak ada baris bermasalah.</p></div>';
  return '<div class="card"><div class="grph" style="margin-bottom:10px"><span class="inline"><span class="chip neu" title="File yang diunggah">'+esc(P.name)+'</span>'+chips+'</span><span class="filters" style="margin:0"><button class="fbtn" type="button" data-action="imp-filter" data-f="all" aria-pressed="'+(f==='all')+'">Semua</button><button class="fbtn" type="button" data-action="imp-filter" data-f="bad" aria-pressed="'+(f==='bad')+'">Hanya bermasalah</button></span></div>'+tbl+impPager(P.page,pages)+'</div>'
   +'<div class="stickybar"><div class="inline"><button class="btn pri" type="button" id="imp-save" data-action="imp-save"'+(s.ok?'':' disabled')+'>Simpan '+s.ok+' baris</button>'+(s.bad?'<button class="btn" type="button" data-action="imp-bad">Unduh baris bermasalah</button>':'')+'<button class="btn" type="button" data-action="imp-reset">Batal</button></div><span class="unit">Karyawan tidak dihapus. Baris bermasalah tidak ikut.</span></div>';
}
function impDoneMas(P){
  const d=P.done;if(!d)return '';
  if(d.undone)return '<div class="callout" role="status"><strong>Impor terakhir diurungkan.</strong> Data kembali seperti sebelum impor.</div>';
  return '<div class="callout ok" role="status"><div class="inline"><span><strong>'+d.nBaru+' karyawan baru, '+d.nUbah+' diperbarui.</strong> Karyawan baru: susun KPI di <a href="#form">Input KPI</a>.</span>'+(P.undo?' <button class="btn sm" type="button" data-action="imp-undo">Urungkan</button>':'')+'</div></div>';
}

// ---------- hak akses dan skema ----------
function viewAkses(){
  const T=[],pass=0;
  const yn=(b,as)=>b?'<span class="chip ok">Ya</span>'+(as?' <span class="unit">asumsi</span>':''):'<span class="chip neu">Tidak</span>';
  const P=['holding','kepala','hr'];
  const H=r=>r==='holding',ALL=r=>true;
  const mrows=[['Beranda, Kamus KPI, Master karyawan (unit sendiri)',ALL,0],['Dashboard Operasional dan Manajemen (unit sendiri)',ALL,0],['Dashboard Holding (perbandingan 5 KCP dan Holding RSP)',H,0],['Melihat data unit lain',H,0],
    ['Mengubah indikator, tipe, dan bobot KPI secara langsung',H,0],['Mengajukan perubahan indikator, tipe, dan bobot (per karyawan, divalidasi HR Holding)',r=>r==='hr',0],['Mengetik KPI sendiri di luar Kamus, lengkap dengan satuan, tipe, dan definisi (lewat pengajuan)',r=>r==='hr',0],['Impor Excel indikator dan bobot (menjadi pengajuan per karyawan, HR Holding langsung berlaku)',r=>r==='hr'||r==='holding',0],['Impor Excel target dan aktual per periode (langsung tersimpan, tanpa validasi)',ALL,0],['Mengatur basis target (bulanan atau per W) per KPI per karyawan, tanpa validasi',r=>r==='hr'||r==='holding',0],['Mengatur basis target bawaan di Kamus',H,0],['Melengkapi rumus dan sumber data KPI asal KCP di Kamus',H,0],['Memvalidasi pengajuan perubahan KPI',H,0],['Mengimpor KPI baru atau mengubah indikator lewat Excel',H,0],['Mengisi target dan aktual di KCP sendiri',ALL,0],['Menandai KPI Siap di KCP sendiri',ALL,r=>r!=='holding'],
    ['Mengatur Wajib KPI karyawan KCP sendiri',ALL,r=>r==='kepala'],['Mengatur Wajib KPI di unit lain',H,0],['Mengelola master departemen dan karyawan Holding RSP',H,0],['Menambah karyawan baru, menonaktifkan (keluar atau nonaktif sementara), dan mengajukan mutasi karyawan KCP sendiri',r=>r==='hr'||r==='holding',0],['Menyetujui atau menolak mutasi',H,0],['Menerima mutasi di KCP tujuan',r=>r==='hr',0],['Pemberitahuan mutasi (tanpa persetujuan)',r=>r==='kepala',0],['Impor Excel master karyawan',r=>r==='hr'||r==='holding',0],['Mengonfirmasi pemetaan designation ke rumpun (unit sendiri)',ALL,0],['Mengonfirmasi pemetaan di semua unit',H,0]];
  const matrix='<div class="tw"><table class="matrix"><caption class="sr">Matriks hak akses</caption><thead><tr><th>Hak</th>'+P.map(r=>'<th>'+PERAN_LABEL[r]+'</th>').join('')+'</tr></thead><tbody>'+mrows.map(m=>'<tr><td>'+m[0]+'</td>'+P.map(r=>'<td>'+yn(m[1](r),typeof m[2]==='function'?m[2](r):(m[2]&&m[1](r)))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const ent=[
   ['akun_akses','user_id, peran (holding/kepala/hr), kcp_kode (kosong untuk HR Holding)'],
   ['unit','kode (TRSM, MIND, AHM, FARID, ICAL, RSP), nama, jenis (kcp/holding)'],
   ['rsp_departemen','id, nama (diisi HR Holding, tanpa nilai awal)'],
   ['karyawan','id (dari sistem sumber), nama, designation, rumpun, wajib_kpi (ya/tidak), kcp_kode, dept_id (hanya RSP), atasan_id, tanggal_masuk, tanggal_keluar, nonaktif_dari, nonaktif_sampai, status_kerja (aktif/keluar/nonaktif_sementara/pindah). Tidak ada hapus karyawan'],
   ['riwayat_penempatan','karyawan_id, kcp_kode, designation, berlaku_dari, berlaku_sampai, jenis (masuk/mutasi/pindah_posisi), mutasi_id'],
   ['mutasi','id, karyawan_id, kcp_asal, kcp_tujuan, designation_baru, tanggal_efektif, alasan, status (diajukan/disetujui/selesai/ditolak), diajukan_oleh, disetujui_oleh, diterima_oleh, catatan_penolakan'],
   ['designation_map','designation, rumpun, saran_wajib_kpi, status (jelas/konfirmasi/dikonfirmasi), dikonfirmasi_oleh'],
   ['kamus_kpi','kode, nama_kpi, definisi, rumus, tipe (MAX/MIN), satuan, sumber_data, cara_rekap (jumlah/rata-rata/terakhir; bawaan dari satuan, diubah HR Holding), basis_target (bulanan/mingguan, bawaan), asal_kcp (kosong untuk KPI resmi; terisi untuk KPI dari KCP yang disetujui), rumpun (Produksi/Sales/Support), level_relevan, status_verifikasi, sumber_asal, diverifikasi_oleh, versi'],
   ['kamus_kpi_designation','kode_kpi, designation (PJS dinormalisasi ke posisi asli)'],
   ['kpi_penetapan','id, karyawan_id, kcp_kode, tahun, status (draft/siap), ditetapkan_oleh (HR Holding), ditetapkan_pada'],
   ['kpi_item','id, penetapan_id, kcp_kode, referensi_id (boleh kosong), nama, tipe, satuan, definisi (KPI buatan KCP), target, bobot, basis_target (bulanan/mingguan, boleh diubah HR KCP tanpa validasi). Indikator, tipe, bobot, satuan, definisi lewat pengajuan yang divalidasi HR Holding'],
   ['kpi_target_minggu','item_id, bulan, minggu_ke, target (kosong = target bawaan item)'],
   ['kpi_realisasi','item_id, kcp_kode, bulan (1 sampai 12), aktual, diisi_oleh, diisi_pada'],
   ['impor_log','id, user_id, kcp_kode, jenis (indikator atau realisasi), nama_file, jumlah_baris, jumlah_sah, jumlah_disimpan, jumlah_menimpa, diurungkan, waktu'],
   ['parameter','kunci, nilai (contoh: cap_rasio = 1,2 berstatus asumsi)']];
  const open=[
   'Cap rasio 120%: asumsi, belum diputuskan.',
   'Kategori nilai akhir (contoh 50/70/86/100% dari slide pelatihan): asumsi, belum diputuskan.',
   'OKR masuk Nilai Akhir atau pelengkap di luar nilai: belum diputuskan. Mockup ini hanya memuat KPI.',
   'Tanggal kalender penilaian dan batas isi realisasi: menunggu HR Holding.',
   'Alur persetujuan (siapa mengesahkan KPI dan realisasi): belum diputuskan. Sistem memakai asumsi bahwa KCP menandai Siap setelah mengisi target.',
   'Nilai Target diisi KCP (keputusan pengguna). HR Holding menetapkan indikator, tipe, dan bobot. Batas target minimum dari holding belum dibangun.',
   'Peran PM Holding dan HR Holding digabung menjadi satu peran HR Holding (asumsi).',
   'Pengaturan Wajib KPI dan konfirmasi pemetaan dilakukan di halaman; HR KCP boleh untuk KCP sendiri, Kepala KCP ikut boleh (asumsi). ID karyawan TRSM-001 dan seterusnya bersifat sementara sampai ada ID dari sistem sumber.',
   'Pemetaan designation ke rumpun KPI dan saran Wajib KPI berasal dari nama designation (asumsi) sampai dikonfirmasi HR Holding atau HR KCP.',
   'Sumber data karyawan, login, dan peran di Trusmiverse dan Trusmicorp: belum diketahui, perlu ditanyakan ke tim IT.',
   'Saran tindakan di panel rincian adalah usulan dari materi pelatihan KPI-OKR, bukan kebijakan perusahaan.'];
  return '<div class="callout warn"><strong>Simulasi.</strong> Di sistem nyata, server memfilter data dari identitas login dan menolak akses di luar hak (403).</div>'
   +'<div class="card"><h2>Matriks hak akses</h2><p class="hint">Dihitung dari aturan yang sama dengan yang dipakai mockup. Akun aktif: '+esc(S.acct.nama)+'.</p>'+matrix+'</div>'
   +'<details class="card fold"><summary><h2>Pendekatan impor Excel yang dipilih</h2></summary><p class="hint">Dua impor terpisah, karena sifatnya beda: indikator dan bobot perlu validasi, target dan aktual tidak. Keduanya memakai template terisi dari sistem (karyawan, KPI, target sudah terisi), jadi HR KCP tinggal mengisi sel yang berubah.</p><p><strong>Indikator dan bobot.</strong> Hasilnya satu pengajuan per karyawan berstatus Menunggu validasi, sama seperti mengubah lewat form. Alasan wajib kecuali pengajuan awal, total bobot harus 100%.</p><p style="margin-top:8px"><strong>Target dan aktual.</strong> Kunci baris: ID karyawan + Kode KPI + Periode, kolom Aktual W1 sampai Wn. Langsung tersimpan, hanya untuk KPI yang sudah disetujui. Unggah ulang periode yang sama menimpa nilai lama dan bisa diurungkan.</p><p style="margin-top:8px"><strong>Pratinjau.</strong> Setiap baris diperiksa dengan alasan yang jelas. Baris sah tetap bisa disimpan, baris bermasalah bisa diunduh untuk diperbaiki. Setiap impor tercatat di riwayat.</p><p style="margin-top:8px"><strong>Alternatif yang dinilai.</strong> Sinkronisasi Google Sheets ditunda ke tahap 2: butuh otorisasi per akun, ada dua sumber kebenaran, dan perubahan di sheet bisa masuk tanpa validasi.</p><p style="margin-top:8px"><strong>Asumsi.</strong> Karyawan otomatis berstatus Siap bila setelah impor target semua KPI-nya lengkap dan bobot 100%. Akses dan validasi tetap harus ditegakkan di server saat dikembangkan.</p></details>'
   +'<details class="card fold"><summary><h2>Skema data usulan</h2></summary><p class="hint">Kolom kcp_kode ada di setiap tabel transaksi agar filter hak akses bisa diterapkan langsung. Rasio, nilai tertimbang, dan nilai akhir dihitung, tidak disimpan. Nama dan tipe kolom final mengikuti sistem tujuan.</p><div class="tw"><table><caption class="sr">Tabel usulan</caption><thead><tr><th>Tabel</th><th>Kolom</th></tr></thead><tbody>'+ent.map(e=>'<tr><td class="mono">'+e[0]+'</td><td>'+esc(e[1])+'</td></tr>').join('')+'</tbody></table></div></details>'
   +'<div class="card"><h2>Rumus seragam</h2><dl class="kv"><dt>MAX</dt><dd class="mono">rasio = aktual / target</dd><dt>MIN</dt><dd class="mono">rasio = target / aktual</dd><dt>Batas</dt><dd class="mono">rasio dibatasi 120% (asumsi)</dd><dt>Nilai</dt><dd class="mono">bobot x rasio, dijumlah per karyawan</dd><dt>Syarat</dt><dd>Total bobot 100%. Skala 1 sampai 5 tidak dipakai.</dd></dl></div>'
   +'<details class="card fold"><summary><h2>Keputusan yang masih terbuka</h2></summary><ul style="margin:0;padding-left:20px">'+open.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ul></details>'
   +'<details class="card fold" style="display:none"><summary><h2>Uji rumus dan akses</h2><span class="chip '+(pass===T.length?'ok':'bad')+'">Hasil: '+pass+' dari '+T.length+' lulus</span></summary><div class="tw"><table><thead><tr><th>Uji</th><th>Hasil</th></tr></thead><tbody>'+T.map(t=>'<tr><td>'+esc(t.nama)+'<br><span class="unit">'+esc(t.detail)+'</span></td><td>'+(t.ok?'<span class="chip ok">PASS</span>':'<span class="chip bad">FAIL</span>')+'</td></tr>').join('')+'</tbody></table></div></details>';
}

// ---------- form ----------
function curEmp(){return S.empId?empById(S.empId):null}
function viewForm(){
  const list=data();
  if(!list.length)return stateEmpty('Belum ada karyawan. Muat ulang data atau hubungi HR Holding bila data belum terisi.');
  let e=curEmp();
  if(!e||S.view==='kosong'||!list.includes(e)){const first=fpList()[0]||list.find(x=>x.kcp===S.kcp)||list[0];S.empId=first.id;e=first}
  const same=list.filter(x=>x.kcp===e.kcp),can=canStr(e),ro=S.mode==='real';
  const unit=e.kcp==='RSP'?'Holding RSP'+(e.dept?', '+esc(deptName(e.dept)):''):'KCP '+e.kcp;
  const head='<div class="card fhead"><div class="fwho"><span class="avatar lg" aria-hidden="true">'+esc(initials(e.nama))+'</span><div><h2 id="fm-title">'+esc(e.nama)+'</h2><p class="muted">'+esc(e.jabatan)+' &middot; '+unit+'</p></div>'+chipStatus(e)+'</div>'
   +'<div class="fpick"><span class="field"><label for="emp-sel">Ganti karyawan</label><select id="emp-sel">'+same.map(x=>'<option value="'+x.id+'"'+(x.id===e.id?' selected':'')+'>'+esc(x.nama)+'</option>').join('')+'</select></span></div>'
   +stepsHtml(e)+'</div>';
  const seg='<div class="segrow"><div class="seg" role="group" aria-label="Mode form"><button data-action="mode" data-m="susun" aria-pressed="'+!ro+'">'+ico('edit')+'Penyusunan</button><button data-action="mode" data-m="real" aria-pressed="'+ro+'">'+ico('clock')+'Realisasi</button></div>'
   +(ro?'<span class="field"><label for="mo-sel">Bulan</label><select id="mo-sel">'+MONTHS.map((m,i)=>'<option value="'+i+'"'+(i===S.mi?' selected':'')+'>'+monthName(i)+'</option>').join('')+'</select></span>':'')
   +'<details class="help"><summary>'+ico('alert')+'Bantuan</summary><ul><li>MAX: makin tinggi makin baik, capaian = aktual / target.</li><li>MIN: makin rendah makin baik, capaian = target / aktual.</li><li>Capaian dibatasi 120% (asumsi). Nilai = bobot x capaian.</li><li>Minggu: Senin sampai Minggu, tiap minggu minimal 5 hari. Bila tanggal 1 jatuh Kamis sampai Minggu, W1 diperpanjang sampai Minggu berikutnya. Di akhir bulan, sisa 5 hari atau lebih menjadi W sendiri, sisa kurang dari 5 hari digabung ke W terakhir. Jadi tiap bulan 4 atau 5 W.</li><li>Isi aktual per W (W1, W2, dst). Kolom Monthly terhitung otomatis dari W: jumlah, rata-rata, atau nilai W terakhir, sesuai cara rekap KPI di Kamus. Monthly baru terisi bila semua W terisi. Untuk KPI yang diukur sebulan sekali, isi satu W lalu klik Samakan dengan W terakhir (tidak tersedia untuk rekap jumlah). Target tetap target bulan, kecuali KPI berbasis target Mingguan: isi target dan aktual tiap W (target boleh beda tiap W), tiap W dinilai terhadap targetnya sendiri, dan Monthly adalah rata-rata capaian W. Mengubah target W tidak perlu validasi.</li><li>Basis target (bulanan atau per W) diatur per KPI per karyawan oleh HR KCP lewat pilihan di bawah Target, bawaannya dari Kamus. Mengubahnya tidak perlu validasi.</li><li>KPI tidak harus dari Kamus. Ketik nama KPI sendiri, lalu isi satuan di kolom Target, pilih tipe MAX atau MIN, dan tulis definisi singkat. KPI buatan sendiri tetap lewat pengajuan ke HR Holding, dan setelah disetujui masuk Kamus dengan penanda asal KCP.</li><li>Total bobot wajib 100%. Definisi dan sumber data ada di <a href="#perpustakaan">Kamus KPI</a>.</li><li>Mengubah KPI yang sudah Siap mengembalikan status ke Draft.</li></ul></details></div>';
  let note='';
  if(ro&&!e.siap)note='<div class="callout warn inline">'+ico('lock')+'<span>Aktual bisa diisi setelah KPI ditandai Siap.</span><button class="btn sm" data-action="mode-susun">Ke penyusunan</button></div>';
  else if(!ro)note=propPanel(e);
  const cols=ro?[['KPI',''],['Aktual per minggu','ed'],['Capaian','r'],['Nilai','r']]:[['KPI',can?'ed':''],['Tipe',can?'ed':''],['Target','ed'],['Basis target','ed'],['Bobot',can?'ed':'']].concat(can?[['','']]:[]);
  const th=cols.map(c=>'<th class="'+(c[1]==='r'?'r':'')+'">'+(c[0]&&!c[1]?'<span class="lk" title="Terkunci">'+ico('lock')+'</span>':'')+c[0]+'</th>').join('');
  const rows=fi(e).map((it,i)=>rowHtml(e,it,i,ro)).join('');
  const empty='<tr id="row-empty"><td colspan="'+cols.length+'"><div class="state"><p class="muted">Belum ada KPI.'+(can?'':' Menunggu HR Holding menetapkan indikator.')+'</p>'+(ro||!can?'':'<button class="btn pri" data-action="addrow">+ Tambah KPI pertama</button>')+'</div></td></tr>';
  const dl='<datalist id="unit-list">'+KUNITS.map(u=>'<option value="'+esc(u)+'"></option>').join('')+'</datalist><datalist id="lib-names">'+[...new Set(LIB.map(l=>l.nama).concat(kamusRows().map(k=>k.n)))].map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist>';
  const meter='<div class="meter" id="bobot-meter"></div>';
  const table='<div class="card"><div class="thead2"><h3>'+(ro?'Realisasi '+monthName(S.mi):'KPI dan target')+'</h3>'+meter+'</div>'+(ro?wkLegend(e):'')
   +'<div class="tw"><table class="frm'+(ro?' ro':'')+'"><caption class="sr">Form KPI '+esc(e.nama)+'</caption><thead><tr>'+th+'</tr></thead><tbody>'+(fi(e).length?rows:empty)+'</tbody>'
   +(ro?'<tfoot><tr><td colspan="2">Nilai akhir</td><td colspan="2" class="r" id="tot-nilai"></td></tr></tfoot>':'')+'</table></div>'+dl
   +(!ro&&can?'<p style="margin-top:10px"><button class="btn" data-action="addrow">+ Tambah KPI</button></p>':'')
   +(!ro&&e.prop&&S.acct.peran==='hr'&&!propWait(e)?'<span class="field" style="margin-top:12px;display:flex"><label for="prop-alasan">Alasan perubahan'+(propInit(e)?' (opsional untuk pengajuan awal)':' (dibaca HR Holding)')+'</label><input type="text" id="prop-alasan" maxlength="200" value="'+esc(e.prop.alasan||'')+'" placeholder="'+(propInit(e)?'Boleh dikosongkan':'Contoh: tugas baru sejak Januari, KPI ketiga diganti')+'"></span>':'')
   +'<div id="form-summary" style="margin-top:12px"></div>'
   +'<div class="actbar"><button class="btn" data-action="save">'+(ro?'Simpan realisasi':'Simpan draft')+'</button>'+(ro?'':(e.prop&&S.acct.peran!=='holding'?(S.acct.peran==='hr'&&!propWait(e)?'<button class="btn pri" data-action="prop-submit" id="btn-ajukan">'+ico('check')+'Ajukan ke HR Holding</button>':''):'<button class="btn pri" data-action="siap" id="btn-siap">'+ico('check')+'Tandai siap</button>'))+'<span class="unit" id="act-hint"></span></div></div>';
  if(!S.formOpen)return fpHtml();
  return fpHtml()+'<div class="fm-scrim" data-action="fm-close"></div><div class="fm-panel'+(ro?' ro':'')+'" role="dialog" aria-modal="true" aria-labelledby="fm-title" id="fm-panel"><div class="fm-bar"><span class="unit">Form KPI</span><button class="btn icon" data-action="fm-close" id="fm-x" aria-label="Tutup form" title="Tutup (Esc)">&times;</button></div>'+head+seg+note+table+'</div>';
}
function propDiffTable(e){
  const d=propDiff(e),lab={baru:['ok','Baru'],hapus:['bad','Dihapus'],ubah:['warn','Berubah'],tetap:['neu','Tetap']};
  const v=(x,f)=>x?(f==='bobot'?fmt(+x.bobot||0,0)+'%':f==='frek'?esc(frekTxt(x)):esc(x[f]||'-')):'-';
  const cell=(r,f)=>{const A=v(r.a,f),B=v(r.b,f);return r.k==='ubah'&&A!==B?'<span class="old">'+A+'</span> <span aria-hidden="true">&rarr;</span><span class="sr"> menjadi </span> <b>'+B+'</b>':(r.b?B:'<span class="old">'+A+'</span>')};
  return '<div class="tw"><table class="vdiff"><caption class="sr">Perbandingan KPI sebelum dan sesudah</caption><thead><tr><th>Perubahan</th><th>KPI</th><th>Tipe</th><th class="r">Bobot</th></tr></thead><tbody>'
   +d.rows.map(r=>'<tr><td><span class="chip '+lab[r.k][0]+'">'+lab[r.k][1]+'</span></td><td>'+cell(r,'nama')+(r.ch.length?'<br><span class="unit">'+esc(r.ch.join(', '))+'</span>':'')+(r.b&&r.b.cus&&!r.b.libId?'<br><span class="unit">KPI buatan KCP, satuan '+esc(r.b.satuan||'-')+'. Definisi: '+esc(r.b.def||'-')+'. Masuk Kamus setelah disetujui.</span>':'')+'</td><td>'+cell(r,'tipe')+'</td><td class="r num">'+cell(r,'bobot')+'</td></tr>').join('')
   +'</tbody><tfoot><tr><td colspan="3">Total bobot</td><td class="r num">'+fmt(sumBI(e.items),0)+'% <span aria-hidden="true">&rarr;</span> <b>'+fmt(sumBI(e.prop.items),0)+'%</b></td></tr></tfoot></table></div>';
}
function propPanel(e){
  const r=S.acct.peran;
  if(r==='holding')return e.prop&&e.prop.st==='diajukan'?'<div class="callout warn inline">'+ico('alert')+'<span>HR KCP mengajukan perubahan KPI karyawan ini ('+esc(propSummary(e))+'). Yang tampil di sini KPI yang berlaku.</span><a class="btn sm" href="#validasi">Buka Validasi KPI</a></div>':'';
  if(!e.prop)return r==='hr'&&canStr(e)?'<p class="lockline">'+ico('lock')+'<span>Ubah KPI, tipe, atau bobot bila perlu. Perubahan dikirim ke HR Holding sebagai satu pengajuan. Target dan basis target tidak perlu validasi. KPI buatan sendiri ikut pengajuan dan masuk Kamus setelah disetujui.</span></p>'
    :'<p class="lockline">'+ico('lock')+'<span>Kolom abu-abu ditetapkan HR Holding. Anda mengisi kolom <b>Target</b>, lalu <b>Tandai siap</b>.</span></p>';
  const p=e.prop,st=p.st;
  const ini=propInit(e),nm=ini?'Pengajuan awal':'Perubahan';
  const head=st==='diajukan'?'<strong>'+nm+' menunggu validasi HR Holding</strong><span>Diajukan '+esc(p.at)+'. '+(ini?'KPI berlaku setelah disetujui.':'KPI lama tetap berlaku untuk realisasi sampai disetujui.')+'</span>'
    :st==='dikembalikan'?'<strong>'+nm+' dikembalikan HR Holding</strong><span>Catatan: '+esc(p.note||'-')+'</span>'
    :'<strong>'+nm+' belum diajukan</strong><span>'+(ini?'KPI pertama karyawan ini. Berlaku setelah disetujui HR Holding.':'KPI lama tetap berlaku sampai HR Holding menyetujui.')+'</span>';
  const acts=r!=='hr'?'':(st==='diajukan'?'<button class="btn sm" data-action="prop-pull">Tarik pengajuan</button>':'<button class="btn sm" data-action="prop-cancel">Batalkan perubahan</button>');
  return '<div class="card vprop vprop-'+st+'"><div class="vhead"><span class="vtxt">'+head+'</span>'+acts+'</div>'
   +(ini?'':'<details class="vdet"><summary>Lihat perbedaan: '+esc(propSummary(e))+'</summary>'+propDiffTable(e)+'</details>')
   +((r!=='hr'||st==='diajukan')&&p.alasan?'<p class="unit">Alasan: '+esc(p.alasan)+'</p>':'')
   +'</div>';
}
function initials(n){return String(n||'').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()}
function stepsHtml(e){
  const can=canStr(e);
  const defsOk=fi(e).length>0&&fi(e).every(it=>String(it.nama||'').trim()&&(it.tipe==='MAX'||it.tipe==='MIN'))&&Math.round(sumBI(fi(e))*100)===10000;
  const tgtOk=fi(e).length>0&&fi(e).every(it=>+it.target>0);
  const realOk=e.siap&&fi(e).length>0&&fi(e).every(it=>it.akt[S.mi]!==undefined&&it.akt[S.mi]!=='');
  const st=[['Indikator dan bobot',defsOk,S.acct.peran==='holding'?'Anda menetapkan':(S.acct.peran==='hr'?'Diajukan ke HR Holding':'Oleh HR Holding')],['Target',tgtOk,'Diisi KCP'],['Tandai siap',e.siap,'Kunci penyusunan'],['Realisasi '+MONTHS[S.mi],realOk,'Aktual per minggu']];
  const cur=st.findIndex(s=>!s[1]);
  return '<ol class="steps" aria-label="Langkah pengisian">'+st.map((s,i)=>'<li class="'+(s[1]?'done':(i===cur?'cur':''))+'"><span class="dot" aria-hidden="true">'+(s[1]?ico('check'):(i+1))+'</span><span><b>'+esc(s[0])+'</b><small>'+(s[1]?'Selesai':esc(s[2]))+'</small></span><span class="sr">'+(s[1]?'selesai':(i===cur?'langkah saat ini':'belum'))+'</span></li>').join('')+'</ol>';
}
function rowHtml(e,it,i,ro){
  const can=canStr(e),lockD=ro||!can,n=i+1;
  const fmtv=v=>v===''||v===undefined?'':String(v).replace('.',',');
  const lockTxt=(txt,id)=>'<div class="locked"'+(id?' id="'+id+'"':'')+'>'+txt+'</div>';
  const tipeTxt=it.tipe==='MAX'?'<span class="chip neu" title="Makin tinggi makin baik">&uarr; MAX</span>':(it.tipe==='MIN'?'<span class="chip neu" title="Makin rendah makin baik">&darr; MIN</span>':'<span class="muted">-</span>');
  const lib=LIB.find(l=>l.id===it.libId);
  const kpi=lockD?lockTxt('<b>'+esc(it.nama||'-')+(it.bawaan?' <span class="chip neu">Bawaan Sales</span>':'')+'</b>'+'<small>'+esc(frekTxt(it))+(lib?', '+esc(lib.sumber):'')+'</small>')
    :'<input type="text" list="lib-names" id="f-nama-'+i+'" data-f="nama" data-i="'+i+'" value="'+esc(it.nama)+'" placeholder="Ketik atau pilih KPI" aria-label="KPI baris '+n+'"><div class="err" id="e-nama-'+i+'"></div>'
    +(it.cus&&!it.libId?'<input type="text" class="defin" id="f-def-'+i+'" data-f="def" data-i="'+i+'" value="'+esc(it.def||'')+'" placeholder="Definisi singkat KPI buatan KCP" maxlength="160" autocomplete="off" aria-label="Definisi KPI baris '+n+'"><div class="err" id="e-def-'+i+'"></div>':'')
    +(simOpen(it)?'<div class="sim" id="sim-'+i+'" role="status"><span>Mirip di Kamus: <b>'+esc(simOpen(it).n)+'</b></span><span class="inline"><button class="btn sm" data-action="use-kam" data-i="'+i+'" data-k="'+esc(simOpen(it).k)+'">Pakai KPI Kamus</button><button class="btn sm" data-action="keep-new" data-i="'+i+'">Tetap KPI baru</button></span></div>':'');
  const tipe=lockD?tipeTxt:'<select id="f-tipe-'+i+'" data-f="tipe" data-i="'+i+'" aria-label="Tipe baris '+n+'"><option value="">Pilih</option><option value="MAX"'+(it.tipe==='MAX'?' selected':'')+'>&uarr; MAX</option><option value="MIN"'+(it.tipe==='MIN'?' selected':'')+'>&darr; MIN</option></select><div class="err" id="e-tipe-'+i+'"></div>';
  const cusE=!!(it.cus&&!it.libId&&!lockD);
  const sfx=cusE?'<input type="text" class="sfx-in" list="unit-list" id="f-satuan-'+i+'" data-f="satuan" data-i="'+i+'" value="'+esc(it.satuan||'')+'" placeholder="Satuan" maxlength="20" autocomplete="off" aria-label="Satuan target baris '+n+'">':(it.satuan?'<span class="sfx">'+esc(it.satuan)+'</span>':'');
  const tbS=(S.acct.peran==='hr'||S.acct.peran==='holding')&&canWriteKcp(S.acct,e.kcp)?'<select class="tbsel" data-f="tb" data-i="'+i+'" id="f-tb-'+i+'" aria-label="Basis target baris '+n+'"><option value="bulanan"'+(tbOf(it)==='bulanan'?' selected':'')+'>Bulanan</option><option value="mingguan"'+(tbOf(it)==='mingguan'?' selected':'')+'>Per W (mingguan)</option></select>':(isWB(it)?'<span class="unit">Target per W</span>':'');
  const target=(ro||(propWait(e)&&S.acct.peran!=='holding'))?lockTxt(esc(fmtv(it.target)||'-')+' '+esc(it.satuan||''))
    :'<div class="ig"><input type="text" inputmode="decimal" id="f-target-'+i+'" data-f="target" data-i="'+i+'" value="'+esc(fmtv(it.target))+'" placeholder="0" aria-label="Target baris '+n+'">'+sfx+'</div><div class="err" id="e-target-'+i+'"></div>';
  const bobot=lockD?lockTxt(esc(fmtv(it.bobot)||'-')+'%')
    :'<div class="ig"><input type="text" inputmode="decimal" id="f-bobot-'+i+'" data-f="bobot" data-i="'+i+'" value="'+esc(fmtv(it.bobot))+'" placeholder="0" aria-label="Bobot baris '+n+'"><span class="sfx">%</span></div><div class="err" id="e-bobot-'+i+'"></div>';
  if(ro){
    const meta=tipeTxt+' <span>Target <b class="num">'+esc(fmtv(it.target)||'-')+' '+esc(it.satuan||'')+'</b></span> '+tbS+' <span>Bobot <b class="num">'+esc(fmtv(it.bobot)||'-')+'%</b></span>';
    return '<tr data-i="'+i+'"><td data-l="KPI" class="w-kpi"><div class="kcell"><span class="rn">'+n+'</span><div class="kin"><div class="locked"><b>'+esc(it.nama||'-')+(it.bawaan?' <span class="chip neu">Bawaan Sales</span>':'')+'</b><div class="kmeta">'+meta+'</div></div></div></div></td><td data-l="Aktual per minggu" class="w-akt">'+wkInputs(e,it,i)+'</td><td data-l="Capaian" class="r" id="cap-'+i+'"></td><td data-l="Nilai" class="r num" id="nil-'+i+'"></td></tr>';
  }
  let h='<tr data-i="'+i+'"><td data-l="KPI" class="w-kpi"><div class="kcell"><span class="rn">'+n+'</span><div class="kin">'+kpi+'</div></div></td><td data-l="Tipe" class="w-tipe">'+tipe+'</td>'+'<td data-l="Target" class="w-num">'+target+(cusE?'<div class="err" id="e-satuan-'+i+'"></div>':'')+'</td><td data-l="Basis target" class="w-tb">'+(tbS||'<span class="muted">Bulanan</span>')+'</td><td data-l="Bobot" class="w-num">'+bobot+'</td>';
  if(ro)h+='<td data-l="Aktual mingguan" class="w-akt">'+wkInputs(e,it,i)+'</td><td data-l="Capaian" class="r" id="cap-'+i+'"></td><td data-l="Nilai" class="r num" id="nil-'+i+'"></td>';
  else if(can)h+='<td><button class="btn sm danger icon" data-action="delrow" data-i="'+i+'" aria-label="Hapus KPI baris '+n+'" title="Hapus">&times;</button></td>';
  return h+'</tr>';
}
function refreshForm(showErr){
  const e=curEmp();if(!e)return;
  let tot=0,filled=0,sumN=0;
  fi(e).forEach((it,i)=>{
    tot+=(+it.bobot||0);
    const r=itRatio(it,S.mi);
    if(r!==null){filled++;sumN+=it.bobot*r}
    const c=$('cap-'+i),n=$('nil-'+i);
    if(c){const wa=wkAgg(it,S.mi),wr=$('wkr-'+i);if(wr&&wa)wr.innerHTML=wkNote(it,S.mi);{const wm=$('wkm-'+i);if(wm)wm.textContent=wkMonthly(it,S.mi);const wb=$('wks-'+i);if(wb){const nx=wb.nextElementSibling;if(nx&&nx.classList.contains('sr'))nx.remove();wb.outerHTML=wkSameBtn(e,it,i)}}c.innerHTML=r===null?(wa&&!wa.done&&wa.n?'<span class="muted">Menunggu W'+wa.miss.join(', W')+'</span>':'<span class="muted">-</span>'):'<span class="cap"><span class="mini"><i class="'+(r>=1?'ok':'bad')+'" style="width:'+Math.min(r/1.2*100,100)+'%"></i></span><span class="num">'+pct(r)+'</span></span>'}
    if(n)n.textContent=r===null?'-':fmt(it.bobot*r,2);
    const er=itemErrors(it);
    ['nama','tipe','target','bobot','satuan','def'].forEach(f=>{
      const box=$('e-'+f+'-'+i),inp=$('f-'+f+'-'+i);if(!box)return;
      const m=er.find(x=>x[0]===f);const touched=showErr||it._t;
      box.textContent=(m&&touched)?m[1]:'';
      if(inp){inp.classList.toggle('inp-bad',!!(m&&touched));inp.setAttribute('aria-invalid',String(!!(m&&touched)))}
    });
  });
  const ok=Math.round(tot*100)===10000,mt=$('bobot-meter');
  if(mt)mt.innerHTML=fi(e).length?'<span class="ml">Total bobot</span><span class="mbar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(tot)+'" aria-label="Total bobot"><i class="'+(ok?'ok':(tot>100?'bad':'warn'))+'" style="width:'+Math.min(tot,100)+'%"></i></span><span class="chip '+(ok?'ok':'bad')+'">'+fmt(tot,0)+'%'+(ok?'':', '+(tot<100?'kurang '+fmt(100-tot,0):'lebih '+fmt(tot-100,0)))+'</span>':'';
  const tn=$('tot-nilai');if(tn){tn.textContent=fi(e).length&&filled===fi(e).length&&ok?fmt(sumN,2)+'%':(fi(e).length?'Belum lengkap ('+filled+' dari '+fi(e).length+')':'')}
  const hint=$('act-hint'),bs=$('btn-siap');
  if(hint){let m='';
    if(S.mode!=='real'){
      if(!fi(e).length)m='Belum ada KPI.';
      else if(!ok)m=canStr(e)?'Total bobot harus 100%.':'Total bobot belum 100%. Hanya HR Holding yang bisa memperbaikinya.';
      else if(e.siap)m='Sudah Siap. Lanjut isi realisasi.';
    }
    hint.textContent=m;hint.className='unit'+(m&&!ok?' badtxt':'');}
  if(bs)bs.disabled=!fi(e).length||(!ok&&!canStr(e))||e.siap;
}
function showSummary(msgs,ok,ttl){
  const h=$('form-summary');if(!h)return;
  h.innerHTML=msgs.length?'<div class="callout '+(ok?'ok':'bad')+'" role="'+(ok?'status':'alert')+'"><strong>'+(ttl||(ok?'Berhasil':'Belum bisa ditandai siap'))+'</strong><ul style="margin:4px 0 0;padding-left:20px">'+msgs.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul></div>':'';
}

// ---------- pemilih karyawan berfilter dan pengisian massal (form Input KPI) ----------
const FP_PAGE=10;
const ST_LABEL={belum:'Belum disusun',draft:'Draft',siap:'Siap'};
function fpList(){
  const f=S.fp;let r=data();
  if(f.u!=='semua'&&canReadKcp(S.acct,f.u))r=r.filter(e=>e.kcp===f.u);
  if(f.r!=='semua')r=r.filter(e=>rumpunOf(e)===f.r);
  if(f.l!=='semua')r=r.filter(e=>levelOf(e)===f.l);
  if(f.st!=='semua')r=r.filter(e=>empStatus(e)===f.st);
  if(f.q.trim()){const q=f.q.trim().toLowerCase();r=r.filter(e=>(e.nama+' '+e.jabatan).toLowerCase().includes(q))}
  return r;
}
function fpHtml(){
  const f=S.fp,sc=scopeKcps(S.acct),sel=(id,lab,opts,v)=>'<span class="field"><label for="'+id+'">'+lab+'</label><select id="'+id+'">'+opts.map(o=>'<option value="'+esc(o[0])+'"'+(o[0]===v?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></span>';
  return '<div class="card fp"><div class="fphead"><h2>'+ico('users')+' Pilih karyawan</h2><span class="unit" id="fp-count"></span></div><p class="unit" style="margin:2px 0 12px">Klik nama atau tombol Isi KPI untuk membuka form.</p>'
   +'<div class="filters">'
   +(sc.length>1?sel('fp-u','Unit',[['semua','Semua unit']].concat(sc.map(k=>[k,unitLabel(k)])),f.u):'')
   +sel('fp-r','Rumpun',[['semua','Semua']].concat(RUMPUN_ALL.map(x=>[x,x])),f.r)
   +sel('fp-l','Level',[['semua','Semua']].concat(LEVEL_ALL.map(x=>[x,x])),f.l)
   +sel('fp-st','Status',[['semua','Semua'],['belum','Belum disusun'],['draft','Draft'],['siap','Siap']],f.st)
   +'<span class="field grow"><label for="fp-q">Cari</label><input type="search" id="fp-q" value="'+esc(f.q)+'" placeholder="Nama atau designation" autocomplete="off"></span></div>'
   +'<p class="unit" style="margin:-4px 0 10px">Hanya karyawan Wajib KPI = Ya. Level dari designation (ASUMSI), ubah di <a href="#karyawan">Master karyawan</a>.</p>'
   +'<div id="fp-table"></div><div id="fp-bulk"></div></div>';
}
function renderFP(){
  const host=$('fp-table');if(!host)return;
  const r=fpList(),n=r.length,pages=Math.max(1,Math.ceil(n/FP_PAGE));
  if(S.fp.page>=pages)S.fp.page=pages-1;if(S.fp.page<0)S.fp.page=0;
  const a=S.fp.page*FP_PAGE,sl=r.slice(a,a+FP_PAGE),ids=new Set(r.map(e=>e.id));
  S.fp.sel=S.fp.sel.filter(id=>ids.has(id));
  const multi=scopeKcps(S.acct).length>1,allOn=sl.length&&sl.every(e=>S.fp.sel.includes(e.id));
  const c=$('fp-count');if(c)c.textContent=n+' karyawan'+(S.fp.sel.length?', '+S.fp.sel.length+' dipilih':'');
  if(!n){host.innerHTML='<div class="state"><p class="muted">Tidak ada karyawan dengan filter ini.</p><button class="btn" data-action="fp-reset">Tampilkan semua status</button></div>';$('fp-bulk').innerHTML='';return}
  host.innerHTML='<div class="tw"><table class="fpt"><caption class="sr">Daftar karyawan</caption><thead><tr><th><input type="checkbox" class="chk" id="fp-all" aria-label="Pilih semua di halaman ini"'+(allOn?' checked':'')+'></th><th>Nama</th>'+(multi?'<th>Unit</th>':'')+'<th>Designation</th><th>Level</th><th>Rumpun</th><th>Status</th><th></th></tr></thead><tbody>'
   +sl.map(e=>'<tr'+(S.formOpen&&e.id===S.empId?' class="cur"':'')+'><td><input type="checkbox" class="chk" data-fpsel="'+esc(e.id)+'"'+(S.fp.sel.includes(e.id)?' checked':'')+' aria-label="Pilih '+esc(e.nama)+'"></td><td><button class="link nm" data-action="fp-open" data-id="'+esc(e.id)+'">'+esc(e.nama)+'</button></td>'+(multi?'<td>'+esc(unitLabel(e.kcp))+'</td>':'')+'<td>'+esc(e.jabatan)+(e.pjs?' <span class="chip neu" title="Penjabat Sementara">PJS</span>':'')+'</td><td>'+(levelOf(e)==='Belum dipetakan'?'<span class="chip warn">Belum dipetakan</span>':esc(levelOf(e)))+'</td><td>'+(e.rumpun?esc(e.rumpun):'<span class="chip warn">Belum dipetakan</span>')+'</td><td>'+chipStatus(e)+'</td><td><button class="btn sm" data-action="fp-open" data-id="'+esc(e.id)+'" aria-label="Isi KPI '+esc(e.nama)+'">'+(empStatus(e)==='belum'?'Isi KPI':'Ubah')+'</button></td></tr>').join('')+'</tbody></table></div>'
   +'<div class="inline" style="margin-top:8px"><button class="btn sm" data-action="fp-page" data-d="-1"'+(S.fp.page<=0?' disabled':'')+'>Sebelumnya</button><span class="unit">Halaman '+(S.fp.page+1)+' dari '+pages+'</span><button class="btn sm" data-action="fp-page" data-d="1"'+(S.fp.page>=pages-1?' disabled':'')+'>Berikutnya</button><button class="btn sm" data-action="fp-selall">Pilih semua '+n+' hasil filter</button>'+(S.fp.sel.length?'<button class="btn sm" data-action="fp-selnone">Batal pilih</button>':'')+'</div>';
  renderFPBulk();
}
function renderFPBulk(){
  const h=$('fp-bulk');if(!h)return;
  const sel=S.fp.sel.map(id=>empById(id)).filter(e=>e&&canWriteKcp(S.acct,e.kcp));
  if(!sel.length){h.innerHTML='<p class="unit" style="margin-top:10px">Centang beberapa karyawan untuk pengisian massal.</p>';return}
  const cur=curEmp(),hold=canEditDefs(S.acct);
  const names=[...new Set(sel.flatMap(e=>e.items.map(i=>i.nama)).filter(Boolean))].sort();
  let x='<div class="bulk"><h3>'+ico('check')+' Pengisian massal untuk '+sel.length+' karyawan</h3>';
  if(hold){
    const okSrc=cur&&cur.items.length;
    x+='<div class="bulkrow"><div><b>Terapkan KPI yang sama</b><small>Salin indikator, tipe, bobot, dan target dari karyawan yang terakhir dibuka'+(cur?' ('+esc(cur.nama)+', '+cur.items.length+' KPI, bobot '+fmt(sumB(cur),0)+'%)':'')+'. KPI lama mereka diganti, status menjadi Draft.</small></div>'
     +(S.fp.confirm?'<div class="inline"><button class="btn danger" data-action="fp-copy-yes">Ya, ganti KPI '+sel.length+' karyawan</button><button class="btn" data-action="fp-copy-no">Batal</button></div>':'<button class="btn pri" data-action="fp-copy"'+(okSrc?'':' disabled')+'>Terapkan KPI</button>')+'</div>';
  }
  x+='<div class="bulkrow"><div><b>Isi target yang sama</b><small>Hanya untuk karyawan terpilih yang memiliki KPI tersebut.</small></div>'
   +(names.length?'<div class="inline"><span class="field"><label for="fp-kpi">KPI</label><select id="fp-kpi">'+names.map(nm=>'<option>'+esc(nm)+'</option>').join('')+'</select></span><span class="field"><label for="fp-tgt">Target</label><input type="text" inputmode="decimal" id="fp-tgt" placeholder="0" style="width:110px"></span><button class="btn pri" data-action="fp-target" style="align-self:end">Terapkan target</button></div>':'<span class="unit">Karyawan terpilih belum punya KPI.'+(hold?'':' Menunggu HR Holding.')+'</span>')+'</div>';
  if(!hold)x+='<p class="lockline" style="margin-top:8px">'+ico('lock')+'<span>Indikator dan bobot massal hanya oleh HR Holding.</span></p>';
  h.innerHTML=x+'</div>';
}

function closeForm(){if(!S.formOpen)return;const id=S.empId;S.formOpen=false;render();const b=document.querySelector('#fp-table [data-action="fp-open"][data-id="'+id+'"].btn')||$('fp-q');if(b)b.focus()}
// ---------- shell render ----------
function navLink(r,label,icon){
  const allowed=canView(S.acct,r);
  return '<a href="#'+r+'" title="'+esc(label)+'"'+(S.route===r?' aria-current="page"':'')+'>'+ico(icon)+'<span class="lbl">'+esc(label)+'</span>'+(allowed?'':'<span class="lock">Terkunci</span>')+'</a>';
}
function renderNav(){
  const grp=['operasional','manajemen','holding'];
  $('nav').innerHTML=navLink('beranda','Beranda','home')
   +'<button class="nv" data-action="navgrp" aria-expanded="'+S.navOpen+'" aria-controls="nav-sub" title="Dashboard Center">'+ico('grid')+'<span class="lbl">Dashboard Center</span><span class="ic chev" style="margin-left:auto;'+(S.navOpen?'':'transform:rotate(-90deg)')+'"><svg viewBox="0 0 24 24">'+ICONS.chev+'</svg></span></button>'
   +'<div class="sub" id="nav-sub"'+(S.navOpen?'':' hidden')+'>'+navLink('operasional','Operasional (HR KCP)','users')+navLink('manajemen','Manajemen (Kepala KCP)','chart')+navLink('holding','Holding','shield')+'</div>'
   +navLink('form','Input KPI','edit')+navLink('validasi','Validasi KPI'+(S.emps&&S.acct.peran==='holding'?valCountTxt():''),'check')+navLink('impor','Impor dari Excel','upload')+navLink('karyawan','Master karyawan'+mutPendTxt(),'users')+navLink('perpustakaan','Kamus KPI','book')+navLink('akses','Hak akses dan skema','lock')+(S.acct.super?navLink('pin','Kelola PIN','lock'):'');
  $('avatar').textContent=S.acct.super?'SA':(S.acct.peran==='holding'?'HH':(S.acct.peran==='kepala'?'KK':'HR'));
  $('who-n').textContent=S.acct.nama;$('who-r').textContent=S.acct.kcp?'KCP '+S.acct.kcp:'Seluruh KCP dan Holding RSP';
}
function renderControls(){
  const r=S.route,parts=[],locked=S.acct.peran!=='holding';
  if(!canView(S.acct,r)){$('controls').innerHTML='';return}
  if(r==='operasional'||r==='manajemen')parts.push('<span class="field"><label for="kcp-sel">KCP'+(locked?' (terkunci sesuai peran)':'')+'</label><select id="kcp-sel"'+(locked?' disabled':'')+'>'+scopeKcps(S.acct).map(k=>'<option value="'+k+'"'+(k===S.kcp?' selected':'')+'>'+unitLabel(k)+'</option>').join('')+'</select></span>');
  if(r==='beranda'||r==='operasional'||r==='manajemen'||r==='holding')parts.push('<span class="field"><label for="mon-sel">Bulan</label><select id="mon-sel">'+MONTHS.map((m,i)=>'<option value="'+i+'"'+(i===S.mi?' selected':'')+'>'+monthName(i)+'</option>').join('')+'</select></span>');
  $('controls').innerHTML=parts.join('');
}
function render(){
  if(!S.auth)return;
  S.route=routeFromHash();
  if(!canReadKcp(S.acct,S.kcp))S.kcp=scopeKcps(S.acct)[0];
  renderNav();renderControls();renderThemeBtn();document.body.classList.toggle('fmlock',!!(S.formOpen&&S.route==='form'));
  const a=$('app'),label=(ROUTES.find(r=>r[0]===S.route)||[])[1];
  $('page-title').textContent=label;
  let h;
  if(!canView(S.acct,S.route))h=viewDenied();
  else if(S.view==='memuat'&&S.route!=='akses')h=stateLoading();
  else if(S.view==='galat'&&S.route!=='akses')h=stateError();
  else if(!S.emps.length&&['operasional','manajemen','holding','form','beranda','karyawan'].includes(S.route))h=stateEmpty('Master karyawan kosong. Muat ulang data atau hubungi HR Holding bila data belum terisi.');
  else h=({beranda:viewBeranda,operasional:viewOps,form:viewForm,validasi:viewValidasi,manajemen:viewMgmt,holding:viewHolding,impor:viewImpor,karyawan:viewKaryawan,perpustakaan:viewLib,akses:viewAkses,pin:viewPin})[S.route]();
  a.innerHTML=h;
  document.title='Trusmi Performance Hub, '+label;
  if(canView(S.acct,S.route)&&(S.view==='normal'||S.view==='kosong')){
    if(S.route==='operasional'&&$('ops-table'))renderOpsTable();
    if(S.route==='perpustakaan'){renderLibList();renderAsg()}
    if(S.route==='karyawan'&&$('k-table'))renderKTable();
    if(S.route==='form'&&$('bobot-meter'))refreshForm(false);
    if(S.route==='form'&&$('fp-table'))renderFP();
    if(S.route==='validasi'&&$('val-list'))renderValList();
  }
  if(S.drill)renderDrawer();
}

document.addEventListener('toggle',ev=>{if(ev.target&&ev.target.id==='fp-d')S.fpOpen=ev.target.open},true);
// ---------- tema ----------
const TH_KEY='kpi-theme';
try{const s=localStorage.getItem(TH_KEY);if(s==='dark'||s==='light')document.documentElement.dataset.theme=s}catch(x){}
function curTheme(){const a=document.documentElement.dataset.theme;if(a==='dark'||a==='light')return a;return (window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}
function renderThemeBtn(){const b=$('theme-btn');if(!b)return;const d=curTheme()==='dark';b.setAttribute('aria-pressed',String(d));b.setAttribute('aria-label',d?'Ganti ke mode cerah':'Ganti ke mode gelap');b.innerHTML=ico(d?'sun':'moon')+'<span>'+(d?'Mode cerah':'Mode gelap')+'</span>'}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',renderThemeBtn)}catch(x){}
// ---------- events ----------
document.addEventListener('click',ev=>{
  const dr=ev.target.closest('[data-drill]');
  if(dr&&!ev.target.closest('[data-action],input,label')){openDrill(dr.dataset.drill,dr);return}
  const b=ev.target.closest('[data-action]');if(!b)return;
  const a=b.dataset.action,e=curEmp();
  if(a.startsWith('mx-')||a.startsWith('mut-')){mxAction(a,b);return}
  if(e&&['addrow','save','siap','delrow','wk-same'].includes(a)&&!canWriteKcp(S.acct,e.kcp)){toast('Akses ditolak: akun Anda tidak boleh mengubah KCP '+e.kcp+'.');return}
  if(['addrow','delrow','use-kam','keep-new'].includes(a)&&!(e&&canStr(e))){toast(propWait(e)?'Pengajuan sedang divalidasi HR Holding. Tarik pengajuan dulu untuk mengubah.':'Akses ditolak: indikator dan bobot ditetapkan HR Holding.');return}
  if(a==='addlib'&&!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang boleh mengubah indikator dan bobot.');return}
  if(['prop-submit','prop-cancel','prop-pull'].includes(a)){
    if(!e||!e.prop||S.acct.peran!=='hr'||!canWriteKcp(S.acct,e.kcp)){toast('Akses ditolak.');return}
    if(a==='prop-cancel'){e.prop=null;persist();render();toast('Perubahan dibatalkan. KPI kembali ke versi yang berlaku.');const n=$('fm-x');if(n)n.focus();return}
    if(a==='prop-pull'){e.prop.st='draft';e.prop.hist=(e.prop.hist||[]).concat([{at:todayTxt(),st:'Ditarik'}]);persist();render();toast('Pengajuan ditarik. Anda bisa mengubahnya lagi.');return}
    const m=propProblems(e);refreshForm(true);if(m.length){showSummary(m,false,'Belum bisa diajukan');return}
    e.prop.st='diajukan';e.prop.at=todayTxt();e.prop.note='';e.prop.hist=(e.prop.hist||[]).concat([{at:e.prop.at,st:'Diajukan'}]);persist();toast('Perubahan KPI '+e.nama+' diajukan ke HR Holding.');closeForm();return}
  if(['val-approve','val-return','val-bulk','val-same','val-open','val-st','val-none','val-page'].includes(a)){valAction(a,b);return}
  if(a==='kpage'){S.kpage+=+b.dataset.d;renderKTable();return}
  if(a==='k-reset'){S.ku='semua';S.kw='semua';S.kr='semua';S.kl='semua';S.ks='semua';S.kq='';S.kpage=0;render();return}
  if(a==='k-bulk'){const v=b.dataset.v==='1';const r=kFiltered().filter(x=>canSetWajib(S.acct,x.kcp));if(!r.length){toast('Tidak ada karyawan yang bisa diubah.');return}
    r.forEach(x=>{const o=S.emps.find(y=>y.id===x.id);if(o){o.wajib=v;o.wm=true}});persist();render();toast('Wajib KPI = '+(v?'Ya':'Tidak')+' untuk '+r.length+' karyawan.');return}
  if(a==='map-ok'){if(!canMap(S.acct)){toast('Akses ditolak.');return}applyMap(b.dataset.key,{});toast('Pemetaan dikonfirmasi.');return}
  if(a==='dept-add'){
    if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang mengelola departemen.');return}
    const nm=(($('k-dname')||{}).value||'').trim().replace(/\s+/g,' ');
    if(nm.length<2){S.rspMsg='Isi nama departemen minimal 2 huruf.';render();return}
    if(S.depts.some(d=>d.nama.toLowerCase()===nm.toLowerCase())){S.rspMsg='Departemen "'+nm+'" sudah ada.';render();return}
    const mx=S.depts.reduce((m,d)=>Math.max(m,+String(d.id).slice(1)||0),0);
    S.depts.push({id:'D'+(mx+1),nama:nm});S.rspMsg='';persist();render();toast('Departemen ditambahkan.');return}
  if(a==='dept-del'){
    if(!canEditDefs(S.acct)){toast('Akses ditolak.');return}
    S.emps.forEach(e=>{if(e.dept===b.dataset.id)e.dept=null});S.depts=S.depts.filter(d=>d.id!==b.dataset.id);S.rspMsg='';persist();render();toast('Departemen dihapus. Karyawannya menjadi belum ditetapkan departemen.');return}
  if(a==='rsp-add'){
    if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang mengelola karyawan Holding RSP.');return}
    const nm=(($('k-en')||{}).value||'').trim().replace(/\s+/g,' '),dg=(($('k-ed')||{}).value||'').trim().replace(/\s+/g,' '),dp=($('k-edp')||{}).value,wv=($('k-ew')||{}).value;
    if(nm.length<2||!dg){S.rspMsg='Isi nama karyawan dan designation.';render();return}
    if(!dp){S.rspMsg='Pilih departemen.';render();return}
    if(S.emps.some(e=>e.kcp==='RSP'&&e.nama.toLowerCase()===nm.toLowerCase()&&keyOf(e.jabatan)===keyOf(dg))){S.rspMsg='Karyawan dengan nama dan designation yang sama sudah ada di Holding RSP.';render();return}
    const di=desigInfo(dg,S.override),mx=S.emps.filter(e=>e.kcp==='RSP').reduce((m,e)=>Math.max(m,+String(e.id).slice(4)||0),0);
    S.emps.push({id:'RSP-'+String(mx+1).padStart(3,'0'),kcp:'RSP',nama:nm,jabatan:dg,jabatanLama:'',deptLama:'',rumpun:di.r,level:di.l,wajib:wv==='saran'?di.w===1:wv==='1',wm:wv!=='saran',dept:dp,siap:false,items:[]});{const ne=S.emps[S.emps.length-1];if(isSales(ne)&&ne.wajib)ne.items=salesDefault(ne)}
    S.rspMsg='';persist();render();toast('Karyawan Holding RSP ditambahkan.');return}
  if(a==='rsp-del'){
    if(!canEditDefs(S.acct)){toast('Akses ditolak.');return}
    S.emps=S.emps.filter(e=>!(e.id===b.dataset.id&&e.kcp==='RSP'));persist();render();toast('Karyawan dihapus.');return}
  if(a==='theme'){const n=curTheme()==='dark'?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem(TH_KEY,n)}catch(x){}renderThemeBtn();toast(n==='dark'?'Mode gelap aktif.':'Mode cerah aktif.');return}
  if(a==='fp-open'){const x=empById(b.dataset.id);if(!x){toast('Akses ditolak.');return}S.empId=x.id;S.formOpen=true;S.mode=x.siap?'real':'susun';render();const f=$('fm-x');if(f)f.focus();return}
  if(a==='fm-close'){closeForm();return}
  if(a==='fp-page'){S.fp.page+=+b.dataset.d;renderFP();return}
  if(a==='fp-reset'){S.fp.st='semua';S.fp.page=0;render();return}
  if(a==='fp-selall'){S.fp.sel=fpList().filter(e=>canWriteKcp(S.acct,e.kcp)).map(e=>e.id);renderFP();return}
  if(a==='fp-selnone'){S.fp.sel=[];S.fp.confirm=false;renderFP();return}
  if(a==='fp-copy'){if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang boleh mengubah indikator dan bobot.');return}S.fp.confirm=true;renderFPBulk();return}
  if(a==='fp-copy-no'){S.fp.confirm=false;renderFPBulk();return}
  if(a==='fp-copy-yes'){
    if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang boleh mengubah indikator dan bobot.');return}
    const src=curEmp();if(!src||!src.items.length){toast('Buka karyawan sumber yang sudah punya KPI.');return}
    let n=0;S.fp.sel.forEach(id=>{const t=empById(id);if(!t||t.id===src.id||!canWriteKcp(S.acct,t.kcp))return;
      t.items=src.items.map((it,k)=>({id:t.id+'-'+(k+1),libId:it.libId,nama:it.nama,tipe:it.tipe,satuan:it.satuan,target:it.target,bobot:it.bobot,akt:{},bawaan:it.bawaan,frek:it.frek,rekap:it.rekap}));t.siap=false;n++});
    S.fp.confirm=false;S.fp.sel=[];persist();render();toast('KPI diterapkan ke '+n+' karyawan sebagai Draft.');return}
  if(a==='fp-target'){
    const nm=($('fp-kpi')||{}).value,v=parseNum(($('fp-tgt')||{}).value||'');
    if(!(v>0)){toast('Isi target berupa angka lebih dari 0.');const i=$('fp-tgt');if(i)i.focus();return}
    let n=0;S.fp.sel.forEach(id=>{const t=empById(id);if(!t||!canWriteKcp(S.acct,t.kcp))return;t.items.forEach(it=>{if(it.nama===nm){it.target=v;t.siap=false;n++}})});
    persist();render();toast('Target '+nm+' diisi untuk '+n+' karyawan.');return}
  if(a==='close-drill'){closeDrill();return}
  if(a==='navtog'){const sd=$('side'),o=!sd.classList.contains('open');sd.classList.toggle('open',o);b.setAttribute('aria-expanded',String(o));b.textContent=o?'Tutup':'Menu';return}
  if(a==='collapse'){const sh=$('shell');sh.classList.toggle('collapsed');const c=sh.classList.contains('collapsed');b.setAttribute('aria-expanded',String(!c));b.setAttribute('aria-label',c?'Perluas menu':'Ciutkan menu');b.innerHTML=c?'&raquo;':'&laquo;';return}
  if(a==='navgrp'){S.navOpen=!S.navOpen;renderNav();return}
  if(a==='imp-kind'){S.imp.k=b.dataset.k;S.imp.csv=null;render();return}
  if(a==='imp-dl'){S.imp.csv=null;impDownload();return}
  if(a==='imp-bad'){impDownloadBad();return}
  if(a==='imp-reset'){S.imp[S.imp.k]=impNew();render();return}
  if(a==='imp-filter'){const P=S.imp[S.imp.k];P.filter=b.dataset.f;P.page=0;refreshRev();const n=document.querySelector('[data-action="imp-filter"][data-f="'+P.filter+'"]');if(n)n.focus();return}
  if(a==='imp-page'){const P=S.imp[S.imp.k];P.page=Math.max(0,P.page+(+b.dataset.v));refreshRev();const n=document.querySelector('[data-action="imp-page"][data-v="'+b.dataset.v+'"]:not(:disabled)')||document.querySelector('#imp-rev .tw');if(n)n.focus({preventScroll:true});return}
  if(a==='imp-save'){impSave();return}
  if(a==='imp-undo'){impUndo();return}
  if(a==='drill-back'){S.drill=S.stack.pop()||null;renderDrawer();return}
  if(a==='go-mgmt'){if(!canReadKcp(S.acct,b.dataset.kcp)){toast('Akses ditolak: KCP di luar hak akses akun Anda.');return}S.kcp=b.dataset.kcp;S.drill=null;S.stack=[];renderDrawer();if(location.hash==='#manajemen')render();else location.hash='#manajemen';window.scrollTo(0,0);return}
  if(a==='open'){if(!empById(b.dataset.id)){toast('Akses ditolak: karyawan di luar hak akses akun Anda.');return}S.empId=b.dataset.id;S.formOpen=true;S.mode=b.dataset.mode||(empById(b.dataset.id).siap?'real':'susun');S.drill=null;S.stack=[];renderDrawer();if(location.hash==='#form')render();else location.hash='#form';window.scrollTo(0,0);return}
  if(a==='filter'){S.filter=b.dataset.f;S.opage=0;renderOpsTable();return}
  if(a==='ops-page'){S.opage=(S.opage||0)+(+b.dataset.d);renderOpsTable();const t=$('ops-table');if(t)t.scrollIntoView({block:'start'});return}
  if(a==='reset-filter'){S.filter='semua';S.q='';S.opage=0;renderOpsTable();return}
  if(a==='asg-open'){asgOpen(S.ksel.slice(),'[data-action="asg-open"]');return}
  if(a==='asg-one'){asgOpen([b.dataset.id],'[data-action="asg-one"][data-id="'+b.dataset.id+'"]');return}
  if(a==='asg-close'){asgClose();return}
  if(S.asg&&a==='asg-rmk'){S.asg.kpis=S.asg.kpis.filter(x=>x!==b.dataset.id);renderAsg();return}
  if(S.asg&&a==='asg-next'){if(S.asg.step===2&&!S.asg.sel.length)return;S.asg.step=Math.min(3,S.asg.step+1);renderAsg();const h=$('asg-title');if(h)h.closest('.fm-panel').scrollTop=0;const x=$('asg-x');if(x)x.focus();return}
  if(S.asg&&a==='asg-back'){S.asg.step=Math.max(1,S.asg.step-1);renderAsg();const x=$('asg-x');if(x)x.focus();return}
  if(S.asg&&a==='asg-page'){S.asg.page+=+b.dataset.d;renderAsgList();return}
  if(S.asg&&a==='asg-selall'){S.asg.sel=[...new Set(S.asg.sel.concat(asgCands().map(e=>e.id)))];renderAsgList();return}
  if(S.asg&&a==='asg-selnone'){S.asg.sel=[];renderAsgList();return}
  if(S.asg&&a==='asg-reset'){Object.assign(S.asg.f,{u:'semua',r:'semua',l:'semua',st:'semua',q:'',rel:false});S.asg.page=0;renderAsg();return}
  if(S.asg&&a==='asg-apply'){asgApply();return}
  if(a==='ksel-none'){S.ksel=[];renderLibList();return}
  if(a==='kres-x'){S.kres=null;renderLibList();return}
  if(a==='reset-lib'){S.lq='';S.lr='semua';S.ld='semua';S.lp='semua';S.lpage=0;render();return}
  if(a==='lib-view'){S.lview=b.dataset.v;S.lpage=0;render();const n=document.querySelector('[data-action="lib-view"][data-v="'+S.lview+'"]');if(n)n.focus();return}
  if(a==='asg-pkg'){asgOpen(b.dataset.v.split(','),'[data-action="asg-pkg"][data-i="'+b.dataset.i+'"]');return}
  if(a==='lib-div'){S.ld=b.dataset.v;S.lr='semua';S.lpage=0;render();return}
  if(a==='lib-rp'){S.lr=b.dataset.v;S.ld='semua';S.lp='semua';S.lpage=0;render();return}
  if(a==='lib-page'){S.lpage=Math.max(0,S.lpage+(+b.dataset.v));renderLibList();const l=$('lib-list');if(l)l.scrollIntoView({block:'start'});return}
  if(a==='retry'){muatUlang();return}
  if(a==='reload-data'){muatUlang();return}
  if(a==='mode-susun'){S.mode='susun';render();return}
  if(a==='mode'){S.mode=b.dataset.m==='real'?'real':'susun';render();return}
  if(a==='addrow'&&e){ensureProp(e);fi(e).push({id:newItemId(e),libId:null,cus:true,nama:'',tipe:'',satuan:'',def:'',target:'',bobot:'',akt:{}});touch(e);persist();render();const i=fi(e).length-1;const f=$('f-nama-'+i);if(f)f.focus();return}
  if(a==='save'&&e){persist();toast((S.mode==='real'?'Realisasi ':'Draft ')+e.nama+' disimpan.');closeForm();return}
  if(a==='siap'&&e){
    const m=[];
    if(e.prop&&S.acct.peran!=='holding'){toast('Ada perubahan KPI yang belum disetujui HR Holding.');return}
    if(!e.items.length)m.push('Tambahkan minimal satu KPI.');
    e.items.forEach((it,i)=>itemErrors(it).forEach(x=>m.push('Baris '+(i+1)+': '+x[1])));
    if(e.items.length&&Math.round(sumB(e)*100)!==10000)m.push('Total bobot harus tepat 100%. Saat ini '+fmt(sumB(e),0)+'%.');
    refreshForm(true);
    if(m.length){showSummary(m,false);return}
    kamusIngest(e,e.items);e.siap=true;persist();toast('KPI '+e.nama+' ditandai Siap.');closeForm();return}
  if(a==='wk-same'&&e){const it=e.items[+b.dataset.i];if(!it||!e.siap||rekapOf(it)==='jumlah')return;const has=x=>x!==null&&x!==undefined&&x!=='',n=weeksOf(S.mi).length;it.aw=it.aw||{};const arr=it.aw[S.mi]=(it.aw[S.mi]||[]).slice(0,n);let last=null;for(let k=0;k<n;k++)if(has(arr[k]))last=arr[k];
    if(last===null){toast('Isi minimal satu minggu dulu.');return}
    for(let k=0;k<n;k++)if(!has(arr[k]))arr[k]=last;if(it.im)delete it.im[S.mi];syncWk(it,S.mi);persist();render();const nb=$('wks-'+b.dataset.i);if(nb)nb.focus();toast('Minggu kosong disamakan dengan minggu terakhir ('+String(last).replace('.',',')+').');return}
  if(a==='use-kam'&&e){ensureProp(e);const it=fi(e)[+b.dataset.i],k=kamusRows().find(x=>x.k===b.dataset.k);if(!it||!k)return;it.nama=k.n;it.libId=kLib(k);it.tipe=k.t;it.satuan=k.s;delete it.cus;delete it.simOk;delete it.def;frekInit(it,k.f,k.s);touch(e);persist();render();toast('KPI diganti dengan KPI Kamus: '+k.n+'.');return}
  if(a==='keep-new'&&e){ensureProp(e);const it=fi(e)[+b.dataset.i];if(!it)return;it.simOk=true;persist();render();const n=$('f-nama-'+b.dataset.i);if(n)n.focus();return}
  if(a==='kam-save'){if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang melengkapi Kamus.');return}const c=b.dataset.code,en=(S.kc||[]).find(x=>x.k===c);if(!en)return;const r=$('kam-r'),sd=$('kam-sd'),d=$('kam-d');if(r)en.r=r.value.trim();if(sd)en.sd=sd.value.trim();if(d&&d.value.trim())en.d=d.value.trim();persist();renderDrawer();toast('Rumus dan sumber data disimpan di Kamus.');return}
  if(a==='delrow'&&e){ensureProp(e);fi(e).splice(+b.dataset.i,1);touch(e);persist();render();return}
  if(a==='addlib'){
    let l=LIB.find(x=>x.id===b.dataset.id);const t=curEmp();
    if(!l){const k=KAMUS_PRD.concat(KAMUS_SUP).find(x=>x.k===b.dataset.id);if(!k||!k.t){toast('KPI ini belum punya tipe MAX/MIN. Lengkapi dulu di kamus.');return}l={id:k.k,nama:k.n,tipe:k.t,satuan:k.s||''}}
    if(!t){toast('Buka form karyawan dari menu Input KPI dulu, lalu terapkan KPI.');return}
    t.items.push(frekInit({id:t.id+'-'+(t.items.length+1),libId:l.id,nama:l.nama,tipe:l.tipe,satuan:l.satuan,target:'',bobot:'',akt:{}},l.frek||l.f,l.satuan,l.rk));t.siap=false;persist();
    toast('"'+l.nama+'" ditambahkan ke form '+t.nama+'. Buka Form KPI untuk mengisi target dan bobot.');return}
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&S.drill){closeDrill();return}
  if(ev.key==='Escape'&&S.asg){asgClose();return}
  if(ev.key==='Tab'&&S.asg&&!S.drill){const p=$('asg-panel');if(p){const f=[...p.querySelectorAll('button,a[href],input,select')].filter(x=>!x.disabled&&x.offsetParent!==null);if(f.length){const first=f[0],last=f[f.length-1];
    if(!p.contains(document.activeElement)||(ev.shiftKey&&document.activeElement===first)){ev.preventDefault();(ev.shiftKey?last:first).focus();return}
    if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus();return}}}}
  if(ev.key==='Escape'&&S.formOpen&&S.route==='form'){closeForm();return}
  if(ev.key==='Tab'&&S.formOpen&&S.route==='form'&&!S.drill){
    const p=$('fm-panel');if(p){const f=[...p.querySelectorAll('button,a[href],input,select,summary')].filter(x=>!x.disabled&&x.offsetParent!==null);if(f.length){const first=f[0],last=f[f.length-1];
    if(!p.contains(document.activeElement)||(ev.shiftKey&&document.activeElement===first)){ev.preventDefault();(ev.shiftKey?last:first).focus();return}
    if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus();return}}}}
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('tr[data-drill],g[data-drill]')){ev.preventDefault();openDrill(ev.target.dataset.drill,ev.target);return}
  if(ev.key==='Tab'&&S.drill){
    const p=document.querySelector('#drawer .panel');if(!p)return;
    const f=[...p.querySelectorAll('button,a[href],input,select,[tabindex="0"]')].filter(x=>!x.disabled);if(!f.length)return;
    const first=f[0],last=f[f.length-1];
    if(!p.contains(document.activeElement)||(ev.shiftKey&&document.activeElement===first)){ev.preventDefault();last.focus()}
    else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}
  }
});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='fp-q'){S.fp.q=t.value;S.fp.page=0;S.fp.sel=[];renderFP();return}
  if(t.id==='k-q'){S.kq=t.value;S.kpage=0;const pos=t.selectionStart;renderKTable();return}
  if(t.id==='ops-q'){S.q=t.value;S.opage=0;const pos=t.selectionStart;renderOpsTable();const n=$('ops-q');if(n){n.focus();n.setSelectionRange(pos,pos)}return}
  if(t.id==='val-q'){S.val.q=t.value;S.val.page=0;renderValList();return}
  if(t.id==='lib-q'){S.lq=t.value;S.lpage=0;renderLibList();const ps=kamusPositions(),p=$('lib-p');if(p){if(S.lp!=='semua'&&!ps.includes(S.lp))S.lp='semua';p.innerHTML=[['semua','Semua posisi ('+ps.length+')']].concat(ps.map(x=>[x,x])).map(o=>'<option value="'+esc(o[0])+'"'+(S.lp===o[0]?' selected':'')+'>'+esc(o[1])+'</option>').join('')}return}
  if(S.asg&&t.id==='asg-q'){S.asg.f.q=t.value;S.asg.page=0;renderAsgList();return}
  if(S.asg&&t.id==='asg-bobot'){S.asg.bobot=t.value;const ok=asgBobot()!==null;const fs=t.closest('fieldset');let e=fs.querySelector('.err');if(!ok&&!e){fs.insertAdjacentHTML('beforeend','<p class="err" role="alert">Isi angka lebih dari 0 sampai 100.</p>')}else if(ok&&e)e.remove();
    const p=asgPlan(),b=asgBobot();document.querySelectorAll('#asg-panel tbody tr').forEach((tr,i)=>{const x=p[i];if(x){const c=tr.children[4];if(c)c.textContent=fmt(x.after,0)+'%'}});asgFoot();return}
  if(t.id==='prop-alasan'){const e=curEmp();if(e&&e.prop&&S.acct.peran==='hr'&&!propWait(e)){e.prop.alasan=t.value;persist();const h=$('form-summary');if(h)h.innerHTML=''}return}
  const f=t.dataset&&t.dataset.f;if(!f)return;
  const e=curEmp();if(!e||!canWriteKcp(S.acct,e.kcp))return;
  if((f==='nama'||f==='bobot'||f==='satuan'||f==='def')&&!canStr(e)){toast('Akses ditolak: indikator dan bobot ditetapkan HR Holding.');return}
  if(f==='target'&&propWait(e)&&S.acct.peran!=='holding'){toast('Pengajuan sedang divalidasi. Tarik pengajuan dulu untuk mengubah.');return}
  const created=(f==='nama'||f==='bobot'||f==='satuan'||f==='def')&&ensureProp(e);
  const it=(f==='akt'||f==='aw'||f==='tw'?e.items:fi(e))[+t.dataset.i];if(!it)return;
  const num=v=>{const s=String(v).trim().replace(',','.');if(s==='')return '';const n=parseFloat(s);return isNaN(n)?'':n};
  if(f==='nama'){it.nama=t.value;touch(e);it._t=true}
  else if(f==='target'||f==='bobot'){it[f]=num(t.value);touch(e);it._t=true}
  else if(f==='satuan'||f==='def'){it[f]=t.value;touch(e);it._t=true}
  else if(f==='akt'){const v=num(t.value);if(v==='')delete it.akt[S.mi];else it.akt[S.mi]=v}
  else if(f==='tw'){const v=num(t.value),w=+t.dataset.w;it.tw=it.tw||{};const arr=it.tw[S.mi]=(it.tw[S.mi]||[]);arr[w]=v===''?null:v;if(it.im)delete it.im[S.mi];syncWk(it,S.mi)}
  else if(f==='aw'){const v=num(t.value),w=+t.dataset.w;it.aw=it.aw||{};if(it.im)delete it.im[S.mi];const arr=it.aw[S.mi]=(it.aw[S.mi]||[]);arr[w]=v===''?null:v;syncWk(it,S.mi)}
  persist();
  if(created){const id=t.id,pos=t.selectionStart;render();const n=$(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}return}
  refreshForm(false);
});
document.addEventListener('change',ev=>{
  {const t=ev.target;
  if(t.dataset&&t.dataset.ksel){const c=t.dataset.ksel;S.ksel=t.checked?[...new Set(S.ksel.concat([c]))]:S.ksel.filter(x=>x!==c);renderLibList();const n=document.querySelector('[data-ksel="'+c+'"]');if(n)n.focus();return}
  if(t.dataset&&t.dataset.kall!==undefined){const cs=t.dataset.kall.split(',').filter(Boolean),key=t.dataset.kall;S.ksel=t.checked?[...new Set(S.ksel.concat(cs))]:S.ksel.filter(x=>!cs.includes(x));renderLibList();const n=[...document.querySelectorAll('[data-kall]')].find(x=>x.dataset.kall===key);if(n)n.focus();return}
  if(S.asg){
    if(['asg-u','asg-r','asg-l','asg-st'].includes(t.id)){S.asg.f[t.id.slice(4)]=t.value;S.asg.page=0;renderAsgList();return}
    if(t.id==='asg-rel'){S.asg.f.rel=t.checked;S.asg.page=0;renderAsgList();return}
    if(t.id==='asg-all'){const r=asgCands().slice(S.asg.page*ASG_PAGE,S.asg.page*ASG_PAGE+ASG_PAGE).map(e=>e.id);S.asg.sel=t.checked?[...new Set(S.asg.sel.concat(r))]:S.asg.sel.filter(id=>!r.includes(id));renderAsgList();const n=$('asg-all');if(n)n.focus();return}
    if(t.dataset&&t.dataset.asgsel){const id=t.dataset.asgsel;S.asg.sel=t.checked?[...new Set(S.asg.sel.concat([id]))]:S.asg.sel.filter(x=>x!==id);renderAsgList();const n=document.querySelector('[data-asgsel="'+id+'"]');if(n)n.focus();return}
    if(t.id==='asg-bobot'){renderAsg();return}
    if(t.name==='asg-bm'){S.asg.bmode=t.value;renderAsg();const n=document.querySelector('input[name="asg-bm"][value="'+t.value+'"]');if(n)n.focus();return}
  }}
  const t=ev.target,e=curEmp();
  if(t.id==='imp-file'){const f=t.files&&t.files[0];t.value='';handleFile(f);return}
  if(t.id==='imp-unit'){S.imp.unit=t.value;S.imp.csv=null;return}
  if(t.id==='imp-per'){S.imp.per=+t.value;S.imp.csv=null;return}
  if(t.dataset&&t.dataset.wajib){
    const x=empById(t.dataset.wajib);
    if(!x||!canSetWajib(S.acct,x.kcp)){toast('Akses ditolak: karyawan di luar hak akses akun Anda.');render();return}
    const o=S.emps.find(y=>y.id===x.id);o.wajib=t.checked;o.wm=true;persist();render();
    const n=document.querySelector('[data-wajib="'+t.dataset.wajib+'"]');if(n)n.focus();return}
  if(t.dataset&&t.dataset.edept){
    if(!canEditDefs(S.acct)){toast('Akses ditolak.');render();return}
    const o=S.emps.find(y=>y.id===t.dataset.edept&&y.kcp==='RSP');if(o){o.dept=t.value||null;persist();render();toast('Departemen diperbarui.')}return}
  if(t.dataset&&t.dataset.map){
    if(!canMap(S.acct)){toast('Akses ditolak.');render();return}
    if(t.dataset.map==='r')applyMap(t.dataset.key,{r:t.value==='Belum dipetakan'?null:t.value});else if(t.dataset.map==='l')applyMap(t.dataset.key,{l:t.value==='Belum dipetakan'?null:t.value});else applyMap(t.dataset.key,{w:+t.value});
    toast('Pemetaan diperbarui dan ditandai dikonfirmasi.');return}
  if(t.id==='k-u'){S.ku=t.value;S.kpage=0;renderKTable();return}
  if(t.id==='k-w'){S.kw=t.value;S.kpage=0;renderKTable();return}
  if(t.id==='k-r'){S.kr=t.value;S.kpage=0;renderKTable();return}
  if(t.id==='k-l'){S.kl=t.value;S.kpage=0;renderKTable();return}
  if(t.id==='k-s'){S.ks=t.value;S.kpage=0;renderKTable();return}
  if(t.id==='k-g'){S.kg=t.value;S.kpage=0;renderKTable();return}
  if(['fp-u','fp-r','fp-l','fp-st'].includes(t.id)){S.fp[t.id.slice(3)]=t.value;S.fp.page=0;S.fp.sel=[];S.fp.confirm=false;renderFP();return}
  if(t.id==='fp-all'){const r=fpList().slice(S.fp.page*FP_PAGE,S.fp.page*FP_PAGE+FP_PAGE).map(e=>e.id);if(t.checked)S.fp.sel=[...new Set(S.fp.sel.concat(r))];else S.fp.sel=S.fp.sel.filter(id=>!r.includes(id));renderFP();const n=$('fp-all');if(n)n.focus();return}
  if(t.dataset&&t.dataset.fpsel){const id=t.dataset.fpsel;S.fp.sel=t.checked?[...new Set(S.fp.sel.concat([id]))]:S.fp.sel.filter(x=>x!==id);S.fp.confirm=false;renderFP();const n=document.querySelector('[data-fpsel="'+id+'"]');if(n)n.focus();return}
  if(t.id==='k-mapf'){S.kmap=t.value;render();return}
  if(t.id==='acct-sel'){S.acct=ACCOUNTS.find(x=>x.id===t.value)||ACCOUNTS[0];S.asg=null;S.ksel=[];S.kres=null;S.formOpen=false;S.fp.u='semua';S.fp.sel=[];S.fp.page=0;S.kcp=scopeKcps(S.acct)[0];S.empId=null;S.drill=null;S.stack=[];S.imp=impInit();renderDrawer();render();toast('Akun simulasi: '+S.acct.nama+'.');return}
  if(t.id==='kcp-sel'){if(!canReadKcp(S.acct,t.value)){toast('Akses ditolak.');render();return}S.kcp=t.value;S.opage=0;S.empId=null;render();return}
  if(t.id==='mon-sel'||t.id==='mo-sel'){S.mi=+t.value;render();return}
  if(t.id==='view-sel'){S.view=t.value;render();return}
  if(t.id==='lib-d'){S.ld=t.value;S.lp='semua';S.lpage=0;render();const n=$('lib-d');if(n)n.focus();return}
  if(t.id==='kam-tb'){if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang mengatur basis target.');return}const c=t.dataset.code;S.tb[c]=t.value;S.emps.forEach(e=>e.items.forEach(it=>{if(it.libId===c)MONTHS.forEach((m,mi)=>{if(it.aw&&it.aw[mi])syncWk(it,mi)})}));persist();toast('Basis target diubah dan dihitung ulang untuk KPI terkait.');return}
  if(t.id==='kam-rk'){if(!canEditDefs(S.acct)){toast('Akses ditolak: hanya HR Holding yang mengatur cara rekap.');return}const c=t.dataset.code;S.rk[c]=t.value;S.emps.forEach(e=>e.items.forEach(it=>{if(it.libId===c)MONTHS.forEach((m,mi)=>{if(it.aw&&it.aw[mi])syncWk(it,mi)})}));persist();toast('Cara rekap diubah dan dihitung ulang untuk KPI terkait.');return}
  if(t.id==='lib-p'){S.lp=t.value;S.lpage=0;renderLibList();return}
  if(t.id==='val-u'){S.val.u=t.value;S.val.page=0;renderValList();return}
  if(t.dataset&&t.dataset.valsel){const c=t.dataset.valsel;S.val.sel=t.checked?[...new Set(S.val.sel.concat([c]))]:S.val.sel.filter(x=>x!==c);renderValList();const n=document.querySelector('[data-valsel="'+c+'"]');if(n)n.focus();return}
  if(t.id==='val-all'){const cs=[...document.querySelectorAll('[data-valsel]')].map(x=>x.dataset.valsel);S.val.sel=t.checked?[...new Set(S.val.sel.concat(cs))]:S.val.sel.filter(x=>!cs.includes(x));renderValList();const n=$('val-all');if(n)n.focus();return}
  if(t.id==='emp-sel'){S.empId=t.value;render();return}
  if(t.id==='mode-sel'){S.mode=t.value;render();return}
  if(t.dataset&&t.dataset.f==='tb'&&e){if(!(['hr','holding'].includes(S.acct.peran)&&canWriteKcp(S.acct,e.kcp))){toast('Akses ditolak: basis target diatur HR KCP atau HR Holding.');render();return}
    const it=fi(e)[+t.dataset.i];if(!it||!it.id)return;S.tbi[it.id]=t.value;const lv=e.items.find(x=>x.id===it.id);if(lv)MONTHS.forEach((m,mi)=>{if(lv.aw&&lv.aw[mi])syncWk(lv,mi)});persist();const id=t.id;render();const n=$(id);if(n)n.focus();toast('Basis target '+(t.value==='mingguan'?'per W':'bulanan')+' disimpan. Tidak perlu validasi.');return}
  if(t.dataset&&(t.dataset.f==='tipe'||t.dataset.f==='nama')&&e&&!canStr(e)){toast('Akses ditolak: indikator dan bobot ditetapkan HR Holding.');render();return}
  if(t.dataset&&t.dataset.f==='tipe'&&e&&ensureProp(e)){}
  if(t.dataset&&t.dataset.f==='tipe'&&e){const it=fi(e)[+t.dataset.i];it.tipe=t.value;touch(e);it._t=true;persist();render();const n=$('f-tipe-'+t.dataset.i);if(n)n.focus();return}
  if(t.dataset&&t.dataset.f==='nama'&&e){const it=fi(e)[+t.dataset.i];if(!it)return;let l=LIB.find(x=>x.nama===t.value);
    if(!l){const k=kamusRows().find(x=>x.n===t.value);if(k)l={id:kLib(k),tipe:k.t,satuan:k.s,frek:k.f}}
    if(l){it.libId=l.id;delete it.cus;delete it.simOk;delete it.def;it.tipe=l.tipe;it.satuan=l.satuan;frekInit(it,l.frek,l.satuan,l.rk);persist();render();const n=$('f-nama-'+t.dataset.i);if(n)n.focus()}
    else{const was=!!(it.cus&&!it.libId);if(it.libId){it.libId=null;it.satuan=''}it.cus=true;delete it.simOk;persist();const want=!!simOpen(it),has=!!$('sim-'+t.dataset.i);if(!was||want!==has){render();const n=$('f-nama-'+t.dataset.i);if(n)n.focus()}else refreshForm(true)}}
});
document.addEventListener('dragover',ev=>{const d=ev.target.closest&&ev.target.closest('#drop');if(d){ev.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',ev=>{const d=ev.target.closest&&ev.target.closest('#drop');if(d)d.classList.remove('over')});
document.addEventListener('drop',ev=>{const d=ev.target.closest&&ev.target.closest('#drop');if(d){ev.preventDefault();handleFile(ev.dataTransfer.files&&ev.dataTransfer.files[0])}});
window.addEventListener('hashchange',()=>{{const sd=$('side'),t=$('navtog');if(sd)sd.classList.remove('open');if(t){t.setAttribute('aria-expanded','false');t.textContent='Menu'}}S.drill=null;S.asg=null;S.stack=[];if(S.mx)mxClose();if(location.hash!=='#form')S.formOpen=false;render();window.scrollTo(0,0)});
// ---------- Layar masuk PIN (simulasi sisi klien; verifikasi sebenarnya wajib di server) ----------















const SESS_KEY='kpi-sess-v2';
const LOCK_MAX=5,LOCK_SEC=60,IDLE_MS=30*60*1000;
const MEMKV={};
const kv={get(k,ss){try{const v=(ss?sessionStorage:localStorage).getItem(k);return v?JSON.parse(v):null}catch(x){return MEMKV[(ss?'s':'l')+k]||null}},set(k,v,ss){try{(ss?sessionStorage:localStorage).setItem(k,JSON.stringify(v))}catch(x){MEMKV[(ss?'s':'l')+k]=v}},del(k,ss){try{(ss?sessionStorage:localStorage).removeItem(k)}catch(x){}delete MEMKV[(ss?'s':'l')+k]}};
const accById=id=>ACCOUNTS.find(a=>a.id===id);
const peranLbl=a=>a.super?'Superadmin':PERAN_LABEL[a.peran];
function audit(){} // jejak aktivitas dicatat server di tab audit_log
const LOCKS={};    // id akun -> waktu kunci berakhir (ms), diisi dari jawaban server
const lockLeft=id=>Math.max(0,Math.ceil(((LOCKS[id]||0)-Date.now())/1000));
function lgBusy(on,msg){const keys=document.querySelectorAll('.lg-key');keys.forEach(k=>k.disabled=!!on);if(on)lgMsg(msg||'');else lgLockUi()}
const unitAccs=u=>u==='HOLD'?[accById('sa'),accById('pm')]:[accById('kepala-'+u),accById('hr-'+u)];
const LG={step:'unit',u:null,acc:null,pin:'',tm:null,note:''};
function shellShow(on){$('shell').hidden=!on;if(!on){$('drawer').hidden=true;$('drawer').innerHTML='';$('app').innerHTML='';$('controls').innerHTML=''}}
function lgThemeLbl(){const d=curTheme()==='dark',b=$('lg-theme');if(b){b.innerHTML=ico(d?'sun':'moon')+'<span>'+(d?'Mode cerah':'Mode gelap')+'</span>';b.setAttribute('aria-label',d?'Ganti ke mode cerah':'Ganti ke mode gelap')}}
function lgDots(){const f=LG.pin.length,el=$('lg-dots');if(!el)return;[...el.children].forEach((c,i)=>c.classList.toggle('on',i<f));el.setAttribute('aria-label',f+' dari 6 digit terisi')}
function lgMsg(t){const m=$('lg-msg');if(m)m.textContent=t||''}
function lgLockUi(){clearInterval(LG.tm);const a=LG.acc;if(!a)return;const keys=document.querySelectorAll('.lg-key');
  const upd=()=>{const left=lockLeft(a.id);keys.forEach(k=>k.disabled=left>0);if(left>0)lgMsg('Terkunci sementara karena PIN salah '+LOCK_MAX+' kali. Coba lagi dalam '+left+' detik.');else{clearInterval(LG.tm);lgMsg('')}};
  upd();if(lockLeft(a.id)>0)LG.tm=setInterval(upd,1000)}
function lgRender(){
  clearInterval(LG.tm);const b=$('lg-body'),sub=$('lg-sub'),nt=$('lg-note');
  nt.hidden=!LG.note;nt.innerHTML=LG.note?'<div class="callout warn" role="status">'+esc(LG.note)+'</div>':'';
  if(!$('lg-logo').firstChild){const im=document.querySelector('.side-top .logo img');if(im)$('lg-logo').innerHTML='<img src="'+im.src+'" alt="Trusmi Group" style="display:block;height:38px;width:auto">'}
  lgThemeLbl();
  if(LG.step==='unit'){
    sub.textContent='Pilih unit Anda.';
    b.innerHTML='<div class="lg-bubs" role="group" aria-label="Pilih unit">'+KCPS.map(k=>'<button type="button" class="lg-bub" data-lg="unit" data-u="'+k+'"><span>'+k+'</span><small>KCP</small></button>').join('')+'<button type="button" class="lg-bub hold" data-lg="unit" data-u="HOLD"><span>Holding</span></button></div>';
  }else if(LG.step==='peran'){
    const u=LG.u,ac=unitAccs(u);sub.textContent=(u==='HOLD'?'Holding':'KCP '+u)+': pilih peran Anda.';
    const dsc=a=>a.super?'Kelola semua PIN dan akses Holding':a.peran==='holding'?'Akses Holding biasa':a.peran==='kepala'?'Akses Kepala KCP '+a.kcp:'Akses HR KCP '+a.kcp;
    b.innerHTML='<div class="lg-roles" role="group" aria-label="Pilih peran">'+ac.map(a=>'<button type="button" class="lg-role" data-lg="peran" data-id="'+a.id+'">'+esc(a.super?'Superadmin':a.peran==='holding'?'HR Holding':a.peran==='kepala'?'Kepala KCP':'HR KCP')+'<small>'+esc(dsc(a))+'</small></button>').join('')+'</div><button type="button" class="lg-link" data-lg="back">Ganti unit</button>';
  }else{
    const a=LG.acc;sub.textContent='Masukkan PIN 6 angka.';
    b.innerHTML='<div class="lg-who"><strong>'+esc(a.nama)+'</strong><button type="button" class="lg-link" data-lg="back">Ganti unit</button></div><div class="lg-dots" id="lg-dots" role="img" aria-label="0 dari 6 digit terisi">'+'<i></i>'.repeat(6)+'</div><p class="lg-msg" id="lg-msg" role="alert"></p><div class="lg-pad" role="group" aria-label="Papan angka">'+[1,2,3,4,5,6,7,8,9].map(n=>'<button type="button" class="lg-key" data-lg="d" data-d="'+n+'">'+n+'</button>').join('')+'<span></span><button type="button" class="lg-key" data-lg="d" data-d="0">0</button><button type="button" class="lg-key alt" data-lg="del" aria-label="Hapus digit terakhir">Hapus</button></div>'+(a.super?'':'<p class="muted" style="font-size:13px">Lupa PIN? Minta Superadmin Holding mereset.</p>');
    LG.pin='';lgDots();lgLockUi();
  }
  const f=LG.step==='unit'?null:b.querySelector('button:not(:disabled)');if(f)f.focus({preventScroll:true});
}
function lgGo(step,o){Object.assign(LG,o||{},{step:step});if(step==='unit'){LG.u=null;LG.acc=null}LG.pin='';lgRender()}
function lgPress(d){const a=LG.acc;if(!a||lockLeft(a.id)>0||LG.pin.length>=6)return;LG.pin+=d;lgMsg('');lgDots();if(LG.pin.length===6)setTimeout(lgSubmit,140)}
async function lgSubmit(){const a=LG.acc;if(!a||LG.pin.length!==6||LG.busy)return;
  if(lockLeft(a.id)>0){LG.pin='';lgDots();lgLockUi();return}
  const pin=LG.pin;LG.busy=true;lgBusy(true,'Memeriksa PIN...');
  try{
    const r=await API.login(a.id,pin);
    S.pinAwal=!!r.pin_awal;lgBusy(true,'Memuat data...');
    await muatData();
    LG.busy=false;LG.pin='';lgDots();lgOk(a);
  }catch(err){
    LG.busy=false;LG.pin='';lgDots();API.setToken(null);const el=$('lg-dots');
    if(err.kode==='salah'){lgBusy(false);lgMsg('PIN salah. Sisa percobaan: '+(err.sisa===undefined?'-':err.sisa)+'.');if(el){el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}}
    else if(err.kode==='kunci'){LOCKS[a.id]=Date.now()+(err.detik||LOCK_SEC)*1000;lgBusy(false);lgLockUi()}
    else{lgBusy(false);lgMsg(API.pesan(err))}
  }}
function lgOk(a){
  S.acct=a;S.asg=null;S.ksel=[];S.kres=null;S.formOpen=false;S.fp.u='semua';S.fp.sel=[];S.fp.page=0;S.kcp=scopeKcps(a)[0];S.empId=null;S.drill=null;S.stack=[];S.imp=impInit();S.auth=true;S.pinShow={};S.pinInfo=null;S.audit=null;
  kv.set(SESS_KEY,{id:a.id,t:Date.now(),tok:API.getToken()},true);LG.note='';clearInterval(LG.tm);
  $('login').hidden=true;shellShow(true);setSync('ok');
  if(location.hash&&!canView(a,routeFromHash()))location.hash='#beranda';
  renderDrawer();render();window.scrollTo(0,0);toast('Masuk sebagai '+a.nama+'.');
  if(S.pinAwal)pmOpen(true)}
async function logout(note,auto){
  if(S.mx)mxClose();
  const wasAuth=S.auth;
  if(wasAuth&&!auto&&(SY.dirty||SY.busy)){toast('Menyimpan perubahan sebelum keluar...');try{await syncFlush()}catch(x){}}
  if(wasAuth&&!auto){try{await API.call('logout',{},{timeout:8000})}catch(x){}}
  clearTimeout(SY.t);API.setToken(null);
  S.auth=false;kv.del(SESS_KEY,true);pmClose();S.drill=null;S.formOpen=false;S.pinShow={};S.pinInfo=null;S.audit=null;
  S.emps=[];S.mut=[];S.il=[];S.kc=[];S.tbi={};S.rk={};S.tb={};S.override={};S.depts=[];KAMUS_PRD=[];KAMUS_SUP=[];OWN=null;syncBaseline();
  shellShow(false);LG.note=note||'';LG.step='unit';LG.u=null;LG.acc=null;LG.pin='';LG.busy=false;
  $('login').hidden=false;lgRender()}
API.onSesi=msg=>{if(S.auth)logout(msg||'Sesi berakhir. Masuk lagi dengan PIN.',true)};
// Ganti PIN sendiri
function pmOpen(first){const m=$('pinmodal');['pm-old','pm-new','pm-rep'].forEach(i=>$(i).value='');$('pm-msg').textContent='';document.querySelectorAll('.pw-eye').forEach(b=>pwEye(b,false));
  $('pm-hint').textContent=first?'Anda masih memakai PIN awal. Disarankan ganti sekarang agar hanya Anda yang tahu.':'PIN terdiri dari 6 angka.';
  $('pm-close').textContent=first?'Nanti saja':'Batal';m.hidden=false;$('pm-old').focus()}
function pwEye(b,on){const i=$(b.dataset.t),l=i.id==='pm-old'?'PIN lama':i.id==='pm-new'?'PIN baru':'ulangi PIN baru';i.type=on?'text':'password';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'Sembunyikan ':'Tampilkan ')+l)}
function pmClose(){const m=$('pinmodal');if(m)m.hidden=true}
async function pmSave(){const o=$('pm-old').value,n=$('pm-new').value,r=$('pm-rep').value,e=t=>{$('pm-msg').textContent=t};
  if(!/^\d{6}$/.test(o))return e('PIN lama harus 6 angka.');
  if(!/^\d{6}$/.test(n))return e('PIN baru harus 6 angka.');
  if(n!==r)return e('Ulangi PIN baru belum sama.');
  e('Menyimpan...');
  try{await API.call('ganti_pin',{lama:o,baru:n});S.pinAwal=false;pmClose();toast('PIN berhasil diganti.')}
  catch(err){e(API.pesan(err))}}
// Kelola PIN (Superadmin)
function pinRows(){return [accById('sa'),accById('pm')].concat(KCPS.reduce((l,k)=>l.concat([accById('kepala-'+k),accById('hr-'+k)]),[]))}
async function pinMuat(){if(S.pinBusy)return;S.pinBusy=true;S.pinErr='';
  try{const [a,b]=await Promise.all([API.call('pin_daftar'),API.call('audit_daftar')]);S.pinInfo=a.akun;S.audit=b.daftar}
  catch(err){S.pinErr=API.pesan(err)}
  S.pinBusy=false;if(S.route==='pin'&&S.auth)render()}
function viewPin(){
  if(!S.pinInfo){if(!S.pinBusy&&!S.pinErr)setTimeout(pinMuat,0);
    return S.pinErr?'<div class="card"><div class="callout bad" role="alert"><h3>Data PIN tidak dapat dimuat</h3><p>'+esc(S.pinErr)+'</p></div><p style="margin-top:12px"><button class="btn pri" type="button" data-lg="pin-load">Coba lagi</button></p></div>':'<div class="card state"><p class="muted" role="status">Memuat data PIN...</p></div>'}
  const st=id=>S.pinInfo.find(x=>x.id===id)||{status:'belum',detik:0};
  const rows=pinRows().map(a=>{const i=st(a.id),sh=S.pinShow[a.id];
    const chip=i.status==='terkunci'?'<span class="chip bad">Terkunci</span>':i.status==='awal'?'<span class="chip warn">PIN awal</span>':'<span class="chip ok">Sudah diganti</span>';
    return '<tr><td><strong>'+esc(a.kcp||'Holding')+'</strong> &middot; '+esc(a.super?'Superadmin':a.peran==='holding'?'HR Holding':a.peran==='kepala'?'Kepala KCP':'HR KCP')+'</td><td>'+chip+'</td>'
     +'<td><span class="num pinv">'+(sh?esc(sh):'&bull;&bull;&bull;&bull;&bull;&bull;')+'</span> <button class="btn sm" type="button" data-lg="pin-show" data-id="'+a.id+'" aria-pressed="'+(!!sh)+'" aria-label="'+(sh?'Sembunyikan':'Lihat')+' PIN '+esc(a.nama)+'">'+(sh?'Sembunyikan':'Lihat')+'</button></td>'
     +'<td><div class="inline"><input class="pin-in" type="text" id="pn-'+a.id+'" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 angka" aria-label="PIN baru untuk '+esc(a.nama)+'"><button class="btn sm" type="button" data-lg="pin-save" data-id="'+a.id+'">Simpan</button><button class="btn sm" type="button" data-lg="pin-reset" data-id="'+a.id+'">Reset</button>'+(i.status==='terkunci'?'<button class="btn sm" type="button" data-lg="pin-unlock" data-id="'+a.id+'">Buka kunci</button>':'')+'</div></td></tr>'}).join('');
  const au=(S.audit||[]).slice(0,15),fm=t=>new Date(t).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
  const aud=au.length?'<div class="tw"><table><caption class="sr">Jejak aktivitas</caption><thead><tr><th>Waktu</th><th>Peran</th><th>KCP</th><th>Aktivitas</th></tr></thead><tbody>'+au.map(x=>'<tr><td>'+esc(fm(x.t))+'</td><td>'+esc(x.peran)+'</td><td>'+esc(x.kcp)+'</td><td>'+esc(x.aksi)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Belum ada aktivitas tercatat.</p>';
  return '<div class="card"><h2>Kelola PIN</h2><p class="hint">Hanya Superadmin yang melihat halaman ini. Setiap akun KCP punya 2 PIN (Kepala KCP dan HR KCP), Holding punya 2 PIN (Superadmin dan HR Holding). Pemilik PIN bisa mengganti PIN sendiri lewat tombol Ganti PIN.</p>'
   +'<div class="callout warn" role="note"><strong>Catatan keamanan.</strong> PIN disimpan terenkripsi dua arah di server (kunci ada di pengaturan skrip, bukan di Spreadsheet) agar Superadmin bisa melihatnya. Setiap kali Anda memilih Lihat, Simpan, Reset, atau Buka kunci, tindakan itu dicatat di jejak aktivitas. Bagikan PIN hanya lewat saluran yang aman.</div>'
   +'<div class="tw" style="margin-top:12px"><table class="pin-t"><thead><tr><th>Akun</th><th>Status</th><th>PIN saat ini</th><th>Ubah</th></tr></thead><tbody>'+rows+'</tbody></table></div>'
   +'<p class="inline" style="margin-top:10px"><button class="btn sm" type="button" data-lg="pin-hide">Sembunyikan semua PIN</button><button class="btn sm" type="button" data-lg="pin-load">Segarkan</button><span class="unit">Kunci sementara '+LOCK_SEC+' detik setelah '+LOCK_MAX+' kali salah, makin lama bila berulang. Keluar otomatis setelah 30 menit tidak aktif.</span></p></div>'
   +'<div class="card"><h2>Jejak aktivitas</h2><p class="hint">15 terbaru. Hanya peran, KCP, dan jenis tindakan.</p>'+aud+'</div>';
}
async function pinAdmin(act,id){if(!(S.auth&&S.acct.super)){toast('Akses ditolak: hanya Superadmin.');return}
  if(act==='pin-hide'){S.pinShow={};render();return}
  if(act==='pin-load'){S.pinInfo=null;S.pinErr='';render();return}
  const a=accById(id);if(!a)return;
  try{
    if(act==='pin-show'){if(S.pinShow[id]){delete S.pinShow[id];render();return}const r=await API.call('pin_lihat',{id});S.pinShow[id]=r.pin;render();return}
    if(act==='pin-save'){const v=($('pn-'+id)||{}).value||'';if(!/^\d{6}$/.test(v)){toast('PIN harus 6 angka.');return}
      await API.call('pin_set',{id,pin:v});delete S.pinShow[id];await pinMuat();toast('PIN '+a.nama+' diubah.');return}
    if(act==='pin-reset'){const r=await API.call('pin_reset',{id});S.pinShow[id]=r.pin;await pinMuat();toast('PIN '+a.nama+' direset. PIN baru ditampilkan di tabel.');return}
    if(act==='pin-unlock'){await API.call('pin_buka',{id});await pinMuat();toast('Kunci '+a.nama+' dibuka.')}
  }catch(err){toast(API.pesan(err))}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-lg]');if(!b)return;const a=b.dataset.lg;
  if(a==='unit'){const u=b.dataset.u;LG.u=u;LG.step='peran';LG.note='';lgRender();return}
  if(a==='peran'){const ac=accById(b.dataset.id);if(!ac)return;LG.acc=ac;LG.step='pin';lgRender();return}
  if(a==='back'){lgGo('unit');return}
  if(a==='d'){lgPress(b.dataset.d);return}
  if(a==='del'){if(LG.pin.length&&lockLeft(LG.acc.id)===0){LG.pin=LG.pin.slice(0,-1);lgDots()}return}
  if(a==='theme'){$('theme-btn').click();lgThemeLbl();return}
  if(a==='chpin'){pmOpen(false);return}
  if(a==='out'){logout('');return}
  if(a==='pw-eye'){pwEye(b,b.getAttribute('aria-pressed')!=='true');return}
  if(a==='pm-save'){pmSave();return}
  if(a==='pm-close'){pmClose();return}
  if(a.indexOf('pin-')===0)pinAdmin(a,b.dataset.id)});
document.addEventListener('input',ev=>{const t=ev.target;if(t&&(t.closest&&(t.closest('#pinmodal')||t.closest('.pin-t')))&&t.tagName==='INPUT')t.value=t.value.replace(/\D/g,'').slice(0,6)});
document.addEventListener('keydown',ev=>{
  if(!$('pinmodal').hidden){if(ev.key==='Escape')pmClose();else if(ev.key==='Enter'&&ev.target.closest&&ev.target.closest('#pinmodal'))pmSave();return}
  if($('login').hidden||LG.step!=='pin')return;
  if(/^\d$/.test(ev.key)&&!ev.ctrlKey&&!ev.metaKey){lgPress(ev.key);ev.preventDefault()}
  else if(ev.key==='Backspace'){if(LG.pin.length&&lockLeft(LG.acc.id)===0){LG.pin=LG.pin.slice(0,-1);lgDots()}ev.preventDefault()}
  else if(ev.key==='Escape')lgGo('unit')});
function actTouch(){if(!S.auth)return;const s=kv.get(SESS_KEY,true);if(s&&Date.now()-s.t>2000){s.t=Date.now();kv.set(SESS_KEY,s,true)}}
['pointerdown','keydown','touchstart','scroll'].forEach(n=>document.addEventListener(n,actTouch,{passive:true,capture:true}));
setInterval(()=>{if(!S.auth)return;const s=kv.get(SESS_KEY,true);if(!s||Date.now()-s.t>IDLE_MS)logout('Anda keluar otomatis karena tidak aktif 30 menit. Masuk lagi dengan PIN.',true)},15000);
async function lgInit(){
  const s=kv.get(SESS_KEY,true),a=s&&accById(s.id);
  if(!API.ada()){LG.note='Alamat server belum diisi. Buka berkas config.js dan isi API_URL dengan alamat web app Apps Script.'}
  if(a&&s.tok&&Date.now()-s.t<=IDLE_MS&&API.ada()){
    bootShow('Memuat data...');API.setToken(s.tok);
    try{await muatData();S.acct=a;S.auth=true;S.pinShow={};S.pinAwal=false;S.kcp=scopeKcps(a)[0];$('login').hidden=true;shellShow(true);setSync('ok');if(!canView(a,routeFromHash()))location.hash='#beranda';bootShow(false);render();return}
    catch(err){API.setToken(null);kv.del(SESS_KEY,true);LG.note=err.kode==='sesi'?err.message:''}
    bootShow(false)}
  S.auth=false;shellShow(false);$('login').hidden=false;lgRender()}
function bootShow(msg){const b=$('boot');if(!b)return;b.hidden=!msg;if(msg)$('boot-t').textContent=msg}
lgInit();
render();

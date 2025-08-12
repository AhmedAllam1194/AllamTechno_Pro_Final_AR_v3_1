
const LS = {
  set:(k,v)=>localStorage.setItem(k, JSON.stringify(v)),
  get:(k,def)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??def}catch(e){return def}}
};

const defaultData = {
  orders:[
    {id:1001, client:"مطاعم السعادة", company:"السعادة", status:"assigned", price:1.1, driver:"سالم الداوود", date:"2025-08-12"},
    {id:1002, client:"بقالة النخبة", company:"النخبة", status:"pending", price:0.9, driver:"محمود المصري", date:"2025-08-12"},
    {id:1003, client:"مطاعم السعادة", company:"السعادة", status:"delivered", price:0.7, driver:"سالم الداوود", date:"2025-08-11"}
  ],
  drivers:[
    {name:"محمود المصري", phone:"50000000", zone:"حولي", rating:4.7, active:true},
    {name:"سالم الداوود", phone:"51111111", zone:"العاصمة", rating:4.3, active:true},
    {name:"زياد العنزي", phone:"52222222", zone:"السالمية", rating:4.0, active:false}
  ],
  accounting:{movements:[{date:"2025-08-10", type:"قبض", amount:120.5, note:"دفعة شركة السعادة"}]},
  markers:[{lat:29.3759,lng:47.9774,title:"الكويت"},{lat:29.3375,lng:48.0281,title:"السالمية"},{lat:29.3697,lng:47.9783,title:"مدينة الكويت"}]
};

const state = {
  role: 'viewer',
  data: LS.get('AT_DATA', defaultData)
};

function $(q,root=document){return root.querySelector(q)}; function $all(q,root=document){return [...root.querySelectorAll(q)]};

function setRoleFromUser(u){
  if(u==='Ahmedallam') state.role='developer';
  else if(u==='Admin') state.role='admin';
  else state.role='viewer';
  $('#roleBadg').innerHTML = state.role==='developer'?'مطوّر':(state.role==='admin'?'مدير':'مشاهد');
  if(state.role==='viewer'){ $all('.devOnly').forEach(e=>e.style.display='none'); }
}

function renderKPIs(){
  const orders = state.data.orders;
  const total=orders.length, delivered=orders.filter(o=>o.status==='delivered').length,
        pending=orders.filter(o=>o.status==='pending').length, assigned=orders.filter(o=>o.status==='assigned').length;
  $('#k_total').textContent=total; $('#k_delivered').textContent=delivered; $('#k_pending').textContent=pending; $('#k_assigned').textContent=assigned; $('#k_best').textContent='محمود / 8';
}

function renderChart(){
  const ctx = document.getElementById('statusChart'); if(!ctx) return;
  new Chart(ctx,{type:'bar',data:{labels:['تم','قيد','معلّق'],datasets:[{data:[+$('#k_delivered').textContent,+$('#k_assigned').textContent,+$('#k_pending').textContent]}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
}

function renderMap(){
  if(!window.L) return;
  const map=L.map('liveMap').setView([29.3759,47.9774],11); 
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OSM'}).addTo(map);
  state.data.markers.forEach(m=>L.marker([m.lat,m.lng]).addTo(map).bindPopup(m.title));
}

function renderTable(rootSel, rows, cols, opts={sortable:true}){
  const root=$(rootSel); if(!root) return;
  const ths = cols.map(c=>`<th ${opts.sortable?'class="sortable" data-key="'+c.key+'"' : ''}>${c.title}</th>`).join('');
  const head = `<thead><tr>${ths}</tr></thead>`;
  const body = rows.map(r=>`<tr>${cols.map(c=>`<td>${r[c.key]??''}</td>`).join('')}</tr>`).join('');
  root.innerHTML = `<table class="tbl card">${head}<tbody>${body}</tbody></table>`;
  if(opts.sortable){
    $all('th.sortable', root).forEach(th=>{
      th.addEventListener('click', ()=>{
        const key = th.dataset.key;
        rows.sort((a,b)=> (a[key]>b[key]?1:-1));
        renderTable(rootSel, rows, cols, opts);
      });
    });
  }
}

function exportCSV(rows, cols, filename='export.csv'){
  const header = cols.map(c=>c.title).join(',');
  const lines = rows.map(r=>cols.map(c=>`"${(r[c.key]??'').toString().replace('"','""')}"`).join(',')).join('\n');
  const csv = header + '\n' + lines;
  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
}

function saveData(){ LS.set('AT_DATA', state.data); alert('تم الحفظ محليًا'); }

function attachSearch(inputSel, rows, cb){
  const inp=$(inputSel); if(!inp) return;
  inp.addEventListener('input', ()=>{
    const q=inp.value.trim();
    const out = q ? rows.filter(r=>JSON.stringify(r).includes(q)) : rows;
    cb(out);
  });
}

function bellInit(){ const btn=$('.bellBtn'), list=$('.bellList'); if(btn&&list){btn.addEventListener('click',()=>list.classList.toggle('open'));} }
function sideMenuInit(){ $all('.nav .item').forEach(item=>item.addEventListener('click',()=>item.classList.toggle('open'))); }

window.AllamApp = {
  init(){
    const u=sessionStorage.getItem('AT_USER'); if(!u) location.href='login.html';
    $('#uName').textContent=u; setRoleFromUser(u);
    renderKPIs(); renderChart(); renderMap();
    const oCols=[{key:'id',title:'#'},{key:'client',title:'العميل'},{key:'company',title:'الشركة'},{key:'driver',title:'السائق'},{key:'status',title:'الحالة'},{key:'price',title:'السعر'},{key:'date',title:'التاريخ'}];
    renderTable('#ordersTbl', state.data.orders, oCols);
    attachSearch('#ordersSearch', state.data.orders, rows=>renderTable('#ordersTbl', rows, oCols));
    $('#ordersExport').addEventListener('click',()=>exportCSV(state.data.orders, oCols,'orders.csv'));
    $('#saveBtn').addEventListener('click', saveData);
    // Drivers
    const dCols=[{key:'name',title:'الاسم'},{key:'phone',title:'الهاتف'},{key:'zone',title:'المنطقة'},{key:'rating',title:'التقييم'},{key:'active',title:'نشط'}];
    renderTable('#driversTbl', state.data.drivers, dCols);
    bellInit(); sideMenuInit();
  }
};

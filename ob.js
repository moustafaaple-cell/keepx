/* Keep-X owner server layer: product + store sync, photo upload, orders list. Public key + owner session only. */
(function(){
const U='https://kbrdmiplvbapcrwwlfrx.supabase.co',K='sb_publishable_OVIyrQryC1VWtk2_-xIKew_inefV-pa';
const OB=window.OB={st:'idle'};
const H=(t,x)=>Object.assign({apikey:K,'Content-Type':'application/json',Authorization:'Bearer '+(t||K)},x||{});
async function api(p,o){const r=await fetch(U+p,o);let j=null;try{j=await r.json()}catch(e){}if(!r.ok){const e=new Error((j&&(j.msg||j.message||j.error))||'HTTP '+r.status);e.status=r.status;throw e}return j}
const ld=()=>{try{return JSON.parse(localStorage.kxo)}catch(e){return null}};
async function tok(){const o=ld();if(!o)return null;if(Date.now()<o.x)return o.a;const j=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H(),body:JSON.stringify({refresh_token:o.r})});o.a=j.access_token;o.r=j.refresh_token;o.x=Date.now()+(j.expires_in||3600)*1000-60000;localStorage.kxo=JSON.stringify(o);return o.a}
const sid=()=>(ld()||{}).shop&&ld().shop.id;
const hs=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)+s.length.toString(36)};
async function up(d,t){if(!/^data:image/.test(d))return d;const b=await (await fetch(d)).blob(),ext=b.type=='image/png'?'png':'jpg',path=sid()+'/'+hs(d)+'.'+ext;
 const r=await fetch(U+'/storage/v1/object/photos/'+path,{method:'POST',headers:{apikey:K,Authorization:'Bearer '+t,'Content-Type':b.type,'x-upsert':'true'},body:b});if(!r.ok)throw new Error('upload '+r.status);return U+'/storage/v1/object/public/photos/'+path}
async function upAll(t){let n=0;for(const p of S.products){if(p.img&&/^data:/.test(p.img)){p.img=await up(p.img,t);n++}if(p.imgs)for(let i=0;i<p.imgs.length;i++)if(/^data:/.test(p.imgs[i])){p.imgs[i]=await up(p.imgs[i],t);n++}}
 if(S.logo&&/^data:/.test(S.logo)){S.logo=await up(S.logo,t);n++}
 if(S.sp)for(const k of Object.keys(S.sp)){const w=S.sp[k];if(typeof w=='string'&&/^data:image/.test(w)){S.sp[k]=await up(w,t);n++}else if(Array.isArray(w))for(let i=0;i<w.length;i++)if(typeof w[i]=='string'&&/^data:image/.test(w[i])){w[i]=await up(w[i],t);n++}}
 return n}
const PRIV=['cost','supplier','lastSale','created'];
const pub=p=>{const d=Object.assign({},p);PRIV.forEach(k=>delete d[k]);return d};
const mapIn=r=>Object.assign({},r.data,{code:r.code,price:+r.price,cost:(r.data&&r.data.cost)||0});
let busy=false,again=false,tm=null;
function persist(){OB._p=1;try{save()}finally{OB._p=0}}
async function push(){if(busy){again=true;return}busy=true;OB.st='sync';OB.note&&OB.note();
 try{const t=await tok(),s=sid();if(!t||!s)return;const n=await upAll(t);if(n)persist();
  const P=S.sp||{},page=Object.assign({},P);['hg','df','sf','fr'].forEach(k=>delete page[k]);const num=v=>(v===undefined||v==='')?null:+v;
  await api('/rest/v1/shops?id=eq.'+s,{method:'PATCH',headers:H(t),body:JSON.stringify({name:S.shop||'Shop',whatsapp:S.wa||null,logo_url:S.logo&&!/^data:/.test(S.logo)?S.logo:null,home_governorate:P.hg||null,delivery_fee:num(P.df)??2,shipping_fee:num(P.sf)??5,free_delivery_min:num(P.fr)??30,page})});
  const rows=S.products.map(p=>({shop_id:s,code:String(p.code),name_ar:(p.name&&p.name.ar)||'',name_en:(p.name&&p.name.en)||'',price:+p.price||0,active:true,data:pub(p)}));
  if(rows.length)await api('/rest/v1/products?on_conflict=shop_id,code',{method:'POST',headers:H(t,{Prefer:'resolution=merge-duplicates,return=minimal'}),body:JSON.stringify(rows)});
  const have=await api('/rest/v1/products?select=code&shop_id=eq.'+s,{headers:H(t)}),mine=new Set(S.products.map(p=>String(p.code))),gone=have.map(x=>x.code).filter(c=>!mine.has(c));
  if(gone.length)await api('/rest/v1/products?shop_id=eq.'+s+'&code=in.('+gone.map(c=>'"'+c+'"').join(',')+')',{method:'DELETE',headers:H(t)});
  S.obDirty=0;persist();OB.st='ok';OB.at=Date.now();OB.note()}
 catch(e){OB.st='err';OB.err=e.message;S.obDirty=1;persist();clearTimeout(tm);tm=setTimeout(()=>{if(S.obDirty)push()},20000);try{toast(ar()?'تعذر الحفظ على السيرفر، ستتم إعادة المحاولة':'Could not save to server, will retry')}catch(x){}}
 finally{busy=false;if(again){again=false;setTimeout(push,500)}}}
OB.sync=function(){if(OB._p||!ld()||!OB.on)return;S.obDirty=1;clearTimeout(tm);tm=setTimeout(push,2500)};
OB.start=async function(){const o=ld();if(!o||!o.shop)return;OB.on=false;
 try{const t=await tok(),s=o.shop.id;if(S.obShop!=s){S.obShop=s;S.products=[];S.sales=[];S.log=[];S.obDirty=0}
  else if(S.obDirty){OB.on=true;await push()}
  const [sh,pr]=await Promise.all([api('/rest/v1/shops?select=*&id=eq.'+s,{headers:H(t)}),api('/rest/v1/products?select=*&shop_id=eq.'+s+'&order=created_at',{headers:H(t)})]);
  if(!S.obDirty){const old=new Map(S.products.map(p=>[String(p.code),p]));S.products=pr.map(r=>{const m=mapIn(r),l=old.get(String(r.code));return Object.assign(m,l?{cost:l.cost,supplier:l.supplier,lastSale:l.lastSale,created:l.created}:{})});}
  const x=sh[0];if(x&&!S.obInit){S.obInit=s;S.shop=x.name||S.shop;S.wa=x.whatsapp||S.wa;if(x.logo_url)S.logo=x.logo_url;S.sp=Object.assign({},x.page||{},{hg:x.home_governorate||'',df:x.delivery_fee,sf:x.shipping_fee,fr:x.free_delivery_min})}
  OB.on=true;persist();render(true);OB.st='ok';OB.at=Date.now();OB.note()}
 catch(e){OB.st='err';OB.err=e.message;OB.on=true;OB.note()}};
const e=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ST={new:['جديد','New'],confirmed:['مؤكد','Confirmed'],delivered:['تم التسليم','Delivered'],cancelled:['ملغي','Cancelled']};
const L=(a,b)=>ar()?a:b;
OB.open=async function(){let m=document.getElementById('obp');if(m)m.remove();m=document.createElement('div');m.id='obp';m.dir=ar()?'rtl':'ltr';
 m.style.cssText='position:fixed;inset:0;z-index:900;background:#f7f2e9;color:#1a0f06;overflow:auto;font-family:inherit;padding:0 0 40px';document.body.appendChild(m);
 const head=`<div style="position:sticky;top:0;background:#f7f2e9;padding:16px 18px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #ddd0bb;z-index:2"><button id="obx" style="border:1px solid #1a0f06;background:none;border-radius:10px;padding:7px 12px;font:inherit;display:flex;align-items:center;gap:5px"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="${ar()?'transform:scaleX(-1)':''}"><path d="M15 5l-7 7 7 7"/></svg>${L('رجوع','Back')}</button><b style="font-size:19px">${L('الطلبات','Orders')}</b></div>`;
 m.innerHTML=head+`<p style="padding:18px">${L('جارٍ التحميل...','Loading...')}</p>`;m.querySelector('#obx').onclick=()=>m.remove();
 try{const t=await tok(),rows=await api('/rest/v1/orders?select=*,order_items(*)&shop_id=eq.'+sid()+'&order=created_at.desc&limit=60',{headers:H(t)});
  m.innerHTML=head+(rows.length?rows.map(o=>{const it=(o.order_items||[]).map(i=>`${e(i.name||i.code)} (${e(i.code)}) ${e(i.color)} ${e(i.size)} x${i.qty}`).join('<br>'),wa=(o.phone||'').replace(/\D/g,'');
   return`<div style="margin:12px 14px;padding:14px;background:#fff;border:1px solid #e3d8c6;border-radius:14px"><div style="display:flex;justify-content:space-between"><b>#${o.no} · ${o.mode=='hold'?L('حجز','Reserve'):L('طلب','Order')}</b><span>${ST[o.status]?ST[o.status][ar()?0:1]:e(o.status)}</span></div><div style="font-size:13px;opacity:.7;margin:3px 0 8px">${new Date(o.created_at).toLocaleString(ar()?'ar-EG-u-nu-latn':'en-GB')}</div><div>${e(o.name)} · <a href="https://wa.me/${wa}" target="_blank" style="color:inherit">${e(o.phone)}</a></div>${o.mode=='order'?`<div style="font-size:14px;opacity:.85">${e(o.governorate)} ${e(o.area)} ${e(o.address)}</div>`:''}<div style="margin:8px 0;font-size:14px">${it}</div>${o.notes?`<div style="font-size:13px;opacity:.75">${e(o.notes)}</div>`:''}<div style="margin:8px 0"><b>${L('الإجمالي','Total')}: ${(+o.total||0).toFixed(3).replace(/\.?0+$/,'')}</b> <span style="opacity:.7">(${L('توصيل/شحن','fee')} ${(+o.fee||0)})</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">${Object.keys(ST).filter(k=>k!=o.status).map(k=>`<button data-o="${o.id}" data-s="${k}" style="border:1px solid #1a0f06;background:none;border-radius:9px;padding:6px 11px;font:inherit;font-size:13px">${ST[k][ar()?0:1]}</button>`).join('')}</div></div>`}).join(''):`<p style="padding:24px;text-align:center;opacity:.7">${L('لا توجد طلبات بعد','No orders yet')}</p>`);
  m.querySelector('#obx').onclick=()=>m.remove();
  m.querySelectorAll('[data-o]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/rest/v1/orders?id=eq.'+b.dataset.o,{method:'PATCH',headers:H(await tok(),{Prefer:'return=minimal'}),body:JSON.stringify({status:b.dataset.s})});OB.open()}catch(x){b.disabled=false;toast(L('تعذر التحديث','Update failed'))}})}
 catch(x){m.innerHTML=head+`<p style="padding:18px">${L('تعذر تحميل الطلبات','Could not load orders')}</p>`;m.querySelector('#obx').onclick=()=>m.remove()}};
OB.stText=function(){const L2=(a,b)=>ar()?a:b;if(OB.st=='ok')return L2('محفوظ على السيرفر ✓ ','Saved to server ✓ ')+(OB.at?new Date(OB.at).toLocaleTimeString(ar()?'ar-EG-u-nu-latn':'en-GB'):'');if(OB.st=='sync')return L2('جارٍ الحفظ على السيرفر...','Saving to server...');if(OB.st=='err')return L2('تعذر الحفظ على السيرفر','Could not save to server')+(OB.err?' · '+String(OB.err).slice(0,90):'');return ''};
OB.note=function(){const d=document.getElementById('obst');if(d)d.textContent=OB.stText()};
OB.custURL=function(){const o=ld();if(!o||!o.shop||!o.shop.slug)return null;return location.origin+location.pathname+'?v=32&shop='+o.shop.slug};
OB.openCust=function(){const u=OB.custURL();if(u)window.open(u,'_blank')};
OB.start();
})();

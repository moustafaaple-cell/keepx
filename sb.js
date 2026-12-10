/* Keep-X server layer (customer side). Loaded only on a real shop link. Public key only. */
(function(){
const U='https://kbrdmiplvbapcrwwlfrx.supabase.co',K='sb_publishable_OVIyrQryC1VWtk2_-xIKew_inefV-pa';
const SB=window.SB={on:true,slug:new URLSearchParams(location.search).get('shop'),shop:null,ready:false,err:null};
const H=t=>({apikey:K,'Content-Type':'application/json',Authorization:'Bearer '+(t||K)});
const al=ph=>ph+'@c.keepx.app';const okE=x=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x);
async function api(path,opt){const r=await fetch(U+path,opt);let j=null;try{j=await r.json()}catch(e){}if(!r.ok){const e=new Error((j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status));e.code=j&&(j.error_code||j.code);e.status=r.status;throw e}return j}
let SS=null;try{SS=JSON.parse(localStorage.kxsb)}catch(e){}
function put(){try{SS?localStorage.kxsb=JSON.stringify(SS):localStorage.removeItem('kxsb')}catch(e){}}
function keep(j,n,ph){SS={a:j.access_token,r:j.refresh_token,x:Date.now()+(j.expires_in||3600)*1000-60000,n:n||(SS&&SS.n),ph:ph||(SS&&SS.ph)};put()}
async function tok(){const s=SS;if(!s)return null;if(Date.now()<s.x)return s.a;try{const j=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H(),body:JSON.stringify({refresh_token:s.r})});keep(j);return SS.a}catch(e){SS=null;put();return null}}
SB.cu=()=>SS?{n:SS.n,ph:SS.ph}:null;
const val=id=>(document.getElementById(id)||{}).value||'';
const done=(n)=>{V.ct='acct';render(true)};
SB.su=async function(){const n=val('au-n').trim(),em=(S.aum=='em'),ph=em?val('au-p').trim().toLowerCase():sfPh(val('au-p')),w=val('au-w'),w2=val('au-w2');
 if(n.length<2)return sfEr(sfL('اكتب اسمك','Please enter your name'));if(em?!okE(ph):(ph.length<8||ph.length>15))return sfEr(em?sfL('البريد الإلكتروني غير صحيح','Email looks wrong'):sfL('رقم الجوال غير صحيح','Mobile number looks wrong'));if(w.length<6)return sfEr(sfL('كلمة المرور 6 أحرف على الأقل','Password needs at least 6 characters'));if(w!=w2)return sfEr(sfL('كلمتا المرور غير متطابقتين','Passwords do not match'));
 sfEr(sfL('جارٍ إنشاء الحساب...','Creating your account...'));
 try{const j=await api('/auth/v1/signup',{method:'POST',headers:H(),body:JSON.stringify({email:em?ph:al(ph),password:w,data:{kx_role:'customer',name:n,phone:em?'':ph}})});if(!j.access_token)throw new Error('no session');keep(j,n,ph);done();toast(sfL('تم إنشاء حسابك','Your account is ready'))}
 catch(e){sfEr(/already/i.test(e.message)?sfL('هذا الرقم مسجّل، سجّل الدخول','This number is already registered, please sign in'):sfL('تعذر إنشاء الحساب، حاول مرة أخرى','Could not create the account, please try again'))}};
SB.li=async function(){const em=(S.aum=='em'),ph=em?val('au-p').trim().toLowerCase():sfPh(val('au-p')),w=val('au-w');if(em?!okE(ph):ph.length<8)return sfEr(em?sfL('البريد الإلكتروني غير صحيح','Email looks wrong'):sfL('رقم الجوال غير صحيح','Mobile number looks wrong'));if(!w)return sfEr(sfL('اكتب كلمة المرور','Enter your password'));
 sfEr(sfL('جارٍ تسجيل الدخول...','Signing in...'));
 try{const j=await api('/auth/v1/token?grant_type=password',{method:'POST',headers:H(),body:JSON.stringify({email:em?ph:al(ph),password:w})});const n=(j.user&&j.user.user_metadata&&j.user.user_metadata.name)||'';keep(j,n,ph);done();toast(sfL('أهلاً '+n,'Welcome back, '+n))}
 catch(e){sfEr(e.status==400?sfL('بيانات الدخول غير صحيحة','Wrong account or password'):sfL('تعذر الاتصال، حاول مرة أخرى','Could not connect, please try again'))}};
SB.lo=async function(){const t=SS&&SS.a;SS=null;put();V.ct='home';render(true);if(t)try{await fetch(U+'/auth/v1/logout',{method:'POST',headers:H(t)})}catch(e){}};
SB.order=async function(mode){const p=S.sp||{},F=S.cf||{},u=SB.cu(),items=(S.cc||[]).map(x=>{const q=S.products.find(y=>y.id==x.pid);return q?{code:q.code,c:x.c,s:x.s,q:x.q}:null}).filter(Boolean);
 if(!items.length)return;if(!SB.cu()){V.ct='signup';render(true);toast(sfL('سجّل حسابك الأول عشان تطلب','Please create an account first to place your order'),4000);return}const b=document.querySelector('[data-a="cwa"][data-v="'+mode+'"]');if(b)b.disabled=true;
 try{const t=await tok();const r=await api('/rest/v1/rpc/place_order',{method:'POST',headers:H(t),body:JSON.stringify({p_slug:SB.slug,p_mode:mode,p_name:F.n||(u&&u.n)||'',p_phone:F.ph||(u&&u.ph)||'',p_gov:F.gv||'',p_area:sfAreaTxt(F),p_address:F.ad||'',p_notes:F.nt||'',p_items:items})});
  window._ob=r;const txt=sfOrderTxt(mode);window._ob=null;S.cc=[];SB.done={no:r.no,total:r.total,mode:mode};V.ct='home';render(true);toast(sfL('تم تسجيل طلبك رقم '+r.no,'Order #'+r.no+' recorded'),4000);sfWA(txt)}
 catch(e){if(b)b.disabled=false;const m=e.message||'';if(/out of stock/.test(m)){const c=(m.match(/: (\w+)/)||[])[1];toast(sfL('عذراً، القطعة '+c+' غير متوفرة بالكمية المطلوبة','Sorry, item '+c+' is not available in that quantity'),4500);SB.load(true)}else toast(sfL('تعذر إرسال الطلب، حاول مرة أخرى','Could not send the order, please try again'),4000)}};
SB.load=async function(again){try{
 const sh=(await api('/rest/v1/shops?select=*&slug=eq.'+encodeURIComponent(SB.slug),{headers:H()}))[0];
 if(!sh){SB.err='nf';SB.ready=true;render(true);toast(sfL('هذا المحل غير موجود','This shop was not found'),5000);return}
 const pr=await api('/rest/v1/products?select=*&active=eq.true&shop_id=eq.'+sh.id+'&order=created_at',{headers:H()});
 SB.shop=sh;const pg=sh.page||{};
 S.shop=sh.name;S.wa=(sh.whatsapp||'').replace(/\D/g,'');if(sh.logo_url)S.logo=sh.logo_url;
 S.sp=Object.assign({},pg,{hg:sh.home_governorate||'',df:sh.delivery_fee,sf:sh.shipping_fee,fr:sh.free_delivery_min,xa:pg.xa||{}});
 S.products=pr.map((r,i)=>Object.assign({cat:'dress',mat:'cotton'},r.data,{id:(r.data&&r.data.id)||i+1,code:r.code,price:+r.price,img:(r.data&&r.data.img)||(r.photos&&r.photos[0])||null,colors:(r.data&&r.data.colors)||[],sizes:(r.data&&r.data.sizes)||[],stock:(r.data&&r.data.stock)||{},name:(r.data&&r.data.name)||{ar:r.name_ar||r.code,en:r.name_en||r.name_ar||r.code}}));
 S.cc=(S.cc||[]).filter(x=>S.products.some(y=>y.id==x.pid));
 SB.ready=true;const pq=new URLSearchParams(location.search).get('p'),h=!again&&pq&&findCode(pq);if(h){V.cp=h.p.id}render(true)}
 catch(e){SB.err='net';SB.ready=true;render(true);toast(sfL('تعذر تحميل المحل، تأكد من الاتصال','Could not load the shop, check your connection'),5000)}};
SB.load();
})();

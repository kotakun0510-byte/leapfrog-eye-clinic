const root=document.documentElement;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

// Finderから直接開いたときもページ移動できるようにする
if(location.protocol==='file:')$$('a[href]').forEach(a=>{const h=a.getAttribute('href');if(!/^(https?:|tel:|#)/.test(h))a.setAttribute('href',h.replace(/(\/|^\.\/|^\.\.\/)(#|$)/,'$1index.html$2'))});

// 文字サイズ
const fs=$('#fs');
function label(){const l=root.classList.contains('large');fs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.size==='l')===l))}
fs.onclick=e=>{const b=e.target.closest('button');if(!b)return;const l=b.dataset.size==='l';root.classList.toggle('large',l);try{localStorage.setItem('fs',l?'l':'m')}catch(e){}label()};
label();

// メニュー
const menu=$('#menu'),nav=$('#nav');
function setMenu(o){nav.classList.toggle('open',o);menu.setAttribute('aria-expanded',o)}
menu.onclick=()=>setMenu(!nav.classList.contains('open'));
nav.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}});

// 今日の診療時間
$$('.hours tr[data-d="'+new Date().getDay()+'"]').forEach(r=>{r.classList.add('today');r.firstElementChild.insertAdjacentHTML('beforeend','<span class="tag">本日</span>')});

// 道順タブ（JavaScript無効時は3つとも縦に表示）
const tabs=$$('[role=tab]');
function select(t){tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on})}
tabs.forEach((t,i)=>{t.onclick=()=>select(t);t.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=tabs[(i+d+tabs.length)%tabs.length];select(n);n.focus()}}});
if(tabs[0])select(tabs[0]);

// 入力中・キーボード表示中は下部バーを隠す
const typing=el=>el&&el.matches('input,select,textarea');
addEventListener('focusin',e=>root.classList.toggle('typing',typing(e.target)));
addEventListener('focusout',()=>setTimeout(()=>root.classList.toggle('typing',typing(document.activeElement)),100));

// スクロールで各セクションを表示（最初の画面内と、動きを減らす設定では何もしない）
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -48px 0px'});
 $$('main section.block>.wrap>*').filter(s=>s.getBoundingClientRect().top>innerHeight).forEach(s=>{s.classList.add('reveal');io.observe(s)});
}

// 問い合わせフォーム
const form=$('#form');
if(form){
 const fields=$$('#form [required]'),btn=$('#form button[type=submit]');
 const check=el=>{
  let m='';
  if(el.type==='checkbox'){if(!el.checked)m='同意のチェックを入れてください。'}
  else if(!el.value.trim())m=el.tagName==='SELECT'?'種別を選んでください。':'入力してください。';
  else if(el.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value))m='メールアドレスの形式で入力してください。';
  document.getElementById(el.id+'-err').textContent=m;el.setAttribute('aria-invalid',!!m);return !m};
 fields.forEach(el=>{el.addEventListener('blur',()=>check(el));el.addEventListener('change',()=>{if(el.getAttribute('aria-invalid')==='true')check(el)})});
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const bad=fields.filter(el=>!check(el));
  if(bad.length){bad[0].focus();return}
  if(form.elements._gotcha.value)return;
  btn.disabled=true;btn.textContent='送信中…';$('#form-err').textContent='';
  const url=form.dataset.endpoint;
  try{
   if(url){const r=await fetch(url,{method:'POST',body:mailData(form),headers:{Accept:'application/json'}});if(!r.ok)throw 0;const j=await r.json().catch(()=>({}));if(String(j.success)==='false')throw 0;$('#demo').hidden=true}
   else await new Promise(r=>setTimeout(r,800));
   form.hidden=true;$('#done').hidden=false;$('#done').focus();
  }catch(err){btn.disabled=false;btn.textContent='送信する';$('#form-err').textContent=location.protocol==='file:'?'ファイルを直接開いた画面からは送信できません（試作の確認用の表示）。':'送信できませんでした。時間をおくか、お電話でご連絡ください。'}
 });
}

// 届くメールの項目名と件名を日本語にする
function mailData(form){
  const src=new FormData(form),out=new FormData();
  const labels={name:'お名前',email:'メールアドレス',type:'お問い合わせ種別',message:'本文',agree:'個人情報の取扱い'};
  for(const[k,v]of src){if(labels[k])out.append(labels[k],k==='agree'?'同意する':v)}
  out.append('_replyto',src.get('email'));
  out.append('_subject','ホームページからのお問い合わせ');
  return out;
}

// 検査の開閉で写真の大きさが変わらないように、最初の状態（開いている項目）の高さで固定する
(()=>{
  const two=[...document.querySelectorAll('.two.fill')].find(t=>t.querySelector('details'));
  if(!two)return;
  const fill=two.querySelector('.photo-fill'),list=[...two.querySelectorAll('details')],first=list.map(d=>d.open);
  function fit(){
    fill.style.height=fill.style.alignSelf='';
    if(!matchMedia('(min-width:1280px)').matches)return;
    const now=list.map(d=>d.open);
    list.forEach((d,i)=>d.open=first[i]);
    const h=fill.getBoundingClientRect().height;
    list.forEach((d,i)=>d.open=now[i]);
    fill.style.alignSelf='start';fill.style.height=h+'px';
  }
  fit();
  addEventListener('resize',fit);
  addEventListener('load',fit);
  document.fonts.ready.then(fit);
  document.getElementById('fs').addEventListener('click',fit);
})();

// 上に戻るボタン：400px下へ進んだら表示する
(()=>{
  const b=document.getElementById('totop');
  if(!b)return;
  const show=()=>b.classList.toggle('show',scrollY>400);
  addEventListener('scroll',show,{passive:true});
  show();
  b.addEventListener('click',e=>{
    e.preventDefault();
    scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    document.querySelector('header a').focus({preventScroll:true});
  });
})();

// 어종 데이터: img 에 기존 사진 경로를 넣으세요 (없으면 이름 타일로 표시됨)
var SPECIES=[
 {name:"정어리",cat:"feed",label:"사료용 원물",img:"/static/img/sardine.jpg"},
 {name:"잡어",cat:"feed",label:"사료용 원물",img:"/static/img/mixed.jpg"},
 {name:"갈치",cat:"food",label:"식용",img:"/static/img/hairtail.jpg"},
 {name:"꽃게",cat:"food",label:"식용",img:"/static/img/crab.jpg"},
 {name:"만새기",cat:"food",label:"식용",img:"/static/img/mahi.jpg"}
];
(function(){
 function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
 function card(s){
  return '<article class="card"><div class="ph-img"><img src="'+esc(s.img)+'" alt="'+esc(s.name)+' 원물 사진" loading="lazy" onerror="this.remove()"></div>'+
  '<div class="bd"><b>'+esc(s.name)+'</b><span>'+esc(s.label)+'</span><a href="/contact/?sp='+encodeURIComponent(s.name)+'">이 어종 견적 문의</a></div></article>';
 }
 function fill(el,list){el.innerHTML=list.map(card).join("");
  // 이미지가 없으면 이름 타일 표시
  el.querySelectorAll(".ph-img").forEach(function(b,i){var im=b.querySelector("img");im.addEventListener("error",function(){b.textContent=list[i].name});});}
 var home=document.getElementById("sp-home");if(home)fill(home,SPECIES.slice(0,+home.dataset.limit||4));
 var all=document.getElementById("sp-all");
 if(all){fill(all,SPECIES);
  document.querySelectorAll(".tabs button").forEach(function(b){b.onclick=function(){
   document.querySelectorAll(".tabs button").forEach(function(x){x.classList.toggle("on",x===b)});
   var f=b.dataset.f;fill(all,SPECIES.filter(function(s){return f==="all"||s.cat===f}));}});}
 var f=document.getElementById("f");
 if(f){var q=new URLSearchParams(location.search).get("sp");if(q)document.getElementById("sp").value=q;
  f.onsubmit=function(e){e.preventDefault();var m=document.getElementById("fmsg"),b=document.getElementById("sb"),v=function(i){return document.getElementById(i).value};
   m.className="";m.textContent="";
   if(!v("co").trim()||!v("ct").trim()){m.className="err";m.textContent="회사명과 연락처를 입력해 주세요.";return}
   b.disabled=true;
   fetch("/inquiry",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({co:v("co"),ct:v("ct"),sp:v("sp"),qty:v("qty"),when:v("when"),msg:v("msg"),website:v("website")})})
   .then(function(r){return r.json().catch(function(){return{}}).then(function(d){
     if(r.ok){m.className="ok";m.textContent="문의가 접수되었습니다. 확인 후 연락드리겠습니다.";f.reset()}
     else{m.className="err";m.textContent=d.error||"전송에 실패했습니다. 잠시 후 다시 시도해 주세요."}})})
   .catch(function(){m.className="err";m.textContent="네트워크 오류입니다. 다시 시도해 주세요."})
   .then(function(){b.disabled=false});};}
})();

import os
ADDR="대구 와룡로 15길 3층"
SITE="https://www.blueseafeed.com"
NAVER_VERIFY=""   # 네이버 서치어드바이저 인증 content 값
GOOGLE_VERIFY=""  # 구글 서치콘솔 인증 content 값
import json
LD=json.dumps({"@context":"https://schema.org","@type":"Organization","name":"블루피드","alternateName":["BLUEFEED","Blue Feed","bluefeed"],"url":SITE+"/","description":"인도네시아 현지 직수입 냉동 수산물, 양식용 냉동 정어리·잡어 공급","address":{"@type":"PostalAddress","streetAddress":"와룡로 15길 3층","addressLocality":"대구","addressCountry":"KR"}},ensure_ascii=False)
NAV=[("species","공급 어종","/species/"),("specs","사양","/specs/"),("terms","공급 조건","/terms/"),("process","진행 절차","/process/"),("contact","견적 문의","/contact/")]
def page(key,title,desc,body,extra="",full=None):
    nav="".join(f'<a href="{u}"{" aria-current=\"page\"" if k==key else ""}>{n}</a>' for k,n,u in NAV)
    return f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{full or title+" | 블루피드 BLUEFEED"}</title><meta name="description" content="{desc}">
<link rel="canonical" href="{SITE}{"/" if key=="home" else "/"+key+"/"}">
<meta property="og:type" content="website"><meta property="og:site_name" content="블루피드 BLUEFEED"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{full or title+" | 블루피드 BLUEFEED"}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{SITE}{"/" if key=="home" else "/"+key+"/"}">
{f'<meta name="naver-site-verification" content="{NAVER_VERIFY}">' if NAVER_VERIFY else ""}{f'<meta name="google-site-verification" content="{GOOGLE_VERIFY}">' if GOOGLE_VERIFY else ""}
{f'<script type="application/ld+json">{LD}</script>' if key=="home" else ""}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/site.css"></head><body>
<header class="hd"><div class="w hd-in"><a class="logo" href="/" aria-label="BLUEFEED 홈">BLUEFEED<small>AQUACULTURE FEED &amp; NUTRITION</small></a>
<button class="mb" aria-label="메뉴" aria-expanded="false" onclick="var n=document.getElementById('nv');var o=n.classList.toggle('open');this.setAttribute('aria-expanded',o)">메뉴</button>
<nav id="nv">{nav}<a class="login" href="/login">직원 로그인</a></nav></div></header>
<main>{body}</main>
<footer class="ft"><div class="w ft-in"><div><div class="logo sm">BLUEFEED</div><p>블루피드 (BLUEFEED) · 인도네시아 현지 직수입 냉동 수산물<br>blueseafeed.com</p></div>
<address><b>사무실</b><br>{ADDR}<br><a href="https://map.naver.com/p/search/{ADDR.replace(" ","%20")}" target="_blank" rel="noopener">네이버 지도에서 보기</a></address>
<div class="fl">{"".join(f'<a href="{u}">{n}</a>' for k,n,u in NAV)}</div></div>
<div class="w cp">© BLUEFEED</div></footer>{extra}</body></html>'''
def head(h,sub): return f'<section class="ph"><div class="w"><h1>{h}</h1><p>{sub}</p></div></section>'
def w(path,s):
    os.makedirs(os.path.dirname(path),exist_ok=True); open(path,"w",encoding="utf-8").write(s)
P="public/"
# HOME
facts=[("원산지","인도네시아"),("사료용 주문 단위","약 25톤 (40피트 리퍼 1대)"),("운송 온도","-20°C 지속 유지"),("인도","부산항 도착 후 업체 인도")]
home=f'''<section class="hero"><div class="w"><h1>인도네시아 현지 직수입<br>냉동 수산물을 부산항에서 인도합니다</h1>
<p class="lead">양식용 냉동 정어리와 잡어를 중심으로, 갈치·꽃게·만새기 등 필요하신 어종을 현지에서 확보해 공급합니다. 어종을 알려 주시면 확보 가능 여부와 견적을 안내드립니다.</p>
<a class="btn" href="/contact/">견적 문의하기</a></div></section>
<section class="w facts">{"".join(f'<div><span>{a}</span><b>{b}</b></div>' for a,b in facts)}</section>
<section class="sec"><div class="w"><h2 class="h">공급 어종</h2><p class="sub">현지에서 확보한 원물 사진입니다.</p>
<div class="grid" id="sp-home" data-limit="4"></div><p class="more"><a class="btn ghost" href="/species/">공급 어종 전체 보기</a></p></div></section>
<section class="sec alt"><div class="w go">
<a href="/specs/"><b>사양</b><span>주문 단위·온도·인도 조건</span></a>
<a href="/terms/"><b>공급 조건</b><span>계약과 결제, 서류</span></a>
<a href="/process/"><b>진행 절차</b><span>문의부터 인도까지</span></a>
<a href="/contact/"><b>견적 문의</b><span>어종과 물량을 알려 주세요</span></a></div></section>
<section class="sec"><div class="w loc"><div><h2 class="h">찾아오시는 길</h2><address>{ADDR}</address>
<p><a class="btn ghost" href="https://map.naver.com/p/search/{ADDR.replace(" ","%20")}" target="_blank" rel="noopener">네이버 지도에서 보기</a></p></div></div></section>'''
w(P+"index.html",page("home","","블루피드(BLUEFEED, blueseafeed.com) 공식 홈페이지. 인도네시아 현지에서 양식용 냉동 정어리·잡어와 갈치·꽃게·만새기 등 수산물을 직수입해 부산항에서 인도합니다.",home,'<script src="/static/site.js"></script>',full="블루피드 (BLUEFEED) | 인도네시아 수산물·양식 사료 직수입"))
# SPECIES
sp=head("공급 어종","현지에서 확보한 원물 사진입니다. 어종명은 현지 통용명 기준이며, 선적 시 정확한 구성은 위생증명서 등 선적 서류에 따릅니다.")+'''<section class="sec"><div class="w"><div class="tabs" role="tablist"><button class="on" data-f="all">전체</button><button data-f="feed">사료용 원물</button><button data-f="food">그 외 어종(식용)</button></div><div class="grid" id="sp-all"></div><p class="note">원하는 어종이 없어도 문의해 주세요. 현지 확보 가능 여부를 확인해 안내드립니다.</p></div></section>'''
w(P+"species/index.html",page("species","공급 어종","BLUEFEED 공급 어종: 정어리, 잡어, 갈치, 꽃게, 만새기",sp,'<script src="/static/site.js"></script>'))
# SPECS
rows=[("원산지","인도네시아"),("주 취급 품목","양식용 냉동 정어리, 잡어"),("그 외 어종","갈치, 꽃게, 만새기 등 (식용)"),("사료용 주문 단위","약 25톤 (40피트 리퍼 1대)"),("운송 온도","-20°C 지속 유지"),("인도 장소","부산항 도착 후 업체 인도"),("어종 표기","현지 통용명 기준"),("선적 구성 확인","위생증명서 등 선적 서류")]
sc=head("사양","주문 단위와 운송 조건입니다.")+'<section class="sec"><div class="w narrow"><table class="tb">'+"".join(f"<tr><th>{a}</th><td>{b}</td></tr>" for a,b in rows)+'</table><p class="note">규격·크기·포장 단위는 어종별로 다릅니다. 문의 시 알려 주시면 확인해 안내드립니다.</p><a class="btn" href="/contact/">견적 문의하기</a></div></section>'
w(P+"specs/index.html",page("specs","사양","냉동 수산물 주문 단위, 운송 온도, 인도 조건",sc))
# TERMS
tm=head("공급 조건","거래 전에 확인하실 내용입니다.")+'''<section class="sec"><div class="w narrow"><dl class="dl">
<dt>인도 조건</dt><dd>부산항 도착 후 업체에 인도합니다.</dd>
<dt>주문 단위</dt><dd>사료용은 약 25톤, 40피트 리퍼 컨테이너 1대 기준입니다.</dd>
<dt>품질 유지</dt><dd>-20°C를 유지해 운송합니다.</dd>
<dt>서류</dt><dd>어종 구성은 위생증명서 등 선적 서류로 확인하실 수 있습니다.</dd>
<dt>가격·결제</dt><dd>어종과 물량에 따라 견적으로 안내드립니다.</dd></dl>
<!-- 결제 조건, 클레임 기준, 선적 일정 등 확정되면 이 목록에 항목 추가 -->
<a class="btn" href="/contact/">견적 문의하기</a></div></section>'''
w(P+"terms/index.html",page("terms","공급 조건","인도 조건, 주문 단위, 서류, 가격 안내",tm))
# PROCESS
steps=[("어종·물량 문의","필요한 어종, 희망 물량, 희망 인도 시기를 알려 주세요."),("확보 가능 여부 확인","현지에서 해당 어종과 물량을 확보할 수 있는지 확인합니다."),("견적 안내","확인 결과와 함께 견적을 보내드립니다."),("계약·선적","조건이 맞으면 계약하고, 현지에서 -20°C 리퍼 컨테이너로 선적합니다."),("부산항 도착·인도","부산항에 도착하면 업체에 인도합니다.")]
pr=head("진행 절차","문의부터 인도까지 다섯 단계입니다.")+'<section class="sec"><div class="w narrow"><ol class="st">'+"".join(f"<li><b>{a}</b><span>{b}</span></li>" for a,b in steps)+'</ol><a class="btn" href="/contact/">견적 문의하기</a></div></section>'
w(P+"process/index.html",page("process","진행 절차","문의, 확보 확인, 견적, 계약·선적, 부산항 인도",pr))
# CONTACT
ct=head("견적 문의","어종을 알려 주시면 확보 가능 여부와 견적을 안내드립니다.")+f'''<section class="sec"><div class="w two"><form id="f" class="fm" novalidate>
<label>회사명<input id="co" required maxlength="100" autocomplete="organization"></label>
<label>담당자·연락처<input id="ct" required maxlength="100" placeholder="홍길동 010-0000-0000" autocomplete="tel"></label>
<label>필요 어종<input id="sp" maxlength="300" placeholder="예: 정어리, 잡어"></label>
<label>희망 물량<input id="qty" maxlength="100" placeholder="예: 25톤 1컨테이너"></label>
<label>희망 인도 시기<input id="when" maxlength="100" placeholder="예: 2027년 2월"></label>
<label>요청 사항<textarea id="msg" rows="5" maxlength="2000"></textarea></label>
<input id="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
<button class="btn" id="sb" type="submit">견적 문의 보내기</button><p id="fmsg" role="status"></p></form>
<aside class="box"><h2 class="h s">사무실</h2><address>{ADDR}</address><p><a href="https://map.naver.com/p/search/{ADDR.replace(" ","%20")}" target="_blank" rel="noopener">네이버 지도에서 보기</a></p></aside></div></section>'''
w(P+"contact/index.html",page("contact","견적 문의","BLUEFEED 견적 문의",ct,'<script src="/static/site.js"></script>'))

w(P+"robots.txt","User-agent: *\nAllow: /\nDisallow: /team/\nDisallow: /api/\nDisallow: /login\n\nSitemap: "+SITE+"/sitemap.xml\n")
urls=["/"]+[u for k,n,u in NAV]
w(P+"sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"<url><loc>{SITE}{u}</loc><lastmod>2026-12-15</lastmod></url>\n" for u in urls)+"</urlset>\n")

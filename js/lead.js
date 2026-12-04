/* ============================================================
   고용이음 블로그 — 리드 폼 공통 처리
   - 모든 .js-lead 폼: 이름·연락처·동의 → 구글시트 웹훅 → 진단페이지 리다이렉트
   - .js-phone 입력: 자동 하이픈
============================================================ */
(function(){
  var LEAD_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyOFw6FI15Ecj4CjQezODwkn2VltHaoR9j-HUP0-7KSRYcE0qIgv2I0vlGPMb6RNj1w/exec';
  var REDIRECT_URL = 'https://taxpartner.kr/new/selectType?managerID=11113';
  var LEAD_SOURCE = 'goyongeum_blog';

  /* 전화 자동 하이픈 */
  function hyphenate(el){
    el.addEventListener('input', function(e){
      var v = e.target.value.replace(/[^0-9]/g,'');
      if(v.length<4) e.target.value=v;
      else if(v.length<8) e.target.value=v.replace(/(\d{3})(\d{1,4})/,'$1-$2');
      else e.target.value=v.replace(/(\d{3})(\d{3,4})(\d{1,4})/,'$1-$2-$3').slice(0,13);
    });
  }
  var phones = document.querySelectorAll('.js-phone');
  for(var i=0;i<phones.length;i++) hyphenate(phones[i]);

  /* 폼 제출 */
  function bindForm(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var name = (form.querySelector('[name=name]')||{}).value || '';
      var phone = (form.querySelector('[name=phone]')||{}).value || '';
      var agreeEl = form.querySelector('[name=agree]');
      name = name.trim(); phone = phone.trim();
      var agree = agreeEl ? agreeEl.checked : true;

      if(!name){ alert('이름을 입력해주세요.'); return; }
      if(!phone || phone.replace(/[^0-9]/g,'').length<10){ alert('올바른 연락처를 입력해주세요.'); return; }
      if(!agree){ alert('개인정보 수집·이용에 동의해주세요.'); return; }

      var btn = form.querySelector('[type=submit]');
      if(btn){ btn.disabled=true; btn.textContent='신청 접수 중...'; }

      if(LEAD_WEBHOOK_URL && LEAD_WEBHOOK_URL.indexOf('http')===0){
        try{
          var params = new URLSearchParams();
          params.append('name', name);
          params.append('phone', phone);
          params.append('company', '(미입력)');
          params.append('source', LEAD_SOURCE + (form.dataset.src ? ('_'+form.dataset.src) : ''));
          params.append('submittedAt', new Date().toISOString());
          fetch(LEAD_WEBHOOK_URL, {method:'POST', body:params, mode:'no-cors', keepalive:true});
        }catch(err){ console.warn('lead send failed', err); }
      }
      try{
        var leads = JSON.parse(localStorage.getItem('goyongeum_leads')||'[]');
        leads.push({name:name, phone:phone, at:new Date().toISOString()});
        localStorage.setItem('goyongeum_leads', JSON.stringify(leads));
      }catch(e){}

      setTimeout(function(){ window.location.href = REDIRECT_URL; }, 250);
    });
  }
  var forms = document.querySelectorAll('.js-lead');
  for(var j=0;j<forms.length;j++) bindForm(forms[j]);

  /* 스크롤 등장 */
  var reveals = document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window && reveals.length){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    },{threshold:.1, rootMargin:'0px 0px -30px 0px'});
    for(var k=0;k<reveals.length;k++) io.observe(reveals[k]);
  }

  /* 카테고리 필터 (메인에서만 동작) */
  var chips = document.querySelectorAll('.cat-chip');
  if(chips.length){
    var postSecs = [];
    var grids = document.querySelectorAll('.posts');
    for(var g=0;g<grids.length;g++){ var sec = grids[g].closest ? grids[g].closest('section') : null; if(sec && postSecs.indexOf(sec)<0) postSecs.push(sec); }
    for(var ci=0; ci<chips.length; ci++){
      chips[ci].addEventListener('click', (function(chip){ return function(){
        for(var m=0;m<chips.length;m++) chips[m].classList.remove('on');
        chip.classList.add('on');
        var cat = chip.textContent.trim();
        var cards = document.querySelectorAll('.post-card');
        for(var n=0;n<cards.length;n++){
          var catEl = cards[n].querySelector('.pc-cat');
          var t = catEl ? catEl.textContent.trim() : '';
          cards[n].style.display = (cat==='전체' || t===cat) ? '' : 'none';
        }
        for(var s=0;s<postSecs.length;s++){
          var secCards = postSecs[s].querySelectorAll('.post-card');
          var vis = 0;
          for(var v=0;v<secCards.length;v++){ if(secCards[v].style.display!=='none') vis++; }
          postSecs[s].style.display = vis ? '' : 'none';
        }
      };})(chips[ci]));
    }
  }
})();

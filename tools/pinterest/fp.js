const S=ms=>new Promise(r=>setTimeout(r,ms));
window.fp={S,
 async up(k){const u=`https://raw.githubusercontent.com/antoinesjc/fourpillars/claude/project-thread-iqhxwf/marketing/pinterest/scheduled/${k}.jpg`;
  const i=await new Promise((res,rej)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>rej('imgerr');im.src=u;});
  const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.93));const dt=new DataTransfer();dt.items.add(new File([blob],k+'.jpg',{type:'image/jpeg'}));
  const inp=document.getElementById('storyboard-upload-input');inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));
  for(let n=0;n<40;n++){await S(300);if(document.querySelector('[aria-label="Edit Pin"]'))break;}await S(1200);return 'up'},
 boardName(){return document.querySelector('[data-test-id=board-dropdown-select-button]')?.innerText.replace('Board','').trim()},
 desc(){const e=document.querySelector('[role=combobox][contenteditable]');return e?e.innerText.trim().length:(document.querySelector('[data-test-id=storyboard-description-field-container]')?.innerText||'').trim().length},
 state(){return {t:document.querySelector('input[placeholder^="Tell everyone"]')?.value,l:document.querySelector('input[type=url]')?.value,b:fp.boardName(),d:document.querySelector('input[id^="pin-draft-schedule-date-field"]')?.value,tm:document.querySelector('input[id^="pin-draft-schedule-time-field"]')?.value,desc:fp.desc()}},
 async a(r){await fp.up(r.key);window.scrollTo(0,0);document.querySelectorAll('*').forEach(e=>{if(e.scrollTop>0)e.scrollTop=0});
  const t=document.querySelector('input[placeholder^="Tell everyone"]');t.focus();t.select();document.execCommand('insertText',false,r.title);await S(200);
  const l=document.querySelector('input[type=url]');l.focus();l.select();document.execCommand('insertText',false,r.link);await S(200);l.blur();
  document.querySelectorAll('*').forEach(e=>{if(e.scrollTop>0)e.scrollTop=0});await S(200);
  const q=document.querySelector('[data-test-id=storyboard-description-field-container]').getBoundingClientRect();return [Math.round(q.x+q.width/2),Math.round(q.y+q.height/2)]},
 async b(r,go){document.activeElement.blur&&document.activeElement.blur();await S(300);
  const bb=document.querySelector('[data-test-id=board-dropdown-select-button]');bb.scrollIntoView({block:'center'});bb.click();await S(900);
  const s=document.activeElement;if(s&&s.tagName==='INPUT'&&s.type!=='url'&&!(s.placeholder||'').startsWith('Tell')){document.execCommand('insertText',false,r.board);}
  await S(700);const o=[...document.querySelectorAll('div')].filter(e=>e.childElementCount===0&&e.textContent.trim()===r.board&&!e.closest('[data-test-id=board-dropdown-select-button]'));o[0]&&o[0].click();await S(600);
  const cb=[...document.querySelectorAll('input[type=checkbox]')].find(c=>c.labels&&[...c.labels].some(l=>l.textContent.includes('Publish at a later date')));
  if(!cb.checked){const l=[...document.querySelectorAll('div,span,label')].filter(e=>e.childElementCount===0&&e.textContent.trim()==='Publish at a later date').pop();l.scrollIntoView({block:'center'});l.click();await S(700);}
  const d=document.querySelector('input[id^="pin-draft-schedule-date-field"]');d.focus();d.select();document.execCommand('insertText',false,r.d);await S(400);document.body.click();await S(300);
  const ti=document.querySelector('input[id^="pin-draft-schedule-time-field"]');ti.click();ti.focus();await S(600);
  const op=[...document.querySelectorAll('div,li,span')].filter(e=>e.childElementCount===0&&e.textContent.trim()===r.tm);op[0]&&op[0].click();await S(500);
  const st=fp.state();st.ok=st.t===r.title&&st.l===r.link&&st.b===r.board&&st.d===r.d&&st.tm===r.tm&&st.desc>50;
  if(st.ok&&go){st.res=await fp.go();}return st},
 async go(){const b=document.querySelector('[data-test-id=storyboard-creation-nav-done]');const txt=b.innerText.trim();if(txt!=='Schedule')return 'btn='+txt;(b.querySelector('button')||b).click();
  for(let n=0;n<30;n++){await S(500);const dr=document.querySelector('[data-test-id=storyboard-drafts-sidebar]')?.innerText||'';if(/Complete|Scheduled/i.test(dr))return 'done: '+dr.replace(/\s+/g,' ').slice(0,80);}return 'timeout'}
};'ok'

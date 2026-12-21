'use strict';
const $ = id => document.getElementById(id);
const SCENTS = [
 {id:1,name:'ใบเตย',desc:'หอมเขียวสะอาด สดชื่นผ่อนคลาย'},
 {id:2,name:'ดอกโมก',desc:'หอมเย็นโปร่ง สะอาดชื่นใจ'},
 {id:3,name:'ดอกมะลิไทย',desc:'หอมหวานนุ่มนวล คลาสสิก'},
 {id:4,name:'ดอกแก้ว',desc:'หอมหวานใส เป็นธรรมชาติ'},
 {id:5,name:'กล้วยไม้',desc:'หอมหวานหรูหรา ครีมมี่'},
 {id:6,name:'ไม้กฤษณา',desc:'หอมอบอุ่น ลุ่มลึก ฐานแน่น'}
];
const TOTAL_QUESTIONS = 20;
let currentUser = null, currentResult = null, cameraStream = null, qrScanner = null, facePhotoData = '';

function showPage(id) {
 ['homePage','registerPage','experiencePage','facePage','quizPage','qrPage','resultPage','machinePage']
 .forEach(x => { const el=$(x); if(el) el.classList.toggle('hidden', x !== id); });
 if($('message')) $('message').textContent = '';
 window.scrollTo({top:0,behavior:'smooth'});
}
function msg(t){ if($('message')) $('message').textContent = t || ''; }
function showHome(){stopCamera();stopQrScanner();showPage('homePage');}
function showRegister(){showPage('registerPage');}
function showExperience(){stopCamera();stopQrScanner();showPage('experiencePage');}
function showMachine(){showPage('machinePage');}
function register(){
 const name=$('userName').value.trim(), email=$('userEmail').value.trim();
 if(!name) return msg('กรุณากรอกชื่อก่อน');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg('กรุณากรอกอีเมลให้ถูกต้อง');
 currentUser={id:'U-'+Date.now().toString(36).toUpperCase(),name,email,createdAt:new Date().toISOString()};
 localStorage.setItem('homthin_current_user',JSON.stringify(currentUser)); showExperience();
}
function loadQuestions(){
 const qs=window.HOMTHIN_QUESTIONS||[];
 if(qs.length!==TOTAL_QUESTIONS){msg('โหลดคำถามไม่ครบ (ต้องมี 20 ข้อ) กรุณาตรวจไฟล์ questions.js');return;}
 const root=$('questions');root.innerHTML='';
 qs.forEach((q,i)=>{
  const box=document.createElement('div');box.className='question';
  const title=document.createElement('strong');title.textContent=(i+1)+'. '+q.q;box.appendChild(title);
  q.a.forEach((answer,j)=>{
   const label=document.createElement('label');label.className='option';
   const radio=document.createElement('input');radio.type='radio';radio.name='question_'+i;radio.value=String(j+1);radio.addEventListener('change',updateProgress);
   label.append(radio,document.createTextNode(answer));box.appendChild(label);
  });root.appendChild(box);
 }); updateProgress();showPage('quizPage');
}
function updateProgress(){
 let n=0;for(let i=0;i<TOTAL_QUESTIONS;i++)if(document.querySelector('input[name="question_'+i+'"]:checked'))n++;
 if($('quizProgressText'))$('quizProgressText').textContent=n+' / 20 ข้อ';
 if($('quizProgressBar'))$('quizProgressBar').style.width=(n/TOTAL_QUESTIONS*100)+'%';
}
function formulaFromCounts(counts){
 const total=counts.reduce((a,b)=>a+b,0)||1;
 let rows=SCENTS.map((s,i)=>({id:s.id,name:s.name,desc:s.desc,score:counts[i],share:counts[i]/total})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 let used=0; rows.forEach((r,i)=>{r.drops=i===rows.length-1?60-used:Math.round(r.share*60);used+=r.drops;r.ml=r.drops/20;r.percent=r.drops/60*100;});
 return rows;
}
function makeResult(counts,source){
 const formula=formulaFromCounts(counts);if(!formula.length)return;
 const dominant=formula[0],second=formula[1];
 currentResult={token:'HOMTHIN-'+Math.random().toString(36).slice(2,10).toUpperCase(),user:currentUser,personality:formula.length===1?dominant.name:dominant.name+' · '+second.name,personalityDescription:formula.length===1?dominant.desc:`กลิ่นหลักคือ${dominant.name} ผสานกับ${second.name} เพื่อสร้างเอกลักษณ์เฉพาะตัว`,formula,source,createdAt:new Date().toISOString(),batchMl:10,concentrateMl:3,alcoholMl:7,totalDrops:60};
 showResult(currentResult);
}
function submitQuiz(){
 const counts=[0,0,0,0,0,0];
 for(let i=0;i<TOTAL_QUESTIONS;i++){const el=document.querySelector('input[name="question_'+i+'"]:checked');if(!el){msg('กรุณาตอบคำถามข้อที่ '+(i+1));document.querySelectorAll('#questions .question')[i].scrollIntoView({behavior:'smooth',block:'center'});return;}counts[Number(el.value)-1]++;}
 makeResult(counts,'questionnaire');
}
function openFacePage(){facePhotoData='';$('facePreview').src='';$('facePreview').classList.add('hidden');$('cameraMessage').textContent='กดเปิดกล้อง แล้วอนุญาตสิทธิ์กล้องเมื่อเบราว์เซอร์ถาม';$('cameraPlaceholder').classList.remove('hidden');showPage('facePage');}
async function startCamera(){
 try{
  if(!window.isSecureContext)throw new Error('ต้องเปิดผ่าน HTTPS (GitHub Pages ใช้ได้) ไม่สามารถเปิดกล้องจาก file:// ได้');
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('เบราว์เซอร์นี้ไม่รองรับกล้อง กรุณาใช้ Chrome หรือ Safari รุ่นล่าสุด');
  stopCamera();cameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:1280},height:{ideal:720}}});
  const video=$('faceVideo');video.srcObject=cameraStream;video.muted=true;await video.play();$('cameraPlaceholder').classList.add('hidden');$('cameraMessage').textContent='เปิดกล้องแล้ว จัดใบหน้าให้อยู่กลางภาพแล้วกดถ่ายภาพ';
 }catch(e){const t=e.name==='NotAllowedError'?'ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาต Camera ในการตั้งค่าเว็บไซต์':e.name==='NotFoundError'?'ไม่พบกล้องในอุปกรณ์นี้':e.name==='NotReadableError'?'กล้องกำลังถูกใช้งานโดยโปรแกรมอื่น กรุณาปิดแอปที่ใช้กล้อง':(e.message||String(e));$('cameraMessage').textContent=t;msg(t);console.error(e);}
}
function captureFace(){const video=$('faceVideo'),canvas=$('faceCanvas');if(!cameraStream||!video.videoWidth)return msg('กรุณาเปิดกล้องก่อนถ่ายภาพ');canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);facePhotoData=canvas.toDataURL('image/jpeg',.84);$('facePreview').src=facePhotoData;$('facePreview').classList.remove('hidden');$('cameraMessage').textContent='ถ่ายภาพสำเร็จ ภาพนี้แสดงบนอุปกรณ์นี้เท่านั้น ยังไม่ได้อัปโหลด';}
function stopCamera(){if(cameraStream){cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;}const v=$('faceVideo');if(v)v.srcObject=null;if($('cameraPlaceholder'))$('cameraPlaceholder').classList.remove('hidden');}
function createFaceDemoResult(){if(!facePhotoData)return msg('กรุณาเปิดกล้องและถ่ายภาพก่อน');stopCamera();makeResult([1,1,1,1,1,1],'face-photo-demo');}
function qrPayload(r){return 'HOMTHIN1:'+btoa(unescape(encodeURIComponent(JSON.stringify(r))));}
function showResult(r){currentResult=r;$('personality').textContent=r.personality;$('personalityDescription').textContent=r.personalityDescription;$('formulaTier').textContent=r.source==='questionnaire'?'ผลจากแบบสอบถาม 20 ข้อ':r.source==='face-photo-demo'?'สูตรทดลองจากภาพถ่าย (ยังไม่วิเคราะห์ AI)':'สูตรที่บันทึกไว้';const root=$('formula');root.innerHTML='';r.formula.forEach(item=>{const row=document.createElement('div');row.className='formula-row';const left=document.createElement('span');left.textContent=item.name+' · '+item.desc;const right=document.createElement('b');right.textContent=item.percent.toFixed(1)+'% · '+item.ml.toFixed(2)+' ml · '+item.drops+' หยด';row.append(left,right);root.appendChild(row);});$('qrTokenText').textContent=r.token;$('qrGenerated').innerHTML='';if(window.QRCode)new QRCode($('qrGenerated'),{text:qrPayload(r),width:120,height:120,colorDark:'#594477',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});showPage('resultPage');}
function getHistory(){try{return JSON.parse(localStorage.getItem('homthin_history')||'[]')}catch(e){return []}}
function saveResult(){if(!currentResult)return;const h=getHistory();if(!h.some(x=>x.token===currentResult.token))h.unshift(currentResult);localStorage.setItem('homthin_history',JSON.stringify(h.slice(0,50)));msg('บันทึกสูตรไว้ในอุปกรณ์นี้แล้ว');}
function openQrPage(){stopQrScanner();$('qrInput').value='';renderHistory();showPage('qrPage');}
function renderHistory(){const root=$('historyList');root.innerHTML='';const list=getHistory();if(!list.length){root.textContent='ยังไม่มีประวัติที่บันทึกไว้ในอุปกรณ์นี้';return;}list.forEach(item=>{const row=document.createElement('div');row.className='history-item';const span=document.createElement('span');span.textContent=item.token+' · '+item.personality;const btn=document.createElement('button');btn.textContent='เปิดสูตร';btn.onclick=()=>showResult(item);row.append(span,btn);root.append(row);});}
function decodeQr(text){try{if(text.startsWith('HOMTHIN1:'))return JSON.parse(decodeURIComponent(escape(atob(text.slice(9)))));return getHistory().find(x=>x.token===text.trim())||null;}catch(e){return null;}}
function lookupQr(){const text=$('qrInput').value.trim();if(!text)return msg('กรุณาสแกนหรือกรอกรหัส QR Code');const r=decodeQr(text);if(!r)return msg('ไม่พบสูตรจาก QR นี้ หากเป็นรหัสอย่างเดียวต้องใช้เครื่องที่เคยบันทึกสูตร');stopQrScanner();showResult(r);}
async function startQrScanner(){if(!window.Html5Qrcode)return msg('โหลดระบบสแกน QR ไม่สำเร็จ กรุณารีเฟรชหน้า');try{qrScanner=new Html5Qrcode('qrReader');$('startQrButton').classList.add('hidden');$('stopQrButton').classList.remove('hidden');await qrScanner.start({facingMode:'environment'},{fps:10,qrbox:{width:250,height:250}},decoded=>{$('qrInput').value=decoded;stopQrScanner();lookupQr();},()=>{});}catch(e){$('startQrButton').classList.remove('hidden');$('stopQrButton').classList.add('hidden');msg('เปิดกล้องสแกน QR ไม่สำเร็จ: '+(e.message||e));}}
async function stopQrScanner(){if(qrScanner){try{if(qrScanner.isScanning)await qrScanner.stop();await qrScanner.clear();}catch(e){}qrScanner=null;}if($('startQrButton'))$('startQrButton').classList.remove('hidden');if($('stopQrButton'))$('stopQrButton').classList.add('hidden');}
function printResult(){window.print();}
document.addEventListener('DOMContentLoaded',()=>showPage('homePage'));

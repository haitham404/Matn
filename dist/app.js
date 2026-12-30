const $=id=>document.getElementById(id),num=n=>n.toLocaleString('ar-EG'),msg=t=>$('status').textContent=t
let words=[],starts=[],blind=false,sound=true,begin=0,base=0,pos=0,fixed=[],open=[],priorMarks=[],hints=new Set(),warned=new Set()
const activeLines=typeof lines==='undefined'?verses:lines
activeLines.forEach((v,i)=>{
 starts.push(words.length)
 $('verse').add(new Option('من البيت '+num(i+1),i))
 let parts=v.map(h=>'<div>'+h.split(/\s+/).map(w=>{words.push(w);return '<i>'+w+'</i>'}).join(' ')+'</div>')
 $('poem').insertAdjacentHTML('beforeend','<div class="verse"><span class="num">'+num(i+1)+'</span>'+parts.join('<span class="star">✦</span>')+'</div>')
})
const cells=[...document.querySelectorAll('i')],rows=[...document.querySelectorAll('.verse')]
const norm=s=>s.normalize('NFKD').replace(/[\u064b-\u065f\u0670ـ]/g,'').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^ء-ي]/g,'')
const ref=words.map(norm)
// Rebuild from the current hypothesis so revised ASR text can undo a warning or a rewind.
// Accept the reported first-line Tawhid variants with an extra final ha.
const tawhidOpening=ref.slice(0,4).join(' ')==='احمد من يفرد بالتوحيد'
const matches=(t,i)=>t===ref[i]||(tawhidOpening&&((i===0&&t==='احمده')||(i===2&&t==='يفرده')))||(ref[i]==='ارسلا'&&['ارسل','ارسلاه','ارسله'].includes(t))
function ambiguous(t,i){
 const w=ref[i]
 if(!t||!w||t==='skip'||w.length<3)return false
 if(w.length>=4&&(t===w+'ه'||w===t+'ه'))return true
 const sounds=s=>s.replace(/[اوي]/g,'')
 return Math.abs(w.length-t.length)===1&&sounds(t)===sounds(w)&&sounds(w).length>=3
}
function similar(t,i){
 const target=ref[i]
 if(!target||!t||target.length<2)return false
 return t.startsWith(target)||target.startsWith(t)||
   (target.length>=4&&t.slice(0,-1)===target.slice(0,-1))
}
const boundaries=new Set(starts.concat(starts.map((s,i)=>s+activeLines[i][0].split(/\s+/).length)))
function trace(tokens,finalCount){
 const a=tokens.map(norm),marks=priorMarks.slice(),issues=new Map()
 let cursor=base,rewind=''
 for(let j=0;j<a.length;j++){
  let t=a[j],next=a[j+1],stable=j<finalCount
  const good=()=>{marks[cursor-begin]=stable?'ok':'preview';issues.delete(cursor);cursor++}
  if(matches(t,cursor)||(t==='خيري'&&ref[cursor]==='خير'&&a[j-1]==='محمد'&&next==='نبي')){good();continue}
  if(cursor+1<ref.length&&t===ref[cursor]+ref[cursor+1]){good();good();continue}
  if(next&&t+next===ref[cursor]){stable=++j<finalCount;good();continue}
  // Recover a short insertion or deletion before interpreting it as a restart.
  if(j+2<a.length&&matches(next,cursor)&&matches(a[j+2],cursor+1))continue
  if(next&&matches(t,cursor+1)&&matches(next,cursor+2)&&cursor+2<ref.length){
   marks[cursor-begin]=stable?'wrong':'early';issues.set(cursor,'skip');cursor++;good();continue
  }
  // A single distinctive opening word can restart a hemistich. Other jumps need a phrase.
  let restart=-1
  for(let k=cursor-1;k>=begin;k--){
   if(!matches(t,k))continue
   if((next&&matches(next,k+1))||(!next&&boundaries.has(k)&&t.length>=4)||
      (boundaries.has(k)&&t.length>=4&&next&&(similar(next,k+1)||j+2<a.length&&matches(a[j+2],k+2)))){restart=k;break}
  }
  if(restart>=0){
   cursor=restart;marks.length=cursor-begin
   for(let k of issues.keys())if(k>=cursor)issues.delete(k)
   rewind=j+'-'+restart;good();continue
  }
  if(matches(t,cursor-1)&&cursor>begin)continue
  if(!next&&cursor>begin&&ref.slice(begin,cursor).includes(t)&&!stable)continue
  if(cursor>=words.length)continue
  // Ignore a false start when the reader immediately supplies the expected word.
  if(next&&matches(next,cursor))continue
  if(!stable&&!next&&(t.length<2||similar(t,cursor)))break
  if(!stable&&next&&!a[j+2]&&similar(t,cursor)&&!matches(next,cursor+1))break
  if(!stable&&!next&&j===0&&t.length<3)break
  if(next&&a[j+2]&&matches(a[j+2],cursor)&&a[j+3]&&matches(a[j+3],cursor+1))continue
  // Two missing words followed by a known pair should not displace the rest of the verse.
  if(next&&matches(t,cursor+2)&&matches(next,cursor+3)){
   for(let k=0;k<2;k++){marks[cursor-begin]=stable?'wrong':'early';issues.set(cursor++,'skip')}
   good();continue
  }
  // Extra words in a detour should not consume a sequence of unseen words.
  if(next&&matches(next,cursor-1)&&a[j+2]&&matches(a[j+2],cursor))continue
  const anchored=next&&matches(next,cursor+1)
  if(!stable&&!next){
   issues.set(cursor,t);break
  }
  if(!stable&&!anchored&&j===0&&a.length<3&&next.length<2)break
  if(!stable&&!anchored&&j===a.length-2&&issues.has(cursor-1))break
  marks[cursor-begin]=stable?'wrong':'early';issues.set(cursor,t)
  cursor++
 }
 return {marks,cursor,rewind,issues}
}
let currentRewind='',runMarks=[],attempt=0,highWater=0,revision=0,lastHypothesis=''
const seenExact=new Set(),quickHits=new Set(),decisions=new Map(),fastContext=[]
const historyLog=[],lastLog=new Map()
function clearEvidence(from=0){
 for(const set of [seenExact,quickHits,decisions,lastLog])for(const k of set.keys())if(k>=from)set.delete(k)
 fastContext.length=0;highWater=from;attempt++
}
function logDecision(i,heard,reason){
 const signature=heard+' '+reason
 if(lastLog.get(i)===signature)return
 lastLog.set(i,signature)
 const row=starts.findLastIndex(s=>s<=i)+1
 const item=num(row)+' · المطلوب «'+words[i]+'» · التعرّف '+(heard==='skip'?'لم يلتقط كلمة':'«'+heard+'»')+' · '+reason
 historyLog.unshift(item);historyLog.length=Math.min(40,historyLog.length)
}
function refreshLog(){
 const box=$('logText')
 if(box)box.textContent=historyLog.join('\n')||'لا توجد اختلافات مسجّلة في هذه الجلسة.'
}
// Do not confuse DOM refreshes or duplicated frames with a second observation.
function rememberWindow(tokens){
 if(!tokens.length)return
 fastContext.push({tokens,at:elapsed})
 if(fastContext.length>12)fastContext.shift()
}
function contextualHit(i,t){
 return fastContext.some(({tokens,at})=>{
  if(elapsed-at>22400)return false
  return tokens.some((word,k)=>{
   const left=k>0&&i>begin&&matches(tokens[k-1],i-1)
   const right=k+1<tokens.length&&i+1<ref.length&&matches(tokens[k+1],i+1)
   if(t==='skip')return left&&matches(word,i+1)
   return word===t&&(left||right)
  })
 })
}
function closeSpelling(a,b){
 if(!a||!b||a==='skip')return false
 if(a.length>b.length)return closeSpelling(b,a)
 if(b.length-a.length>1)return false
 let j=0
 while(j<a.length&&a[j]===b[j])j++
 return a.slice(j+(a.length===b.length?1:0))===b.slice(j+1)
}
function reconcile({marks,cursor,issues}){
 const previous=highWater,previousStart=starts[starts.findLastIndex(s=>s<previous)]??0
 highWater=Math.max(highWater,cursor)
 for(let k=0;k<marks.length;k++){
  const i=begin+k,kind=marks[k]
  if(i<base)continue
  if(kind==='ok'||kind==='preview'){
   seenExact.add(i)
   if(decisions.has(i)){
    logDecision(i,ref[i],'تصحّح التعرّف')
    decisions.delete(i)
   }
   continue
  }
  if(kind!=='early'&&kind!=='wrong')continue
  const heard=issues.get(i)
  const aligned=j=>marks[j]==='ok'||marks[j]==='preview'
  const left=k===0||aligned(k-1),right=aligned(k+1)
  let evidence=decisions.get(i)
  if(!evidence||evidence.heard!==heard){
   evidence={heard,first:elapsed,last:revision,reads:1,accepted:false}
   decisions.set(i,evidence)
  }else if(evidence.last!==revision){
   evidence.last=revision;evidence.reads++
  }
  const hit=contextualHit(i,heard)
  const movedOn=previous-i>4||i<previousStart
  const soft=ambiguous(heard,i)||similar(heard,i)||closeSpelling(heard,ref[i])
  const settled=evidence.reads>=2&&elapsed-evidence.first>=3200
  const anchored=left&&right&&(heard!=='skip'||aligned(k+2))
  const support=hit&&(settled||kind==='wrong'||aligned(k+2))
  let why=''
  if(seenExact.has(i)||quickHits.has(i)||observed.has(i))why='تعارض مع مطابقة سابقة'
  else if(soft)why='فرق إملائي محتمل'
  else if(!anchored)why='السياق غير كافٍ'
  else if(!evidence.accepted&&movedOn)why='تعديل متأخر'
  else if(!evidence.accepted&&!support)why='بانتظار تأكيد من القراءة القصيرة'
  if(why){
   marks[k]='uncertain'
   logDecision(i,heard,why)
  }else{
   evidence.accepted=true
   logDecision(i,heard,'تنبيه بعد اتفاق القراءتين وثبات السياق')
  }
 }
}
let lastRow=-1
// Independent short decodes are display-only. The streaming worker owns all scoring.
let observed=new Set(),scout=null,available=false,processing=false,epoch=0,buffer=new Float32Array(19200),elapsed=0,last=0,voice=0,lead=0,confirmed=0,until=0,expiry
function dropScout(){scout?.terminate();scout=null;available=processing=false}
function clearLead(){
 observed.clear();clearTimeout(expiry);lead=0;until=0
}
function initScout(wasm,vad,buf){
 try{
 dropScout()
 const w=scout=new Worker('worker.js')
 w.onerror=()=>{if(w===scout)dropScout()}
 let found=[]
 w.onmessage=({data:m})=>{
  if(scout!==w)return
  if(m.type==='ready'){w.postMessage({type:'model',file:'ar.tzf',buf},[buf]);buf=null}
  if(m.type==='loaded')available=true
  if(m.type==='error')dropScout()
  if(m.type==='events')for(let e of m.ev)found.push(...e.words)
  if(m.type==='filedone'){
   processing=false
   if(active&&w.epoch===epoch&&w.attempt===attempt&&elapsed-w.at<10240)preview(found)
   found=[]
  }
 }
 w.postMessage({type:'init',threads:1,wasm,vad})
 }catch{dropScout()}
}
function feed(x){
 elapsed+=x.length
 if(!scout)return
 buffer.copyWithin(0,x.length);buffer.set(x,buffer.length-x.length)
 let power=0;for(let v of x)power+=v*v
 if(power/x.length>0.000004)voice=elapsed
 if(!available||processing||elapsed-last<1920||!voice||elapsed-voice>5760||pos>=words.length)return
 last=elapsed;processing=true;scout.epoch=epoch;scout.attempt=attempt;scout.at=last
 let pcm=buffer.slice(confirmed===base&&lead===0?3840:0)
 scout.postMessage({type:'file',file:'ar.tzf',lang:'ar',x:pcm,context:words.slice(Math.max(base,pos-2),pos+5).map(w=>w.replace(/[ً-ْ]/g,"")).join(' ')},[pcm.buffer])
}
function preview(found){
 const tokens=found.flatMap(w=>w.text.split(/\s+/)).map(norm).filter(Boolean)
 rememberWindow(tokens)
 let next=Math.max(confirmed,lead)
 for(let t of tokens){
  const target=ref[next]
  if(!target||next>=confirmed+4)break
  if(matches(t,next))quickHits.add(next)
  if(matches(t,next)||
     (target.length>=4&&t.length>=4&&t.startsWith(target)&&/^(وا|ه|و)$/.test(t.slice(target.length))))observed.add(next++)
 }
 if(next<=Math.max(confirmed,lead)){if([...decisions].some(([i,e])=>!e.accepted&&i>=confirmed-4&&contextualHit(i,e.heard)))render();return}

 lead=next;until=elapsed+22400
 clearTimeout(expiry)
 expiry=setTimeout(()=>{clearLead();render(true)},1450)
 render(true)
}

function render(follow=false){
 let {marks,cursor,rewind,issues}=trace([...fixed,...open],fixed.length)
 if(currentRewind!==rewind){
  currentRewind=rewind;clearLead()
  if(rewind){
   let from=Number(rewind.split('-')[1])
   clearEvidence(from)
   for(let set of [warned,hints])for(let k of set)if(k>=from)set.delete(k)
  }
 }
 reconcile({marks,cursor,issues})
 confirmed=cursor
 if(elapsed>until||!active||lead<=confirmed&&marks.at(-1)!=='early')clearLead()
 runMarks=marks.slice()
 pos=Math.max(confirmed,lead)
 if(!$('live').hidden){
  $('live').textContent=[...fixed,...open,...words.slice(confirmed,pos)].slice(-12).join(' ')||'في انتظار صوتك…'
 }
 let idx=starts.findLastIndex(s=>s<=Math.min(pos,words.length-1))
 rows.forEach((r,i)=>r.classList.toggle('active',idx===i))
 if(follow&&lastRow!==idx)rows[idx].scrollIntoView({block:'center',behavior:'smooth'})
 lastRow=idx
 let fresh=false
 cells.forEach((c,i)=>{
  let state=marks[i-begin]
  if(state==='early'&&observed.has(i))state='uncertain'
  // Don't turn one drifting hypothesis into a cascade of error sounds.
  if(state==='early'&&marks[i-begin-1]==='early')state=blind?'hidden':''
  if(state==='uncertain'&&blind&&!seenExact.has(i)&&!quickHits.has(i)&&!hints.has(i)&&active)state='hidden uncertain'
  if(!state)state=i>=confirmed&&i<pos?'preview':hints.has(i)?'hint':blind?'hidden':''
  if(state==='early'||state==='wrong'){
   if(!warned.has(i)){fresh=true;warned.add(i)}
  }else if(state==='ok'||state==='preview')warned.delete(i)
  const style=state+(i===pos?' next':'');if(c.className!==style)c.className=style
 })
 if(active&&fresh&&sound&&ctx?.state==='running'){
  let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=390;g.gain.value=.06;g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.15);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.16)
 }
 $('count').textContent='البيت '+num(idx+1)+' من '+num(activeLines.length)
 $('score').textContent=num(marks.filter(x=>x==='ok').length)+' مطابقة  ·  '+num(cells.filter(c=>/^(early|wrong)/.test(c.className)).length)+' للمراجعة'+(marks.includes('uncertain')?' · '+num(marks.filter(x=>x==='uncertain').length)+' غير مؤكدة':'')
 $('bar').max=words.length-begin;$('bar').value=pos-begin
 $('hint').disabled=pos>=words.length
 if(!active)refreshLog()
 if($('review'))$('review').hidden=active
}
function mode(b){blind=b;$('read').classList.toggle('on',!b);$('hide').classList.toggle('on',b);render()}
$('read').onclick=()=>mode(false);$('hide').onclick=()=>mode(true)
$('sound').onclick=()=>{$('sound').textContent=(sound=!sound)?'التنبيه مفعّل':'التنبيه صامت'}
$('hint').onclick=()=>{hints.add(pos);render();msg('الكلمة التالية • '+words[pos])}
function reset(){historyLog.length=0;refreshLog();lastHypothesis='';clearEvidence();currentRewind="";clearLead();begin=base=starts[+$('verse').value];priorMarks=[];fixed=[];open=[];hints.clear();warned.clear();lastRow=-1;$('live').hidden=true;render(true);msg('جاهز للتسميع من البيت '+num(1+Number($('verse').value)))}
$('verse').onchange=reset;$('reset').onclick=()=>{$('verse').value=0;reset()}
let worker,ctx,stream,node,active=false,ready=false,timer
function busy(b){for(let id of ['reset','verse','record'])$(id).disabled=b}
function cleanup(){$('review').hidden=false;refreshLog();clearLead();epoch++;clearTimeout(timer);active=false;stream?.getTracks().forEach(t=>t.stop());stream=null;node?.disconnect();node=null;ctx?.close().catch(()=>{});ctx=null;busy(false);$('record').classList.remove('stop');$('label').textContent='ابدأ التسميع'}
function fail(e){dropScout();worker?.terminate();worker=null;ready=false;cleanup();msg(e.name==='NotAllowedError'?'اسمح باستخدام الميكروفون من إعدادات الموقع ثم أعد المحاولة.':e.name==='NotFoundError'?'لم نجد ميكروفونًا متصلًا.':'تعذّر التشغيل. أعد المحاولة • '+e.message)}
function events(list){
 if(!list.length)return
 const previousFixed=fixed.length
 const extract=ws=>ws.flatMap(w=>w.text.split(/\s+/)).filter(norm)
 for(let e of list){
  if(e.type==='partial')open=extract([...e.open,...e.tail])
  if(e.type==='replace'||e.type==='commit'){let a=extract(e.words);fixed=e.type==='replace'?a:fixed.concat(a);open=[]}
 }
 if(begin>0){
  const text=[...fixed,...open]
  const at=text.findLastIndex((w,j)=>matches(norm(w),0)&&text[j+1]&&matches(norm(text[j+1]),1))
  if(at>=0){clearEvidence();begin=0;priorMarks=Array(base).fill('');$('verse').value=0}
 }
 const signature=open.map(norm).join(' ')
 if(signature!==lastHypothesis||previousFixed!==fixed.length){
  revision++;lastHypothesis=signature
 }
 render(true)
}
function listen(){
 clearEvidence(base);
 epoch++;elapsed=last=voice=0;buffer.fill(0);clearLead();confirmed=pos=base;
 clearTimeout(timer);worker.postMessage({type:'start',file:'ar.tzf',lang:'ar'})
 active=true;$('review').hidden=true;node.port.onmessage=({data:x})=>{if(active){feed(x);worker.postMessage({type:'audio',x},[x.buffer])}}
 ctx.createMediaStreamSource(stream).connect(node)
 $('record').disabled=false;$('record').classList.add('stop');$('label').textContent='إنهاء التسميع'
 $('live').hidden=false;$('live').textContent='في انتظار صوتك…';msg('الميكروفون يعمل • الكلمات المنقّطة قابلة للتعديل')
}
async function get(path){let r=await fetch(path);if(!r.ok)throw Error(path+' '+r.status);return r.arrayBuffer()}
const unzip=parts=>new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
async function start(){
 busy(true);msg('بانتظار إذن الميكروفون…')
 try{
 ctx=new AudioContext();await ctx.resume();stream=await navigator.mediaDevices.getUserMedia({audio:true})
 await ctx.audioWorklet.addModule('mic.js');node=new AudioWorkletNode(ctx,'p')
 if(pos===words.length){reset();busy(true)}
 priorMarks=runMarks.slice();currentRewind="";base=begin+priorMarks.length;fixed=[];open=[]
 if(ready)return listen()
 timer=setTimeout(()=>fail(Error('انتهت مهلة تحميل المحرّك')),120000)
 msg('جارٍ تجهيز محرّك العربية…')
 let assets;worker=new Worker('worker.js')
 worker.onerror=e=>fail(Error(e.message||'Worker'))
 worker.onmessage=async({data:m})=>{
 try{
 if(m.type==='ready'){
 let done=0
 let parts=await Promise.all([0,1,2,3].map(async i=>{let b=await get('ar0'+i);msg('تحميل النموذج العربي • '+num(++done*25)+'٪');return b}))
 let buf=await unzip(parts);initScout(...assets,buf.slice(0));assets=null;worker.postMessage({type:'model',file:'ar.tzf',buf},[buf])
 }else if(m.type==='loaded'){ready=true;listen()}
 else if(m.type==='events')events(m.ev)
 else if(m.type==='error')fail(Error(m.text))
 else if(m.type==='stopped'){cleanup();render();msg(pos===words.length?'انتهى المتن • راجع الكلمات الملوّنة بالأحمر':'انتهى التسجيل • يمكنك متابعة التسميع من هنا');$('label').textContent=pos===words.length?'تسميع جديد':'متابعة التسميع'}
 }catch(e){fail(e)}
 }
 let [wasm,vad]=await Promise.all([get('relaxed.wasm').then(b=>WebAssembly.validate(b)?b:get('tinyasr.wasm')).catch(()=>get('tinyasr.wasm')),get('vad.dat').then(b=>unzip([b]))])
 assets=[wasm,vad];worker.postMessage({type:'init',threads:1,wasm,vad})
 }catch(e){fail(e)}
}
$('record').onclick=()=>{
 if(!active)return start()
 active=false;busy(true);stream.getTracks().forEach(t=>t.stop());msg('مراجعة الكلمات الأخيرة…');worker.postMessage({type:'stop'})
}
window.addEventListener('pagehide',()=>{dropScout();worker?.terminate();ready=false;cleanup()})
render()

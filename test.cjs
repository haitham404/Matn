process.chdir(__dirname+'/dist')
const fs=require('fs'),z=require('zlib'),{Worker:Thread}=require('worker_threads'),read=f=>fs.readFileSync(f),el={}
const mock=id=>el[id]??={add(){},classList:{toggle(){}},insertAdjacentHTML(){},scrollIntoView(){}}
global.document={getElementById:mock,querySelectorAll:q=>Array.from({length:q==='i'?307:34},(_,i)=>mock(q+i))}
global.Option=class {};global.window={addEventListener(){}}
const assert=require('node:assert/strict')
eval(read('text.js')+'\n'+read('app.js')+`
active=true;blind=true
let n=0
function eq(a,b){assert.deepEqual(a,b);n++}
function emit(s,kind='partial'){
 elapsed+=4800
 const a=s.split(' ').map(text=>({text}));events([{type:kind,words:a,open:a,tail:[]}])
}
const line='أبدأ بالحمد مصليا على محمد خير نبي أرسلا',half='محمد خير نبي أرسل'
const partial=line+' '+half
function state(i){return cells[i].className.split(' ')[0]}
emit(line);eq(pos,8)
emit(line+' محمد');eq(pos,5);eq(state(8),'hidden')
emit(partial);eq(pos,8);eq(state(8),'hidden');eq(warned.size,0)
emit(partial+' وذي من');eq(pos,10)
emit(partial+' وذي من أبدأ');eq(pos,1);eq(state(1),'hidden')
emit(partial+' وذي من أبدأ بالحمد');eq(pos,2)
emit('أبدأ بالحمد مصليا على محمد أفضل نبي');eq(warned.size,0);eq(state(6),'preview')
emit(line);eq(state(5),'preview');eq(warned.size,0)
$('reset').onclick();emit('أبدأ بالحمد مصليا على محمد أفضل');preview([{text:'محمد أفضل'}]);eq(warned.size,0);emit('أبدأ بالحمد مصليا على محمد أفضل نبي أرسلا');eq(state(5),'early')
emit(line,'commit');eq(state(5),'ok')
emit(half);eq(pos,8);eq(warned.size,0);eq(state(8),'hidden')
emit(half+' وذي من','commit');eq(pos,10);eq(state(9),'ok')
emit('أبدأ بالحمد');eq(pos,2);eq(state(2),'hidden')
$('reset').onclick();emit('أبدأ بالحمد على محمد');eq(warned.size,0);preview([{text:'بالحمد على'}]);emit('أبدأ بالحمد على محمد خير');eq(state(2),'early')
eq(trace(words,words.length).marks.filter(x=>x==='ok').length,307)
for(let j=0;j<34;j++){
 const prefix=words.slice(0,starts[j+1]||307)
 const t=prefix.concat(prefix.slice(starts[j]))
 eq(trace(t,t.length).marks,Array(prefix.length).fill('ok'))
}
console.log(n,'tests passed')
`)

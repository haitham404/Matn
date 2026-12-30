process.chdir(__dirname+'/dist')
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
let count=0
function eq(a,b){assert.deepEqual(a,b);count++}
for(const book of ['tawhid','bayquni']){
 const map={},el=id=>map[id]??={add(){},insertAdjacentHTML(){},classList:{toggle(){}},scrollIntoView(){}}
 const document={getElementById:el,querySelectorAll:q=>Array.from({length:q==='i'?(book==='tawhid'?250:307):34},(_,i)=>el(q+i))}
 const read=f=>fs.readFileSync(f+'.js','utf8')
 vm.runInNewContext(read('text')+'\n'+read('collection')+'\nconst lines=book==="tawhid"?collection[0].lines:verses;\n'+read('app')+`
 active=true;blind=true
 const run=(text,type='partial')=>{
  elapsed+=6400
  const a=text.split(' ').map(text=>({text}))
  events([{type,words:a,open:a,tail:[]}])
 }
 const style=i=>cells[i].className.split(' ')[0]
 const resetAttempt=()=>$('reset').onclick()
 const three=words.slice(0,starts[3]).join(' ')
 run(three)
 eq(pos,starts[3])
 let changed=three.split(' ');changed[2]='بديل'
 run(changed.join(' '),'replace')
 eq(warned.size,0);eq(style(2),'uncertain');eq(pos,starts[3])
 run(three,'replace');eq(style(2),'ok')
 resetAttempt()
 run(words.slice(0,2).join(' '));preview([{text:words[2]}]);clearLead()
 run(changed.slice(0,4).join(' '));eq(style(2),'uncertain');eq(warned.size,0)
 resetAttempt()
 run(changed.slice(0,4).join(' '));eq(warned.size,0)
 run(three,'commit');eq(style(2),'ok');eq(warned.size,0)
 resetAttempt()
 run(words.slice(0,4).join(' '));run(three.split(' ').filter((w,i)=>i!==2).join(' '),'commit')
 eq(pos,starts[3]);eq(warned.size,0)
 resetAttempt()
 run(words.slice(0,2).join(' '));preview([{text:words[1]+' مختلف'}]);preview([{text:words[1]+' مختلف'}])
 eq(warned.size,0)
 resetAttempt()
 run(three,'commit')
 run(changed.slice(0,4).join(' '));eq(warned.size,0)
 run(three);eq(warned.size,0)
 if(book==='tawhid'){
  resetAttempt();run('أحمده من يفرده بالتوحيد سبحانه جل عن النديد','commit')
  eq(pos,8);eq(warned.size,0);eq(style(0),'ok');eq(style(2),'ok')
  resetAttempt();run('أحمد من يفرد بالتوحيد سبحان الله جل عن النديد مصليا على نبينا')
  eq(pos,11);eq(style(10),'preview')
 }
 clearLead()
 `,{document,window:{addEventListener(){}},Option:class{},setTimeout,clearTimeout,eq,book})
}
console.log(count,'detection checks passed')

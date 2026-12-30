process.chdir(__dirname+'/dist')
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(f,'utf8')
const db=['text','collection','catalog'].map(k=>read(k+'.js')).join('\n')
const books=vm.runInNewContext(db+'\nbooks')
const counts=[34,31,95,264,77,93,109,90,32,33]
assert.equal(new Set(books.map(b=>b.id)).size,10)
for(const [i,b] of books.entries()){
 const el={},mock=id=>el[id]??={add(){},classList:{toggle(){}},append(){},insertAdjacentHTML(){},scrollIntoView(){},setAttribute(){},showModal(){this.shown=true}}
 const length=b.lines.flat().join(' ').split(/\s+/).length
 const dom={getElementById:mock,querySelector:mock,querySelectorAll:q=>Array.from({length:q==='i'?length:b.lines.length},(_,i)=>mock(q+i))}
 const context={URLSearchParams,location:{search:'?book='+b.id+'&mode=blind&v='+counts[i]},document:dom,Option:class{},window:{addEventListener(){}},assert,expected:counts[i],setTimeout,clearTimeout}
 vm.runInNewContext(db+'\n'+['reader','app','setup'].map(k=>read(k+'.js')).join('\n')+`
 assert.equal(lines.length,expected)
 assert.equal(blind,true)
 assert.equal(pos,starts.at(-1))
 assert.equal(cells[pos].className,'hidden next')
 assert.equal(words.length,cells.length)
 assert(words.every(w=>norm(w)))
 if(chosen.pages){original(lines.length-1);assert(qs('dialog').shown)}
 $('reset').onclick()
 assert.equal(pos,0)
 for(let i=0;i<lines.length;i++){
  const end=starts[i+1]||words.length
  const a=words.slice(0,end)
  const repeat=a.concat(a.slice(starts[i]))
  const result=trace(repeat,repeat.length)
  assert.equal(result.cursor,end)
  assert(result.marks.every(x=>x==='ok'))
 }
 `,context)
 if(b.pages){assert.equal(b.pages.length,b.lines.length);for(let page of b.pages)assert(fs.existsSync('pages/'+page+'.webp'))}
 console.log(b.id,length,b.lines.length,'OK')
}

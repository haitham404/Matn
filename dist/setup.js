if(chosen.pages){
 document.querySelectorAll('.num').forEach((b,i)=>{
  b.tabIndex=0;b.setAttribute('role','button')
  b.title='عرض صفحة الأصل للبيت '+num(i+1);b.setAttribute('aria-label',b.title)
  b.onclick=()=>original(i)
  b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();original(i)}}
 })
}
if(params.get('mode')==='blind')mode(true)
let startAt=Number(params.get('v'))
if(Number.isInteger(startAt)&&startAt>1&&startAt<=lines.length){$('verse').value=startAt-1;reset()}

$('exportLog').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([chosen.title+' · إصدار ٧\n'+$('logText').textContent],{type:'text/plain;charset=utf-8'}))
 a.download='matn-review.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

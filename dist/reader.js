const params=new URLSearchParams(location.search)
const chosen=books.find(b=>b.id===params.get('book'))||books[0]
const lines=chosen.lines
const qs=s=>document.querySelector(s)
document.title=chosen.title+' | مَتْن'
qs('h1').textContent=chosen.title
qs('article small').textContent='✧　'+category(chosen)+'　✧'
qs('article small:last-child').textContent=author(chosen)+'　•　'+label(chosen)
if(chosen.pages){
 qs('#info').hidden=false
 qs('#source').href='hanbali.pdf#page='+chosen.pages[0]
 qs('#source').textContent='مجموع المنظومات الحنبلية'
 if(chosen.id==='jinayat')qs('#info').append(' الغلاف يذكر ١١٠ أبيات وفي الصفحات ١٠٩ أزواج من الأشطر.')
 if(chosen.id==='tawhid')qs('#info').append(' يشمل بيت الدعاء الختامي.')
}
function original(i){
 const page=chosen.pages[i]
 qs('#page').src='pages/'+page+'.webp'
 qs('#caption').textContent='البيت '+arabic(i+1)+' · صفحة الملف '+arabic(page)
 qs('#full').href='hanbali.pdf#page='+page
 qs('dialog').showModal()
}

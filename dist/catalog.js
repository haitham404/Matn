const books=[{id:'bayquni',title:'المنظومة البيقونية',lines:verses},...collection]
const arabic=n=>n.toLocaleString('ar-EG')
const category=b=>b.pages?'المحضرة الحنبلية':'مصطلح الحديث'
const author=b=>b.pages?'د. عامر بهجت':'الإمام البيقوني'
const label=b=>arabic(b.lines.length)+' بيتًا'

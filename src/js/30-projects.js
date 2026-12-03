/* Banagar Management App - Projects CRUD
   Classic script; shares global scope with the other files. Load order matters (see index.html). */
// ---------- Projects ----------
function addP(){const n=$('jn').value.trim();if(!n)return toast('نام پروژه را وارد کنید');D.p.unshift({n,s:P[0],p:0,c:$('jc').value,v:+$('jv').value||0,a:$('ja').dataset.iso||'',b:$('jb').dataset.iso||'',o:$('jo').value});['jn','jc','jv','jo'].forEach(i=>$(i).value='');setD('ja','');setD('jb','');sv();render();toast('پروژه ثبت شد')}
const dP=i=>{if(confirm('این پروژه حذف شود؟')){D.p.splice(i,1);sv();render()}},eP=i=>{const n=prompt('نام پروژه',D.p[i].n);if(n){D.p[i].n=n;sv();render()}},pp=(i,v)=>{D.p[i].p=+v;if(D.s.a3&&+v>=100)D.p[i].s=P[2];sv();render()};

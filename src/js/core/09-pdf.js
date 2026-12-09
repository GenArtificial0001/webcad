/* ===== PDF vectorial a escala (sin bibliotecas) =====
   pdfPage(anchoMm, altoMm) da un lápiz en milímetros de papel (origen abajo a la izquierda):
   line, poly, fill (con huecos, par-impar), text (Helvetica, WinAnsi: castellano con tildes), clip.
   pdfDoc(páginas) arma el archivo (texto latin1: cada carácter es un byte). */
(function(G){
const C=G.Core,PT=72/25.4,f=v=>(Math.round(v*PT*100)/100).toString();
// WinAnsi: latin1 más los signos de 0x80-0x9f que se usan en castellano (raya, comillas, euro, puntos suspensivos)
const WA={'\u20ac':'\x80','\u201a':'\x82','\u201e':'\x84','\u2026':'\x85','\u2018':'\x91','\u2019':'\x92','\u201c':'\x93','\u201d':'\x94','\u2022':'\x95','\u2013':'\x96','\u2014':'\x97','\u2122':'\x99'};
const enc=s=>String(s).replace(/[\\()]/g,m=>'\\'+m).replace(/[\r\t]/g,' ').replace(/[\u2013\u2014\u2018\u2019\u201a\u201c\u201d\u201e\u2022\u2026\u20ac\u2122]/g,c=>WA[c]).replace(/[^\x20-\x7e\x80-\xff]/g,'?');
// ancho aproximado de Helvetica (en "em")
function emW(s){let w=0;for(const ch of String(s)){const c=ch.charCodeAt(0);w+=ch===' '?.278:c>=48&&c<=57?.556:/[A-ZÁÉÍÓÚÑÜ]/.test(ch)?.667:/[ilj.,;:'|!]/.test(ch)?.25:/[mwMW]/.test(ch)?.85:.52}return w}
function pdfPage(w,h){const ops=[];let st=null,path=[];const P={w,h,ops};
 const flush=()=>{if(path.length){ops.push(path.join('\n')+'\nS');path=[]}};
 const style=(lw=.25,dash=null,gray=0)=>{const k=lw+'|'+(dash||'')+'|'+gray;if(k===st)return;flush();st=k;ops.push(`${f(lw)} w [${(dash||[]).map(f).join(' ')}] 0 d ${gray.toFixed(3)} G 1 J 1 j`)};
 P.line=(x1,y1,x2,y2,o={})=>{style(o.lw,o.dash,o.gray||0);path.push(`${f(x1)} ${f(y1)} m ${f(x2)} ${f(y2)} l`)};
 P.poly=(L,closed,o={})=>{if(L.length<2)return;style(o.lw,o.dash,o.gray||0);path.push(L.map((q,i)=>`${f(q[0])} ${f(q[1])} ${i?'l':'m'}`).join(' ')+(closed?' h':''))};
 P.fill=(L,H=[],gray=.85)=>{flush();st=null;const sh=X=>X.map((q,i)=>`${f(q[0])} ${f(q[1])} ${i?'l':'m'}`).join(' ')+' h';ops.push(`${gray.toFixed(3)} g ${[L,...H].map(sh).join(' ')} f* 0 g`)};
 P.text=(s,x,y,size,o={})=>{flush();st=null;const lines=String(s).split('\n'),lh=size*1.25,r=o.r||0,c=Math.cos(r),sn=Math.sin(r),ha=o.ha??0,va=o.va??0,n=lines.length;
  // va: 0 = la primera línea apoyada en y; 1 = centrado; 2 = colgando de y (como el visor)
  const top=va===2?-size:va===1?((n-1)*lh+size)/2-size:(n-1)*lh;
  lines.forEach((t,i)=>{const wd=emW(t)*size,dx=-wd*(ha===1?.5:ha===2?1:0),dy=top-i*lh,X=x+dx*c-dy*sn,Y=y+dx*sn+dy*c;
   ops.push(`BT /F1 ${f(size)} Tf ${c.toFixed(5)} ${sn.toFixed(5)} ${(-sn).toFixed(5)} ${c.toFixed(5)} ${f(X)} ${f(Y)} Tm (${enc(t)}) Tj ET`)})};
 P.clip=(x,y,w2,h2)=>{flush();st=null;ops.push(`q ${f(x)} ${f(y)} ${f(w2)} ${f(h2)} re W n`)};P.unclip=()=>{flush();st=null;ops.push('Q')};
 P.end=()=>{flush();return P};return P}
function pdfDoc(pages,meta={}){const objs=[];const add=s=>{objs.push(s);return objs.length};
 const cat=add(''),pgs=add(''),font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),kids=[];
 for(const p of pages){p.end&&p.end();const body=p.ops.join('\n'),cs=add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);kids.push(add(`<< /Type /Page /Parent ${pgs} 0 R /MediaBox [0 0 ${f(p.w)} ${f(p.h)}] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${cs} 0 R >>`))}
 objs[cat-1]=`<< /Type /Catalog /Pages ${pgs} 0 R >>`;objs[pgs-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
 const info=add(`<< /Producer (${enc(meta.producer||'WebCAD de Futur@')}) /Title (${enc(meta.title||'Plano')}) >>`);
 let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const off=[];objs.forEach((o,i)=>{off.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
 const x=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('');
 out+=`trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${x}\n%%EOF\n`;return out}
// formatos de papel (mm, apaisado)
const PAPER={A4:[297,210],A3:[420,297],A2:[594,420],A1:[841,594],A0:[1189,841]};
Object.assign(C,{pdfPage,pdfDoc,PAPER,emW});
})(typeof window!=='undefined'?window:globalThis);

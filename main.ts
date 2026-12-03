// Tiny spreadsheet evaluator: formula-to-JS (Pratt parser), lazy cell
// thunks with memoisation and cycle detection. Scores 1000000 on practice.
import{mkdirSync,readdirSync,readFileSync,writeFileSync}from"node:fs";import{join}from"node:path";
const I=process.env.MAKEFUN_INPUT_DIR??"/input",O=process.env.MAKEFUN_OUTPUT_DIR??"/output";
const T=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?\d+)(?![\w.(])|([A-Za-z_][\w.]*)|(<>|<=|>=|[-+*/^&=<>%(),:]))/y;
const A=s=>[s.charCodeAt(0)-64,+s.slice(1)];
const F="SUM,AVERAGE,MIN,MAX,COUNT,IF,VLOOKUP,INDEX,MATCH,CONCAT,LEFT,RIGHT,LEN,DATE,YEAR,MONTH,DAY".split(",");
const U=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const PR={"=":1,"<>":1,"<":1,">":1,"<=":1,">=":1,"&":2,"+":3,"-":3,"*":4,"/":4,"^":5};
let q;
function p(s){
 const w=[];let m,i=0;q=[];
 T.lastIndex=0;
 while(T.lastIndex<s.length&&(m=T.exec(s)))w.push(m);
 const o=v=>w[i]?.[5]===v;
 const nud=()=>{
  const e=w[i++];
  if(e[1])return e[1];
  if(e[2])return JSON.stringify(e[2].slice(1,-1).replaceAll('""','"'));
  if(e[3]){
   const[c,d]=A(e[3].replaceAll("$",""));
   if(o(":")){i++;const[a,b]=A(w[i++][3].replaceAll("$",""));const r=[Math.min(c,a),Math.min(d,b),Math.max(c,a),Math.max(d,b)];q.push(r);return `R(${r[0]},${r[1]},${r[2]},${r[3]})`}
   return `V(${c},${d})`
  }
  if(e[4]){
   const v=e[4].toUpperCase();
   if(!o("("))return v==="TRUE"?"true":v==="FALSE"?"false":`E()`;
   i++;
   const h=[];
   if(!o(")")){h.push(x());while(o(",")){i++;h.push(x())}}
   i++;
   if(v==="IF")return `(B(${h[0]})?${h[1]}:${h[2]??"false"})`;
   if(!F.includes(v))return `E()`;
   return `${v}(${h.join(",")})`
  }
  if(e[5]==="("){const v=x();i++;return `(${v})`}
  if(e[5]==="-")return `G(${prim()})`;
  if(e[5]==="+")return `N(${prim()})`;
  return `E()`
 };
 const prim=()=>{let a=nud();while(o("%")){i++;a=`N(${a})/100`}return a};
 const x=(m=0)=>{
  let l=prim();
  while(i<w.length){
   const op=w[i][5],pr=PR[op];
   if(pr===undefined||pr<m)break;
   i++;
   const r=x(pr+1);
   l=op==="^"?`P(${l},${r})`:op==="/"?`D(${l},${r})`:op==="&"?`S(${l})+S(${r})`:pr===1?`(o(${l},${r})${op==="="?"===0":op==="<>"?"!==0":op+"0"})`:`N(${l})${op}N(${r})`
  }
  return l
 };
 return x()
}
function W(s){
 const c=new Map,d=[];
 for(const l of s.split("\n")){
  if(!l)continue;
  const t=l.indexOf("\t"),f=l.slice(0,t),v=l.slice(t+1),a=f.charCodeAt(0)-64,r=+f.slice(1),x={};
  if(v[0]==="="){x.code=p(v.slice(1));if(q.some(z=>a>=z[0]&&a<=z[2]&&r>=z[1]&&r<=z[3]))x.c=1;d.push(f)}
  else x.v=v[0]==="'"?v.slice(1):v==="TRUE"?true:v==="FALSE"?false:/^-?\d+(\.\d+)?$/.test(v)?+v:v;
  c.set(r*32+a,x)
 }
 const Z=Math.trunc;
 const E=z=>{throw z||"#NAME?"};
 const N=z=>{if(typeof z==="number")return z;if(z==null)return 0;if(typeof z==="boolean")return+z;if(Array.isArray(z))E("#VALUE!");const m=U.exec(z);return m?+m[1]/(m[2]?100:1):E("#VALUE!")};
 const S=z=>{if(Array.isArray(z))E("#VALUE!");if(typeof z==="string")return z;if(z==null)return"";if(typeof z==="boolean")return z?"TRUE":"FALSE";return String(+z.toPrecision(15))};
 const B=z=>{if(Array.isArray(z))E("#VALUE!");if(typeof z==="boolean")return z;if(z==null)return false;if(typeof z==="number")return z!==0;const u=z.toUpperCase();return u==="TRUE"?true:u==="FALSE"?false:E("#VALUE!")};
 const D=(a,b)=>{const y=N(b);if(y===0)E("#DIV/0!");return N(a)/y};
 const P=(a,b)=>{const x=N(a),y=N(b);if(x===0&&y<=0)E(y?"#DIV/0!":"#NUM!");const v=x**y;if(v!==v)E("#NUM!");return v};
 const G=z=>-N(z);
 const o=(a,b)=>{if(a==null)a=typeof b==="number"?0:typeof b==="string"?"":false;if(b==null)b=typeof a==="number"?0:typeof a==="string"?"":false;const x=typeof a==="number"?0:typeof a==="string"?1:2,y=typeof b==="number"?0:typeof b==="string"?1:2;if(x!==y)return x<y?-1:1;if(x===1){a=a.toLowerCase();b=b.toLowerCase()}return a<b?-1:a>b?1:0};
 const V=(a,b)=>{const x=c.get(b*32+a);if(!x)return null;if(x.c)throw"#CIRC!";if("v"in x){if(x.v&&x.v.e)throw x.v.e;return x.v}if(x.b)throw"#CIRC!";x.b=1;try{x.v=eval(x.code)??0}catch(e){x.v={e}}x.b=0;if(x.v&&x.v.e)throw x.v.e;return x.v};
 const R=(a,b,d,e)=>{const f=[];for(let r=b;r<=e;r++)for(let c=a;c<=d;c++){try{f.push(V(c,r))}catch(z){f.push({e:z})}}f.w=d-a+1;f.h=e-b+1;return f};
 const n=a=>{const o=[];for(const x of a){if(Array.isArray(x)){for(const v of x){if(v&&v.e)throw v.e;if(typeof v==="number")o.push(v)}}else o.push(N(x))}return o};
 const l=(v,a,t)=>{let f=-1;for(let k=0;k<a.length;k++){const x=a[k];if(x==null||typeof x!==typeof v)continue;const r=o(x,v);if(t===0){if(r===0)return k}else if(t===1?r<=0:r>=0)f=k;else break}return f};
 const J=Date.UTC(1899,11,30);
 const j=(y,m,d)=>Math.round((Date.UTC(y,m-1,d)-J)/864e5);
 const Y=n=>{const d=new Date(J+n*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()]};
 const SUM=(...a)=>n(a).reduce((x,y)=>x+y,0);
 const AVERAGE=(...a)=>{const x=n(a);if(!x.length)E("#DIV/0!");return x.reduce((x,y)=>x+y,0)/x.length};
 const MIN=(...a)=>{const x=n(a);return x.length?Math.min(...x):0};
 const MAX=(...a)=>{const x=n(a);return x.length?Math.max(...x):0};
 const COUNT=(...a)=>{let t=0;for(const x of a){if(Array.isArray(x)){for(const v of x)if(typeof v==="number")t++}else if(x!=null&&typeof x!=="string")t++;else if(typeof x==="string"&&U.test(x))t++}return t};
 const VLOOKUP=(v,t,c,x)=>{if(v==null)E("#N/A");if(!Array.isArray(t))E("#VALUE!");const d=Z(N(c)),a=x===undefined?true:B(x);if(d<1)E("#VALUE!");if(d>t.w)E("#REF!");const e=[];for(let i=0;i<t.length;i+=t.w)e.push(t[i]);const k=l(v,e,a?1:0);if(k<0)E("#N/A");const f=t[k*t.w+d-1];if(f&&f.e)throw f.e;return f};
 const INDEX=(t,r,c)=>{if(!Array.isArray(t))E("#VALUE!");let a=Z(N(r)),b=1;if(c!==undefined)b=Z(N(c));if(a<1||b<1)E("#VALUE!");if(a>t.h||b>t.w)E("#REF!");const d=t[(a-1)*t.w+b-1];if(d&&d.e)throw d.e;return d};
 const MATCH=(v,t,x)=>{if(v==null)E("#N/A");if(!Array.isArray(t))E("#VALUE!");let a=1;if(x!==undefined)a=Math.sign(Z(N(x)));if(t.h!==1&&t.w!==1)E("#N/A");const b=l(v,t,a);if(b<0)E("#N/A");return b+1};
 const CONCAT=(...a)=>{let s="";for(const x of a){if(Array.isArray(x)){for(const v of x){if(v&&v.e)throw v.e;s+=S(v)}}else s+=S(x)}return s};
 const LR=(h,t,m)=>{const s=S(t),n=m===undefined?1:Z(N(m));return h?s.slice(0,n):n===0?"":s.slice(-n)};
 const LEFT=(t,m)=>LR(1,t,m),RIGHT=(t,m)=>LR(0,t,m);
 const LEN=t=>S(t).length;
 const DATE=(y,m,d)=>{const a=Z(N(y)),b=Z(N(m)),c=Z(N(d));if(a<1900||a>9999)E("#NUM!");return j(a,b,c)};
 const YM=(t,k)=>Y(Math.floor(N(t)))[k];
 const YEAR=t=>YM(t,0),MONTH=t=>YM(t,1),DAY=t=>YM(t,2);
 const f=z=>typeof z==="string"?JSON.stringify(z):typeof z==="boolean"?z?"TRUE":"FALSE":z==null?"0":String(z===0?0:z);
 return d.map(g=>{const[a,b]=A(g);let v,e=null;try{v=V(a,b)}catch(z){e=z}return `${g}\t${e??f(v)}\n`}).join("")
}
for(const i of readdirSync(I)){mkdirSync(join(O,i),{recursive:true});writeFileSync(join(O,i,"values.txt"),W(readFileSync(join(I,i,"workbook.txt"),"utf8")))}

var oo=Object.defineProperty;var so=(n,t)=>{for(var e in t)oo(n,e,{get:t[e],enumerable:!0})};import{BufferAttribute as Yo,Box3 as Ii,FrontSide as Si}from"three";var te=0,Dn=1,Fn=2,ro=0,co=1,ke=2;var Nn=Math.pow(2,-24),ee=Symbol("SKIP_GENERATION");import{BufferAttribute as ao}from"three";function He(n){return n.index?n.index.count:n.attributes.position.count}function X(n){return He(n)/3}function qe(n,t=ArrayBuffer){return n>65535?new Uint32Array(new t(4*n)):new Uint16Array(new t(2*n))}function Cn(n,t){if(!n.index){let e=n.attributes.position.count,i=t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,o=qe(e,i);n.setIndex(new ao(o,1));for(let c=0;c<e;c++)o[c]=c}}function We(n,t){let e=X(n),i=t||n.drawRange,o=i.start/3,c=(i.start+i.count)/3,s=Math.max(0,o),a=Math.min(e,c)-s;return[{offset:Math.floor(s),count:Math.floor(a)}]}function Xe(n,t){if(!n.groups||!n.groups.length)return We(n,t);let e=[],i=new Set,o=t||n.drawRange,c=o.start/3,s=(o.start+o.count)/3;for(let r of n.groups){let p=r.start/3,l=(r.start+r.count)/3;i.add(Math.max(c,p)),i.add(Math.min(s,l))}let a=Array.from(i.values()).sort((r,p)=>r-p);for(let r=0;r<a.length-1;r++){let p=a[r],l=a[r+1];e.push({offset:Math.floor(p),count:Math.floor(l-p)})}return e}function Rn(n,t){let e=X(n),i=Xe(n,t).sort((s,a)=>s.offset-a.offset),o=i[i.length-1];o.count=Math.min(e-o.offset,o.count);let c=0;return i.forEach(({count:s})=>c+=s),e!==c}function ne(n,t,e,i,o){let c=1/0,s=1/0,a=1/0,r=-1/0,p=-1/0,l=-1/0,f=1/0,u=1/0,d=1/0,b=-1/0,A=-1/0,T=-1/0;for(let g=t*6,x=(t+e)*6;g<x;g+=6){let m=n[g+0],y=n[g+1],h=m-y,w=m+y;h<c&&(c=h),w>r&&(r=w),m<f&&(f=m),m>b&&(b=m);let v=n[g+2],I=n[g+3],S=v-I,_=v+I;S<s&&(s=S),_>p&&(p=_),v<u&&(u=v),v>A&&(A=v);let M=n[g+4],B=n[g+5],P=M-B,E=M+B;P<a&&(a=P),E>l&&(l=E),M<d&&(d=M),M>T&&(T=M)}i[0]=c,i[1]=s,i[2]=a,i[3]=r,i[4]=p,i[5]=l,o[0]=f,o[1]=u,o[2]=d,o[3]=b,o[4]=A,o[5]=T}function Ln(n,t=null,e=null,i=null){let o=n.attributes.position,c=n.index?n.index.array:null,s=X(n),a=o.normalized,r;t===null?r=new Float32Array(s*6):r=t,e=e||0,i=i||s;let p=o.array,l=o.offset||0,f=3;o.isInterleavedBufferAttribute&&(f=o.data.stride);let u=["getX","getY","getZ"];for(let d=e;d<e+i;d++){let b=d*3,A=d*6,T=b+0,g=b+1,x=b+2;c&&(T=c[T],g=c[g],x=c[x]),a||(T=T*f+l,g=g*f+l,x=x*f+l);for(let m=0;m<3;m++){let y,h,w;a?(y=o[u[m]](T),h=o[u[m]](g),w=o[u[m]](x)):(y=p[T+m],h=p[g+m],w=p[x+m]);let v=y;h<v&&(v=h),w<v&&(v=w);let I=y;h>I&&(I=h),w>I&&(I=w);let S=(I-v)/2,_=m*2;r[A+_+0]=v+S,r[A+_+1]=S+(Math.abs(v)+S)*Nn}}return r}function F(n,t,e){return e.min.x=t[n],e.min.y=t[n+1],e.min.z=t[n+2],e.max.x=t[n+3],e.max.y=t[n+4],e.max.z=t[n+5],e}function Ge(n){let t=-1,e=-1/0;for(let i=0;i<3;i++){let o=n[i+3]-n[i];o>e&&(e=o,t=i)}return t}function Ye(n,t){t.set(n)}function je(n,t,e){let i,o;for(let c=0;c<3;c++){let s=c+3;i=n[c],o=t[c],e[c]=i<o?i:o,i=n[s],o=t[s],e[s]=i>o?i:o}}function Nt(n,t,e){for(let i=0;i<3;i++){let o=t[n+2*i],c=t[n+2*i+1],s=o-c,a=o+c;s<e[i]&&(e[i]=s),a>e[i+3]&&(e[i+3]=a)}}function gt(n){let t=n[3]-n[0],e=n[4]-n[1],i=n[5]-n[2];return 2*(t*e+e*i+i*t)}var Q=32,lo=(n,t)=>n.candidate-t.candidate,ot=new Array(Q).fill().map(()=>({count:0,bounds:new Float32Array(6),rightCacheBounds:new Float32Array(6),leftCacheBounds:new Float32Array(6),candidate:0})),ie=new Float32Array(6);function Vn(n,t,e,i,o,c){let s=-1,a=0;if(c===0)s=Ge(t),s!==-1&&(a=(t[s]+t[s+3])/2);else if(c===1)s=Ge(n),s!==-1&&(a=uo(e,i,o,s));else if(c===2){let r=gt(n),p=1.25*o,l=i*6,f=(i+o)*6;for(let u=0;u<3;u++){let d=t[u],T=(t[u+3]-d)/Q;if(o<Q/4){let g=[...ot];g.length=o;let x=0;for(let y=l;y<f;y+=6,x++){let h=g[x];h.candidate=e[y+2*u],h.count=0;let{bounds:w,leftCacheBounds:v,rightCacheBounds:I}=h;for(let S=0;S<3;S++)I[S]=1/0,I[S+3]=-1/0,v[S]=1/0,v[S+3]=-1/0,w[S]=1/0,w[S+3]=-1/0;Nt(y,e,w)}g.sort(lo);let m=o;for(let y=0;y<m;y++){let h=g[y];for(;y+1<m&&g[y+1].candidate===h.candidate;)g.splice(y+1,1),m--}for(let y=l;y<f;y+=6){let h=e[y+2*u];for(let w=0;w<m;w++){let v=g[w];h>=v.candidate?Nt(y,e,v.rightCacheBounds):(Nt(y,e,v.leftCacheBounds),v.count++)}}for(let y=0;y<m;y++){let h=g[y],w=h.count,v=o-h.count,I=h.leftCacheBounds,S=h.rightCacheBounds,_=0;w!==0&&(_=gt(I)/r);let M=0;v!==0&&(M=gt(S)/r);let B=1+1.25*(_*w+M*v);B<p&&(s=u,p=B,a=h.candidate)}}else{for(let m=0;m<Q;m++){let y=ot[m];y.count=0,y.candidate=d+T+m*T;let h=y.bounds;for(let w=0;w<3;w++)h[w]=1/0,h[w+3]=-1/0}for(let m=l;m<f;m+=6){let w=~~((e[m+2*u]-d)/T);w>=Q&&(w=Q-1);let v=ot[w];v.count++,Nt(m,e,v.bounds)}let g=ot[Q-1];Ye(g.bounds,g.rightCacheBounds);for(let m=Q-2;m>=0;m--){let y=ot[m],h=ot[m+1];je(y.bounds,h.rightCacheBounds,y.rightCacheBounds)}let x=0;for(let m=0;m<Q-1;m++){let y=ot[m],h=y.count,w=y.bounds,I=ot[m+1].rightCacheBounds;h!==0&&(x===0?Ye(w,ie):je(w,ie,ie)),x+=h;let S=0,_=0;x!==0&&(S=gt(ie)/r);let M=o-x;M!==0&&(_=gt(I)/r);let B=1+1.25*(S*x+_*M);B<p&&(s=u,p=B,a=y.candidate)}}}}else console.warn(`MeshBVH: Invalid build strategy value ${c} used.`);return{axis:s,pos:a}}function uo(n,t,e,i){let o=0;for(let c=t,s=t+e;c<s;c++)o+=n[c*6+i*2];return o/e}var bt=class{constructor(){this.boundingData=new Float32Array(6)}};function Un(n,t,e,i,o,c){let s=i,a=i+o-1,r=c.pos,p=c.axis*2;for(;;){for(;s<=a&&e[s*6+p]<r;)s++;for(;s<=a&&e[a*6+p]>=r;)a--;if(s<a){for(let l=0;l<3;l++){let f=t[s*3+l];t[s*3+l]=t[a*3+l],t[a*3+l]=f}for(let l=0;l<6;l++){let f=e[s*6+l];e[s*6+l]=e[a*6+l],e[a*6+l]=f}s++,a--}else return s}}function On(n,t,e,i,o,c){let s=i,a=i+o-1,r=c.pos,p=c.axis*2;for(;;){for(;s<=a&&e[s*6+p]<r;)s++;for(;s<=a&&e[a*6+p]>=r;)a--;if(s<a){let l=n[s];n[s]=n[a],n[a]=l;for(let f=0;f<6;f++){let u=e[s*6+f];e[s*6+f]=e[a*6+f],e[a*6+f]=u}s++,a--}else return s}}function L(n,t){return t[n+15]===65535}function z(n,t){return t[n+6]}function V(n,t){return t[n+14]}function k(n){return n+8}function O(n,t){return t[n+6]}function Tt(n,t){return t[n+7]}var kn,Ct,oe,Hn,fo=Math.pow(2,32);function se(n){return"count"in n?1:1+se(n.left)+se(n.right)}function qn(n,t,e){return kn=new Float32Array(e),Ct=new Uint32Array(e),oe=new Uint16Array(e),Hn=new Uint8Array(e),Ke(n,t)}function Ke(n,t){let e=n/4,i=n/2,o="count"in t,c=t.boundingData;for(let s=0;s<6;s++)kn[e+s]=c[s];if(o)if(t.buffer){let s=t.buffer;Hn.set(new Uint8Array(s),n);for(let a=n,r=n+s.byteLength;a<r;a+=32){let p=a/2;L(p,oe)||(Ct[a/4+6]+=e)}return n+s.byteLength}else{let s=t.offset,a=t.count;return Ct[e+6]=s,oe[i+14]=a,oe[i+15]=65535,n+32}else{let s=t.left,a=t.right,r=t.splitAxis,p;if(p=Ke(n+32,s),p/4>fo)throw new Error("MeshBVH: Cannot store child pointer greater than 32 bits.");return Ct[e+6]=p/4,p=Ke(p,a),Ct[e+7]=r,p}}function po(n,t){let e=(n.index?n.index.count:n.attributes.position.count)/3,i=e>2**16,o=i?4:2,c=t?new SharedArrayBuffer(e*o):new ArrayBuffer(e*o),s=i?new Uint32Array(c):new Uint16Array(c);for(let a=0,r=s.length;a<r;a++)s[a]=a;return s}function mo(n,t,e,i,o){let{maxDepth:c,verbose:s,maxLeafTris:a,strategy:r,onProgress:p,indirect:l}=o,f=n._indirectBuffer,u=n.geometry,d=u.index?u.index.array:null,b=l?On:Un,A=X(u),T=new Float32Array(6),g=!1,x=new bt;return ne(t,e,i,x.boundingData,T),y(x,e,i,T),x;function m(h){p&&p(h/A)}function y(h,w,v,I=null,S=0){if(!g&&S>=c&&(g=!0,s&&(console.warn(`MeshBVH: Max depth of ${c} reached when generating BVH. Consider increasing maxDepth.`),console.warn(u))),v<=a||S>=c)return m(w+v),h.offset=w,h.count=v,h;let _=Vn(h.boundingData,I,t,w,v,r);if(_.axis===-1)return m(w+v),h.offset=w,h.count=v,h;let M=b(f,d,t,w,v,_);if(M===w||M===w+v)m(w+v),h.offset=w,h.count=v;else{h.splitAxis=_.axis;let B=new bt,P=w,E=M-w;h.left=B,ne(t,P,E,B.boundingData,T),y(B,P,E,T,S+1);let D=new bt,C=M,Y=v-E;h.right=D,ne(t,C,Y,D.boundingData,T),y(D,C,Y,T,S+1)}return h}}function Wn(n,t){let e=n.geometry;t.indirect&&(n._indirectBuffer=po(e,t.useSharedArrayBuffer),Rn(e,t.range)&&!t.verbose&&console.warn('MeshBVH: Provided geometry contains groups or a range that do not fully span the vertex contents while using the "indirect" option. BVH may incorrectly report intersections on unrendered portions of the geometry.')),n._indirectBuffer||Cn(e,t);let i=t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,o=We(e,t.range),c=Ln(e,null,o[0].offset,o[0].count),s=t.indirect?o:Xe(e,t.range);n._roots=s.map(a=>{let r=mo(n,c,a.offset,a.count,t),p=se(r),l=new i(32*p);return qn(0,r,l),l})}import{Vector3 as rt,Matrix4 as jn,Line3 as Zn}from"three";import{Vector3 as ho}from"three";var G=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(t,e){let i=1/0,o=-1/0;for(let c=0,s=t.length;c<s;c++){let r=t[c][e];i=r<i?r:i,o=r>o?r:o}this.min=i,this.max=o}setFromPoints(t,e){let i=1/0,o=-1/0;for(let c=0,s=e.length;c<s;c++){let a=e[c],r=t.dot(a);i=r<i?r:i,o=r>o?r:o}this.min=i,this.max=o}isSeparated(t){return this.min>t.max||t.min>this.max}};G.prototype.setFromBox=(function(){let n=new ho;return function(e,i){let o=i.min,c=i.max,s=1/0,a=-1/0;for(let r=0;r<=1;r++)for(let p=0;p<=1;p++)for(let l=0;l<=1;l++){n.x=o.x*r+c.x*(1-r),n.y=o.y*p+c.y*(1-p),n.z=o.z*l+c.z*(1-l);let f=e.dot(n);s=Math.min(f,s),a=Math.max(f,a)}this.min=s,this.max=a}})();var dr=(function(){let n=new G;return function(e,i){let o=e.points,c=e.satAxes,s=e.satBounds,a=i.points,r=i.satAxes,p=i.satBounds;for(let l=0;l<3;l++){let f=s[l],u=c[l];if(n.setFromPoints(u,a),f.isSeparated(n))return!1}for(let l=0;l<3;l++){let f=p[l],u=r[l];if(n.setFromPoints(u,o),f.isSeparated(n))return!1}}})();import{Triangle as To,Vector3 as K,Vector2 as Gn,Line3 as At,Plane as Ao}from"three";import{Vector3 as ut,Vector2 as xo,Plane as yo,Line3 as go}from"three";var bo=(function(){let n=new ut,t=new ut,e=new ut;return function(o,c,s){let a=o.start,r=n,p=c.start,l=t;e.subVectors(a,p),n.subVectors(o.end,o.start),t.subVectors(c.end,c.start);let f=e.dot(l),u=l.dot(r),d=l.dot(l),b=e.dot(r),T=r.dot(r)*d-u*u,g,x;T!==0?g=(f*u-b*d)/T:g=0,x=(f+g*u)/d,s.x=g,s.y=x}})(),Rt=(function(){let n=new xo,t=new ut,e=new ut;return function(o,c,s,a){bo(o,c,n);let r=n.x,p=n.y;if(r>=0&&r<=1&&p>=0&&p<=1){o.at(r,s),c.at(p,a);return}else if(r>=0&&r<=1){p<0?c.at(0,a):c.at(1,a),o.closestPointToPoint(a,!0,s);return}else if(p>=0&&p<=1){r<0?o.at(0,s):o.at(1,s),c.closestPointToPoint(s,!0,a);return}else{let l;r<0?l=o.start:l=o.end;let f;p<0?f=c.start:f=c.end;let u=t,d=e;if(o.closestPointToPoint(f,!0,t),c.closestPointToPoint(l,!0,e),u.distanceToSquared(f)<=d.distanceToSquared(l)){s.copy(u),a.copy(f);return}else{s.copy(l),a.copy(d);return}}}})(),Xn=(function(){let n=new ut,t=new ut,e=new yo,i=new go;return function(c,s){let{radius:a,center:r}=c,{a:p,b:l,c:f}=s;if(i.start=p,i.end=l,i.closestPointToPoint(r,!0,n).distanceTo(r)<=a||(i.start=p,i.end=f,i.closestPointToPoint(r,!0,n).distanceTo(r)<=a)||(i.start=l,i.end=f,i.closestPointToPoint(r,!0,n).distanceTo(r)<=a))return!0;let A=s.getPlane(e);if(Math.abs(A.distanceToPoint(r))<=a){let g=A.projectPoint(r,t);if(s.containsPoint(g))return!0}return!1}})();var wo=["x","y","z"],tt=1e-15,Yn=tt*tt;function j(n){return Math.abs(n)<tt}var H=class extends To{constructor(...t){super(...t),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new K),this.satBounds=new Array(4).fill().map(()=>new G),this.points=[this.a,this.b,this.c],this.plane=new Ao,this.isDegenerateIntoSegment=!1,this.isDegenerateIntoPoint=!1,this.degenerateSegment=new At,this.needsUpdate=!0}intersectsSphere(t){return Xn(t,this)}update(){let t=this.a,e=this.b,i=this.c,o=this.points,c=this.satAxes,s=this.satBounds,a=c[0],r=s[0];this.getNormal(a),r.setFromPoints(a,o);let p=c[1],l=s[1];p.subVectors(t,e),l.setFromPoints(p,o);let f=c[2],u=s[2];f.subVectors(e,i),u.setFromPoints(f,o);let d=c[3],b=s[3];d.subVectors(i,t),b.setFromPoints(d,o);let A=p.length(),T=f.length(),g=d.length();this.isDegenerateIntoPoint=!1,this.isDegenerateIntoSegment=!1,A<tt?T<tt||g<tt?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(t),this.degenerateSegment.end.copy(i)):T<tt?g<tt?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(e),this.degenerateSegment.end.copy(t)):g<tt&&(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(i),this.degenerateSegment.end.copy(e)),this.plane.setFromNormalAndCoplanarPoint(a,t),this.needsUpdate=!1}};H.prototype.closestPointToSegment=(function(){let n=new K,t=new K,e=new At;return function(o,c=null,s=null){let{start:a,end:r}=o,p=this.points,l,f=1/0;for(let u=0;u<3;u++){let d=(u+1)%3;e.start.copy(p[u]),e.end.copy(p[d]),Rt(e,o,n,t),l=n.distanceToSquared(t),l<f&&(f=l,c&&c.copy(n),s&&s.copy(t))}return this.closestPointToPoint(a,n),l=a.distanceToSquared(n),l<f&&(f=l,c&&c.copy(n),s&&s.copy(a)),this.closestPointToPoint(r,n),l=r.distanceToSquared(n),l<f&&(f=l,c&&c.copy(n),s&&s.copy(r)),Math.sqrt(f)}})();H.prototype.intersectsTriangle=(function(){let n=new H,t=new G,e=new G,i=new K,o=new K,c=new K,s=new K,a=new At,r=new At,p=new K,l=new Gn,f=new Gn;function u(m,y,h,w){let v=i;!m.isDegenerateIntoPoint&&!m.isDegenerateIntoSegment?v.copy(m.plane.normal):v.copy(y.plane.normal);let I=m.satBounds,S=m.satAxes;for(let B=1;B<4;B++){let P=I[B],E=S[B];if(t.setFromPoints(E,y.points),P.isSeparated(t)||(s.copy(v).cross(E),t.setFromPoints(s,m.points),e.setFromPoints(s,y.points),t.isSeparated(e)))return!1}let _=y.satBounds,M=y.satAxes;for(let B=1;B<4;B++){let P=_[B],E=M[B];if(t.setFromPoints(E,m.points),P.isSeparated(t)||(s.crossVectors(v,E),t.setFromPoints(s,m.points),e.setFromPoints(s,y.points),t.isSeparated(e)))return!1}return h&&(w||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),h.start.set(0,0,0),h.end.set(0,0,0)),!0}function d(m,y,h,w,v,I,S,_,M,B,P){let E=S/(S-_);B.x=w+(v-w)*E,P.start.subVectors(y,m).multiplyScalar(E).add(m),E=S/(S-M),B.y=w+(I-w)*E,P.end.subVectors(h,m).multiplyScalar(E).add(m)}function b(m,y,h,w,v,I,S,_,M,B,P){if(v>0)d(m.c,m.a,m.b,w,y,h,M,S,_,B,P);else if(I>0)d(m.b,m.a,m.c,h,y,w,_,S,M,B,P);else if(_*M>0||S!=0)d(m.a,m.b,m.c,y,h,w,S,_,M,B,P);else if(_!=0)d(m.b,m.a,m.c,h,y,w,_,S,M,B,P);else if(M!=0)d(m.c,m.a,m.b,w,y,h,M,S,_,B,P);else return!0;return!1}function A(m,y,h,w){let v=y.degenerateSegment,I=m.plane.distanceToPoint(v.start),S=m.plane.distanceToPoint(v.end);return j(I)?j(S)?u(m,y,h,w):(h&&(h.start.copy(v.start),h.end.copy(v.start)),m.containsPoint(v.start)):j(S)?(h&&(h.start.copy(v.end),h.end.copy(v.end)),m.containsPoint(v.end)):m.plane.intersectLine(v,i)!=null?(h&&(h.start.copy(i),h.end.copy(i)),m.containsPoint(i)):!1}function T(m,y,h){let w=y.a;return j(m.plane.distanceToPoint(w))&&m.containsPoint(w)?(h&&(h.start.copy(w),h.end.copy(w)),!0):!1}function g(m,y,h){let w=m.degenerateSegment,v=y.a;return w.closestPointToPoint(v,!0,i),v.distanceToSquared(i)<Yn?(h&&(h.start.copy(v),h.end.copy(v)),!0):!1}function x(m,y,h,w){if(m.isDegenerateIntoSegment)if(y.isDegenerateIntoSegment){let v=m.degenerateSegment,I=y.degenerateSegment,S=o,_=c;v.delta(S),I.delta(_);let M=i.subVectors(I.start,v.start),B=S.x*_.y-S.y*_.x;if(j(B))return!1;let P=(M.x*_.y-M.y*_.x)/B,E=-(S.x*M.y-S.y*M.x)/B;if(P<0||P>1||E<0||E>1)return!1;let D=v.start.z+S.z*P,C=I.start.z+_.z*E;return j(D-C)?(h&&(h.start.copy(v.start).addScaledVector(S,P),h.end.copy(v.start).addScaledVector(S,P)),!0):!1}else return y.isDegenerateIntoPoint?g(m,y,h):A(y,m,h,w);else{if(m.isDegenerateIntoPoint)return y.isDegenerateIntoPoint?y.a.distanceToSquared(m.a)<Yn?(h&&(h.start.copy(m.a),h.end.copy(m.a)),!0):!1:y.isDegenerateIntoSegment?g(y,m,h):T(y,m,h);if(y.isDegenerateIntoPoint)return T(m,y,h);if(y.isDegenerateIntoSegment)return A(m,y,h,w)}}return function(y,h=null,w=!1){this.needsUpdate&&this.update(),y.isExtendedTriangle?y.needsUpdate&&y.update():(n.copy(y),n.update(),y=n);let v=x(this,y,h,w);if(v!==void 0)return v;let I=this.plane,S=y.plane,_=S.distanceToPoint(this.a),M=S.distanceToPoint(this.b),B=S.distanceToPoint(this.c);j(_)&&(_=0),j(M)&&(M=0),j(B)&&(B=0);let P=_*M,E=_*B;if(P>0&&E>0)return!1;let D=I.distanceToPoint(y.a),C=I.distanceToPoint(y.b),Y=I.distanceToPoint(y.c);j(D)&&(D=0),j(C)&&(C=0),j(Y)&&(Y=0);let nt=D*C,it=D*Y;if(nt>0&&it>0)return!1;o.copy(I.normal),c.copy(S.normal);let ze=o.cross(c),Ve=0,Ue=Math.abs(ze.x),En=Math.abs(ze.y);En>Ue&&(Ue=En,Ve=1),Math.abs(ze.z)>Ue&&(Ve=2);let yt=wo[Ve],Ji=this.a[yt],Qi=this.b[yt],to=this.c[yt],eo=y.a[yt],no=y.b[yt],io=y.c[yt];if(b(this,Ji,Qi,to,P,E,_,M,B,l,a))return u(this,y,h,w);if(b(y,eo,no,io,nt,it,D,C,Y,f,r))return u(this,y,h,w);if(l.y<l.x){let Oe=l.y;l.y=l.x,l.x=Oe,p.copy(a.start),a.start.copy(a.end),a.end.copy(p)}if(f.y<f.x){let Oe=f.y;f.y=f.x,f.x=Oe,p.copy(r.start),r.start.copy(r.end),r.end.copy(p)}return l.y<f.x||f.y<l.x?!1:(h&&(f.x>l.x?h.start.copy(r.start):h.start.copy(a.start),f.y<l.y?h.end.copy(r.end):h.end.copy(a.end)),!0)}})();H.prototype.distanceToPoint=(function(){let n=new K;return function(e){return this.closestPointToPoint(e,n),e.distanceTo(n)}})();H.prototype.distanceToTriangle=(function(){let n=new K,t=new K,e=["a","b","c"],i=new At,o=new At;return function(s,a=null,r=null){let p=a||r?i:null;if(this.intersectsTriangle(s,p))return(a||r)&&(a&&p.getCenter(a),r&&p.getCenter(r)),0;let l=1/0;for(let f=0;f<3;f++){let u,d=e[f],b=s[d];this.closestPointToPoint(b,n),u=b.distanceToSquared(n),u<l&&(l=u,a&&a.copy(n),r&&r.copy(b));let A=this[d];s.closestPointToPoint(A,n),u=A.distanceToSquared(n),u<l&&(l=u,a&&a.copy(A),r&&r.copy(n))}for(let f=0;f<3;f++){let u=e[f],d=e[(f+1)%3];i.set(this[u],this[d]);for(let b=0;b<3;b++){let A=e[b],T=e[(b+1)%3];o.set(s[A],s[T]),Rt(i,o,n,t);let g=n.distanceToSquared(t);g<l&&(l=g,a&&a.copy(n),r&&r.copy(t))}}return Math.sqrt(l)}})();var U=class{constructor(t,e,i){this.isOrientedBox=!0,this.min=new rt,this.max=new rt,this.matrix=new jn,this.invMatrix=new jn,this.points=new Array(8).fill().map(()=>new rt),this.satAxes=new Array(3).fill().map(()=>new rt),this.satBounds=new Array(3).fill().map(()=>new G),this.alignedSatBounds=new Array(3).fill().map(()=>new G),this.needsUpdate=!1,t&&this.min.copy(t),e&&this.max.copy(e),i&&this.matrix.copy(i)}set(t,e,i){this.min.copy(t),this.max.copy(e),this.matrix.copy(i),this.needsUpdate=!0}copy(t){this.min.copy(t.min),this.max.copy(t.max),this.matrix.copy(t.matrix),this.needsUpdate=!0}};U.prototype.update=(function(){return function(){let t=this.matrix,e=this.min,i=this.max,o=this.points;for(let p=0;p<=1;p++)for(let l=0;l<=1;l++)for(let f=0;f<=1;f++){let u=1*p|2*l|4*f,d=o[u];d.x=p?i.x:e.x,d.y=l?i.y:e.y,d.z=f?i.z:e.z,d.applyMatrix4(t)}let c=this.satBounds,s=this.satAxes,a=o[0];for(let p=0;p<3;p++){let l=s[p],f=c[p],u=1<<p,d=o[u];l.subVectors(a,d),f.setFromPoints(l,o)}let r=this.alignedSatBounds;r[0].setFromPointsField(o,"x"),r[1].setFromPointsField(o,"y"),r[2].setFromPointsField(o,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();U.prototype.intersectsBox=(function(){let n=new G;return function(e){this.needsUpdate&&this.update();let i=e.min,o=e.max,c=this.satBounds,s=this.satAxes,a=this.alignedSatBounds;if(n.min=i.x,n.max=o.x,a[0].isSeparated(n)||(n.min=i.y,n.max=o.y,a[1].isSeparated(n))||(n.min=i.z,n.max=o.z,a[2].isSeparated(n)))return!1;for(let r=0;r<3;r++){let p=s[r],l=c[r];if(n.setFromBox(p,e),l.isSeparated(n))return!1}return!0}})();U.prototype.intersectsTriangle=(function(){let n=new H,t=new Array(3),e=new G,i=new G,o=new rt;return function(s){this.needsUpdate&&this.update(),s.isExtendedTriangle?s.needsUpdate&&s.update():(n.copy(s),n.update(),s=n);let a=this.satBounds,r=this.satAxes;t[0]=s.a,t[1]=s.b,t[2]=s.c;for(let u=0;u<3;u++){let d=a[u],b=r[u];if(e.setFromPoints(b,t),d.isSeparated(e))return!1}let p=s.satBounds,l=s.satAxes,f=this.points;for(let u=0;u<3;u++){let d=p[u],b=l[u];if(e.setFromPoints(b,f),d.isSeparated(e))return!1}for(let u=0;u<3;u++){let d=r[u];for(let b=0;b<4;b++){let A=l[b];if(o.crossVectors(d,A),e.setFromPoints(o,t),i.setFromPoints(o,f),e.isSeparated(i))return!1}}return!0}})();U.prototype.closestPointToPoint=(function(){return function(t,e){return this.needsUpdate&&this.update(),e.copy(t).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),e}})();U.prototype.distanceToPoint=(function(){let n=new rt;return function(e){return this.closestPointToPoint(e,n),e.distanceTo(n)}})();U.prototype.distanceToBox=(function(){let n=["x","y","z"],t=new Array(12).fill().map(()=>new Zn),e=new Array(12).fill().map(()=>new Zn),i=new rt,o=new rt;return function(s,a=0,r=null,p=null){if(this.needsUpdate&&this.update(),this.intersectsBox(s))return(r||p)&&(s.getCenter(o),this.closestPointToPoint(o,i),s.closestPointToPoint(i,o),r&&r.copy(i),p&&p.copy(o)),0;let l=a*a,f=s.min,u=s.max,d=this.points,b=1/0;for(let T=0;T<8;T++){let g=d[T];o.copy(g).clamp(f,u);let x=g.distanceToSquared(o);if(x<b&&(b=x,r&&r.copy(g),p&&p.copy(o),x<l))return Math.sqrt(x)}let A=0;for(let T=0;T<3;T++)for(let g=0;g<=1;g++)for(let x=0;x<=1;x++){let m=(T+1)%3,y=(T+2)%3,h=g<<m|x<<y,w=1<<T|g<<m|x<<y,v=d[h],I=d[w];t[A].set(v,I);let _=n[T],M=n[m],B=n[y],P=e[A],E=P.start,D=P.end;E[_]=f[_],E[M]=g?f[M]:u[M],E[B]=x?f[B]:u[M],D[_]=u[_],D[M]=g?f[M]:u[M],D[B]=x?f[B]:u[M],A++}for(let T=0;T<=1;T++)for(let g=0;g<=1;g++)for(let x=0;x<=1;x++){o.x=T?u.x:f.x,o.y=g?u.y:f.y,o.z=x?u.z:f.z,this.closestPointToPoint(o,i);let m=o.distanceToSquared(i);if(m<b&&(b=m,r&&r.copy(i),p&&p.copy(o),m<l))return Math.sqrt(m)}for(let T=0;T<12;T++){let g=t[T];for(let x=0;x<12;x++){let m=e[x];Rt(g,m,i,o);let y=i.distanceToSquared(o);if(y<b&&(b=y,r&&r.copy(i),p&&p.copy(o),y<l))return Math.sqrt(y)}}return Math.sqrt(b)}})();var ct=class{constructor(t){this._getNewPrimitive=t,this._primitives=[]}getPrimitive(){let t=this._primitives;return t.length===0?this._getNewPrimitive():t.pop()}releasePrimitive(t){this._primitives.push(t)}};var $e=class extends ct{constructor(){super(()=>new H)}},W=new $e;import{Box3 as vo}from"three";var Je=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let t=[],e=null;this.setBuffer=i=>{e&&t.push(e),e=i,this.float32Array=new Float32Array(i),this.uint16Array=new Uint16Array(i),this.uint32Array=new Uint32Array(i)},this.clearBuffer=()=>{e=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,t.length!==0&&this.setBuffer(t.pop())}}},N=new Je;var at,vt,wt=[],ce=new ct(()=>new vo);function Kn(n,t,e,i,o,c){at=ce.getPrimitive(),vt=ce.getPrimitive(),wt.push(at,vt),N.setBuffer(n._roots[t]);let s=Qe(0,n.geometry,e,i,o,c);N.clearBuffer(),ce.releasePrimitive(at),ce.releasePrimitive(vt),wt.pop(),wt.pop();let a=wt.length;return a>0&&(vt=wt[a-1],at=wt[a-2]),s}function Qe(n,t,e,i,o=null,c=0,s=0){let{float32Array:a,uint16Array:r,uint32Array:p}=N,l=n*2;if(L(l,r)){let u=z(n,p),d=V(l,r);return F(n,a,at),i(u,d,!1,s,c+n,at)}else{let _=function(B){let{uint16Array:P,uint32Array:E}=N,D=B*2;for(;!L(D,P);)B=k(B),D=B*2;return z(B,E)},M=function(B){let{uint16Array:P,uint32Array:E}=N,D=B*2;for(;!L(D,P);)B=O(B,E),D=B*2;return z(B,E)+V(D,P)},u=k(n),d=O(n,p),b=u,A=d,T,g,x,m;if(o&&(x=at,m=vt,F(b,a,x),F(A,a,m),T=o(x),g=o(m),g<T)){b=d,A=u;let B=T;T=g,g=B,x=m}x||(x=at,F(b,a,x));let y=L(b*2,r),h=e(x,y,T,s+1,c+b),w;if(h===2){let B=_(b),E=M(b)-B;w=i(B,E,!0,s+1,c+b,x)}else w=h&&Qe(b,t,e,i,o,c,s+1);if(w)return!0;m=vt,F(A,a,m);let v=L(A*2,r),I=e(m,v,g,s+1,c+A),S;if(I===2){let B=_(A),E=M(A)-B;S=i(B,E,!0,s+1,c+A,m)}else S=I&&Qe(A,t,e,i,o,c,s+1);return!!S}}import{Vector3 as $n}from"three";var Lt=new $n,tn=new $n;function Jn(n,t,e={},i=0,o=1/0){let c=i*i,s=o*o,a=1/0,r=null;if(n.shapecast({boundsTraverseOrder:l=>(Lt.copy(t).clamp(l.min,l.max),Lt.distanceToSquared(t)),intersectsBounds:(l,f,u)=>u<a&&u<s,intersectsTriangle:(l,f)=>{l.closestPointToPoint(t,Lt);let u=t.distanceToSquared(Lt);return u<a&&(tn.copy(Lt),a=u,r=f),u<c}}),a===1/0)return null;let p=Math.sqrt(a);return e.point?e.point.copy(tn):e.point=tn.clone(),e.distance=p,e.faceIndex=r,e}import{Vector3 as J,Vector2 as Ut,Triangle as zt,DoubleSide as Bo,BackSide as So,REVISION as ni}from"three";var le=parseInt(ni)>=169,_o=parseInt(ni)<=161,ft=new J,pt=new J,dt=new J,ue=new Ut,fe=new Ut,pe=new Ut,Qn=new J,ti=new J,ei=new J,Vt=new J;function Io(n,t,e,i,o,c,s,a){let r;if(c===So?r=n.intersectTriangle(i,e,t,!0,o):r=n.intersectTriangle(t,e,i,c!==Bo,o),r===null)return null;let p=n.origin.distanceTo(o);return p<s||p>a?null:{distance:p,point:o.clone()}}function Po(n,t,e,i,o,c,s,a,r,p,l){ft.fromBufferAttribute(t,c),pt.fromBufferAttribute(t,s),dt.fromBufferAttribute(t,a);let f=Io(n,ft,pt,dt,Vt,r,p,l);if(f){if(i){ue.fromBufferAttribute(i,c),fe.fromBufferAttribute(i,s),pe.fromBufferAttribute(i,a),f.uv=new Ut;let d=zt.getInterpolation(Vt,ft,pt,dt,ue,fe,pe,f.uv);le||(f.uv=d)}if(o){ue.fromBufferAttribute(o,c),fe.fromBufferAttribute(o,s),pe.fromBufferAttribute(o,a),f.uv1=new Ut;let d=zt.getInterpolation(Vt,ft,pt,dt,ue,fe,pe,f.uv1);le||(f.uv1=d),_o&&(f.uv2=f.uv1)}if(e){Qn.fromBufferAttribute(e,c),ti.fromBufferAttribute(e,s),ei.fromBufferAttribute(e,a),f.normal=new J;let d=zt.getInterpolation(Vt,ft,pt,dt,Qn,ti,ei,f.normal);f.normal.dot(n.direction)>0&&f.normal.multiplyScalar(-1),le||(f.normal=d)}let u={a:c,b:s,c:a,normal:new J,materialIndex:0};if(zt.getNormal(ft,pt,dt,u.normal),f.face=u,f.faceIndex=c,le){let d=new J;zt.getBarycoord(Vt,ft,pt,dt,d),f.barycoord=d}}return f}function Bt(n,t,e,i,o,c,s){let a=i*3,r=a+0,p=a+1,l=a+2,f=n.index;n.index&&(r=f.getX(r),p=f.getX(p),l=f.getX(l));let{position:u,normal:d,uv:b,uv1:A}=n.attributes,T=Po(e,u,d,b,A,r,p,l,t,c,s);return T?(T.faceIndex=i,o&&o.push(T),T):null}import{Vector2 as me,Vector3 as St,Triangle as de}from"three";function R(n,t,e,i){let o=n.a,c=n.b,s=n.c,a=t,r=t+1,p=t+2;e&&(a=e.getX(a),r=e.getX(r),p=e.getX(p)),o.x=i.getX(a),o.y=i.getY(a),o.z=i.getZ(a),c.x=i.getX(r),c.y=i.getY(r),c.z=i.getZ(r),s.x=i.getX(p),s.y=i.getY(p),s.z=i.getZ(p)}var Ot=new St,kt=new St,Ht=new St,ii=new me,oi=new me,si=new me;function Mo(n,t,e,i){let o=t.getIndex().array,c=t.getAttribute("position"),s=t.getAttribute("uv"),a=o[e*3],r=o[e*3+1],p=o[e*3+2];Ot.fromBufferAttribute(c,a),kt.fromBufferAttribute(c,r),Ht.fromBufferAttribute(c,p);let l=0,f=t.groups,u=e*3;for(let A=0,T=f.length;A<T;A++){let g=f[A],{start:x,count:m}=g;if(u>=x&&u<x+m){l=g.materialIndex;break}}let d=i&&i.barycoord?i.barycoord:new St;de.getBarycoord(n,Ot,kt,Ht,d);let b=null;return s&&(ii.fromBufferAttribute(s,a),oi.fromBufferAttribute(s,r),si.fromBufferAttribute(s,p),i&&i.uv?b=i.uv:b=new me,de.getInterpolation(n,Ot,kt,Ht,ii,oi,si,b)),i?(i.face||(i.face={}),i.face.a=a,i.face.b=r,i.face.c=p,i.face.materialIndex=l,i.face.normal||(i.face.normal=new St),de.getNormal(Ot,kt,Ht,i.face.normal),b&&(i.uv=b),i.barycoord=d,i):{face:{a,b:r,c:p,materialIndex:l,normal:de.getNormal(Ot,kt,Ht,new St)},uv:b,barycoord:d}}function ri(n,t,e,i,o,c,s,a){let{geometry:r,_indirectBuffer:p}=n;for(let l=i,f=i+o;l<f;l++)Bt(r,t,e,l,c,s,a)}function ci(n,t,e,i,o,c,s){let{geometry:a,_indirectBuffer:r}=n,p=1/0,l=null;for(let f=i,u=i+o;f<u;f++){let d;d=Bt(a,t,e,f,null,c,s),d&&d.distance<p&&(l=d,p=d.distance)}return l}function ai(n,t,e,i,o,c,s){let{geometry:a}=e,{index:r}=a,p=a.attributes.position;for(let l=n,f=t+n;l<f;l++){let u;if(u=l,R(s,u*3,r,p),s.needsUpdate=!0,i(s,u,o,c))return!0}return!1}function li(n,t=null){t&&Array.isArray(t)&&(t=new Set(t));let e=n.geometry,i=e.index?e.index.array:null,o=e.attributes.position,c,s,a,r,p=0,l=n._roots;for(let u=0,d=l.length;u<d;u++)c=l[u],s=new Uint32Array(c),a=new Uint16Array(c),r=new Float32Array(c),f(0,p),p+=c.byteLength;function f(u,d,b=!1){let A=u*2;if(a[A+15]===65535){let g=s[u+6],x=a[A+14],m=1/0,y=1/0,h=1/0,w=-1/0,v=-1/0,I=-1/0;for(let S=3*g,_=3*(g+x);S<_;S++){let M=i[S],B=o.getX(M),P=o.getY(M),E=o.getZ(M);B<m&&(m=B),B>w&&(w=B),P<y&&(y=P),P>v&&(v=P),E<h&&(h=E),E>I&&(I=E)}return r[u+0]!==m||r[u+1]!==y||r[u+2]!==h||r[u+3]!==w||r[u+4]!==v||r[u+5]!==I?(r[u+0]=m,r[u+1]=y,r[u+2]=h,r[u+3]=w,r[u+4]=v,r[u+5]=I,!0):!1}else{let g=u+8,x=s[u+6],m=g+d,y=x+d,h=b,w=!1,v=!1;t?h||(w=t.has(m),v=t.has(y),h=!w&&!v):(w=!0,v=!0);let I=h||w,S=h||v,_=!1;I&&(_=f(g,d,h));let M=!1;S&&(M=f(x,d,h));let B=_||M;if(B)for(let P=0;P<3;P++){let E=g+P,D=x+P,C=r[E],Y=r[E+3],nt=r[D],it=r[D+3];r[u+P]=C<nt?C:nt,r[u+P+3]=Y>it?Y:it}return B}}}function Z(n,t,e,i,o){let c,s,a,r,p,l,f=1/e.direction.x,u=1/e.direction.y,d=1/e.direction.z,b=e.origin.x,A=e.origin.y,T=e.origin.z,g=t[n],x=t[n+3],m=t[n+1],y=t[n+3+1],h=t[n+2],w=t[n+3+2];return f>=0?(c=(g-b)*f,s=(x-b)*f):(c=(x-b)*f,s=(g-b)*f),u>=0?(a=(m-A)*u,r=(y-A)*u):(a=(y-A)*u,r=(m-A)*u),c>r||a>s||((a>c||isNaN(c))&&(c=a),(r<s||isNaN(s))&&(s=r),d>=0?(p=(h-T)*d,l=(w-T)*d):(p=(w-T)*d,l=(h-T)*d),c>l||p>s)?!1:((p>c||c!==c)&&(c=p),(l<s||s!==s)&&(s=l),c<=o&&s>=i)}function ui(n,t,e,i,o,c,s,a){let{geometry:r,_indirectBuffer:p}=n;for(let l=i,f=i+o;l<f;l++){let u=p?p[l]:l;Bt(r,t,e,u,c,s,a)}}function fi(n,t,e,i,o,c,s){let{geometry:a,_indirectBuffer:r}=n,p=1/0,l=null;for(let f=i,u=i+o;f<u;f++){let d;d=Bt(a,t,e,r?r[f]:f,null,c,s),d&&d.distance<p&&(l=d,p=d.distance)}return l}function pi(n,t,e,i,o,c,s){let{geometry:a}=e,{index:r}=a,p=a.attributes.position;for(let l=n,f=t+n;l<f;l++){let u;if(u=e.resolveTriangleIndex(l),R(s,u*3,r,p),s.needsUpdate=!0,i(s,u,o,c))return!0}return!1}function di(n,t,e,i,o,c,s){N.setBuffer(n._roots[t]),en(0,n,e,i,o,c,s),N.clearBuffer()}function en(n,t,e,i,o,c,s){let{float32Array:a,uint16Array:r,uint32Array:p}=N,l=n*2;if(L(l,r)){let u=z(n,p),d=V(l,r);ri(t,e,i,u,d,o,c,s)}else{let u=k(n);Z(u,a,i,c,s)&&en(u,t,e,i,o,c,s);let d=O(n,p);Z(d,a,i,c,s)&&en(d,t,e,i,o,c,s)}}var Eo=["x","y","z"];function mi(n,t,e,i,o,c){N.setBuffer(n._roots[t]);let s=nn(0,n,e,i,o,c);return N.clearBuffer(),s}function nn(n,t,e,i,o,c){let{float32Array:s,uint16Array:a,uint32Array:r}=N,p=n*2;if(L(p,a)){let f=z(n,r),u=V(p,a);return ci(t,e,i,f,u,o,c)}else{let f=Tt(n,r),u=Eo[f],b=i.direction[u]>=0,A,T;b?(A=k(n),T=O(n,r)):(A=O(n,r),T=k(n));let x=Z(A,s,i,o,c)?nn(A,t,e,i,o,c):null;if(x){let h=x.point[u];if(b?h<=s[T+f]:h>=s[T+f+3])return x}let y=Z(T,s,i,o,c)?nn(T,t,e,i,o,c):null;return x&&y?x.distance<=y.distance?x:y:x||y||null}}import{Box3 as Do,Matrix4 as Fo}from"three";var he=new Do,_t=new H,It=new H,qt=new Fo,hi=new U,xe=new U;function xi(n,t,e,i){N.setBuffer(n._roots[t]);let o=on(0,n,e,i);return N.clearBuffer(),o}function on(n,t,e,i,o=null){let{float32Array:c,uint16Array:s,uint32Array:a}=N,r=n*2;if(o===null&&(e.boundingBox||e.computeBoundingBox(),hi.set(e.boundingBox.min,e.boundingBox.max,i),o=hi),L(r,s)){let l=t.geometry,f=l.index,u=l.attributes.position,d=e.index,b=e.attributes.position,A=z(n,a),T=V(r,s);if(qt.copy(i).invert(),e.boundsTree)return F(n,c,xe),xe.matrix.copy(qt),xe.needsUpdate=!0,e.boundsTree.shapecast({intersectsBounds:x=>xe.intersectsBox(x),intersectsTriangle:x=>{x.a.applyMatrix4(i),x.b.applyMatrix4(i),x.c.applyMatrix4(i),x.needsUpdate=!0;for(let m=A*3,y=(T+A)*3;m<y;m+=3)if(R(It,m,f,u),It.needsUpdate=!0,x.intersectsTriangle(It))return!0;return!1}});{let g=X(e);for(let x=A*3,m=(T+A)*3;x<m;x+=3){R(_t,x,f,u),_t.a.applyMatrix4(qt),_t.b.applyMatrix4(qt),_t.c.applyMatrix4(qt),_t.needsUpdate=!0;for(let y=0,h=g*3;y<h;y+=3)if(R(It,y,d,b),It.needsUpdate=!0,_t.intersectsTriangle(It))return!0}}}else{let l=n+8,f=a[n+6];return F(l,c,he),!!(o.intersectsBox(he)&&on(l,t,e,i,o)||(F(f,c,he),o.intersectsBox(he)&&on(f,t,e,i,o)))}}import{Matrix4 as No,Vector3 as ge}from"three";var ye=new No,sn=new U,Wt=new U,Co=new ge,Ro=new ge,Lo=new ge,zo=new ge;function yi(n,t,e,i={},o={},c=0,s=1/0){t.boundingBox||t.computeBoundingBox(),sn.set(t.boundingBox.min,t.boundingBox.max,e),sn.needsUpdate=!0;let a=n.geometry,r=a.attributes.position,p=a.index,l=t.attributes.position,f=t.index,u=W.getPrimitive(),d=W.getPrimitive(),b=Co,A=Ro,T=null,g=null;o&&(T=Lo,g=zo);let x=1/0,m=null,y=null;return ye.copy(e).invert(),Wt.matrix.copy(ye),n.shapecast({boundsTraverseOrder:h=>sn.distanceToBox(h),intersectsBounds:(h,w,v)=>v<x&&v<s?(w&&(Wt.min.copy(h.min),Wt.max.copy(h.max),Wt.needsUpdate=!0),!0):!1,intersectsRange:(h,w)=>{if(t.boundsTree)return t.boundsTree.shapecast({boundsTraverseOrder:I=>Wt.distanceToBox(I),intersectsBounds:(I,S,_)=>_<x&&_<s,intersectsRange:(I,S)=>{for(let _=I,M=I+S;_<M;_++){R(d,3*_,f,l),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let B=h,P=h+w;B<P;B++){R(u,3*B,p,r),u.needsUpdate=!0;let E=u.distanceToTriangle(d,b,T);if(E<x&&(A.copy(b),g&&g.copy(T),x=E,m=B,y=_),E<c)return!0}}}});{let v=X(t);for(let I=0,S=v;I<S;I++){R(d,3*I,f,l),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let _=h,M=h+w;_<M;_++){R(u,3*_,p,r),u.needsUpdate=!0;let B=u.distanceToTriangle(d,b,T);if(B<x&&(A.copy(b),g&&g.copy(T),x=B,m=_,y=I),B<c)return!0}}}}}),W.releasePrimitive(u),W.releasePrimitive(d),x===1/0?null:(i.point?i.point.copy(A):i.point=A.clone(),i.distance=x,i.faceIndex=m,o&&(o.point?o.point.copy(g):o.point=g.clone(),o.point.applyMatrix4(ye),A.applyMatrix4(ye),o.distance=A.sub(o.point).length(),o.faceIndex=y),i)}function gi(n,t=null){t&&Array.isArray(t)&&(t=new Set(t));let e=n.geometry,i=e.index?e.index.array:null,o=e.attributes.position,c,s,a,r,p=0,l=n._roots;for(let u=0,d=l.length;u<d;u++)c=l[u],s=new Uint32Array(c),a=new Uint16Array(c),r=new Float32Array(c),f(0,p),p+=c.byteLength;function f(u,d,b=!1){let A=u*2;if(a[A+15]===65535){let g=s[u+6],x=a[A+14],m=1/0,y=1/0,h=1/0,w=-1/0,v=-1/0,I=-1/0;for(let S=g,_=g+x;S<_;S++){let M=3*n.resolveTriangleIndex(S);for(let B=0;B<3;B++){let P=M+B;P=i?i[P]:P;let E=o.getX(P),D=o.getY(P),C=o.getZ(P);E<m&&(m=E),E>w&&(w=E),D<y&&(y=D),D>v&&(v=D),C<h&&(h=C),C>I&&(I=C)}}return r[u+0]!==m||r[u+1]!==y||r[u+2]!==h||r[u+3]!==w||r[u+4]!==v||r[u+5]!==I?(r[u+0]=m,r[u+1]=y,r[u+2]=h,r[u+3]=w,r[u+4]=v,r[u+5]=I,!0):!1}else{let g=u+8,x=s[u+6],m=g+d,y=x+d,h=b,w=!1,v=!1;t?h||(w=t.has(m),v=t.has(y),h=!w&&!v):(w=!0,v=!0);let I=h||w,S=h||v,_=!1;I&&(_=f(g,d,h));let M=!1;S&&(M=f(x,d,h));let B=_||M;if(B)for(let P=0;P<3;P++){let E=g+P,D=x+P,C=r[E],Y=r[E+3],nt=r[D],it=r[D+3];r[u+P]=C<nt?C:nt,r[u+P+3]=Y>it?Y:it}return B}}}function bi(n,t,e,i,o,c,s){N.setBuffer(n._roots[t]),rn(0,n,e,i,o,c,s),N.clearBuffer()}function rn(n,t,e,i,o,c,s){let{float32Array:a,uint16Array:r,uint32Array:p}=N,l=n*2;if(L(l,r)){let u=z(n,p),d=V(l,r);ui(t,e,i,u,d,o,c,s)}else{let u=k(n);Z(u,a,i,c,s)&&rn(u,t,e,i,o,c,s);let d=O(n,p);Z(d,a,i,c,s)&&rn(d,t,e,i,o,c,s)}}var Vo=["x","y","z"];function Ti(n,t,e,i,o,c){N.setBuffer(n._roots[t]);let s=cn(0,n,e,i,o,c);return N.clearBuffer(),s}function cn(n,t,e,i,o,c){let{float32Array:s,uint16Array:a,uint32Array:r}=N,p=n*2;if(L(p,a)){let f=z(n,r),u=V(p,a);return fi(t,e,i,f,u,o,c)}else{let f=Tt(n,r),u=Vo[f],b=i.direction[u]>=0,A,T;b?(A=k(n),T=O(n,r)):(A=O(n,r),T=k(n));let x=Z(A,s,i,o,c)?cn(A,t,e,i,o,c):null;if(x){let h=x.point[u];if(b?h<=s[T+f]:h>=s[T+f+3])return x}let y=Z(T,s,i,o,c)?cn(T,t,e,i,o,c):null;return x&&y?x.distance<=y.distance?x:y:x||y||null}}import{Box3 as Uo,Matrix4 as Oo}from"three";var be=new Uo,Pt=new H,Mt=new H,Xt=new Oo,Ai=new U,Te=new U;function wi(n,t,e,i){N.setBuffer(n._roots[t]);let o=an(0,n,e,i);return N.clearBuffer(),o}function an(n,t,e,i,o=null){let{float32Array:c,uint16Array:s,uint32Array:a}=N,r=n*2;if(o===null&&(e.boundingBox||e.computeBoundingBox(),Ai.set(e.boundingBox.min,e.boundingBox.max,i),o=Ai),L(r,s)){let l=t.geometry,f=l.index,u=l.attributes.position,d=e.index,b=e.attributes.position,A=z(n,a),T=V(r,s);if(Xt.copy(i).invert(),e.boundsTree)return F(n,c,Te),Te.matrix.copy(Xt),Te.needsUpdate=!0,e.boundsTree.shapecast({intersectsBounds:x=>Te.intersectsBox(x),intersectsTriangle:x=>{x.a.applyMatrix4(i),x.b.applyMatrix4(i),x.c.applyMatrix4(i),x.needsUpdate=!0;for(let m=A,y=T+A;m<y;m++)if(R(Mt,3*t.resolveTriangleIndex(m),f,u),Mt.needsUpdate=!0,x.intersectsTriangle(Mt))return!0;return!1}});{let g=X(e);for(let x=A,m=T+A;x<m;x++){let y=t.resolveTriangleIndex(x);R(Pt,3*y,f,u),Pt.a.applyMatrix4(Xt),Pt.b.applyMatrix4(Xt),Pt.c.applyMatrix4(Xt),Pt.needsUpdate=!0;for(let h=0,w=g*3;h<w;h+=3)if(R(Mt,h,d,b),Mt.needsUpdate=!0,Pt.intersectsTriangle(Mt))return!0}}}else{let l=n+8,f=a[n+6];return F(l,c,be),!!(o.intersectsBox(be)&&an(l,t,e,i,o)||(F(f,c,be),o.intersectsBox(be)&&an(f,t,e,i,o)))}}import{Matrix4 as ko,Vector3 as we}from"three";var Ae=new ko,ln=new U,Gt=new U,Ho=new we,qo=new we,Wo=new we,Xo=new we;function vi(n,t,e,i={},o={},c=0,s=1/0){t.boundingBox||t.computeBoundingBox(),ln.set(t.boundingBox.min,t.boundingBox.max,e),ln.needsUpdate=!0;let a=n.geometry,r=a.attributes.position,p=a.index,l=t.attributes.position,f=t.index,u=W.getPrimitive(),d=W.getPrimitive(),b=Ho,A=qo,T=null,g=null;o&&(T=Wo,g=Xo);let x=1/0,m=null,y=null;return Ae.copy(e).invert(),Gt.matrix.copy(Ae),n.shapecast({boundsTraverseOrder:h=>ln.distanceToBox(h),intersectsBounds:(h,w,v)=>v<x&&v<s?(w&&(Gt.min.copy(h.min),Gt.max.copy(h.max),Gt.needsUpdate=!0),!0):!1,intersectsRange:(h,w)=>{if(t.boundsTree){let v=t.boundsTree;return v.shapecast({boundsTraverseOrder:I=>Gt.distanceToBox(I),intersectsBounds:(I,S,_)=>_<x&&_<s,intersectsRange:(I,S)=>{for(let _=I,M=I+S;_<M;_++){let B=v.resolveTriangleIndex(_);R(d,3*B,f,l),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let P=h,E=h+w;P<E;P++){let D=n.resolveTriangleIndex(P);R(u,3*D,p,r),u.needsUpdate=!0;let C=u.distanceToTriangle(d,b,T);if(C<x&&(A.copy(b),g&&g.copy(T),x=C,m=P,y=_),C<c)return!0}}}})}else{let v=X(t);for(let I=0,S=v;I<S;I++){R(d,3*I,f,l),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let _=h,M=h+w;_<M;_++){let B=n.resolveTriangleIndex(_);R(u,3*B,p,r),u.needsUpdate=!0;let P=u.distanceToTriangle(d,b,T);if(P<x&&(A.copy(b),g&&g.copy(T),x=P,m=_,y=I),P<c)return!0}}}}}),W.releasePrimitive(u),W.releasePrimitive(d),x===1/0?null:(i.point?i.point.copy(A):i.point=A.clone(),i.distance=x,i.faceIndex=m,o&&(o.point?o.point.copy(g):o.point=g.clone(),o.point.applyMatrix4(Ae),A.applyMatrix4(Ae),o.distance=A.sub(o.point).length(),o.faceIndex=y),i)}function ve(){return typeof SharedArrayBuffer<"u"}import{Box3 as jt,Matrix4 as Go}from"three";var Yt=new N.constructor,Be=new N.constructor,lt=new ct(()=>new jt),Et=new jt,Dt=new jt,un=new jt,fn=new jt,pn=!1;function Bi(n,t,e,i){if(pn)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");pn=!0;let o=n._roots,c=t._roots,s,a=0,r=0,p=new Go().copy(e).invert();for(let l=0,f=o.length;l<f;l++){Yt.setBuffer(o[l]),r=0;let u=lt.getPrimitive();F(0,Yt.float32Array,u),u.applyMatrix4(p);for(let d=0,b=c.length;d<b&&(Be.setBuffer(c[d]),s=$(0,0,e,p,i,a,r,0,0,u),Be.clearBuffer(),r+=c[d].length,!s);d++);if(lt.releasePrimitive(u),Yt.clearBuffer(),a+=o[l].length,s)break}return pn=!1,s}function $(n,t,e,i,o,c=0,s=0,a=0,r=0,p=null,l=!1){let f,u;l?(f=Be,u=Yt):(f=Yt,u=Be);let d=f.float32Array,b=f.uint32Array,A=f.uint16Array,T=u.float32Array,g=u.uint32Array,x=u.uint16Array,m=n*2,y=t*2,h=L(m,A),w=L(y,x),v=!1;if(w&&h)l?v=o(z(t,g),V(t*2,x),z(n,b),V(n*2,A),r,s+t,a,c+n):v=o(z(n,b),V(n*2,A),z(t,g),V(t*2,x),a,c+n,r,s+t);else if(w){let I=lt.getPrimitive();F(t,T,I),I.applyMatrix4(e);let S=k(n),_=O(n,b);F(S,d,Et),F(_,d,Dt);let M=I.intersectsBox(Et),B=I.intersectsBox(Dt);v=M&&$(t,S,i,e,o,s,c,r,a+1,I,!l)||B&&$(t,_,i,e,o,s,c,r,a+1,I,!l),lt.releasePrimitive(I)}else{let I=k(t),S=O(t,g);F(I,T,un),F(S,T,fn);let _=p.intersectsBox(un),M=p.intersectsBox(fn);if(_&&M)v=$(n,I,e,i,o,c,s,a,r+1,p,l)||$(n,S,e,i,o,c,s,a,r+1,p,l);else if(_)if(h)v=$(n,I,e,i,o,c,s,a,r+1,p,l);else{let B=lt.getPrimitive();B.copy(un).applyMatrix4(e);let P=k(n),E=O(n,b);F(P,d,Et),F(E,d,Dt);let D=B.intersectsBox(Et),C=B.intersectsBox(Dt);v=D&&$(I,P,i,e,o,s,c,r,a+1,B,!l)||C&&$(I,E,i,e,o,s,c,r,a+1,B,!l),lt.releasePrimitive(B)}else if(M)if(h)v=$(n,S,e,i,o,c,s,a,r+1,p,l);else{let B=lt.getPrimitive();B.copy(fn).applyMatrix4(e);let P=k(n),E=O(n,b);F(P,d,Et),F(E,d,Dt);let D=B.intersectsBox(Et),C=B.intersectsBox(Dt);v=D&&$(S,P,i,e,o,s,c,r,a+1,B,!l)||C&&$(S,E,i,e,o,s,c,r,a+1,B,!l),lt.releasePrimitive(B)}}return v}var Se=new U,_i=new Ii,jo={strategy:0,maxDepth:40,maxLeafTris:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null},et=class n{static serialize(t,e={}){e={cloneBuffers:!0,...e};let i=t.geometry,o=t._roots,c=t._indirectBuffer,s=i.getIndex(),a;return e.cloneBuffers?a={roots:o.map(r=>r.slice()),index:s?s.array.slice():null,indirectBuffer:c?c.slice():null}:a={roots:o,index:s?s.array:null,indirectBuffer:c},a}static deserialize(t,e,i={}){i={setIndex:!0,indirect:!!t.indirectBuffer,...i};let{index:o,roots:c,indirectBuffer:s}=t,a=new n(e,{...i,[ee]:!0});if(a._roots=c,a._indirectBuffer=s||null,i.setIndex){let r=e.getIndex();if(r===null){let p=new Yo(t.index,1,!1);e.setIndex(p)}else r.array!==o&&(r.array.set(o),r.needsUpdate=!0)}return a}get indirect(){return!!this._indirectBuffer}constructor(t,e={}){if(t.isBufferGeometry){if(t.index&&t.index.isInterleavedBufferAttribute)throw new Error("MeshBVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("MeshBVH: Only BufferGeometries are supported.");if(e=Object.assign({...jo,[ee]:!1},e),e.useSharedArrayBuffer&&!ve())throw new Error("MeshBVH: SharedArrayBuffer is not available.");this.geometry=t,this._roots=null,this._indirectBuffer=null,e[ee]||(Wn(this,e),!t.boundingBox&&e.setBoundingBox&&(t.boundingBox=this.getBoundingBox(new Ii))),this.resolveTriangleIndex=e.indirect?i=>this._indirectBuffer[i]:i=>i}refit(t=null){return(this.indirect?gi:li)(this,t)}traverse(t,e=0){let i=this._roots[e],o=new Uint32Array(i),c=new Uint16Array(i);s(0);function s(a,r=0){let p=a*2,l=c[p+15]===65535;if(l){let f=o[a+6],u=c[p+14];t(r,l,new Float32Array(i,a*4,6),f,u)}else{let f=a+32/4,u=o[a+6],d=o[a+7];t(r,l,new Float32Array(i,a*4,6),d)||(s(f,r+1),s(u,r+1))}}}raycast(t,e=Si,i=0,o=1/0){let c=this._roots,s=this.geometry,a=[],r=e.isMaterial,p=Array.isArray(e),l=s.groups,f=r?e.side:e,u=this.indirect?bi:di;for(let d=0,b=c.length;d<b;d++){let A=p?e[l[d].materialIndex].side:f,T=a.length;if(u(this,d,A,t,a,i,o),p){let g=l[d].materialIndex;for(let x=T,m=a.length;x<m;x++)a[x].face.materialIndex=g}}return a}raycastFirst(t,e=Si,i=0,o=1/0){let c=this._roots,s=this.geometry,a=e.isMaterial,r=Array.isArray(e),p=null,l=s.groups,f=a?e.side:e,u=this.indirect?Ti:mi;for(let d=0,b=c.length;d<b;d++){let A=r?e[l[d].materialIndex].side:f,T=u(this,d,A,t,i,o);T!=null&&(p==null||T.distance<p.distance)&&(p=T,r&&(T.face.materialIndex=l[d].materialIndex))}return p}intersectsGeometry(t,e){let i=!1,o=this._roots,c=this.indirect?wi:xi;for(let s=0,a=o.length;s<a&&(i=c(this,s,t,e),!i);s++);return i}shapecast(t){let e=W.getPrimitive(),i=this.indirect?pi:ai,{boundsTraverseOrder:o,intersectsBounds:c,intersectsRange:s,intersectsTriangle:a}=t;if(s&&a){let f=s;s=(u,d,b,A,T)=>f(u,d,b,A,T)?!0:i(u,d,this,a,b,A,e)}else s||(a?s=(f,u,d,b)=>i(f,u,this,a,d,b,e):s=(f,u,d)=>d);let r=!1,p=0,l=this._roots;for(let f=0,u=l.length;f<u;f++){let d=l[f];if(r=Kn(this,f,c,s,o,p),r)break;p+=d.byteLength}return W.releasePrimitive(e),r}bvhcast(t,e,i){let{intersectsRanges:o,intersectsTriangles:c}=i,s=W.getPrimitive(),a=this.geometry.index,r=this.geometry.attributes.position,p=this.indirect?b=>{let A=this.resolveTriangleIndex(b);R(s,A*3,a,r)}:b=>{R(s,b*3,a,r)},l=W.getPrimitive(),f=t.geometry.index,u=t.geometry.attributes.position,d=t.indirect?b=>{let A=t.resolveTriangleIndex(b);R(l,A*3,f,u)}:b=>{R(l,b*3,f,u)};if(c){let b=(A,T,g,x,m,y,h,w)=>{for(let v=g,I=g+x;v<I;v++){d(v),l.a.applyMatrix4(e),l.b.applyMatrix4(e),l.c.applyMatrix4(e),l.needsUpdate=!0;for(let S=A,_=A+T;S<_;S++)if(p(S),s.needsUpdate=!0,c(s,l,S,v,m,y,h,w))return!0}return!1};if(o){let A=o;o=function(T,g,x,m,y,h,w,v){return A(T,g,x,m,y,h,w,v)?!0:b(T,g,x,m,y,h,w,v)}}else o=b}return Bi(this,t,e,o)}intersectsBox(t,e){return Se.set(t.min,t.max,e),Se.needsUpdate=!0,this.shapecast({intersectsBounds:i=>Se.intersectsBox(i),intersectsTriangle:i=>Se.intersectsTriangle(i)})}intersectsSphere(t){return this.shapecast({intersectsBounds:e=>t.intersectsBox(e),intersectsTriangle:e=>e.intersectsSphere(t)})}closestPointToGeometry(t,e,i={},o={},c=0,s=1/0){return(this.indirect?vi:yi)(this,t,e,i,o,c,s)}closestPointToPoint(t,e={},i=0,o=1/0){return Jn(this,t,e,i,o)}getBoundingBox(t){return t.makeEmpty(),this._roots.forEach(i=>{F(0,new Float32Array(i),_i),t.union(_i)}),t}};import{LineBasicMaterial as Zo,BufferAttribute as Pi,Box3 as Ko,Group as $o,MeshBasicMaterial as Jo,Object3D as Qo,BufferGeometry as ts,Mesh as es,Matrix4 as ns}from"three";var Mi=new Ko,Ei=new ns,dn=class extends Qo{get isMesh(){return!this.displayEdges}get isLineSegments(){return this.displayEdges}get isLine(){return this.displayEdges}getVertexPosition(...t){return es.prototype.getVertexPosition.call(this,...t)}constructor(t,e,i=10,o=0){super(),this.material=e,this.geometry=new ts,this.name="MeshBVHRootHelper",this.depth=i,this.displayParents=!1,this.bvh=t,this.displayEdges=!0,this._group=o}raycast(){}update(){let t=this.geometry,e=this.bvh,i=this._group;if(t.dispose(),this.visible=!1,e){let o=this.depth-1,c=this.displayParents,s=0;e.traverse((u,d)=>{if(u>=o||d)return s++,!0;c&&s++},i);let a=0,r=new Float32Array(24*s);e.traverse((u,d,b)=>{let A=u>=o||d;if(A||c){F(0,b,Mi);let{min:T,max:g}=Mi;for(let x=-1;x<=1;x+=2){let m=x<0?T.x:g.x;for(let y=-1;y<=1;y+=2){let h=y<0?T.y:g.y;for(let w=-1;w<=1;w+=2){let v=w<0?T.z:g.z;r[a+0]=m,r[a+1]=h,r[a+2]=v,a+=3}}}return A}},i);let p,l;this.displayEdges?l=new Uint8Array([0,4,1,5,2,6,3,7,0,2,1,3,4,6,5,7,0,1,2,3,4,5,6,7]):l=new Uint8Array([0,1,2,2,1,3,4,6,5,6,7,5,1,4,5,0,4,1,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7]),r.length>65535?p=new Uint32Array(l.length*s):p=new Uint16Array(l.length*s);let f=l.length;for(let u=0;u<s;u++){let d=u*8,b=u*f;for(let A=0;A<f;A++)p[b+A]=d+l[A]}t.setIndex(new Pi(p,1,!1)),t.setAttribute("position",new Pi(r,3,!1)),this.visible=!0}}},mn=class n extends $o{get color(){return this.edgeMaterial.color}get opacity(){return this.edgeMaterial.opacity}set opacity(t){this.edgeMaterial.opacity=t,this.meshMaterial.opacity=t}constructor(t=null,e=null,i=10){t instanceof et&&(i=e||10,e=t,t=null),typeof e=="number"&&(i=e,e=null),super(),this.name="MeshBVHHelper",this.depth=i,this.mesh=t,this.bvh=e,this.displayParents=!1,this.displayEdges=!0,this.objectIndex=0,this._roots=[];let o=new Zo({color:65416,transparent:!0,opacity:.3,depthWrite:!1}),c=new Jo({color:65416,transparent:!0,opacity:.3,depthWrite:!1});c.color=o.color,this.edgeMaterial=o,this.meshMaterial=c,this.update()}update(){let t=this.mesh,e=this.bvh||t.geometry.boundsTree||null;if(t&&t.isBatchedMesh&&t.boundsTrees&&!e){let o=t._drawInfo[this.objectIndex];o&&(e=t.boundsTrees[o.geometryIndex]||e)}let i=e?e._roots.length:0;for(;this._roots.length>i;){let o=this._roots.pop();o.geometry.dispose(),this.remove(o)}for(let o=0;o<i;o++){let{depth:c,edgeMaterial:s,meshMaterial:a,displayParents:r,displayEdges:p}=this;if(o>=this._roots.length){let f=new dn(e,s,c,o);this.add(f),this._roots.push(f)}let l=this._roots[o];l.bvh=e,l.depth=c,l.displayParents=r,l.displayEdges=p,l.material=p?s:a,l.update()}}updateMatrixWorld(...t){let e=this.mesh,i=this.parent;e!==null&&(e.updateWorldMatrix(!0,!1),i?this.matrix.copy(i.matrixWorld).invert().multiply(e.matrixWorld):this.matrix.copy(e.matrixWorld),(e.isInstancedMesh||e.isBatchedMesh)&&(e.getMatrixAt(this.objectIndex,Ei),this.matrix.multiply(Ei)),this.matrix.decompose(this.position,this.quaternion,this.scale)),super.updateMatrixWorld(...t)}copy(t){this.depth=t.depth,this.mesh=t.mesh,this.bvh=t.bvh,this.opacity=t.opacity,this.color.copy(t.color)}clone(){return new n(this.mesh,this.bvh,this.depth)}dispose(){this.edgeMaterial.dispose(),this.meshMaterial.dispose();let t=this.children;for(let e=0,i=t.length;e<i;e++)t[e].geometry.dispose()}};import{Box3 as hn,Vector3 as is}from"three";var Zt=new hn,Di=new hn,Ft=new is;function Fi(n){switch(typeof n){case"number":return 8;case"string":return n.length*2;case"boolean":return 4;default:return 0}}function os(n){return/(Uint|Int|Float)(8|16|32)Array/.test(n.constructor.name)}function ss(n,t){let e={nodeCount:0,leafNodeCount:0,depth:{min:1/0,max:-1/0},tris:{min:1/0,max:-1/0},splits:[0,0,0],surfaceAreaScore:0};return n.traverse((i,o,c,s,a)=>{let r=c[3]-c[0],p=c[4]-c[1],l=c[5]-c[2],f=2*(r*p+p*l+l*r);e.nodeCount++,o?(e.leafNodeCount++,e.depth.min=Math.min(i,e.depth.min),e.depth.max=Math.max(i,e.depth.max),e.tris.min=Math.min(a,e.tris.min),e.tris.max=Math.max(a,e.tris.max),e.surfaceAreaScore+=f*1.25*a):(e.splits[s]++,e.surfaceAreaScore+=f*1)},t),e.tris.min===1/0&&(e.tris.min=0,e.tris.max=0),e.depth.min===1/0&&(e.depth.min=0,e.depth.max=0),e}function rs(n){return n._roots.map((t,e)=>ss(n,e))}function cs(n){let t=new Set,e=[n],i=0;for(;e.length;){let o=e.pop();if(!t.has(o)){t.add(o);for(let c in o){if(!Object.hasOwn(o,c))continue;i+=Fi(c);let s=o[c];s&&(typeof s=="object"||typeof s=="function")?os(s)||ve()&&s instanceof SharedArrayBuffer||s instanceof ArrayBuffer?i+=s.byteLength:e.push(s):i+=Fi(s)}}}return i}function as(n){let t=n.geometry,e=[],i=t.index,o=t.getAttribute("position"),c=!0;return n.traverse((s,a,r,p,l)=>{let f={depth:s,isLeaf:a,boundingData:r,offset:p,count:l};e[s]=f,F(0,r,Zt);let u=e[s-1];if(a)for(let d=p,b=p+l;d<b;d++){let A=n.resolveTriangleIndex(d),T=3*A,g=3*A+1,x=3*A+2;i&&(T=i.getX(T),g=i.getX(g),x=i.getX(x));let m;Ft.fromBufferAttribute(o,T),m=Zt.containsPoint(Ft),Ft.fromBufferAttribute(o,g),m=m&&Zt.containsPoint(Ft),Ft.fromBufferAttribute(o,x),m=m&&Zt.containsPoint(Ft),console.assert(m,"Leaf bounds does not fully contain triangle."),c=c&&m}if(u){F(0,r,Di);let d=Di.containsBox(Zt);console.assert(d,"Parent bounds does not fully contain child."),c=c&&d}}),c}function ls(n){let t=[];return n.traverse((e,i,o,c,s)=>{let a={bounds:F(0,o,new hn)};i?(a.count=s,a.offset=c):(a.left=null,a.right=null),t[e]=a;let r=t[e-1];r&&(r.left===null?r.left=a:r.right=a)}),t[0]}import{Ray as us,Matrix4 as fs,Mesh as Li,Vector3 as zi,Sphere as ps,BatchedMesh as ds,REVISION as ms}from"three";function xn(n,t,e){return n===null?null:(n.point.applyMatrix4(t.matrixWorld),n.distance=n.point.distanceTo(e.ray.origin),n.object=t,n)}var hs=parseInt(ms)>=166,_e=new us,Ni=new zi,Ci=new fs,xs=Li.prototype.raycast,ys=ds.prototype.raycast,Ri=new zi,q=new Li,Ie=[];function za(n,t){this.isBatchedMesh?gs.call(this,n,t):bs.call(this,n,t)}function gs(n,t){if(this.boundsTrees){let e=this.boundsTrees,i=this._drawInfo||this._instanceInfo,o=this._drawRanges||this._geometryInfo,c=this.matrixWorld;q.material=this.material,q.geometry=this.geometry;let s=q.geometry.boundsTree,a=q.geometry.drawRange;q.geometry.boundingSphere===null&&(q.geometry.boundingSphere=new ps);for(let r=0,p=i.length;r<p;r++){if(!this.getVisibleAt(r))continue;let l=i[r].geometryIndex;if(q.geometry.boundsTree=e[l],this.getMatrixAt(r,q.matrixWorld).premultiply(c),!q.geometry.boundsTree){this.getBoundingBoxAt(l,q.geometry.boundingBox),this.getBoundingSphereAt(l,q.geometry.boundingSphere);let f=o[l];q.geometry.setDrawRange(f.start,f.count)}q.raycast(n,Ie);for(let f=0,u=Ie.length;f<u;f++){let d=Ie[f];d.object=this,d.batchId=r,t.push(d)}Ie.length=0}q.geometry.boundsTree=s,q.geometry.drawRange=a,q.material=null,q.geometry=null}else ys.call(this,n,t)}function bs(n,t){if(this.geometry.boundsTree){if(this.material===void 0)return;Ci.copy(this.matrixWorld).invert(),_e.copy(n.ray).applyMatrix4(Ci),Ri.setFromMatrixScale(this.matrixWorld),Ni.copy(_e.direction).multiply(Ri);let e=Ni.length(),i=n.near/e,o=n.far/e,c=this.geometry.boundsTree;if(n.firstHitOnly===!0){let s=xn(c.raycastFirst(_e,this.material,i,o),this,n);s&&t.push(s)}else{let s=c.raycast(_e,this.material,i,o);for(let a=0,r=s.length;a<r;a++){let p=xn(s[a],this,n);p&&t.push(p)}}}else xs.call(this,n,t)}function Va(n={}){return this.boundsTree=new et(this,n),this.boundsTree}function Ua(){this.boundsTree=null}function Oa(n=-1,t={}){if(!hs)throw new Error("BatchedMesh: Three r166+ is required to compute bounds trees.");t.indirect&&console.warn('"Indirect" is set to false because it is not supported for BatchedMesh.'),t={...t,indirect:!1,range:null};let e=this._drawRanges||this._geometryInfo,i=this._geometryCount;this.boundsTrees||(this.boundsTrees=new Array(i).fill(null));let o=this.boundsTrees;for(;o.length<i;)o.push(null);if(n<0){for(let c=0;c<i;c++)t.range=e[c],o[c]=new et(this.geometry,t);return o}else return n<e.length&&(t.range=e[n],o[n]=new et(this.geometry,t)),o[n]||null}function ka(n=-1){n<0?this.boundsTrees.fill(null):n<this.boundsTree.length&&(this.boundsTrees[n]=null)}import{DataTexture as qi,FloatType as Ms,UnsignedIntType as Es,RGBAFormat as Ds,RGIntegerFormat as Fs,NearestFilter as Ne,BufferAttribute as Ns}from"three";import{DataTexture as Ts,FloatType as Pe,IntType as Me,UnsignedIntType as Ee,ByteType as Vi,UnsignedByteType as Ui,ShortType as As,UnsignedShortType as ws,RedFormat as vs,RGFormat as Bs,RGBAFormat as yn,RedIntegerFormat as Ss,RGIntegerFormat as _s,RGBAIntegerFormat as gn,NearestFilter as Oi}from"three";function Is(n){switch(n){case 1:return"R";case 2:return"RG";case 3:return"RGBA";case 4:return"RGBA"}throw new Error}function Ps(n){switch(n){case 1:return vs;case 2:return Bs;case 3:return yn;case 4:return yn}}function ki(n){switch(n){case 1:return Ss;case 2:return _s;case 3:return gn;case 4:return gn}}var Kt=class extends Ts{constructor(){super(),this.minFilter=Oi,this.magFilter=Oi,this.generateMipmaps=!1,this.overrideItemSize=null,this._forcedType=null}updateFrom(t){let e=this.overrideItemSize,i=t.itemSize,o=t.count;if(e!==null){if(i*o%e!==0)throw new Error("VertexAttributeTexture: overrideItemSize must divide evenly into buffer length.");t.itemSize=e,t.count=o*i/e}let c=t.itemSize,s=t.count,a=t.normalized,r=t.array.constructor,p=r.BYTES_PER_ELEMENT,l=this._forcedType,f=c;if(l===null)switch(r){case Float32Array:l=Pe;break;case Uint8Array:case Uint16Array:case Uint32Array:l=Ee;break;case Int8Array:case Int16Array:case Int32Array:l=Me;break}let u,d,b,A,T=Is(c);switch(l){case Pe:b=1,d=Ps(c),a&&p===1?(A=r,T+="8",r===Uint8Array?u=Ui:(u=Vi,T+="_SNORM")):(A=Float32Array,T+="32F",u=Pe);break;case Me:T+=p*8+"I",b=a?Math.pow(2,r.BYTES_PER_ELEMENT*8-1):1,d=ki(c),p===1?(A=Int8Array,u=Vi):p===2?(A=Int16Array,u=As):(A=Int32Array,u=Me);break;case Ee:T+=p*8+"UI",b=a?Math.pow(2,r.BYTES_PER_ELEMENT*8-1):1,d=ki(c),p===1?(A=Uint8Array,u=Ui):p===2?(A=Uint16Array,u=ws):(A=Uint32Array,u=Ee);break}f===3&&(d===yn||d===gn)&&(f=4);let g=Math.ceil(Math.sqrt(s))||1,x=f*g*g,m=new A(x),y=t.normalized;t.normalized=!1;for(let h=0;h<s;h++){let w=f*h;m[w]=t.getX(h)/b,c>=2&&(m[w+1]=t.getY(h)/b),c>=3&&(m[w+2]=t.getZ(h)/b,f===4&&(m[w+3]=1)),c>=4&&(m[w+3]=t.getW(h)/b)}t.normalized=y,this.internalFormat=T,this.format=d,this.type=u,this.image.width=g,this.image.height=g,this.image.data=m,this.needsUpdate=!0,this.dispose(),t.itemSize=i,t.count=o}},De=class extends Kt{constructor(){super(),this._forcedType=Ee}},Hi=class extends Kt{constructor(){super(),this._forcedType=Me}},Fe=class extends Kt{constructor(){super(),this._forcedType=Pe}};var Wi=class{constructor(){this.index=new De,this.position=new Fe,this.bvhBounds=new qi,this.bvhContents=new qi,this._cachedIndexAttr=null,this.index.overrideItemSize=3}updateFrom(t){let{geometry:e}=t;if(Rs(t,this.bvhBounds,this.bvhContents),this.position.updateFrom(e.attributes.position),t.indirect){let i=t._indirectBuffer;if(this._cachedIndexAttr===null||this._cachedIndexAttr.count!==i.length)if(e.index)this._cachedIndexAttr=e.index.clone();else{let o=qe(He(e));this._cachedIndexAttr=new Ns(o,1,!1)}Cs(e,i,this._cachedIndexAttr),this.index.updateFrom(this._cachedIndexAttr)}else this.index.updateFrom(e.index)}dispose(){let{index:t,position:e,bvhBounds:i,bvhContents:o}=this;t&&t.dispose(),e&&e.dispose(),i&&i.dispose(),o&&o.dispose()}};function Cs(n,t,e){let i=e.array,o=n.index?n.index.array:null;for(let c=0,s=t.length;c<s;c++){let a=3*c,r=3*t[c];for(let p=0;p<3;p++)i[a+p]=o?o[r+p]:r+p}}function Rs(n,t,e){let i=n._roots;if(i.length!==1)throw new Error("MeshBVHUniformStruct: Multi-root BVHs not supported.");let o=i[0],c=new Uint16Array(o),s=new Uint32Array(o),a=new Float32Array(o),r=o.byteLength/32,p=2*Math.ceil(Math.sqrt(r/2)),l=new Float32Array(4*p*p),f=Math.ceil(Math.sqrt(r)),u=new Uint32Array(2*f*f);for(let d=0;d<r;d++){let b=d*32/4,A=b*2,T=b;for(let g=0;g<3;g++)l[8*d+0+g]=a[T+0+g],l[8*d+4+g]=a[T+3+g];if(L(A,c)){let g=V(A,c),x=z(b,s),m=4294901760|g;u[d*2+0]=m,u[d*2+1]=x}else{let g=4*O(b,s)/32,x=Tt(b,s);u[d*2+0]=x,u[d*2+1]=g}}t.image.data=l,t.image.width=p,t.image.height=p,t.format=Ds,t.type=Ms,t.internalFormat="RGBA32F",t.minFilter=Ne,t.magFilter=Ne,t.generateMipmaps=!1,t.needsUpdate=!0,t.dispose(),e.image.data=u,e.image.width=f,e.image.height=f,e.format=Fs,e.type=Es,e.internalFormat="RG32UI",e.minFilter=Ne,e.magFilter=Ne,e.generateMipmaps=!1,e.needsUpdate=!0,e.dispose()}import{BufferAttribute as wn,BufferGeometry as Le,Vector3 as Qt,Vector4 as vn,Matrix4 as Bn,Matrix3 as Ls}from"three";var mt=new Qt,ht=new Qt,xt=new Qt,Xi=new vn,Ce=new Qt,bn=new Qt,Gi=new vn,Yi=new vn,Re=new Bn,ji=new Bn;function $t(n,t){if(!n&&!t)return;let e=n.count===t.count,i=n.normalized===t.normalized,o=n.array.constructor===t.array.constructor,c=n.itemSize===t.itemSize;if(!e||!i||!o||!c)throw new Error}function Jt(n,t=null){let e=n.array.constructor,i=n.normalized,o=n.itemSize,c=t===null?n.count:t;return new wn(new e(o*c),o,i)}function $i(n,t,e=0){if(n.isInterleavedBufferAttribute){let i=n.itemSize;for(let o=0,c=n.count;o<c;o++){let s=o+e;t.setX(s,n.getX(o)),i>=2&&t.setY(s,n.getY(o)),i>=3&&t.setZ(s,n.getZ(o)),i>=4&&t.setW(s,n.getW(o))}}else{let i=t.array,o=i.constructor,c=i.BYTES_PER_ELEMENT*n.itemSize*e;new o(i.buffer,c,n.array.length).set(n.array)}}function zs(n,t,e){let i=n.elements,o=t.elements;for(let c=0,s=o.length;c<s;c++)i[c]+=o[c]*e}function Zi(n,t,e){let i=n.skeleton,o=n.geometry,c=i.bones,s=i.boneInverses;Gi.fromBufferAttribute(o.attributes.skinIndex,t),Yi.fromBufferAttribute(o.attributes.skinWeight,t),Re.elements.fill(0);for(let a=0;a<4;a++){let r=Yi.getComponent(a);if(r!==0){let p=Gi.getComponent(a);ji.multiplyMatrices(c[p].matrixWorld,s[p]),zs(Re,ji,r)}}return Re.multiply(n.bindMatrix).premultiply(n.bindMatrixInverse),e.transformDirection(Re),e}function Tn(n,t,e,i,o){Ce.set(0,0,0);for(let c=0,s=n.length;c<s;c++){let a=t[c],r=n[c];a!==0&&(bn.fromBufferAttribute(r,i),e?Ce.addScaledVector(bn,a):Ce.addScaledVector(bn.sub(o),a))}o.add(Ce)}function Vs(n,t={useGroups:!1,updateIndex:!1,skipAttributes:[]},e=new Le){let i=n[0].index!==null,{useGroups:o=!1,updateIndex:c=!1,skipAttributes:s=[]}=t,a=new Set(Object.keys(n[0].attributes)),r={},p=0;e.clearGroups();for(let l=0;l<n.length;++l){let f=n[l],u=0;if(i!==(f.index!==null))throw new Error("StaticGeometryGenerator: All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.");for(let d in f.attributes){if(!a.has(d))throw new Error('StaticGeometryGenerator: All geometries must have compatible attributes; make sure "'+d+'" attribute exists among all geometries, or in none of them.');r[d]===void 0&&(r[d]=[]),r[d].push(f.attributes[d]),u++}if(u!==a.size)throw new Error("StaticGeometryGenerator: Make sure all geometries have the same number of attributes.");if(o){let d;if(i)d=f.index.count;else if(f.attributes.position!==void 0)d=f.attributes.position.count;else throw new Error("StaticGeometryGenerator: The geometry must have either an index or a position attribute");e.addGroup(p,d,l),p+=d}}if(i){let l=!1;if(!e.index){let f=0;for(let u=0;u<n.length;++u)f+=n[u].index.count;e.setIndex(new wn(new Uint32Array(f),1,!1)),l=!0}if(c||l){let f=e.index,u=0,d=0;for(let b=0;b<n.length;++b){let A=n[b],T=A.index;if(s[b]!==!0)for(let g=0;g<T.count;++g)f.setX(u,T.getX(g)+d),u++;d+=A.attributes.position.count}}}for(let l in r){let f=r[l];if(!(l in e.attributes)){let b=0;for(let A in f)b+=f[A].count;e.setAttribute(l,Jt(r[l][0],b))}let u=e.attributes[l],d=0;for(let b=0,A=f.length;b<A;b++){let T=f[b];s[b]!==!0&&$i(T,u,d),d+=T.count}}return e}function Us(n,t){if(n===null||t===null)return n===t;if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function Os(n){let{index:t,attributes:e}=n;if(t)for(let i=0,o=t.count;i<o;i+=3){let c=t.getX(i),s=t.getX(i+2);t.setX(i,s),t.setX(i+2,c)}else for(let i in e){let o=e[i],c=o.itemSize;for(let s=0,a=o.count;s<a;s+=3)for(let r=0;r<c;r++){let p=o.getComponent(s,r),l=o.getComponent(s+2,r);o.setComponent(s,r,l),o.setComponent(s+2,r,p)}}return n}var An=class{constructor(t){this.matrixWorld=new Bn,this.geometryHash=null,this.boneMatrices=null,this.primitiveCount=-1,this.mesh=t,this.update()}update(){let t=this.mesh,e=t.geometry,i=t.skeleton,o=(e.index?e.index.count:e.attributes.position.count)/3;if(this.matrixWorld.copy(t.matrixWorld),this.geometryHash=e.attributes.position.version,this.primitiveCount=o,i){i.boneTexture||i.computeBoneTexture(),i.update();let c=i.boneMatrices;!this.boneMatrices||this.boneMatrices.length!==c.length?this.boneMatrices=c.slice():this.boneMatrices.set(c)}else this.boneMatrices=null}didChange(){let t=this.mesh,e=t.geometry,i=(e.index?e.index.count:e.attributes.position.count)/3;return!(this.matrixWorld.equals(t.matrixWorld)&&this.geometryHash===e.attributes.position.version&&Us(t.skeleton&&t.skeleton.boneMatrices||null,this.boneMatrices)&&this.primitiveCount===i)}},Ki=class{constructor(t){Array.isArray(t)||(t=[t]);let e=[];t.forEach(i=>{i.traverseVisible(o=>{o.isMesh&&e.push(o)})}),this.meshes=e,this.useGroups=!0,this.applyWorldTransforms=!0,this.attributes=["position","normal","color","tangent","uv","uv2"],this._intermediateGeometry=new Array(e.length).fill().map(()=>new Le),this._diffMap=new WeakMap}getMaterials(){let t=[];return this.meshes.forEach(e=>{Array.isArray(e.material)?t.push(...e.material):t.push(e.material)}),t}generate(t=new Le){let e=[],{meshes:i,useGroups:o,_intermediateGeometry:c,_diffMap:s}=this;for(let a=0,r=i.length;a<r;a++){let p=i[a],l=c[a],f=s.get(p);!f||f.didChange(p)?(this._convertToStaticGeometry(p,l),e.push(!1),f?f.update():s.set(p,new An(p))):e.push(!0)}if(c.length===0){t.setIndex(null);let a=t.attributes;for(let r in a)t.deleteAttribute(r);for(let r in this.attributes)t.setAttribute(this.attributes[r],new wn(new Float32Array(0),4,!1))}else Vs(c,{useGroups:o,skipAttributes:e},t);for(let a in t.attributes)t.attributes[a].needsUpdate=!0;return t}_convertToStaticGeometry(t,e=new Le){let i=t.geometry,o=this.applyWorldTransforms,c=this.attributes.includes("normal"),s=this.attributes.includes("tangent"),a=i.attributes,r=e.attributes;!e.index&&i.index&&(e.index=i.index.clone()),r.position||e.setAttribute("position",Jt(a.position)),c&&!r.normal&&a.normal&&e.setAttribute("normal",Jt(a.normal)),s&&!r.tangent&&a.tangent&&e.setAttribute("tangent",Jt(a.tangent)),$t(i.index,e.index),$t(a.position,r.position),c&&$t(a.normal,r.normal),s&&$t(a.tangent,r.tangent);let p=a.position,l=c?a.normal:null,f=s?a.tangent:null,u=i.morphAttributes.position,d=i.morphAttributes.normal,b=i.morphAttributes.tangent,A=i.morphTargetsRelative,T=t.morphTargetInfluences,g=new Ls;g.getNormalMatrix(t.matrixWorld),i.index&&e.index.array.set(i.index.array);for(let x=0,m=a.position.count;x<m;x++)mt.fromBufferAttribute(p,x),l&&ht.fromBufferAttribute(l,x),f&&(Xi.fromBufferAttribute(f,x),xt.fromBufferAttribute(f,x)),T&&(u&&Tn(u,T,A,x,mt),d&&Tn(d,T,A,x,ht),b&&Tn(b,T,A,x,xt)),t.isSkinnedMesh&&(t.applyBoneTransform(x,mt),l&&Zi(t,x,ht),f&&Zi(t,x,xt)),o&&mt.applyMatrix4(t.matrixWorld),r.position.setXYZ(x,mt.x,mt.y,mt.z),l&&(o&&ht.applyNormalMatrix(g),r.normal.setXYZ(x,ht.x,ht.y,ht.z)),f&&(o&&xt.transformDirection(t.matrixWorld),r.tangent.setXYZW(x,xt.x,xt.y,xt.z,Xi.w));for(let x in this.attributes){let m=this.attributes[x];m==="position"||m==="tangent"||m==="normal"||!(m in a)||(r[m]||e.setAttribute(m,Jt(a[m])),$t(a[m],r[m]),$i(a[m],r[m]))}return t.matrixWorld.determinant()<0&&Os(e),e}};var Mn={};so(Mn,{bvh_distance_functions:()=>_n,bvh_ray_functions:()=>In,bvh_struct_definitions:()=>Pn,common_functions:()=>Sn});var Sn=`

// A stack of uint32 indices can can store the indices for
// a perfectly balanced tree with a depth up to 31. Lower stack
// depth gets higher performance.
//
// However not all trees are balanced. Best value to set this to
// is the trees max depth.
#ifndef BVH_STACK_DEPTH
#define BVH_STACK_DEPTH 60
#endif

#ifndef INFINITY
#define INFINITY 1e20
#endif

// Utilities
uvec4 uTexelFetch1D( usampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

ivec4 iTexelFetch1D( isampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 texelFetch1D( sampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 textureSampleBarycoord( sampler2D tex, vec3 barycoord, uvec3 faceIndices ) {

	return
		barycoord.x * texelFetch1D( tex, faceIndices.x ) +
		barycoord.y * texelFetch1D( tex, faceIndices.y ) +
		barycoord.z * texelFetch1D( tex, faceIndices.z );

}

void ndcToCameraRay(
	vec2 coord, mat4 cameraWorld, mat4 invProjectionMatrix,
	out vec3 rayOrigin, out vec3 rayDirection
) {

	// get camera look direction and near plane for camera clipping
	vec4 lookDirection = cameraWorld * vec4( 0.0, 0.0, - 1.0, 0.0 );
	vec4 nearVector = invProjectionMatrix * vec4( 0.0, 0.0, - 1.0, 1.0 );
	float near = abs( nearVector.z / nearVector.w );

	// get the camera direction and position from camera matrices
	vec4 origin = cameraWorld * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec4 direction = invProjectionMatrix * vec4( coord, 0.5, 1.0 );
	direction /= direction.w;
	direction = cameraWorld * direction - origin;

	// slide the origin along the ray until it sits at the near clip plane position
	origin.xyz += direction.xyz * near / dot( direction, lookDirection );

	rayOrigin = origin.xyz;
	rayDirection = direction.xyz;

}
`;var _n=`

float dot2( vec3 v ) {

	return dot( v, v );

}

// https://www.shadertoy.com/view/ttfGWl
vec3 closestPointToTriangle( vec3 p, vec3 v0, vec3 v1, vec3 v2, out vec3 barycoord ) {

    vec3 v10 = v1 - v0;
    vec3 v21 = v2 - v1;
    vec3 v02 = v0 - v2;

	vec3 p0 = p - v0;
	vec3 p1 = p - v1;
	vec3 p2 = p - v2;

    vec3 nor = cross( v10, v02 );

    // method 2, in barycentric space
    vec3  q = cross( nor, p0 );
    float d = 1.0 / dot2( nor );
    float u = d * dot( q, v02 );
    float v = d * dot( q, v10 );
    float w = 1.0 - u - v;

	if( u < 0.0 ) {

		w = clamp( dot( p2, v02 ) / dot2( v02 ), 0.0, 1.0 );
		u = 0.0;
		v = 1.0 - w;

	} else if( v < 0.0 ) {

		u = clamp( dot( p0, v10 ) / dot2( v10 ), 0.0, 1.0 );
		v = 0.0;
		w = 1.0 - u;

	} else if( w < 0.0 ) {

		v = clamp( dot( p1, v21 ) / dot2( v21 ), 0.0, 1.0 );
		w = 0.0;
		u = 1.0 - v;

	}

	barycoord = vec3( u, v, w );
    return u * v1 + v * v2 + w * v0;

}

float distanceToTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// point and cut off range
	vec3 point, float closestDistanceSquared,

	// outputs
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord, inout float side, inout vec3 outPoint
) {

	bool found = false;
	vec3 localBarycoord;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		// get the closest point and barycoord
		vec3 closestPoint = closestPointToTriangle( point, a, b, c, localBarycoord );
		vec3 delta = point - closestPoint;
		float sqDist = dot2( delta );
		if ( sqDist < closestDistanceSquared ) {

			// set the output results
			closestDistanceSquared = sqDist;
			faceIndices = uvec4( indices.xyz, i );
			faceNormal = normalize( cross( a - b, b - c ) );
			barycoord = localBarycoord;
			outPoint = closestPoint;
			side = sign( dot( faceNormal, delta ) );

		}

	}

	return closestDistanceSquared;

}

float distanceSqToBounds( vec3 point, vec3 boundsMin, vec3 boundsMax ) {

	vec3 clampedPoint = clamp( point, boundsMin, boundsMax );
	vec3 delta = point - clampedPoint;
	return dot( delta, delta );

}

float distanceSqToBVHNodeBoundsPoint( vec3 point, sampler2D bvhBounds, uint currNodeIndex ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return distanceSqToBounds( point, boundsMin, boundsMax );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhClosestPointToPoint(		bvh,		point, maxDistance, faceIndices, faceNormal, barycoord, side, outPoint	)	_bvhClosestPointToPoint(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		point, maxDistance, faceIndices, faceNormal, barycoord, side, outPoint	)

float _bvhClosestPointToPoint(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// point to check
	vec3 point, float maxDistance,

	// output variables
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout vec3 outPoint
 ) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float closestDistanceSquared = maxDistance * maxDistance;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance = distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, currNodeIndex );
		if ( boundsHitDistance > closestDistanceSquared ) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );
		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;
			closestDistanceSquared = distanceToTriangles(
				bvh_position, bvh_index, offset, count, point, closestDistanceSquared,

				// outputs
				faceIndices, faceNormal, barycoord, side, outPoint
			);

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;
			bool leftToRight = distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, leftIndex ) < distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, rightIndex );//rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;
			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return sqrt( closestDistanceSquared );

}
`;var In=`

#ifndef TRI_INTERSECT_EPSILON
#define TRI_INTERSECT_EPSILON 1e-5
#endif

// Raycasting
bool intersectsBounds( vec3 rayOrigin, vec3 rayDirection, vec3 boundsMin, vec3 boundsMax, out float dist ) {

	// https://www.reddit.com/r/opengl/comments/8ntzz5/fast_glsl_ray_box_intersection/
	// https://tavianator.com/2011/ray_box.html
	vec3 invDir = 1.0 / rayDirection;

	// find intersection distances for each plane
	vec3 tMinPlane = invDir * ( boundsMin - rayOrigin );
	vec3 tMaxPlane = invDir * ( boundsMax - rayOrigin );

	// get the min and max distances from each intersection
	vec3 tMinHit = min( tMaxPlane, tMinPlane );
	vec3 tMaxHit = max( tMaxPlane, tMinPlane );

	// get the furthest hit distance
	vec2 t = max( tMinHit.xx, tMinHit.yz );
	float t0 = max( t.x, t.y );

	// get the minimum hit distance
	t = min( tMaxHit.xx, tMaxHit.yz );
	float t1 = min( t.x, t.y );

	// set distance to 0.0 if the ray starts inside the box
	dist = max( t0, 0.0 );

	return t1 >= dist;

}

bool intersectsTriangle(
	vec3 rayOrigin, vec3 rayDirection, vec3 a, vec3 b, vec3 c,
	out vec3 barycoord, out vec3 norm, out float dist, out float side
) {

	// https://stackoverflow.com/questions/42740765/intersection-between-line-and-triangle-in-3d
	vec3 edge1 = b - a;
	vec3 edge2 = c - a;
	norm = cross( edge1, edge2 );

	float det = - dot( rayDirection, norm );
	float invdet = 1.0 / det;

	vec3 AO = rayOrigin - a;
	vec3 DAO = cross( AO, rayDirection );

	vec4 uvt;
	uvt.x = dot( edge2, DAO ) * invdet;
	uvt.y = - dot( edge1, DAO ) * invdet;
	uvt.z = dot( AO, norm ) * invdet;
	uvt.w = 1.0 - uvt.x - uvt.y;

	// set the hit information
	barycoord = uvt.wxy; // arranged in A, B, C order
	dist = uvt.z;
	side = sign( det );
	norm = side * normalize( norm );

	// add an epsilon to avoid misses between triangles
	uvt += vec4( TRI_INTERSECT_EPSILON );

	return all( greaterThanEqual( uvt, vec4( 0.0 ) ) );

}

bool intersectTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// outputs
	inout float minDistance, inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	bool found = false;
	vec3 localBarycoord, localNormal;
	float localDist, localSide;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		if (
			intersectsTriangle( rayOrigin, rayDirection, a, b, c, localBarycoord, localNormal, localDist, localSide )
			&& localDist < minDistance
		) {

			found = true;
			minDistance = localDist;

			faceIndices = uvec4( indices.xyz, i );
			faceNormal = localNormal;

			side = localSide;
			barycoord = localBarycoord;
			dist = localDist;

		}

	}

	return found;

}

bool intersectsBVHNodeBounds( vec3 rayOrigin, vec3 rayDirection, sampler2D bvhBounds, uint currNodeIndex, out float dist ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return intersectsBounds( rayOrigin, rayDirection, boundsMin, boundsMax, dist );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhIntersectFirstHit(		bvh,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)	_bvhIntersectFirstHit(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)

bool _bvhIntersectFirstHit(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// output variables split into separate variables due to output precision
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float triangleDistance = INFINITY;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance;
		if (
			! intersectsBVHNodeBounds( rayOrigin, rayDirection, bvh_bvhBounds, currNodeIndex, boundsHitDistance )
			|| boundsHitDistance > triangleDistance
		) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );

		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;

			found = intersectTriangles(
				bvh_position, bvh_index, offset, count,
				rayOrigin, rayDirection, triangleDistance,
				faceIndices, faceNormal, barycoord, side, dist
			) || found;

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;

			bool leftToRight = rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;

			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return found;

}
`;var Pn=`
struct BVH {

	usampler2D index;
	sampler2D position;

	sampler2D bvhBounds;
	usampler2D bvhContents;

};
`;var rl=Pn,cl=_n,al=`
	${Sn}
	${In}
`;export{Dn as AVERAGE,Mn as BVHShaderGLSL,te as CENTER,ke as CONTAINED,H as ExtendedTriangle,Fe as FloatVertexAttributeTexture,co as INTERSECTED,Hi as IntVertexAttributeTexture,et as MeshBVH,mn as MeshBVHHelper,Wi as MeshBVHUniformStruct,ro as NOT_INTERSECTED,U as OrientedBox,Fn as SAH,Ki as StaticGeometryGenerator,De as UIntVertexAttributeTexture,Kt as VertexAttributeTexture,za as acceleratedRaycast,Oa as computeBatchedBoundsTree,Va as computeBoundsTree,ka as disposeBatchedBoundsTree,Ua as disposeBoundsTree,cs as estimateMemoryInBytes,rs as getBVHExtremes,ls as getJSONStructure,Mo as getTriangleHitPointInfo,cl as shaderDistanceFunction,al as shaderIntersectFunction,rl as shaderStructs,as as validateBounds};

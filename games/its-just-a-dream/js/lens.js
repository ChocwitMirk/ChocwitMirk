// The dream lens: everything that happens to the picture after the room is drawn. Soft contact shadows, glow, film, and the ways it comes apart.
import { THREE } from './world.js';
const VS = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}', H = `varying vec2 v; uniform float uT;
float h(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float row0(float y){return floor(y*90.);}
vec3 hue(vec3 c,float a){ const vec3 k=vec3(.57735); float s=sin(a),o=cos(a); return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o); }`;
export function makeLens(rn, touch) {
  const val = v => ({ value: v }), uT = val(0), pass = (u, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT, ...u }, vertexShader: VS, fragmentShader: H + f })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return { s, u: m.material.uniforms }; }, cam0 = new THREE.Camera(), run = (p, t) => { rn.setRenderTarget(t); rn.render(p.s, cam0); };
  // where two surfaces meet, less light gets in
  const ao = pass({ d: val(null), px: val(new THREE.Vector2()), k: val(1), nf: val(new THREE.Vector2(.04, 90)) }, `uniform sampler2D d; uniform vec2 px,nf; uniform float k;
    float Z(vec2 u){ float z=texture2D(d,u).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
    void main(){ float z=Z(v); if(z>26.){ gl_FragColor=vec4(1.); return; } vec2 gx=vec2(dFdx(z),dFdy(z)); float a=h(gl_FragCoord.xy*.37)*6.283, s=0., w=0.; vec2 R=vec2(k,k*px.x/px.y*0.+k)*.34/z;
      for(int i=0;i<12;i++){ float f=(float(i)+.5)/12., r=sqrt(f); a+=2.39996; vec2 o=vec2(cos(a),sin(a))*r*R*vec2(px.y/px.x,1.); float q=Z(v+o), pl=z+dot(gx,o*px), e=pl-q; s+=smoothstep(.012,.07,e)*smoothstep(.75,.18,e); w+=1.; }
      gl_FragColor=vec4(vec3(1.-.92*s/w),1.); }`);
  const soft = pass({ t: val(null), d: val(null), o: val(new THREE.Vector2()) }, `uniform sampler2D t,d; uniform vec2 o; void main(){ float s=0.,w=0.,c=texture2D(d,v).r; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 q=v+vec2(float(i),float(j))*o; float e=exp(-abs(texture2D(d,q).r-c)*900.)+.02; s+=texture2D(t,q).r*e; w+=e; } gl_FragColor=vec4(vec3(s/w),1.); }`);
  // the polish on the floor: what stands on it, upside down in it. Only where the floor really is, and only what is already in the picture
  const gloss = pass({ t: val(null), d: val(null), iv: val(new THREE.Matrix4()), pv: val(new THREE.Matrix4()), cp: val(new THREE.Vector3()), nf: val(new THREE.Vector2(.04, 90)) }, `uniform sampler2D t,d; uniform mat4 iv,pv; uniform vec3 cp; uniform vec2 nf;
    float Z(vec2 u){ float z=texture2D(d,u).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
    void main(){ gl_FragColor=vec4(0.); float z=texture2D(d,v).r; if(z>=1.) return; vec4 w=iv*vec4(v*2.-1.,z*2.-1.,1.); vec3 p=w.xyz/w.w; if(abs(p.y)>.016||cp.y<.12) return; vec3 V=normalize(p-cp); float D=length(p-cp); if(D>14.) return;
      vec2 n=vec2(vn(p.xz*7.),vn(p.xz*7.+31.))-.5; vec3 R=normalize(vec3(V.x+n.x*.018,-V.y,V.z+n.y*.018)); float s=.03+.03*h(gl_FragCoord.xy), g=1.30, st=.05, l=0.; vec2 q=v; float hit=0.;
      for(int i=0;i<22;i++){ vec4 c=pv*vec4(p+R*s,1.); if(c.w<.05) break; vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float e=c.w-Z(u); if(e>.015&&e<.10+st*1.6){ float a=l,b=s; for(int k=0;k<4;k++){ float m=(a+b)*.5; vec4 c2=pv*vec4(p+R*m,1.); vec2 u2=c2.xy/c2.w*.5+.5; if(c2.w-Z(u2)>.012) b=m; else a=m; q=u2; } s=b; hit=1.; break; } l=s; s+=st; st*=g; if(s>11.) break; }
      if(hit<.5) return; vec2 ed=smoothstep(vec2(0.),vec2(.10),q)*smoothstep(vec2(0.),vec2(.10),1.-q); float fr=.11+.62*pow(1.-max(-V.y,0.),3.); vec3 c=min(texture2D(t,q).rgb,vec3(3.)); float W=fr*ed.x*ed.y*exp(-s*.26)*(.66+.55*vn(p.xz*2.3)); gl_FragColor=vec4(c*W,W); }`);
  const bright = pass({ t: val(null), o: val(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 o; void main(){ vec3 c=vec3(0.); for(int j=0;j<2;j++)for(int i=0;i<2;i++) c+=min(texture2D(t,v+(vec2(float(i),float(j))*2.-1.)*o).rgb,vec3(9.)); c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.55,1.5,l),1.); }`);
  const blur = pass({ t: val(null), o: val(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 o; void main(){ vec4 c=texture2D(t,v)*.196; float w[4]; w[0]=.175;w[1]=.121;w[2]=.066;w[3]=.040; for(int i=0;i<4;i++){ vec2 q=o*(float(i)*1.6+1.2); c+=(texture2D(t,v+q)+texture2D(t,v-q))*w[i]; } gl_FragColor=c; }`);
  // what you saw a moment ago, sinking into what you see now
  const echo = pass({ t: val(null), p: val(null), k: val(0), sp: val(0), dir: val(1) }, `uniform sampler2D t,p; uniform float k,sp,dir; void main(){ vec3 c=texture2D(t,v).rgb; vec2 q=v-.5; float a=.010*sin(uT*.31)+sp*.022, z=1.-dir*(.010+.012*k); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q*z; q+=(vec2(vn(v*5.+uT*.3),vn(v*5.+9.-uT*.26))-.5)*.007*k; vec3 o=max(hue(texture2D(p,q+.5).rgb,.09+.10*sin(uT*.23)),0.)*(.945+.045*k); vec3 m=max(c,min(o,vec3(3.))); gl_FragColor=vec4(mix(c,mix(o,m,.86),k*.86),1.); }`);
  const U = { t0: val(null), tp: val(null), tg: val(null), tg2: val(null), ta: val(null), uR: val(new THREE.Vector2()), expo: val(1), sat: val(1), tint: val(new THREE.Vector3(1, 1, 1)), grain: val(0), ca: val(0), vig: val(0), eye: val(0), ghost: val(0), wob: val(0), flash: val(0), black: val(0), aoK: val(1), melt: val(0), swirl: val(0), oil: val(0), mirror: val(0), beat: val(0), red: val(0), gl: val(0), fk: val(0), fm: val(0), tk: val(0), fw: val(0), tf: val(null), td: val(null), haze: val(0), tr: val(null), rk: val(0), shp: val(.45) };
  const copy = pass({ t: val(null), o: val(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 o; void main(){ vec3 c=vec3(0.); for(int j=0;j<2;j++)for(int i=0;i<2;i++) c+=min(texture2D(t,v+(vec2(float(i),float(j))*2.-1.)*o).rgb,vec3(4.)); gl_FragColor=vec4(c*.25,1.); }`); // soft focus, for the dollhouse
  const last = pass(U, `uniform sampler2D t0,tp,tg,tg2,ta,tf,td,tr; uniform float rk,shp,haze,gl,fk,fm,tk,fw; uniform vec2 uR; uniform float expo,sat,grain,ca,vig,eye,ghost,wob,flash,black,aoK,melt,swirl,oil,mirror,beat,red; uniform vec3 tint;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){ vec2 c=v-.5, u=v; float r2=dot(c,c), as=uR.x/uR.y;
      u+=wob*vec2(sin(v.y*7.+uT*.9)*.006+sin(v.y*19.-uT*1.3)*.002,cos(v.x*6.+uT*.7)*.006); u=.5+(u-.5)*(1.-wob*.03);
      if(swirl!=0.){ vec2 q=(u-.5)*vec2(as,1.); float r=length(q), a=swirl*(.55*exp(-r*r*7.)+.16*sin(r*13.-uT*1.6)*smoothstep(.05,.5,r)); q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; u=q/vec2(as,1.)+.5; }
      if(mirror>0.){ vec2 q=(u-.5)*vec2(as,1.); float r=length(q), a=atan(q.y,q.x)+uT*.07, n=1.0472; a=abs(mod(a,n)-n*.5)+.3+.15*sin(uT*.2); vec2 m=vec2(cos(a),sin(a))*r/vec2(as,1.)+.5; u=mix(u,abs(1.-abs(1.-m)),smoothstep(.0,1.,mirror*1.25-.25*(1.-smoothstep(.1,.6,r)))); }
      if(melt>0.){ float cl=vn(vec2(v.x*22.,uT*.10))*.6+vn(vec2(v.x*61.,3.+uT*.14))*.4, run=smoothstep(.34,.85,cl)*(.35+.65*vn(vec2(v.x*7.,uT*.21))); u.y+=melt*run*.20*smoothstep(1.02,.25,v.y); u.x+=melt*.010*sin(v.y*31.+uT*2.+cl*9.); }
      float bt=beat*(.5+.5*sin(uT*7.4))*(.5+.5*sin(uT*7.4)); u=.5+(u-.5)*(1.-bt*.035);
      // a signal that is not holding
      float gq=floor(uT*16.), gon=0., gb=0.; vec2 fo=vec2(0.);
      if(gl>.004){ float rows=mix(7.,46.,h(vec2(gq,1.))), row=floor(v.y*rows), rb=h(vec2(row,gq)); gon=step(1.-gl*.5,rb); float push=(h(vec2(rb*91.,gq+3.))-.5); vec2 bl=floor(v*vec2(13.,64.)+vec2(h(vec2(gq,7.)),h(vec2(gq,8.)))*3.); gb=step(1.-gl*gl*.30,h(bl+gq*1.7)); fo=vec2(gon*push*.22+gb*(h(bl+gq)-.5)*.12,gb*(h(bl-gq)-.5)*.10)*(.35+gl); u+=fo; u.x+=gl*.004*sin(v.y*uR.y*.7+uT*60.); u.y+=step(.90,h(vec2(gq,4.)))*gl*.05; }
      if(tk>0.){ u=.5+(u-.5)*(1.-tk*.10-.02*tk*sin(uT*5.1)); u.x+=tk*.006*sin(v.y*14.+uT*3.); }
      u=clamp(u,.001,.999); c=u-.5;
      vec2 k=c*(ca+bt*7.+oil*2.)*(.0015+r2*.009)+vec2(gl*(.004+gon*.014)+tk*.004,0.); vec3 col=vec3(texture2D(t0,u+k).r,texture2D(t0,u).g,texture2D(t0,u-k).b); col=mix(col,texture2D(tp,.5+(u-.5)*.992).rgb,ghost); if(gb>0.) col=mix(col,texture2D(tp,clamp(u+fo*.6,.001,.999)).rgb,.85);
      if(shp>0.&&haze<.01){ vec2 e=1./vec2(textureSize(t0,0)); vec3 a1=texture2D(t0,u+vec2(e.x,0.)).rgb,a2=texture2D(t0,u-vec2(e.x,0.)).rgb,a3=texture2D(t0,u+vec2(0.,e.y)).rgb,a4=texture2D(t0,u-vec2(0.,e.y)).rgb; vec3 lo=min(min(a1,a2),min(a3,a4)), hi=max(max(a1,a2),max(a3,a4)), sh=col+(col*4.-a1-a2-a3-a4)*shp*.5; col=mix(col,clamp(sh,min(lo,col),max(hi,col)),.85); } // crisp, without the halo
      if(rk>0.){ vec4 rf=texture2D(tr,u); col=col*(1.-min(rf.a*rk,.85))+rf.rgb*rk; }
      float ol=dot(col,vec3(.3,.6,.1)); col*=mix(1.,texture2D(ta,u).r,aoK*(1.-smoothstep(1.,3.,ol)));
      col+=texture2D(tg,u).rgb*.085+texture2D(tg2,u).rgb*vec3(.12,.082,.062);
      if(haze>0.){ vec3 D=texture2D(td,u).rgb; float e=smoothstep(.015,.30,r2), br=.94+.06*sin(uT*.55); col=mix(col,D,haze*br*(.50+.32*e)); col+=max(D-.18,0.)*haze*.20; }
      if(oil>0.){ float n=vn(u*vec2(as,1.)*3.2+vec2(uT*.09,-uT*.07)), n2=vn(u*6.+n*2.5+uT*.05); col=mix(col,max(hue(col,(n+n2-1.)*5.+uT*.25),0.)*1.06,oil*(.35+.65*smoothstep(.02,.5,ol))); }
      col=mix(col,vec3(ol*1.5,ol*.16,ol*.12),red);
      col=aces(col*expo); col=pow(col,vec3(1./2.2)); float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,sat)*tint; col+=vec3(-.012,-.004,.016)*(1.-l); col=mix(col,col*col*(3.-2.*col),.10*(1.-haze)); col=mix(col,col*.90+vec3(.060,.050,.052),haze*.75);
      if(gl>.004){ col=mix(col,vec3(l)*vec3(1.15,.62,.70)+col*.2,gb*.6); col*=1.-gl*.22*step(.5,fract(gl_FragCoord.y/uR.y*180.)); col+=gon*gl*(h(vec2(floor(v.x*160.),gq+row0(v.y)))-.5)*.35; }
      if(tk>0.){ float s=.5+.5*sin(v.y*uR.y*.35-uT*24.), e=smoothstep(.02,.30,r2); vec3 b=vec3(l)*vec3(.70,.52,.86)*1.05; col=mix(col,b*(.72+.28*s),tk*(.45+.5*e)); col*=1.-tk*(.38+.35*e); col+=tk*e*vec3(.10,.02,.14)*vn(vec2(v.x*3.,v.y*40.-uT*3.)); }
      if(fk>.002){ vec2 fu=(v-.5)*mix(vec2(as/1.6,1.),as>1.6?vec2(1.,1.6/as):vec2(as/1.6,1.),fw)*mix(1.,.86,fm)+.5+fo*1.3; vec2 fd=vec2(.006+.02*gon,0.); vec3 f=vec3(texture2D(tf,fu+fd).r,texture2D(tf,fu).g,texture2D(tf,fu-fd).b)*step(0.,fu.x)*step(fu.x,1.); f=pow(aces(f*1.25),vec3(1./2.2)); f*=f*1.15; float fl=dot(f,vec3(.3,.59,.11)); vec3 fc=mix(vec3(fl),f,.6)*vec3(1.04,.95,.90); float lines=.82+.18*step(.4,fract(gl_FragCoord.y/uR.y*150.+uT*2.)); vec3 full=fc*lines, thin=max(col*(1.-fk*.55*smoothstep(.02,.4,fl)),fc*fk*1.45*lines*vec3(.98,.84,1.02)); col=mix(mix(col,full,fk),thin,fm); }
      vec2 q=floor(gl_FragCoord.xy/max(1.,uR.y/720.)); float n=h(q+fract(uT*7.13)*vec2(97.,41.))+h(q+fract(uT*3.77)*vec2(31.,83.)+5.)-1.; col+=n*grain*.62*(1.15-l*.7);
      vec2 cc=v-.5; col*=1.-(vig+bt*.10)*smoothstep(.12,.72,r2*1.5);
      float lid=abs(cc.y)*2.+cc.x*cc.x*.7*(1.-eye); col*=1.-smoothstep(eye*1.35-.16,eye*1.35+.02,lid)*step(eye,.995);
      col=mix(col,mix(vec3(1.,.96,.88),vec3(1.),clamp(flash*3.-2.,0.,1.)),flash); col*=1.-black; gl_FragColor=vec4(col,1.); }`);
  let rt = [], half = [], gls = [], q1 = [], q2 = [], dq = [], acc = [], ri = 0, ei = 0, live = false; const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), E = { echo: 0, spin: 0, dir: 1, gloss: 0 };
  return {
    uniforms: U, uT, E,
    size(w, h, W, Hh, hi) { for (const r of [...rt, ...half, ...gls, ...q1, ...q2, ...dq, ...acc]) { r.depthTexture?.dispose(); r.dispose(); } rt = [0, 1].map(() => mk(w, h, { samples: hi && !touch ? 4 : 0, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) })); half = [0, 1].map(() => mk(w / 2, h / 2)); gls = [0, 1].map(() => mk(w / 2, h / 2)); q1 = [0, 1].map(() => mk(w / 4, h / 4)); q2 = [0, 1].map(() => mk(w / 12, h / 12)); dq = [0, 1].map(() => mk(w / 4, h / 4)); acc = [0, 1].map(() => mk(w, h)); live = false; U.uR.value.set(W, Hh); },
    draw(scene, cam, hold) {
      if (hold && U.t0.value) { run(last, null); return; } // the film has stuck
      const a = rt[ri], b = rt[1 - ri]; rn.setRenderTarget(a); rn.clear(); rn.render(scene, cam); let src = a.texture;
      if (!touch) { ao.u.d.value = a.depthTexture; ao.u.px.value.set(a.width, a.height); ao.u.k.value = 1 / (2 * Math.tan(cam.fov * Math.PI / 360)); run(ao, half[0]); soft.u.t.value = half[0].texture; soft.u.d.value = a.depthTexture; soft.u.o.value.set(1.2 / half[0].width, 1.2 / half[0].height); run(soft, half[1]); U.ta.value = half[1].texture; U.aoK.value = .72; } else U.aoK.value = 0;
      if (!touch && E.gloss > .01) { const g = gloss.u; g.t.value = src; g.d.value = a.depthTexture; g.pv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); g.iv.value.copy(g.pv.value).invert(); g.cp.value.setFromMatrixPosition(cam.matrixWorld); run(gloss, gls[0]); blur.u.t.value = gls[0].texture; blur.u.o.value.set(0, .9 / gls[0].height); run(blur, gls[1]); blur.u.t.value = gls[1].texture; blur.u.o.value.set(.45 / gls[0].width, 0); run(blur, gls[0]); U.tr.value = gls[0].texture; U.rk.value = E.gloss; } else U.rk.value = 0;
      if (E.echo > .004) { echo.u.t.value = src; echo.u.p.value = live ? acc[1 - ei].texture : src; echo.u.k.value = E.echo; echo.u.sp.value = E.spin; echo.u.dir.value = E.dir; run(echo, acc[ei]); src = acc[ei].texture; ei = 1 - ei; live = true; } else live = false;
      bright.u.t.value = src; bright.u.o.value.set(1 / a.width, 1 / a.height); run(bright, q1[0]); const bl = (x, y, n) => { for (let i = 0; i < n; i++) { blur.u.t.value = x.texture; blur.u.o.value.set(1 / x.width, 0); run(blur, y); blur.u.t.value = y.texture; blur.u.o.value.set(0, 1 / x.height); run(blur, x); } }; bl(q1[0], q1[1], 1); blur.u.t.value = q1[0].texture; blur.u.o.value.set(0, 0); run(blur, q2[0]); bl(q2[0], q2[1], 2);
      if (U.haze.value > .003) { copy.u.t.value = src; copy.u.o.value.set(1 / a.width, 1 / a.height); run(copy, dq[0]); bl(dq[0], dq[1], a.width > 1100 ? 2 : 1); U.td.value = dq[0].texture; } U.tg.value = q1[0].texture; U.tg2.value = q2[0].texture; U.t0.value = src; U.tp.value = b.texture; run(last, null); ri = 1 - ri;
    },
  };
}

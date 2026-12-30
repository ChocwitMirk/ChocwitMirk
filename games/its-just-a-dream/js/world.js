// World: grid floor plans, thin walls, baked per-vertex light, shared materials.
import * as THREE from './three.module.min.js';
export { THREE };
export const CS = 1.2, H = 2.8, DADO = 0.92;

// ---------- shared shader uniforms ----------
export const U = {
  uT: { value: 0 }, uWarp: { value: 0 }, uBend: { value: new THREE.Vector4(0, 0, 0, 0) }, uTrip: { value: 0 },
  uLampCol: { value: new THREE.Color(1, 1, 1) }, uLampOn: { value: new THREE.Vector4(1, 1, 1, 1) },
  uDayCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0, 0, 0) },
  uGrid: { value: null }, uGridSize: { value: new THREE.Vector2(1, 1) }, uWet: { value: 0.5 }, uRot: { value: 0 }, uEyes: { value: 0 }, uVeinA: { value: 0 }, uVeinC: { value: new THREE.Vector4(0, 1, 0, 3) }, uKeep: { value: new THREE.Vector4(0, -99, 0, 1) },
};
// Space itself bends: everything beyond arm's reach sways, tilts and twists with uWarp.
THREE.ShaderChunk.project_vertex += `
#ifdef DREAM
{ if(uBend.x!=0.||uBend.y!=0.){ vec4 w=modelMatrix*vec4(transformed,1.); float dz=w.z-cameraPosition.z, q=sign(dz)*max(0.,abs(dz)-1.2), a=uBend.x*q; vec2 ax=uBend.zw; float c=cos(a),s=sin(a); w.xy=ax+mat2(c,s,-s,c)*(w.xy-ax); w.z+=uBend.y*q*abs(q)*.05; mvPosition=viewMatrix*w; } // a hallway that will not stay straight
  float d0=length(mvPosition.xz); float k=max(0.,d0-2.2);
  float tw=uWarp*k*.035*sin(uT*.21); float c=cos(tw), s=sin(tw);
  mvPosition.xy=mat2(c,s,-s,c)*mvPosition.xy;
  mvPosition.x+=uWarp*k*k*.010*sin(uT*.29);
  mvPosition.y+=uWarp*k*k*.006*sin(uT*.23+1.7);
  gl_Position=projectionMatrix*mvPosition; }
#endif`;

// every flower on the paper has an eye in it. They open a few at a time, blink, and look at you
const EYES = `
      uniform float uEyes; float eH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float eN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(eH(i),eH(i+vec2(1,0)),f.x),mix(eH(i+vec2(0,1)),eH(i+vec2(1,1)),f.x),f.y); }
      float eF(vec2 p){ return .55*eN(p)+.29*eN(p*2.1+7.3)+.16*eN(p*4.3+3.1); }
      float eV(vec2 p,float w){ p+=.55*vec2(eN(p*1.6+3.),eN(p*1.6+17.)); return smoothstep(w,0.,abs(eN(p)*2.-1.)); } // a thread that wanders and forks
      void eyesAll(inout vec3 c, vec2 uv){
        vec2 g=vec2(uv.x,1.-uv.y)*8.; float px=max(length(dFdx(g)),length(dFdy(g)))/.36; float j=floor(g.y-.3125+.5), of=mod(j,2.)>.5?.75:.25, i=floor(g.x-of+.5); vec2 d=vec2(g.x-(i+of),-(g.y-(j+.3125)))/.36, id=vec2(i,j); if(abs(d.x)>1.35||abs(d.y)>1.25) return;
        float r=eH(id+3.), r2=eH(id+31.), r3=eH(id+57.), op=smoothstep(r*.82,r*.82+.18,uEyes); if(op<=0.) return;
        float sd=r3>.5?1.:-1.; d.x*=sd; d.x+=.02; d.y+=.05*d.x; // left eyes and right eyes. The nose is at -x
        vec3 N=normalize(cross(dFdx(vW),dFdy(vW))), V=cameraPosition-vW; if(dot(N,V)<0.) N=-N; vec3 T=normalize(cross(vec3(0.,1.,0.),N)); vec3 vt=normalize(vec3(dot(V,T)*sd,V.y,dot(V,N)));
        float bl=fract(uT*(.10+.08*r)+r*7.), blink=smoothstep(.0,.016,bl)*smoothstep(.062,.026,bl), open=op*(1.-blink)*(.80+.24*r2);
        // the opening: the top lid rides high on the nose side, the bottom one sags at the outside
        float x=d.x, w=max(0.,1.-x*x), up=(.50-.07*x)*pow(w,.72), lo=.34*(1.+.18*x)*pow(w,.9); float top=mix(-lo*.86,up,open), bot=-lo*mix(.86,1.,open);
        float ed=max(d.y-top,bot-d.y), aa=px*.9+.004;
        // ---- skin: loose, thin and old, let into the paper
        float hz=length(vec2(x*.86,(d.y-.05)*(d.y>0.?1.02:1.28))), sk=op*smoothstep(1.13+.10*eN(d*3.+id),.74,hz); float n1=eF(d*5.+id*3.), pore=eN(d*46.+id);
        vec3 s=mix(vec3(.66,.43,.33),vec3(.78,.57,.45),n1); s=mix(s,vec3(.50,.20,.20),.55*smoothstep(.42,.0,abs(ed))*(.5+.5*n1)); s=mix(s,vec3(.34,.22,.28),.55*smoothstep(.0,.30,-d.y-lo*.4)*smoothstep(.95,.45,-d.y-.02)*smoothstep(1.,.3,abs(x))); s*=.90+.14*pore*smoothstep(.06,.01,px);
        s=mix(s,vec3(.42,.20,.30),.35*eV(d*vec2(4.,5.)+id*5.,.10)*smoothstep(.05,.01,px));
        float lidy=(d.y-top)/max(.10,.30+.55*(up-top)), ball=sqrt(max(0.,1.-min(1.,x*x+pow(max(0.,abs(d.y)-.05)*1.25,2.)))); s*=.62+.62*ball*(.62+.38*smoothstep(-.8,.7,d.y)); // the lid goes round the ball behind it
        float fold=d.y-(up+.155+.05*x*x-.10*(1.-open)*w), c1=smoothstep(.040+aa,.0,abs(fold))*smoothstep(1.02,.8,abs(x)); s*=1.-.62*c1; s*=1.+.26*smoothstep(.09,.03,abs(fold-.075))*smoothstep(1.,.7,abs(x)); 
        for(int k=0;k<3;k++){ float q=float(k), yy=d.y+lo+.13+q*.105+.05*x*x*q-.03*sin(x*3.+r*9.+q), cr=smoothstep(.016+aa,.0,abs(yy))*smoothstep(.95-q*.12,.35,abs(x+.08*q)); s*=1.-(.42-.10*q)*cr; s*=1.+.14*smoothstep(.05,.02,abs(yy+.035))*smoothstep(.8,.3,abs(x)); } // bags
        { vec2 k=d-vec2(.93,-.03); float a=atan(k.y,k.x), l=length(k); s*=1.-.34*smoothstep(.20,.0,abs(sin(a*4.5+eN(k*7.)*1.2)))*smoothstep(.02,.10,l)*smoothstep(.42,.16,l)*step(abs(a),1.15); } // crow's feet
        c=mix(c,s,sk);
        // ---- the wet red edge of the lids
        float rim=smoothstep(.052+aa,.018,ed)*smoothstep(1.06,.98,abs(x))*op; vec3 rc=mix(vec3(.66,.27,.23),vec3(.86,.52,.46),smoothstep(.0,.05,ed)); c=mix(c,rc,rim*.92); c+=vec3(.30,.27,.25)*smoothstep(.012+aa,.0,abs(ed-.018))*step(d.y,mix(bot,top,.4))*smoothstep(.25,.9,eN(vec2(x*7.+vt.x*4.,id.x)))*rim;
        // ---- the ball itself
        float in1=smoothstep(aa*.5,-aa*.5,ed)*step(abs(x),1.02); if(in1>0.){
          vec3 p=vec3(d*.86,0.); p.z=sqrt(max(.02,1.-dot(p.xy,p.xy))); vec2 jit=vec2(eH(id+floor(uT*(1.3+r))),eH(id+9.+floor(uT*(1.3+r))))-.5; vec3 gz=normalize(vec3(clamp(vt.xy*.52+jit*.05,vec2(-.40,-.20),vec2(.40,.22)),1.)); // it follows you, and is never quite still
          vec3 gx=normalize(cross(vec3(0.,1.,0.),gz)), gy=cross(gz,gx); vec2 q=vec2(dot(p,gx),dot(p,gy)); float R=length(q), RI=.345+.02*r2;
          vec3 e=mix(vec3(.80,.755,.67),vec3(.70,.60,.44),.55*smoothstep(.35,.95,abs(x))+.25*n1); float cn=smoothstep(.30,.95,abs(x)); // not white: ivory, going yellow and pink into the corners
          e=mix(e,vec3(.76,.40,.33),.50*smoothstep(.45,1.,abs(x))+.30*smoothstep(-.16,.0,ed)); float dt=smoothstep(.05,.012,px); vec2 vq=vec2(atan(q.y,abs(q.x))*3.2,R*2.6); float vs=eV(vq*vec2(1.7,.9)+id*3.7,.12)*.9+eV(vq*vec2(4.6,2.)+id*9.1,.13)*.6+eV(vq*vec2(9.,3.4)+id*5.3,.14)*.35; e=mix(e,vec3(.56,.06,.045),min(1.,vs)*(.30+.70*cn)*smoothstep(RI+.02,RI+.20,R)*mix(.40,.92,dt)*(.75+.6*r));
          // iris: fibres in two layers, lit from the side away from the lamp, set back under the cornea
          vec2 qi=q-vt.xy*.050*smoothstep(RI,0.,R)+gz.xy*.020; float Ri=length(qi); vec2 u=qi/max(Ri,1e-3); float pu=RI*(.40+.07*sin(uT*.5+r*20.)+.03*eN(vec2(uT*1.7,r*9.)))+.004*(eN(u*9.+id)-.5), t=clamp((Ri-pu)/(RI-pu),0.,1.);
          float fb=eF(u*13.+vec2(t*1.1,r*30.)), f2=eN(u*34.+vec2(r*50.,t*2.2)), cryp=smoothstep(.60,.80,eN(u*6.+vec2(t*4.,r*70.)))*smoothstep(.1,.35,t)*smoothstep(.9,.5,t);
          vec3 a1=r2<.42?vec3(.36,.44,.47):r2<.74?vec3(.36,.36,.20):vec3(.30,.165,.075), a2=r2<.42?vec3(.13,.18,.23):r2<.74?vec3(.15,.17,.09):vec3(.10,.045,.02), a3=r2<.42?vec3(.52,.42,.24):vec3(.55,.33,.12);
          vec3 ir=mix(a2,a1,smoothstep(.25,.75,fb)); ir=mix(ir,a1*1.55,.55*smoothstep(.58,.9,f2)*dt); ir=mix(ir,a3,.75*smoothstep(.38,.06,t+.16*(fb-.5))); ir*=1.-.55*cryp; ir*=1.-.35*smoothstep(.05,.0,abs(t-.33-.08*(fb-.5)))*dt; ir*=.62+.85*smoothstep(-.8,.9,dot(u,normalize(vec2(.35,-1.)))*t); ir*=1.-.80*smoothstep(.72,1.,t);
          ir=mix(vec3(.006,.005,.005),ir,smoothstep(-.012-aa,.02+aa,Ri-pu)); float ib=smoothstep(RI+.022+aa,RI-.030-aa,R+.010*(eN(u*7.+id*2.)-.5)); e=mix(e,mix(e,vec3(.30,.32,.34),.45),smoothstep(RI+.07,RI,R)); e=mix(e,ir,ib); e=mix(e,mix(e,vec3(.62,.62,.58),.30),smoothstep(.05,.0,abs(R-RI+.045))*step(.55,r)); // the pale ring old eyes get
          // the round of it, and what the lid and lashes throw across it
          float dl=dot(p,normalize(vec3(-.25,.42,.87))); e*=.34+.78*smoothstep(.20,1.,dl); e*=mix(.26,1.,smoothstep(-.01,.27+.05*eN(vec2(x*9.,r)),top-d.y)); e*=mix(.55,1.,smoothstep(.0,.10,d.y-bot)); e*=mix(.5,1.,smoothstep(1.02,.72,abs(x)));
          // the pink bead in the corner
          float ca=length((d-vec2(-.90,-.035))*vec2(1.,1.35)); vec3 cc=mix(vec3(.80,.40,.36),vec3(.52,.16,.15),smoothstep(.02,.13,ca)); e=mix(e,cc*(.7+.4*n1),smoothstep(.155,.105,ca)); e+=.55*smoothstep(.028,.008,length(d-vec2(-.905,.0)));
          // wet: the window, a second softer one, the tear line, and small glints that slide as you move
          vec3 rf=reflect(-vt,normalize(mix(p,normalize(p-gz*.35),smoothstep(RI+.05,RI-.08,R)))); vec2 h=rf.xy-vec2(-.34,.50); float win=smoothstep(.135+aa,.115-aa*.5,abs(h.x))*smoothstep(.185+aa,.160-aa*.5,abs(h.y+h.x*.12)); win*=1.-.75*smoothstep(.020+aa,.006,abs(h.x))-.0; win*=1.-.6*smoothstep(.018+aa,.005,abs(h.y-.03)); win*=smoothstep(.01,.10,top-d.y)*smoothstep(RI+.03,RI-.02,R);
          e+=vec3(1.15,1.12,1.02)*win*1.25; e+=vec3(.20,.21,.22)*smoothstep(.36,.0,length((rf.xy-vec2(.42,-.42))*vec2(1.,1.3))); e+=.10*pow(1.-clamp(dot(p,vt),0.,1.),2.5);
          float tl=d.y-bot; e+=vec3(.75,.72,.68)*smoothstep(.020+aa,.0,abs(tl-.030))*(.25+.75*smoothstep(.35,.75,eN(vec2(x*7.+vt.x*3.,id.y))))*smoothstep(1.,.75,abs(x)); e+=.16*smoothstep(.66,.92,eN(d*vec2(15.,24.)+vt.xy*3.+id))*smoothstep(.62,.97,dl)*smoothstep(RI+.02,RI+.16,R)*dt; { vec2 g2=p.xy-vt.xy*.5-vec2(-.20,.27); e+=.22*smoothstep(.20,.0,length(g2*vec2(1.,1.9)))*smoothstep(RI,RI+.10,R)*smoothstep(.02,.12,top-d.y); }
          c=mix(c,e,in1*op); }
        // ---- lashes, sparse and clumped
        if(px<.09){ float la=0.; for(int k=0;k<2;k++){ float q=float(k), hh=k==0?d.y-top:bot-d.y, ln=(k==0?.27:.12)*(.75+.25*x), hn=hh/ln; if(hn<-.05||hn>1.) continue; float lx=x*(1.-.20*hn)-(k==0?.16:.10)*hn*hn*x; float cell=lx*(k==0?15.:12.), ci=floor(cell), rr=eH(vec2(ci,q*7.)+id*13.), fx=fract(cell)-.5-(rr-.5)*.5-(rr-.5)*.7*hn; float th=(1.-hn)*.17+.015; float ok=step(hn,.55+.45*rr)*step(.14+.25*q,eH(vec2(ci,q+4.)+id*5.))*smoothstep(.93,.86,abs(lx))*step(abs(x),.99); la=max(la,smoothstep(th+px*(k==0?15.:12.)*.7,th*.4,abs(fx))*ok*(k==0?.92:.6)); } c=mix(c,vec3(.045,.030,.025),la*op*smoothstep(.09,.03,px)*(blink>.5?.8:1.)); }
        c=mix(c,c*vec3(.35,.24,.20),smoothstep(.030+aa,.0,abs(d.y-top-.012))*smoothstep(1.03,.9,abs(x))*op*.75); // the dark line where the top lid meets the eye
      }`;
// blood vessels under the wall, reaching out from uVeinC as far as uVeinA lets them, with a pulse going down them
const VEIN = `
      uniform float uVeinA; uniform vec4 uVeinC; float vH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float vN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(vH(i),vH(i+vec2(1,0)),f.x),mix(vH(i+vec2(0,1)),vH(i+vec2(1,1)),f.x),f.y); }
      float vR(vec2 p,float w){ p+=vec2(vN(p*1.7+4.),vN(p*1.7+11.))*.9; float n=min(abs(vN(p)*2.-1.),abs(vN(p*1.31+7.)*2.-1.)*1.25); return smoothstep(w,w*.2,n)*(.55+.45*vN(p*.8+2.)); }
      void veinAll(inout vec3 c){ vec3 N=abs(normalize(cross(dFdx(vW),dFdy(vW)))); vec2 p=N.y>.7?vW.xz:N.x>N.z?vW.zy:vW.xy; float ds=length(vW-uVeinC.xyz), reach=uVeinA*uVeinC.w*1.35-ds+1.1*(vN(p*2.3)-.5); if(reach<=0.) return;
        float pu=.5+.5*sin(ds*5.-uT*5.2), a=vR(p*1.7,.075+.035*pu), b=vR(p*4.3+3.,.085+.03*pu)*.8*smoothstep(.2,.9,reach), k=smoothstep(0.,.5,reach); c=mix(c,c*vec3(.86,.60,.56),k*.45); c=mix(c,vec3(.16,.012,.016)+vec3(.30,.01,.01)*pu*a,max(a,b*.8)*k*.92); }`;
const MIST = `
      float mstH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float mstN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mstH(i),mstH(i+vec2(1,0)),f.x),mix(mstH(i+vec2(0,1)),mstH(i+vec2(1,1)),f.x),f.y); }
      float mstF(vec2 p){ return mstN(p)*.52+mstN(p*2.1+vec2(3.7,1.9))*.29+mstN(p*4.3+vec2(8.1,5.3))*.19; }`;
// Maggots, drawn a cell at a time: each is a bent, ringed, tapering body that turns and flexes. They come out of the ceiling, run down the walls in drips and reach the floor last.
const ROT = `
      uniform float uRot; uniform vec4 uKeep;
      vec3 mH(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      float mN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mH(i).x,mH(i+vec2(1,0)).x,f.x),mix(mH(i+vec2(0,1)).x,mH(i+vec2(1,1)).x,f.x),f.y); }
      void mLay(vec2 p, float lift, inout float top, inout vec3 col, inout float sp){
        vec2 c=floor(p);
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
          vec2 g=c+vec2(float(i),float(j)); vec3 r=mH(g+lift*71.); float k=uT*(1.1+r.z*1.6)+r.x*40.;
          vec2 o=g+.5+(r.xy-.5)*.86+.07*vec2(sin(k*.7),cos(k*.9)); float a=r.z*12.566+.45*sin(k*.8); float ca=cos(a),sa=sin(a);
          vec2 d=p-o; d=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y); d.x*=1.+.12*sin(k*2.); d.y+=(d.x*d.x-.09)*.85*sin(k+r.y*9.);
          float x=d.x/.6; if(abs(x)>1.) continue; float w=.235*sqrt(1.-x*x*x*x)*(1.-.42*smoothstep(-.1,1.,x)); float q=d.y/w; if(abs(q)>1.) continue;
          float z=sqrt(1.-q*q), h=lift+z*w*1.6+r.y*.22; if(h<top) continue; top=h;
          float ring=sin(d.x*40.+q*q*1.4); vec2 n2=vec2(-sa,ca)*q+vec2(ca,sa)*(x*x*x*.6+ring*.12); vec3 n=normalize(vec3(n2,z+.15));
          col=mix(vec3(1.,.90,.66),vec3(.78,.57,.30),r.x*r.x)*(.80+.20*ring); col=mix(col,vec3(.62,.30,.16),.35*smoothstep(.3,1.,q*q)); col=mix(col,vec3(.07,.03,.015),smoothstep(.80,.93,x)); col=mix(col,vec3(.30,.17,.10),.5*smoothstep(.5,.0,abs(x+.45))*smoothstep(.55,.0,abs(q)));
          col*=.34+.78*max(0.,dot(n,normalize(vec3(.25,.65,.7))))+lift*.25; sp=pow(max(0.,dot(n,normalize(vec3(.1,.5,.86)))),46.)*.75; } }
      void rotAll(inout vec3 c, inout float sp){
        vec3 N=abs(normalize(cross(dFdx(vW),dFdy(vW)))); bool flatY=N.y>.7; vec2 p=flatY?vW.xz:N.x>N.z*4.?vec2(vW.z,vW.y):vec2(vW.x,vW.y);
        float along=flatY?0.:p.x, drip=flatY?.5:mN(vec2(along*7.,3.))*.6+mN(vec2(along*19.,8.))*.4, hy=clamp(vW.y/${H.toFixed(2)},0.,1.);
        float big=mN(p*1.9+3.7), e=uRot*2.25-.12-.75*smoothstep(.62,.86,big)-.55*mN(p*1.6+uT*.02)-.25*mN(p*6.)-(1.-hy)*(.55+.55*drip); e-=2.6*smoothstep(1.,.72,length((vW-uKeep.xyz)*vec3(1.,.62,1.))/uKeep.w+.25*mN(p*5.)); // how long this spot has been turning. They leave the way out alone
        c*=mix(1.,.30,smoothstep(-.16,.0,e)); sp+=.18*smoothstep(-.16,-.02,e)*smoothstep(.09,.0,e)*smoothstep(.5,.75,mN(p*24.+vec2(0.,uT*.6)));
        if(e<=0.) return; if(!flatY) p.y+=uT*.035; float top=-1.,s=0.; vec3 m=vec3(.045,.022,.012);
        mLay(p*13.+7.3,0.,top,m,s); mLay(p*10.5+3.1,.30,top,m,s); mLay(p*9.,.60,top,m,s); float lump=mN(p*3.3+11.); m*=.40+1.0*smoothstep(.12,.75,lump); s*=lump; float k=smoothstep(0.,.05,e+(top-.4)*.16); c=mix(c,m,k); sp=mix(sp,s,k); }`;

export function dreamMat(params, { floor = false, dyn = null, wall = false, glow = 0, lit = false, view = 0, mist = null, rot = false, eyes = false, vein = false, hair = false, ghost = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true, shadowSide: THREE.DoubleSide, ...params });
  m.defines = { ...m.defines, DREAM: 1 };
  if (floor) m.defines.D_FLOOR = 1;
  if (dyn) m.defines.D_DYN = 1;
  if (wall) m.defines.D_WALL = 1; if (lit) m.defines.D_LIT = 1;
  if (rot) m.defines.D_ROT = 1; // everything this covers can turn to maggots, as far as uRot says
  if (eyes) m.defines.D_EYES = 1; if (vein) m.defines.D_VEIN = 1; // flowers that open, and what runs under the paper
  if (view) m.defines.D_VIEW = view.toFixed(3); // the picture stands well back from the glass, so it slides as you walk; view = its width / height
  if (view && mist) m.defines.D_MIST = `vec3(${mist.map(v => v.toFixed(3))})`; // low cloud drifting between the trees, in this colour
  if (glow) m.defines.D_GLOW = glow.toFixed(2);
  if (hair) m.defines.D_HAIR = 1; // a tight old-lady perm, drawn curl by curl
  if (ghost) { m.defines.D_GHOST = 1; m.transparent = true; m.depthFunc = THREE.LessEqualDepth; } // you can just see the hall through her
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    if (dyn) Object.assign(s.uniforms, dyn);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      #ifdef D_HAIR
      attribute float aHair; varying float vHr; varying vec3 vO;
      #endif
      uniform float uT,uWarp; uniform vec4 uBend; varying vec4 vL; varying vec2 vD; varying vec3 vW;
      #ifndef D_DYN
      attribute vec4 bl; attribute vec2 bd;
      #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vW=(modelMatrix*vec4(transformed,1.)).xyz;
      #ifdef D_HAIR
      vHr=aHair; vO=position;
      #endif
      #ifndef D_DYN
      vL=bl; vD=bd;
      #else
      vL=vec4(0.); vD=vec2(0.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      #ifdef D_HAIR
      varying float vHr; varying vec3 vO;
      vec3 hrH(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
      // x: how high the curl stands here, y: how deep between curls
      vec2 curl(vec3 p){ vec3 c=floor(p), f=fract(p); float a=9., b=9.; vec3 w=vec3(0.); for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec3 g=vec3(float(i),float(j),float(k)), o=g+hrH(c+g)*.8+.1-f; float d=dot(o,o); if(d<a){ b=a; a=d; w=o; } else if(d<b) b=d; } a=sqrt(a); b=sqrt(b); float edge=smoothstep(.0,.30,b-a); float sp=.5+.5*sin(a*21.+atan(w.y,w.x+w.z)*2.); return vec2((1.-a)*1.0*edge+.20*sp*edge,edge); }
      vec2 cuV=vec2(0.,1.);
      #endif
      uniform float uT,uTrip,uWet; uniform vec4 uLampOn; uniform vec3 uLampCol,uDayCol,uAmb; uniform sampler2D uGrid; uniform vec2 uGridSize;
      varying vec4 vL; varying vec2 vD; varying vec3 vW;
      #ifdef D_DYN
      uniform vec4 uDL; uniform vec2 uDD; uniform vec3 uTint;
      #ifdef D_LIT
      uniform vec3 uLD;
      #endif
      #endif${rot ? ROT : ''}${mist ? MIST : ''}${eyes ? EYES : ''}${vein ? VEIN : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #if defined(D_EYES)&&defined(USE_MAP)
        if(uEyes>.001) eyesAll(diffuseColor.rgb,muv);
      #endif
      #ifdef D_VEIN
        if(uVeinA>.001) veinAll(diffuseColor.rgb);
      #endif
      #ifdef D_ROT
        float mSpec=0.; if(uRot>0.) rotAll(diffuseColor.rgb,mSpec);
      #endif`)
      .replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 muv=vMapUv;
        #if defined(D_WALL)||defined(D_FLOOR)
          muv+=uTrip*.02*vec2(sin(vW.y*5.+uT*.6+vW.x*2.)+sin(vW.y*11.-uT*.4),cos((vW.x+vW.z)*4.+uT*.5));
        #endif
        #ifdef D_VIEW
          { vec3 d=vW-cameraPosition; float sg=d.z<0.?1.:-1.; vec2 k=d.xy/max(abs(d.z),.05)*3.; k.x=k.x/(1.+abs(k.x)/14.);
            float h=(vW.y+k.y-1.7)/3.3; muv=vec2(.5+sg*(vW.x+k.x-3.)/(6.6*D_VIEW),.5+.5*h); }
        #endif
        vec4 sampledDiffuseColor=texture2D(map,muv);
        diffuseColor*=sampledDiffuseColor;
        #ifdef D_MIST
          { vec3 d=vW-cameraPosition; vec2 k=d.xy/max(abs(d.z),.05); float t=uT; vec2 a=vW.xy+k*3., b=vW.xy+k*1.3; // one bank among the far trees, one that rolls by nearer the glass
            float f=mstF(vec2(a.x*.42+t*.050,a.y*.95-t*.012)), n=mstF(vec2(b.x*.60-t*.085+9.,b.y*1.35+3.+.3*sin(t*.07)));
            float far=clamp(.05+smoothstep(.38,.82,f)*.80*exp(-max(0.,a.y-.9)*.50),0.,.58), nr=smoothstep(.46,.88,n)*exp(-max(0.,b.y-.9)*1.5)*.55;
            vec3 mc=D_MIST*(.82+.36*f); diffuseColor.rgb=mix(mix(diffuseColor.rgb,mc,far),mc*1.08,nr); }
        #endif
      #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef D_HAIR
        if(vHr>.05){ vec3 hp=vO*88.+.35*sin(vO.yzx*70.); float fw=length(fwidth(hp)), hk=vHr*(1.-smoothstep(.45,1.1,fw)); if(hk>.01){ cuV=curl(hp); float hh=cuV.x*.0042; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt2=dot(sx,r1); vec3 gd=sign(dt2)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize(mix(normal,normalize(max(abs(dt2),1e-9)*normal-gd),hk*.85)); cuV.y=mix(1.,.62+.38*cuV.y,hk); diffuseColor.rgb*=cuV.y*(.86+.26*cuV.x); } }
      #endif`)
      .replace('#include <opaque_fragment>', `
      { vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
        float bmp=clamp(1.+1.3*dot(normal-nonPerturbedNormal,up),.3,1.7);
        #ifdef D_DYN
          float w=.62+.38*dot(normal,up);
          #ifdef D_LIT
          { vec3 ld=normalize((viewMatrix*vec4(uLD,0.)).xyz); float nl=dot(normal,ld); w=.42+.18*dot(normal,up)+1.35*max(0.,nl*.85+.15)+.25*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.)*max(0.,.5+nl); }
          #endif
          vec3 bk=(dot(uDL,uLampOn)*uLampCol+uDD.x*uDayCol)*w+uAmb*(.6+.4*w);
          diffuseColor.rgb*=uTint;
        #else
          vec3 bk=dot(vL,uLampOn)*uLampCol+vD.x*uDayCol+uAmb*vD.y;
        #endif
        #ifndef D_VIEW
        outgoingLight+=diffuseColor.rgb*bk*bmp;
        #endif
        #ifdef D_FLOOR
          vec3 V=normalize(vW-cameraPosition); vec3 R=vec3(V.x,max(-V.y,.04),V.z);
          float gr=sampledDiffuseColor.g;
          vec2 hp=vW.xz+R.xz*(${H.toFixed(2)}/R.y); vec2 dir=normalize(R.xz+1e-4)*.16;
          vec4 g=vec4(0.); for(int i=-2;i<=2;i++) g+=texture2D(uGrid,(hp+dir*float(i))/uGridSize)*.2;
          float fr=.035+.5*pow(1.-max(-V.y,0.),4.);
          outgoingLight+=dot(g,uLampOn)*uLampCol*fr*uWet*(.35+gr)*3.2*smoothstep(16.,4.,length(hp-vW.xz));
        #endif
        #if defined(D_DYN)&&!defined(D_VIEW)
          { float rm=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); outgoingLight+=(diffuseColor.rgb*.75+.06)*bk*rm*(.35+.65*clamp(.5+.5*dot(normal,up),0.,1.))*.75; } // the light that catches the edge of cloth and skin
        #endif
        #ifdef D_GHOST
          { float gf=1.-abs(dot(normalize(normal),normalize(vViewPosition))), ht=vW.y; float dr=.5+.5*sin(vW.y*5.+uT*.8+vW.x*3.)*sin(vW.y*2.3-uT*.5);
            diffuseColor.a*=clamp(mix(.86,.97,gf*gf)*mix(.60,1.,smoothstep(.05,.85,ht))*(.95+.07*dr),0.,1.); outgoingLight+=vec3(.55,.72,.70)*(bk.g+.012)*pow(gf,2.2)*.55; } // very slightly there, less of her towards the floor, and a cold edge
        #endif
        #ifdef D_ROT
          outgoingLight+=mSpec*(bk+.12);
        #endif
        #ifdef D_GLOW
          outgoingLight+=diffuseColor.rgb*float(D_GLOW);
        #endif
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => JSON.stringify(m.defines);
  return m;
}
export const dynUniforms = () => ({ uDL: { value: new THREE.Vector4() }, uDD: { value: new THREE.Vector2(0, 1) }, uTint: { value: new THREE.Color(1, 1, 1) } });

// ---------- geometry batching ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function mtx(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _e.set(r[0], r[1], r[2], 'YXZ'); _q.setFromEuler(_e);
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(...s);
  return new THREE.Matrix4().compose(_v.set(...p), _q, _s);
}
export class Batch {
  constructor(parent = new THREE.Matrix4()) { this.lists = {}; this.stack = [parent]; }
  get top() { return this.stack[this.stack.length - 1]; }
  push(p, r, s) { this.stack.push(this.top.clone().multiply(mtx(p, r, s))); return this; }
  pop() { this.stack.pop(); return this; }
  add(mat, geo, p, r, s, color = 0xffffff, lamp = -1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(_m.copy(this.top).multiply(mtx(p, r, s)));
    const n = g.attributes.position.count;
    if (!g.attributes.color) {
      _c.set(color); const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    g.userData = { lamp };
    (this.lists[mat] ||= []).push(g); return this;
  }
  merged(mat) {
    const L = this.lists[mat]; let n = 0; for (const g of L) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), C = new Float32Array(n * 3), lamp = new Int8Array(n);
    let o = 0;
    for (const g of L) {
      const c = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) T.set(g.attributes.uv.array, o * 2); C.set(g.attributes.color.array, o * 3);
      lamp.fill(g.userData.lamp, o, o + c); o += c;
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    b.setAttribute('uv', new THREE.BufferAttribute(T, 2)); b.setAttribute('color', new THREE.BufferAttribute(C, 3));
    b.userData.lamp = lamp; return b;
  }
}
// rounded box: subdivided cube whose vertices are pulled onto a rounded hull
const rbCache = new Map();
export function rbox(w, h, d, r = 0.03, seg = 2) {
  const key = [w, h, d, r, seg].join(); if (rbCache.has(key)) return rbCache.get(key);
  r = Math.min(r, w / 2, h / 2, d / 2);
  const n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal;
  const half = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], q = [], c = [];
    a.forEach((t, k) => { // remap grid lines so all but the middle strip sits inside the rounded edge
      const idx = Math.round((t + .5) * n), side = idx <= seg ? -1 : 1, f = side < 0 ? 1 - idx / seg : (idx - seg - 1) / seg;
      c[k] = side * half[k]; q[k] = side * Math.tan(f * Math.PI / 4);
    });
    v.set(...q).normalize(); N.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c[0] + v.x * r, c[1] + v.y * r, c[2] + v.z * r);
  }
  rbCache.set(key, g); return g;
}
export function limb(a, b, r1, r2, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(t) * r1 + .0001, -Math.cos(t) * r1)); }
  for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(t) * r2 + .0001, L + Math.sin(t) * r2)); }
  const g = new THREE.LatheGeometry(pts, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate(...a); return g;
}

// ---------- floor plan ----------
// edge states: 6 glass over a low wall; 0 open, 1 wall, 2 window, 3 shut door (never opens), 4 archway, 5 real door
export class Plan {
  constructor(W, D) {
    this.W = W; this.D = D; this.id = new Array(W * D).fill(''); this.forced = new Map();
    this.lamps = []; this.boxes = []; this.doors = []; this.labels = new Map(); this.rails = new Set();
  }
  rect(id, x, z, w, d) { for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) this.id[i + j * this.W] = id; return this; }
  at(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.D ? '' : this.id[x + z * this.W]; }
  // edge 'v',x,z is between (x-1,z) and (x,z); 'h',x,z is between (x,z-1) and (x,z)
  set(o, x, z, state, label) { this.forced.set(o + x + ',' + z, state); if (label !== undefined) this.labels.set(o + x + ',' + z, label); return this; }
  edge(o, x, z) {
    const f = this.forced.get(o + x + ',' + z); if (f !== undefined) return f;
    const a = o === 'v' ? this.at(x - 1, z) : this.at(x, z - 1), b = this.at(x, z);
    return a === b ? 0 : 1;
  }
  sees(s) { return s === 0 || s === 4 || s === 5 || s === 6; }
  // light / sight visibility along the floor plan
  vis(x0, z0, x1, z1) {
    x0 /= CS; z0 /= CS; x1 /= CS; z1 /= CS;
    let cx = Math.floor(x0), cz = Math.floor(z0); const ex = Math.floor(x1), ez = Math.floor(z1);
    const dx = x1 - x0, dz = z1 - z0, sx = Math.sign(dx), sz = Math.sign(dz);
    let tx = dx ? ((sx > 0 ? cx + 1 : cx) - x0) / dx : 9, tz = dz ? ((sz > 0 ? cz + 1 : cz) - z0) / dz : 9;
    const ax = dx ? Math.abs(1 / dx) : 9, az = dz ? Math.abs(1 / dz) : 9;
    for (let n = 0; n < 60 && (cx !== ex || cz !== ez); n++) {
      if (tx < tz) { if (tx > 1) break; if (!this.sees(this.edge('v', sx > 0 ? cx + 1 : cx, cz))) return false; cx += sx; tx += ax; }
      else { if (tz > 1) break; if (!this.sees(this.edge('h', cx, sz > 0 ? cz + 1 : cz))) return false; cz += sz; tz += az; }
    }
    return true;
  }
  lamp(x, z, g = 0, i = 1, y = H - .12, panel = true) { this.lamps.push({ x: x * CS, z: z * CS, y, g, i, panel }); return this; }
  finish() {
    this.wins = [];
    for (let z = 0; z <= this.D; z++) for (let x = 0; x <= this.W; x++) for (const o of 'vh') if (this.edge(o, x, z) === 2) {
      const inner = this.at(x, z) !== '';
      const s = inner ? 1 : -1;
      this.wins.push({ o, x: (o === 'v' ? x : x + .5) * CS, z: (o === 'v' ? z + .5 : z) * CS, nx: o === 'v' ? s : 0, nz: o === 'v' ? 0 : s, y: 1.6 });
    }
    // light that has bounced around: one value per cell, spread through open edges
    const n = this.W * this.D; let g = new Float32Array(n * 5);
    for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) if (this.at(x, z)) {
      const d = this.direct((x + .5) * CS, 1.2, (z + .5) * CS, 0, 0, 0); for (let k = 0; k < 5; k++) g[(x + z * this.W) * 5 + k] = d[k];
    }
    const src = g.slice();
    for (let it = 0; it < 14; it++) {
      const h = new Float32Array(n * 5);
      for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) if (this.at(x, z)) {
        const i = (x + z * this.W) * 5, nb = [];
        if (this.at(x - 1, z) && this.sees(this.edge('v', x, z))) nb.push(i - 5); if (this.at(x + 1, z) && this.sees(this.edge('v', x + 1, z))) nb.push(i + 5);
        if (this.at(x, z - 1) && this.sees(this.edge('h', x, z))) nb.push(i - this.W * 5); if (this.at(x, z + 1) && this.sees(this.edge('h', x, z + 1))) nb.push(i + this.W * 5);
        for (let k = 0; k < 5; k++) { let s = g[i + k] * 2; for (const b of nb) s += g[b + k]; h[i + k] = .30 * src[i + k] + .72 * s / (nb.length + 2); }
      }
      g = h;
    }
    this.gi = g; return this;
  }
  direct(x, y, z, nx, ny, nz) {
    const o = [0, 0, 0, 0, 0], flat = !(nx || ny || nz);
    for (const l of this.lamps) {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 60) continue;
      const d = Math.sqrt(d2), nl = flat ? .5 : Math.max(0, (nx * dx + ny * dy + nz * dz) / d * .85 + .15); if (nl <= 0) continue;
      if (!this.vis(x, z, l.x, l.z)) continue;
      o[l.g] += l.i * 2.3 * nl * Math.max(.2, l.panel ? dy / d : .8) / (d2 + .7);
    }
    for (const w of this.wins) {
      const dx = w.x + w.nx * .05 - x, dy = w.y - y, dz = w.z + w.nz * .05 - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 70) continue;
      const d = Math.sqrt(d2), nl = flat ? .5 : Math.max(0, (nx * dx + ny * dy + nz * dz) / d * .8 + .2), e = -(w.nx * dx + w.nz * dz) / d;
      if (e <= 0 || nl <= 0 || !this.vis(x, z, w.x + w.nx * .1, w.z + w.nz * .1)) continue;
      o[4] += 1.5 * nl * e / (d2 + .8);
    }
    return o;
  }
  bounce(x, z, out) {
    const fx = x / CS - .5, fz = z / CS - .5, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const hx = Math.floor(x / CS), hz = Math.floor(z / CS); let W = 0; out.fill(0);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const cx = ix + i, cz = iz + j; if (!this.at(cx, cz)) continue;
      if ((cx !== hx || cz !== hz) && !this.vis((hx + .5) * CS, (hz + .5) * CS, (cx + .5) * CS, (cz + .5) * CS)) continue;
      const w = (i ? tx : 1 - tx) * (j ? tz : 1 - tz) + 1e-4; W += w; for (let k = 0; k < 5; k++) out[k] += this.gi[(cx + cz * this.W) * 5 + k] * w;
    }
    if (W) for (let k = 0; k < 5; k++) out[k] /= W; return out;
  }
  ao(x, y, z, nx, ny, nz) {
    let a = 1; const f = (d, k) => { if (d < .55) a *= 1 - k * Math.pow(1 - Math.max(0, d) / .55, 2); };
    if (ny < .8) f(y, .5); if (ny > -.8) f(H - y, .4);
    const cx = Math.floor(x / CS), cz = Math.floor(z / CS), ux = x - cx * CS, uz = z - cz * CS;
    if (Math.abs(nx) < .8) { if (!this.sees(this.edge('v', cx, cz))) f(ux, .45); if (!this.sees(this.edge('v', cx + 1, cz))) f(CS - ux, .45); }
    if (Math.abs(nz) < .8) { if (!this.sees(this.edge('h', cx, cz))) f(uz, .45); if (!this.sees(this.edge('h', cx, cz + 1))) f(CS - uz, .45); }
    return a;
  }
  bake(geo) {
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, n = P.length / 3, lamp = geo.userData.lamp;
    const bl = new Float32Array(n * 4), bd = new Float32Array(n * 2), b = new Float32Array(5), memo = new Map();
    for (let i = 0; i < n; i++) {
      if (lamp[i] >= 0) { bl[i * 4 + lamp[i]] = 3.4; continue; }
      const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3] + nx * .07, y = P[i * 3 + 1] + ny * .05, z = P[i * 3 + 2] + nz * .07;
      const key = Math.round(x * 30) + '|' + Math.round(y * 30) + '|' + Math.round(z * 30) + '|' + Math.round(nx * 3) + Math.round(ny * 3) + Math.round(nz * 3);
      let r = memo.get(key);
      if (!r) {
        const d = this.direct(x, y, z, nx, ny, nz); this.bounce(x, z, b); const a = this.ao(x, y, z, nx, ny, nz);
        r = [0, 0, 0, 0, 0, a]; for (let k = 0; k < 5; k++) r[k] = (d[k] + b[k] * .62) * a; memo.set(key, r);
      }
      bl.set(r.slice(0, 4), i * 4); bd[i * 2] = r[4]; bd[i * 2 + 1] = r[5];
    }
    geo.setAttribute('bl', new THREE.BufferAttribute(bl, 4)); geo.setAttribute('bd', new THREE.BufferAttribute(bd, 2)); return geo;
  }
  sample(x, y, z, u) { // light for things that move
    if (!this.at(Math.floor(x / CS), Math.floor(z / CS))) return;
    const d = this.direct(x, y, z, 0, 0, 0), b = this.bounce(x, z, new Float32Array(5));
    u.uDL.value.set(d[0] + b[0] * .6, d[1] + b[1] * .6, d[2] + b[2] * .6, d[3] + b[3] * .6); u.uDD.value.set(d[4] + b[4] * .6, .8);
  }
  gridTex() {
    const k = 8, w = this.W * k, h = this.D * k, a = new Uint8Array(w * h * 4), px = CS / k;
    for (const l of this.lamps) if (l.panel) {
      for (let z = l.z - .34; z < l.z + .34; z += px) for (let x = l.x - .62; x < l.x + .62; x += px) {
        const i = Math.floor(x / px) + Math.floor(z / px) * w; if (i >= 0 && i < w * h) a[i * 4 + l.g] = 255;
      }
    }
    const t = new THREE.DataTexture(a, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  solid(o, x, z) { const s = this.edge(o, x, z); if (s === 5) { const d = this.doors.find(d => d.o === o && d.x === x && d.z === z); return !d || d.open < .55; } return s === 1 || s === 2 || s === 3 || s === 6; }
  // push a circle out of walls and furniture
  collide(p, r) {
    for (let it = 0; it < 3; it++) {
      const cx = Math.floor(p.x / CS), cz = Math.floor(p.z / CS);
      for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) for (const o of 'vh') {
        const x = cx + i, z = cz + j; if (!this.solid(o, x, z)) continue;
        const ax = x * CS, az = z * CS, qx = o === 'h' ? Math.min(Math.max(p.x, ax), ax + CS) : ax, qz = o === 'v' ? Math.min(Math.max(p.z, az), az + CS) : az;
        this.push(p, qx, qz, r + .07);
      }
      for (const b of this.boxes) this.push(p, Math.min(Math.max(p.x, b[0]), b[2]), Math.min(Math.max(p.z, b[1]), b[3]), r);
    }
  }
  push(p, qx, qz, r) { const dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz); if (d < r && d > 1e-5) { p.x = qx + dx / d * r; p.z = qz + dz / d * r; } }
  path(ax, az, bx, bz) { // next cells from a to b
    const W = this.W, s = Math.floor(bx / CS) + Math.floor(bz / CS) * W, e = Math.floor(ax / CS) + Math.floor(az / CS) * W, prev = new Map([[s, -1]]), q = [s];
    while (q.length) {
      const c = q.shift(); if (c === e) break; const x = c % W, z = (c - x) / W;
      const go = (o, ex, ez, n) => { const t = this.edge(o, ex, ez); if ((t === 0 || t === 4 || t === 5) && !prev.has(n) && this.id[n]) { prev.set(n, c); q.push(n); } };
      go('v', x, z, c - 1); go('v', x + 1, z, c + 1); go('h', x, z, c - W); go('h', x, z + 1, c + W);
    }
    const out = []; let c = prev.get(e); if (c === undefined) return null;
    while (c !== -1 && c !== undefined) { out.push([(c % W + .5) * CS, (Math.floor(c / W) + .5) * CS]); c = prev.get(c); } return out;
  }
}

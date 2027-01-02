# garments: cut from the body's distance field, sewn a little wide, dropped on the body as cloth, then thickened
import bpy,numpy as np,sys,time
from scipy.ndimage import gaussian_filter,map_coordinates
from skimage.measure import marching_cubes
from mesh import *;from warp import KN,AN,EL,WR,SH,HI
RES0=.0042;t0=time.time();q=np.load('vol.npz');D,lo,H=q['D'].astype(float),q['lo'],float(q['H']);n=D.shape
X,Y,Z=np.meshgrid(*[lo[i]+H*np.arange(n[i]) for i in range(3)],indexing='ij');AX=np.abs(X);ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def leg(x,y,z):  # how far down the leg (0 hip, 1 knee, 2 ankle), measured along it
    a=np.array([.125,.475]);return None
G=sys.argv[1];FR=int(sys.argv[2]) if len(sys.argv)>2 else 30
ax_=np.array([.3,-.954])   # the way the thigh goes, in the front view
LEGY=lambda ax,y:y-.31*(ax-.125)
slv=(EL-SH)/np.linalg.norm(EL-SH);ALONG=lambda ax,y,z:(ax-SH[0])*slv[0]+(y-SH[1])*slv[1]+(z-SH[2])*slv[2]
FA=(WR-EL)/np.linalg.norm(WR-EL);LUA=np.linalg.norm(EL-SH);ARM=lambda ax,y,z:np.where(ALONG(ax,y,z)<LUA,ALONG(ax,y,z),LUA+np.maximum(0,(ax-EL[0])*FA[0]+(y-EL[1])*FA[1]+(z-EL[2])*FA[2]));LFA=np.linalg.norm(WR-EL);print('arm',LUA,LFA)
if G=='boxer':
    E=.0045+.0*Y;sig=1.6;res=1;cut=lambda ax,y,z:np.minimum(LEGY(ax,y)-.466,(.700-.05*np.maximum(z,0)+.02*np.maximum(-z,0))-y);SHR=-.015;PIN=lambda ax,y,z:y>.672;IT=dict(t=12,c=12,b=.02)
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def tube(A,B,ra,rb):
    d=B-A;t=np.clip(((AX-A[0])*d[0]+(Y-A[1])*d[1]+(Z-A[2])*d[2])/(d@d),0,1.3);return np.sqrt((AX-A[0]-t*d[0])**2+(Y-A[1]-t*d[1])**2+((Z-A[2]-t*d[2])/1.06)**2)-(ra+(rb-ra)*t)
if G in('jeans','tee','long','tank','shorts','hoodie'):
    a_=np.array([.178,.30,.012]);b_=np.array([.196,.05,.036]);TB=tube(a_,b_,.066,.066);JD=np.where(Y<.17,TB,smin(D,TB,.03)) if G=='jeans' else D
if G=='jeans':
    # the trouser leg falls over the shoe
    from scipy.spatial import cKDTree
    sh=np.load('shoe_hi.npz');kp=sh['part']!=3;W_=lambda P:P[:,:1]*sh['O']+P[:,1:2]*np.array([0,1,0])+P[:,2:]*sh['F'];sp=W_(sh['v'][kp])+sh['Og'];sn=W_(sh['n'][kp]);tr=cKDTree(sp);m=(Y<.24)&(AX>.08);qq=np.stack([AX[m],Y[m],Z[m]],1);dd,ii=tr.query(qq,k=3);sd=((qq[:,None]-sp[ii])*sn[ii]).sum(2).mean(1);sd=np.where(dd[:,0]>.03,dd[:,0],sd);SHO=np.full(D.shape,.08);SHO[m]=sd;SHO=gaussian_filter(SHO,1.);JD=smin(JD,np.maximum(SHO,.055-Y),.022)
    D0=D;D=JD;E=.004+.005*ss(.66,.50,Y)+.006*ss(.42,.25,Y);sig=2.6;cut=lambda ax,y,z:np.minimum(y-.070-.16*np.clip((z-.03)*.82+(ax-.19)*.57,0,.1),(.690+.03*np.maximum(-z,0))-y);SHR=-.03;PIN=lambda ax,y,z:y>.655;IT=dict(t=14,c=10,b=2.)
if G=='tee':
    E=.008+.010*ss(.90,.72,Y)+.007*ss(.05,.13,ALONG(AX,Y,Z))*(AX>.22);sig=2.4;cut=lambda ax,y,z:np.minimum(np.minimum(y-.580,.098-ALONG(ax,y,z)+10*(ax<.2)*1.0),np.maximum(np.sqrt(ax**2+(y-1.052)**2+((z-.010)/1.0)**2)-.104,.996-.34*np.clip(z+.06,0,.2)-y));SHR=-.032;PIN=lambda ax,y,z:np.maximum(np.sqrt(ax**2+(y-1.052)**2+(z-.010)**2)-.104,.996-.34*np.clip(z+.06,0,.2)-y)<.014;IT=dict(t=12,c=8,b=.8)
NK=lambda ax,y,z,r=.104,b=.996:np.maximum(np.sqrt(ax**2+(y-1.052)**2+(z-.010)**2)-r,b+.024*ss(-.03,-.075,z)-.34*np.clip(z+.06,0,.2)-y)
if G=='long':
    al=ARM(AX,Y,Z)*(AX>.2);E=.008+.009*ss(.90,.72,Y)+.004*ss(.05,.13,al)-.003*ss(LUA+LFA-.05,LUA+LFA+.0,al);sig=2.4;cut=lambda ax,y,z:np.minimum(np.minimum(y-.580,LUA+LFA+.016-ARM(ax,y,z)*(ax>.2)),NK(ax,y,z));SHR=-.012;PIN=lambda ax,y,z:(NK(ax,y,z)<.014)|(ARM(ax,y,z)*(ax>.2)>LUA+LFA-.012);IT=dict(t=12,c=8,b=2.)
if G=='hoodie':
    al=ARM(AX,Y,Z)*(AX>.2);E=.013+.010*ss(.92,.76,Y)*ss(.60,.66,Y)+.007*ss(.05,.13,al)*ss(LUA+LFA-.02,LUA+LFA-.06,al)-.004*ss(LUA+LFA-.06,LUA+LFA-.02,al);sig=3.0;cut=lambda ax,y,z:np.minimum(np.minimum(y-.600,LUA+LFA+.020-ARM(ax,y,z)*(ax>.2)),NK(ax,y,z,.108,.990));SHR=-.012;PIN=lambda ax,y,z:(NK(ax,y,z)<.014)|(ARM(ax,y,z)*(ax>.2)>LUA+LFA-.014)|(y<.622);IT=dict(t=16,c=12,b=4.)
if G=='tank':
    AH=lambda ax,y,z:np.maximum(.1665-.16*np.exp(-((y-.93)/.05)**2)*0-ax-.55*np.maximum(0,.845-y)*-1,.80-y)   # the arm holes
    SC=lambda ax,y,z:np.maximum((np.hypot(ax/.098,(y-1.055-.0*z)/(.092+.062*ss(.0,.06,z)))-1)*.1,.8-y)
    E=.006+.009*ss(.90,.72,Y);sig=2.2;cut=lambda ax,y,z:np.minimum(np.minimum(y-.580,AH(ax,y,z)),SC(ax,y,z));SHR=-.02;PIN=lambda ax,y,z:(y>.945);IT=dict(t=12,c=8,b=.8)
if G=='shorts':
    E=.008+.016*ss(.62,.42,Y);sig=2.8;cut=lambda ax,y,z:np.minimum(LEGY(ax,y)-.345,(.690+.03*np.maximum(-z,0))-y);SHR=-.03;PIN=lambda ax,y,z:y>.655;IT=dict(t=14,c=10,b=2.)
S=gaussian_filter(D,sig)-E
v,f,_,_=marching_cubes(S,0,spacing=(H,H,H));v=v+lo;f=f[:,::-1];nn=vnormals(v,f)
g=np.stack([map_coordinates(a,((v-lo)/H).T,order=1) for a in np.gradient(S)],1)
if (nn*g).sum()<0:f=f[:,::-1]
V,T,_=clip(v,f,cut(np.abs(v[:,0]),v[:,1],v[:,2]),{});c=comps(T,len(V));b=np.bincount(c);k=c==b.argmax();V,T,_=compact(V,T[k[T].all(1)],{});print(G,len(V),len(T),[len(l) for l in loops(T)][:6],time.time()-t0)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;Z2=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1);Y2=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1)
def obj(name,V,T):
    me=bpy.data.meshes.new(name);me.from_pydata(Z2(V).tolist(),[],T.tolist());me.update();me.shade_smooth();o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o
o=obj('cloth',V,T);import bmesh
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=RES0);bmesh.ops.dissolve_degenerate(bm,dist=.0004,edges=bm.edges);bmesh.ops.triangulate(bm,faces=bm.faces);bmesh.ops.beautify_fill(bm,faces=bm.faces,edges=bm.edges);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(o.data);bm.free();o.data.update();o.data.shade_smooth()
V=Y2(np.array([x.co[:] for x in o.data.vertices]));T=np.array([p.vertices[:] for p in o.data.polygons]);print('even',len(V),len(T))
# an even net of points
bpy.context.view_layer.objects.active=o;o.select_set(True)
m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,(.9*1.0)/1);o.modifiers.remove(m)
if FR:
    sv,sf,_,_=marching_cubes(gaussian_filter((D-.011*ss(.74,.69,Y)) if G in('tee','long','tank','hoodie') else D,.8)[::2,::2,::2],-.001,spacing=(2*H,)*3);sv=sv+lo;gn=vnormals(sv,sf);gg=np.stack([map_coordinates(a,((sv-lo)/H).T,order=1) for a in np.gradient(D)],1)
    if (gn*gg).sum()<0:sf=sf[:,::-1]
    body=obj('body',sv,sf);cm=body.modifiers.new('c','COLLISION');body.collision.thickness_outer=.0025;body.collision.thickness_inner=.02;body.collision.cloth_friction=8
    from skimage.measure import marching_cubes as _m
    me=o.data;co=Y2(np.array([x.co[:] for x in me.vertices]));pin=o.vertex_groups.new(name='pin');pin.add(np.where(PIN(np.abs(co[:,0]),co[:,1],co[:,2]))[0].tolist(),1,'REPLACE')
    cl=o.modifiers.new('cl','CLOTH');s=cl.settings;s.quality=6;s.mass=.15;s.tension_stiffness=s.compression_stiffness=IT['t'];s.shear_stiffness=IT['c'];s.bending_stiffness=IT['b'];s.shrink_min=SHR;s.vertex_group_mass='pin';s.pin_stiffness=1;s.air_damping=2;s.tension_damping=s.compression_damping=10
    cl.collision_settings.distance_min=.002;cl.collision_settings.use_self_collision=False;cl.collision_settings.collision_quality=2;cl.point_cache.frame_start=1;cl.point_cache.frame_end=FR
    sc.frame_start=1;sc.frame_end=FR
    for fr in range(1,FR+1):
        sc.frame_set(fr)
        if fr%10==0:print('frame',fr,time.time()-t0,flush=True)
dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.to_mesh();R=Y2(np.array([x.co[:] for x in me.vertices]));np.savez('/tmp/w/new/g_%s.npz'%G,V=R,T=T,V0=V);print('moved',np.linalg.norm(R-V,axis=1).max(),time.time()-t0)

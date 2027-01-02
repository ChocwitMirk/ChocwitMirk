import json,struct,numpy as np,io
class GLB:
    def __init__(s):s.b=b'';s.v=[];s.a=[];s.m=[];s.mat=[];s.img=[];s.tex=[];s.nodes=[]
    def view(s,d,t=None):
        while len(s.b)%4:s.b+=b'\0'
        s.v.append({k:v for k,v in dict(buffer=0,byteOffset=len(s.b),byteLength=len(d),target=t).items() if v is not None});s.b+=d;return len(s.v)-1
    def acc(s,x,ct,ty,norm=False,t=34962):
        x=np.ascontiguousarray(x);q=dict(bufferView=s.view(x.tobytes(),t),componentType=ct,count=len(x),type=ty)
        if norm:q['normalized']=True
        if ty=='VEC3' and ct==5126:q['min']=x.min(0).tolist();q['max']=x.max(0).tolist()
        s.a.append(q);return len(s.a)-1
    def mesh(s,name,V,N,T,uv=None,J=None,W=None,extra=None,C=None,morph=None,cov=None,G=None):
        at=dict(POSITION=s.acc(V.astype('<f4'),5126,'VEC3'))
        n=np.clip(np.round(N*127),-127,127).astype(np.int8);at['NORMAL']=s.acc(np.c_[n,np.zeros(len(n),np.int8)],5120,'VEC3',True);s.v[s.a[-1]['bufferView']]['byteStride']=4
        if G is not None:at['TANGENT']=s.acc(np.clip(np.round(G*127),-127,127).astype(np.int8),5120,'VEC4',True)
        if uv is not None:at['TEXCOORD_0']=s.acc(np.clip(np.round(uv*65535),0,65535).astype('<u2'),5123,'VEC2',True)
        if J is not None:
            at['JOINTS_0']=s.acc(J.astype(np.uint8),5121,'VEC4');w=np.round(W*255).astype(int);w[:,0]+=255-w.sum(1);at['WEIGHTS_0']=s.acc(w.astype(np.uint8),5121,'VEC4',True)
        if C is not None:at['COLOR_0']=s.acc(np.round(np.c_[C,np.ones(len(C))]*255).astype(np.uint8),5121,'VEC4',True)
        if cov is not None:at['_COVER']=s.acc(np.c_[cov,cov*0,cov*0,cov*0].astype(np.uint8),5121,'VEC4')
        ix=T.astype('<u2') if len(V)<65536 else T.astype('<u4');p=dict(attributes=at,indices=s.acc(ix.ravel(),5123 if len(V)<65536 else 5125,'SCALAR',False,34963))
        if morph is not None:p['targets']=[dict(POSITION=s.acc(m.astype('<f4'),5126,'VEC3')) for m in morph]
        s.m.append(dict(name=name,primitives=[p]));s.nodes.append(dict(name=name,mesh=len(s.m)-1,**({'extras':extra} if extra else {})))
    def image(s,name,data,mime):s.img.append(dict(name=name,mimeType=mime,bufferView=s.view(data)))
    def save(s,f,extras):
        while len(s.b)%4:s.b+=b'\0'
        j=dict(asset=dict(version='2.0',generator='GCA man',extras=extras),scene=0,scenes=[dict(nodes=list(range(len(s.nodes))))],nodes=s.nodes,meshes=s.m,accessors=s.a,bufferViews=s.v,buffers=[dict(byteLength=len(s.b))])
        if s.img:j['images']=s.img
        q=json.dumps(j,separators=(',',':')).encode();q+=b' '*(-len(q)%4);open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(q)+len(s.b))+struct.pack('<II',len(q),0x4E4F534A)+q+struct.pack('<II',len(s.b),0x004E4942)+s.b)

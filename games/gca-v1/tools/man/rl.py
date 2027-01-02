# small render helper: studio(objs...) then shot(path,w,h,cam,look,ortho/fov)
import bpy,math
from mathutils import Vector
def studio(spp=24,sky=.55,bg=(.36,.38,.44)):
    sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=spp;c.use_denoising=True
    try:c.denoiser='OPENIMAGEDENOISE'
    except Exception as e:print(e)
    c.max_bounces=4
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;n=w.node_tree.nodes['Background'];n.inputs[0].default_value=(*[b*.9 for b in bg],1);n.inputs[1].default_value=sky*1.6
    def area(loc,size,e,col):
        l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=size;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector((0,0,.9))-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
    area((-2.2,-2.8,3.6),1.2,140,(1,.95,.88));area((3,-2.6,1.6),2.5,35,(.9,.95,1));area((1.5,3,2.6),1.5,90,(.95,.97,1))
    sc.view_settings.view_transform='Standard'
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(cam);sc.camera=cam
def mat(name,col,rough=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;return m
def shot(path,w,h,loc,look,ortho=None,fov=30):
    sc=bpy.context.scene;c=sc.camera;c.location=loc;c.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();d=c.data
    if ortho:d.type='ORTHO';d.ortho_scale=ortho
    else:d.type='PERSP';d.angle=math.radians(fov);d.sensor_fit='AUTO'
    sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.resolution_percentage=100;sc.render.filepath=path;sc.render.image_settings.file_format='JPEG';bpy.ops.render.render(write_still=True)

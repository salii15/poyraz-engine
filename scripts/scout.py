"""Run with Blender 5.2 --background --factory-startup --python scripts/scout.py."""
from pathlib import Path
from math import pi, sin, cos
import bpy

out = Path(__file__).resolve().parents[1] / 'examples'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
materials, parts = {}, []
for label, hexcode in zip(('cloth','armor','rubber','visor','tape','canvas','steel'),
                          ('364238','858865','171f23','1399b5','ffad32','625d43','879494')):
    mat = bpy.data.materials.new(label)
    mat.diffuse_color = [pow(c/255, 2.2) for c in bytes.fromhex(hexcode)] + [1]
    mat.metallic = .58 if label in ('visor','steel') else .08
    mat.roughness = .18 if label == 'visor' else .67
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Metallic'].default_value = mat.metallic
    shader.inputs['Roughness'].default_value = mat.roughness
    materials[label] = mat

bones = {}
def joint(name, parent, x, z):
    bones[name] = (parent,x,z)
    return name

def panel(j, mat, x, y, z, w, d, h, bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    ob = bpy.context.object
    ob.dimensions = w,d,h
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    mod = ob.modifiers.new('Edge','BEVEL')
    mod.width = min(bevel, min(w,d,h)*.42)
    mod.segments = 2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.data.materials.append(materials[mat])
    ob.vertex_groups.new(name=j).add(range(len(ob.data.vertices)), 1, 'REPLACE')
    parts.append(ob)

hip = joint('Pelvis',None,0,.91)
spine = joint('Chest',hip,0,1)
head = joint('Helm',spine,0,1.49)
panel(hip,'cloth',0,0,.945,.39,.26,.21,.07)
panel(hip,'rubber',0,0,1.01,.42,.28,.075)
panel(hip,'steel',0,-.15,1.01,.1,.025,.065)
panel(spine,'cloth',0,0,1.25,.44,.28,.48,.08)
panel(spine,'armor',0,-.06,1.3,.4,.25,.36,.045)
panel(spine,'rubber',0,0,1.49,.25,.24,.14)
panel(spine,'canvas',0,.193,1.27,.395,.22,.485,.055)
panel(spine,'armor',0,.29,1.3,.32,.095,.28)
panel(spine,'tape',0,.34,1.35,.16,.012,.034)
panel(spine,'rubber',.146,.21,1.59,.015,.015,.35)
for i in range(3):
    panel(spine,'canvas',(i-1)*.127,-.19,1.19,.115,.095,.163)
panel(head,'rubber',0,-.015,1.64,.31,.32,.323,.104)
panel(head,'visor',0,-.159,1.683,.302,.101,.116,.042)
panel(head,'armor',0,0,1.79,.375,.39,.206,.085)
panel(head,'armor',0,-.149,1.755,.36,.16,.042)
panel(head,'cloth',0,-.154,1.558,.18,.084,.093)
for sign,side in ((1,'L'),(-1,'R')):
    x = sign*.115
    leg = joint('Thigh'+side,hip,x,.915)
    calf = joint('Shin'+side,leg,x,.51)
    foot = joint('Boot'+side,calf,x,.115)
    panel(leg,'cloth',x,0,.709,.202,.23,.478,.06)
    panel(leg,'canvas',x*1.82,-.004,.739,.082,.17,.187)
    panel(calf,'cloth',x,0,.325,.166,.187,.424,.044)
    panel(calf,'armor',x,-.087,.466,.167,.105,.19,.038)
    panel(calf,'rubber',x,0,.183,.181,.204,.14)
    panel(foot,'rubber',x,-.051,.084,.19,.318,.162,.05)
    panel(foot,'cloth',x,-.051,.03,.195,.329,.055)
    x = sign*.299
    arm = joint('Arm'+side,spine,x,1.395)
    hand = joint('Forearm'+side,arm,x,1.085)
    panel(arm,'cloth',x,0,1.245,.154,.191,.395,.06)
    panel(arm,'armor',x,0,1.353,.18,.222,.2,.055)
    panel(arm,'tape',x,0,1.21,.16,.194,.043)
    panel(hand,'cloth',x,0,.973,.144,.162,.281,.05)
    panel(hand,'rubber',x,0,.786,.145,.175,.177,.052)
    panel(head,'cloth',sign*.163,0,1.647,.065,.152,.175)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
body = bpy.context.object
body.name = 'Scout'
rig = bpy.data.objects.new('ScoutRig', bpy.data.armatures.new('Rig'))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for name,(parent,x,z) in bones.items():
    b = rig.data.edit_bones.new(name)
    b.head,b.tail = (x,0,z),(x,0,z+.1)
    if parent:
        b.parent = rig.data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
body.parent = rig
body.modifiers.new('Skin','ARMATURE').object = rig
ad = rig.animation_data_create()
for label,frames in [('Idle',90),('Walk',30),('Run',20),('Jump',26)]:
    action = bpy.data.actions.new('AN_'+label)
    ad.action = action
    run = label == 'Run'
    for f in range(frames+1):
        a = f/frames*pi*2
        air = sin(a/2) if label == 'Jump' else 0
        move = 1 if label in ('Walk','Run') else 0
        rot = {'Helm':-.05*sin(a),'Chest':.24 if run else .06+.085*air,'Pelvis':0}
        for s,side in ((1,'L'),(-1,'R')):
            phase = s*cos(a)*move
            flex = max(0,s*sin(a))*move
            knee = .07 + flex*(1.52 if run else .8) + air*(1+s*.33)
            rot['Thigh'+side] = phase*(.79 if run else .48)+knee*.37+air*(.49+s*.3)
            rot['Shin'+side] = -knee
            rot['Boot'+side] = -rot['Thigh'+side]+knee*.72
            rot['Arm'+side] = -phase*(.95 if run else .54)-.25+.03*sin(a)-air*s*.82
            rot['Forearm'+side] = (1.27 if run else .42)+air*.69
        for name,value in rot.items():
            p = rig.pose.bones[name]
            p.rotation_mode = 'XYZ'
            p.rotation_euler = value,0,(.13*sin(a)*move if name=='Chest' else 0)
            p.keyframe_insert(data_path='rotation_euler',frame=f)
        pelvis = rig.pose.bones['Pelvis']
        pelvis.location = (.021*sin(a)*move,.007*sin(a) - (.045 if run else .042)*move*cos(2*a),0)
        pelvis.keyframe_insert(data_path='location',frame=f)
    ad.action = None
    track = ad.nla_tracks.new()
    track.name = action.name
    track.strips.new(action.name,0,action)
scene.frame_start = 0
scene.frame_end = 90
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(out/'Scout.glb'),export_animation_mode='NLA_TRACKS')
bpy.ops.export_scene.fbx(filepath=str(out/'Scout.fbx'),add_leaf_bones=False,bake_anim_use_nla_strips=True,bake_anim_use_all_actions=False)

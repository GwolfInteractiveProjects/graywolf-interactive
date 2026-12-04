import bpy, json, math, sys, os
argv = sys.argv[sys.argv.index("--")+1:]
data = json.load(open(argv[0])); out = argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
# depth (extrude half-thickness), forward offset
# every piece shares one plane and one thickness: a single flat badge
CFG = {i: (0.05, 0.0) for i in range(1, 8)}
metal = bpy.data.materials.new("metal")
eyem = bpy.data.materials.new("eye")
def make(name, loops, depth, off, bevel, mat):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 2; cu.resolution_u = 1
    for l in loops:
        sp = cu.splines.new('POLY'); sp.points.add(len(l)-1)
        for i,(x,y) in enumerate(l): sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob)
    ob.rotation_euler = (math.pi/2, 0, 0); ob.location = (0, -off, 0)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.active_object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.mesh.quads_convert_to_tris()  # keep ngon fills triangulated deterministically
    bpy.ops.object.mode_set(mode='OBJECT')
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
    flat = lambda f: abs(f.normal.y) > 0.999
    for ed in bm.edges:
        fs = ed.link_faces
        if len(fs) != 2: continue
        a, b = fs
        if flat(a) != flat(b) or a.normal.length < 1e-6 or b.normal.length < 1e-6 or a.normal.angle(b.normal) > math.radians(48):
            ed.smooth = False
        else:
            ed.smooth = True
    for f in bm.faces: f.smooth = True
    bm.to_mesh(ob.data); bm.free()
    ob.data.materials.append(mat)
    return ob
total=0
for p in data['parts']:
    d,off = CFG.get(p['id'],(0.04,0.05))
    ob = make(f"part_{p['id']}", p['loops'], d, off, 0.012, metal)
    total += len(ob.data.vertices)
    print(ob.name, len(ob.data.vertices), len(ob.data.polygons))
# the eye is carved: an almond socket cut into the head, the glowing iris set into its floor
d,off = CFG[4]
front = off + d + 0.012
SOCKET = 0.03
head = bpy.data.objects['part_4']
cut = make("socket", data['socket'], 0.05, front - SOCKET + 0.05, 0.0, metal)
mod = head.modifiers.new('carve', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cut; mod.solver = 'EXACT'
bpy.context.view_layer.objects.active = head
for o in bpy.context.selected_objects: o.select_set(False)
head.select_set(True)
bpy.ops.object.modifier_apply(modifier='carve')
bpy.data.objects.remove(cut)
import bmesh
bm = bmesh.new(); bm.from_mesh(head.data); bm.normal_update()
flat = lambda f: abs(f.normal.y) > 0.999
for ed in bm.edges:
    fs = ed.link_faces
    if len(fs) != 2: continue
    a, b = fs
    ed.smooth = not (flat(a) != flat(b) or a.normal.length < 1e-6 or b.normal.length < 1e-6 or a.normal.angle(b.normal) > math.radians(48))
for f in bm.faces: f.smooth = True
bm.to_mesh(head.data); bm.free()
print('head carved', len(head.data.vertices))
e = make("eye", data['eye'], 0.005, front - SOCKET + 0.005 + 0.004 + 0.002, 0.004, eyem)
print('eye', len(e.data.vertices), 'total', total)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True,
    export_texcoords=False, export_normals=True, export_materials='PLACEHOLDER',
    export_draco_mesh_compression_enable=False, export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.splitext(out)[0]+'.blend')
print('size', os.path.getsize(out))

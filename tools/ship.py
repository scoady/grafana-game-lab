"""Run in a new background Blender process, never over an open artist's scene."""
from pathlib import Path
from math import pi, sin, cos
import bpy

if not bpy.app.background:
    raise RuntimeError("Run blender --background --factory-startup --python tools/ship.py")
bpy.ops.wm.read_factory_settings(use_empty=True)

# Linear RGB. The browser can tint all parts with the 'paint' material.
palette = {
    "paint": (1, .16, .018), "carbon": (.013, .022, .043),
    "pearl": (.86, .83, .78), "glass": (.017, .105, .16),
    "steel": (.09, .12, .19), "ion": (.13, .92, 1), "ember": (1, .23, .038)
}
materials = {}
for key, color in palette.items():
    materials[key] = bpy.data.materials.new(key)
    materials[key].diffuse_color = (*color, 1)
    materials[key].use_nodes = True
    bsdf = materials[key].node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)


def part(name, material, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(materials[material])


# snippet:body
def hull(name, material, sections, sides=8):
    # Each station defines center X, forward Y, center Z, width and height radii.
    vertices = []
    for x, y, z, w, h in sections:
        for i in range(sides):
            a = (i + .5) * 2 * pi / sides
            vertices.append((x + w * cos(a), y, z + h * sin(a)))
    faces = [list(range(sides))]
    for row in range(len(sections) - 1):
        for i in range(sides):
            a, b = row * sides + i, row * sides + (i + 1) % sides
            faces.append([a, a + sides, b + sides, b])
    faces.append(list(reversed(range(len(vertices) - sides, len(vertices)))))
    part(name, material, vertices, faces)
# end:body


hull("Fuselage", "carbon", [(0,-1.2,0,.3,.18),(0,-.35,0,.56,.33),(0,.65,0,.42,.27),(0,2,0,.04,.04)])
hull("Nose", "pearl", [(0,-.35,.1,.51,.31),(0,.6,.08,.425,.29),(0,2.3,0,.018,.018)])
hull("Cockpit", "glass", [(0,-.65,.28,.31,.11),(0,-.18,.35,.37,.29),(0,.31,.34,.3,.23),(0,1,.21,.06,.04)])
hull("Canopy trim", "ion", [(0,-.63,.4,.035,.02),(0,-.18,.623,.035,.02),(0,.32,.55,.035,.02),(0,.78,.34,.02,.02)])
hull("Spine", "paint", [(0,-1.5,.14,.12,.1),(0,-.7,.18,.37,.22),(0,-.38,.18,.37,.2)])
for sign in [-1, 1]:
    def wing(name, mat, points, t):
        top = [(x*sign,y,z) for x,y,z in points]
        n = len(top)
        faces = [list(range(n)),list(reversed(range(n,2*n)))]
        for i in range(n):
            j = (i+1)%n
            faces.append([i, i+n, j+n, j])
        if sign == -1:
            faces = [list(reversed(f)) for f in faces]
        part(name, mat, top + [(x,y,z-t) for x,y,z in top], faces)

    wing("Swept delta", "paint", [(.21,-.95,.09),(2.05,-1.34,.22),(1.87,-.87,.21),(.26,1.2,.11)], .125)
    wing("Racing stripe", "pearl", [(.42,-.68,.12),(1.96,-1.12,.24),(1.93,-.97,.25),(.44,-.27,.14)], .016)
    wing("Wingtip", "carbon", [(1.88,-1.3,.29),(2.15,-1.57,.53),(2,-.75,.47),(1.79,-.64,.18)], .093)
    x = .695 * sign
    hull("Turbine", "steel", [(x,-1.43,0,.24,.24),(x,-1.12,0,.32,.33),(x,.31,0,.2,.21)])
    hull("Cowling", "paint", [(x,-1.1,.07,.33,.31),(x,-.3,.1,.29,.25),(x,.66,.05,.08,.09)])
    hull("Exhaust", "ion", [(x,-1.45,0,.178,.178),(x,-1.42,0,.178,.178)], 12)
    hull("Fin", "carbon", [(x*1.31,-1.4,.69,.034,.17),(x*1.17,-.91,.39,.069,.44),(x,-.1,.24,.08,.07)], 4)
    hull("Beacon", "ember", [(x*1.32,-1.42,.79,.044,.045),(x*1.17,-.92,.71,.05,.05)], 4)

target = Path(__file__).resolve().parents[1] / "assets" / "kestrel.glb"
bpy.ops.export_scene.gltf(filepath=str(target), export_format="GLB", export_yup=True,
                          export_cameras=False, export_lights=False, export_animations=False)
assert target.read_bytes().startswith(b"glTF")
print("Kestrel exported", target.stat().st_size, "bytes")

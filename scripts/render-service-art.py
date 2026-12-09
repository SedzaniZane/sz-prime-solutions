"""Render the SZ Prime website illustrations.

Run from the repository root:
blender -b -t 4 -P scripts/render-service-art.py -- /path/to/output
"""

import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def material(name, color, metallic=0.0):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = 0.34
    return result


def finish(obj, surface, radius):
    obj.data.materials.append(surface)
    bevel = obj.modifiers.new("Rounded edges", "BEVEL")
    bevel.width = radius
    bevel.segments = 4
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


def box(location, size, surface, radius=0.06, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.y = tilt
    return finish(obj, surface, radius)


def cylinder(location, radius, depth, surface):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=radius, depth=depth, location=location)
    return finish(bpy.context.object, surface, 0.075)


def house(x, y, z):
    box((x, y, z + 0.54), (1.4, 1.1, 1.08), porcelain)
    mesh = bpy.data.meshes.new("Gable")
    mesh.from_pydata(
        [(x + dx, y + dy, z + dz) for dy in (-.55, .55)
         for dx, dz in ((-.69, 1.0), (.69, 1.0), (0, 1.47))],
        [], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)],
    )
    gable = bpy.data.objects.new("Gable", mesh)
    bpy.context.collection.objects.link(gable)
    mesh.materials.append(porcelain)
    box((x - 0.39, y, z + 1.26), (1.03, 1.28, 0.16), teal, tilt=-math.pi / 5)
    box((x + 0.39, y, z + 1.26), (1.03, 1.28, 0.16), teal, tilt=math.pi / 5)
    box((x - 0.27, y - 0.56, z + 0.31), (0.31, 0.08, 0.62), navy)
    box((x + 0.32, y - 0.56, z + 0.61), (0.43, 0.08, 0.39), turquoise)
    box((x + 0.32, y - 0.605, z + 0.61), (0.04, 0.03, 0.39), porcelain, 0.01)


def parcel(x, y, z, size):
    box((x, y, z + size / 2), (size, size, size), gold)
    box((x, y, z + size + 0.012), (size * 0.24, size, 0.028), ivory, 0.01)
    box((x, y - size / 2 - 0.012, z + size / 2), (size * 0.24, 0.028, size), ivory, 0.01)


def building(x, y, z):
    box((x, y, z + 0.79), (1.18, 0.88, 1.58), teal)
    box((x, y, z + 1.57), (1.25, 0.95, 0.14), turquoise)
    for height in (0.52, 0.88, 1.24):
        for offset in (-0.32, 0, 0.32):
            box((x + offset, y - 0.453, z + height), (0.16, 0.045, 0.2), ivory, 0.025)
    box((x, y - 0.457, z + 0.13), (0.26, 0.06, 0.26), navy, 0.027)


def laptop(x, y, z):
    box((x, y, z + 0.09), (1.64, 1.14, 0.18), teal)
    box((x, y + 0.45, z + 0.65), (1.58, 0.15, 1.12), teal)
    box((x, y + 0.365, z + 0.65), (1.34, 0.04, 0.88), navy, 0.04)
    for index, height in enumerate((0.22, 0.37, 0.52)):
        box((x + (index - 1) * 0.3, y + 0.335, z + 0.37 + height / 2),
            (0.15, 0.03, height), (turquoise, porcelain, gold)[index], 0.023)
    box((x, y - 0.23, z + 0.19), (0.45, 0.26, 0.025), turquoise, 0.012)


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def scene_for(name, width, height, scale, target):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    bpy.ops.object.camera_add(location=(5, -8, 5.6))
    camera = bpy.context.object
    aim(camera, target)
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    scene = bpy.context.scene
    scene.camera = camera
    for location, power, size, color in (
        ((-3, -4, 7), 700, 5, (0.86, 0.96, 1)),
        ((4, -3, 4), 380, 4, (1, 0.88, 0.71)),
        ((0, 4, 5), 800, 3, (0.6, 0.89, 1)),
    ):
        bpy.ops.object.light_add(type="AREA", location=location)
        lamp = bpy.context.object
        lamp.data.energy = power
        lamp.data.size = size
        lamp.data.color = color
        aim(lamp, (0, 0, 0))
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 40
    scene.cycles.use_denoising = False
    scene.world.color = (0.17, 0.17, 0.17)
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(output / f"{name}.png")


output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
navy = material("Deep ink", (0.014, 0.043, 0.059), 0.15)
teal = material("Prime teal", (0.018, 0.22, 0.24), 0.27)
turquoise = material("Sea glass", (0.13, 0.49, 0.48), 0.17)
porcelain = material("Porcelain", (0.8, 0.87, 0.81))
ivory = material("Warm ivory", (0.92, 0.81, 0.57))
gold = material("Brushed gold", (0.72, 0.40, 0.13), 0.46)

scene_for("home", 300, 300, 3.1, (0, 0, 0.62))
cylinder((0, 0, 0), 1.14, 0.18, navy)
house(-0.18, 0.12, 0.09)
parcel(0.64, -0.48, 0.09, 0.52)
bpy.ops.render.render(write_still=True)

scene_for("property", 300, 300, 3.2, (0, 0, 0.77))
cylinder((0, 0, 0), 1.14, 0.18, navy)
building(-0.26, 0.1, 0.09)
box((0.55, 0.15, 0.52), (0.58, 0.72, 0.86), porcelain)
for height in (0.38, 0.69):
    box((0.55, -0.216, height), (0.24, 0.04, 0.16), gold, 0.025)
bpy.ops.render.render(write_still=True)

scene_for("business", 300, 300, 3.06, (0, 0, 0.53))
cylinder((0, 0, 0), 1.14, 0.18, navy)
laptop(0, 0, 0.09)
bpy.ops.render.render(write_still=True)

scene_for("services-overview", 620, 480, 5.6, (0, 0, 0.75))
cylinder((0, 0, 0), 2.08, 0.28, navy)
cylinder((0, 0, 0.19), 2.02, 0.14, teal)
house(-0.98, 0.35, 0.26)
building(0.47, 0.9, 0.26)
laptop(0.48, -0.8, 0.26)
parcel(-0.86, -0.56, 0.26, 0.58)
bpy.ops.render.render(write_still=True)

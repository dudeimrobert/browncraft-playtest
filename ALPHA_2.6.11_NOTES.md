# Alpha 2.6.11 — Forward-facing soft shroud

The fitted shroud positions and normals are baked through a 180-degree Y rotation;
the frog skeleton and bind matrices keep their original orientation. The forward
hood opening is widened to expose the frog face. Three central face-clearance
rays per body are checked in the bind pose. This does not prove clearance for all
animations or customization settings.

The torso panels now form a thin curved shell near the body rather than keeping
the original sculpt's large volume. Body-slice profiles define the rest fit with
a small clearance. Torso skin weights are interpolated from four nearby body
vertices. The lower hem blends into the pelvis and dedicated cape bones, leaving
it free to move. UVs and textures are preserved; normals and floor-support points
are rebuilt. The hood remains shaped, with its face opening left clear.

To inspect: run `python3 launch_rig_test.py` from this folder. Switch species,
toggle Shroud, inspect the front and back, and scrub idle, walk, and attacks.
The inspection page does not change saved characters. In-game equipment remains
BC-ARM-0041 in the Back slot.

## How the lightweight approach works

A texture supplies the fabric appearance. A curved mesh gives it a silhouette
and enough vertices to bend. Normalized skin weights make each vertex follow
the same bones as the underlying body. A small gap reduces clipping. Extra cape
bones move the loose edge without stretching it across the legs. A rigid four-
vertex image plane cannot bend around a character; subdivided and weighted
planes can make a cape, while a hood needs a shaped shell and a real opening.

This is skeletal deformation with small secondary motion, not cloth physics.
Torso contact, self-intersections, and custom character proportions still need a
textured browser review. Numerical animation and floor checks are included in
the release, but they do not establish that every pose is free from clipping.

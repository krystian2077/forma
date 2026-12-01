# 0047. Muscle map computed from BodyParts3D

- Status: accepted (working decision R-138)
- Date: 2026-12-02

## Context
The first map was drawn by hand: geometric shapes, not anatomy. The map is on almost every screen
that talks about an exercise, so what it shows has to be where the muscle really is.

## Decision
The contours are computed once, offline (`docs/research/mapa`), from BodyParts3D, a 3D model of the
human body with every muscle as its own mesh (CC BY 4.0). Every mesh is projected to the front and
to the back with a depth buffer, so a muscle is drawn exactly where it is the outermost one. The
result is one file of paths; the app has no 3D code and downloads nothing. One half is stored and
mirrored. The three figures are the same anatomy with other widths.

## Considered
- Drawing better shapes by hand: nobody here could verify them.
- Image packs of exercise apps: closed licences, or photographs of unknown origin.
- A 3D view in the app: a renderer and megabytes for what a 48-point thumbnail shows.

## Consequences
- The attribution is in Help and has to stay there.
- The model is one adult man. It has no latissimus dorsi nor rectus abdominis; both were added by
  their attachments. The feminine and the neutral figure are transformed, not measured.
- No anatomist has reviewed it. A comparison with an atlas by a human is still owed.
- About 100 KB of paths in the bundle instead of 10.

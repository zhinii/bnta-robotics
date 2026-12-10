# FR5 desk simulator verification — 2026-12-10

Release: `fr5-20261210-1`.

## Asset fidelity

- Source: the exact manufacturer CAD asset in `beginner-3axis/fr5/assets/fr5-standard.glb` at revision `7dc90bb` (SHA-256 recorded in `assets/fr5-provenance.json`). Later control-workspace retessellation does not silently change this verified derivative.
- All 37 solids, seven rigid assemblies and 167,094 triangles retained.
- GLB reduced from 5,249,008 to 2,637,012 bytes; no external decoder or texture downloads.
- Uniform scene scale: 0.4. Maximum position quantization error at that scale: 0.00276 mm. Maximum normal angular error: 0.377 degrees.
- Identical-camera/lighting comparison of the source and compact models at a test pose, 256 × 256 pixels: RGB RMSE 0.403 on the 0–255 scale; four pixels differed by more than five levels. This is a sampled render comparison, not an all-view guarantee.
- Browser checks: seven joint-frame transforms, all mesh counts and exact flange/gripper mount alignment; preview uses the same CAD rather than substitute cylinders.

## Functional checks

All 116 Node tests passed in three batches (27 world tests, 21 FR5/holder/challenge tests, 68 remaining tests). These cover collision checks, each reference arrangement, front/top grips, poses, gestures, measured displacement, stacking, loaded-holder moves, restoration, undo, drops, connection handling and bilingual command interpretation.

The native FR5 geometry needed alternative automatic grasp directions. Explicit requested approaches remain explicit. Non-container endpoint selection can find a pose before a detour is planned; every executed segment still passes the swept collision checks. Far-outside destinations are rejected before repeatedly searching grips. The loaded holder can return home before its contents are unpacked.

Nine school-server tests passed, including static GLB/native-rig delivery and API-key isolation. The upload archive includes the compact mesh, colliders, native rig, shared mathematics and GLTF loader; its mesh bytes match the workspace exactly.

## Browser checks and limits

Headless Edge: desktop 1280 × 900, tablet layout 820 × 1180 and phone layout 390 × 844; no page errors. Checked model loading/failure, matching ghost preview, an animated wave, practice before recording, reset on Start, recording/replay, touch-keyboard viewport behavior and bilingual UI. The deterministic workflow suite mocks AI responses while using the real planner and renderer. These viewport checks do not substitute for hands-on iPad/Safari testing.

This is a desk-scaled teaching simulation, not a calibrated physical FR5 controller. Arm collision envelopes conservatively enclose CAD surfaces; the display mesh is more detailed. Gripper and object collisions continue to use their shared physical shapes. Joint-space interpolation and vertical settling remain kinematic, not a dynamics simulation.

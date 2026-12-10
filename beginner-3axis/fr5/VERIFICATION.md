# Standard FR5 CAD, TCP and tool-library verification — 2026-12-10

Scope: manufacturer CAD conversion, browser simulation, local mock gateway, SDK adapter with a fake robot object, and FRCap frontend staging. **No physical controller, SimMachine installation, FRCap installation or native iPad Safari was tested.**

Source: FAIRINO's `FRCobots-V6.0 STEP Models.zip`, selecting exactly `FR5-V6.0 Model.STEP`. The FR5-C and FR5-WML files are separate archive entries and were not used. Source hashes, mesh counts and conversion settings are in `assets/PROVENANCE.json`. The source contains no end effector and no material colors; display finishes are assigned separately from geometry.

| Check | Result | Evidence |
| --- | --- | --- |
| Manufacturer geometry | PASS | Preserved all 37 solids in seven native rigid assemblies; retessellated to 85,146 triangles at 0.35 mm / 0.4 rad. GLB is 2,388,424 bytes, 54.5% smaller. Source-envelope deviation remains below 0.35 mm. Source/GLB hashes and assembly names verified. |
| Joint articulation | PASS | Tests exercise every joint against the actual rendering transform: only the correct downstream assemblies move. J6 rotates the flange assembly without moving its center. Browser: set J5 to −30° and J6 to 45°, then Move; visually inspected the articulated bare flange. |
| Bare flange default | PASS | Fresh load starts without an end effector. Optional generic tools are separate models; there are no open/close actions. The robot's built-in 100 mm wrist-to-flange distance and actual mounting face remain unchanged. |
| English/Chinese and tablet layout | PASS | Edge touch emulation at 1024×768 and 768×1024 in both languages. All six joint fields fit inside the control viewport; Move stays visible; no horizontal page overflow. Browser screenshots captured. |
| Tablet number pad | PASS | Tapped J1, typed 15 using the on-page keys. Input mode remained `none`; the scene stayed visible. Done changed the planned pose while actual position remained unchanged. |
| Movement and recording | PASS | Record → Move to J1 15° → Move to J1 20° → Finish. Export contained two movement steps, schema `bnta.fr5.program/3`, selected tool and workspace origin. |
| Playback and timing | PASS | Play → Pause → Resume. Timer remained frozen while paused; playback completed with 2 moves and 2/2 actions. Unit tests also check duration at 60, 24 and 10 simulation updates per second. |
| Interrupted movement | PASS | Stopping a partly executed move retains the intermediate pose, does not record an unreached target, and cancels queued playback. |
| XYZ preview | PASS | With a 150 mm probe and a custom workspace zero, set X=20: preview moved while actual TCP stayed at zero. Record → Move reached X=20. Rotated/translated tool TCP IK checked numerically; X=9999 still blocks movement. |
| CAD floor check | PASS | Convex-hull plane extrema match rendered CAD vertices in varied poses. Browser target `[0,60,0,0,0,0]` showed the red CAD preview, floor explanation and disabled Move. Tolerance is 0.2 mm; path samples are at most 0.5° apart. This is not full self-collision protection or a certified physical safeguard. |
| Program validation | PASS | Rejects old placeholder/gripper profiles explicitly; never silently removes actions. Malformed schemas, speeds, actions, oversized programs and blocked paths are rejected. Valid export reloads with timing reset. Editing invalidates prior replay results. |
| Asset failure | PASS | Blocked the GLB request in a fresh browser page: model state became `error`, Move stayed disabled, and no substitute robot or gripper appeared. |
| Mock monitor and stale readings | PASS | Wrong token rejected; correct mock token showed test-data status and disabled simulation movement/playback. HTTP 503 hid robot and current readings. Timestamp and frozen SDK frame tests reject stale data. Telemetry now uses schema 2 and `GetActualToolFlangePose()`. |
| Gateway boundary | PASS | Authentication required; foreign Host/Origin, POST and motion endpoints rejected; internal gateway files unavailable over HTTP. No hardware movement endpoint exists. |
| Fresh reload | PASS | Reload cleared program steps and returned to simulation without retaining token or connection. |
| FRCap frontend | PASS, staging only | Export includes the new CAD model, hulls, rig and matching GLTF loader. Created a fresh staging folder; packaging and installation still require the actual controller-generated starter. |
| TCP and both zeros | PASS | Probe → edit Z=180 → Cancel a Z=210 edit. TCP moved from Z327 to Z297, then stayed Z297 on cancellation. Set current TCP as zero showed X0 Y0 Z0; reset restored base readings. Zero tool offset restored flange readings. Joint values did not change. |
| Uploaded tool and picking | PASS | Browser uploaded binary STL, geometry-only GLB and a 40×30×100 mm OBJ. Focus → Pick TCP → clicked its side surface. Offset became the clicked surface point; orientation stayed unchanged. Temporary STL/GLB library entries were deleted through confirmation. |
| Mounting, scale and floor | PASS | Browser changed model scale to 1.2 and mounting X to 10; TCP remained independent until Use model tip. Numeric transform test compares rendered model mounting with math. A tool extending below the floor blocks manual motion and playback. Bounding-box conservatism is documented. |
| Local library | PASS | Saved the picked TCP as “Classroom tool.” Reload started with bare flange; selecting the saved library entry restored uploaded geometry and TCP. EN/ZH panels checked at 1024×768 and 768×1024, with screenshots visually inspected. |
| Program/tool consistency | PASS | Recorded an uploaded tool move, exported tool settings and workspace zero, replayed 1/1 actions, and reloaded the same program. A fresh browser without that uploaded file rejected import and kept its empty program. Existing recordings lock tool/TCP edits until New program. |
| Upload validation | PASS | External GLB resources, textures, cyclic node graphs, enormous accessor counts, invalid/non-finite geometry, excessive triangles and oversized files rejected. Files remain in local browser storage. |

Automated checks: **34 FR5 Node tests + 3 Python adapter tests**, plus the browser journeys above. SHA-256 fallback matches the native implementation across padding boundaries; it supports HTTP classroom-LAN contexts without SubtleCrypto. This change is scoped to the FR5 workspace; other ongoing challenge work is separate.

Scripts: `tests/fr5.test.mjs`, `tests/fr5-cad.test.mjs`, `tests/fr5-tools.test.mjs`, `tests/fr5.browser.mjs`, `tests/fr5-cad.browser.mjs`, `tests/fr5-tools.browser.mjs`, and `fr5/gateway/test_readonly.py`. Development screenshots are in workspace `test-artifacts/fr5`, `test-artifacts/fr5-cad` and `test-artifacts/fr5-tools`; new staging output is `test-artifacts/fr5-frcap-tools`.

Hardware commissioning remains separate: confirm the delivered standard FR5 revision and SDK, compare joint and flange readings with its WebApp, and validate calibration and limits before adding supervised physical motion. Browser Stop is not an emergency stop.

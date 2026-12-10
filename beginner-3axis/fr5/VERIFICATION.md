# Standard FR5 CAD verification — 2026-12-10

Scope: manufacturer CAD conversion, browser simulation, local mock gateway, SDK adapter with a fake robot object, and FRCap frontend staging. **No physical controller, SimMachine installation, FRCap installation or native iPad Safari was tested.**

Source: FAIRINO's `FRCobots-V6.0 STEP Models.zip`, selecting exactly `FR5-V6.0 Model.STEP`. The FR5-C and FR5-WML files are separate archive entries and were not used. Source hashes, mesh counts and conversion settings are in `assets/PROVENANCE.json`. The source contains no end effector and no material colors; display finishes are assigned separately from geometry.

| Check | Result | Evidence |
| --- | --- | --- |
| Manufacturer geometry | PASS | Converted all 37 solids in the seven native rigid assemblies; 167,094 triangles. Tests verify the source and GLB SHA256 and exact assembly names. Reconstructed zero-pose CAD bounds agree within 0.002 mm. |
| Joint articulation | PASS | Tests exercise every joint against the actual rendering transform: only the correct downstream assemblies move. J6 rotates the flange assembly without moving its center. Browser: set J5 to −30° and J6 to 45°, then Move; visually inspected the articulated bare flange. |
| Bare flange | PASS | No gripper model, controls, state or actions. Tests confirm the displayed flange lies on the CAD mounting face. The 100 mm wrist-to-flange offset is inside the original robot geometry, not a tool extension. |
| English/Chinese and tablet layout | PASS | Edge touch emulation at 1024×768 and 768×1024 in both languages. All six joint fields fit inside the control viewport; Move stays visible; no horizontal page overflow. Browser screenshots captured. |
| Tablet number pad | PASS | Tapped J1, typed 15 using the on-page keys. Input mode remained `none`; the scene stayed visible. Done changed the planned pose while actual position remained unchanged. |
| Movement and recording | PASS | Record → Move to J1 15° → Move to J1 20° → Finish. Export contained two movement steps and schema `bnta.fr5.program/2`. |
| Playback and timing | PASS | Play → Pause → Resume. Timer remained frozen while paused; playback completed with 2 moves and 2/2 actions. Unit tests also check duration at 60, 24 and 10 simulation updates per second. |
| Interrupted movement | PASS | Stopping a partly executed move retains the intermediate pose, does not record an unreached target, and cancels queued playback. |
| XYZ preview | PASS | Switched to XYZ and added 20 mm to X. Planned flange changed while actual pose stayed fixed. X=9999 disabled Move and displayed an unreachable-target explanation. Orientation preservation checked numerically. |
| CAD floor check | PASS | Convex-hull plane extrema match rendered CAD vertices in varied poses. Browser target `[0,60,0,0,0,0]` showed the red CAD preview, floor explanation and disabled Move. Tolerance is 0.2 mm; path samples are at most 0.5° apart. This is not full self-collision protection or a certified physical safeguard. |
| Program validation | PASS | Rejects old placeholder/gripper profiles explicitly; never silently removes actions. Malformed schemas, speeds, actions, oversized programs and blocked paths are rejected. Valid export reloads with timing reset. Editing invalidates prior replay results. |
| Asset failure | PASS | Blocked the GLB request in a fresh browser page: model state became `error`, Move stayed disabled, and no substitute robot or gripper appeared. |
| Mock monitor and stale readings | PASS | Wrong token rejected; correct mock token showed test-data status and disabled simulation movement/playback. HTTP 503 hid robot and current readings. Timestamp and frozen SDK frame tests reject stale data. Telemetry now uses schema 2 and `GetActualToolFlangePose()`. |
| Gateway boundary | PASS | Authentication required; foreign Host/Origin, POST and motion endpoints rejected; internal gateway files unavailable over HTTP. No hardware movement endpoint exists. |
| Fresh reload | PASS | Reload cleared program steps and returned to simulation without retaining token or connection. |
| FRCap frontend | PASS, staging only | Export includes the new CAD model, hulls, rig and matching GLTF loader. Created a fresh staging folder; packaging and installation still require the actual controller-generated starter. |

Automated checks: **22 FR5 Node tests + 3 Python adapter tests**, plus the browser journeys above. The original challenge model and behavior were not changed by this release.

Scripts: `tests/fr5.test.mjs`, `tests/fr5-cad.test.mjs`, `tests/fr5.browser.mjs`, `tests/fr5-cad.browser.mjs`, and `fr5/gateway/test_readonly.py`. Development screenshots are in workspace `test-artifacts/fr5` and `test-artifacts/fr5-cad`; staging output is `test-artifacts/fr5-frcap-standard-cad`.

Hardware commissioning remains separate: confirm the delivered standard FR5 revision and SDK, compare joint and flange readings with its WebApp, and validate calibration and limits before adding supervised physical motion. Browser Stop is not an emergency stop.

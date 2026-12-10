# BNTA FR5 workspace

English/Chinese, iPad-friendly preparation for the **standard FAIRINO FR5**. It starts with the bare flange; optional generic or uploaded tools can be selected in **Tools & TCP**. Open `../fr5/` from any static server, or the **FR5 ↗** link in the challenge header. No AI, account, build step, or external CDN is required.

## What runs now

- Joint controls and XYZ inverse-kinematics preview. XYZ targets the active TCP and holds its chosen orientation; execution interpolates joints, **not a Cartesian straight line**.
- The standard FR5 geometry converted from FAIRINO’s `FR5-V6.0 Model.STEP`: all 7 rigid assemblies and 37 solids. No FR5-C/FR5-WML geometry or synthetic robot shells. The base robot has no end effector; the optional tool library is a separate visual layer. Actual and planned **TCP positions** are separate.
- Explicit Move; editing numbers or sliders never executes. The iPad number pad keeps the scene visible without invoking the system keyboard by default.
- Record completed movements; preview/delete steps; save/load validated JSON. Playback moves to the recorded start, runs all steps, and measures simulated execution time, moves and actions. Pauses do not count. Stop cancels the queue at the current position. Reload starts a new simulation.
- Authenticated, same-origin, **read-only** telemetry through the official FAIRINO Python SDK. Mock telemetry is labelled as test data. Stale/malformed readings hide the robot and measured position. There are no movement, servo-enable, IO, gripper, fault-reset or program-run endpoints.
- A frontend staging tool for the controller-generated FRCap starter. This is not a fabricated `.frcap` installer and has not been installed on a controller.

Physical robot motion, controller TCP calibration, physical teach recording, calibrated collision avoidance, physical object detection, and dual-robot coordination are **not enabled in this release**. No physical FR5 or FAIRINO SimMachine was available for validation. Do not mistake browser simulation tests for those checks.

## Tools, TCP and zero

1. Open **Tools & TCP**. Select the bare flange, generic probe, suction cup or parallel gripper. Built-in tools are representative static shapes, not actuated or manufacturer-calibrated equipment.
2. The green **TCP** marker and RGB axes show the active point and orientation. Edit X/Y/Z in millimetres and Rx/Ry/Rz in degrees, relative to the flange. Touch devices use the on-page number pad. Changing a tool, offset or zero never commands arm movement.
3. **Zero tool offset** puts the TCP at the flange with zero rotation. **Use model tip** uses the transformed bounding-box top center (+Z in the original model). **Pick TCP on model** zooms to the tool: tap a surface to set the point, drag to orbit. Picking changes position only; orientation stays editable.
4. **Set current TCP as zero** changes the workspace origin so that the current TCP reads X0 Y0 Z0. Axes remain parallel to the robot base; it is a translation reference, not joint mastering. **Reset to robot base** removes this offset. XYZ targets are transformed back to robot-base coordinates before IK.
5. **Upload model** accepts rigid, geometry-only STL (binary/ASCII), OBJ or GLB, up to 20 MiB / 200,000 triangles. STEP must first be exported to one of those formats. No external files, textures, skeletal animation or compressed GLB extensions are loaded. Uploaded names are displayed as text.
6. Uploads are centered on X/Y and placed with minimum Z at the flange. Under **Model mounting & scale**, choose units (STL/OBJ default mm; GLB defaults metres), uniform scale, and mounting XYZ/Rx/Ry/Rz. Align the actual mounting face, then set the TCP. Model placement and TCP offset are deliberately independent.
7. **Save to library** stores the model and settings in IndexedDB on this browser/device. Nothing is uploaded to a server. Reload starts a fresh bare-flange simulation but retains saved library entries. Deleting an entry asks for confirmation; browser storage failure is reported. Keep the original CAD file for use on other devices.

Programs use `bnta.fr5.program/3` and include the exact tool configuration and workspace origin. Joint movement recording/timing is unchanged. Tool/TCP edits are locked while recording, moving, or retaining recorded steps; **New program** clears the steps before tool changes. Program loading restores the recorded tool and origin. Uploaded geometry is identified by SHA-256; the same file must be uploaded into the destination browser before loading a program that references it. Missing or mismatching geometry rejects the import without replacing the current program. Version 2 bare-flange programs migrate explicitly to the bare flange; version 1 placeholder/gripper programs remain unsupported.

Floor previews/checks include the tool's transformed bounding box. Gaps can therefore be conservative. This does not add robot self-collision, tool-to-robot contact detection, or physical safety protection. In read-only monitoring, the displayed TCP is calculated from measured flange pose plus the local tool offset, **not** read as the controller's configured TCP. No `SetToolCoord`, zeroing, calibration or motion command is sent to the controller.

## Run the local gateway with mock readings

Requires Node 20+ (tested with Node 24). From `beginner-3axis` in PowerShell:

```powershell
$env:BNTA_FR5_GATEWAY_TOKEN = [Guid]::NewGuid().ToString('N')
node fr5/gateway/server.mjs --mock --port 4235
```

Open `http://127.0.0.1:4235/beginner-3axis/fr5/`. The browser starts in simulation. Connection → enter the token → Connect read only displays the explicitly labelled mock readings. The token remains in browser memory only; it is never saved in a URL or local storage. To retrieve your generated token for the connection dialog, use the terminal that set it. Keep it private.

For an iPad on a trusted classroom LAN, bind to the PC's **specific private interface address** with `--host <PC-private-IPv4>`. Open that PC address from the iPad, not `127.0.0.1`. This development gateway uses HTTP; keep it on the trusted isolated robot network. A production deployment needs a reviewed HTTPS/authentication setup. It does not accept cross-origin requests or wildcard network binding.

## Delivered FR5: read-only connection

Do this only when a teacher/operator authorizes connecting to the delivered controller. Install FAIRINO's **supplier-matched official Python SDK** into a dedicated Python environment; do not install an unrelated similarly named PyPI package. Confirm the standard FR5 model, controller/software version and networking first. The software-version argument is an operator-supplied label, not automatic model/firmware identification.

```powershell
$env:BNTA_FR5_GATEWAY_TOKEN = [Guid]::NewGuid().ToString('N')
node fr5/gateway/server.mjs --controller <controller-private-IPv4> --python <path-to-python.exe> --software-version <verified-version> --port 4235
```

No controller IP is discovered or contacted by default. The adapter calls only `GetActualJointPosDegree`, `GetActualToolFlangePose`, and `GetRobotErrorCode`. It also requires fresh `robot_state_pkg.frame_cnt` updates before returning a reading. A frozen state stream fails closed, even if SDK getters still return cached values. Unsupported SDK return shapes fail closed. A blocked SDK process is terminated after the read timeout; restart the gateway after correcting the SDK/controller problem.

The monitor reads the controller's bare-flange pose through `GetActualToolFlangePose`, independently of its configured tool TCP, and displays a TCP calculated using this workspace's selected offset. The nominal CAD model still requires commissioning against the delivered robot. Motion and playback are disabled in both the interface and server. The browser's **Stop simulation** is disabled in monitor mode and is never presented as an emergency stop.

## FRCap frontend handoff

FAIRINO's official workflow generates a starter on the controller, including environment-specific APIs and build scripts. Current documentation distinguishes LA/QX environments. We need that supplier/controller-matched starter before claiming an installable or tested plug-in.

```powershell
node fr5/tools/export-frcap.mjs <new-staging-folder>
```

1. Create/download the official FRCap starter through WebApp's plug-in creation wizard.
2. Copy the generated `public/bnta-fr5` folder into its `public/` directory.
3. Copy `BNTAWorkspace.vue` into `src/`, import it from `App.vue`, and render it. The iframe uses Vite's `BASE_URL`, so nested plug-in paths are retained.
4. Use that starter's official `build.bat` / `build.sh`, then import the resulting package. Do not rename a ZIP to `.frcap`.
5. Check rendering and navigation on the actual controller. The embedded workspace runs simulation. Monitoring requires a vetted same-origin telemetry adapter/proxy conforming to `bnta.fr5.telemetry/2`; this release does not guess the vendor's private browser protocol or bypass authentication.
6. On compatible firmware, the administrator can set the plug-in as the WebApp main page. That has **not** been exercised here.

The staging output includes no access token, Python gateway or server source.

## Manufacturer CAD model and limits

The source is **`FRCobots-V6.0 STEP Models/FR5-V6.0 Model.STEP`**, selected from [FAIRINO’s official STEP archive](https://fairino.support/download/FRCobots-V6.0%20STEP%20Models.zip). The archive separately contains FR5-C and FR5-WML; neither is used. Source SHA-256: `d7a7e07f50a221dfba9ca807bc2a4241518fdfe162233b7c0d404341e78687be`.

`assets/fr5-standard.glb` preserves all seven assemblies, 37 solids and 85,146 triangles. The STEP tessellation remains 0.35 mm / 0.4 rad. Meshoptimizer compression reduces the latest file from 2,388,424 to **1,311,292 bytes (45.1% smaller)**, without removing parts or triangles or changing index order. Position values use 22-bit exponential precision and normals use 18-bit precision; measured maximum coordinate change after browser decoding is 0.0001221 mm. Joint transforms and collision hulls are unchanged. The local decoder adds 24,848 bytes and requires no CDN or additional network service. Compared with the initial 5,249,008-byte model, the current file is 75.0% smaller. The AP203 file has no colours; housing, joint-cover and metal finishes are presentation choices. See [CAD provenance](assets/PROVENANCE.json).

The CAD file uses Y-up coordinates; conversion is `[x, -z, y]` into the application's Z-up, millimetre coordinate system. The assembly is stored at all-zero joint angles. Each rigid group is converted into its joint-local frame and articulated using `rig.mjs`. The shoulder, upper arm, forearm and wrist dimensions are 152, 425, 395, 102 and 102 mm. The last 100 mm runs **inside the robot from the sixth-joint origin to the mounting-flange face**; it is not a gripper or external tool offset. At zero angles the flange centre is [-820, -202, 50] mm. Source-envelope and flange-face checks are in `tests/fr5-cad.test.mjs`.

Floor collision checks retain the uncompressed CAD convex hulls. Their plane extrema agree with the decoded rendered meshes within 0.0002 mm in the tested poses. Paths are sampled at ≤0.5° with 0.2 mm numerical floor tolerance. These checks do not implement full robot self-collision, obstacle perception or certified physical safety. Individual joint conventions, controller limits and calibration still require verification on the delivered FR5.

Programs retain profile `fr5-standard-cad-flange-2` for the same robot rig and contain movement steps only. Optional tools are geometry and TCP settings; there are no open/close or IO actions. The separate educational challenges retain their own robots and tools.

To rebuild the asset, install `occt-import-js@0.0.23` and `meshoptimizer@0.22.0` alongside the project's Three.js 0.180.0, then run:

```powershell
node fr5/tools/build-cad.mjs <path-to-standard-FR5-STEP> <path-to-occt-import-js-module> <file-URL-to-meshoptimizer/index.module.js>
```

The builder verifies the source hash and seven assembly names, then validates every compressed stream by decoding it before writing the GLB, collision hulls and provenance. `tools/verify-cad-compression.mjs <original.glb> <compressed.glb>` additionally compares the actual browser-loader output, including all positions, normals, indices, materials and joint transforms. Neither OpenCascade nor the source STEP archive loads on the iPad. If the CAD asset fails to load, the page reports it and disables movement; there is no placeholder-model fallback. The trusted built-in robot uses the bundled decoder; user-uploaded tool files still require uncompressed, geometry-only GLB as described above.

## Verification

```powershell
node --test tests/fr5.test.mjs tests/fr5-cad.test.mjs tests/fr5-tools.test.mjs
python -m unittest discover -s fr5/gateway -p test_readonly.py
```

`tests/fr5.browser.mjs`, `tests/fr5-cad.browser.mjs` and `tests/fr5-tools.browser.mjs` use Playwright + installed Edge. Set `BNTA_PLAYWRIGHT_PATH` to a Playwright module if it is not installed locally; set `BNTA_PREVIEW_URL` to the mock gateway and `BNTA_SCREENSHOTS` for evidence. The test uses only mock token `bnta-fr5-local-mock-preview-only`; never use this public test token with a controller.

TCP convention reference: [FAIRINO tool-coordinate settings](https://manual.fairino.support/latest/SDKManual/PythonRobotCommonSettings.html). Those controller-setting methods are documented for future commissioning; this release does not call them.

Sources checked 2026-12-10: [FRCap development](https://manual.fairino.support/latest/FRCap/frcap_development_guidance.html), [plug-in packaging](https://manual.fairino.support/latest/FRCap/frcap_quick_start.html), [main-page support](https://manual.fairino.support/latest/FRCap/frcap_use.html), [official Python SDK](https://github.com/FAIR-INNOVATION/fairino-python-sdk/blob/main/windows/fairino/Robot.py).

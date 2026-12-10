# BNTA FR5 workspace

English/Chinese, iPad-friendly preparation for one FAIRINO FR5. Open `../fr5/` from any static server, or the **FR5 ↗** link in the challenge header. No AI, account, build step, or external CDN is required.

## What runs now

- Joint controls and XYZ inverse-kinematics preview. XYZ holds the chosen wrist orientation; execution interpolates joints, **not a Cartesian straight line**.
- The existing white/orange FAIRINO-style visual shells, positioned with the nominal FR5 V6 joint chain. Actual simulated and planned positions are separate. The blue ghost disappears when it matches the robot.
- Explicit Move; editing numbers or sliders never executes. The iPad number pad keeps the scene visible without invoking the system keyboard by default.
- Record completed movements and gripper actions; preview/delete steps; save/load validated JSON. Playback moves to the recorded start, runs all steps, and measures simulated execution time, moves and actions. Pauses do not count. Stop cancels the queue at the current position. Reload starts a new simulation.
- Authenticated, same-origin, **read-only** telemetry through the official FAIRINO Python SDK. Mock telemetry is labelled as test data. Stale/malformed readings hide the robot and measured position. There are no movement, servo-enable, IO, gripper, fault-reset or program-run endpoints.
- A frontend staging tool for the controller-generated FRCap starter. This is not a fabricated `.frcap` installer and has not been installed on a controller.

Physical robot motion, physical teach recording, calibrated collision avoidance, physical object detection, and dual-robot coordination are **not enabled in this release**. No physical FR5 or FAIRINO SimMachine was available for validation. Do not mistake browser simulation tests for those checks.

## Run the local gateway with mock readings

Requires Node 20+ (tested with Node 24). From `beginner-3axis` in PowerShell:

```powershell
$env:BNTA_FR5_GATEWAY_TOKEN = [Guid]::NewGuid().ToString('N')
node fr5/gateway/server.mjs --mock --port 4235
```

Open `http://127.0.0.1:4235/beginner-3axis/fr5/`. The browser starts in simulation. Connection → enter the token → Connect read only displays the explicitly labelled mock readings. The token remains in browser memory only; it is never saved in a URL or local storage. To retrieve your generated token for the connection dialog, use the terminal that set it. Keep it private.

For an iPad on a trusted classroom LAN, bind to the PC's **specific private interface address** with `--host <PC-private-IPv4>`. Open that PC address from the iPad, not `127.0.0.1`. This development gateway uses HTTP; keep it on the trusted isolated robot network. A production deployment needs a reviewed HTTPS/authentication setup. It does not accept cross-origin requests or wildcard network binding.

## Delivered FR5: read-only connection

Do this only when a teacher/operator authorizes connecting to the delivered controller. Install FAIRINO's **supplier-matched official Python SDK** into a dedicated Python environment; do not install an unrelated similarly named PyPI package. Confirm the FR5 variant, controller/software version, networking and gripper first. The software-version argument is an operator-supplied label, not automatic model/firmware identification.

```powershell
$env:BNTA_FR5_GATEWAY_TOKEN = [Guid]::NewGuid().ToString('N')
node fr5/gateway/server.mjs --controller <controller-private-IPv4> --python <path-to-python.exe> --software-version <verified-version> --port 4235
```

No controller IP is discovered or contacted by default. The adapter calls only `GetActualJointPosDegree`, `GetActualTCPPose`, and `GetRobotErrorCode`. It also requires fresh `robot_state_pkg.frame_cnt` updates before returning a reading. A frozen state stream fails closed, even if SDK getters still return cached values. Unsupported SDK return shapes fail closed. A blocked SDK process is terminated after the read timeout; restart the gateway after correcting the SDK/controller problem.

The monitor shows the controller's TCP as measured data; the visual reference model remains uncalibrated. Its gripper state is shown as Unknown. Motion and playback are disabled in both the interface and server. The browser's **Stop simulation** is disabled in monitor mode and is never presented as an emergency stop.

## FRCap frontend handoff

FAIRINO's official workflow generates a starter on the controller, including environment-specific APIs and build scripts. Current documentation distinguishes LA/QX environments. We need that supplier/controller-matched starter before claiming an installable or tested plug-in.

```powershell
node fr5/tools/export-frcap.mjs <new-staging-folder>
```

1. Create/download the official FRCap starter through WebApp's plug-in creation wizard.
2. Copy the generated `public/bnta-fr5` folder into its `public/` directory.
3. Copy `BNTAWorkspace.vue` into `src/`, import it from `App.vue`, and render it. The iframe uses Vite's `BASE_URL`, so nested plug-in paths are retained.
4. Use that starter's official `build.bat` / `build.sh`, then import the resulting package. Do not rename a ZIP to `.frcap`.
5. Check rendering and navigation on the actual controller. The embedded workspace runs simulation. Monitoring requires a vetted same-origin telemetry adapter/proxy conforming to `bnta.fr5.telemetry/1`; this release does not guess the vendor's private browser protocol or bypass authentication.
6. On compatible firmware, the administrator can set the plug-in as the WebApp main page. That has **not** been exercised here.

The staging output includes no access token, Python gateway or server source.

## Reference model and limits

Joint origins/nominal limits follow [FAIRINO's FR5 V6 URDF](https://github.com/FAIR-INNOVATION/frcobot_ros2/blob/main/fairino_description/urdf/fairino5_v6.urdf), blob `ed8e875da4aad04a43f5755a59febdc40fc568b2`. Units are mm/degrees. Limits are rounded reference values, not an approved controller configuration. The demo TCP is **100 mm along the sixth-joint frame's Z axis**. It is not a measured flange/tool calibration. The shells are the BNTA app's existing FAIRINO-inspired renderer, not manufacturer collision meshes.

The reference simulator checks joint limits and a conservative floor envelope along the joint path at ≤0.5° sampling. It **does not implement full FR5 self-collision, real-world obstacle perception or continuous collision certification**. This workspace contains no wall/object challenge; those remain in the existing challenge simulator. Blue means a reference preview exists, not that a physical motion is safe. Real motion needs verified joint conventions, TCP/base calibration, limits, speed settings, hardware safety configuration, and a supervised staged implementation.

The next hardware milestone is measured feedback verified against WebApp, followed by one bounded low-speed movement under operator supervision. After that: measured teach points, controller-confirmed playback, gripper feedback, then coordinated handoff.

## Verification

```powershell
node --test tests/fr5.test.mjs
python -m unittest discover -s fr5/gateway -p test_readonly.py
```

`tests/fr5.browser.mjs` uses Playwright + installed Edge. Set `BNTA_PLAYWRIGHT_PATH` to a Playwright module if it is not installed locally; set `BNTA_PREVIEW_URL` to the mock gateway and `BNTA_SCREENSHOTS` for evidence. The test uses only mock token `bnta-fr5-local-mock-preview-only`; never use this public test token with a controller.

Sources checked 2026-12-10: [FRCap development](https://manual.fairino.support/latest/FRCap/frcap_development_guidance.html), [plug-in packaging](https://manual.fairino.support/latest/FRCap/frcap_quick_start.html), [main-page support](https://manual.fairino.support/latest/FRCap/frcap_use.html), [official Python SDK](https://github.com/FAIR-INNOVATION/fairino-python-sdk/blob/main/windows/fairino/Robot.py).

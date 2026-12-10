# FR5 verification — 2026-12-10

Scope: browser reference simulation, local mock gateway, SDK adapter with a fake robot object, and FRCap frontend staging. **No physical controller, gripper, SimMachine installation, FRCap installation or native iPad Safari was tested.**

| Check | Result | Evidence |
| --- | --- | --- |
| English/Chinese and iPad layout | PASS | Edge touch emulation at 1024×768 and 768×1024 in both languages. All six joint fields fit inside the control viewport; Move and Close remain on screen; no horizontal page overflow. Screenshots visually inspected. |
| iPad number pad | PASS | Tapped J1, typed 15 using the on-page keys. Input mode remained `none`; the scene stayed visible. Done changed the planned pose; actual position remained unchanged. |
| Explicit movement and recording | PASS | Record → Move to J1 15° → Close → Finish. Two completed steps appeared; exported file contained J1=15 and a closed-gripper action. |
| Playback and assessment | PASS | Play → Pause → Resume. Timer remained frozen during pause, then playback completed with 1 move and 2/2 actions. Unit tests verified the same duration at 60, 24 and 10 simulation updates per second. |
| Interrupted movement | PASS | Unit test stopped a partly executed move: actual pose stayed at the intermediate position, no unreached target was recorded, and queued playback was cancelled. |
| XYZ preview | PASS | Switched to XYZ and added 20 mm to X. Planned pose changed while actual pose stayed fixed. X=9999 disabled Move and displayed an unreachable-target explanation. Orientation preservation also checked numerically. |
| Reference floor and joint guard | PASS | Invalid/non-finite/out-of-limit targets rejected; a floor-intersecting pose and sampled route blocked. This does not establish full physical collision protection. |
| Program import/edit validation | PASS | Invalid schema rejected without replacing the two steps; exported JSON reloaded successfully with timing reset. Unit tests reject wrong profiles, oversized programs, malformed actions and blocked paths. Removing a step invalidates prior replay results. |
| Mock robot monitor | PASS | Wrong token rejected. Correct mock token showed the test-data label and disabled Move, playback and simulation Stop. No hardware motion API exists. |
| Lost connection | PASS | Replaced status responses with HTTP 503; current readings changed to an em dash and the robot was hidden. Unit tests reject stale timestamps; Python test rejects frozen SDK frame counters. |
| Gateway boundary | PASS | Auth required; foreign Host/Origin rejected; POST and motion endpoints rejected; internal gateway files unavailable over the local server. Both FR5 and original challenge entry routes return 200. |
| Fresh reload | PASS | Reload cleared steps and returned to simulation, without retaining an access token or robot connection. |
| Existing challenges | PASS | 56 existing model/physics/recording tests passed. Existing layout browser test passed in EN/ZH on four iPad sizes, including program controls and task information. |
| FRCap frontend | PASS, staging only | Export creates public assets plus a Vue wrapper, using the official starter's base URL. Packaging/installation requires the actual controller-generated starter. |

Automated checks: **14 FR5 Node tests + 3 Python adapter tests**, plus **56 existing challenge tests**. Browser journeys are additional to those counts.

Scripts: `tests/fr5.test.mjs`, `tests/fr5.browser.mjs`, `fr5/gateway/test_readonly.py`, and the existing `tests/challenge-layout.browser.mjs`. Browser screenshots are generated under the configured `BNTA_SCREENSHOTS` directory; the development run used workspace `test-artifacts/fr5` and `test-artifacts/fr5-existing-challenges`.

Remaining hardware work: verify the delivered FR5 variant and software/SDK, calibrate the tool/base and model mapping, compare measured feedback with WebApp, and commission one supervised bounded move before implementing physical teach/playback and gripper feedback. Browser Stop is not an emergency stop.

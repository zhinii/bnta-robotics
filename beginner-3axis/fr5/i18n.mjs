import {text as labText} from '../challenge-i18n.mjs';
import {toolStrings} from './tool-i18n.mjs';
import {environmentStrings} from './environment-i18n.mjs';
export const strings={
  "title": [
    "FR5 workspace",
    "FR5 工作台"
  ],
  "lab": [
    "Robot Lab",
    "机器人实验室"
  ],
  "back": [
    "Challenges",
    "机器人挑战"
  ],
  "simulation": [
    "Simulation",
    "模拟"
  ],
  "monitor": [
    "Robot monitor",
    "机械臂监测"
  ],
  "mock": [
    "Test connection · simulated data",
    "测试连接 · 模拟数据"
  ],
  "offline": [
    "Disconnected",
    "未连接"
  ],
  "connecting": [
    "Connecting…",
    "正在连接…"
  ],
  "connected": [
    "FR5 · read only",
    "FR5 · 只读"
  ],
  "stale": [
    "Connection lost · last reading hidden",
    "连接已断开 · 已隐藏旧读数"
  ],
  "connection": [
    "Connection",
    "连接"
  ],
  "language": [
    "Language",
    "语言"
  ],
  "stop": [
    "Stop simulation",
    "停止模拟"
  ],
  "controls": [
    "Controls",
    "控制"
  ],
  "program": [
    "Program",
    "程序"
  ],
  "joints": [
    "Joints",
    "关节"
  ],
  "xyz": [
    "XYZ",
    "XYZ"
  ],
  "actual": [
    "Simulated flange",
    "模拟法兰位置"
  ],
  "measured": [
    "Measured flange",
    "实测法兰位置"
  ],
  "planned": [
    "Planned flange",
    "计划法兰位置"
  ],
  "reference": [
    "Standard FR5 · manufacturer CAD · bare flange",
    "标准 FR5 · 原厂 CAD · 裸法兰"
  ],
  "referenceNote": [
    "Geometry converted from FAIRINO’s standard FR5 STEP assembly. No end effector is fitted. Controller calibration remains unverified.",
    "几何模型由 FAIRINO 标准 FR5 STEP 装配文件转换而来，未安装末端执行器。控制器标定尚未验证。"
  ],
  "preview": [
    "Blue = planned position",
    "蓝色 = 计划位置"
  ],
  "actualLegend": [
    "White = current position",
    "白色 = 当前位置"
  ],
  "resetView": [
    "Reset view",
    "重置视角"
  ],
  "previewHelp": [
    "Set a target, check the preview, then move.",
    "设置目标，检查预览，再执行移动。"
  ],
  "xyzHelp": [
    "XYZ keeps the current flange orientation. Movement follows joint interpolation.",
    "XYZ 保持当前法兰姿态。移动采用关节插值。"
  ],
  "move": [
    "Move in simulation",
    "在模拟中移动"
  ],
  "sync": [
    "Use current position",
    "使用当前位置"
  ],
  "speed": [
    "Simulation speed",
    "模拟速度"
  ],
  "record": [
    "Record",
    "录制"
  ],
  "endRecord": [
    "Finish recording",
    "结束录制"
  ],
  "recordHint": [
    "Record saves each completed movement.",
    "录制会保存每次完成的移动。"
  ],
  "ready": [
    "Ready",
    "就绪"
  ],
  "recording": [
    "Recording",
    "录制中"
  ],
  "running": [
    "Playing",
    "正在回放"
  ],
  "complete": [
    "Playback complete",
    "回放完成"
  ],
  "stopped": [
    "Stopped",
    "已停止"
  ],
  "paused": [
    "Paused",
    "已暂停"
  ],
  "run": [
    "Play in simulation",
    "在模拟中回放"
  ],
  "pause": [
    "Pause",
    "暂停"
  ],
  "resume": [
    "Resume",
    "继续"
  ],
  "clear": [
    "New recording",
    "新建录制"
  ],
  "clearConfirm": [
    "Clear these steps and start a new recording?",
    "清空这些步骤并开始新的录制？"
  ],
  "clearYes": [
    "Clear steps",
    "清空步骤"
  ],
  "cancel": [
    "Cancel",
    "取消"
  ],
  "export": [
    "Save file",
    "保存文件"
  ],
  "import": [
    "Load file",
    "加载文件"
  ],
  "sessionOnly": [
    "Save your program before reloading.",
    "刷新前请保存程序。"
  ],
  "steps": [
    "Steps",
    "步骤"
  ],
  "empty": [
    "Your movements will appear here.",
    "你的移动步骤将在这里显示。"
  ],
  "emptyHelp": [
    "Turn on Record, preview a flange position, then press Move.",
    "开启录制，预览法兰位置，再按移动。"
  ],
  "time": [
    "Playback time",
    "回放时间"
  ],
  "moves": [
    "Moves",
    "移动次数"
  ],
  "actions": [
    "Actions",
    "动作次数"
  ],
  "timerNote": [
    "Includes travel to the recorded start. Paused time is excluded.",
    "包含移至录制起点的时间，不含暂停时间。"
  ],
  "delete": [
    "Delete step",
    "删除步骤"
  ],
  "previewStep": [
    "Preview step",
    "预览步骤"
  ],
  "moveStep": [
    "Move",
    "移动"
  ],
  "startPose": [
    "Recorded start",
    "录制起点"
  ],
  "readOnly": [
    "Physical motion is locked. This connection reads positions only.",
    "实际运动已锁定。此连接仅用于读取位置。"
  ],
  "simOnly": [
    "No robot is connected. All movements happen in the browser.",
    "当前未连接机械臂。所有移动仅在浏览器中模拟。"
  ],
  "connectTitle": [
    "Connect to the local gateway",
    "连接本地网关"
  ],
  "connectHelp": [
    "Open this workspace from the local gateway to view robot readings. GitHub Pages runs the simulator.",
    "从本地网关打开此工作台可查看机械臂读数。GitHub Pages 用于运行模拟器。"
  ],
  "token": [
    "Gateway access token",
    "网关访问令牌"
  ],
  "connect": [
    "Connect read only",
    "连接（只读）"
  ],
  "disconnect": [
    "Return to simulation",
    "返回模拟"
  ],
  "dismiss": [
    "Close",
    "关闭"
  ],
  "notGateway": [
    "No local gateway found. Start the gateway and open its local address.",
    "未找到本地网关。请启动网关并打开其本地地址。"
  ],
  "authError": [
    "Access token not accepted.",
    "访问令牌不正确。"
  ],
  "connectionError": [
    "Cannot read the controller. Check the gateway and connection.",
    "无法读取控制器。请检查网关与连接。"
  ],
  "staleTelemetry": [
    "Robot readings are missing, invalid or stale.",
    "机械臂读数缺失、无效或已过期。"
  ],
  "jointLimit": [
    "Target exceeds reference joint limits.",
    "目标超出参考关节限位。"
  ],
  "floorCollision": [
    "Red preview: movement intersects the floor.",
    "红色预览：移动将与地面碰撞。"
  ],
  "unreachable": [
    "This XYZ target cannot be reached while holding this orientation. Try joint controls.",
    "保持此姿态无法到达该 XYZ 目标。请尝试关节控制。"
  ],
  "numbers": [
    "Enter a valid number in every field.",
    "请在每个输入框中填写有效数字。"
  ],
  "pathReady": [
    "Preview ready · CAD floor check",
    "预览就绪 · CAD 地面检查"
  ],
  "busy": [
    "Wait for movement to finish.",
    "请等待移动完成。"
  ],
  "clearFirst": [
    "Start a new recording to replace the existing steps.",
    "请新建录制以替换现有步骤。"
  ],
  "tooManySteps": [
    "Maximum 100 steps. Save or start a new recording.",
    "最多 100 步。请保存或新建录制。"
  ],
  "invalidProgram": [
    "This is not a compatible bare-FR5 movement program. Earlier gripper programs are not supported.",
    "此文件不是兼容的裸 FR5 移动程序，不支持先前包含夹爪的程序。"
  ],
  "blockedProgram": [
    "The program contains a blocked movement. Edit the steps before playback.",
    "程序包含受阻的移动。请先编辑步骤再回放。"
  ],
  "emptyProgram": [
    "Record a movement first.",
    "请先录制移动。"
  ],
  "loaded": [
    "Program loaded. Review the steps before playback.",
    "程序已加载。请检查步骤后回放。"
  ],
  "saved": [
    "Program file saved.",
    "程序文件已保存。"
  ],
  "webgl": [
    "3D is unavailable. Enable WebGL to use the workspace.",
    "3D 不可用。请启用 WebGL 后使用工作台。"
  ],
  "sceneLabel": [
    "Standard FR5 CAD model, bare flange and planned movement",
    "标准 FR5 CAD 模型、裸法兰与计划移动"
  ],
  "liveNote": [
    "Live joints and flange position come from the controller. The CAD model is nominal, not individually calibrated.",
    "实时关节与法兰位置来自控制器。CAD 模型为标称模型，未经单机标定。"
  ],
  "fault": [
    "Controller fault",
    "控制器故障"
  ],
  "readings": [
    "Controller readings",
    "控制器读数"
  ],
  "noReadings": [
    "No current readings",
    "暂无当前读数"
  ],
  "software": [
    "Controller version",
    "控制器版本"
  ],
  "notConfigured": [
    "Not verified",
    "尚未核实"
  ],
  "framework": [
    "FAIRINO standard FR5",
    "FAIRINO 标准 FR5"
  ],
  "programLocked": [
    "Return to simulation to edit or play a program.",
    "返回模拟模式后可编辑或回放程序。"
  ],
  "stationary": [
    "Already at this position",
    "已在此位置"
  ],
  "degrees": [
    "degrees",
    "度"
  ],
  "millimeters": [
    "millimeters",
    "毫米"
  ],
  "modelLoading": [
    "Loading FAIRINO’s FR5 CAD model…",
    "正在加载 FAIRINO FR5 CAD 模型…"
  ],
  "modelError": [
    "The FR5 CAD model could not load. Reload to try again.",
    "FR5 CAD 模型加载失败，请刷新重试。"
  ]
};
Object.assign(strings,toolStrings,environmentStrings);
export function text(lang,key,vars){const value=strings[key]?.[lang==='zh'?1:0];return value??labText(lang,key,vars);}

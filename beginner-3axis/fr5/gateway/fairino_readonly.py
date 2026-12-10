"""Official FAIRINO Python SDK adapter. Reads only; no robot writes are exposed.

Install the supplier-matched official SDK in this Python environment. The
robot_state_pkg.frame_cnt freshness check is required: unsupported SDKs fail closed.
"""
import contextlib
import json
import math
import sys
import time


def vector_result(value, length):
    if not isinstance(value, (tuple, list)) or len(value) != 2 or value[0] != 0:
        raise ValueError('SDK query failed')
    vector = value[1]
    if not isinstance(vector, (tuple, list)) or len(vector) != length:
        raise ValueError('SDK shape mismatch')
    if any(isinstance(x, bool) or not isinstance(x, (float, int)) or not math.isfinite(x) for x in vector):
        raise ValueError('Invalid reading')
    return list(vector)


class Reader:
    def __init__(self, robot):
        self.robot = robot

    def read(self):
        # Wait for a newly received SDK status frame on every request. Never
        # relabel cached measurements with a new timestamp after a cable loss.
        first = self.robot.robot_state_pkg.frame_cnt
        deadline = time.monotonic() + 0.8
        while self.robot.robot_state_pkg.frame_cnt == first:
            if time.monotonic() >= deadline:
                raise TimeoutError('No fresh robot status frame')
            time.sleep(0.01)
        joints = vector_result(self.robot.GetActualJointPosDegree(), 6)
        flange = vector_result(self.robot.GetActualToolFlangePose(), 6)
        faults = vector_result(self.robot.GetRobotErrorCode(), 2)
        if any(not isinstance(x, int) for x in faults):
            raise ValueError('Invalid fault codes')
        return dict(schema='bnta.fr5.telemetry/2', model='FR5', source='controller',
                    readOnly=True, motionEnabled=False, joints=joints, flange=flange,
                    faults=faults, sampledAt=int(time.time() * 1000))


def main():
    # Vendor diagnostics must not corrupt the line protocol.
    with contextlib.redirect_stdout(sys.stderr):
        from fairino import Robot
        robot = Robot.RPC(sys.argv[1])
    reader = Reader(robot)
    for line in sys.stdin:
        if line.strip() != 'read':
            continue
        try:
            with contextlib.redirect_stdout(sys.stderr):
                status = reader.read()
            result = dict(ok=True, status=status)
        except Exception:
            result = dict(ok=False)
        print('BNTA_STATUS ' + json.dumps(result, allow_nan=False), flush=True)


if __name__ == '__main__':
    main()

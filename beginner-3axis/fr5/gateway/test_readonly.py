import math
import unittest
from unittest.mock import patch
from fairino_readonly import Reader, vector_result


class FreshState:
    count = 0

    @property
    def frame_cnt(self):
        self.count += 1
        return self.count % 256


class FakeRobot:
    robot_state_pkg = FreshState()

    def GetActualJointPosDegree(self):
        return 0, [0, -90, 90, -90, -90, 0]

    def GetActualToolFlangePose(self):
        return 0, [100, 200, 300, 0, 0, 0]

    def GetRobotErrorCode(self):
        return 0, [0, 0]


class ReadOnlyTests(unittest.TestCase):
    def test_readings_are_returned_without_any_motion_api(self):
        result = Reader(FakeRobot()).read()
        self.assertEqual(result['source'], 'controller')
        self.assertFalse(result['motionEnabled'])
        self.assertTrue(result['readOnly'])
        self.assertEqual(result['flange'], [100, 200, 300, 0, 0, 0])

    def test_bad_sdk_results_are_rejected(self):
        for value in [3, (1, [0]*6), (0, [0]*7), (0, [math.nan]*6), (0, [True]*6)]:
            with self.assertRaises(ValueError):
                vector_result(value, 6)

    def test_frozen_status_frame_is_rejected(self):
        robot = FakeRobot()
        robot.robot_state_pkg = type('Frozen', (), {'frame_cnt': 1})()
        with patch('fairino_readonly.time.monotonic', side_effect=[0, 1]):
            with self.assertRaises(TimeoutError):
                Reader(robot).read()


if __name__ == '__main__':
    unittest.main()

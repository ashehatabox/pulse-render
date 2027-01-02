import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src", "py"))
from approval_check import said_it
from clone_voice import pieces
from lips_check import wanted
from talking_head import JAW, NOSE, OVAL, face_box, lower_face_mask, smooth, there_and_back


def oval_face():
    pts = np.full((478, 2), (100, 120), np.float32)
    for k, i in enumerate(OVAL):
        a = 2 * np.pi * k / len(OVAL)
        pts[i] = (100 + 50 * np.sin(a), 120 - 70 * np.cos(a))
    pts[NOSE] = (100, 115)
    return pts


class Parts(unittest.TestCase):
    def test_plays_there_and_back_without_a_jump(self):
        ids = [there_and_back(i, 4) for i in range(13)]
        self.assertEqual(ids, [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0])
        self.assertEqual(there_and_back(9, 1), 0)

    def test_smoothing_keeps_a_still_box_still(self):
        self.assertTrue(np.allclose(smooth([[1, 2, 3, 4]] * 9, 3), [1, 2, 3, 4]))

    def test_box_has_the_nose_bridge_in_the_middle(self):
        pts = oval_face()
        x1, y1, x2, y2 = face_box(pts, 240, 200, margin=0)
        self.assertAlmostEqual((y1 + y2) / 2, pts[NOSE, 1], places=3)
        self.assertAlmostEqual(x1, pts[JAW][:, 0].min(), places=3)

    def test_eyes_are_never_redrawn(self):
        pts = oval_face()
        box = face_box(pts, 240, 200)
        m = lower_face_mask((240, 200), pts, box)
        self.assertEqual(m[: int(pts[NOSE, 1])].max(), 0)
        self.assertGreater(m[165, 100], 0.9)

    def test_text_is_cut_at_sentences(self):
        text = "One two three. " * 40
        out = pieces(text)
        self.assertTrue(all(len(p) < 290 and p.endswith(".") for p in out))
        self.assertEqual(" ".join(out).split(), text.split())

    def test_wanted_mouth_follows_the_cues(self):
        cues = [{"start": 0, "end": 0.2, "value": "A"}, {"start": 0.2, "end": 0.4, "value": "D"}]
        self.assertEqual(wanted(cues, 10).tolist(), [0] * 5 + [1] * 5)

    def test_approval_needs_the_sentence_and_the_code_words(self):
        self.assertTrue(said_it("I agree that Pulse makes AI videos of me. Blue, river!", "blue river"))
        self.assertFalse(said_it("I agree that Pulse makes AI videos of me.", "blue river"))
        self.assertFalse(said_it("I do not agree. Blue river.", "blue river"))
        self.assertFalse(said_it("Blue river.", "blue river"))


if __name__ == "__main__":
    unittest.main()

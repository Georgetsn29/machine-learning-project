import unittest

import numpy as np

from analysis import analyse
from table import Table, UserError, possible_targets
from training import train

random = np.random.default_rng(1)


def table(rows, **types):
    return Table.from_json([{"name": name, "type": kind} for name, kind in types.items()], rows)


GROUPS = table(
    [[i % 3 * 4 + random.normal() if i % 25 else None, random.normal(), i % 3 * 10 + random.random(), "abc"[i % 3]] for i in range(300)],
    x="number", noise="number", score="number", label="category",
)
LINE = table(
    [[x, "pq"[i % 2], 3 * x + i % 2 * 8 + random.normal() * 0.2] for i, x in enumerate(random.random(300) * 10)],
    x="number", kind="category", y="number",
)
METHODS = ["linear", "tree", "neighbours"]


class Training(unittest.TestCase):
    def test_separates_clear_groups(self):
        for method in METHODS:
            with self.subTest(method):
                result = train(GROUPS, "label", ["x", "noise"], method)
                self.assertGreater(result["accuracy"], 0.9)
                self.assertLess(result["baseline"], 0.4)
                self.assertEqual(result["importance"][0]["name"], "x")
                self.assertEqual(np.sum(result["confusion"]), result["testCount"])
                self.assertEqual(result["trainCount"] + result["testCount"], 300)

    def test_guesses_an_amount(self):
        for method in METHODS:
            with self.subTest(method):
                result = train(LINE, "y", ["x", "kind"], method)
                self.assertGreater(result["r2"], 0.9)
                self.assertLess(result["error"], result["baseline"] / 3)
        self.assertLess(train(LINE, "y", ["x", "kind"], "linear")["error"], 0.3)

    def test_noise_is_no_better_than_guessing(self):
        noise = table([[random.normal(), "ab"[random.integers(2)]] for _ in range(1000)], n="number", l="category")
        self.assertAlmostEqual(train(noise, "l", ["n"], "linear")["accuracy"], 0.5, delta=0.12)

    def test_same_training_gives_same_result(self):
        self.assertEqual(train(GROUPS, "label", ["x"], "tree"), train(GROUPS, "label", ["x"], "tree"))

    def test_small_table_with_rare_classes_and_gaps(self):
        rows = [[None, "p" if i % 3 else None, i, "aaaaaaabbbcd"[i % 12]] for i in range(12)]
        small = table(rows, empty="number", kind="category", n="number", label="category")
        for method in METHODS:
            with self.subTest(method):
                self.assertEqual(train(small, "label", ["empty", "kind", "n"], method)["testCount"], 3)

    def test_refuses_bad_choices(self):
        for features, method in [(["label"], "tree"), (["nope"], "tree"), ([], "tree"), (["x"], "magic")]:
            with self.subTest(features=features, method=method), self.assertRaises(UserError):
                train(GROUPS, "label", features, method)


class Analysis(unittest.TestCase):
    def test_marks_the_column_that_gives_the_answer_away(self):
        result = analyse(GROUPS, "label")
        self.assertEqual([column["leak"] for column in result["columns"]], [False, False, True])
        self.assertEqual((result["chart"]["x"], result["chart"]["y"]), ("x", "noise"))
        self.assertEqual(result["columns"][0]["missing"], 12)
        self.assertEqual(sum(result["columns"][0]["histogram"]), 288)

    def test_amounts(self):
        result = analyse(LINE, "y")
        self.assertEqual((result["kind"], result["chart"]["x"], result["chart"]["y"]), ("regression", "x", "y"))
        self.assertGreater(result["columns"][0]["strength"], 0.7)

    def test_same_column_on_both_axes(self):
        self.assertEqual(len(analyse(LINE, "y", "x", "x")["chart"]["points"]), 300)

    def test_possible_targets(self):
        mixed = table([["same", f"note {i}", i] for i in range(30)], one="category", note="text", n="number")
        self.assertEqual(possible_targets(mixed), ["n"])


if __name__ == "__main__":
    unittest.main()

// tests/puzzles.test.js
// Unit tests for puzzle check functions.

import { test } from "node:test";
import assert from "node:assert/strict";
import { PUZZLE_MAP, checkAnswer, checkSequencePrefix } from "../js/engine/puzzles.js";

test("checkAnswer: foyer_front_door_code", (t) => {
  const puzzle = PUZZLE_MAP["foyer_front_door_code"];

  assert.equal(checkAnswer(puzzle, "7483"), true);
  assert.equal(checkAnswer(puzzle, "7482"), false);
  assert.equal(checkAnswer(puzzle, " 7483 "), true); // trimmed
  assert.equal(checkAnswer(puzzle, "7483\n"), true); // trimmed
  assert.equal(checkAnswer(puzzle, "7 4 8 3"), false); // internal spaces NOT allowed for digit_code
});

test("checkAnswer: library_bookcase_order", (t) => {
  const puzzle = PUZZLE_MAP["library_bookcase_order"];

  assert.equal(checkAnswer(puzzle, "B,E,A,C,D"), true);
  assert.equal(checkAnswer(puzzle, "b,e,a,c,d"), true); // case-insensitive
  assert.equal(checkAnswer(puzzle, "B, E, A, C, D"), true); // spaces after commas
  assert.equal(checkAnswer(puzzle, "B,E,A,D,C"), false); // wrong order
  assert.equal(checkAnswer(puzzle, "B,E,A,C"), false); // missing one
});

test("checkAnswer: study_candle_sequence", (t) => {
  const puzzle = PUZZLE_MAP["study_candle_sequence"];

  assert.equal(checkAnswer(puzzle, "1,3,5,2,4"), true);
  assert.equal(checkAnswer(puzzle, "1, 3, 5, 2, 4"), true); // spaces OK
  assert.equal(checkAnswer(puzzle, "13524"), false); // no commas
  assert.equal(checkAnswer(puzzle, "1,3,5,2,4 "), true); // trailing space OK
});

test("checkAnswer: study_mirror_word", (t) => {
  const puzzle = PUZZLE_MAP["study_mirror_word"];

  assert.equal(checkAnswer(puzzle, "department"), true);
  assert.equal(checkAnswer(puzzle, "DEPARTMENT"), true); // case-insensitive
  assert.equal(checkAnswer(puzzle, "Department"), true); // mixed case
  assert.equal(checkAnswer(puzzle, " department "), true); // trimmed
  assert.equal(checkAnswer(puzzle, "deparment"), false); // typo
});

test("checkAnswer: study_safe_combination", (t) => {
  const puzzle = PUZZLE_MAP["study_safe_combination"];

  assert.equal(checkAnswer(puzzle, "3917"), true);
  assert.equal(checkAnswer(puzzle, "3918"), false);
  assert.equal(checkAnswer(puzzle, "39 17"), false); // spaces not allowed in digit_code
  assert.equal(checkAnswer(puzzle, "3917 "), true); // trailing space OK (trimmed)
});

test("checkSequencePrefix: correct so far", (t) => {
  const puzzle = PUZZLE_MAP["library_bookcase_order"];

  assert.equal(checkSequencePrefix(puzzle, ["B"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A", "C"]), "correct_so_far");
});

test("checkSequencePrefix: complete", (t) => {
  const puzzle = PUZZLE_MAP["library_bookcase_order"];

  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A", "C", "D"]), "complete");
});

test("checkSequencePrefix: wrong", (t) => {
  const puzzle = PUZZLE_MAP["library_bookcase_order"];

  assert.equal(checkSequencePrefix(puzzle, ["A"]), "wrong"); // should be B first
  assert.equal(checkSequencePrefix(puzzle, ["B", "A"]), "wrong"); // should be E second
  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A", "C", "X"]), "wrong"); // wrong final
});

test("checkSequencePrefix: candle sequence", (t) => {
  const puzzle = PUZZLE_MAP["study_candle_sequence"];

  assert.equal(checkSequencePrefix(puzzle, ["1"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["1", "3"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["1", "3", "5"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["1", "3", "5", "2"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["1", "3", "5", "2", "4"]), "complete");
  assert.equal(checkSequencePrefix(puzzle, ["1", "2"]), "wrong");
});

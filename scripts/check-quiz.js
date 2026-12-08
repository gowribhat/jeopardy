/* Confirms questions.js loads and every clue can appear on the board.
   Run from the project folder: node scripts/check-quiz.js */
var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.join(__dirname, "..");
var sandbox = { console: console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "public/game.js"), "utf8"), sandbox, { filename: "game.js" });
vm.runInContext(fs.readFileSync(path.join(root, "public/questions.js"), "utf8"), sandbox, { filename: "questions.js" });

var QuizGame = sandbox.QuizGame || sandbox.globalThis.QuizGame;
var QUIZ = sandbox.QUIZ || sandbox.globalThis.QUIZ;
if (!QuizGame || !QUIZ) {
  console.error("Could not load the quiz files.");
  process.exit(1);
}

var failed = 0;
function expect(condition, message) {
  if (!condition) {
    failed += 1;
    console.error("FAIL: " + message);
  }
}

QuizGame.prepareQuiz(QUIZ);
var errors = QuizGame.validateQuiz(QUIZ);
expect(errors.length === 0, "quiz errors:\n" + errors.join("\n"));
expect(Array.isArray(QUIZ.categories) && QUIZ.categories.length > 0, "categories missing");
expect(Array.isArray(QUIZ.questions) && QUIZ.questions.length > 0, "questions missing");

var blankMedia = {};
QUIZ.questions.forEach(function (q) {
  (q.media || []).forEach(function (group) {
    blankMedia[group.key] = { done: true, source: null };
  });
});

QUIZ.questions.forEach(function (q) {
  expect(QuizGame.isOnBoard(q, QUIZ), q.id + " should appear on the board");
});

var todos = QUIZ.questions.filter(function (q) {
  return QuizGame.isIncomplete(q, blankMedia);
});
var todoWithPlaceholder = QUIZ.questions.filter(function (q) {
  return !QuizGame.usableAnswers(q).length;
});
todoWithPlaceholder.forEach(function (q) {
  expect(QuizGame.isIncomplete(q, blankMedia), q.id + " with TODO answer should be marked incomplete");
});

expect(QuizGame.formatAmount(100, { scoreMode: "points" }) === "100 points", "points label");
expect(QuizGame.safeMediaSrc("../secret.jpg") === "", "block parent paths");
expect(QuizGame.safeMediaSrc("images/nepal-flag.jpg") === "images/nepal-flag.jpg", "allow local images");
expect(QuizGame.youtubeVideoId("EzUjghLO3qc") === "EzUjghLO3qc", "allow bare YouTube ids");
expect(
  QuizGame.youtubeVideoId("https://www.youtube.com/watch?v=EzUjghLO3qc") === "EzUjghLO3qc",
  "parse YouTube watch urls"
);

if (failed) {
  console.error(failed + " check(s) failed.");
  process.exit(1);
}
console.log("Quiz data looks OK.");
console.log("On the board: " + QUIZ.questions.length);
console.log("Marked TODO with blank/missing media: " + todos.length);
console.log("Answers still TODO: " + todoWithPlaceholder.length);

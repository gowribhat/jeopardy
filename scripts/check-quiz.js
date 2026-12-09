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

[
  ["xmas-nicholas", "Transcontinental country."],
  ["world-nepal", "Known for sherpas and gurkhas."],
  ["xmas-passports", "The country claims the sea bed of the North Pole."]
].forEach(function (expected) {
  var question = QuizGame.questionById(QUIZ, expected[0]);
  expect(question && question.hint === expected[1], expected[0] + " should have its intended hint");
});

var blankMedia = {};
QUIZ.questions.forEach(function (q) {
  (q.media || []).forEach(function (group) {
    blankMedia[group.key] = { done: true, source: null };
  });
});

QUIZ.questions.forEach(function (q) {
  expect(QuizGame.isOnBoard(q, QUIZ), q.id + " should appear on the board");
});

var diskMedia = {};
var missingOptionalMedia = [];
QUIZ.questions.forEach(function (q) {
  (q.media || []).forEach(function (group) {
    var found = null;
    (group.sources || []).forEach(function (source) {
      if (found) return;
      if (source.kind === "youtube") {
        found = source;
      } else if (source.src && fs.existsSync(path.join(root, "public", source.src))) {
        found = source;
      }
    });
    diskMedia[group.key] = { done: true, source: found };
    if (!found && !group.required && (group.sources || []).length) {
      missingOptionalMedia.push(q.id + " (" + QuizGame.missingFilesText(group) + ")");
    }
  });
});

var todos = QUIZ.questions.filter(function (q) {
  return QuizGame.isIncomplete(q, diskMedia);
});
var todoWithPlaceholder = QUIZ.questions.filter(function (q) {
  return !q.hideAnswerText && !QuizGame.usableAnswers(q).length;
});
todoWithPlaceholder.forEach(function (q) {
  expect(QuizGame.isIncomplete(q, diskMedia), q.id + " with TODO answer should be marked incomplete");
});

var mediaReady = {};
QUIZ.questions.forEach(function (q) {
  (q.media || []).forEach(function (group) {
    mediaReady[group.key] = {
      done: true,
      source: group.sources.length ? group.sources[0] : null
    };
  });
});
var grapes = QUIZ.questions.filter(function (q) {
  return q.id === "sg-grapes";
})[0];
expect(grapes && !QuizGame.isIncomplete(grapes, mediaReady), "required video can complete a textless-answer clue");
expect(QuizGame.isIncomplete(grapes, blankMedia), "textless-answer clue still needs its required media");

expect(QuizGame.formatAmount(100, { scoreMode: "points" }) === "100 points", "points label");
expect(QuizGame.safeMediaSrc("../secret.jpg") === "", "block parent paths");
expect(QuizGame.safeMediaSrc("images/nepal-flag.jpg") === "images/nepal-flag.jpg", "allow local images");
expect(QuizGame.youtubeVideoId("EzUjghLO3qc") === "EzUjghLO3qc", "allow bare YouTube ids");
expect(
  QuizGame.youtubeVideoId("https://www.youtube.com/watch?v=EzUjghLO3qc") === "EzUjghLO3qc",
  "parse YouTube watch urls"
);

var timedQuiz = {
  categories: ["Video"],
  questions: [
    {
      id: "timed-video",
      category: "Video",
      points: 100,
      status: "ready",
      answerType: "one",
      media: [
        {
          sources: [
            { kind: "youtube", videoId: "EzUjghLO3qc", startAt: 42, endAt: 55, autoplay: true }
          ]
        }
      ]
    }
  ]
};
QuizGame.prepareQuiz(timedQuiz);
expect(
  timedQuiz.questions[0].media[0].sources[0].startAt === 42 &&
  timedQuiz.questions[0].media[0].sources[0].endAt === 55 &&
  timedQuiz.questions[0].media[0].sources[0].autoplay,
  "preserve video timing and autoplay through quiz preparation"
);
expect(QuizGame.validateQuiz(timedQuiz).length === 0, "accept valid video timing");
timedQuiz.questions[0].media[0].sources[0].endAt = 42;
expect(QuizGame.validateQuiz(timedQuiz).length > 0, "reject an end time that is not after the start");

if (failed) {
  console.error(failed + " check(s) failed.");
  process.exit(1);
}
console.log("Quiz data looks OK.");
console.log("On the board: " + QUIZ.questions.length);
console.log("Ready to play: " + (QUIZ.questions.length - todos.length));
console.log("Still incomplete: " + todos.length);
todos.forEach(function (q) {
  var reasons = [];
  if (q.status === "draft") reasons.push("status is draft");
  if (!q.hideAnswerText && !QuizGame.usableAnswers(q).length) reasons.push("answer is TODO");
  var missingReq = QuizGame.missingRequiredMedia(q, diskMedia);
  missingReq.forEach(function (group) {
    reasons.push(QuizGame.missingFilesText(group));
  });
  console.log("  - " + q.id + " (" + q.category + " " + q.points + "): " + reasons.join(", "));
});
if (missingOptionalMedia.length) {
  console.log("Missing optional media: " + missingOptionalMedia.length);
  missingOptionalMedia.forEach(function (item) {
    console.log("  - " + item);
  });
}

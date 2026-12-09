(function () {
  "use strict";

  var MIN_TEAMS = 2;
  var MAX_TEAMS = 12;
  var ANSWER_TYPES = ["one", "choose-all", "closest", "performance"];
  var ANSWER_MODES = ["one", "any", "all", "ordered"];
  var PARTICIPATION = ["any", "one", "every"];
  var STATUSES = ["ready", "draft"];

  function cleanText(value) {
    return String(value == null ? "" : value).trim();
  }

  function safeId(id, fallback) {
    var text = cleanText(id);
    if (/^[A-Za-z0-9_-]{1,40}$/.test(text)) return text;
    return fallback;
  }

  function safeQuestionId(id) {
    var text = cleanText(id);
    if (!text || text.length > 80 || /[<>"'`]/.test(text)) return "";
    return text;
  }

  function safeMediaSrc(src) {
    var text = cleanText(src);
    if (!text || text.length > 180) return "";
    if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return "";
    if (text.indexOf("..") !== -1 || text.indexOf("\\") !== -1) return "";
    if (text.charAt(0) === "/" || text.indexOf("//") === 0) return "";
    if (!/^[a-z0-9._/-]+$/i.test(text)) return "";
    return text;
  }

  function youtubeVideoId(value) {
    var text = cleanText(value);
    if (!text) return "";
    if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
    var match = text.match(
      /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i,
    );
    return match ? match[1] : "";
  }

  function usableAnswers(q) {
    return []
      .concat((q && q.answers) || [])
      .map(cleanText)
      .filter(function (answer) {
        return answer && !/^todo$/i.test(answer);
      });
  }

  function extraAnswers(q) {
    return []
      .concat((q && q.alsoAccept) || [])
      .map(cleanText)
      .filter(function (answer) {
        return answer && !/^todo$/i.test(answer);
      });
  }

  function optionList(q) {
    if (!q || !Array.isArray(q.options)) return [];
    return q.options.map(cleanText).filter(Boolean);
  }

  function answerModeOf(q) {
    if (q && ANSWER_MODES.indexOf(q.answerMode) !== -1) return q.answerMode;
    if (q && q.answerType === "choose-all") return "all";
    return "one";
  }

  function participationOf(q) {
    if (q && PARTICIPATION.indexOf(q.participation) !== -1)
      return q.participation;
    return "any";
  }

  function categoriesOf(quiz) {
    return quiz && Array.isArray(quiz.categories) ? quiz.categories : [];
  }

  function structuralProblem(q, quiz) {
    var categories = categoriesOf(quiz);
    if (!q || typeof q !== "object") return "A clue is not an object.";
    if (!cleanText(q.id)) return "A clue is missing an id.";
    if (categories.indexOf(q.category) === -1)
      return q.id + " uses an unknown category.";
    if (STATUSES.indexOf(q.status) === -1)
      return q.id + " must have status ready or draft.";
    if (ANSWER_TYPES.indexOf(q.answerType) === -1)
      return q.id + " has an unknown answerType.";
    if (q.answerMode && ANSWER_MODES.indexOf(q.answerMode) === -1)
      return q.id + " has an unknown answerMode.";
    if (q.participation && PARTICIPATION.indexOf(q.participation) === -1) {
      return q.id + " has an unknown participation.";
    }
    if (!Number.isInteger(q.points) || q.points <= 0)
      return q.id + " needs a positive whole-number point value.";
    if (q.hideAnswerText) {
      var hasRequiredAnswerMedia = (Array.isArray(q.media) ? q.media : []).some(
        function (group) {
          return group && group.required && group.show === "answer";
        },
      );
      if (!hasRequiredAnswerMedia)
        return q.id + " hides answer text but needs required answer media.";
    }
    var mediaProblem = "";
    (Array.isArray(q.media) ? q.media : []).forEach(function (group) {
      (group && Array.isArray(group.sources) ? group.sources : []).forEach(
        function (source) {
          var problem = mediaTimingProblem(source);
          if (problem && !mediaProblem) mediaProblem = problem;
        },
      );
    });
    if (mediaProblem) return q.id + " " + mediaProblem;
    return "";
  }

  function mediaTimingProblem(source) {
    if (!source || (source.startAt == null && source.endAt == null)) return "";
    if (source.kind !== "video" && source.kind !== "youtube") {
      return "can only set startAt and endAt on video or YouTube media.";
    }
    if (
      source.startAt != null &&
      (!Number.isInteger(source.startAt) || source.startAt < 0)
    ) {
      return "needs startAt to be a non-negative whole number of seconds.";
    }
    if (
      source.endAt != null &&
      (!Number.isInteger(source.endAt) || source.endAt < 0)
    ) {
      return "needs endAt to be a non-negative whole number of seconds.";
    }
    var startAt = source.startAt == null ? 0 : source.startAt;
    if (source.endAt != null && source.endAt <= startAt) {
      return "needs endAt to be later than startAt.";
    }
    return "";
  }

  function missingRequiredMedia(q, media) {
    var missing = [];
    ((q && q.media) || []).forEach(function (group) {
      if (!group.required) return;
      var item = media && media[group.key];
      if (!item || !item.done || !item.source) missing.push(group);
    });
    return missing;
  }

  function isIncomplete(q, media) {
    if (!q) return true;
    if (q.status === "draft") return true;
    if (!q.hideAnswerText && !usableAnswers(q).length) return true;
    return missingRequiredMedia(q, media).length > 0;
  }

  function prepareQuiz(quiz) {
    if (!quiz || !Array.isArray(quiz.questions)) return quiz;
    quiz.questions.forEach(function (q) {
      q.media = Array.isArray(q.media) ? q.media : [];
      q.media.forEach(function (group, index) {
        group.key = q.id + ":" + index;
        group.required = Boolean(group.required);
        group.show = group.show === "answer" ? "answer" : "question";
        group.sources = (group.sources || [])
          .map(function (source) {
            if (source && source.kind === "youtube") {
              var videoId = youtubeVideoId(source.videoId || source.src);
              if (!videoId) return null;
              return {
                src: "youtube:" + videoId,
                kind: "youtube",
                videoId: videoId,
                alt: cleanText(source && source.alt),
                startAt: source.startAt,
                endAt: source.endAt,
                autoplay: Boolean(source.autoplay),
              };
            }
            var kind =
              source && (source.kind === "video" || source.kind === "audio")
                ? source.kind
                : "image";
            return {
              src: safeMediaSrc(source && source.src),
              kind: kind,
              alt: cleanText(source && source.alt),
              startAt: source && source.startAt,
              endAt: source && source.endAt,
              autoplay: Boolean(source && source.autoplay),
            };
          })
          .filter(function (source) {
            return source && source.src;
          });
      });
    });
    return quiz;
  }

  function validateQuiz(quiz) {
    var errors = [];
    if (!quiz || !Array.isArray(quiz.categories) || !quiz.categories.length)
      errors.push("Add a categories list.");
    if (!quiz || !Array.isArray(quiz.questions))
      return errors.concat(["Add a questions list."]);
    var seen = {};
    quiz.questions.forEach(function (q) {
      var problem = structuralProblem(q, quiz);
      if (problem) errors.push(problem);
      var id = q && cleanText(q.id);
      if (id && seen[id]) errors.push("Duplicate id: " + id);
      if (id) seen[id] = true;
    });
    return errors;
  }

  function isOnBoard(q, quiz) {
    return !structuralProblem(q, quiz);
  }

  // Kept for older call sites: any structurally valid clue can be opened for review.
  function isPlayable(q, media, quiz) {
    return isOnBoard(q, quiz);
  }

  function missingFilesText(group) {
    var files = (group.sources || [])
      .map(function (source) {
        if (source.kind === "youtube")
          return "YouTube video " + (source.videoId || "");
        return source.src;
      })
      .filter(Boolean);
    if (!files.length) return "A file path is missing.";
    if (files.length === 1) return "Add " + files[0];
    return (
      "Add " + files.slice(0, -1).join(", ") + " or " + files[files.length - 1]
    );
  }

  function formatAmount(amount, scoreState) {
    var n = Number(amount);
    var value = Number.isFinite(n) ? String(n) : "0";
    if (
      !scoreState ||
      scoreState.scoreMode === "points" ||
      scoreState.scoreMode == null
    )
      return value + " points";
    if (scoreState.scoreMode === "money") return "$" + value;
    var label = cleanText(scoreState.customLabel);
    if (!label) return value + " points";
    return value + " " + label;
  }

  function parseNumber(raw) {
    var text = cleanText(raw).replace(/,/g, "");
    if (!text || !/^-?\d+(\.\d+)?$/.test(text)) return null;
    var n = Number(text);
    return Number.isFinite(n) ? n : null;
  }

  function wholeAmount(raw) {
    var text = cleanText(raw).replace(/,/g, "");
    if (!/^\d+$/.test(text)) return null;
    var n = Number(text);
    if (!Number.isInteger(n) || n <= 0 || n > 1000000) return null;
    return n;
  }

  function roundedDiff(actual, value) {
    return Math.round(Math.abs(value - actual) * 10000) / 10000;
  }

  function closestTeamIds(actual, entries) {
    if (!Number.isFinite(actual) || !entries || !entries.length) return [];
    var best = Infinity;
    entries.forEach(function (entry) {
      var diff = roundedDiff(actual, entry.value);
      if (diff < best) best = diff;
    });
    return entries
      .filter(function (entry) {
        return roundedDiff(actual, entry.value) === best;
      })
      .map(function (entry) {
        return entry.teamId;
      });
  }

  function createTeam(n) {
    var token = Math.random().toString(36).slice(2, 8);
    return { id: "t" + n + "x" + token, name: "Team " + n, score: 0 };
  }

  function displayName(team, index) {
    var name = cleanText(team && team.name);
    return name || "Team " + (Number(index) + 1);
  }

  function leaderIds(teams) {
    if (!teams || teams.length < 2) return [];
    var max = teams[0].score;
    teams.forEach(function (team) {
      if (team.score > max) max = team.score;
    });
    var leaders = teams.filter(function (team) {
      return team.score === max;
    });
    if (leaders.length === teams.length) return [];
    return leaders.map(function (team) {
      return team.id;
    });
  }

  var DEFAULT_TEAMS = 8;

  function defaultState() {
    var teams = [];
    for (var i = 1; i <= DEFAULT_TEAMS; i++) teams.push(createTeam(i));
    return {
      teams: teams,
      scoreMode: "money",
      customLabel: "",
      usedIds: [],
      screen: "setup",
      started: false,
      active: null,
    };
  }

  function questionById(quiz, id) {
    if (!quiz || !Array.isArray(quiz.questions)) return null;
    for (var i = 0; i < quiz.questions.length; i++) {
      if (quiz.questions[i].id === id) return quiz.questions[i];
    }
    return null;
  }

  function normalizeActive(active, teams, quiz) {
    if (!active || typeof active !== "object") return null;
    var questionId = safeQuestionId(active.questionId);
    var question = questionById(quiz, questionId);
    if (!question) return null;
    var teamIds = {};
    teams.forEach(function (team) {
      teamIds[team.id] = true;
    });
    var selected = {};
    if (active.selected && typeof active.selected === "object") {
      Object.keys(active.selected).forEach(function (id) {
        if (teamIds[id] && active.selected[id]) selected[id] = true;
      });
    }
    var guesses = {};
    teams.forEach(function (team) {
      var raw = active.guesses && active.guesses[team.id];
      guesses[team.id] = raw == null ? "" : String(raw).slice(0, 40);
    });
    var closestIds = null;
    if (Array.isArray(active.closestIds)) {
      closestIds = active.closestIds.filter(function (id) {
        return teamIds[id];
      });
    }
    var amount =
      active.amount == null
        ? String(question.points)
        : String(active.amount).slice(0, 12);
    return {
      questionId: question.id,
      revealed: Boolean(active.revealed),
      review: Boolean(active.review),
      amount: amount,
      selected: selected,
      guesses: guesses,
      actual: active.actual == null ? "" : String(active.actual).slice(0, 40),
      closestIds: closestIds,
    };
  }

  function normalizeState(raw, quiz) {
    if (!raw || typeof raw !== "object") return defaultState();
    var teams = Array.isArray(raw.teams)
      ? raw.teams.slice(0, MAX_TEAMS).map(function (team, index) {
          var fallback = createTeam(index + 1);
          return {
            id: safeId(team && team.id, fallback.id),
            name: cleanText(team && team.name).slice(0, 40),
            score: Number.isFinite(Number(team && team.score))
              ? Math.round(Number(team.score))
              : 0,
          };
        })
      : [];
    var seen = {};
    teams.forEach(function (team, index) {
      if (seen[team.id]) team.id = createTeam(index + 30).id;
      seen[team.id] = true;
      if (!team.name) team.name = "Team " + (index + 1);
    });
    if (!teams.length) return defaultState();
    while (teams.length < MIN_TEAMS) teams.push(createTeam(teams.length + 1));
    var started = Boolean(raw.started);
    var screen =
      raw.screen === "board" ||
      raw.screen === "question" ||
      raw.screen === "setup" ||
      raw.screen === "final"
        ? raw.screen
        : "setup";
    if (!started) screen = "setup";
    var active = normalizeActive(raw.active, teams, quiz);
    if (screen === "question" && !active) screen = "board";
    if (screen === "final" && !started) screen = "setup";
    if (active && active.review) active.revealed = true;
    var usedIds = [];
    var usedSeen = {};
    if (Array.isArray(raw.usedIds)) {
      raw.usedIds.forEach(function (id) {
        var safe = safeQuestionId(id);
        if (safe && !usedSeen[safe]) {
          usedSeen[safe] = true;
          usedIds.push(safe);
        }
      });
    }
    return {
      teams: teams,
      scoreMode: "money",
      customLabel: cleanText(raw.customLabel).slice(0, 24),
      usedIds: usedIds,
      screen: screen,
      started: started,
      active: active,
    };
  }

  globalThis.QuizGame = {
    MIN_TEAMS: MIN_TEAMS,
    MAX_TEAMS: MAX_TEAMS,
    cleanText: cleanText,
    safeMediaSrc: safeMediaSrc,
    youtubeVideoId: youtubeVideoId,
    usableAnswers: usableAnswers,
    extraAnswers: extraAnswers,
    optionList: optionList,
    answerModeOf: answerModeOf,
    participationOf: participationOf,
    prepareQuiz: prepareQuiz,
    validateQuiz: validateQuiz,
    structuralProblem: structuralProblem,
    missingRequiredMedia: missingRequiredMedia,
    isIncomplete: isIncomplete,
    isOnBoard: isOnBoard,
    isPlayable: isPlayable,
    missingFilesText: missingFilesText,
    formatAmount: formatAmount,
    parseNumber: parseNumber,
    wholeAmount: wholeAmount,
    roundedDiff: roundedDiff,
    closestTeamIds: closestTeamIds,
    createTeam: createTeam,
    displayName: displayName,
    leaderIds: leaderIds,
    defaultState: defaultState,
    questionById: questionById,
    normalizeState: normalizeState,
  };
})();

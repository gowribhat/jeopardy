(function () {
  "use strict";

  var STORAGE_KEY = "sg-christmas-party-quiz-v1";
  var root = document.getElementById("app");
  if (!root) return;
  if (!globalThis.QuizGame || !globalThis.QUIZ) {
    root.textContent = "The quiz files did not load. Keep index.html, game.js, questions.js, app.js, and styles.css in the same folder.";
    return;
  }

  var QuizGame = globalThis.QuizGame;
  var QUIZ = globalThis.QUIZ;
  QuizGame.prepareQuiz(QUIZ);

  var state = QuizGame.normalizeState(loadRaw(), QUIZ);
  var ui = {
    focusKey: "",
    hintVisible: false,
    confirm: null,
    lightbox: null,
    maskActual: true,
    showDock: true,
    presenting: false,
    menuOpen: false,
    adjustTeamId: "",
    adjustAmount: "100",
    scoreMoment: null,
    scoreMomentTimer: null,
    podiumRevealed: 0,
    media: {}
  };
  var ignoringPop = false;

  function loadRaw() {
    try {
      var text = localStorage.getItem(STORAGE_KEY);
      return text ? JSON.parse(text) : null;
    } catch (err) {
      return null;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* Private browsing can block storage. The game still runs. */
    }
  }

  function h(tag, props) {
    var node = tag === "svg" || tag === "path"
      ? document.createElementNS("http://www.w3.org/2000/svg", tag)
      : document.createElement(tag);
    var p = props || {};
    Object.keys(p).forEach(function (key) {
      var value = p[key];
      if (value == null) return;
      if (key === "class") {
        if (node.namespaceURI === "http://www.w3.org/2000/svg") node.setAttribute("class", String(value));
        else node.className = String(value);
      }
      else if (key === "dataset" && typeof value === "object") {
        Object.keys(value).forEach(function (dataKey) {
          if (value[dataKey] != null) node.dataset[dataKey] = String(value[dataKey]);
        });
      } else if (key === "open" || key === "checked" || key === "disabled" || key === "selected") {
        node[key] = Boolean(value);
      } else if (key === "value") {
        node.value = value;
      } else if (value === false) {
        return;
      } else if (value === true) {
        node.setAttribute(key, "");
      } else {
        node.setAttribute(key, String(value));
      }
    });
    if (tag === "button" && !node.hasAttribute("type")) node.type = "button";
    for (var i = 2; i < arguments.length; i++) appendChild(node, arguments[i]);
    return node;
  }

  function appendChild(node, child) {
    if (Array.isArray(child)) {
      child.forEach(function (item) {
        appendChild(node, item);
      });
      return;
    }
    if (child == null || child === false) return;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }

  function cssEscape(value) {
    if (window.CSS && typeof CSS.escape === "function") return CSS.escape(String(value));
    return String(value).replace(/[^a-zA-Z0-9_-]/g, "\\$&");
  }

  function flash(message) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message || "";
    clearTimeout(flash.timer);
    if (!message) return;
    flash.timer = setTimeout(function () {
      toast.textContent = "";
    }, 3800);
  }

  function blankMedia() {
    var media = {};
    QUIZ.questions.forEach(function (q) {
      (q.media || []).forEach(function (group) {
        media[group.key] = { done: false, source: null };
      });
    });
    return media;
  }

  function probeSource(source) {
    if (source.kind === "youtube") {
      return Promise.resolve(Boolean(source.videoId || QuizGame.youtubeVideoId(source.src)));
    }
    var src = QuizGame.safeMediaSrc(source.src);
    if (!src) return Promise.resolve(false);
    if (source.kind === "image") {
      return fetch(src, { method: "GET", cache: "no-cache" })
        .then(function (response) {
          return Boolean(response && response.ok);
        })
        .catch(function () {
          return false;
        });
    }
    return new Promise(function (resolve) {
      var settled = false;
      var timer = setTimeout(function () {
        finish(false);
      }, 4000);
      function finish(ok) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(Boolean(ok));
      }
      try {
        var el = document.createElement(source.kind === "video" ? "video" : "audio");
        el.preload = "metadata";
        el.onloadedmetadata = function () {
          finish(true);
        };
        el.onerror = function () {
          finish(false);
        };
        el.src = src;
      } catch (err) {
        finish(false);
      }
    });
  }

  function resolveGroup(group) {
    return Promise.all(
      (group.sources || []).map(function (source) {
        return probeSource(source).then(function (ok) {
          return { source: source, ok: ok };
        });
      })
    ).then(function (checks) {
      for (var i = 0; i < checks.length; i++) {
        if (checks[i].ok) return checks[i].source;
      }
      return null;
    });
  }

  function checkMedia() {
    var groups = [];
    QUIZ.questions.forEach(function (q) {
      (q.media || []).forEach(function (group) {
        groups.push(group);
      });
    });
    if (!groups.length) return;
    Promise.all(
      groups.map(function (group) {
        return resolveGroup(group)
          .then(function (source) {
            ui.media[group.key] = { done: true, source: source };
          })
          .catch(function () {
            ui.media[group.key] = { done: true, source: null };
          });
      })
    ).then(function () {
      render();
    });
  }

  function currentQuestion() {
    if (!state.active) return null;
    return QuizGame.questionById(QUIZ, state.active.questionId);
  }

  function onBoard(q) {
    return QuizGame.isOnBoard(q, QUIZ);
  }

  function render() {
    var active = document.activeElement;
    var previous = active && active.dataset ? active.dataset.focus || "" : "";
    var start = active && typeof active.selectionStart === "number" ? active.selectionStart : null;
    var end = active && typeof active.selectionEnd === "number" ? active.selectionEnd : null;
    var preferred = ui.focusKey || previous;
    ui.focusKey = "";
    root.replaceChildren(shell());
    document.body.classList.toggle("locked", Boolean(ui.confirm || ui.lightbox));
    document.title = QUIZ.title || "Christmas Party Quiz";
    if (ui.confirm) {
      var yes = root.querySelector("[data-action='confirm-yes']");
      if (yes) yes.focus();
      return;
    }
    if (!preferred) return;
    var next = root.querySelector('[data-focus="' + cssEscape(preferred) + '"]');
    if (!next || typeof next.focus !== "function") return;
    next.focus();
    if (preferred === previous && start != null && typeof next.setSelectionRange === "function") {
      try {
        next.setSelectionRange(start, end);
      } catch (err) {
        /* Some inputs do not allow a caret. */
      }
    }
  }

  function shell() {
    var dataset = { screen: state.screen };
    if (state.screen === "question" && state.active) {
      dataset.revealed = state.active.revealed ? "true" : "false";
      if (state.active.review) dataset.review = "true";
    }
    return h(
      "div",
      { class: "shell" + (ui.presenting ? " presenting" : ""), dataset: dataset },
      h("div", { class: "atmosphere", "aria-hidden": "true" }),
      header(),
      state.screen === "setup" ? setupView() : null,
      state.screen === "board" ? boardView() : null,
      state.screen === "question" ? questionView() : null,
      state.screen === "final" ? finalView() : null,
      confirmView(),
      lightboxView()
    );
  }

  function header() {
    var label = screenLabel();
    var brand = h(
      "div",
      { class: "brand" },
      h(
        "div",
        {},
        h("h1", {}, QUIZ.title || "Christmas Party Quiz"),
        label ? h("p", { class: "screen-label" }, label) : null
      )
    );
    var actions = state.screen === "setup" ? null : h("div", { class: "top-aside" }, settingsMenu());
    return h(
      "header",
      { class: "top" },
      h("div", { class: "top-row" }, brand, actions),
      state.screen === "setup" || state.screen === "final" ? null : chipRow()
    );
  }

  function screenLabel() {
    if (state.screen === "final") return "Final scores";
    if (state.screen === "question" && state.active && state.active.review) return "Played clue";
    return "";
  }

  function historyPayload() {
    return {
      screen: state.screen,
      questionId: state.active ? state.active.questionId : "",
      review: Boolean(state.active && state.active.review)
    };
  }

  function historyUrl() {
    if (state.screen === "question" && state.active) {
      return "#clue/" + encodeURIComponent(state.active.questionId) + (state.active.review ? "/view" : "");
    }
    if (state.screen === "final") return "#final";
    if (state.screen === "board") return "#board";
    return "#setup";
  }

  function pushHistory() {
    if (ignoringPop) return;
    history.pushState(historyPayload(), "", historyUrl());
  }

  function replaceHistory() {
    if (ignoringPop) return;
    history.replaceState(historyPayload(), "", historyUrl());
  }

  function chipRow() {
    var leaders = QuizGame.leaderIds(state.teams);
    return h(
      "div",
      { class: "chip-row" },
      state.teams.map(function (team, index) {
        var name = QuizGame.displayName(team, index);
        var leading = leaders.indexOf(team.id) !== -1;
        var scoreMoment = ui.scoreMoment && ui.scoreMoment[team.id];
        return h(
          "div",
          {
            class: "chip" + (leading ? " leader" : "") + (scoreMoment ? " score-changed" : ""),
            "aria-label": name + (leading ? ", in the lead, " : ", ") + QuizGame.formatAmount(team.score, state)
          },
          h("span", { class: "chip-name" }, (leading ? "★ " : "") + name),
          h(
            "span",
            { class: "chip-score-line" },
            h(
              "span",
              { class: "chip-score" + (team.score < 0 ? " is-negative" : "") },
              QuizGame.formatAmount(team.score, state)
            ),
            scoreMoment ? h("span", { class: "score-moment", "aria-hidden": "true" }, scoreMoment) : null
          ),
        );
      })
    );
  }

  function settingsMenu() {
    var teamId = ui.adjustTeamId && state.teams.some(function (team) { return team.id === ui.adjustTeamId; })
      ? ui.adjustTeamId
      : state.teams[0].id;
    var items = [
      h("button", { class: "menu-item", type: "button", dataset: { action: "edit-teams" } }, "Edit teams"),
      h(
        "button",
        { class: "menu-item", type: "button", dataset: { action: "present" } },
        ui.presenting ? "End presentation" : "Present"
      )
    ];
    if (state.started) {
      if (state.screen !== "final") {
        items.push(h("button", { class: "menu-item", type: "button", dataset: { action: "end-game" } }, "End game"));
      }
      items.push(h("button", { class: "menu-item", type: "button", dataset: { action: "ask-new-game" } }, "New game"));
    }
    return h(
      "details",
      { class: "settings-menu", open: ui.menuOpen },
      h(
        "summary",
        { "aria-label": "Host settings" },
        h(
          "svg",
          {
            class: "settings-icon",
            viewBox: "0 0 24 24",
            "aria-hidden": "true",
            focusable: "false"
          },
          h("path", {
            d: "M19.14 12.94c.04-.3.06-.62.06-.94s-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.28 7.28 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.74a.5.5 0 0 0-.5.42L9.27 4.96c-.59.23-1.14.55-1.63.94l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.49.39 1.04.71 1.63.94l.36 2.54a.5.5 0 0 0 .5.42h3.74a.5.5 0 0 0 .5-.42l.36-2.54c.59-.23 1.14-.55 1.63-.94l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"
          })
        )
      ),
      h(
        "div",
        { class: "settings-panel" },
        h("div", { class: "menu-list" }, items),
        h("div", { class: "menu-divider" }, "Adjust scores"),
        h(
          "div",
          { class: "adjust-body" },
          h(
            "label",
            { class: "field" },
            "Team",
            h(
              "select",
              { id: "adjust-team", dataset: { bind: "adjust-team", focus: "adjust-team" } },
              state.teams.map(function (team, index) {
                return h("option", { value: team.id, selected: team.id === teamId }, QuizGame.displayName(team, index));
              })
            )
          ),
          h(
            "label",
            { class: "field" },
            "Amount",
            h("input", {
              id: "adjust-amount",
              type: "text",
              inputmode: "numeric",
              value: ui.adjustAmount,
              autocomplete: "off",
              dataset: { bind: "adjust-amount", focus: "adjust-amount" }
            })
          ),
          h(
            "div",
            { class: "btn-row" },
            h("button", { class: "btn btn-primary btn-small", dataset: { action: "adjust-add" } }, "Add"),
            h("button", { class: "btn btn-ghost btn-small", dataset: { action: "adjust-deduct" } }, "Deduct")
          )
        )
      )
    );
  }

  function setupView() {
    return h(
      "main",
      { class: "panel setup", id: "main" },
      h("h2", {}, "Teams"),
      state.teams.map(function (team, index) {
        return h(
          "div",
          { class: "team-row" },
          h("label", { class: "sr-only", for: "team-" + team.id }, "Team " + (index + 1) + " name"),
          h("input", {
            id: "team-" + team.id,
            type: "text",
            maxlength: "40",
            value: team.name,
            autocomplete: "off",
            dataset: { bind: "team-name", id: team.id, focus: "team-" + team.id }
          }),
          h(
            "button",
            {
              class: "btn btn-ghost btn-small",
              disabled: state.teams.length <= QuizGame.MIN_TEAMS,
              dataset: { action: "remove-team", id: team.id }
            },
            "Remove"
          )
        );
      }),
      h(
        "div",
        { class: "btn-row" },
        h(
          "button",
          {
            class: "btn btn-secondary",
            disabled: state.teams.length >= QuizGame.MAX_TEAMS,
            dataset: { action: "add-team" }
          },
          "Add team"
        ),
        h(
          "button",
          { class: "btn btn-primary btn-large", dataset: { action: "start" } },
          state.started ? "Back to the game" : "Start the game"
        )
      )
    );
  }

  function boardView() {
    var left = QUIZ.questions.filter(function (q) {
      return onBoard(q) && state.usedIds.indexOf(q.id) === -1;
    }).length;
    var todoLeft = QUIZ.questions.filter(function (q) {
      return onBoard(q) && state.usedIds.indexOf(q.id) === -1 && QuizGame.isIncomplete(q, ui.media);
    }).length;
    var checking = Object.keys(ui.media).some(function (key) {
      return !ui.media[key].done;
    });
    var progress = left === 0 ? "No clues left on the board." : left + (left === 1 ? " clue left." : " clues left.");
    if (todoLeft) progress += " " + todoLeft + (todoLeft === 1 ? " still marked TODO." : " still marked TODO.");
    if (checking) progress += " Still checking pictures and clips.";
    return h(
      "main",
      { id: "main" },
      h("p", { class: "progress" }, progress),
      h(
        "div",
        { class: "board" },
        QUIZ.categories.map(function (category) {
          var clues = QUIZ.questions
            .filter(function (q) {
              return q.category === category && onBoard(q);
            })
            .sort(function (a, b) {
              return a.points - b.points || String(a.id).localeCompare(String(b.id));
            });
          return h(
            "section",
            { class: "column" },
            h("h2", { class: "column-title" }, category),
            clues.length
              ? clues.map(function (q) {
                  var label = QuizGame.formatAmount(q.points, state);
                  var incomplete = QuizGame.isIncomplete(q, ui.media);
                  if (state.usedIds.indexOf(q.id) !== -1) {
                    return h(
                      "button",
                      {
                        class: "tile tile-used",
                        dataset: { action: "open", questionId: q.id, focus: "tile-" + q.id },
                        "aria-label": category + ", " + label + ", played, view again"
                      },
                      h("span", { class: "tile-points" }, label),
                      h("span", { class: "tile-state" }, "Played")
                    );
                  }
                  return h(
                    "button",
                    {
                      class: "tile" + (incomplete ? " tile-todo" : ""),
                      dataset: { action: "open", questionId: q.id, focus: "tile-" + q.id },
                      "aria-label": category + ", " + label + (incomplete ? ", TODO" : "")
                    },
                    h("span", { class: "tile-points" }, label),
                    incomplete ? h("span", { class: "tile-state" }, "TODO") : null
                  );
                })
              : h("p", { class: "empty-col" }, "No clues yet")
          );
        })
      )
    );
  }

  function questionView() {
    var q = currentQuestion();
    if (!q || !state.active) {
      return h(
        "main",
        { id: "main" },
        h("p", {}, "That clue is no longer available."),
        h("button", { class: "btn btn-primary", dataset: { action: "back-board" } }, "Back to board")
      );
    }
    var review = Boolean(state.active.review);
    var revealed = state.active.revealed || review;
    var answerMedia = mediaView(q, "answer");
    var questionMedia = mediaView(q, "question");
    var showAnswerMedia = Boolean(revealed && answerMedia);
    var activeMedia = showAnswerMedia ? answerMedia : questionMedia;
    var textOnly = !activeMedia;
    var hintControl = q.hint
      ? h(
          "div",
          { class: "hint-control" },
          h(
            "button",
            {
              class: "hint-toggle",
              type: "button",
              dataset: { action: "toggle-hint", focus: "hint-toggle" },
              "aria-expanded": ui.hintVisible ? "true" : "false",
              "aria-controls": "clue-hint",
              "aria-label": ui.hintVisible ? "Hide hint" : "Show hint",
              title: ui.hintVisible ? "Hide hint" : "Show hint"
            },
            h(
              "svg",
              {
                class: "hint-icon",
                viewBox: "0 0 24 24",
                "aria-hidden": "true",
                focusable: "false"
              },
              h("path", {
                d: "M12 2a7 7 0 0 0-4 12.74c.62.46 1 1.19 1 1.97V17h6v-.29c0-.78.38-1.51 1-1.97A7 7 0 0 0 12 2zm-3 16h6v1H9zm1 2h4a2 2 0 0 1-4 0z"
              })
            )
          ),
          h("p", { class: "hint-text", id: "clue-hint", hidden: !ui.hintVisible }, q.hint)
        )
      : null;
    var heading = h(
      "div",
      { class: "clue-heading" },
      h(
        "button",
        {
          class: "back-link",
          type: "button",
          dataset: { action: "back-board" },
          "aria-label": "Back to board"
        },
        "← Board"
      ),
      h(
        "p",
        { class: "clue-meta" },
        h("span", { class: "clue-topic" }, q.category || "Clue"),
        h("span", { class: "clue-meta-sep", "aria-hidden": "true" }, "·"),
        h("span", { class: "clue-points" }, QuizGame.formatAmount(q.points, state)),
        review ? h("span", { class: "clue-review" }, "View only") : null
      )
    );

    var playColumn = h(
      "div",
      { class: "clue-main" + (textOnly ? " clue-main-centered" : "") },
      h(
        "div",
        { class: "prompt-row" },
        h("h2", { class: "prompt" }, q.prompt || ""),
        hintControl
      ),
      activeMedia,
      revealed && !q.hideAnswerText ? answerView(q) : null,
      optionView(q, revealed),
      !revealed && !review ? stageActions(false) : null
    );

    var body;
    if (review) {
      body = h("div", { class: "clue-play" + (textOnly ? " clue-play-centered" : "") }, playColumn);
    } else if (revealed) {
      body = h("div", { class: "clue-split" }, playColumn, h("aside", { class: "score-rail" }, scoreDock(q)));
    } else {
      body = h(
        "div",
        { class: "clue-play" + (textOnly ? " clue-play-centered" : "") },
        playColumn,
        needsGuesses(q) ? h("div", { class: "pre-score" }, dock(q)) : null
      );
    }

    return h(
      "main",
      {
        class:
          "stage" +
          (revealed ? " stage-revealed" : "") +
          (textOnly ? " stage-text-only" : "") +
          (review ? " stage-review" : ""),
        id: "main"
      },
      incompleteBanner(q),
      heading,
      body
    );
  }

  function finalView() {
    var ranked = state.teams
      .map(function (team, index) {
        return { team: team, index: index };
      })
      .sort(function (a, b) {
        return b.team.score - a.team.score || a.index - b.index;
      });
    var podium = ranked.slice(0, 3);
    var revealed = Math.min(ui.podiumRevealed, podium.length);
    var nextRank = podium.length - revealed - 1;
    var justRevealedRank = revealed ? podium.length - revealed : -1;
    var podiumOrder = [1, 0, 2];
    var placeNames = ["1st place", "2nd place", "3rd place"];
    var leaders = QuizGame.leaderIds(state.teams);
    var podiumStatus = revealed === 0
      ? "Ready to reveal the podium?"
      : revealed === podium.length
        ? QuizGame.displayName(podium[0].team, podium[0].index) + " takes the win!"
        : placeNames[justRevealedRank] + " goes to " +
          QuizGame.displayName(podium[justRevealedRank].team, podium[justRevealedRank].index) + "!";
    return h(
      "main",
      { class: "final-screen", id: "main" },
      h("h2", { class: "final-title", tabindex: "-1", dataset: { focus: "final-title" } }, revealed < podium.length ? "The final showdown" : "Final standings"),
      h("p", { class: "podium-prompt", role: "status" }, podiumStatus),
      podium.length
        ? h(
            "div",
            { class: "podium" },
            podiumOrder.filter(function (place) {
              return place < podium.length;
            }).map(function (place) {
              var row = podium[place];
              var isRevealed = place >= podium.length - revealed;
              var isWinner = place === 0;
              var placeClass = ["first", "second", "third"][place];
              return h(
                "div",
                {
                  class: "podium-slot podium-slot-" + placeClass +
                    (isRevealed ? " is-revealed" : " is-hidden") +
                    (place === justRevealedRank ? " is-new" : "")
                },
                h(
                  "div",
                  { class: "podium-result" },
                  h("span", { class: "podium-name" }, isRevealed ? QuizGame.displayName(row.team, row.index) : "???"),
                  h("span", { class: "podium-score" }, isRevealed ? QuizGame.formatAmount(row.team.score, state) : "—")
                ),
                h(
                  "div",
                  { class: "podium-stand" },
                  isWinner && isRevealed ? h("span", { class: "podium-crown", "aria-hidden": "true" }, "★") : null,
                  h("span", {}, String(place + 1))
                ),
                h("span", { class: "podium-place" }, placeNames[place])
              );
            })
          )
        : null,
      revealed < podium.length
        ? h(
            "button",
            { class: "btn btn-primary btn-large podium-next", dataset: { action: "podium-next", focus: "podium-next" } },
            nextRank === 0 ? "Reveal the winner" : "Reveal " + placeNames[nextRank]
          )
        : h(
            "ol",
            { class: "final-list" },
            ranked.map(function (row, place) {
              var leading = leaders.indexOf(row.team.id) !== -1;
              return h(
                "li",
                { class: "final-row" + (leading ? " is-winner" : "") },
                h("span", { class: "final-place" }, String(place + 1)),
                h("span", { class: "final-name" }, (leading ? "★ " : "") + QuizGame.displayName(row.team, row.index)),
                h("span", { class: "final-score" }, QuizGame.formatAmount(row.team.score, state))
              );
            })
          ),
      h(
        "div",
        { class: "btn-row center final-actions" },
        h("button", { class: "btn btn-ghost btn-large", dataset: { action: "back-board" } }, "Back to board"),
        h("button", { class: "btn btn-primary btn-large", dataset: { action: "ask-new-game" } }, "New game")
      )
    );
  }

  function incompleteBanner(q) {
    if (!QuizGame.isIncomplete(q, ui.media)) return null;
    var reasons = [];
    if (q.status === "draft") reasons.push("This clue is still marked draft.");
    if (!q.hideAnswerText && !QuizGame.usableAnswers(q).length) {
      reasons.push("Answer is still TODO — check or fill it in before the party.");
    }
    QuizGame.missingRequiredMedia(q, ui.media).forEach(function (group) {
      var item = ui.media[group.key];
      if (!item || !item.done) reasons.push("Checking required media…");
      else reasons.push(QuizGame.missingFilesText(group));
    });
    return h(
      "div",
      { class: "todo-banner" },
      h("strong", {}, "TODO"),
      h(
        "ul",
        {},
        reasons.filter(function (line, index, all) {
          return all.indexOf(line) === index;
        }).map(function (line) {
          return h("li", {}, line);
        })
      )
    );
  }

  function stageActions(afterReveal) {
    if (!afterReveal) {
      return h(
        "div",
        { class: "btn-row center" },
        h("button", { class: "btn btn-primary btn-large", dataset: { action: "reveal" } }, "Reveal answer")
      );
    }
    return null;
  }

  function scoreDock(q) {
    var parts = [];
    if (needsGuesses(q)) parts.push(guessWorksheet(q));
    if (state.active.closestIds && q.answerType === "closest") parts.push(closestNote());
    parts.push(teamPicker(q));
    parts.push(
      h(
        "label",
        { class: "field" },
        "Points to give or take",
        h("input", {
          id: "award-amount",
          class: "amount",
          type: "text",
          inputmode: "numeric",
          value: state.active.amount,
          autocomplete: "off",
          dataset: { bind: "amount", focus: "award-amount" }
        })
      )
    );
    parts.push(
      h(
        "div",
        { class: "btn-row" },
        h("button", { class: "btn btn-primary", dataset: { action: "award" } }, "Add points"),
        h("button", { class: "btn btn-ghost", dataset: { action: "deduct" } }, "Deduct")
      )
    );
    parts.push(h("button", { class: "btn btn-ghost btn-small", dataset: { action: "close-clue" } }, "No one scored"));
    return h("section", { class: "dock score-dock" }, parts);
  }

  function mediaView(q, when) {
    var phase = when === "answer" ? "answer" : "question";
    var figures = [];
    (q.media || []).forEach(function (group) {
      if ((group.show || "question") !== phase) return;
      var found = ui.media[group.key] && ui.media[group.key].source;
      if (found) figures.push(mediaFigure(group, found));
    });
    if (!figures.length) return null;
    return h("div", { class: "media-grid" }, figures);
  }

  function mediaFigure(group, source) {
    var caption = group.caption || "";
    var visual;
    if (source.kind === "image") {
      visual = h(
        "button",
        {
          class: "media-frame",
          dataset: { action: "zoom", src: source.src, alt: source.alt || caption || "Picture" }
        },
        h("img", { src: source.src, alt: source.alt || caption || "Picture" })
      );
    } else if (source.kind === "youtube") {
      var title = source.alt || caption || "YouTube clip";
      var params = ["rel=0"];
      var startAtValid = Number.isInteger(source.startAt) && source.startAt >= 0;
      var endAtValid = Number.isInteger(source.endAt) && source.endAt > (startAtValid ? source.startAt : 0);
      if (startAtValid) params.push("start=" + source.startAt);
      if (endAtValid) params.push("end=" + source.endAt);
      if (source.autoplay) params.push("autoplay=1");
      visual = h(
        "div",
        { class: "youtube-frame" },
        h("iframe", {
          src: "https://www.youtube-nocookie.com/embed/" + source.videoId + "?" + params.join("&"),
          title: title,
          allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
          allowfullscreen: true,
          loading: "lazy",
          referrerpolicy: "strict-origin-when-cross-origin"
        })
      );
    } else if (source.kind === "video") {
      var video = h("video", {
        src: source.src,
        controls: true,
        playsinline: true,
        preload: "metadata",
        autoplay: Boolean(source.autoplay)
      });
      if (Number.isInteger(source.startAt) && source.startAt >= 0) {
        video.addEventListener("loadedmetadata", function () {
          video.currentTime = source.startAt;
        }, { once: true });
      }
      if (Number.isInteger(source.endAt) && source.endAt > (Number.isInteger(source.startAt) ? source.startAt : 0)) {
        video.addEventListener("timeupdate", function () {
          if (video.currentTime >= source.endAt) {
            video.pause();
            video.currentTime = source.endAt;
          }
        });
      }
      visual = video;
    } else {
      visual = h("audio", { src: source.src, controls: true, preload: "metadata" });
    }
    return h("figure", { class: "figure" }, visual, caption ? h("figcaption", {}, caption) : null);
  }

  function optionView(q, revealed) {
    var options = QuizGame.optionList(q);
    if (!options.length) return null;
    var correct = {};
    if (revealed) {
      QuizGame.usableAnswers(q).forEach(function (answer) {
        correct[answer.toLowerCase()] = true;
      });
    }
    return h(
      "ul",
      { class: "options" },
      options.map(function (option) {
        var isCorrect = Boolean(revealed && correct[option.toLowerCase()]);
        return h("li", { class: isCorrect ? "option is-correct" : "option" }, isCorrect ? "✓ " + option : option);
      })
    );
  }

  function answerView(q) {
    var mode = QuizGame.answerModeOf(q);
    var answers = QuizGame.usableAnswers(q);
    var extra = QuizGame.extraAnswers(q);
    if (!answers.length) {
      return h(
        "section",
        { class: "answer-reveal answer-todo", tabindex: "-1", dataset: { focus: "answer" } },
        h("p", { class: "answer-main" }, "TODO"),
        h("p", { class: "also" }, q.holdNote || "Fill in the answer in questions.js before the party.")
      );
    }
    var body;
    if (mode === "one") {
      var single = answers[0] || "";
      body =
        single.indexOf("\n") !== -1
          ? h("pre", { class: "answer-lyrics" }, single)
          : h("p", { class: "answer-main" }, single);
    } else if (mode === "ordered") {
      body = h(
        "ol",
        { class: "answer-list" },
        answers.map(function (answer) {
          return h("li", {}, answer);
        })
      );
    } else {
      body = h(
        "ul",
        { class: "answer-list" },
        answers.map(function (answer) {
          return h("li", {}, answer);
        })
      );
    }
    return h(
      "section",
      { class: "answer-reveal", tabindex: "-1", dataset: { focus: "answer" } },
      body,
      mode === "one" && extra.length ? h("p", { class: "also" }, "Also fine: " + extra.join(", ")) : null
    );
  }

  function dock(q) {
    var parts = [];
    if (needsGuesses(q)) parts.push(guessWorksheet(q));
    if (!parts.length) return null;
    return h("section", { class: "dock" }, parts);
  }

  function needsGuesses(q) {
    return q.answerType === "closest" || QuizGame.participationOf(q) === "every";
  }

  function guessWorksheet(q) {
    var numeric = q.answerType === "closest";
    return h(
      "div",
      {},
      h("h3", {}, numeric ? "Type each team's guess" : "Notes for each team"),
      h(
        "div",
        { class: "guess-grid" },
        state.teams.map(function (team, index) {
          return h(
            "label",
            { class: "field" },
            QuizGame.displayName(team, index),
            h("input", {
              type: "text",
              inputmode: numeric ? "decimal" : "text",
              value: state.active.guesses[team.id] || "",
              autocomplete: "off",
              spellcheck: "false",
              dataset: { bind: "guess", id: team.id, focus: "guess-" + team.id }
            })
          );
        })
      ),
      numeric
        ? h(
            "label",
            { class: "field" },
            "Real answer",
            h("input", {
              id: "actual-answer",
              type: "text",
              inputmode: "decimal",
              class: ui.maskActual ? "masked" : "",
              value: state.active.actual,
              autocomplete: "off",
              spellcheck: "false",
              dataset: { bind: "actual", focus: "actual-answer" }
            })
          )
        : null,
      numeric
        ? h(
            "label",
            { class: "pick" },
            h("input", {
              type: "checkbox",
              checked: ui.maskActual,
              dataset: { bind: "mask-actual", focus: "mask-actual" }
            }),
            "Hide the real answer while you type"
          )
        : null,
      numeric ? h("button", { class: "btn btn-secondary", dataset: { action: "find-closest" } }, "Find closest") : null,
      numeric ? h("p", { class: "why" }, "Blank guesses are left out. A tie can be shared, or you can untick a team.") : null
    );
  }

  function closestNote() {
    var ids = state.active.closestIds || [];
    if (!ids.length) return h("p", { class: "closest-note" }, "No numeric guess is close yet.");
    var names = ids.map(teamNameById);
    var actual = QuizGame.parseNumber(state.active.actual);
    var guess = QuizGame.parseNumber(state.active.guesses[ids[0]]);
    var diff = actual != null && guess != null ? " Off by " + QuizGame.roundedDiff(actual, guess) + "." : "";
    var tie = ids.length > 1;
    var text = (tie ? "It's a tie. Closest: " : "Closest: ") + names.join(", ") + "." + diff;
    text += tie ? " Untick a team if you want one winner." : " You can change who gets the points.";
    return h("p", { class: "closest-note" }, text);
  }

  function teamPicker(q) {
    var single = QuizGame.participationOf(q) === "one" && q.answerType !== "closest";
    return h(
      "fieldset",
      {},
      h("legend", {}, single ? "Which team answered?" : "Who gets the points?"),
      state.teams.map(function (team, index) {
        return h(
          "label",
          { class: "pick" },
          h("input", {
            type: single ? "radio" : "checkbox",
            name: single ? "award-team" : null,
            checked: Boolean(state.active.selected[team.id]),
            dataset: { bind: single ? "pick-one" : "pick-team", id: team.id, focus: "pick-" + team.id }
          }),
          QuizGame.displayName(team, index)
        );
      })
    );
  }

  function teamNameById(id) {
    var index = -1;
    state.teams.forEach(function (team, i) {
      if (team.id === id) index = i;
    });
    if (index < 0) return "Team";
    return QuizGame.displayName(state.teams[index], index);
  }

  function confirmView() {
    if (!ui.confirm) return null;
    return h(
      "div",
      { class: "modal-back" },
      h(
        "div",
        { class: "modal", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "confirm-text" },
        h("p", { id: "confirm-text" }, ui.confirm.text),
        h(
          "div",
          { class: "btn-row" },
          h("button", { class: "btn btn-primary", dataset: { action: "confirm-yes" } }, ui.confirm.yes),
          h("button", { class: "btn btn-ghost", dataset: { action: "confirm-no", focus: "confirm-no" } }, "Cancel")
        )
      )
    );
  }

  function lightboxView() {
    if (!ui.lightbox) return null;
    return h(
      "div",
      { class: "modal-back" },
      h(
        "div",
        { class: "modal lightbox", role: "dialog", "aria-modal": "true", "aria-label": "Enlarged picture" },
        h("img", { src: ui.lightbox.src, alt: ui.lightbox.alt }),
        h("button", { class: "btn btn-secondary", dataset: { action: "close-lightbox" } }, "Close picture")
      )
    );
  }

  function ask(text, yes, action, id) {
    ui.confirm = { text: text, yes: yes, action: action, id: id || "" };
    render();
  }

  function startGame() {
    if (state.teams.length < QuizGame.MIN_TEAMS) {
      flash("Add at least two teams.");
      return;
    }
    state.teams.forEach(function (team, index) {
      if (!QuizGame.cleanText(team.name)) team.name = "Team " + (index + 1);
    });
    state.started = true;
    var open = state.active && QuizGame.questionById(QUIZ, state.active.questionId);
    if (open && state.usedIds.indexOf(state.active.questionId) === -1 && !state.active.review) {
      state.screen = "question";
    } else {
      state.active = null;
      state.screen = "board";
    }
    save();
    replaceHistory();
    render();
  }

  function addTeam() {
    if (state.teams.length >= QuizGame.MAX_TEAMS) {
      flash("12 teams is the maximum.");
      return;
    }
    var team = QuizGame.createTeam(state.teams.length + 1);
    state.teams.push(team);
    if (state.active) state.active.guesses[team.id] = "";
    ui.focusKey = "team-" + team.id;
    save();
    render();
  }

  function removeTeam(id, force) {
    if (state.teams.length <= QuizGame.MIN_TEAMS) {
      flash("Keep at least two teams.");
      return;
    }
    var index = -1;
    var team = null;
    state.teams.forEach(function (item, i) {
      if (item.id === id) {
        team = item;
        index = i;
      }
    });
    if (!team) return;
    if (!force && team.score !== 0) {
      ask("Remove " + QuizGame.displayName(team, index) + "? Their score will be cleared too.", "Remove team", "remove-team", id);
      return;
    }
    state.teams = state.teams.filter(function (item) {
      return item.id !== id;
    });
    if (state.active) {
      delete state.active.selected[id];
      delete state.active.guesses[id];
      if (state.active.closestIds) {
        state.active.closestIds = state.active.closestIds.filter(function (item) {
          return item !== id;
        });
      }
    }
    save();
    render();
  }

  function resetGame() {
    if (ui.scoreMomentTimer) window.clearTimeout(ui.scoreMomentTimer);
    ui.scoreMoment = null;
    ui.scoreMomentTimer = null;
    ui.podiumRevealed = 0;
    var fresh = QuizGame.defaultState();
    Object.keys(state).forEach(function (key) {
      delete state[key];
    });
    Object.assign(state, fresh);
    ui.menuOpen = false;
    ui.showDock = true;
    ui.presenting = false;
    ui.confirm = null;
    save();
    exitFull().catch(function () {});
    flash("New game ready.");
    replaceHistory();
    render();
  }

  function openQuestion(id, options) {
    options = options || {};
    var q = QuizGame.questionById(QUIZ, id);
    if (!q || !QuizGame.isOnBoard(q, QUIZ)) return;
    var review = state.usedIds.indexOf(id) !== -1 || Boolean(options.review);
    var guesses = {};
    state.teams.forEach(function (team) {
      guesses[team.id] = "";
    });
    state.active = {
      questionId: id,
      revealed: review,
      review: review,
      amount: String(q.points),
      selected: {},
      guesses: guesses,
      actual: "",
      closestIds: null
    };
    ui.hintVisible = false;
    state.screen = "question";
    ui.showDock = true;
    ui.menuOpen = false;
    save();
    if (!options.fromPop) pushHistory();
    render();
  }

  function reveal() {
    if (!state.active || state.active.revealed || state.active.review) return;
    state.active.revealed = true;
    ui.focusKey = "answer";
    save();
    render();
  }

  function leaveToBoard(options) {
    options = options || {};
    state.active = null;
    state.screen = state.started ? "board" : "setup";
    save();
    if (!options.fromPop) {
      if (options.replace) replaceHistory();
      else pushHistory();
    }
    render();
  }

  function backToBoard() {
    // Stay inside the quiz. Never history.back() here — that can leave the
    // site for the previous browser page (e.g. a search result).
    if (state.screen === "final") {
      leaveToBoard({ replace: false });
      return;
    }
    if (!state.active) {
      leaveToBoard({ replace: true });
      return;
    }
    if (state.active.revealed && !state.active.review) {
      closePlayed("");
      return;
    }
    leaveToBoard({ replace: true });
  }

  function closePlayed(message) {
    if (!state.active) return;
    var id = state.active.questionId;
    if (!state.active.review && state.usedIds.indexOf(id) === -1) state.usedIds.push(id);
    state.active = null;
    state.screen = "board";
    save();
    if (message) flash(message);
    replaceHistory();
    render();
  }

  function endGame() {
    ui.menuOpen = false;
    ui.podiumRevealed = 0;
    ui.focusKey = "final-title";
    state.active = null;
    state.screen = "final";
    save();
    pushHistory();
    render();
    scrollFinalToTop();
  }

  function scrollFinalToTop() {
    var finalScreen = root.querySelector(".final-screen");
    if (finalScreen) finalScreen.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function onPopState(event) {
    ignoringPop = true;
    var data = event.state;
    if (!data || !data.screen) {
      if (state.started) {
        state.active = null;
        state.screen = "board";
        save();
        render();
      }
      ignoringPop = false;
      return;
    }
    if (data.screen === "question" && data.questionId) {
      openQuestion(data.questionId, { review: Boolean(data.review), fromPop: true });
    } else if (data.screen === "final" && state.started) {
      state.active = null;
      state.screen = "final";
      save();
      render();
    } else if (data.screen === "setup" && !state.started) {
      state.active = null;
      state.screen = "setup";
      save();
      render();
    } else {
      state.active = null;
      state.screen = state.started ? "board" : "setup";
      save();
      render();
    }
    ignoringPop = false;
  }

  function readAwardInputs() {
    var amount = document.getElementById("award-amount");
    if (amount) state.active.amount = amount.value;
    if (document.querySelector("[data-bind='pick-one']")) state.active.selected = {};
    document.querySelectorAll("[data-bind='pick-team'], [data-bind='pick-one']").forEach(function (input) {
      state.active.selected[input.dataset.id] = input.checked;
    });
  }

  function award(sign) {
    if (!state.active || !state.active.revealed || state.active.review) return;
    readAwardInputs();
    var ids = Object.keys(state.active.selected).filter(function (id) {
      return state.active.selected[id] && state.teams.some(function (team) { return team.id === id; });
    });
    if (!ids.length) {
      flash("Choose a team first.");
      return;
    }
    var amount = QuizGame.wholeAmount(state.active.amount);
    if (amount == null) {
      flash("Enter a whole number greater than zero.");
      return;
    }
    ids.forEach(function (id) {
      state.teams.forEach(function (team) {
        if (team.id === id) team.score += sign * amount;
      });
    });
    showScoreMoment(ids, sign, amount);
    var names = ids.map(teamNameById).join(", ");
    var message = (sign > 0 ? "Added " : "Deducted ") + QuizGame.formatAmount(amount, state) + (sign > 0 ? " to " : " from ") + names + ".";
    closePlayed(message);
  }

  function showScoreMoment(teamIds, sign, amount) {
    if (ui.scoreMomentTimer) window.clearTimeout(ui.scoreMomentTimer);
    ui.scoreMoment = {};
    teamIds.forEach(function (id) {
      ui.scoreMoment[id] = (sign > 0 ? "+" : "-") + QuizGame.formatAmount(amount, state);
    });
    ui.scoreMomentTimer = window.setTimeout(function () {
      ui.scoreMoment = null;
      ui.scoreMomentTimer = null;
      root.querySelectorAll(".score-moment").forEach(function (moment) {
        moment.remove();
      });
      root.querySelectorAll(".chip.score-changed").forEach(function (chip) {
        chip.classList.remove("score-changed");
      });
    }, 1400);
  }

  function findClosest() {
    if (!state.active) return;
    document.querySelectorAll("[data-bind='guess']").forEach(function (input) {
      state.active.guesses[input.dataset.id] = input.value;
    });
    var actualInput = document.getElementById("actual-answer");
    if (actualInput) state.active.actual = actualInput.value;
    var actual = QuizGame.parseNumber(state.active.actual);
    if (actual == null) {
      flash("Enter the real number first.");
      return;
    }
    var entries = [];
    var skipped = false;
    state.teams.forEach(function (team) {
      var raw = state.active.guesses[team.id];
      if (String(raw || "").trim() === "") return;
      var value = QuizGame.parseNumber(raw);
      if (value == null) {
        skipped = true;
        return;
      }
      entries.push({ teamId: team.id, value: value });
    });
    if (!entries.length) {
      flash("Enter at least one numeric guess.");
      return;
    }
    var ids = QuizGame.closestTeamIds(actual, entries);
    state.active.closestIds = ids;
    state.active.selected = {};
    ids.forEach(function (id) {
      state.active.selected[id] = true;
    });
    save();
    render();
    if (skipped) flash("A guess that was not a number was left out.");
  }

  function adjust(sign) {
    var select = document.getElementById("adjust-team");
    var amountInput = document.getElementById("adjust-amount");
    var id = select && select.value ? select.value : ui.adjustTeamId || state.teams[0].id;
    var raw = amountInput ? amountInput.value : ui.adjustAmount;
    ui.adjustTeamId = id;
    ui.adjustAmount = raw;
    var amount = QuizGame.wholeAmount(raw);
    if (amount == null) {
      flash("Enter a whole number greater than zero.");
      return;
    }
    var team = null;
    state.teams.forEach(function (item) {
      if (item.id === id) team = item;
    });
    if (!team) return;
    team.score += sign * amount;
    showScoreMoment([id], sign, amount);
    save();
    flash((sign > 0 ? "Added " : "Deducted ") + QuizGame.formatAmount(amount, state) + (sign > 0 ? " to " : " from ") + QuizGame.displayName(team, state.teams.indexOf(team)) + ".");
    ui.menuOpen = true;
    render();
  }

  function requestFull() {
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!fn) return Promise.reject(new Error("fullscreen"));
    return Promise.resolve(fn.call(el));
  }

  function exitFull() {
    var active = document.fullscreenElement || document.webkitFullscreenElement;
    var fn = document.exitFullscreen || document.webkitExitFullscreen;
    if (!active || !fn) return Promise.resolve();
    return Promise.resolve(fn.call(document));
  }

  function beginPresent() {
    ui.presenting = true;
    ui.showDock = false;
    requestFull().catch(function () {
      flash("Fullscreen is blocked. Scoring is hidden. Use Show scoring when you need it.");
    });
    render();
  }

  function endPresent() {
    ui.presenting = false;
    ui.showDock = true;
    exitFull().catch(function () {});
    render();
  }

  function onFullscreenChange() {
    var active = document.fullscreenElement || document.webkitFullscreenElement;
    if (!active && ui.presenting) {
      ui.presenting = false;
      ui.showDock = true;
      render();
    }
  }

  function confirmYes() {
    var pending = ui.confirm;
    ui.confirm = null;
    if (!pending) {
      render();
      return;
    }
    if (pending.action === "new-game") resetGame();
    else if (pending.action === "remove-team") removeTeam(pending.id, true);
    else render();
  }

  function onClick(event) {
    if (event.target.classList && event.target.classList.contains("modal-back")) {
      if (ui.lightbox) {
        ui.lightbox = null;
        render();
        return;
      }
      if (ui.confirm) {
        ui.confirm = null;
        render();
        return;
      }
    }
    var btn = event.target.closest ? event.target.closest("[data-action]") : null;
    if (!btn || !root.contains(btn)) return;
    var action = btn.dataset.action;
    if (action === "start") startGame();
    else if (action === "add-team") addTeam();
    else if (action === "remove-team") removeTeam(btn.dataset.id, false);
    else if (action === "ask-new-game") {
      ui.menuOpen = false;
      ask("Start a new game? This clears team names, scores, and played clues on this computer.", "Start new game", "new-game");
    } else if (action === "end-game") {
      endGame();
    } else if (action === "edit-teams") {
      ui.menuOpen = false;
      state.active = null;
      state.screen = "setup";
      save();
      pushHistory();
      render();
    } else if (action === "present") {
      ui.menuOpen = false;
      if (ui.presenting) endPresent();
      else beginPresent();
    } else if (action === "open") openQuestion(btn.dataset.questionId);
    else if (action === "podium-next") {
      ui.podiumRevealed = Math.min(ui.podiumRevealed + 1, Math.min(state.teams.length, 3));
      ui.focusKey = ui.podiumRevealed < Math.min(state.teams.length, 3) ? "podium-next" : "final-title";
      render();
      scrollFinalToTop();
    }
    else if (action === "toggle-hint") {
      ui.hintVisible = !ui.hintVisible;
      ui.focusKey = "hint-toggle";
      render();
    }
    else if (action === "reveal") reveal();
    else if (action === "back" || action === "back-board") backToBoard();
    else if (action === "award") award(1);
    else if (action === "deduct") award(-1);
    else if (action === "close-clue") {
      if (state.active && state.active.review) backToBoard();
      else closePlayed("Clue closed. Scores unchanged.");
    }
    else if (action === "find-closest") findClosest();
    else if (action === "show-scoring") {
      ui.showDock = true;
      render();
    } else if (action === "hide-scoring") {
      ui.showDock = false;
      render();
    } else if (action === "adjust-add") adjust(1);
    else if (action === "adjust-deduct") adjust(-1);
    else if (action === "zoom") {
      var src = QuizGame.safeMediaSrc(btn.dataset.src);
      if (!src) return;
      ui.lightbox = { src: src, alt: btn.dataset.alt || "Picture" };
      render();
    } else if (action === "close-lightbox") {
      ui.lightbox = null;
      render();
    } else if (action === "confirm-yes") confirmYes();
    else if (action === "confirm-no") {
      ui.confirm = null;
      render();
    }
  }

  function onInput(event) {
    var bind = event.target.dataset ? event.target.dataset.bind : "";
    if (bind === "team-name") {
      state.teams.forEach(function (team) {
        if (team.id === event.target.dataset.id) team.name = event.target.value.slice(0, 40);
      });
      save();
    } else if (bind === "amount" && state.active) {
      state.active.amount = event.target.value;
      save();
    } else if (bind === "guess" && state.active) {
      state.active.guesses[event.target.dataset.id] = event.target.value;
      if (state.active.closestIds) {
        state.active.closestIds = null;
        state.active.selected = {};
        save();
        render();
      } else save();
    } else if (bind === "actual" && state.active) {
      state.active.actual = event.target.value;
      if (state.active.closestIds) {
        state.active.closestIds = null;
        state.active.selected = {};
        save();
        render();
      } else save();
    } else if (bind === "adjust-amount") {
      ui.adjustAmount = event.target.value;
    }
  }

  function onChange(event) {
    var bind = event.target.dataset ? event.target.dataset.bind : "";
    if (bind === "pick-team" && state.active) {
      state.active.selected[event.target.dataset.id] = event.target.checked;
      save();
    } else if (bind === "pick-one" && state.active) {
      state.active.selected = {};
      state.active.selected[event.target.dataset.id] = true;
      save();
    } else if (bind === "mask-actual") {
      ui.maskActual = event.target.checked;
      render();
    } else if (bind === "adjust-team") {
      ui.adjustTeamId = event.target.value;
    }
  }

  function typingTarget(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  function onKey(event) {
    if (event.key === "Escape") {
      if (ui.lightbox) {
        ui.lightbox = null;
        render();
        return;
      }
      if (ui.confirm) {
        ui.confirm = null;
        render();
        return;
      }
      if (state.screen === "question" && state.active && (!state.active.revealed || state.active.review)) {
        event.preventDefault();
        backToBoard();
      }
      if (state.screen === "final") {
        event.preventDefault();
        backToBoard();
      }
    }
  }

  function registerWorker() {
    try {
      if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
      navigator.serviceWorker.register("sw.js").catch(function () {});
    } catch (err) {
      /* A file opened from the laptop, or an http Pages site, can skip this. */
    }
  }

  ui.media = blankMedia();
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onChange);
  root.addEventListener(
    "toggle",
    function (event) {
      if (event.target && event.target.classList && event.target.classList.contains("settings-menu")) {
        ui.menuOpen = event.target.open;
      }
    },
    true
  );
  document.addEventListener("keydown", onKey);
  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange);
  window.addEventListener("popstate", onPopState);
  replaceHistory();
  render();
  checkMedia();
  registerWorker();
})();

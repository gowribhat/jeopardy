/* Christmas Party Quiz — edit this file to change clues.
   Refresh after saving. On GitLab Pages, push the change first.

   Every clue appears on the board so you can review it.
   Leave answers as ["TODO"] (or status "draft", or missing required media)
   and the tile shows TODO until you finish it.

   answerType: "one" | "choose-all" | "closest" | "performance"
   answerMode: "one" | "any" | "all" | "ordered"
   participation: "any" | "one" | "every"
   status: "ready" | "draft"
   hint: optional text shown by a toggle below the question
   hideAnswerText: true hides the text answer; required answer media can complete the clue
   media source kind: "image" | "video" | "audio" | "youtube" (use videoId for YouTube)
   video/youtube source startAt and endAt: optional whole-number seconds
   media source autoplay: optional, attempts playback when shown
   media.show: "question" (default) | "answer" (only after Reveal answer)
*/
(function () {
  "use strict";

  globalThis.QUIZ = {
    title: "Christmas Party Quiz",
    categories: [
      "Lab Rats",
      "Singapore, Lah!",
      "Sleigh What?",
      "Tech",
      "Around the World",
      "Guess Who",
    ],
    questions: [
      {
        id: "lab-interns",
        category: "Lab Rats",
        points: 100,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "How many interns do we have in Labs right now?",
        answers: ["2"],
      },
      {
        id: "lab-monitors",
        category: "Lab Rats",
        points: 200,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "How many monitors are there?",
        answers: ["TODO"],
        holdNote:
          "TODO: Confirm the number of monitors and replace this placeholder before play.",
      },
      {
        id: "lab-beanbags",
        category: "Lab Rats",
        points: 300,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "How many beanbags are there in the labs?",
        answers: ["4"],
      },
      {
        id: "lab-vending",
        category: "Lab Rats",
        points: 400,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Which option is not on the vending machine menu?",
        options: ["Ruffles Chips", "Pokka Houjicha", "Mamee", "Oreos"],
        answers: ["TODO"],
        holdNote:
          "TODO: Confirm the vending menu for the party date and replace this placeholder before play.",
      },
      {
        id: "lab-rooms",
        category: "Lab Rats",
        points: 500,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "Which of these is not a meeting room in Ensign? Cherry, Uluru, Matterhorn, Ebony, or Cypress?",
        answers: ["Matterhorn"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Matterhorn",
            sources: [
              {
                src: "images/matterhorn.jpg",
                kind: "image",
                alt: "Matterhorn",
              },
            ],
          },
        ],
      },
      {
        id: "sg-east-coast",
        category: "Singapore, Lah!",
        points: 100,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "Which phrase became a meme after Heng Swee Keat's 2020 speech?",
        answers: ["East Coast Plan"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Optional rally picture",
            sources: [
              {
                src: "images/east-coast-rally.jpg",
                kind: "image",
                alt: "Optional rally picture",
              },
            ],
          },
        ],
      },
      {
        id: "sg-melvin",
        category: "Singapore, Lah!",
        points: 200,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "In this Crimewatch clip, which name is rejected as unsuitable for a gang member?",
        answers: ["Melvin"],
        media: [
          {
            required: true,
            show: "question",
            label: "Crimewatch picture",
            sources: [
              {
                src: "images/melvin-crimewatch.jpeg",
                kind: "image",
                alt: "Crimewatch picture",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Melvin meme",
            sources: [
              {
                src: "images/melvin-meme.jpeg",
                kind: "image",
                alt: "Melvin meme",
              },
            ],
          },
        ],
      },
      {
        id: "sg-mrt",
        category: "Singapore, Lah!",
        points: 300,
        status: "ready",
        answerType: "choose-all",
        answerMode: "all",
        participation: "any",
        prompt:
          "Which three MRT stations opened with Circle Line Stage 6 on 12 July 2026?",
        answers: [
          "Keppel (CC30)",
          "Cantonment (CC31)",
          "Prince Edward Road (CC32)",
        ],
        revealLabel: "All three stations",
        hostNotes:
          "Short names are enough: Keppel, Cantonment, and Prince Edward Road.",
        media: [
          {
            required: true,
            show: "question",
            label: "Circle Line Stage 6 map",
            sources: [
              {
                src: "images/circle-line-incomplete.jpeg",
                kind: "image",
                alt: "Circle Line Stage 6 map with Keppel, Cantonment, and Prince Edward Road",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Completed Circle Line",
            sources: [
              {
                src: "images/circle-line-complete.jpeg",
                kind: "image",
                alt: "Completed Circle Line map",
              },
            ],
          },
        ],
      },
      {
        id: "sg-shou",
        category: "Singapore, Lah!",
        points: 400,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Name the TikTok CEO who told a US senator that he is Singaporean?",
        answers: ["Shou Zi Chew"],
        media: [
          {
            required: true,
            show: "question",
            label: "Hearing picture",
            sources: [
              {
                src: "images/tiktok-ceo.jpg",
                kind: "image",
                alt: "TikTok CEO at a hearing",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Named hearing picture",
            sources: [
              {
                src: "images/tiktok-ceo-named.jpg",
                kind: "image",
                alt: "Shou Zi Chew at a hearing",
              },
            ],
          },
        ],
      },
      {
        id: "sg-grapes",
        category: "Singapore, Lah!",
        points: 500,
        status: "ready",
        answerType: "performance",
        answerMode: "one",
        participation: "any",
        hideAnswerText: true,
        prompt:
          'Play the "Drop drop like grapes" remix, pause it, and sing the next line.',
        hostCue:
          "Use the YouTube controls to play, pause, and resume. Pause mid-song and ask for the next line. Award points if it is recognizable.",
        hostNotes:
          "Host judgment. Accept close Singlish wording. The reveal video starts at 0:24; press Play if autoplay is blocked.",
        media: [
          {
            required: true,
            label: "Remix video",
            caption: "Play, pause, then ask for the next line",
            sources: [
              {
                kind: "youtube",
                videoId: "EzUjghLO3qc",
                startAt: 3,
                endAt: 26,
                alt: "Singapore Woman Hail Reaction remix — Drop drop like grapes",
              },
            ],
          },
          {
            required: true,
            show: "answer",
            label: "Lyrics continuation",
            caption: "Continue from 0:24",
            sources: [
              {
                kind: "youtube",
                videoId: "EzUjghLO3qc",
                startAt: 24,
                autoplay: true,
                alt: "Singapore Woman Hail Reaction remix — lyrics continuation",
              },
            ],
          },
        ],
      },
      {
        id: "xmas-simpsons",
        category: "Sleigh What?",
        points: 100,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "Which cartoon family has a pet dog named Santa's Little Helper?",
        answers: ["The Simpsons"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Simpsons picture",
            sources: [
              {
                src: "images/santas-little-helper.jpg",
                kind: "image",
                alt: "Simpsons picture",
              },
            ],
          },
        ],
      },
      {
        id: "xmas-swap",
        category: "Sleigh What?",
        points: 200,
        status: "ready",
        answerType: "one",
        answerMode: "any",
        participation: "any",
        prompt:
          "This gift-swapping game often involves stealing presents from other players.",
        answers: ["White Elephant", "Dirty Santa", "Yankee Swap"],
        revealLabel: "Accept any of these",
      },
      {
        id: "xmas-yule",
        category: "Sleigh What?",
        points: 300,
        status: "ready",
        answerType: "one",
        answerMode: "any",
        participation: "any",
        prompt:
          "What is the name of the rolled Christmas cake decorated to look like a log?",
        answers: ["Yule log cake", "bûche de Noël"],
        revealLabel: "Accept any of these",
        media: [
          {
            required: false,
            show: "answer",
            label: "Yule log cake picture",
            sources: [
              {
                src: "images/yule-log-cake.jpg",
                kind: "image",
                alt: "Yule log cake picture",
              },
            ],
          },
        ],
      },
      {
        id: "xmas-passports",
        category: "Sleigh What?",
        points: 400,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "In a playful Christmas announcement, which country presented Mr. & Mrs. Claus with e-passports?",
        hint: "The country claims the sea bed of the North Pole.",
        answers: ["Canada"],
        media: [
          {
            required: false,
            show: "question",
            label: "Mr. and Mrs. Claus",
            sources: [
              {
                src: "images/mr-mrs-claus.jpg",
                kind: "image",
                alt: "Mr. and Mrs. Claus reading a list and holding presents",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Letter to Santa",
            sources: [
              {
                src: "images/letter-to-santa.jpg",
                kind: "image",
                alt: "Letter to Santa",
              },
            ],
          },
        ],
      },
      {
        id: "xmas-nicholas",
        category: "Sleigh What?",
        points: 500,
        status: "ready",
        answerType: "one",
        answerMode: "any",
        participation: "any",
        prompt:
          "Saint Nicholas, the 4th-century Christian bishop who inspired the figure of Santa Claus, was born in Patara, an ancient city in which modern-day country?",
        hint: "Transcontinental country.",
        answers: ["Türkiye", "Turkey"],
        revealLabel: "Accept any of these",
        media: [
          {
            required: false,
            show: "answer",
            label: "Patara in Turkey",
            sources: [
              {
                src: "images/patara-turkiye.jpg",
                kind: "image",
                alt: "Patara in Turkey",
              },
            ],
          },
        ],
      },
      {
        id: "tech-password",
        category: "Tech",
        points: 100,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "Which six-digit sequence remains among the most commonly used passwords?",
        answers: ["123456"],
        media: [
          {
            required: true,
            show: "question",
            label: "Password prompt",
            sources: [
              {
                src: "images/password.jpg",
                kind: "image",
                alt: "Login password prompt",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Common password",
            sources: [
              {
                src: "images/common-password.jpg",
                kind: "image",
                alt: "Sticky note with a common password",
              },
            ],
          },
        ],
      },
      {
        id: "tech-floppy",
        category: "Tech",
        points: 200,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "Before cloud storage and high-capacity flash drives, this 3.5-inch magnetic storage medium was widely used to save data and inspired the Save icon.",
        answers: ["Floppy disk"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Floppy disk save icon",
            sources: [
              {
                src: "images/floppy-disk-save.jpeg",
                kind: "image",
                alt: "Floppy disk save icon",
              },
            ],
          },
        ],
      },
      {
        id: "tech-down",
        category: "Tech",
        points: 300,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "What one-word status describes a critical system that has stopped working?",
        answers: ["Down"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Dev is down",
            sources: [
              {
                src: "images/dev-is-down.jpg",
                kind: "image",
                alt: "Dev is down",
              },
            ],
          },
        ],
      },
      {
        id: "tech-whaling",
        category: "Tech",
        points: 400,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt:
          "What term describes a phishing attack targeting senior executives or other high-profile leaders?",
        answers: ["Whaling Attack"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Whaling Attack",
            sources: [
              {
                src: "images/whaling.jpg",
                kind: "image",
                alt: "Whaling Attack",
              },
            ],
          },
        ],
      },
      {
        id: "tech-iac",
        category: "Tech",
        points: 500,
        status: "ready",
        answerType: "one",
        answerMode: "any",
        participation: "any",
        prompt:
          "What is the practice of managing and provisioning infrastructure through machine-readable configuration files called?",
        answers: ["Infrastructure as Code"],
        revealLabel: "Accept any of these",
      },
      {
        id: "world-vatican",
        category: "Around the World",
        points: 100,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "What is the smallest independent country by area?",
        answers: ["Vatican City"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Vatican City map",
            sources: [
              {
                src: "images/vatican-city-map.jpg",
                kind: "image",
                alt: "Vatican City map",
              },
            ],
          },
        ],
      },
      {
        id: "world-nepal",
        category: "Around the World",
        points: 200,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Which country does this flag belong to?",
        hint: "Known for sherpas and gurkhas.",
        answers: ["Nepal"],
        hostCue: "The flag is the clue.",
        media: [
          {
            required: true,
            label: "Flag",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Flag for this clue",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Nepal flag answer",
            sources: [
              {
                src: "images/nepal-flag-answer.jpg",
                kind: "image",
                alt: "Nepal flag answer",
              },
            ],
          },
        ],
      },
      {
        id: "world-coast",
        category: "Around the World",
        points: 300,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Which country has the world's longest coastline?",
        answers: ["Canada"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Canada coastline",
            sources: [
              {
                src: "images/canada-coastline.jpg",
                kind: "image",
                alt: "Canada coastline",
              },
            ],
          },
        ],
      },
      {
        id: "world-landlocked-asean",
        category: "Around the World",
        points: 400,
        status: "ready",
        answerType: "one",
        answerMode: "any",
        participation: "any",
        prompt: "Which is the only landlocked country in ASEAN?",
        answers: ["Laos"],
        alsoAccept: ["Lao PDR", "Lao People's Democratic Republic"],
        media: [
          {
            required: false,
            show: "answer",
            label: "Laos map",
            sources: [
              {
                src: "images/laos-asean-map.jpg",
                kind: "image",
                alt: "Laos map",
              },
            ],
          },
        ],
      },
      {
        id: "world-country-riddle",
        category: "Around the World",
        points: 500,
        status: "ready",
        answerType: "one",
        answerMode: "any",
        participation: "any",
        prompt:
          "I’m a country in the Middle East, sharing my name with a famous river and a basketball legend. And there’s someone with my name right here in the office. Which country am I?",
        answers: ["Jordan"],
        revealLabel: "Jordan",
        hostNotes:
          "The river is the Jordan River. The sports legend is Michael Jordan. The last clue refers to your colleague Jordan.",
        media: [
          {
            required: false,
            show: "answer",
            label: "Jordan map",
            sources: [
              {
                src: "images/jordan-map.jpg",
                kind: "image",
                alt: "Map of Jordan",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Michael Jordan",
            sources: [
              {
                src: "images/michael-jordan.jpg",
                kind: "image",
                alt: "Michael Jordan",
              },
            ],
          },
          {
            required: false,
            show: "answer",
            label: "Office Jordan",
            sources: [
              {
                src: "images/jordan.jpg",
                kind: "image",
                alt: "Colleague named Jordan",
              },
            ],
          },
        ],
      },
      {
        id: "guess-who-100",
        category: "Guess Who",
        points: 100,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Who is this person from our office?",
        answers: ["Placeholder Person"],
        holdNote:
          "TODO: Replace the zoomed-in/zoomed-out images and answer with an office colleague before play.",
        media: [
          {
            required: true,
            show: "question",
            label: "Zoomed in",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder zoomed-in image for Guess Who",
              },
            ],
          },
          {
            required: true,
            show: "answer",
            label: "Reveal",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder reveal image for Guess Who",
              },
            ],
          },
        ],
      },
      {
        id: "guess-who-200",
        category: "Guess Who",
        points: 200,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Who is this person from our office?",
        answers: ["Placeholder Person"],
        holdNote:
          "TODO: Replace the zoomed-in/zoomed-out images and answer with an office colleague before play.",
        media: [
          {
            required: true,
            show: "question",
            label: "Zoomed in",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder zoomed-in image for Guess Who",
              },
            ],
          },
          {
            required: true,
            show: "answer",
            label: "Reveal",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder reveal image for Guess Who",
              },
            ],
          },
        ],
      },
      {
        id: "guess-who-300",
        category: "Guess Who",
        points: 300,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Who is this person from our office?",
        answers: ["Placeholder Person"],
        holdNote:
          "TODO: Replace the zoomed-in/zoomed-out images and answer with an office colleague before play.",
        media: [
          {
            required: true,
            show: "question",
            label: "Zoomed in",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder zoomed-in image for Guess Who",
              },
            ],
          },
          {
            required: true,
            show: "answer",
            label: "Reveal",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder reveal image for Guess Who",
              },
            ],
          },
        ],
      },
      {
        id: "guess-who-400",
        category: "Guess Who",
        points: 400,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Who is this person from our office?",
        answers: ["Placeholder Person"],
        holdNote:
          "TODO: Replace the zoomed-in/zoomed-out images and answer with an office colleague before play.",
        media: [
          {
            required: true,
            show: "question",
            label: "Zoomed in",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder zoomed-in image for Guess Who",
              },
            ],
          },
          {
            required: true,
            show: "answer",
            label: "Reveal",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder reveal image for Guess Who",
              },
            ],
          },
        ],
      },
      {
        id: "guess-who-500",
        category: "Guess Who",
        points: 500,
        status: "ready",
        answerType: "one",
        answerMode: "one",
        participation: "any",
        prompt: "Who is this person from our office?",
        answers: ["Placeholder Person"],
        holdNote:
          "TODO: Replace the zoomed-in/zoomed-out images and answer with an office colleague before play.",
        media: [
          {
            required: true,
            show: "question",
            label: "Zoomed in",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder zoomed-in image for Guess Who",
              },
            ],
          },
          {
            required: true,
            show: "answer",
            label: "Reveal",
            sources: [
              {
                src: "images/nepal-flag.jpg",
                kind: "image",
                alt: "Temporary placeholder reveal image for Guess Who",
              },
            ],
          },
        ],
      },
    ],
  };
})();

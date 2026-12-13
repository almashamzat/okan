# Translations and community review

Every message the consent tool sends lives in `engine/i18n.js`, in English (`en`), Nigerian Pidgin (`pcm`) and Yorùbá (`yo`).

The Pidgin and Yorùbá text in this repository is a **first draft**. Before Ọkàn Commons is used with real people, each language must be reviewed by native speakers from the communities it will serve, and tested with them for clarity. `REVIEWED` in `engine/i18n.js` records which languages have passed review.

## How review works

1. Two native speakers read every message on its own and in the flow (using the demo).
2. They check that it is accurate, plain and respectful, and that a person with little schooling would understand it.
3. They pay special attention to the words for consent, withdrawal, mental health and data. These must not frighten people or make them feel judged.
4. Changes go into `engine/i18n.js`, and the reviewers' names (if they agree) go in the table below.
5. When a language passes, set it to `true` in `REVIEWED`.

## Requests in each language

Each request sent to the panel should come with its title, purpose, data, access and benefit in all three languages. If a translation is missing, the tool shows the English and says so. The panel should not approve a request for people to see until it has been translated.

## Adding a language

Copy the `en` block in `engine/i18n.js`, translate it, add the language to `LANGS` and to the language menu, and add a test in `test/engine.test.js`. Hausa and Igbo are the natural next languages.

## Review log

| Language | Reviewed by | Date | Status |
|---|---|---|---|
| English | Kiniso Limited | December 2026 | Done |
| Pidgin | | | Waiting |
| Yorùbá | | | Waiting |

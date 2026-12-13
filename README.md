# Ọkàn Commons

Community-owned consent for mental health data in Nigeria.

Ọkàn Commons gives people a real say over how their mental health data is used, and gives their community a say over who gets to ask. It has two parts:

1. **A consent tool on WhatsApp and basic phones.** It explains each request in English, Nigerian Pidgin and Yorùbá, lets people agree or say no, gives them a receipt, and lets them withdraw at any time.
2. **A community approval desk.** A panel of young people, people with lived experience and community health workers approves or declines every request to use the data, sets conditions, decides what the community gets back, and keeps a public register.

Ọkàn Commons is built by [Kiniso Limited](https://www.kinisolimited.com) in Ibadan, Nigeria. It is open source and meant to be reused by other communities.

**Status:** working prototype, December 2026. Not yet used with real people. Pidgin and Yorùbá text is a first draft waiting for community review.

## Try it

- **Online demo:** [okan-commons.vercel.app/demo](https://okan-commons.vercel.app/demo/). It runs the real engine in your browser with sample data. Nothing you type leaves your device.
- **Run it yourself:**

```bash
git clone https://github.com/almashamzat/okan.git
cd okan
OKAN_SECRET=pick-a-long-random-value SEED_SAMPLE=1 ENABLE_SIMULATOR=1 npm start
# open http://localhost:3000
npm test
```

You need Node.js 20 or newer. There are no other dependencies.

## How it works

```
Person (WhatsApp or *USSD#)          Community approval desk
          │                                   │
          ▼                                   ▼
   Consent tool  ◀── only approved ──  Requests to use data
   (receipts,         requests            (votes, reasons,
    withdrawal)                            conditions)
          │                                   │
          └──────────►  Public register  ◀────┘
                   (decisions + anonymous counts)
```

- **Nothing reaches people until the panel approves it.** Every role on the panel must vote, at least three votes are needed, a decline needs a written reason, and a split vote counts as a no.
- **Approvals expire.** Each approval lasts for a set number of months (24 at most). After that the request closes and consents end.
- **People hold receipts.** Every yes gets a code such as `OK-AUNWT9`. Sending `WITHDRAW OK-AUNWT9` withdraws it.
- **Phone numbers are never stored.** Each number is turned into a keyed hash (HMAC-SHA256 with a server secret), so records can be matched to the same person without keeping the number.
- **People can delete themselves.** Option 6 withdraws every consent and cuts the link between the person and the records. Anonymous counts stay on the register.
- **The register is public and holds no personal data.** Panel members appear by role, not by name.

## What is in this repository

| Folder | What it holds |
|---|---|
| `engine/` | The core: consent conversations, approval desk, public register, translations. Runs in Node and in the browser. |
| `server/` | A small Node server: WhatsApp Cloud API webhook, USSD callback (Africa's Talking format), desk API, register API. |
| `demo/` | The web demo: phone simulator, approval desk and register in one dashboard. |
| `docs/` | Governance charter, privacy and safeguards, deployment guide, translation process. |
| `test/` | Tests for the rules that matter most. |

## Server endpoints

| Method and path | Who | What |
|---|---|---|
| `GET /api/register` | Anyone | The public register as JSON |
| `GET, POST /webhooks/whatsapp` | Meta | WhatsApp Cloud API webhook |
| `POST /ussd` | USSD gateway | Africa's Talking style USSD callback |
| `GET /api/desk/requests` | Panel member or admin | All requests with votes and tallies |
| `POST /api/desk/requests` | Admin | Add a request for the panel |
| `POST /api/desk/requests/:id/vote` | Panel member | Vote `approve` or `decline`, with reason and conditions |
| `POST /api/desk/requests/:id/close` | Admin | Close a request early |
| `POST /api/desk/members` | Admin | Add a panel member |
| `POST /api/sim` | Anyone, only if `ENABLE_SIMULATOR=1` | Web phone simulator (testing only) |

Setup for WhatsApp and USSD is in [docs/deploy.md](docs/deploy.md).

## Documents

- [Governance charter for the approval desk](docs/governance.md)
- [Privacy and safeguards](docs/privacy.md)
- [Deploying on WhatsApp and USSD](docs/deploy.md)
- [Translations and community review](docs/translations.md)

## Licence

- Code: [GNU AGPL v3.0 or later](LICENSE). If you run a changed version as a service, you share your changes.
- Guides and documents in `docs/`: [Creative Commons Attribution 4.0](docs/LICENSE).

## Contact

Kiniso Limited, Ibadan, Nigeria. hello@kinisolimited.com

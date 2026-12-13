# Privacy and safeguards

Mental health data is some of the most sensitive data a person has. Ọkàn Commons is designed to hold as little of it as possible about any one person, and to make every use of it visible.

## What the consent tool stores

| Stored | Not stored |
|---|---|
| A keyed hash of the phone number (HMAC-SHA256 with a server secret) | The phone number itself |
| The person's language and where they are in the menu | The text of their messages |
| Each consent: receipt code, which request, yes or no, date, date withdrawn | Names, addresses, health answers |

Ọkàn Commons records **consent**. It does not collect the health data itself. The data stays with whoever collected it (a clinic, a survey team) and can only be used in the ways the panel approved and the person agreed to.

## People's rights

- **Choose:** nobody is asked about a request until the panel has approved it, and every request is explained in plain words in the person's language.
- **Receipt:** every yes gets a receipt code.
- **Withdraw:** sending `WITHDRAW` and the code, or using menu option 3, stops any further use. Anonymous totals already published cannot be taken back, and the tool says so.
- **See:** menu option 2 lists every receipt and its status.
- **Delete:** menu option 6 withdraws every consent and removes the link between the person and the records.

These follow the rights in the Nigeria Data Protection Act 2023, including consent that is specific, informed and can be withdrawn, and the rights to access and erasure.

## Safeguards in the software

- Phone numbers are hashed before anything is stored.
- A person can only see and withdraw their own receipts.
- The register is built from a separate view that leaves out personal references and panel member names.
- The web simulator, which lets anyone type as any phone number, is off unless `ENABLE_SIMULATOR=1` is set. It must stay off on a real deployment.
- WhatsApp webhooks are checked against Meta's signature when `WA_APP_SECRET` is set. It must be set on a real deployment.
- The data file is written with owner-only permissions.

## What a deployment must also do

- Keep `OKAN_SECRET` secret and backed up. Anyone with the secret and a list of phone numbers could match them to records.
- Run over HTTPS only.
- Limit who can reach the server and its data file.
- Agree a data processing arrangement with WhatsApp (Meta) and the USSD provider, since messages pass through them.
- Carry out a data protection impact assessment before working with real people.
- Have a safeguarding plan: if a message suggests someone is at risk, the tool should point them to local support. This is not built yet and must be in place before real use.

## Known limits of this prototype

- WhatsApp and USSD providers can see message contents in transit.
- The JSON file store suits a pilot. A larger deployment needs a proper database with encryption at rest.
- Panel tokens are shared secrets. A larger deployment needs proper accounts with two-factor sign-in.

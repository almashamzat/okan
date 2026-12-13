# Deploying Ọkàn Commons

## 1. Run the server

Any host that runs Node.js 20 or newer and keeps files between restarts will do (a small VPS, Render, Railway, Fly.io).

```bash
git clone https://github.com/almashamzat/okan.git
cd okan
cp .env.example .env    # then fill it in
npm start
```

Set at least:

- `OKAN_SECRET`: a long random value. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Back it up somewhere safe.
- `DESK_ADMIN_TOKEN` and `DESK_TOKENS`: one token for the admin and one per panel member.
- `ENABLE_SIMULATOR=0` and `SEED_SAMPLE=0` for real use.

Add panel members once the server is running:

```bash
curl -X POST https://your-host/api/desk/members \
  -H "Authorization: Bearer $DESK_ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"id":"m-ada","name":"Ada","role":"youth"}'
```

Roles are `youth`, `lived` and `chw`. Give each member the token listed against their id in `DESK_TOKENS`. They sign in at `/demo/#desk`.

## 2. Connect WhatsApp (Meta WhatsApp Cloud API)

1. Create a Meta developer app with the WhatsApp product, and add a phone number.
2. In the app's WhatsApp settings, set the webhook URL to `https://your-host/webhooks/whatsapp` and the verify token to the value of `WA_VERIFY_TOKEN`. Subscribe to `messages`.
3. Set `WA_ACCESS_TOKEN` (a permanent system user token), `WA_PHONE_NUMBER_ID` and `WA_APP_SECRET` in `.env`, then restart.
4. Send "hi" to the number from WhatsApp.

WhatsApp only lets a business reply freely within 24 hours of the person's last message. Ọkàn only ever replies, so this is not a problem. Sending reminders later would need approved message templates.

## 3. Connect basic phones (USSD)

The `/ussd` endpoint follows the Africa's Talking USSD format (`sessionId`, `phoneNumber`, `text`; replies start with `CON` or `END`).

1. Get a USSD service code from Africa's Talking (shared codes are cheaper for pilots).
2. Set the callback URL to `https://your-host/ussd`.
3. Dial the code from any phone.

USSD screens are short, so long messages are split into pages. Replying `98` shows the next page.

Other gateways can be supported by writing a small adapter like `server/ussd.js`.

## 4. Host the demo only

The `demo/` and `engine/` folders are static files. Any static host serves the demo, which then runs entirely in the browser with sample data. GitHub Pages works: turn it on for the `main` branch, root folder.

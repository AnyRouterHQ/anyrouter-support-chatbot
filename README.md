# Website support chatbot

> Answers common questions and hands hard ones to a person.

A chat box you add to your website with one script tag. It answers from your FAQ
through [AnyRouter](https://anyrouter.dev/?utm_source=github&utm_medium=readme&utm_campaign=anyrouter-support-chatbot). When the FAQ is not enough, it takes
the customer's email or phone number and sends you the conversation.

## Run

Needs Node.js 22.13 or newer.

```bash
npm install
cp .env.example .env      # add your AnyRouter key
npm start                 # demo page at http://localhost:3000
```

Edit `faq.md`, then restart. On your website:

```html
<script src="https://your-server.example/widget.js" async></script>
```

Set `ALLOWED_ORIGINS` to your website, `HOST=0.0.0.0` on the server, and
`TRUST_PROXY=1` if a reverse proxy sits in front. Serve it over HTTPS.

## When it hands over

The FAQ has no answer, the customer asks for a person, the request needs an action
on their order or account, they are upset, or the model fails. The handoff is
saved to `data/handoffs.jsonl` and posted to `HANDOFF_WEBHOOK_URL`.

## Limits

- The bot answers questions only. It cannot see or change orders.
- The model decides when to hand over and can decide wrong. Read the conversations.
- Origin and rate limits slow abuse but do not stop a script that fakes them. Set a spending limit on your key.
- Messages are sent to the model provider that AnyRouter routes to, and handoffs store the customer's contact details. Tell your customers, and delete what you no longer need.

## Model

The default is `z-ai/glm-4.6v-flash`, a free model on AnyRouter. Set `ANYROUTER_MODEL` to use another. Free models have daily limits and may keep what you send.

## Test

```bash
npm test
```

MIT license.

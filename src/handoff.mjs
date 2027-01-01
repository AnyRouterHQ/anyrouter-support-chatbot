import { appendFile, mkdir } from "node:fs/promises"
import { dirname } from "node:path"

/** Save first, then notify, so a broken webhook never loses a customer. */
export async function handoff(record, { file = process.env.HANDOFF_FILE || "data/handoffs.jsonl", webhook = process.env.HANDOFF_WEBHOOK_URL } = {}) {
  await mkdir(dirname(file), { recursive: true })
  await appendFile(file, `${JSON.stringify(record)}\n`)
  if (!webhook) return
  const talk = record.messages.map((m) => `${m.role === "user" ? "Customer" : "Bot"}: ${m.content}`).join("\n")
  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // "text" is what Slack, Mattermost and Google Chat webhooks read. Escaped so a customer cannot ping a channel.
      body: JSON.stringify({ text: `A customer needs a person: ${record.contact}\n${talk}`.slice(0, 3500).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) console.error(`handoff webhook: HTTP ${response.status}`)
  } catch (error) {
    console.error(`handoff webhook: ${error.message}`)
  }
}

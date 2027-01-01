import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { pathToFileURL } from "node:url"
import { cleanHistory, isContact, reply } from "./bot.mjs"
import { handoff } from "./handoff.mjs"
import { rateLimiter, readBody, send } from "./http.mjs"

const PUBLIC = new URL("../public/", import.meta.url)
const FILES = { "/": ["index.html", "text/html; charset=utf-8"], "/widget.js": ["widget.js", "text/javascript; charset=utf-8"] }

export function createApp({ faq, origins = [], trustProxy = false, options, store } = {}) {
  const allow = rateLimiter(15)
  const allowContact = rateLimiter(3, 10 * 60_000)
  return createServer(async (request, response) => {
    const origin = request.headers.origin
    // Sandboxed pages send "null", which is not a URL.
    const ownOrigin = origin && URL.canParse(origin) && new URL(origin).host === request.headers.host
    const cors = origin && origins.includes(origin) ? { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type", vary: "origin" } : {}
    const ip = (trustProxy && request.headers["x-forwarded-for"]?.split(",").at(-1).trim()) || request.socket.remoteAddress
    const json = (status, body) => send(response, status, body, undefined, cors)
    try {
      if (request.method === "GET" && FILES[request.url]) {
        const [file, type] = FILES[request.url]
        return send(response, 200, await readFile(new URL(file, PUBLIC)), type)
      }
      if (request.method === "OPTIONS") return send(response, 204, "", "text/plain", cors)
      if (request.method !== "POST" || !["/chat", "/contact"].includes(request.url)) return json(404, { error: "not found" })
      if (origin && !ownOrigin && !origins.includes(origin)) return json(403, { error: "this website is not allowed" })
      if (!request.headers["content-type"]?.startsWith("application/json")) return json(415, { error: "send JSON" })
      const body = JSON.parse(await readBody(request))
      const messages = cleanHistory(body.messages)
      if (request.url === "/contact") {
        const contact = String(body.contact ?? "").trim().slice(0, 200)
        if (!isContact(contact)) return json(400, { error: "enter an email or phone number" })
        if (!allowContact(ip)) return json(429, { error: "we already have your request" })
        await handoff({ time: new Date().toISOString(), contact, messages }, store)
        return json(200, { ok: true })
      }
      if (!allow(ip)) return json(429, { error: "too many messages, wait a minute" })
      if (messages.at(-1)?.role !== "user") return json(400, { error: "message is required" })
      return json(200, await reply(faq, messages, options))
    } catch (error) {
      console.error(error.message)
      json(error.status ?? 400, { error: "that did not work" })
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const faq = await readFile(process.env.FAQ_FILE || "faq.md", "utf8")
  const port = Number(process.env.PORT || 3000)
  const origins = (process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean)
  createApp({ faq, origins, trustProxy: process.env.TRUST_PROXY === "1" }).listen(port, process.env.HOST || "127.0.0.1", () => console.log(`http://localhost:${port}`))
}

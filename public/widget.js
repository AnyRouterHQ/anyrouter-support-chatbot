// <script src="https://your-server/widget.js" async></script>
;(() => {
  const server = new URL(document.currentScript.src).origin
  const host = document.body.appendChild(document.createElement("div"))
  const root = host.attachShadow({ mode: "open" })
  root.innerHTML = `<style>
    :host { all: initial; position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; font: 14px/1.45 system-ui, sans-serif; color: #18181b; }
    button, input { font: inherit; border-radius: 8px; border: 1px solid #d4d4d8; padding: 8px 12px; background: #fff; color: inherit; }
    .open { background: #18181b; color: #fff; border-radius: 99px; cursor: pointer; }
    .box { width: min(340px, calc(100vw - 32px)); height: min(440px, calc(100vh - 100px)); background: #fff; border: 1px solid #d4d4d8; border-radius: 14px; display: flex; flex-direction: column; margin-bottom: 8px; box-shadow: 0 12px 40px #0003; }
    .box[hidden] { display: none; }
    .log { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
    .log p { margin: 0; padding: 8px 11px; border-radius: 12px; max-width: 85%; white-space: pre-wrap; background: #f4f4f5; }
    .log p.user { align-self: flex-end; background: #18181b; color: #fff; }
    form { display: flex; gap: 6px; padding: 8px; border-top: 1px solid #e4e4e7; }
    input { flex: 1; min-width: 0; }
  </style>
  <div class="box" hidden role="dialog" aria-label="Support chat"><div class="log" aria-live="polite"></div><form><input maxlength="1000" required aria-label="Message" placeholder="Ask a question"><button>Send</button></form></div>
  <button class="open" type="button">Chat with us</button>`
  const [box, log, form, input, toggle] = [".box", ".log", "form", "input", ".open"].map((s) => root.querySelector(s))
  const messages = []
  let wantsContact = false
  const add = (role, content) => {
    const p = document.createElement("p")
    p.className = role
    p.textContent = content
    log.append(p)
    log.scrollTop = log.scrollHeight
  }
  const post = async (path, body) => {
    const response = await fetch(server + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error)
    return data
  }
  add("assistant", "Hi! How can we help?")
  toggle.onclick = () => {
    box.hidden = !box.hidden
    if (!box.hidden) input.focus()
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    input.value = ""
    add("user", text)
    try {
      // After a handoff, something that looks like an email or phone number is the contact, not a question.
      if (wantsContact && (/^\S+@\S+\.\S+$/.test(text) || /^\+?[\d\s().-]{8,20}$/.test(text))) {
        await post("/contact", { contact: text, messages })
        wantsContact = false
        return add("assistant", "Thank you. A person will contact you.")
      }
      messages.push({ role: "user", content: text })
      const data = await post("/chat", { messages })
      messages.push({ role: "assistant", content: data.answer })
      add("assistant", data.answer)
      if (data.handoff) {
        wantsContact = true
        input.placeholder = "Your email or phone number"
      }
    } catch (error) {
      add("assistant", error.message)
    }
  }
})()

import { chatJson } from "./anyrouter.mjs"

export const HANDOFF_ASK = "I will pass this to a person. Leave your email or phone number and they will get back to you."

/** One turn: answer from the FAQ, or hand the conversation to a person. */
export async function reply(faq, history, options = {}) {
  let out
  try {
    out = await chatJson({
      ...options,
      messages: [
        {
          role: "system",
          content: `You are a shop's website support chat. Answer only with facts from the FAQ, briefly, in the customer's language. You cannot change orders, refund, or look anything up.
Hand off to a person when: the FAQ does not answer; the customer asks for a person or agrees to have a person do something; it is about their own order, payment or account and needs action (hand off even when the FAQ explains the rule, for example a customer who wants to change the address on their order); they are upset or complaining; or anything is risky (legal, safety).
Reply with JSON: {"handoff": boolean, "answer": string}. With handoff true, "answer" is one sentence saying a person will help and asking for their email or phone number, in their language.
FAQ:
${faq}`,
        },
        ...history,
      ],
    })
  } catch (error) {
    // If the model is down or answers badly, a person takes over.
    console.error(error.message)
    return { handoff: true, answer: HANDOFF_ASK }
  }
  const handoff = out.handoff !== false
  return { handoff, answer: String(out.answer || HANDOFF_ASK) }
}

/** Keep only well-formed recent messages from the browser. */
export function cleanHistory(messages) {
  return (Array.isArray(messages) ? messages : [])
    .filter((m) => ["user", "assistant"].includes(m?.role) && typeof m.content === "string" && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
}

export const isContact = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^\+?[\d\s().-]{8,20}$/.test(value)

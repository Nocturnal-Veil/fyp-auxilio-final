import OpenAI from "openai"

import readline from "readline"

import fs from "fs"

const client = new OpenAI({
  baseURL: "https://api.experientiallabs.ai/v1",

  apiKey: "xpl_d44b9aabf14aae11f7ff338b672c5e35c69bb059",
})

const rl = readline.createInterface({
  input: process.stdin,

  output: process.stdout,
})

// Store conversation history

const messages = [
  {
    role: "system",
    content: `You are an expert coding assistant. 
    You help write, debug, and improve code. 
    Provide complete code examples with explanations.
    Be concise but thorough.`,
  },
]

async function getAIResponse() {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-5.6-luna",

      messages: messages,

      max_tokens: 2000,

      temperature: 0.3,
    })

    return response.choices[0].message.content
  } catch (error) {
    console.error("❌ Error:", error.message)

    return null
  }
}

async function startChat() {
  console.log("\n🤖 GPT-5.6 Luna - Coding Assistant")

  console.log("Type 'exit' to quit, 'clear' to reset conversation\n")

  while (true) {
    const userInput = await new Promise((resolve) => {
      rl.question("💻 You: ", resolve)
    })

    if (userInput.toLowerCase() === "exit") {
      console.log("\n👋 Goodbye!")

      break
    }

    if (userInput.toLowerCase() === "clear") {
      messages.length = 1 // Keep only system message

      console.log("🧹 Conversation cleared!\n")

      continue
    }

    messages.push({ role: "user", content: userInput })

    console.log("\n🤖 Thinking...")

    const response = await getAIResponse()

    if (response) {
      console.log(`\n🤖 Assistant:\n${response}\n`)

      messages.push({ role: "assistant", content: response })
    }
  }

  rl.close()
}

startChat()

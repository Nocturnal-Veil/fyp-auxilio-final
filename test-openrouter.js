import OpenAI from "openai"

const apiKey = process.env.OPENROUTER_API_KEY
if (!apiKey) {
  console.error("Set OPENROUTER_API_KEY in your environment before running this script.")
  process.exit(1)
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey,

  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000",

    "X-Title": "Test Project",
  },
})

async function testModel() {
  try {
    console.log(
      "🔄 Testing OpenRouter model: dots-studio/dots-3-note-preview:free",
    )

    const response = await client.chat.completions.create({
      model: "dots-studio/dots-3-note-preview:free",

      messages: [
        { role: "user", content: "Hello! Can you help me with my project?" },
      ],

      max_tokens: 500,

      temperature: 0.7,
    })

    console.log("✅ SUCCESS!")

    console.log("\n🤖 Response:")

    console.log(response.choices[0].message.content)

    console.log("\n📊 Usage:")

    console.log(JSON.stringify(response.usage, null, 2))
  } catch (error) {
    console.error("❌ Error:", error.message)

    if (error.response) {
      console.error("Status:", error.response.status)

      console.error("Data:", error.response.data)
    }
  }
}

testModel()

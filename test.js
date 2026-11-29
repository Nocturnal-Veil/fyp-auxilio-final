import OpenAI from "openai"

const client = new OpenAI({
  baseURL: "https://api.experientiallabs.ai/v1",

  apiKey: process.env.EXPLABS_API_KEY,
})

async function main() {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-5.6-luna",

      messages: [{ role: "user", content: "Hello from my product" }],
    })

    console.log("✅ Success!")

    console.log(response.choices[0].message.content)
  } catch (error) {
    console.error("❌ Error:", error.message)
  }
}

main()

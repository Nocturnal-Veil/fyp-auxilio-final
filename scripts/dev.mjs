// Starts the local Whisper server (if not already running), then `next dev`.
import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import net from "node:net"
import { config } from "dotenv"

config({ path: ".env.local" })

const whisperUrl = new URL(process.env.WHISPER_URL ?? "http://127.0.0.1:9000/inference")
const host = whisperUrl.hostname
const port = Number(whisperUrl.port || 80)
const executable =
  process.env.WHISPER_SERVER_EXECUTABLE ?? "C:\\tools\\whisper.cpp\\whisper-server.exe"
const model = process.env.WHISPER_MODEL_PATH ?? "C:\\models\\whisper\\ggml-base.en.bin"

const portInUse = () =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port }, () => {
      socket.end()
      resolve(true)
    })
    socket.on("error", () => resolve(false))
  })

let whisper = null

if (await portInUse()) {
  console.log(`[whisper] already running on ${host}:${port} (it must be started with --convert)`)
} else if (!existsSync(executable) || !existsSync(model)) {
  console.warn(`[whisper] not started: missing ${executable} or ${model}. Voice transcription is unavailable.`)
} else {
  console.log(`[whisper] starting on ${host}:${port}`)
  // --convert makes whisper-server decode the browser's WebM/Opus audio through ffmpeg (must be on PATH).
  whisper = spawn(executable, ["-m", model, "--host", host, "--port", String(port), "--convert"], {
    stdio: ["ignore", "ignore", "inherit"],
  })
  whisper.on("exit", (code) => console.log(`[whisper] exited (${code})`))
}

const next = spawn("npx", ["next", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  shell: true,
})

const stop = () => {
  whisper?.kill()
  next.kill()
}
process.on("SIGINT", stop)
process.on("SIGTERM", stop)
next.on("exit", (code) => {
  whisper?.kill()
  process.exit(code ?? 0)
})

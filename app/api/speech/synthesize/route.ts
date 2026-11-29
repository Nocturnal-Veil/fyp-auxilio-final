import { requireUser } from "@/lib/api-auth"

import { badRequest, routeError } from "@/lib/route-response"

import { spawn } from "node:child_process"

import { randomUUID } from "node:crypto"

import { readFile, rm } from "node:fs/promises"

import os from "node:os"

import path from "node:path"

import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

export const dynamic = "force-dynamic"

function runPiper(executable: string, args: string[], text: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(executable, args, { windowsHide: true })

    let errorOutput = ""

    child.stderr.on("data", (chunk: Buffer) => {
      errorOutput += chunk.toString()
    })

    child.on("error", reject)

    child.on("close", (code) => {
      if (code === 0) resolve()
      else
        reject(
          new Error(`Piper failed (${code}): ${errorOutput.slice(0, 500)}`),
        )
    })

    child.stdin.end(`${text}\n`)
  })
}

export async function POST(request: NextRequest) {
  const outputPath = path.join(os.tmpdir(), `auxilio-${randomUUID()}.wav`)

  try {
    await requireUser()

    const body = (await request.json()) as { text?: string }

    const text = body.text?.trim()

    if (!text) return badRequest("Text is required.")

    if (text.length > 2_000)
      return badRequest("Text must be 2,000 characters or fewer.")

    const executable = process.env.PIPER_EXECUTABLE

    const model = process.env.PIPER_MODEL_PATH

    const config = process.env.PIPER_CONFIG_PATH

    if (!executable || !model || !config) {
      throw new Error("Piper configuration is incomplete.")
    }

    await runPiper(
      executable,
      [
        "--model",
        model,

        "--config",
        config,

        "--output_file",
        outputPath,
      ],
      text,
    )

    const audio = await readFile(outputPath)

    return new NextResponse(audio, {
      headers: {
        "Content-Type": "audio/wav",

        "Content-Length": String(audio.byteLength),

        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    return routeError(error)
  } finally {
    await rm(outputPath, { force: true }).catch(() => undefined)
  }
}

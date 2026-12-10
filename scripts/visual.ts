import { chromium, type Page } from "@playwright/test"
import { spawn } from "node:child_process"
import { mkdir } from "node:fs/promises"
import { createServer } from "node:net"
import { dirname } from "node:path"

const HELP_TEXT = `Visual inspection: bun run visual -- [options]
  --preset mobile|tablet|desktop   viewport preset (default: desktop)
  --width N --height N             custom viewport dimensions
  --output FILE                    output PNG path (default: visual-results/screenshot.png)
  --url URL                        existing server URL; spawns local Vite if omitted
  --compare-a NAME --compare-b NAME
  --hide-dominant                  enables the hide-dominant repositories filter in Scene 11 BI
  --click SELECTOR                 clicks a CSS selector; repeatable
  --drag X1,Y1,X2,Y2              drags across viewport coordinates; repeatable
  --wait N                         milliseconds to wait after interactions (default: 800)
  --viewport-only                  captures only the current viewport
  --story-suite                    captures cover, scenes 1-10 (incl. chip-off & scale), Scene 11 BI, questions & drawer at 1440x900
  --matrix                         alias for --story-suite (full 1440x900 storytelling + BI suite)
  --help                           shows this help message
--click and --drag actions run in the order provided.`

const PRESETS: Record<string, [number, number]> = {
  mobile: [390, 844],
  tablet: [768, 1024],
  desktop: [1440, 900],
}

const args = process.argv.slice(2)
let preset = "desktop"
let width: number | undefined
let height: number | undefined
let output = "visual-results/screenshot.png"
let url = ""
let compareA = ""
let compareB = ""
let waitMs = 800
let hideDominant = false
let fullPage = true
let storySuite = false
const actions: Array<{ type: "--click" | "--drag"; value: string }> = []

function readValue(index: number): string {
  if (!args[index + 1] || args[index + 1].startsWith("--")) {
    throw new Error(`Missing value for ${args[index]}`)
  }
  return args[index + 1]
}

function parsePositiveInt(raw: string, flag: string, allowZero = false): number {
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < (allowZero ? 0 : 1)) {
    throw new Error(`Invalid ${flag}: ${raw}`)
  }
  return parsed
}

try {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === "--help") {
      console.log(HELP_TEXT)
      process.exit(0)
    }
    if (arg === "--hide-dominant") {
      hideDominant = true
      continue
    }
    if (arg === "--viewport-only") {
      fullPage = false
      continue
    }
    if (arg === "--matrix" || arg === "--story-suite") {
      storySuite = true
      continue
    }
    const val = readValue(i++)
    switch (arg) {
      case "--preset":
        preset = val
        break
      case "--width":
        width = parsePositiveInt(val, arg)
        break
      case "--height":
        height = parsePositiveInt(val, arg)
        break
      case "--output":
        output = val
        break
      case "--url":
        url = val
        break
      case "--compare-a":
        compareA = val
        break
      case "--compare-b":
        compareB = val
        break
      case "--wait":
        waitMs = parsePositiveInt(val, arg, true)
        break
      case "--click":
      case "--drag":
        actions.push({ type: arg, value: val })
        break
      default:
        throw new Error(`Unknown option: ${arg}`)
    }
  }

  if (!PRESETS[preset]) {
    throw new Error(`Unknown preset: ${preset}`)
  }

  for (const action of actions) {
    if (action.type === "--drag") {
      const parts = action.value.split(",")
      if (
        parts.length !== 4 ||
        parts.some((x) => x.trim() === "" || !Number.isFinite(Number(x)) || Number(x) < 0)
      ) {
        throw new Error(`Invalid drag coordinates: ${action.value}`)
      }
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  console.error(HELP_TEXT)
  process.exit(1)
}

const port = url
  ? 0
  : await new Promise<number>((resolve, reject) => {
      const probe = createServer()
      probe.on("error", reject)
      probe.listen(0, "127.0.0.1", () => {
        const address = probe.address()
        if (!address || typeof address === "string") {
          return reject(new Error("Could not allocate local port"))
        }
        probe.close(() => resolve(address.port))
      })
    })

const server = url
  ? null
  : spawn(
      "bun",
      [
        "node_modules/vite/bin/vite.js",
        "--host",
        "127.0.0.1",
        "--port",
        String(port),
        "--strictPort",
      ],
      { stdio: "inherit" },
    )

url ||= `http://127.0.0.1:${port}/Trabalho-Final-Data-Viz/`

let serverExited = false
server?.on("exit", () => {
  serverExited = true
})

async function waitForServer(): Promise<void> {
  if (!server) return
  for (let i = 0; i < 100; i++) {
    if (serverExited) throw new Error("Vite server exited before becoming ready")
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // Still starting
    }
    await Bun.sleep(200)
  }
  throw new Error("Timed out waiting for Vite server")
}

async function waitForStoryReady(page: Page): Promise<void> {
  await page.locator(".story-root").waitFor({ state: "visible", timeout: 30000 })
  await page.locator(".story-header").waitFor({ state: "visible", timeout: 30000 })
  await page.locator('[data-step-index="0"]').waitFor({ state: "visible", timeout: 30000 })
  await page.locator("#cena-11-bi").waitFor({ state: "attached", timeout: 30000 })
  const chartErrors = await page.locator(".chart-error").count()
  if (chartErrors > 0) {
    throw new Error(`Found ${chartErrors} chart rendering error(s)`)
  }
}

async function waitForPhaseBReady(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const repoCard = document.querySelector("#bi-card-repositories")
      return Boolean(repoCard && repoCard.querySelector("svg, canvas"))
    },
    { timeout: 30000 },
  )
}

async function clickStation(page: Page, stationNumber: number): Promise<void> {
  const button = page
    .locator(`.story-stations button[aria-label^="Cena ${stationNumber}:"]`)
    .first()
  await button.click({ timeout: 10000 })
  await page.waitForFunction(
    (num) => {
      const btn = document.querySelector(`.story-stations button[aria-label^="Cena ${num}:"]`)
      return btn?.getAttribute("aria-current") === "step"
    },
    stationNumber,
    { timeout: 10000 },
  )
  await page.waitForTimeout(waitMs)
}

async function saveShot(page: Page, path: string, captureFullPage = false): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await page.screenshot({ path, fullPage: captureFullPage, animations: "disabled" })
  console.log(`Saved capture: ${path}`)
}

async function runStorySuite(): Promise<void> {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    })
    await page.emulateMedia({ reducedMotion: "reduce" })
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("response", (response) => {
      if (response.status() >= 400 && response.url().includes("/data/")) {
        errors.push(`${response.status()} ${response.url()}`)
      }
    })

    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 })
    await page.addStyleTag({ content: "html, .story-root { scroll-behavior: auto !important; }" })
    await waitForStoryReady(page)
    await page.waitForTimeout(waitMs)

    // Step 0: Cover
    await saveShot(page, "visual-results/00-cover.png", false)

    // Scenes 1-10
    const sceneSlugs = [
      "01-explosao",
      "02-pista",
      "03-detector",
      "04-migracao",
      "05-ritmo",
      "06-repos",
      "07-desfecho",
      "08-tempo",
      "09-muro",
      "10-revisao",
    ]

    for (let i = 0; i < sceneSlugs.length; i++) {
      const stationNumber = i + 1
      await clickStation(page, stationNumber)
      await saveShot(page, `visual-results/scene-${sceneSlugs[i]}.png`, false)

      const activeScene = page.locator(".story-scene").nth(i)

      // Capture interactive scale-toggle state on Scene 1
      if (stationNumber === 1) {
        const nextBtn = page.getByRole("button", { name: "Próximo insight" })
        await nextBtn.click({ timeout: 10000 })
        await page.waitForTimeout(waitMs)
        const scaleBtn = activeScene.locator(".story-scale-btn").first()
        if ((await scaleBtn.count()) > 0 && (await scaleBtn.isEnabled())) {
          await scaleBtn.click({ timeout: 10000 })
          await page.waitForTimeout(waitMs)
          await saveShot(page, "visual-results/scene-01-explosao-scale-toggle.png", false)
        }
      }

      // Capture interactive chip-off state on Scene 6 (Top Repos)
      if (stationNumber === 6) {
        const nextBtn = page.getByRole("button", { name: "Próximo insight" })
        await nextBtn.click({ timeout: 10000 })
        await page.waitForTimeout(waitMs)
        const chipBtn = activeScene.locator(".story-chip-btn").first()
        if ((await chipBtn.count()) > 0 && (await chipBtn.isEnabled())) {
          await chipBtn.click({ timeout: 10000 })
          await page.waitForTimeout(waitMs)
          await saveShot(page, "visual-results/scene-06-repos-chip-off.png", false)
        }
      }
    }

    // Scene 11 BI default
    await clickStation(page, 11)
    await waitForPhaseBReady(page)
    await page.waitForTimeout(waitMs)
    await saveShot(page, "visual-results/scene-11-bi-default.png", false)

    // Scene 11 BI filtered (Claude Code + hide dominant)
    const biSection = page.locator("#cena-11-bi")
    const claudeBtn = biSection.getByRole("button", { name: /Claude Code/ }).first()
    if ((await claudeBtn.count()) > 0) {
      await claudeBtn.click({ timeout: 10000 })
    }
    const hideCheck = biSection.getByRole("checkbox", { name: /Ocultar dominantes|dominantes/i })
    if ((await hideCheck.count()) > 0) {
      await hideCheck.first().check()
    }
    await page.waitForTimeout(waitMs)
    await saveShot(page, "visual-results/scene-11-bi-filtered.png", false)

    // Reset BI filters before capturing Story Questions & Drawer
    const resetBtn = biSection.getByRole("button", { name: /Limpar filtros|Limpar/i }).first()
    if ((await resetBtn.count()) > 0 && (await resetBtn.isEnabled())) {
      await resetBtn.click({ timeout: 10000 })
      await page.waitForTimeout(waitMs)
    }

    // Story Questions Grid (A4, P4, P8, P10-P11, P9)
    const questionsGrid = page.locator('[data-testid="story-questions-grid"]')
    await questionsGrid.scrollIntoViewIfNeeded()
    await page.waitForTimeout(waitMs)
    await mkdir("visual-results", { recursive: true })
    await questionsGrid.screenshot({
      path: "visual-results/scene-11-story-questions.png",
      animations: "disabled",
    })
    console.log("Saved capture: visual-results/scene-11-story-questions.png")

    // More Questions Drawer (default P1 + switched P6)
    const drawer = page.locator('[data-testid="more-questions-drawer"]')
    await drawer.scrollIntoViewIfNeeded()
    await page.waitForTimeout(waitMs)
    await drawer.screenshot({
      path: "visual-results/scene-11-drawer-p1.png",
      animations: "disabled",
    })
    console.log("Saved capture: visual-results/scene-11-drawer-p1.png")

    const p6Tab = drawer.getByRole("button", { name: /P6/i }).first()
    if ((await p6Tab.count()) > 0) {
      await p6Tab.click({ timeout: 10000 })
      // Park the pointer outside the charts: the drawer crop scrolls content under the cursor,
      // which would otherwise leave a real hover highlight (dimmed bars) in the capture (V-27).
      await page.mouse.move(0, 0)
      await page.waitForTimeout(waitMs)
      await drawer.screenshot({
        path: "visual-results/scene-11-drawer-p6.png",
        animations: "disabled",
      })
      console.log("Saved capture: visual-results/scene-11-drawer-p6.png")
    }

    const chartErrors = await page.locator(".chart-error").count()
    if (chartErrors > 0) {
      errors.push(`Found ${chartErrors} chart rendering error(s)`)
    }
    if (errors.length > 0) {
      throw new Error(errors.join("\n"))
    }
  } finally {
    await browser.close()
  }
}

async function runSingleCapture(outPath: string, w: number, h: number): Promise<void> {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("response", (response) => {
      if (response.status() >= 400 && response.url().includes("/data/")) {
        errors.push(`${response.status()} ${response.url()}`)
      }
    })

    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 })
    await waitForStoryReady(page)

    if (compareA || compareB || hideDominant) {
      await clickStation(page, 11)
      await waitForPhaseBReady(page)
      const biSection = page.locator("#cena-11-bi")
      if (compareA) {
        const selectA = biSection.getByLabel(/Agente A/i).first()
        if ((await selectA.count()) > 0) await selectA.selectOption(compareA)
      }
      if (compareB) {
        const selectB = biSection.getByLabel(/Agente B/i).first()
        if ((await selectB.count()) > 0) await selectB.selectOption(compareB)
      }
      if (hideDominant) {
        const hideCheck = biSection.getByRole("checkbox", { name: /Ocultar|dominantes/i }).first()
        if ((await hideCheck.count()) > 0) await hideCheck.check()
      }
    }

    for (const action of actions) {
      if (action.type === "--click") {
        await page.locator(action.value).click({ timeout: 10000 })
      } else {
        const [x1, y1, x2, y2] = action.value.split(",").map(Number)
        if ([x1, x2].some((x) => x >= w) || [y1, y2].some((y) => y >= h)) {
          throw new Error(`Coordinates outside viewport: ${action.value}`)
        }
        await page.mouse.move(x1, y1)
        await page.mouse.down()
        await page.mouse.move(x2, y2, { steps: 20 })
        await page.mouse.up()
      }
    }

    await page.waitForTimeout(waitMs)
    await waitForStoryReady(page)
    if (errors.length > 0) throw new Error(errors.join("\n"))
    await saveShot(page, outPath, fullPage)
  } finally {
    await browser.close()
  }
}

try {
  await waitForServer()
  if (storySuite) {
    await runStorySuite()
  } else {
    const [defaultW, defaultH] = PRESETS[preset]
    await runSingleCapture(output, width ?? defaultW, height ?? defaultH)
  }
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  server?.kill()
}

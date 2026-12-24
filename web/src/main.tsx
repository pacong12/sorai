import { createRoot } from "react-dom/client"
import { initI18n } from "@/lib/i18n"
import "./index.css"

const root = document.getElementById("root")
if (!root) throw new Error("missing #root")
// Screens read their texts while they load, so the language has to be ready first.
await initI18n()
const { App } = await import("./app")
createRoot(root).render(<App />)

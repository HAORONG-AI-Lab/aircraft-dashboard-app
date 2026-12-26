/** @type {import("guard-ai").GuardConfig} */
export default {
  stack: "tauri",
  tools: ["antigravity","cursor","claude","copilot"],
  burnIn: true,
  strictReact: false,
  verify: {
    cmd: "pnpm dev",
    url: "http://127.0.0.1:5173",
  },
};

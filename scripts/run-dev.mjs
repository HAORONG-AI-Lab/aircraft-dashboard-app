import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const mode = args[0] === 'tauri' ? 'tauri' : 'vite';
const flags = new Set(args.slice(mode === 'tauri' ? 1 : 0));

const isSim =
  flags.has('--sim') ||
  flags.has('--demo') ||
  process.env.npm_config_sim === 'true' ||
  process.env.npm_config_demo === 'true';

const isLocal =
  flags.has('--local') || process.env.npm_config_local === 'true';

const env = { ...process.env };
const inheritedDemo = mode === 'vite' && process.env.VITE_DEMO_ONLY === '1';
const inheritedTarget = mode === 'vite' ? process.env.VITE_API_TARGET : undefined;

if (isSim || inheritedDemo) {
  env.VITE_DEMO_ONLY = '1';
  delete env.VITE_API_TARGET;
  console.log('==> Mode: SIMULATION (offline 10Hz demo telemetry)');
} else if (isLocal) {
  env.VITE_API_TARGET = 'http://127.0.0.1:3000';
  delete env.VITE_DEMO_ONLY;
  console.log('==> Mode: LOCAL backend (http://127.0.0.1:3000)');
} else if (inheritedTarget) {
  env.VITE_API_TARGET = inheritedTarget;
  delete env.VITE_DEMO_ONLY;
  console.log(`==> Mode: HARDWARE (${env.VITE_API_TARGET})`);
} else {
  env.VITE_API_TARGET = process.env.VITE_API_TARGET || 'https://192.168.1.1:3000';
  delete env.VITE_DEMO_ONLY;
  console.log(`==> Mode: HARDWARE Raspberry Pi (${env.VITE_API_TARGET})`);
}

const cmd = mode === 'tauri' ? ['tauri', 'dev'] : ['vite'];
const child = spawn(cmd[0], cmd.slice(1), {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
});

child.on('exit', (code) => process.exit(code ?? 0));

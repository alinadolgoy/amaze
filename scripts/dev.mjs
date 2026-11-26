import { spawn } from 'node:child_process';

// Check if we are running inside `vercel dev`
// When Vercel dev invokes the framework devCommand, it sets PORT and other Vercel environment variables.
const isInsideVercel = Boolean(
  process.env.PORT ||
  process.env.NOW_DEV ||
  process.env.VERCEL ||
  process.env.VERCEL_DEV_RUNNING ||
  process.env.__VERCEL_DEV_RUNNING
);

const args = isInsideVercel
  ? ['vite', '--port', process.env.PORT || '5173']
  : ['vercel', 'dev', '--listen', '3005'];

const child = spawn('npx', args, {
  stdio: 'inherit',
  shell: true,
  env: process.env
});

const forwardSignal = (signal) => {
  if (child && !child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('exit', (code) => {
  process.exit(code ?? 0);
});

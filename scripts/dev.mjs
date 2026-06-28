import { spawn } from 'node:child_process'

delete process.env.ELECTRON_RUN_AS_NODE

const proc = spawn('electron-vite', ['dev'], { stdio: 'inherit', shell: true })
proc.on('exit', (code) => process.exit(code ?? 0))

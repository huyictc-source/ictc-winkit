import { spawn, execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export type LogLevel = 'info' | 'success' | 'warn' | 'error';
export type StreamCallback = (text: string, level: LogLevel) => void;

function encodePowerShell(script: string): string {
  const wrapped = `$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n${script}`;
  return Buffer.from(wrapped, 'utf16le').toString('base64');
}

export async function runPowerShell(
  script: string,
  timeoutMs = 60000
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const encoded = encodePowerShell(script);
  try {
    const { stdout, stderr } = await execFileAsync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        encoded,
      ],
      {
        timeout: timeoutMs,
        maxBuffer: 20 * 1024 * 1024,
        windowsHide: true,
      }
    );
    return { stdout: stdout.trim(), stderr: stderr.trim(), exitCode: 0 };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; code?: number; message?: string };
    return {
      stdout: (e.stdout ?? '').trim(),
      stderr: (e.stderr ?? e.message ?? 'Unknown error').trim(),
      exitCode: typeof e.code === 'number' ? e.code : 1,
    };
  }
}

export async function runPowerShellJson<T>(script: string, timeoutMs = 60000): Promise<T> {
  const { stdout, stderr, exitCode } = await runPowerShell(script, timeoutMs);
  if (exitCode !== 0 && !stdout) {
    throw new Error(stderr || `PowerShell exited with code ${exitCode}`);
  }
  const clean = stdout.replace(/^\uFEFF/, '').trim();
  if (!clean) {
    throw new Error('PowerShell returned empty JSON output');
  }
  return JSON.parse(clean) as T;
}

export function runPowerShellStream(
  script: string,
  onLog: StreamCallback
): Promise<{ exitCode: number }> {
  return new Promise((resolve) => {
    const encoded = encodePowerShell(script);
    const child = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        encoded,
      ],
      {
        windowsHide: true,
      }
    );

    const emitLines = (chunk: Buffer, defaultLevel: LogLevel) => {
      const lines = chunk
        .toString('utf8')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      for (const line of lines) {
        onLog(line, defaultLevel);
      }
    };

    child.stdout.on('data', (data: Buffer) => emitLines(data, 'info'));
    child.stderr.on('data', (data: Buffer) => emitLines(data, 'warn'));

    child.on('error', (err) => {
      onLog(`Lỗi thực thi PowerShell: ${err.message}`, 'error');
      resolve({ exitCode: 1 });
    });

    child.on('close', (code) => {
      resolve({ exitCode: code ?? 0 });
    });
  });
}

export async function checkIsAdmin(): Promise<boolean> {
  const { stdout } = await runPowerShell(
    '([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'
  );
  return stdout.toLowerCase() === 'true';
}

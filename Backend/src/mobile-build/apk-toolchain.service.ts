import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChildProcess, spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

interface RunOptions {
  cwd: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  onOutput: (message: string) => void;
  lockHealthy: () => Promise<boolean>;
  abortCheck?: () => Promise<Error | null>;
}

interface ExecuteOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  onOutput?: (message: string) => void;
  captureOutput?: boolean;
  lockHealthy?: () => Promise<boolean>;
  abortCheck?: () => Promise<Error | null>;
  totalTimeoutMs?: number;
  inactivityTimeoutMs?: number;
  lockCheckIntervalMs?: number;
}

export class WorkerFatalError extends Error {
  readonly stopWorker = true;
}

export class WorkerLockLostError extends WorkerFatalError {
  constructor() {
    super('Lock worker hilang; build dan proses turunannya dihentikan');
    this.name = 'WorkerLockLostError';
  }
}

export class ProcessTerminationError extends WorkerFatalError {
  constructor(message = 'Process tree build tidak dapat dipastikan berhenti') {
    super(message);
    this.name = 'ProcessTerminationError';
  }
}

export class WorkerShutdownError extends WorkerFatalError {
  constructor() {
    super('Worker dihentikan; proses build aktif telah dihentikan');
    this.name = 'WorkerShutdownError';
  }
}

export function isWorkerFatalError(error: unknown): error is WorkerFatalError {
  return error instanceof WorkerFatalError;
}

@Injectable()
export class ApkToolchainService {
  private shuttingDown = false;
  private activeStop: ((reason: Error) => Promise<void>) | null = null;

  constructor(private readonly config: ConfigService) {}

  async shutdown() {
    this.shuttingDown = true;
    const stop = this.activeStop;
    if (stop) await stop(new WorkerShutdownError());
  }

  async runFlutterBuild(options: RunOptions) {
    const command = this.flutterCommand();
    return this.execute(
      command.command,
      [...command.prefix, ...options.args],
      {
        cwd: options.cwd,
        env: options.env,
        onOutput: options.onOutput,
        lockHealthy: options.lockHealthy,
        abortCheck: options.abortCheck,
        totalTimeoutMs: this.minutes(
          'MOBILE_BUILD_TOTAL_TIMEOUT_MINUTES',
          90,
        ),
        inactivityTimeoutMs: this.minutes(
          'MOBILE_BUILD_INACTIVITY_TIMEOUT_MINUTES',
          15,
        ),
        lockCheckIntervalMs: this.milliseconds(
          'MOBILE_BUILD_LOCK_CHECK_INTERVAL_MS',
          5_000,
        ),
      },
    );
  }

  async inspectApk(
    apkPath: string,
    lockHealthy: () => Promise<boolean> = async () => true,
    abortCheck?: () => Promise<Error | null>,
  ) {
    const androidHome =
      this.config.get<string>('ANDROID_HOME')?.trim() ||
      this.config.get<string>('ANDROID_SDK_ROOT')?.trim();
    if (!androidHome) {
      throw new Error('Android SDK tidak tersedia untuk verifikasi APK');
    }
    const buildTools = await this.latestBuildTools(androidHome);
    const aapt =
      process.platform === 'win32'
        ? path.join(buildTools, 'aapt.exe')
        : path.join(buildTools, 'aapt');
    const apksignerJar = path.join(buildTools, 'lib', 'apksigner.jar');
    if (!fs.existsSync(aapt) || !fs.existsSync(apksignerJar)) {
      throw new Error('aapt/apksigner tidak tersedia untuk verifikasi APK');
    }

    const verificationOptions = {
      captureOutput: true,
      lockHealthy,
      abortCheck,
      totalTimeoutMs: this.minutes(
        'MOBILE_BUILD_VERIFY_TIMEOUT_MINUTES',
        10,
      ),
      inactivityTimeoutMs: this.minutes(
        'MOBILE_BUILD_VERIFY_INACTIVITY_TIMEOUT_MINUTES',
        5,
      ),
      lockCheckIntervalMs: this.milliseconds(
        'MOBILE_BUILD_LOCK_CHECK_INTERVAL_MS',
        5_000,
      ),
    };
    const badging = await this.execute(
      aapt,
      ['dump', 'badging', apkPath],
      verificationOptions,
    );
    const packageMatch = badging.match(/package: name='([^']+)'/);
    const codeMatch = badging.match(/versionCode='([^']+)'/);
    const nameMatch = badging.match(/versionName='([^']+)'/);
    const labelMatch = badging.match(/application-label(?:-id)?:'([^']*)'/);
    if (!packageMatch || !codeMatch || !nameMatch) {
      throw new Error('Metadata APK tidak lengkap');
    }
    if (/application-debuggable/.test(badging)) {
      throw new Error('APK release terdeteksi debuggable');
    }

    const signer = await this.execute(
      process.platform === 'win32' ? 'java.exe' : 'java',
      ['-jar', apksignerJar, 'verify', '--verbose', '--print-certs', apkPath],
      verificationOptions,
    );
    if (!/Verified using v\d+ scheme/i.test(signer)) {
      throw new Error('Tanda tangan APK tidak valid');
    }
    const signerMatch = signer.match(
      /certificate SHA-256 digest:\s*([A-Fa-f0-9:]+)/i,
    );
    return {
      packageName: packageMatch[1],
      versionCode: Number(codeMatch[1]),
      versionName: nameMatch[1],
      applicationLabel: labelMatch?.[1]?.trim() ?? null,
      signerFingerprint: signerMatch?.[1]?.toUpperCase() ?? null,
    };
  }

  private async execute(
    command: string,
    args: string[],
    options: ExecuteOptions,
  ): Promise<string> {
    if (this.shuttingDown) throw new WorkerShutdownError();
    const startedAt = Date.now();
    const totalTimeout = options.totalTimeoutMs ?? 90 * 60_000;
    const inactivityTimeout = options.inactivityTimeoutMs ?? 15 * 60_000;
    const lockCheckInterval = options.lockCheckIntervalMs ?? 5_000;
    let lastOutputAt = Date.now();
    let output = '';

    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      shell: false,
      windowsHide: true,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let exited = false;
    let resolveExit!: () => void;
    const exitPromise = new Promise<void>((resolve) => {
      resolveExit = resolve;
    });

    return new Promise<string>((resolve, reject) => {
      let settled = false;
      let stopping = false;
      let lockCheckInFlight = false;
      let timer: NodeJS.Timeout | undefined;
      let stopPromise: Promise<void> | null = null;

      const stopFor = (reason: Error) => {
        if (stopPromise) return stopPromise;
        stopPromise = (async () => {
          if (settled) return;
          stopping = true;
          if (timer) clearInterval(timer);
          try {
            await this.terminateProcessTree(child, exited, exitPromise);
          } catch (error) {
            finish(() =>
              reject(
                new ProcessTerminationError(
                  `${reason.message}; ${error instanceof Error ? error.message : 'terminasi gagal'}`,
                ),
              ),
            );
            return;
          }
          finish(() => reject(reason));
        })();
        return stopPromise;
      };
      const stopHook = (reason: Error) => stopFor(reason);
      this.activeStop = stopHook;

      const finish = (callback: () => void) => {
        if (settled) return;
        settled = true;
        if (timer) clearInterval(timer);
        if (this.activeStop === stopHook) this.activeStop = null;
        callback();
      };

      const append = (chunk: Buffer) => {
        lastOutputAt = Date.now();
        const text = this.sanitize(chunk.toString('utf8'), options.env ?? {});
        if (options.captureOutput) output += text;
        if (text) options.onOutput?.(text);
      };
      child.stdout?.on('data', append);
      child.stderr?.on('data', append);
      child.once('error', (error) => {
        if (!stopping) finish(() => reject(error));
      });
      child.once('exit', (code, signal) => {
        exited = true;
        resolveExit();
        if (stopping) return;
        finish(() => {
          if (code === 0) resolve(output);
          else {
            reject(new Error(`Build gagal (${code ?? signal ?? 'unknown'})`));
          }
        });
      });

      const checkLockAndTimeout = async () => {
        if (settled || stopping || lockCheckInFlight) return;
        lockCheckInFlight = true;
        try {
          let lockHealthy = true;
          if (options.lockHealthy) {
            try {
              lockHealthy = await this.withTimeout(
                options.lockHealthy(),
                Math.max(1_000, Math.min(4_000, lockCheckInterval * 2)),
                false,
              );
            } catch {
              await stopFor(new WorkerLockLostError());
              return;
            }
          }
          let abortReason: Error | null = null;
          if (options.abortCheck) {
            try {
              abortReason = await this.withTimeout(
                options.abortCheck(),
                Math.max(1_000, Math.min(4_000, lockCheckInterval * 2)),
                null,
              );
            } catch {
              abortReason = new Error(
                'Status kepemilikan build tidak dapat diverifikasi',
              );
            }
          }
          if (abortReason) {
            await stopFor(abortReason);
            return;
          }
          const expired =
            Date.now() - startedAt > totalTimeout ||
            Date.now() - lastOutputAt > inactivityTimeout;
          if (lockHealthy && !expired) return;

          await stopFor(
            lockHealthy
              ? new Error('Batas waktu build terlewati')
              : new WorkerLockLostError(),
          );
        } catch {
          await stopFor(
            new Error('Pemeriksaan status build tidak dapat diselesaikan'),
          );
        } finally {
          lockCheckInFlight = false;
        }
      };

      timer = setInterval(() => {
        void checkLockAndTimeout();
      }, Math.max(10, lockCheckInterval));
    });
  }

  private async terminateProcessTree(
    child: ChildProcess,
    exited: boolean,
    exitPromise: Promise<void>,
  ): Promise<void> {
    if (!child.pid) {
      if (exited) return;
      throw new ProcessTerminationError('PID process tree tidak tersedia');
    }
    if (exited) return;

    if (process.platform === 'win32') {
      await this.runKiller('taskkill.exe', [
        '/PID',
        String(child.pid),
        '/T',
        '/F',
      ]);
      if (!(await this.waitForExit(exitPromise, 30_000))) {
        throw new ProcessTerminationError(
          'taskkill selesai tetapi proses build masih berjalan',
        );
      }
      return;
    }

    this.signalGroup(child.pid, 'SIGTERM');
    if (await this.waitForGroupExit(child.pid, 5_000)) return;
    this.signalGroup(child.pid, 'SIGKILL');
    if (!(await this.waitForGroupExit(child.pid, 25_000))) {
      throw new ProcessTerminationError(
        'Process group masih hidup setelah SIGKILL',
      );
    }
  }

  private async waitForGroupExit(pid: number, timeoutMs: number) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (!this.isProcessGroupAlive(pid)) return true;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return !this.isProcessGroupAlive(pid);
  }

  private isProcessGroupAlive(pid: number) {
    try {
      process.kill(-pid, 0);
      return true;
    } catch {
      return false;
    }
  }

  private signalGroup(pid: number, signal: NodeJS.Signals) {
    try {
      process.kill(-pid, signal);
    } catch {
      try {
        process.kill(pid, signal);
      } catch {
        // Proses sudah berhenti.
      }
    }
  }

  private waitForExit(exitPromise: Promise<void>, timeoutMs: number) {
    return new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), timeoutMs);
      void exitPromise.then(() => {
        clearTimeout(timer);
        resolve(true);
      });
    });
  }

  private withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    fallback: T,
  ) {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => resolve(fallback), timeoutMs);
      promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  }

  private runKiller(command: string, args: string[]) {
    return new Promise<void>((resolve) => {
      const killer = spawn(command, args, {
        shell: false,
        windowsHide: true,
        stdio: 'ignore',
      });
      killer.once('error', () => resolve());
      killer.once('exit', () => resolve());
    });
  }

  private flutterCommand() {
    const configured = this.config.get<string>('FLUTTER_BIN')?.trim();
    if (configured?.endsWith('.bat')) {
      const root = path.dirname(path.dirname(configured));
      return {
        command: path.join(root, 'bin', 'cache', 'dart-sdk', 'bin', 'dart.exe'),
        prefix: [path.join(root, 'bin', 'cache', 'flutter_tools.snapshot')],
      };
    }
    if (
      process.platform === 'win32' &&
      fs.existsSync('C:\\Flutter\\bin\\flutter.bat')
    ) {
      return {
        command: 'C:\\Flutter\\bin\\cache\\dart-sdk\\bin\\dart.exe',
        prefix: ['C:\\Flutter\\bin\\cache\\flutter_tools.snapshot'],
      };
    }
    return {
      command: configured || 'flutter',
      prefix: [] as string[],
    };
  }

  private async latestBuildTools(androidHome: string) {
    const directory = path.join(androidHome, 'build-tools');
    const entries = await fs.promises.readdir(directory, {
      withFileTypes: true,
    });
    const versions = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((left, right) => this.compareVersions(right, left));
    if (!versions[0]) throw new Error('Build-tools Android tidak ditemukan');
    return path.join(directory, versions[0]);
  }

  private compareVersions(left: string, right: string) {
    const a = left.split('.').map(Number);
    const b = right.split('.').map(Number);
    for (let index = 0; index < Math.max(a.length, b.length); index++) {
      const difference = (a[index] ?? 0) - (b[index] ?? 0);
      if (difference !== 0) return difference;
    }
    return 0;
  }

  private sanitize(text: string, env: NodeJS.ProcessEnv) {
    let sanitized = text
      .replace(
        /(password|secret|token|recovery|otp|totp)=[^\s]+/gi,
        '$1=****',
      )
      .replace(/--(?:storepass|keypass)\s+\S+/gi, '--key-credential ****');
    for (const [key, value] of Object.entries(env)) {
      if (
        value &&
        /password|secret|token|keystore|key_password/i.test(key) &&
        value.length >= 4
      ) {
        sanitized = sanitized.split(value).join('****');
      }
    }
    return sanitized;
  }

  private minutes(name: string, fallback: number) {
    const parsed = Number(this.config.get<string>(name) ?? fallback);
    const minutes =
      Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
    return minutes * 60_000;
  }

  private milliseconds(name: string, fallback: number) {
    const parsed = Number(this.config.get<string>(name) ?? fallback);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }
}

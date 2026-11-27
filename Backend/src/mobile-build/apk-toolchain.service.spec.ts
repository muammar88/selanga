import { ConfigService } from '@nestjs/config';
import {
  ApkToolchainService,
  WorkerLockLostError,
  WorkerShutdownError,
} from './apk-toolchain.service';

describe('ApkToolchainService process lifecycle', () => {
  const service = new ApkToolchainService({
    get: jest.fn(() => undefined),
  } as unknown as ConfigService);

  it('waits for the full child process group to stop before reporting lock loss', async () => {
    let grandchildPid: number | null = null;
    const script = [
      "const {spawn}=require('node:child_process');",
      "const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});",
      "process.stdout.write('GRANDCHILD:'+child.pid+'\\n');",
      'setInterval(()=>{},1000);',
    ].join('');

    const run = (service as any).execute(process.execPath, ['-e', script], {
      lockHealthy: async () => grandchildPid === null,
      lockCheckIntervalMs: 50,
      totalTimeoutMs: 10_000,
      inactivityTimeoutMs: 10_000,
      onOutput: (text: string) => {
        const match = text.match(/GRANDCHILD:(\d+)/);
        if (match) grandchildPid = Number(match[1]);
      },
    });

    await expect(run).rejects.toBeInstanceOf(WorkerLockLostError);
    expect(grandchildPid).not.toBeNull();
    await expect(waitForProcessExit(grandchildPid!)).resolves.toBe(true);
  });

  it('waits for tree termination after its timeout and does not leave the build child alive', async () => {
    let grandchildPid: number | null = null;
    const script = [
      "const {spawn}=require('node:child_process');",
      "const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});",
      "process.stdout.write('GRANDCHILD:'+child.pid+'\\n');",
      'setInterval(()=>{},1000);',
    ].join('');

    const run = (service as any).execute(process.execPath, ['-e', script], {
      lockHealthy: async () => true,
      lockCheckIntervalMs: 50,
      totalTimeoutMs: 500,
      inactivityTimeoutMs: 10_000,
      onOutput: (text: string) => {
        const match = text.match(/GRANDCHILD:(\d+)/);
        if (match) grandchildPid = Number(match[1]);
      },
    });

    await expect(run).rejects.toThrow('Batas waktu build terlewati');
    expect(grandchildPid).not.toBeNull();
    await expect(waitForProcessExit(grandchildPid!)).resolves.toBe(true);
  }, 15_000);

  it('stops the full build process group when a tenant deletion is requested', async () => {
    let grandchildPid: number | null = null;
    const script = [
      "const {spawn}=require('node:child_process');",
      "const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});",
      "process.stdout.write('GRANDCHILD:'+child.pid+'\\n');",
      'setInterval(()=>{},1000);',
    ].join('');

    const run = (service as any).execute(process.execPath, ['-e', script], {
      lockHealthy: async () => true,
      abortCheck: async () =>
        grandchildPid === null ? null : new Error('Sekolah sedang dihapus'),
      lockCheckIntervalMs: 50,
      totalTimeoutMs: 10_000,
      inactivityTimeoutMs: 10_000,
      onOutput: (text: string) => {
        const match = text.match(/GRANDCHILD:(\d+)/);
        if (match) grandchildPid = Number(match[1]);
      },
    });

    await expect(run).rejects.toThrow('Sekolah sedang dihapus');
    expect(grandchildPid).not.toBeNull();
    await expect(waitForProcessExit(grandchildPid!)).resolves.toBe(true);
  }, 15_000);

  it('converts configured minute timeouts to milliseconds', async () => {
    const configured = new ApkToolchainService({
      get: jest.fn((key: string) => {
        if (key === 'MOBILE_BUILD_TOTAL_TIMEOUT_MINUTES') return '90';
        if (key === 'MOBILE_BUILD_INACTIVITY_TIMEOUT_MINUTES') return '15';
        if (key === 'MOBILE_BUILD_LOCK_CHECK_INTERVAL_MS') return '5000';
        return undefined;
      }),
    } as unknown as ConfigService);
    const execute = jest
      .spyOn(configured as any, 'execute')
      .mockResolvedValue('');

    await configured.runFlutterBuild({
      cwd: process.cwd(),
      args: ['build', 'apk'],
      env: process.env,
      onOutput: jest.fn(),
      lockHealthy: async () => true,
    });

    expect(execute).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Array),
      expect.objectContaining({
        totalTimeoutMs: 90 * 60_000,
        inactivityTimeoutMs: 15 * 60_000,
      }),
    );
  });

  it('allows shutdown to terminate and await an active process tree', async () => {
    const serviceInstance = new ApkToolchainService({
      get: jest.fn(() => undefined),
    } as unknown as ConfigService);
    let grandchildPid: number | null = null;
    const script = [
      "const {spawn}=require('node:child_process');",
      "const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});",
      "process.stdout.write('GRANDCHILD:'+child.pid+'\\n');",
      'setInterval(()=>{},1000);',
    ].join('');
    const run = (serviceInstance as any).execute(
      process.execPath,
      ['-e', script],
      {
        lockHealthy: async () => true,
        lockCheckIntervalMs: 50,
        totalTimeoutMs: 10_000,
        inactivityTimeoutMs: 10_000,
        onOutput: (text: string) => {
          const match = text.match(/GRANDCHILD:(\d+)/);
          if (match) grandchildPid = Number(match[1]);
        },
      },
    );
    while (grandchildPid === null) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    await serviceInstance.shutdown();

    await expect(run).rejects.toBeInstanceOf(WorkerShutdownError);
    await expect(waitForProcessExit(grandchildPid!)).resolves.toBe(true);
  }, 15_000);
});

async function waitForProcessExit(pid: number, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      process.kill(pid, 0);
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch {
      return true;
    }
  }
  try {
    process.kill(pid, 0);
    return false;
  } catch {
    return true;
  }
}

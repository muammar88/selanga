import { useTabStore } from '@/stores/useTabStore';
import type { Tab } from '@/types/tab';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

const siswa: Tab = { id: 10, name: 'Siswa', path: 'siswa', icon: 'school' };
const pegawai: Tab = { id: 11, name: 'Pegawai', path: 'pegawai', icon: 'users' };
const kelas: Tab = { id: 12, name: 'Kelas', path: 'kelas', icon: 'chalkboard' };

describe('useTabStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('replaces the group, removes duplicate paths, and selects the first tab', () => {
    const store = useTabStore();

    store.addTab([siswa, pegawai, { ...pegawai, name: 'Pegawai Aktif' }]);

    expect(store.tabs).toEqual([siswa, { ...pegawai, name: 'Pegawai Aktif' }]);
    expect(store.activeTabPath).toBe('siswa');
  });

  it('changes only the active path when a valid tab is selected', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);
    const groupIdentity = store.tabs;

    store.setActiveTab('pegawai');

    expect(store.activeTabPath).toBe('pegawai');
    expect(store.tabs).toBe(groupIdentity);
  });

  it('ignores invalid paths and clicks on the active tab', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);
    store.setActiveTab('pegawai');
    const activePath = store.activeTabPath;

    store.setActiveTab('pegawai');
    store.setActiveTab('tidak-ada');

    expect(store.activeTabPath).toBe(activePath);
    expect(store.tabs.map((tab) => tab.path)).toEqual(['siswa', 'pegawai']);
  });

  it('keeps a valid active path when navigation refreshes an equivalent group', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);
    store.setActiveTab('pegawai');

    store.syncActiveTabGroup([{ ...siswa, name: 'Siswa Baru' }, { ...pegawai }, kelas]);

    expect(store.activeTabPath).toBe('pegawai');
    expect(store.tabs.map((tab) => tab.path)).toEqual(['siswa', 'pegawai', 'kelas']);
  });

  it('falls back to the first allowed tab or clears stale state', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);
    store.setActiveTab('pegawai');

    store.syncActiveTabGroup([kelas, siswa]);
    expect(store.activeTabPath).toBe('kelas');

    store.syncActiveTabGroup([]);
    expect(store.tabs).toEqual([]);
    expect(store.activeTabPath).toBe('');
  });

  it('clears the previous group when an empty group is opened', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);

    store.addTab([]);

    expect(store.tabs).toEqual([]);
    expect(store.activeTabPath).toBe('');
  });

  it('lets a navigation guard cancel tab and submenu changes until commit is called', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);
    const committed: string[] = [];
    const release = store.registerNavigationGuard((commit) => {
      committed.push('guarded');
      return false;
    });

    expect(store.setActiveTab('pegawai')).toBe(false);
    expect(store.requestTabGroup([kelas])).toBe(false);
    expect(store.activeTabPath).toBe('siswa');
    expect(store.tabs.map((tab) => tab.path)).toEqual(['siswa', 'pegawai']);
    expect(committed).toEqual(['guarded', 'guarded']);

    release();
    expect(store.setActiveTab('pegawai')).toBe(true);
    expect(store.activeTabPath).toBe('pegawai');
  });

  it('commits the originally requested navigation after guard confirmation', () => {
    const store = useTabStore();
    store.addTab([siswa, pegawai]);
    const release = store.registerNavigationGuard((commit) => {
      commit();
      return true;
    });

    expect(store.requestTabGroup([kelas])).toBe(true);
    expect(store.tabs.map((tab) => tab.path)).toEqual(['kelas']);
    expect(store.activeTabPath).toBe('kelas');
    release();
  });
});

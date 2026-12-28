import { useCallback, useEffect, useState } from 'preact/hooks';
import { KeycodeIndex } from '../lib/action';
import { ApiError, CorneApi } from '../lib/api';
import type { Keymap, ProfileSummary, Template } from '../lib/types';
import { Editor } from './Editor';
import { Offline } from './Offline';
import { ProfileDialog } from './ProfileDialog';

const LAST_PROFILE_KEY = 'corne-web:last-profile';

interface Session {
  api: CorneApi;
  index: KeycodeIndex;
  templates: Template[];
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [keymap, setKeymap] = useState<Keymap | null>(null);
  const [creating, setCreating] = useState(false);
  const [status, setStatus] = useState<'connecting' | 'offline' | 'ready'>('connecting');
  const [error, setError] = useState('');

  const open = useCallback(async (api: CorneApi, name: string) => {
    setKeymap(await api.profile(name));
    localStorage.setItem(LAST_PROFILE_KEY, name);
  }, []);

  const connect = useCallback(async () => {
    setStatus('connecting');
    setError('');
    try {
      const api = await CorneApi.connect();
      if (!api) return setStatus('offline');

      const [catalog, templates, saved] = await Promise.all([api.keycodes(), api.templates(), api.profiles()]);
      setSession({ api, index: new KeycodeIndex(catalog), templates });
      setProfiles(saved);
      const last = localStorage.getItem(LAST_PROFILE_KEY);
      const first = saved.find(({ name }) => name === last) ?? saved[0];
      if (first) await open(api, first.name);
      setStatus('ready');
    } catch (failure) {
      setError((failure as ApiError).message);
      setStatus('offline');
    }
  }, [open]);

  useEffect(() => void connect(), [connect]);

  if (status === 'connecting') return <p class="loading">Buscando corne-cli…</p>;
  if (status === 'offline' || !session) return <Offline error={error} onRetry={connect} />;

  const { api, index, templates } = session;

  const handleCreated = async (created: Keymap): Promise<void> => {
    setProfiles(await api.profiles());
    await open(api, created.name);
    setCreating(false);
  };

  const handleDelete = async (name: string): Promise<void> => {
    await api.remove(name);
    const remaining = await api.profiles();
    setProfiles(remaining);
    const next = remaining[0];
    if (next) await open(api, next.name);
    else setKeymap(null);
  };

  return (
    <>
      {keymap && (
        <Editor
          key={keymap.name}
          api={api}
          index={index}
          initial={keymap}
          profiles={profiles}
          onOpen={(name) => open(api, name)}
          onCreate={() => setCreating(true)}
          onDelete={handleDelete}
        />
      )}
      {(creating || !keymap) && (
        <ProfileDialog
          api={api}
          templates={templates}
          current={keymap}
          onCreated={handleCreated}
          {...(keymap ? { onCancel: () => setCreating(false) } : {})}
        />
      )}
    </>
  );
}

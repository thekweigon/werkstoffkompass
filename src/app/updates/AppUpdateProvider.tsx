import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { appUpdates, onResume, type AppUpdatePort } from '../../platform';

export interface AppUpdateValue {
  /** A new app version waits for activation (US-008/AK-7). */
  ready: boolean;
  /** Activates the new version and reloads once (US-008/AK-8). Never called automatically. */
  apply(): void;
}

const AppUpdateContext = createContext<AppUpdateValue>({ ready: false, apply: () => undefined });

/** Tracks "new app version ready" from the update port and asks for updates when the app returns to the foreground. */
export function AppUpdateProvider({
  port = appUpdates,
  children,
}: {
  port?: AppUpdatePort;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => port.onUpdateReady(() => setReady(true)), [port]);
  useEffect(() => onResume(() => void port.checkForUpdate()), [port]);

  const value = useMemo<AppUpdateValue>(
    () => ({ ready, apply: () => port.applyUpdate() }),
    [ready, port],
  );
  return <AppUpdateContext.Provider value={value}>{children}</AppUpdateContext.Provider>;
}

export function useAppUpdate(): AppUpdateValue {
  return useContext(AppUpdateContext);
}

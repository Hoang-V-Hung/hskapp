import { useMMKVBoolean } from 'react-native-mmkv';

import { authStorage } from '@/services/storage';

export function useProfilePreference(
  userId: number | undefined,
  setting: 'anonymousActivity' | 'showPinyin',
) {
  const [value, setValue] = useMMKVBoolean(
    `profile.${userId ?? 'guest'}.${setting}`,
    authStorage,
  );
  return [value ?? true, setValue] as const;
}

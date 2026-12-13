import './react-native-reanimated';
import './react-native-safe-area-context';

jest.mock('react-native-mmkv/lib/createMMKV/getDefaultMMKVInstance', () => ({
  getDefaultMMKVInstance: jest.fn(),
}));
jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.requireActual<{
    createMockMMKV: typeof import('react-native-mmkv').createMMKV;
  }>('react-native-mmkv/lib/createMMKV/createMockMMKV').createMockMMKV,
  useMMKVBoolean: jest.requireActual<typeof import('react-native-mmkv')>(
    'react-native-mmkv/lib/hooks/useMMKVBoolean',
  ).useMMKVBoolean,
}));
jest.mock('react-native-webview', () => ({
  WebView:
    jest.requireActual<typeof import('react-native')>('react-native').View,
}));

import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

export function isOnlineFromState(
  state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>,
): boolean {
  if (state.isConnected !== true) {
    return false;
  }
  return state.isInternetReachable !== false;
}

export async function fetchIsOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return isOnlineFromState(state);
}

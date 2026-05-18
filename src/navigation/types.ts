import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Home: undefined;
  Setup: undefined;
  Game: undefined;
  GameEdit: undefined;
  GameEnd: undefined;
  History: undefined;
  HistoryDetail: { gameId: string };
};

export type ScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

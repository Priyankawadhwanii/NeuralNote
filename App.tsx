import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAppStore } from './src/store/useAppStore';

import { HomeScreen } from './src/ui/screens/HomeScreen';
import { ViewerScreen } from './src/ui/screens/ViewerScreen';
import { GenerateScreen } from './src/ui/screens/GenerateScreen';
import { OutputScreen } from './src/ui/screens/OutputScreen';
import { AudioPlayerScreen } from './src/ui/screens/AudioPlayerScreen';

export type RootStackParamList = {
  Home: undefined;
  DocumentViewer: { documentId: number };
  GeneratePanel: { documentId: number };
  OutputTabs: { documentId: number; resultType?: string };
  AudioPlayer: { documentId: number };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const { isDbReady, initApp } = useAppStore();

  useEffect(() => {
    initApp();
  }, [initApp]);

  if (!isDbReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7C4DFF" />
      </View>
    );
  }

  const CustomDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: '#0D0D1A',
      card: '#1A1A30',
      text: '#E8E8FF',
      primary: '#7C4DFF',
    },
  };

  return (
    <NavigationContainer theme={CustomDarkTheme}>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#1A1A30' },
          headerTintColor: '#E8E8FF',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'NeuralNote' }} />
        <Stack.Screen name="DocumentViewer" component={ViewerScreen} options={{ title: 'Document' }} />
        <Stack.Screen name="GeneratePanel" component={GenerateScreen} options={{ title: 'Generate AI Context' }} />
        <Stack.Screen name="OutputTabs" component={OutputScreen} options={{ title: 'AI Outputs' }} />
        <Stack.Screen name="AudioPlayer" component={AudioPlayerScreen} options={{ title: 'Listen' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0D0D1A',
    alignItems: 'center',
    justifyContent: 'center',
  }
});

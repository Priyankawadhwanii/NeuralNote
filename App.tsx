import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from './src/store/useAppStore';

import { HomeScreen } from './src/ui/screens/HomeScreen';
import { StatsScreen } from './src/ui/screens/StatsScreen';
import { SettingsScreen } from './src/ui/screens/SettingsScreen';
import { ViewerScreen } from './src/ui/screens/ViewerScreen';
import { GenerateScreen } from './src/ui/screens/GenerateScreen';
import { OutputScreen } from './src/ui/screens/OutputScreen';
import { AudioPlayerScreen } from './src/ui/screens/AudioPlayerScreen';
import { Theme } from './src/ui/theme';

export type RootStackParamList = {
  MainTabs: undefined;
  DocumentViewer: { documentId: number };
  GeneratePanel: { documentId: number };
  OutputTabs: { documentId: number; resultType?: string };
  AudioPlayer: { documentId: number };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'StatsTab') iconName = focused ? 'analytics' : 'analytics-outline';
          else if (route.name === 'SettingsTab') iconName = focused ? 'settings' : 'settings-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: Theme.colors.primary,
        tabBarInactiveTintColor: Theme.colors.surfaceVariant,
        tabBarStyle: { backgroundColor: Theme.colors.surface, borderTopWidth: 0, elevation: 10 },
        headerStyle: { backgroundColor: Theme.colors.surface, shadowOpacity: 0, elevation: 0 },
        headerTintColor: Theme.colors.textPrimary,
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'NeuralNote' }} />
      <Tab.Screen name="StatsTab" component={StatsScreen} options={{ title: 'Analytics' }} />
      <Tab.Screen name="SettingsTab" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}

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
      background: Theme.colors.background,
      card: Theme.colors.surface,
      text: Theme.colors.textPrimary,
      primary: Theme.colors.primary,
    },
  };

  return (
    <NavigationContainer theme={CustomDarkTheme}>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: Theme.colors.surface },
          headerTintColor: Theme.colors.textPrimary,
          headerTitleStyle: { fontWeight: 'bold' },
          headerBackTitleVisible: false
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabNavigator} options={{ headerShown: false }} />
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

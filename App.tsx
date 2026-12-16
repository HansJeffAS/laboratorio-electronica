import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LabProvider } from './src/context/LabContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <LabProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </LabProvider>
    </SafeAreaProvider>
  );
}

// app/_layout.tsx
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect } from "react";
import * as SplashScreen from "expo-splash-screen";

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    // Hide splash screen after app is ready
    const prepare = async () => {
      try {
        // You can add any initialization here
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (e) {
        console.warn(e);
      } finally {
        await SplashScreen.hideAsync();
      }
    };

    prepare();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#F2F2F7",
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="addtask"
          options={{
            presentation: "modal",
            headerShown: true,
            headerStyle: {
              backgroundColor: "#667eea",
            },
            headerTintColor: "#fff",
            headerTitleStyle: {
              fontWeight: "bold",
            },
            title: "Add New Task",
          }}
        />
        <Stack.Screen
          name="detailtask"
          options={{
            presentation: "card",
            headerShown: true,
            headerStyle: {
              backgroundColor: "#667eea",
            },
            headerTintColor: "#fff",
            headerTitleStyle: {
              fontWeight: "bold",
            },
            title: "Task Details",
          }}
        />
        <Stack.Screen
          name="formeditlocation"
          options={{
            presentation: "modal",
            headerShown: true,
            headerStyle: {
              backgroundColor: "#667eea",
            },
            headerTintColor: "#fff",
            headerTitleStyle: {
              fontWeight: "bold",
            },
            title: "Edit Task",
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
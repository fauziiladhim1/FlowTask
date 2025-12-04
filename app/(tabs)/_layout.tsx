// app/(tabs)/_layout.tsx
import { Tabs } from "expo-router";
import React from "react";
import { Platform, View, StyleSheet } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";

// Warna Konfigurasi
const PRIMARY_COLOR = "#667eea";
const HIGHLIGHT_COLOR = "#EEF2FF"; // Warna background saat aktif (Biru muda lembut)

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: PRIMARY_COLOR,
        tabBarInactiveTintColor: "#8E8E93",
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: "#fff",
          // --- BAGIAN RADIUS ATAS ---
          borderTopLeftRadius: 24,  // Radius kiri atas
          borderTopRightRadius: 24, // Radius kanan atas
          borderTopWidth: 0,        // Hilangkan garis border bawaan agar radius terlihat rapi
          
          // Pengaturan Tinggi & Shadow
          height: Platform.OS === "ios" ? 90 : 70,
          paddingBottom: Platform.OS === "ios" ? 28 : 12,
          paddingTop: 12,
          
          // Shadow agar terlihat dimensi di atasnya
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 4, // Beri jarak sedikit dari icon
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused} color={color}>
              <FontAwesome5 name="home" size={20} color={color} solid={focused} />
            </TabIconWrapper>
          ),
        }}
      />
      <Tabs.Screen
        name="maps"
        options={{
          title: "Maps",
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused} color={color}>
              <FontAwesome5 name="map-marked-alt" size={20} color={color} solid={focused} />
            </TabIconWrapper>
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tasks",
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused} color={color}>
              <FontAwesome5 name="tasks" size={20} color={color} solid={focused} />
            </TabIconWrapper>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrapper focused={focused} color={color}>
              <FontAwesome5 name="user" size={20} color={color} solid={focused} />
            </TabIconWrapper>
          ),
        }}
      />
    </Tabs>
  );
}

// --- Komponen Helper untuk Highlight Background ---
// Ini membuat kotak/lingkaran background di belakang icon saat aktif
const TabIconWrapper = ({ children, focused, color }: { children: React.ReactNode, focused: boolean, color: string }) => {
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        width: 45,       // Lebar area highlight
        height: 32,      // Tinggi area highlight (bentuk pill/kapsul horizontal)
        borderRadius: 16,// Membuat sudut membulat
        backgroundColor: focused ? HIGHLIGHT_COLOR : "transparent", // Background muncul jika focused
        marginBottom: 2, 
      }}
    >
      {children}
    </View>
  );
};
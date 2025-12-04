// app/(tabs)/maps.tsx
import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
  Alert,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, Callout } from "react-native-maps";
import * as Location from 'expo-location';
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { db } from "@/firebase/config";
import { ref, onValue } from "firebase/database";
import { Task } from "@/types/typetask";

const { width, height } = Dimensions.get("window");

// --- Constants & Colors ---
const COLORS = {
  primary: "#6366F1", 
  secondary: "#818CF8",
  textDark: "#1F2937",
  textGray: "#6B7280",
  danger: "#EF4444", 
  warning: "#F59E0B", 
  success: "#10B981", 
  white: "#FFFFFF",
  glass: "rgba(255, 255, 255, 0.95)",
};

// Style Peta "Silver" - Bersih & Ringan
const MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
  { featureType: "administrative.land_parcel", elementType: "labels.text.fill", stylers: [{ color: "#bdbdbd" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#eeeeee" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#dadada" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9c9c9" }] },
];

export default function MapsScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [userLocation, setUserLocation] = useState<{latitude: number, longitude: number} | null>(null);

  // --- 1. Fetch Data Tasks ---
  useEffect(() => {
    const tasksRef = ref(db, "tasks/");
    const unsubscribe = onValue(tasksRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const tasksArray: Task[] = Object.keys(data)
            .map((key) => ({ id: key, ...data[key] }))
            .filter((task) => 
                task.location && 
                !isNaN(Number(task.location.latitude)) && 
                !isNaN(Number(task.location.longitude))
            );

          setTasks(tasksArray);
        } else {
          setTasks([]);
        }
        setLoading(false);
      });
    return () => unsubscribe();
  }, []);

  // --- 2. Auto Zoom ---
  useEffect(() => {
    if (!loading && tasks.length > 0) {
      setTimeout(() => {
        fitToAllMarkers();
      }, 1000);
    }
  }, [loading]); 

  // --- 3. Get Permission ---
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      let location = await Location.getCurrentPositionAsync({});
      setUserLocation(location.coords);
    })();
  }, []);

  const fitToAllMarkers = () => {
      if (!mapRef.current || tasks.length === 0) return;
      
      const coords = tasks.map(t => ({
          latitude: Number(t.location!.latitude),
          longitude: Number(t.location!.longitude)
      }));

      if (userLocation) coords.push(userLocation);

      mapRef.current.fitToCoordinates(coords, {
          edgePadding: { top: 100, right: 50, bottom: 250, left: 50 },
          animated: true,
      });
  };

  const focusUserLocation = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    } else {
      Alert.alert("Info", "Lokasi Anda sedang dicari...");
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return COLORS.danger;
      case "medium": return COLORS.warning;
      case "low": return COLORS.success;
      default: return COLORS.primary;
    }
  };

  const handleMarkerPress = (task: Task) => {
    setSelectedTask(task);
    // Sedikit delay agar animasi marker default selesai dulu baru gerak kameranya
    setTimeout(() => {
        mapRef.current?.animateToRegion({
            latitude: Number(task.location!.latitude) - 0.002, 
            longitude: Number(task.location!.longitude),
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
        }, 500);
    }, 100);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Memuat Peta...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        customMapStyle={MAP_STYLE}
        initialRegion={{
          latitude: -6.200000,
          longitude: 106.816666,
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        }}
        showsUserLocation={true}
        showsMyLocationButton={false} 
        showsCompass={false}
        moveOnMarkerPress={false}
        toolbarEnabled={false}
        onPress={() => setSelectedTask(null)} 
      >
        {tasks.map((task, index) => {
          const priorityColor = getPriorityColor(task.priority);

          return (
            <Marker
              key={task.id || index}
              coordinate={{
                latitude: Number(task.location!.latitude),
                longitude: Number(task.location!.longitude),
              }}
              // --- PENGATURAN PIN STANDAR ---
              pinColor={priorityColor} // Mengubah warna Pin standar
              onPress={() => handleMarkerPress(task)}
              // Menghapus tracksViewChanges karena marker standar sudah optimal
            >
              {/* 
                 Kita HAPUS custom <View> di sini agar muncul PIN default.
                 Tapi kita tetap simpan <Callout> untuk popup informasinya.
              */}

              {/* --- CUSTOM POPUP (CALLOUT) --- */}
              <Callout tooltip>
                <View style={styles.calloutBubble}>
                   <View style={styles.calloutContent}>
                      <Text style={styles.calloutTitle} numberOfLines={1}>
                          {task.title}
                      </Text>
                      <Text style={[styles.calloutPriority, { color: priorityColor }]}>
                          {task.priority ? task.priority.toUpperCase() : "NORMAL"}
                      </Text>
                   </View>
                   <View style={styles.calloutArrow} />
                </View>
              </Callout>

            </Marker>
          );
        })}
      </MapView>

      {/* --- HEADER --- */}
      <View style={styles.headerContainer}>
        <View style={styles.headerGlass}>
            <View style={styles.headerIconBox}>
                <Ionicons name="map" size={20} color={COLORS.primary} />
            </View>
            <View>
                <Text style={styles.headerTitle}>Peta Tugas</Text>
                <Text style={styles.headerSub}>
                    {tasks.length} Lokasi ditemukan
                </Text>
            </View>
        </View>
      </View>

      {/* --- RIGHT BUTTONS --- */}
      <View style={[styles.rightActionContainer, selectedTask ? { bottom: 260 } : { bottom: 40 }]}>
        <TouchableOpacity 
            style={styles.fabButton}
            onPress={focusUserLocation}
            activeOpacity={0.8}
        >
             <Ionicons name="navigate" size={22} color={COLORS.primary} />
        </TouchableOpacity>

        <TouchableOpacity 
            style={styles.fabButton}
            onPress={fitToAllMarkers}
            activeOpacity={0.8}
        >
             <MaterialCommunityIcons name="image-filter-center-focus" size={24} color={COLORS.textDark} />
        </TouchableOpacity>
      </View>

      {/* --- DETAIL CARD (Floating Bottom) --- */}
      {selectedTask && (
        <View style={styles.detailCardWrapper}>
            <View style={styles.detailCard}>
                
                <TouchableOpacity 
                    style={styles.closeCardBtn}
                    onPress={() => setSelectedTask(null)}
                >
                    <Ionicons name="close" size={20} color={COLORS.textGray} />
                </TouchableOpacity>

                <View style={styles.cardContent}>
                    <View style={styles.cardHeaderRow}>
                        <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(selectedTask.priority) }]}>
                            <Text style={styles.priorityText}>{selectedTask.priority}</Text>
                        </View>
                        <Text style={styles.cardDate}>
                            Tenggat: {new Date(selectedTask.dueDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})}
                        </Text>
                    </View>

                    <Text style={styles.cardTitle} numberOfLines={1}>{selectedTask.title}</Text>
                    
                    <View style={styles.locationRow}>
                        <Ionicons name="location-sharp" size={16} color={COLORS.textGray} />
                        <Text style={styles.locationText} numberOfLines={2}>
                            {selectedTask.location?.address || "Alamat tidak tersedia"}
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.actionRow}>
                        <TouchableOpacity 
                            style={styles.btnSecondary}
                            onPress={() => router.push({ pathname: "/formeditlocation", params: { id: selectedTask.id }})}
                        >
                            <Text style={styles.btnSecondaryText}>Ubah Lokasi</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={styles.btnPrimary}
                            onPress={() => router.push({ pathname: "/detailtask", params: { id: selectedTask.id }})}
                        >
                            <Text style={styles.btnPrimaryText}>Detail</Text>
                            <Ionicons name="arrow-forward" size={16} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  map: {
    width: width,
    height: height,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.textGray,
    fontSize: 14,
  },

  // --- CALLOUT (POPUP) STYLES ---
  calloutBubble: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5, 
  },
  calloutContent: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 100,
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  calloutTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.textDark,
    marginBottom: 2,
    maxWidth: 150,
  },
  calloutPriority: {
    fontSize: 10,
    fontWeight: '700',
  },
  calloutArrow: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: COLORS.white,
    marginTop: -1,
  },

  // --- HEADER & BUTTONS ---
  headerContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 50,
    width: '100%',
    alignItems: 'center',
    zIndex: 10,
  },
  headerGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.glass,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 30,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  headerIconBox: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#EEF2FF',
      justifyContent: 'center',
      alignItems: 'center',
  },
  headerTitle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: COLORS.textDark,
  },
  headerSub: {
      fontSize: 12,
      color: COLORS.textGray,
  },
  rightActionContainer: {
      position: 'absolute',
      right: 20,
      alignItems: 'center',
      gap: 12,
  },
  fabButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: COLORS.white,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 5,
      borderWidth: 1,
      borderColor: '#F3F4F6'
  },

  // --- DETAIL CARD ---
  detailCardWrapper: {
      position: 'absolute',
      bottom: 30,
      left: 20,
      right: 20,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 10,
  },
  detailCard: {
      backgroundColor: COLORS.white,
      borderRadius: 20,
      overflow: 'hidden',
  },
  cardContent: {
      padding: 20,
  },
  closeCardBtn: {
      position: 'absolute',
      top: 10,
      right: 10,
      zIndex: 20,
      padding: 6,
      backgroundColor: '#F3F4F6',
      borderRadius: 20,
  },
  cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 10,
  },
  priorityBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
  },
  priorityText: {
      color: COLORS.white,
      fontSize: 10,
      fontWeight: 'bold',
      textTransform: 'uppercase',
  },
  cardDate: {
      fontSize: 12,
      color: COLORS.textGray,
  },
  cardTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: COLORS.textDark,
      marginBottom: 6,
      marginRight: 20,
  },
  locationRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 6,
      marginBottom: 16,
      paddingRight: 10,
  },
  locationText: {
      flex: 1,
      fontSize: 13,
      color: COLORS.textGray,
      lineHeight: 18,
  },
  divider: {
      height: 1,
      backgroundColor: '#F3F4F6',
      marginBottom: 16,
  },
  actionRow: {
      flexDirection: 'row',
      gap: 12,
  },
  btnSecondary: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: '#F3F4F6',
      justifyContent: 'center',
      alignItems: 'center',
  },
  btnSecondaryText: {
      color: COLORS.textDark,
      fontWeight: '600',
      fontSize: 13,
  },
  btnPrimary: {
      flex: 1.5,
      flexDirection: 'row',
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: COLORS.primary,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6,
  },
  btnPrimaryText: {
      color: COLORS.white,
      fontWeight: '600',
      fontSize: 13,
  },
});
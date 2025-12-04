import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Share,
  Platform,
  Linking,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, FontAwesome5, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { db } from "@/firebase/config";
import { ref, onValue, remove, update } from "firebase/database";
import { Task } from "@/types/typetask";

// --- Constants ---
const COLORS = {
  primary: "#6366F1", 
  secondary: "#818CF8",
  background: "#F8FAFC",
  card: "#FFFFFF",
  textDark: "#1E293B",
  textGray: "#64748B",
  border: "#E2E8F0",
  danger: "#EF4444",
  success: "#10B981",
  warning: "#F59E0B",
  info: "#3B82F6",
};

export default function DetailTaskScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const taskRef = ref(db, `tasks/${id}`);
    const unsubscribe = onValue(
      taskRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          setTask({ id: id as string, ...data });
        } else {
          Alert.alert("Error", "Task not found", [
            { text: "OK", onPress: () => router.back() },
          ]);
        }
        setLoading(false);
      },
      (error) => {
        console.error(error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [id]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return COLORS.danger;
      case "medium": return COLORS.warning;
      case "low": return COLORS.success;
      default: return COLORS.textGray;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return COLORS.success;
      case "in-progress": return COLORS.info;
      default: return COLORS.warning;
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Task",
      "Are you sure you want to delete this task?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await remove(ref(db, `tasks/${id}`));
              Alert.alert("Deleted", "Task has been removed.", [
                { text: "OK", onPress: () => router.back() }
              ]);
            } catch (error) {
              Alert.alert("Error", "Failed to delete task");
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleToggleStatus = async () => {
    if (!task) return;
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    
    // Simple toggle logic: Completed <-> Pending
    // Or you can cycle: Pending -> InProgress -> Completed
    
    try {
      await update(ref(db, `tasks/${id}`), {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      Alert.alert("Error", "Failed to update status");
    }
  };

  const handleShare = async () => {
    if (!task) return;
    try {
      const message = `📋 *${task.title}*\n\n${task.description}\n\n📅 Due: ${new Date(task.dueDate).toLocaleDateString()} ${task.dueTime || ''}\n📍 Location: ${task.location?.address || '-'}`;
      await Share.share({ message });
    } catch (error) {
      console.error(error);
    }
  };

  const openMaps = () => {
    if (!task?.location) return;
    const { latitude, longitude, name } = task.location;
    const label = name || "Task Location";
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${latitude},${longitude}`,
      android: `geo:0,0?q=${latitude},${longitude}(${label})`,
    });
    if (url) Linking.openURL(url);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!task) return null;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* --- CUSTOM HEADER (Transparent) --- */}
      <View style={styles.customHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textDark} />
        </TouchableOpacity>
        <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => router.push({ pathname: "/formeditlocation", params: { id: task.id }})} style={styles.headerBtn}>
                <Ionicons name="create-outline" size={22} color={COLORS.textDark} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
                <Ionicons name="share-social-outline" size={22} color={COLORS.textDark} />
            </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* --- TITLE SECTION --- */}
        <View style={styles.content}>
            <View style={styles.badgesRow}>
                <View style={[styles.badge, { backgroundColor: getPriorityColor(task.priority) + '20' }]}>
                    <Text style={[styles.badgeText, { color: getPriorityColor(task.priority) }]}>
                        {task.priority.toUpperCase()}
                    </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: getStatusColor(task.status) + '20' }]}>
                    <Text style={[styles.badgeText, { color: getStatusColor(task.status) }]}>
                        {task.status === 'in-progress' ? 'IN PROGRESS' : task.status.toUpperCase()}
                    </Text>
                </View>
            </View>

            <Text style={styles.title}>{task.title}</Text>
            
            {/* Description Card */}
            <View style={styles.descCard}>
                <Text style={styles.description}>{task.description}</Text>
            </View>

            {/* --- INFO GRID --- */}
            <View style={styles.gridContainer}>
                {/* Date */}
                <View style={styles.infoBox}>
                    <View style={[styles.iconBox, { backgroundColor: '#EEF2FF' }]}>
                        <Ionicons name="calendar" size={20} color={COLORS.primary} />
                    </View>
                    <View>
                        <Text style={styles.infoLabel}>Due Date</Text>
                        <Text style={styles.infoValue}>
                            {new Date(task.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Text>
                    </View>
                </View>

                {/* Time */}
                <View style={styles.infoBox}>
                    <View style={[styles.iconBox, { backgroundColor: '#FFF7ED' }]}>
                        <Ionicons name="time" size={20} color={COLORS.warning} />
                    </View>
                    <View>
                        <Text style={styles.infoLabel}>Time</Text>
                        <Text style={styles.infoValue}>{task.dueTime || "All Day"}</Text>
                    </View>
                </View>
            </View>

            {/* --- LOCATION SECTION --- */}
            {task.location && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Location</Text>
                    <View style={styles.mapCard}>
                         <View style={styles.mapHeader}>
                             <Ionicons name="location" size={18} color={COLORS.danger} />
                             <Text style={styles.locationText} numberOfLines={1}>
                                {task.location.name || task.location.address}
                             </Text>
                         </View>
                         
                         <View style={styles.mapWrapper}>
                             <MapView
                                style={styles.map}
                                provider={PROVIDER_GOOGLE}
                                initialRegion={{
                                    latitude: task.location.latitude,
                                    longitude: task.location.longitude,
                                    latitudeDelta: 0.005,
                                    longitudeDelta: 0.005,
                                }}
                                scrollEnabled={false}
                                zoomEnabled={false}
                                onPress={openMaps}
                             >
                                <Marker coordinate={task.location} pinColor={getPriorityColor(task.priority)} />
                             </MapView>
                             
                             {/* Overlay Button to Open Maps */}
                             <TouchableOpacity style={styles.openMapBtn} onPress={openMaps}>
                                <Text style={styles.openMapText}>Open in Maps</Text>
                                <Ionicons name="open-outline" size={16} color="#FFF" />
                             </TouchableOpacity>
                         </View>

                         <Text style={styles.addressText}>{task.location.address}</Text>
                    </View>
                </View>
            )}

            {/* --- NOTES SECTION --- */}
            {task.notes && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Notes</Text>
                    <View style={styles.noteCard}>
                        <Text style={styles.noteText}>{task.notes}</Text>
                    </View>
                </View>
            )}

             {/* --- METADATA --- */}
             <View style={styles.metaContainer}>
                <Text style={styles.metaText}>Created: {new Date(task.createdAt).toLocaleString()}</Text>
            </View>
        </View>
      </ScrollView>

      {/* --- BOTTOM ACTIONS --- */}
      <View style={styles.bottomBar}>
        <TouchableOpacity 
            style={styles.deleteBtn} 
            onPress={handleDelete}
            disabled={deleting}
        >
            {deleting ? <ActivityIndicator color={COLORS.danger} /> : <Ionicons name="trash-outline" size={24} color={COLORS.danger} />}
        </TouchableOpacity>

        <TouchableOpacity 
            style={[
                styles.actionBtn, 
                { backgroundColor: task.status === 'completed' ? COLORS.success : COLORS.primary }
            ]}
            onPress={handleToggleStatus}
        >
            <Ionicons 
                name={task.status === 'completed' ? "refresh" : "checkmark-circle"} 
                size={20} 
                color="#FFF" 
            />
            <Text style={styles.actionBtnText}>
                {task.status === 'completed' ? "Mark as Pending" : "Mark as Completed"}
            </Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  // --- HEADER ---
  customHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    paddingBottom: 10,
    backgroundColor: COLORS.background,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  
  // --- CONTENT ---
  content: {
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 16,
    lineHeight: 34,
  },
  descCard: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  description: {
    fontSize: 16,
    color: COLORS.textGray,
    lineHeight: 24,
  },

  // --- GRID INFO ---
  gridContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  infoBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    // Soft Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textGray,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: COLORS.textDark,
    fontWeight: '700',
  },

  // --- SECTIONS ---
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 12,
  },
  
  // --- MAP ---
  mapCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  locationText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textDark,
    flex: 1,
  },
  mapWrapper: {
    height: 180,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  openMapBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  openMapText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  addressText: {
    padding: 12,
    fontSize: 13,
    color: COLORS.textGray,
    backgroundColor: '#FAFAFA',
  },

  // --- NOTE ---
  noteCard: {
    backgroundColor: '#FEFCE8', // Light yellow note
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  noteText: {
    fontSize: 15,
    color: '#854D0E',
    lineHeight: 22,
  },

  metaContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  metaText: {
    fontSize: 12,
    color: '#94A3B8',
  },

  // --- BOTTOM BAR ---
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    gap: 16,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  deleteBtn: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  actionBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
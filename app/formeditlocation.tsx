// app/edittask.tsx
import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  StatusBar,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Location from "expo-location";
import { db } from "@/firebase/config";
import { ref, onValue, update } from "firebase/database";
import { Task, TaskLocation } from "@/types/typetask";

// --- Constants ---
const COLORS = {
  primary: "#6366F1", // Indigo
  secondary: "#818CF8",
  background: "#F9FAFB",
  card: "#FFFFFF",
  textDark: "#1F2937",
  textGray: "#6B7280",
  border: "#E5E7EB",
  danger: "#EF4444",
  success: "#10B981",
  warning: "#F59E0B",
  inputBg: "#F3F4F6",
};

export default function EditTaskScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  // Loading States
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(new Date());
  const [dueTime, setDueTime] = useState(new Date());
  
  // Pickers
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // Selections
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [status, setStatus] = useState<"pending" | "in-progress" | "completed">("pending");
  
  // Location (Manual String Input + GPS)
  const [coordinateInput, setCoordinateInput] = useState("");
  const [locationName, setLocationName] = useState(""); 

  const [notes, setNotes] = useState("");

  // --- 1. Fetch Existing Data ---
  useEffect(() => {
    if (!id) return;

    const taskRef = ref(db, `tasks/${id}`);
    const unsubscribe = onValue(taskRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          setTitle(data.title || "");
          setDescription(data.description || "");
          
          if (data.dueDate) setDueDate(new Date(data.dueDate));
          
          if (data.dueTime) {
            const [hours, minutes] = data.dueTime.split(":");
            const time = new Date();
            time.setHours(parseInt(hours || "0"), parseInt(minutes || "0"));
            setDueTime(time);
          }
          
          setPriority(data.priority || "medium");
          setStatus(data.status || "pending");
          setNotes(data.notes || "");

          // Format Location ke String Input
          if (data.location) {
             setCoordinateInput(`${data.location.latitude}, ${data.location.longitude}`);
             setLocationName(data.location.name || data.location.address || "");
          }
        } else {
          Alert.alert("Error", "Task not found");
          router.back();
        }
        setLoadingData(false);
      }, (error) => {
        console.error(error);
        setLoadingData(false);
      });

    return () => unsubscribe();
  }, [id]);

  // --- 2. Location Handlers ---
  const handleGetCurrentLocation = async () => {
    Keyboard.dismiss();
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Location permission is required.");
        setLoadingLocation(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoordinateInput(`${loc.coords.latitude}, ${loc.coords.longitude}`);
    } catch (error) {
      Alert.alert("Error", "Failed to retrieve location.");
    } finally {
      setLoadingLocation(false);
    }
  };

  const parseCoordinates = (input: string) => {
    if (!input.trim()) return null;
    const parts = input.split(",");
    if (parts.length !== 2) return null;
    const lat = parseFloat(parts[0].trim());
    const lng = parseFloat(parts[1].trim());
    if (isNaN(lat) || isNaN(lng)) return null;
    return { latitude: lat, longitude: lng };
  };

  const getAddressFromCoords = async (latitude: number, longitude: number) => {
    try {
      const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (addresses && addresses.length > 0) {
        const addr = addresses[0];
        const parts = [addr.street, addr.district, addr.city];
        return parts.filter(Boolean).join(", ");
      }
    } catch (e) {}
    return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  };

  // --- 3. Save Changes (FIXED UNDEFINED ERROR) ---
  const handleUpdate = async () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Title is required");
      return;
    }
    if (!description.trim()) {
        Alert.alert("Validation", "Description is required");
        return;
    }

    setSaving(true);
    try {
      let finalLocation: TaskLocation | null = null;
      const parsedCoords = parseCoordinates(coordinateInput);

      if (parsedCoords) {
        const addressName = await getAddressFromCoords(parsedCoords.latitude, parsedCoords.longitude);
        finalLocation = {
            latitude: parsedCoords.latitude,
            longitude: parsedCoords.longitude,
            address: addressName,
            name: addressName,
        };
      }

      const finalDueDate = new Date(dueDate);
      finalDueDate.setHours(dueTime.getHours());
      finalDueDate.setMinutes(dueTime.getMinutes());

      // PERBAIKAN: Gunakan 'any' atau Partial<Task> tapi pastikan null, bukan undefined
      const updates: any = {
        title: title.trim(),
        description: description.trim(),
        dueDate: finalDueDate.toISOString(),
        dueTime: dueTime.toTimeString().slice(0, 5),
        priority,
        status,
        updatedAt: new Date().toISOString(),
      };

      // Handle Notes: Kirim null jika kosong agar dihapus di Firebase
      if (notes.trim()) {
        updates.notes = notes.trim();
      } else {
        updates.notes = null; 
      }
      
      // Handle Location: Kirim null jika input kosong
      if (finalLocation) {
        updates.location = finalLocation;
      } else if (coordinateInput.trim() === "") {
        updates.location = null; 
      }

      await update(ref(db, `tasks/${id}`), updates);
      
      Alert.alert("Success", "Task updated successfully", [
        { text: "OK", onPress: () => router.back() }
      ]);

    } catch (error) {
      console.error("Firebase Update Error:", error);
      Alert.alert("Error", "Failed to update task");
    } finally {
      setSaving(false);
    }
  };

  // --- UI Helpers ---
  const getPriorityColor = (p: string) => {
    switch (p) {
      case "high": return COLORS.danger;
      case "medium": return COLORS.warning;
      case "low": return COLORS.success;
      default: return COLORS.textGray;
    }
  };

  if (loadingData) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      {/* HEADER */}
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Task</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"} 
        style={{ flex: 1 }}
      >
        <ScrollView 
            contentContainerStyle={styles.scrollContent} 
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
        >
          
          {/* TITLE */}
          <View style={styles.section}>
            <Text style={styles.label}>Title <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="Task Title"
              placeholderTextColor={COLORS.textGray}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* DESC */}
          <View style={styles.section}>
            <Text style={styles.label}>Description <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Task details..."
              placeholderTextColor={COLORS.textGray}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* DATE & TIME */}
          <View style={styles.rowSection}>
            <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>Due Date</Text>
                <TouchableOpacity style={styles.pickerButton} onPress={() => setShowDatePicker(true)}>
                    <MaterialCommunityIcons name="calendar-edit" size={20} color={COLORS.primary} />
                    <Text style={styles.pickerText}>
                        {dueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                </TouchableOpacity>
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.label}>Due Time</Text>
                <TouchableOpacity style={styles.pickerButton} onPress={() => setShowTimePicker(true)}>
                    <MaterialCommunityIcons name="clock-outline" size={20} color={COLORS.primary} />
                    <Text style={styles.pickerText}>
                        {dueTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </TouchableOpacity>
            </View>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={dueDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(e, d) => { setShowDatePicker(false); if(d) setDueDate(d); }}
            />
          )}
          {showTimePicker && (
            <DateTimePicker
              value={dueTime}
              mode="time"
              is24Hour
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(e, t) => { setShowTimePicker(false); if(t) setDueTime(t); }}
            />
          )}

          {/* PRIORITY */}
          <View style={styles.section}>
             <Text style={styles.label}>Priority</Text>
             <View style={styles.chipContainer}>
               {["low", "medium", "high"].map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[
                        styles.chip, 
                        priority === p ? { backgroundColor: getPriorityColor(p), borderColor: getPriorityColor(p) } : { borderColor: COLORS.border }
                    ]}
                    onPress={() => setPriority(p as any)}
                  >
                    <Text style={[styles.chipText, priority === p && { color: "#FFF" }]}>{p.toUpperCase()}</Text>
                  </TouchableOpacity>
               ))}
             </View>
          </View>

          {/* STATUS */}
          <View style={styles.section}>
             <Text style={styles.label}>Status</Text>
             <View style={styles.chipContainer}>
               {["pending", "in-progress", "completed"].map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[
                        styles.chip, 
                        status === s ? { backgroundColor: COLORS.primary, borderColor: COLORS.primary } : { borderColor: COLORS.border }
                    ]}
                    onPress={() => setStatus(s as any)}
                  >
                    <Text style={[styles.chipText, status === s && { color: "#FFF" }]}>
                        {s === 'in-progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
               ))}
             </View>
          </View>

          {/* LOCATION (Text Input + GPS) */}
          <View style={styles.section}>
            <Text style={styles.label}>Location Coordinates</Text>
            <View style={styles.locationContainer}>
                <View style={styles.locationInputWrapper}>
                    <Ionicons name="map-outline" size={18} color={COLORS.textGray} style={{ marginLeft: 10 }} />
                    <TextInput
                        style={styles.locationInput}
                        placeholder="-7.75, 110.36"
                        placeholderTextColor={COLORS.textGray}
                        value={coordinateInput}
                        onChangeText={setCoordinateInput}
                        keyboardType="numbers-and-punctuation"
                    />
                </View>
                <TouchableOpacity 
                    style={styles.gpsButton} 
                    onPress={handleGetCurrentLocation}
                    disabled={loadingLocation}
                >
                    {loadingLocation ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="locate" size={22} color="#FFF" />}
                </TouchableOpacity>
            </View>
            <Text style={styles.helperText}>
                {locationName ? `Current address: ${locationName}` : "Enter coordinates manually or use GPS."}
            </Text>
          </View>

          {/* NOTES */}
          <View style={styles.section}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Additional notes..."
              placeholderTextColor={COLORS.textGray}
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
            />
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* FOOTER BUTTON */}
      <View style={styles.footer}>
        <TouchableOpacity 
            style={[styles.saveButton, saving && { opacity: 0.7 }]} 
            onPress={handleUpdate}
            disabled={saving}
        >
            {saving ? <ActivityIndicator color="#FFF" /> : (
                <>
                    <FontAwesome5 name="save" size={16} color="#FFF" />
                    <Text style={styles.saveButtonText}>Update Task</Text>
                </>
            )}
        </TouchableOpacity>
      </View>

    </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textDark,
  },
  scrollContent: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  rowSection: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textDark,
    marginBottom: 8,
  },
  required: {
    color: COLORS.danger,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 15,
    color: COLORS.textDark,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  textArea: {
    height: 100,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  pickerText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textDark,
  },
  chipContainer: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textGray,
  },
  
  // Location
  locationContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  locationInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  locationInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textDark,
  },
  gpsButton: {
    width: 50,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  helperText: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.textGray,
    fontStyle: 'italic',
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
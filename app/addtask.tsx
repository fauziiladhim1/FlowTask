// app/addtask.tsx
import React, { useState } from "react";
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
import { Stack, useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Location from "expo-location";
import { db } from "@/firebase/config";
import { ref, push } from "firebase/database";
import { TaskLocation } from "@/types/typetask";

// --- Constants ---
const COLORS = {
  primary: "#6366F1", // Indigo
  secondary: "#818CF8",
  background: "#F9FAFB",
  card: "#FFFFFF",
  textDark: "#1F2937",
  textGray: "#6B7280", // Darker gray for better readability
  border: "#E5E7EB",
  danger: "#EF4444",
  success: "#10B981",
  warning: "#F59E0B",
  inputBg: "#F3F4F6",
};

export default function AddTaskScreen() {
  const router = useRouter();

  // --- Form State ---
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(new Date());
  const [dueTime, setDueTime] = useState(new Date());
  
  // Picker Visibility
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // Selection State
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [status, setStatus] = useState<"pending" | "in-progress" | "completed">("pending");
  
  // Location State
  // We use a string for input to allow manual editing
  const [coordinateInput, setCoordinateInput] = useState(""); 
  const [loadingLocation, setLoadingLocation] = useState(false);
  
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // --- Functions ---

  // 1. Get Current GPS Location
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

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = currentLocation.coords;
      
      // Auto-fill the input field
      setCoordinateInput(`${latitude}, ${longitude}`);
      
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to retrieve current location.");
    } finally {
      setLoadingLocation(false);
    }
  };

  // 2. Helper: Parse Coordinates from String
  const parseCoordinates = (input: string) => {
    if (!input.trim()) return null;
    
    const parts = input.split(",");
    if (parts.length !== 2) return null;

    const lat = parseFloat(parts[0].trim());
    const lng = parseFloat(parts[1].trim());

    if (isNaN(lat) || isNaN(lng)) return null;
    
    // Basic validation
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

    return { latitude: lat, longitude: lng };
  };

  // 3. Helper: Get Address from Coordinates (Reverse Geocoding)
  const getAddressFromCoords = async (latitude: number, longitude: number) => {
    try {
      const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (addresses && addresses.length > 0) {
        const addr = addresses[0];
        // Construct a readable address
        const parts = [addr.street, addr.district, addr.city, addr.region];
        return parts.filter(Boolean).join(", ");
      }
    } catch (e) {
      console.log("Reverse geocoding failed", e);
    }
    // Fallback if address not found
    return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  };

  // 4. Save Task
  const handleSave = async () => {
    // A. Validation
    if (!title.trim()) {
      Alert.alert("Validation", "Task title is required.");
      return;
    }
    if (!description.trim()) {
      Alert.alert("Validation", "Description is required.");
      return;
    }

    setSaving(true);

    try {
      // B. Prepare Location Data
      let finalLocation: TaskLocation | undefined = undefined;
      const parsedCoords = parseCoordinates(coordinateInput);

      if (parsedCoords) {
        // If we have valid coordinates, try to get the address name
        const addressName = await getAddressFromCoords(parsedCoords.latitude, parsedCoords.longitude);
        
        finalLocation = {
          latitude: parsedCoords.latitude,
          longitude: parsedCoords.longitude,
          address: addressName,
          name: addressName, 
        };
      } else if (coordinateInput.trim().length > 0) {
        // User typed something but it's invalid
        Alert.alert("Invalid Coordinates", "Format should be: Latitude, Longitude (e.g. -7.75, 110.36)");
        setSaving(false);
        return;
      }

      // C. Prepare Task Object
      const tasksRef = ref(db, "tasks/");
      
      const finalDueDate = new Date(dueDate);
      finalDueDate.setHours(dueTime.getHours());
      finalDueDate.setMinutes(dueTime.getMinutes());

      const newTask: any = {
        title: title.trim(),
        description: description.trim(),
        dueDate: finalDueDate.toISOString(),
        dueTime: dueTime.toTimeString().slice(0, 5),
        priority,
        status,
        categoryId: "default",
        userId: "user123", // Replace with actual auth ID
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // D. Conditional Properties (Prevent 'undefined')
      if (notes.trim()) {
        newTask.notes = notes.trim();
      }
      if (finalLocation) {
        newTask.location = finalLocation;
      }

      // E. Send to Firebase
      await push(tasksRef, newTask);

      Alert.alert("Success", "Task created successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Firebase Error:", error);
      Alert.alert("Error", "Failed to save task.");
    } finally {
      setSaving(false);
    }
  };

  // --- Helper: Colors ---
  const getPriorityColor = (p: string) => {
    switch (p) {
      case "high": return COLORS.danger;
      case "medium": return COLORS.warning;
      case "low": return COLORS.success;
      default: return COLORS.textGray;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      {/* --- HEADER --- */}
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Task</Text>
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
              placeholder="e.g. Weekly Meeting"
              placeholderTextColor={COLORS.textGray}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* DESCRIPTION */}
          <View style={styles.section}>
            <Text style={styles.label}>Description <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe the task details..."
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
                    <MaterialCommunityIcons name="calendar-month" size={20} color={COLORS.primary} />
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

          {/* DATE PICKERS MODAL */}
          {showDatePicker && (
            <DateTimePicker
              value={dueDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(event, date) => {
                setShowDatePicker(false);
                if (date) setDueDate(date);
              }}
              minimumDate={new Date()}
            />
          )}
          {showTimePicker && (
            <DateTimePicker
              value={dueTime}
              mode="time"
              is24Hour={true}
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(event, time) => {
                setShowTimePicker(false);
                if (time) setDueTime(time);
              }}
            />
          )}

          {/* PRIORITY */}
          <View style={styles.section}>
            <Text style={styles.label}>Priority</Text>
            <View style={styles.chipContainer}>
              {(["low", "medium", "high"] as const).map((p) => {
                 const isSelected = priority === p;
                 const color = getPriorityColor(p);
                 return (
                  <TouchableOpacity
                    key={p}
                    style={[
                        styles.chip, 
                        isSelected ? { backgroundColor: color, borderColor: color } : { borderColor: COLORS.border }
                    ]}
                    onPress={() => setPriority(p)}
                  >
                    <Text style={[styles.chipText, isSelected && { color: "#FFF" }]}>
                        {p.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                 );
              })}
            </View>
          </View>

          {/* LOCATION (MANUAL + GPS) */}
          <View style={styles.section}>
            <Text style={styles.label}>Location Coordinates</Text>
            <View style={styles.locationContainer}>
                {/* Input Text Field */}
                <View style={styles.locationInputWrapper}>
                    <Ionicons name="map-outline" size={18} color={COLORS.textGray} style={{ marginLeft: 10 }} />
                    <TextInput
                        style={styles.locationInput}
                        placeholder="-7.758, 110.362"
                        placeholderTextColor={COLORS.textGray}
                        value={coordinateInput}
                        onChangeText={setCoordinateInput}
                        keyboardType="numbers-and-punctuation"
                        autoCapitalize="none"
                    />
                </View>

                {/* GPS Button */}
                <TouchableOpacity 
                    style={styles.gpsButton} 
                    onPress={handleGetCurrentLocation}
                    disabled={loadingLocation}
                >
                    {loadingLocation ? (
                        <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                        <Ionicons name="locate" size={22} color="#FFF" />
                    )}
                </TouchableOpacity>
            </View>
            <Text style={styles.helperText}>
                Enter coordinates manually or tap the button to use GPS.
            </Text>
          </View>

          {/* NOTES */}
          <View style={styles.section}>
            <Text style={styles.label}>Additional Notes</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Any other details?"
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
            onPress={handleSave}
            disabled={saving}
        >
            {saving ? (
                <ActivityIndicator color="#FFF" />
            ) : (
                <>
                    <FontAwesome5 name="check" size={16} color="#FFF" />
                    <Text style={styles.saveButtonText}>Create Task</Text>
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
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textGray,
  },
  
  // --- Location Styles Optimized ---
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
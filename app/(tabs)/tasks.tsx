// app/(tabs)/tasks.tsx
import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  Platform,
  StatusBar,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { db } from "@/firebase/config";
import { ref, onValue, update } from "firebase/database";
import { Task } from "@/types/typetask";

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
  info: "#3B82F6",
};

export default function TasksScreen() {
  const router = useRouter();
  
  // Data State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filter & Search State
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // --- 1. Fetch Data ---
  useEffect(() => {
    const tasksRef = ref(db, "tasks/");
    const unsubscribe = onValue(tasksRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const tasksArray: Task[] = Object.keys(data).map((key) => ({
            id: key,
            ...data[key],
          }));
          setTasks(tasksArray);
        } else {
          setTasks([]);
        }
        setRefreshing(false);
      });

    return () => unsubscribe();
  }, []);

  // --- 2. Filter Logic (Optimized with useMemo) ---
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
        // A. Date Filter
        const taskDate = new Date(task.dueDate).toISOString().split("T")[0];
        if (taskDate !== selectedDate) return false;

        // B. Status Filter
        if (activeFilter !== "all" && task.status !== activeFilter) return false;

        // C. Search Filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            return (
                task.title.toLowerCase().includes(query) ||
                (task.description && task.description.toLowerCase().includes(query))
            );
        }
        return true;
    }).sort((a, b) => {
        // Sort: Priority (High > Medium > Low) then Time
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (pDiff !== 0) return pDiff;
        return (a.dueTime || "").localeCompare(b.dueTime || "");
    });
  }, [tasks, selectedDate, activeFilter, searchQuery]);

  // --- Functions ---
  const onRefresh = () => setRefreshing(true);

  const toggleTaskStatus = async (task: Task) => {
    // Logic: Pending -> In-Progress -> Completed -> Pending
    let newStatus: Task["status"] = "pending";
    if (task.status === "pending") newStatus = "in-progress";
    else if (task.status === "in-progress") newStatus = "completed";
    
    // Update Firebase
    try {
        await update(ref(db, `tasks/${task.id}`), {
            status: newStatus,
            updatedAt: new Date().toISOString(),
        });
    } catch (error) {
        console.error("Update failed", error);
    }
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case "high": return COLORS.danger;
      case "medium": return COLORS.warning;
      case "low": return COLORS.success;
      default: return COLORS.textGray;
    }
  };

  const getStatusColor = (s: string) => {
    switch (s) {
      case "completed": return COLORS.success;
      case "in-progress": return COLORS.info;
      default: return COLORS.warning;
    }
  };

  const generateDateStrip = () => {
    // Generate +/- 2 weeks from today to allow scrolling
    const dates = [];
    const today = new Date();
    for (let i = -14; i <= 14; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        dates.push(date);
    }
    return dates;
  };

  const dateStrip = useMemo(() => generateDateStrip(), []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.card} />

      {/* --- HEADER --- */}
      <View style={styles.header}>
        <View>
            <Text style={styles.headerTitle}>My Tasks</Text>
            <Text style={styles.headerSubtitle}>
                {filteredTasks.length} tasks for {new Date(selectedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>
        </View>
        <View style={styles.headerActions}>
             <TouchableOpacity 
                style={styles.iconBtn} 
                onPress={() => setFilterModalVisible(true)}
             >
                <Ionicons name="filter" size={20} color={COLORS.primary} />
             </TouchableOpacity>
             <TouchableOpacity 
                style={[styles.iconBtn, styles.addBtn]}
                onPress={() => router.push("/addtask")}
             >
                <Ionicons name="add" size={24} color="#FFF" />
             </TouchableOpacity>
        </View>
      </View>

      {/* --- HORIZONTAL CALENDAR STRIP --- */}
      <View style={styles.dateStripContainer}>
        <FlatList
            data={dateStrip}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.toISOString()}
            // Auto scroll to today (approximate index)
            initialScrollIndex={10} 
            getItemLayout={(data, index) => (
                {length: 60, offset: 60 * index, index}
            )}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            renderItem={({ item }) => {
                const dateStr = item.toISOString().split('T')[0];
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === new Date().toISOString().split('T')[0];

                return (
                    <TouchableOpacity
                        style={[
                            styles.dateItem, 
                            isSelected && styles.dateItemSelected,
                            isToday && !isSelected && styles.dateItemToday
                        ]}
                        onPress={() => setSelectedDate(dateStr)}
                    >
                        <Text style={[styles.dateDay, isSelected && styles.dateTextSelected]}>
                            {item.toLocaleDateString('en-US', { weekday: 'short' })}
                        </Text>
                        <Text style={[styles.dateNum, isSelected && styles.dateTextSelected]}>
                            {item.getDate()}
                        </Text>
                        {/* Dot Indicator if tasks exist */}
                        {tasks.some(t => t.dueDate.startsWith(dateStr)) && (
                             <View style={[styles.dateDot, isSelected ? { backgroundColor: '#FFF' } : { backgroundColor: COLORS.primary }]} />
                        )}
                    </TouchableOpacity>
                );
            }}
        />
      </View>

      {/* --- SEARCH BAR --- */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color={COLORS.textGray} />
            <TextInput
                style={styles.searchInput}
                placeholder="Search your tasks..."
                placeholderTextColor={COLORS.textGray}
                value={searchQuery}
                onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons name="close-circle" size={18} color={COLORS.textGray} />
                </TouchableOpacity>
            )}
        </View>
      </View>

      {/* --- TASKS LIST --- */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
      >
        {filteredTasks.length > 0 ? (
            filteredTasks.map((task) => (
                <TouchableOpacity 
                    key={task.id} 
                    style={styles.taskCard}
                    activeOpacity={0.9}
                    onPress={() => router.push({ pathname: "/detailtask", params: { id: task.id } })}
                >
                    {/* Left Border Priority Color */}
                    <View style={[styles.cardLeftBorder, { backgroundColor: getPriorityColor(task.priority) }]} />
                    
                    <View style={styles.cardBody}>
                        <View style={styles.cardHeader}>
                            <TouchableOpacity 
                                onPress={() => toggleTaskStatus(task)}
                                style={[
                                    styles.checkbox, 
                                    task.status === 'completed' && { backgroundColor: COLORS.success, borderColor: COLORS.success }
                                ]}
                            >
                                {task.status === 'completed' && <Ionicons name="checkmark" size={14} color="#FFF" />}
                            </TouchableOpacity>

                            <View style={{ flex: 1 }}>
                                <Text 
                                    style={[
                                        styles.taskTitle, 
                                        task.status === 'completed' && styles.textStrikethrough
                                    ]} 
                                    numberOfLines={1}
                                >
                                    {task.title}
                                </Text>
                                <Text style={styles.taskTime}>
                                    {task.dueTime || "All Day"} • {task.priority.toUpperCase()}
                                </Text>
                            </View>

                            {/* Status Badge */}
                            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(task.status) + '20' }]}>
                                <Text style={[styles.statusText, { color: getStatusColor(task.status) }]}>
                                    {task.status === 'in-progress' ? 'In Progress' : task.status}
                                </Text>
                            </View>
                        </View>

                        {/* Optional Info: Location or Desc */}
                        {(task.location || task.description) && (
                            <View style={styles.cardFooter}>
                                {task.location && (
                                    <View style={styles.metaRow}>
                                        <Ionicons name="location-outline" size={14} color={COLORS.textGray} />
                                        <Text style={styles.metaText} numberOfLines={1}>
                                            {task.location.name || "Location"}
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
            ))
        ) : (
            <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="clipboard-text-off-outline" size={64} color="#E5E7EB" />
                <Text style={styles.emptyTitle}>No tasks found</Text>
                <Text style={styles.emptySub}>
                    {searchQuery ? "Try searching for something else." : "Enjoy your free day!"}
                </Text>
            </View>
        )}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* --- FILTER MODAL --- */}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setFilterModalVisible(false)}
        >
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Filter Tasks</Text>
                    <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                        <Ionicons name="close" size={24} color={COLORS.textGray} />
                    </TouchableOpacity>
                </View>

                <View style={styles.filterOptions}>
                    {["all", "pending", "in-progress", "completed"].map(status => (
                        <TouchableOpacity 
                            key={status}
                            style={[
                                styles.filterItem,
                                activeFilter === status && styles.filterItemActive
                            ]}
                            onPress={() => {
                                setActiveFilter(status);
                                setFilterModalVisible(false);
                            }}
                        >
                            <Text style={[
                                styles.filterText,
                                activeFilter === status && { color: '#FFF' }
                            ]}>
                                {status === 'in-progress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}
                            </Text>
                            {activeFilter === status && <Ionicons name="checkmark" size={18} color="#FFF" />}
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  // --- HEADER ---
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textGray,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },

  // --- DATE STRIP ---
  dateStripContainer: {
    paddingVertical: 15,
    backgroundColor: COLORS.background,
  },
  dateItem: {
    width: 50,
    height: 70,
    borderRadius: 25, // Pill shape
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dateItemToday: {
    borderColor: COLORS.primary,
    borderWidth: 1,
  },
  dateItemSelected: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  dateDay: {
    fontSize: 12,
    color: COLORS.textGray,
    marginBottom: 4,
    fontWeight: '500',
  },
  dateNum: {
    fontSize: 18,
    color: COLORS.textDark,
    fontWeight: '700',
  },
  dateTextSelected: {
    color: '#FFF',
  },
  dateDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 6,
  },

  // --- SEARCH ---
  searchWrapper: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: COLORS.textDark,
  },

  // --- TASK LIST ---
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  taskCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    // Soft Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardLeftBorder: {
    width: 5,
    height: '100%',
  },
  cardBody: {
    flex: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  textStrikethrough: {
    textDecorationLine: 'line-through',
    color: COLORS.textGray,
  },
  taskTime: {
    fontSize: 12,
    color: COLORS.textGray,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cardFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textGray,
  },

  // --- EMPTY STATE ---
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textDark,
    marginTop: 16,
  },
  emptySub: {
    fontSize: 14,
    color: COLORS.textGray,
    marginTop: 6,
  },

  // --- MODAL ---
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textDark,
  },
  filterOptions: {
    gap: 10,
  },
  filterItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
  },
  filterItemActive: {
    backgroundColor: COLORS.primary,
  },
  filterText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textDark,
  },
});
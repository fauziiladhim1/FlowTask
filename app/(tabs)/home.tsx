// app/(tabs)/home.tsx
import React, { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Image,
  StatusBar,
  FlatList,
  RefreshControl,
  Modal,
  Platform,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialIcons, Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { db } from "@/firebase/config";
import { ref, onValue } from "firebase/database";
import { Task } from "@/types/typetask";

// Definisi Interface User
interface UserProfile {
  name: string;
  email: string;
  avatar: string;
}

// --- Constants & Theme ---
const COLORS = {
  primary: "#4F46E5", // Indigo
  secondary: "#818CF8",
  background: "#F3F4F6", // Cool Gray
  cardBg: "#FFFFFF",
  textDark: "#111827",
  textGray: "#6B7280",
  textLight: "#9CA3AF",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",
};

// --- Helpers ---
const formatDateKey = (date: Date | string) => {
  const d = new Date(date);
  return d.toISOString().split("T")[0];
};

const isSameDay = (date1: Date | string, date2: Date | string) => {
  return formatDateKey(date1) === formatDateKey(date2);
};

export default function HomeScreen() {
  const router = useRouter();

  // --- State User Profile ---
  const [user, setUser] = useState<UserProfile>({
    name: "Fauzil Adhim",
    email: "fauziladhim@gmail.com",
    avatar: "https://ui-avatars.com/api/?name=Fauzil+Adhim&background=6366F1&color=fff&size=256&bold=true", 
  });

  // --- State Tasks ---
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [displayedTasks, setDisplayedTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // Modal & Stats
  const [notifVisible, setNotifVisible] = useState(false);
  const [reminders, setReminders] = useState<Task[]>([]);
  const [stats, setStats] = useState({ total: 0, completed: 0, percentage: 0 });

  // --- Data Fetching ---
  useEffect(() => {
    const tasksRef = ref(db, "tasks/");
    const unsubscribe = onValue(tasksRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const tasksArray: Task[] = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        setAllTasks(tasksArray);
        calculateStats(tasksArray);

        // Notifikasi Logic
        const todayKey = formatDateKey(new Date());
        const urgentTasks = tasksArray.filter((t) => {
          const taskDateKey = formatDateKey(t.dueDate);
          return (
            (taskDateKey === todayKey || taskDateKey < todayKey) &&
            t.status !== "completed"
          );
        });
        setReminders(urgentTasks);
      } else {
        setAllTasks([]);
        setStats({ total: 0, completed: 0, percentage: 0 });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // --- Filter Logic ---
  useEffect(() => {
    const filtered = allTasks.filter((task) =>
      isSameDay(task.dueDate, selectedDate)
    );
    // Sort: Belum selesai dulu, lalu berdasarkan waktu
    filtered.sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
    setDisplayedTasks(filtered);
  }, [selectedDate, allTasks]);

  const calculateStats = (data: Task[]) => {
    const total = data.length;
    const completed = data.filter((t) => t.status === "completed").length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    setStats({ total, completed, percentage });
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Simulate refresh
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  // --- UI Helpers ---
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case "completed":
        return { label: "Done", color: COLORS.success, bg: "#D1FAE5" };
      case "in-progress":
        return { label: "In Progress", color: COLORS.info, bg: "#DBEAFE" };
      case "pending":
        return { label: "Pending", color: COLORS.warning, bg: "#FEF3C7" };
      default:
        return { label: "Unknown", color: COLORS.textLight, bg: "#F3F4F6" };
    }
  };

  // --- Sub-Components ---

  const HeaderComponent = () => (
    <View style={styles.headerContainer}>
      <View style={styles.headerProfile}>
        <Image
          source={{ uri: user.avatar }}
          style={styles.avatar}
        />
        <View>
          <Text style={styles.greetingText}>{getGreeting()} 👋</Text>
          <Text style={styles.usernameText}>{user.name}</Text>
        </View>
      </View>
      
      <TouchableOpacity
        style={styles.notificationBtn}
        onPress={() => setNotifVisible(true)}
      >
        <Ionicons name="notifications-outline" size={22} color={COLORS.textDark} />
        {reminders.length > 0 && <View style={styles.badgeDot} />}
      </TouchableOpacity>
    </View>
  );

  const HeroSection = () => (
    <View style={styles.heroContainer}>
      <LinearGradient
        colors={[COLORS.primary, "#6366F1"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.8 }}
        style={styles.heroCard}
      >
        <View style={styles.heroPatternCircle1} />
        <View style={styles.heroPatternCircle2} />
        
        <View style={styles.heroContent}>
            <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.heroLabel}>Weekly Summary</Text>
                <Text style={styles.heroTitle}>Your Productivity</Text>
                <Text style={styles.heroDesc}>
                    {stats.percentage}% of tasks completed. Great job!
                </Text>
                
                <TouchableOpacity 
                    style={styles.heroBtn}
                    onPress={() => router.push("/(tabs)/tasks")}
                >
                    <Text style={styles.heroBtnText}>View Analytics</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.progressRingContainer}>
                <View style={styles.progressRingBg} />
                <View style={[styles.progressRingFg, { height: `${stats.percentage}%` }]} />
                <View style={styles.progressInner}>
                    <Text style={styles.progressNumber}>{stats.completed}</Text>
                    <Text style={styles.progressLabel}>Done</Text>
                </View>
            </View>
        </View>
      </LinearGradient>
    </View>
  );

  const DateStrip = () => {
    const dates = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return d;
    });

    return (
      <View style={styles.calendarContainer}>
        <Text style={styles.sectionHeader}>Schedule</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={dates}
          keyExtractor={(item) => item.toISOString()}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 15 }}
          renderItem={({ item }) => {
            const isSelected = isSameDay(item, selectedDate);
            return (
              <TouchableOpacity
                style={[
                  styles.dateItem,
                  isSelected && styles.dateItemSelected,
                ]}
                onPress={() => setSelectedDate(item)}
              >
                <Text style={[styles.dateDay, isSelected && styles.dateTextSelected]}>
                  {item.toLocaleDateString("en-US", { weekday: "short" })}
                </Text>
                <Text style={[styles.dateNum, isSelected && styles.dateTextSelected]}>
                  {item.getDate()}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    );
  };

  const renderTaskItem = ({ item }: { item: Task }) => {
    const statusInfo = getStatusInfo(item.status);
    
    return (
      <TouchableOpacity
        style={styles.taskCard}
        activeOpacity={0.9}
        onPress={() => router.push({ pathname: "/detailtask", params: { id: item.id } })}
      >
        <View style={styles.taskHeader}>
            <View style={[styles.statusChip, { backgroundColor: statusInfo.bg }]}>
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                    {statusInfo.label}
                </Text>
            </View>
            {item.dueTime && (
                <View style={styles.timeTag}>
                    <Feather name="clock" size={12} color={COLORS.textGray} />
                    <Text style={styles.timeText}>{item.dueTime}</Text>
                </View>
            )}
        </View>

        <Text style={styles.taskTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.taskDesc} numberOfLines={1}>{item.description || "No additional details"}</Text>

        <View style={styles.taskFooter}>
            {/* Bagian Participant Dihapus karena task personal */}
            
            <View style={styles.arrowBtn}>
                 <Feather name="arrow-up-right" size={20} color={COLORS.primary} />
            </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      
      <FlatList
        data={displayedTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderTaskItem}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
        }
        ListHeaderComponent={
          <>
            <HeaderComponent />
            <HeroSection />
            <DateStrip />
            <View style={styles.listHeaderRow}>
              <Text style={styles.sectionHeader}>
                {isSameDay(selectedDate, new Date()) ? "Today's Tasks" : "Upcoming Tasks"}
              </Text>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{displayedTasks.length}</Text>
              </View>
            </View>
          </>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="calendar-outline" size={32} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>No tasks found</Text>
              <Text style={styles.emptySub}>Looks like you have a free day!</Text>
            </View>
          ) : (
            <View style={{ padding: 40, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textGray }}>Loading tasks...</Text>
            </View>
          )
        }
      />

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.8}
        onPress={() => router.push("/addtask")}
      >
        <LinearGradient
            colors={[COLORS.primary, COLORS.secondary]}
            style={styles.fabGradient}
        >
            <Ionicons name="add" size={30} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      {/* Notification Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={notifVisible}
        onRequestClose={() => setNotifVisible(false)}
      >
        <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => setNotifVisible(false)}
        >
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
                <View style={styles.modalDragHandle} />
                <Text style={styles.modalTitle}>Notifications</Text>
                
                {reminders.length > 0 ? (
                    <FlatList
                        data={reminders}
                        keyExtractor={item => item.id}
                        style={{ maxHeight: 300 }}
                        renderItem={({ item }) => (
                            <TouchableOpacity style={styles.notifItem} onPress={() => {
                                setNotifVisible(false);
                                router.push({ pathname: "/detailtask", params: { id: item.id } });
                            }}>
                                <View style={[styles.notifIcon, { backgroundColor: '#FEE2E2' }]}>
                                    <MaterialIcons name="priority-high" size={20} color={COLORS.danger} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.notifItemTitle}>{item.title}</Text>
                                    <Text style={styles.notifItemSub}>Due {formatDateKey(item.dueDate) === formatDateKey(new Date()) ? 'Today' : 'Overdue'}</Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    />
                ) : (
                    <View style={styles.emptyNotifBox}>
                        <Ionicons name="notifications-off-outline" size={40} color={COLORS.textLight} />
                        <Text style={styles.emptyNotifText}>No new reminders</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContainer: {
    paddingBottom: 100,
  },

  // --- Header ---
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 50 : 60,
    marginBottom: 20,
  },
  headerProfile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  greetingText: {
    fontSize: 14,
    color: COLORS.textGray,
    fontWeight: "500",
  },
  usernameText: {
    fontSize: 18,
    color: COLORS.textDark,
    fontWeight: "700",
  },
  notificationBtn: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.cardBg,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  badgeDot: {
    position: "absolute",
    top: 10,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
    borderWidth: 1.5,
    borderColor: COLORS.cardBg,
  },

  // --- Hero Section ---
  heroContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  heroCard: {
    borderRadius: 24,
    padding: 24,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  heroPatternCircle1: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroPatternCircle2: {
    position: 'absolute',
    bottom: -40,
    left: -20,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    zIndex: 1,
  },
  heroLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  heroDesc: {
    fontSize: 13,
    color: "rgba(255,255,255,0.9)",
    marginBottom: 16,
    lineHeight: 20,
  },
  heroBtn: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  heroBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  progressRingContainer: {
    width: 70,
    height: 70,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  progressRingBg: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 6,
    borderColor: "rgba(255,255,255,0.2)",
  },
  progressRingFg: {
    position: "absolute",
    bottom: 0,
    width: 70,
    borderRadius: 35,
  },
  progressInner: {
    alignItems: "center",
  },
  progressNumber: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  progressLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.8)",
  },

  // --- Calendar ---
  calendarContainer: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  dateItem: {
    width: 55,
    height: 75,
    borderRadius: 20,
    backgroundColor: COLORS.cardBg,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  dateItemSelected: {
    backgroundColor: COLORS.textDark,
    borderColor: COLORS.textDark,
    shadowColor: COLORS.textDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  dateDay: {
    fontSize: 12,
    color: COLORS.textLight,
    marginBottom: 4,
    fontWeight: "600",
  },
  dateNum: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.textDark,
  },
  dateTextSelected: {
    color: "#fff",
  },

  // --- Task List ---
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 20,
    marginBottom: 10,
  },
  countBadge: {
    backgroundColor: COLORS.textDark,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  
  // Task Card
  taskCard: {
    backgroundColor: COLORS.cardBg,
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: 'uppercase',
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textGray,
    fontWeight: '500',
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 6,
  },
  taskDesc: {
    fontSize: 13,
    color: COLORS.textGray,
    marginBottom: 16,
  },
  taskFooter: {
    flexDirection: 'row',
    // Mengubah justify menjadi flex-end agar panah tetap di kanan
    justifyContent: 'flex-end', 
    alignItems: 'center',
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // --- Empty State ---
  emptyContainer: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textGray,
    marginTop: 4,
  },

  // --- FAB ---
  fab: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
  fabGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },

  // --- Modal ---
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: 40,
    minHeight: 300,
  },
  modalDragHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: 20,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 16,
  },
  notifIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  notifItemSub: {
    fontSize: 12,
    color: COLORS.textGray,
    marginTop: 2,
  },
  emptyNotifBox: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyNotifText: {
    marginTop: 10,
    color: COLORS.textLight,
    fontWeight: '500',
  }
});
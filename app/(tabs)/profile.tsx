// app/(tabs)/profile.tsx
import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  Switch,
  Linking,
  Pressable,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { db } from "@/firebase/config";
import { ref, onValue } from "firebase/database";
import { Task } from "@/types/typetask";

// --- Constants ---
const COLORS = {
  primary: "#6366F1", // Indigo-500
  secondary: "#818CF8",
  background: "#F8FAFC", // Slate-50
  card: "#FFFFFF",
  textDark: "#1E293B", // Slate-800
  textGray: "#64748B", // Slate-500
  border: "#E2E8F0",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
};

interface WeeklyStats {
  mon: number; tue: number; wed: number; thu: number; fri: number; sat: number; sun: number;
}

interface UserProfile {
  name: string;
  email: string;
  avatar: string;
}

export default function ProfileScreen() {
  const router = useRouter();

  // --- State ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [user, setUser] = useState<UserProfile>({
    name: "Fauzil Adhim",
    email: "fauziladhim@gmail.com",
    avatar: "https://ui-avatars.com/api/?name=Fauzil+Adhim&background=6366F1&color=fff&size=256&bold=true", 
  });

  const [modalVisible, setModalVisible] = useState({
    editProfile: false,
    notifications: false,
    settings: false,
    help: false,
  });

  const [tempUser, setTempUser] = useState<UserProfile>(user);
  
  const [settings, setSettings] = useState({
    darkMode: false,
    pushNotif: true,
  });

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats>({
    mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0,
  });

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
        setTasks(tasksArray);
        calculateWeeklyStats(tasksArray);
      } else {
        setTasks([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // --- Logic Helpers ---
  const handleDarkModeToggle = (value: boolean) => {
    if (value) {
      Alert.alert("Coming Soon", "Fitur Dark Mode akan segera tersedia di pembaruan berikutnya! 🌙");
      return; 
    }
    setSettings({ ...settings, darkMode: value });
  };

  const calculateWeeklyStats = (tasksArray: Task[]) => {
    const stats: WeeklyStats = { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 };
    const today = new Date();
    const day = today.getDay(); 
    const diff = today.getDate() - day + (day === 0 ? -6 : 1); 
    const startOfWeek = new Date(today.setDate(diff));
    startOfWeek.setHours(0,0,0,0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

    tasksArray.forEach((task) => {
      const taskDate = new Date(task.dueDate);
      if (taskDate >= startOfWeek && taskDate <= endOfWeek && task.status === "completed") {
        const dayName = dayMap[taskDate.getDay()];
        stats[dayName as keyof WeeklyStats]++;
      }
    });
    setWeeklyStats(stats);
  };

  const getTaskStats = () => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const pending = tasks.filter((t) => t.status !== "completed").length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, completionRate };
  };

  const stats = getTaskStats();
  const maxWeeklyValue = Math.max(...Object.values(weeklyStats), 5);

  const handleSaveProfile = () => {
    const newAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(tempUser.name)}&background=6366F1&color=fff&size=256&bold=true`;
    setUser({ ...tempUser, avatar: newAvatar });
    setModalVisible({ ...modalVisible, editProfile: false });
    Alert.alert("Success", "Profil berhasil diperbarui!");
  };

  const handleContactSupport = () => {
    const phoneNumber = "628985580408";
    const message = `Halo Muhammad Fauzil Adhim Sulistyo, saya butuh bantuan mengenai aplikasi Task Manager.`;
    const url = `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;
    Linking.canOpenURL(url).then((supported) => {
        if (!supported) Alert.alert("Error", "WhatsApp tidak terinstall");
        else return Linking.openURL(url);
    });
  };

  // --- Modals ---
  const EditProfileModal = () => (
    <Modal animationType="slide" transparent={true} visible={modalVisible.editProfile} onRequestClose={() => setModalVisible({...modalVisible, editProfile: false})}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profil</Text>
            <TouchableOpacity onPress={() => setModalVisible({...modalVisible, editProfile: false})}>
              <Ionicons name="close" size={24} color={COLORS.textDark} />
            </TouchableOpacity>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nama Lengkap</Text>
            <TextInput style={styles.input} value={tempUser.name} onChangeText={(text) => setTempUser({...tempUser, name: text})} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput style={styles.input} value={tempUser.email} keyboardType="email-address" onChangeText={(text) => setTempUser({...tempUser, email: text})} />
          </View>
          <TouchableOpacity style={styles.saveButton} onPress={handleSaveProfile}>
            <Text style={styles.saveButtonText}>Simpan Perubahan</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const HelpModal = () => (
    <Modal animationType="slide" transparent={true} visible={modalVisible.help} onRequestClose={() => setModalVisible({...modalVisible, help: false})}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
           <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Bantuan & Dukungan</Text>
            <TouchableOpacity onPress={() => setModalVisible({...modalVisible, help: false})}>
              <Ionicons name="close" size={24} color={COLORS.textDark} />
            </TouchableOpacity>
          </View>
          <View style={styles.helpContainer}>
            <View style={styles.helpIconBg}>
                 <MaterialCommunityIcons name="face-agent" size={40} color={COLORS.primary} />
            </View>
            <Text style={styles.helpText}>Butuh Bantuan?</Text>
            <Text style={styles.helpSubText}>Hubungi tim support kami langsung via WhatsApp.</Text>
            <View style={styles.contactCard}>
                <Text style={styles.contactLabel}>Agen Support</Text>
                <Text style={styles.contactName}>Muhammad Fauzil Adhim Sulistyo</Text>
                <TouchableOpacity style={styles.whatsappButton} onPress={handleContactSupport}>
                    <FontAwesome5 name="whatsapp" size={18} color="#fff" />
                    <Text style={styles.whatsappButtonText}>Chat WhatsApp</Text>
                </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );

  const SettingsModal = () => (
    <Modal animationType="slide" transparent={true} visible={modalVisible.settings} onRequestClose={() => setModalVisible({...modalVisible, settings: false})}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
           <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Pengaturan</Text>
            <TouchableOpacity onPress={() => setModalVisible({...modalVisible, settings: false})}>
              <Ionicons name="close" size={24} color={COLORS.textDark} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.settingRow}>
            <View style={{flexDirection:'row', alignItems:'center'}}>
                <View style={[styles.iconBoxSmall, { backgroundColor: '#F1F5F9' }]}>
                    <Ionicons name="moon" size={18} color={COLORS.textGray} />
                </View>
                <Text style={styles.settingText}>Dark Mode</Text>
            </View>
            <Switch 
                value={settings.darkMode} 
                onValueChange={handleDarkModeToggle} // Logic alert disini
                trackColor={{ false: "#E2E8F0", true: COLORS.primary }}
            />
          </View>

          <View style={styles.settingRow}>
             <View style={{flexDirection:'row', alignItems:'center'}}>
                <View style={[styles.iconBoxSmall, { backgroundColor: '#F1F5F9' }]}>
                    <Ionicons name="notifications" size={18} color={COLORS.textGray} />
                </View>
                <Text style={styles.settingText}>Push Notifications</Text>
            </View>
            <Switch 
                value={settings.pushNotif} 
                onValueChange={() => setSettings({...settings, pushNotif: !settings.pushNotif})}
                trackColor={{ false: "#E2E8F0", true: COLORS.primary }}
            />
          </View>

          <TouchableOpacity style={styles.signOutBtn} onPress={() => Alert.alert("Logout", "Anda yakin ingin keluar?")}>
              <Text style={styles.signOutBtnText}>Keluar Akun</Text>
          </TouchableOpacity>
          <Text style={styles.versionText}>Versi 2.0.1 (Build 2024)</Text>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* HEADER PROFILE */}
        <View style={styles.header}>
            <View style={styles.topRow}>
                <Text style={styles.screenTitle}>Profil Saya</Text>
                <TouchableOpacity style={styles.iconBtn} onPress={() => setModalVisible({...modalVisible, settings: true})}>
                    <Ionicons name="settings-outline" size={22} color={COLORS.textDark} />
                </TouchableOpacity>
            </View>
            
            {/* Profile Card Clean - No Pro Badge */}
            <View style={styles.profileCard}>
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
                <View style={styles.profileInfo}>
                    <Text style={styles.userName}>{user.name}</Text>
                    <Text style={styles.userEmail}>{user.email}</Text>
                    {/* HAPUS BADGE PRO */}
                </View>
                <TouchableOpacity 
                    style={styles.editBtn} 
                    onPress={() => { setTempUser(user); setModalVisible({...modalVisible, editProfile: true}); }}
                >
                    <FontAwesome5 name="pen" size={12} color="#FFF" />
                </TouchableOpacity>
            </View>
        </View>

        {/* OVERVIEW STATS */}
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ringkasan Aktivitas</Text>
            <View style={styles.statsRow}>
                <View style={styles.statItem}>
                    <View style={[styles.statIcon, { backgroundColor: '#EEF2FF' }]}>
                        <MaterialCommunityIcons name="lightning-bolt" size={24} color={COLORS.primary} />
                    </View>
                    <Text style={styles.statValue}>{stats.total}</Text>
                    <Text style={styles.statLabel}>Total Tugas</Text>
                </View>

                <View style={styles.statItem}>
                    <View style={[styles.statIcon, { backgroundColor: '#ECFDF5' }]}>
                        <MaterialCommunityIcons name="check-circle" size={24} color={COLORS.success} />
                    </View>
                    <Text style={styles.statValue}>{stats.completionRate}%</Text>
                    <Text style={styles.statLabel}>Selesai</Text>
                </View>

                <View style={styles.statItem}>
                    <View style={[styles.statIcon, { backgroundColor: '#FFFBEB' }]}>
                        <MaterialCommunityIcons name="clock" size={24} color={COLORS.warning} />
                    </View>
                    <Text style={styles.statValue}>{stats.pending}</Text>
                    <Text style={styles.statLabel}>Tertunda</Text>
                </View>
            </View>
        </View>

        {/* WEEKLY CHART */}
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Produktivitas Mingguan</Text>
            <View style={styles.chartCard}>
                <View style={styles.chartHeader}>
                    <Text style={styles.chartSub}>Tugas diselesaikan</Text>
                    <View style={styles.chartTag}>
                        <Text style={styles.chartTagText}>Minggu Ini</Text>
                    </View>
                </View>

                <View style={styles.barContainer}>
                    {Object.entries(weeklyStats).map(([day, count]) => {
                        const isSelected = selectedDay === day;
                        const heightPct = Math.max((count / maxWeeklyValue) * 100, 15);
                        return (
                            <Pressable 
                                key={day} 
                                style={styles.barWrapper}
                                onPress={() => setSelectedDay(isSelected ? null : day)}
                            >
                                {isSelected && (
                                    <View style={styles.tooltip}>
                                        <Text style={styles.tooltipText}>{count}</Text>
                                    </View>
                                )}
                                <View style={[
                                    styles.bar, 
                                    { height: `${heightPct}%`, backgroundColor: isSelected ? COLORS.primary : '#E2E8F0' }
                                ]} />
                                <Text style={[styles.dayText, isSelected && { color: COLORS.primary, fontWeight: '700'}]}>
                                    {day.charAt(0).toUpperCase()}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </View>

        {/* GENERAL MENU */}
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Umum</Text>
            <View style={styles.menuCard}>
                <TouchableOpacity style={styles.menuRow} onPress={() => router.push("/addtask")}>
                    <View style={[styles.menuIcon, { backgroundColor: '#EEF2FF' }]}>
                         <FontAwesome5 name="plus" size={14} color={COLORS.primary} />
                    </View>
                    <Text style={styles.menuLabel}>Tambah Tugas Baru</Text>
                    <FontAwesome5 name="chevron-right" size={12} color="#CBD5E1" />
                </TouchableOpacity>

                <View style={styles.menuDivider} />

                <TouchableOpacity style={styles.menuRow} onPress={() => setModalVisible({...modalVisible, settings: true})}>
                    <View style={[styles.menuIcon, { backgroundColor: '#F1F5F9' }]}>
                         <FontAwesome5 name="cog" size={14} color={COLORS.textGray} />
                    </View>
                    <Text style={styles.menuLabel}>Pengaturan</Text>
                    <FontAwesome5 name="chevron-right" size={12} color="#CBD5E1" />
                </TouchableOpacity>

                <View style={styles.menuDivider} />

                <TouchableOpacity style={styles.menuRow} onPress={() => setModalVisible({...modalVisible, help: true})}>
                    <View style={[styles.menuIcon, { backgroundColor: '#ECFDF5' }]}>
                         <FontAwesome5 name="headset" size={14} color={COLORS.success} />
                    </View>
                    <Text style={styles.menuLabel}>Bantuan & Dukungan</Text>
                    <FontAwesome5 name="chevron-right" size={12} color="#CBD5E1" />
                </TouchableOpacity>
            </View>
        </View>

      </ScrollView>

      {/* MODALS */}
      <EditProfileModal />
      <SettingsModal />
      <HelpModal />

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
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 10,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F8FAFC',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EEF2FF',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center'
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textDark,
    marginBottom: 2
  },
  userEmail: {
    fontSize: 13,
    color: COLORS.textGray,
  },
  editBtn: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },

  // --- SECTIONS ---
  section: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 12,
    letterSpacing: 0.3
  },

  // --- STATS GRID ---
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '31%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textGray,
    fontWeight: '600',
    marginTop: 4,
  },

  // --- CHART ---
  chartCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    alignItems: 'center'
  },
  chartSub: {
    fontSize: 14,
    color: COLORS.textGray,
    fontWeight: '500'
  },
  chartTag: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chartTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
  },
  barContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: 10,
    borderRadius: 5,
    marginBottom: 8,
  },
  dayText: {
    fontSize: 11,
    color: COLORS.textGray,
    fontWeight: '600',
  },
  tooltip: {
    position: 'absolute',
    top: -30,
    backgroundColor: COLORS.textDark,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tooltipText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },

  // --- MENU ---
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginLeft: 60,
    marginRight: 16
  },

  // --- MODALS ---
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textDark,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textGray,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: COLORS.textDark,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  // Help Modal
  helpContainer: {
    alignItems: 'center',
  },
  helpIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  helpText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textDark,
  },
  helpSubText: {
    fontSize: 14,
    color: COLORS.textGray,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20
  },
  contactCard: {
    backgroundColor: '#F0FDF4',
    width: '100%',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  contactLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#166534',
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#14532D',
    marginBottom: 16,
    textAlign: 'center',
  },
  whatsappButton: {
    flexDirection: 'row',
    backgroundColor: '#25D366',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 30,
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    shadowColor: "#25D366",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  whatsappButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  // Settings Modal
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBoxSmall: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  settingText: {
    fontSize: 15,
    color: COLORS.textDark,
    fontWeight: '600',
  },
  signOutBtn: {
    marginTop: 24,
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  signOutBtnText: {
    color: COLORS.danger,
    fontWeight: 'bold',
    fontSize: 15,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textGray,
    marginTop: 16,
  },
});
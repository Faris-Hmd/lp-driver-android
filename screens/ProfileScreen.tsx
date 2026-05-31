import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useAlert } from "../components/CustomAlert";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { Driver } from "../types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import {
  User,
  Phone,
  Mail,
  Truck,
  DollarSign,
  TrendingUp,
  Package,
  LogOut,
} from "lucide-react-native";
import { GoogleSignin } from "@react-native-google-signin/google-signin";

interface ProfileScreenProps {
  driver: Driver;
  onLogout: () => void;
  theme: any;
  isDarkMode: boolean;
}

export default function ProfileScreen({ driver, onLogout, theme, isDarkMode }: ProfileScreenProps) {
  const [stats, setStats] = useState({ totalOrders: 0, totalEarnings: 0 });
  const [loading, setLoading] = useState(true);
  const { showAlert } = useAlert();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const ordersRef = collection(db, "orders");
        const q = query(
          ordersRef,
          where("driverId", "==", driver.id),
          where("status", "==", "Delivered")
        );
        const querySnapshot = await getDocs(q);

        let earnings = 0;
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          earnings += Number(data.totalAmount) || 0;
        });

        setStats({
          totalOrders: querySnapshot.size,
          totalEarnings: earnings,
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [driver.id]);

  const handleLogoutPress = () => {
    showAlert({
      title: "تسجيل الخروج",
      message: "هل أنت متأكد من رغبتك في تسجيل الخروج؟",
      type: "confirm",
      buttons: [
        { text: "إلغاء", style: "cancel" },
        {
          text: "تسجيل الخروج",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem("driver_session");
              const hasPrevious = GoogleSignin.hasPreviousSignIn();
              if (hasPrevious) {
                await GoogleSignin.signOut();
              }
            } catch (err) {
              console.error("Error during Google SignOut: ", err);
            }
            onLogout();
          },
        },
      ],
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Driver Profile Summary Card */}
        <View style={[styles.profileSummaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.avatarContainer}>
            <LinearGradient colors={["#fa6363", "#b91c1c"]} style={styles.avatar}>
              <User size={32} color="#ffffff" />
            </LinearGradient>
          </View>
          <Text style={[styles.driverName, { color: theme.text }]}>{driver.name}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>
              {driver.status === "Active" ? "نشط حالياً" : "غير نشط"}
            </Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <TrendingUp size={20} color="#10b981" />
            {loading ? (
              <ActivityIndicator size="small" color="#10b981" style={styles.statSpinner} />
            ) : (
              <Text style={[styles.statValue, { color: theme.text }]}>{stats.totalEarnings} ج.س</Text>
            )}
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>إجمالي الإيرادات</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Package size={20} color="#fa6363" />
            {loading ? (
              <ActivityIndicator size="small" color="#fa6363" style={styles.statSpinner} />
            ) : (
              <Text style={[styles.statValue, { color: theme.text }]}>{stats.totalOrders}</Text>
            )}
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>الطلبات الموصلة</Text>
          </View>
        </View>

        {/* Driver Details List */}
        <View style={[styles.detailsCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>بيانات السائق</Text>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.detailItem}>
            <Mail size={16} color={theme.textMuted} style={styles.detailIcon} />
            <View style={styles.detailTexts}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>البريد الإلكتروني</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>{driver.email}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Phone size={16} color={theme.textMuted} style={styles.detailIcon} />
            <View style={styles.detailTexts}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>الهاتف</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>{driver.phone}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Truck size={16} color={theme.textMuted} style={styles.detailIcon} />
            <View style={styles.detailTexts}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>المركبة</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>{driver.vehicle}</Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogoutPress} activeOpacity={0.8}>
          <LogOut size={16} color="#f87171" style={styles.logoutIcon} />
          <Text style={styles.logoutText}>تسجيل الخروج من الحساب</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  profileSummaryCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 24,
    alignItems: "center",
    marginBottom: 20,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  driverName: {
    fontSize: 16,
    fontFamily: "Cairo-Black",
    marginBottom: 8,
  },
  statusBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    color: "#10b981",
    fontSize: 10,
    fontFamily: "Cairo-Bold",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    alignItems: "center",
  },
  statValue: {
    fontSize: 15,
    fontFamily: "Cairo-Black",
    marginTop: 8,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
  },
  statSpinner: {
    marginTop: 10,
    marginBottom: 4,
  },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 13,
    fontFamily: "Cairo-Black",
    textAlign: "right",
    marginBottom: 10,
  },
  divider: {
    height: 1,
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginBottom: 14,
  },
  detailIcon: {
    marginLeft: 12,
  },
  detailTexts: {
    flex: 1,
    alignItems: "flex-end",
  },
  detailLabel: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 12,
    fontFamily: "Cairo-Bold",
  },
  logoutBtn: {
    flexDirection: "row-reverse",
    height: 52,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutIcon: {},
  logoutText: {
    color: "#f87171",
    fontSize: 12,
    fontFamily: "Cairo-Black",
  },
});

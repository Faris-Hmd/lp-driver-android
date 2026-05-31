import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { Driver } from "../types";
import { ShieldCheck, LogIn } from "lucide-react-native";
import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";
import { useAlert } from "../components/CustomAlert";

interface LoginScreenProps {
  onLoginSuccess: (driver: Driver) => void;
  theme: any;
  isDarkMode: boolean;
}

export default function LoginScreen({ onLoginSuccess, theme, isDarkMode }: LoginScreenProps) {
  const [loading, setLoading] = useState(false);
  const { showAlert } = useAlert();

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      
      if (userInfo.type !== "success") {
        showAlert({
          title: "تنبيه",
          message: "تم إلغاء عملية تسجيل الدخول أو فشلت",
          type: "info",
        });
        setLoading(false);
        return;
      }

      const userEmail = userInfo.data.user.email;

      const driversRef = collection(db, "drivers");
      const q = query(driversRef, where("email", "==", userEmail.trim().toLowerCase()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        showAlert({
          title: "غير مصرح",
          message: `الحساب ${userEmail} غير مسجل كسائق في النظام.`,
          type: "error",
        });
        // Sign out from Google so they can choose another account next time
        await GoogleSignin.signOut();
        setLoading(false);
        return;
      }

      const driverDoc = querySnapshot.docs[0];
      const driverData = {
        id: driverDoc.id,
        ...driverDoc.data(),
        picture: userInfo.data.user.photo || null,
      } as Driver;

      // Persist to Async Storage
      await AsyncStorage.setItem("driver_session", JSON.stringify(driverData));
      onLoginSuccess(driverData);
    } catch (err: any) {
      console.error("Google Sign-In Error: ", err);
      let errMsg = "حدث خطأ غير متوقع أثناء تسجيل الدخول باستخدام Google";
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        errMsg = "تم إلغاء عملية تسجيل الدخول";
      } else if (err.code === statusCodes.IN_PROGRESS) {
        errMsg = "عملية تسجيل الدخول قيد التنفيذ بالفعل";
      } else if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        errMsg = "خدمات Google Play غير متوفرة أو قديمة";
      }
      showAlert({
        title: "خطأ في تسجيل الدخول",
        message: errMsg,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={isDarkMode ? ["#0a0a0a", "#111111"] : ["#f4f4f5", "#e4e4e7"]}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {/* Icon Header */}
            <View style={styles.headerContainer}>
              <View style={[styles.logoBadge, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Image
                  source={require("../assets/logo.png")}
                  style={styles.logoImage}
                />
              </View>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                دخول <Text style={styles.headerTitleHighlight}>آمن</Text>
              </Text>
              <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>تسجيل الدخول مطلوب</Text>
            </View>

            {/* Info Box */}
            <View style={[styles.infoBox, {
              backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.05)" : "rgba(16, 185, 129, 0.08)",
              borderColor: isDarkMode ? "rgba(16, 185, 129, 0.1)" : "rgba(16, 185, 129, 0.2)"
            }]}>
              <ShieldCheck color="#10b981" size={18} style={styles.infoIcon} />
              <Text style={[styles.infoText, { color: isDarkMode ? "#a1a1aa" : "#374151" }]}>
                سجل الدخول باستخدام حساب جوجل المعتمد للوصول إلى لوحة التحكم وسجل الطلبات.
              </Text>
            </View>

            {/* Primary Action Button */}
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleGoogleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <View style={styles.primaryButtonContent}>
                  <LogIn color="#ffffff" size={18} />
                  <Text style={styles.primaryButtonText}>المتابعة باستخدام جوجل</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <Text style={[styles.footerText, { color: theme.textMuted }]}>اتصال مشفر • v2.0.4</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    borderRadius: 36,
    padding: 32,
    borderWidth: 1,
    shadowColor: "rgba(250, 99, 99, 0.05)",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 5,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 28,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    overflow: "hidden",
  },
  logoImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Cairo-Black",
  },
  headerTitleHighlight: {
    color: "#fa6363",
  },
  headerSubtitle: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
    letterSpacing: 1,
    marginTop: 6,
    textTransform: "uppercase",
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 28,
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 12,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoText: {
    fontSize: 12,
    fontFamily: "Cairo-Regular",
    lineHeight: 18,
    textAlign: "right",
    flex: 1,
  },
  primaryButton: {
    backgroundColor: "#fa6363",
    borderRadius: 16,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#fa6363",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryButtonContent: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Cairo-Bold",
    letterSpacing: 0.5,
  },
  footerText: {
    textAlign: "center",
    fontSize: 9,
    fontFamily: "Cairo-Bold",
    marginTop: 28,
    textTransform: "uppercase",
    letterSpacing: 2,
  },
});

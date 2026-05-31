import React, { useState, useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View, TouchableOpacity, Text, ActivityIndicator, Image } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Driver } from "./types";
import LoginScreen from "./screens/LoginScreen";
import DashboardScreen from "./screens/DashboardScreen";
import HistoryScreen from "./screens/HistoryScreen";
import ProfileScreen from "./screens/ProfileScreen";
import { ClipboardList, History, User, Sun, Moon } from "lucide-react-native";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import {
  useFonts,
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_900Black,
} from "@expo-google-fonts/cairo";
import { AlertProvider } from "./components/CustomAlert";

GoogleSignin.configure({
  webClientId: "170352568774-r20qmi9gtdnb8fb7fjauh55c5t0ejd1q.apps.googleusercontent.com",
});

type ScreenType = "dashboard" | "history" | "profile";

const lightTheme = {
  background: "#f9fafb", // slate/gray 50
  card: "#ffffff",
  cardNested: "#f3f4f6", // gray 100
  border: "#e5e7eb", // gray 200
  text: "#111827", // gray 900
  textMuted: "#6b7280", // gray 500
  primary: "#fa6363",
  statusDotBorder: "#ffffff",
};

const darkTheme = {
  background: "#0a0a0a",
  card: "#111111",
  cardNested: "#1a1a1a",
  border: "#27272a",
  text: "#ffffff",
  textMuted: "#a1a1aa",
  primary: "#fa6363",
  statusDotBorder: "#111111",
};

function AppContent({ theme, isDarkMode, setIsDarkMode }: { theme: any; isDarkMode: boolean; setIsDarkMode: (val: boolean) => void }) {
  const insets = useSafeAreaInsets();
  const [driver, setDriver] = useState<Driver | null>(null);
  const [currentScreen, setCurrentScreen] = useState<ScreenType>("dashboard");
  const [initializing, setInitializing] = useState(true);

  const getScreenTitle = () => {
    switch (currentScreen) {
      case "dashboard":
        return "العمليات";
      case "history":
        return "سجل الطلبات";
      case "profile":
        return "حسابي";
      default:
        return "";
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      try {
        const cachedSession = await AsyncStorage.getItem("driver_session");
        if (cachedSession) {
          setDriver(JSON.parse(cachedSession));
        }
      } catch (e) {
        console.error("Error loading driver session:", e);
      } finally {
        setInitializing(false);
      }
    };
    checkSession();
  }, []);

  const handleLoginSuccess = (loggedInDriver: Driver) => {
    setDriver(loggedInDriver);
    setCurrentScreen("dashboard");
  };

  const handleLogout = () => {
    setDriver(null);
    setCurrentScreen("dashboard");
  };

  if (initializing) {
    return (
      <View style={[styles.loaderContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color="#fa6363" />
      </View>
    );
  }

  if (!driver) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} theme={theme} isDarkMode={isDarkMode} />
        <StatusBar style={isDarkMode ? "light" : "dark"} />
      </>
    );
  }

  const renderScreen = () => {
    switch (currentScreen) {
      case "dashboard":
        return <DashboardScreen driver={driver} theme={theme} isDarkMode={isDarkMode} onNavigate={(scr) => setCurrentScreen(scr as ScreenType)} />;
      case "history":
        return <HistoryScreen driver={driver} theme={theme} isDarkMode={isDarkMode} onNavigate={(scr) => setCurrentScreen(scr as ScreenType)} />;
      case "profile":
        return <ProfileScreen driver={driver} theme={theme} isDarkMode={isDarkMode} onLogout={handleLogout} />;
      default:
        return <DashboardScreen driver={driver} theme={theme} isDarkMode={isDarkMode} onNavigate={(scr) => setCurrentScreen(scr as ScreenType)} />;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: theme.background }]}>
      <StatusBar style={isDarkMode ? "light" : "dark"} />

      {/* Premium Top Navigation Bar */}
      <View style={[styles.topNavBar, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {/* Left Side: Avatar & Theme Switcher */}
        <View style={styles.topNavBarLeft}>
          <TouchableOpacity 
            onPress={() => setIsDarkMode(!isDarkMode)} 
            style={[styles.themeToggleButton, { borderColor: theme.border }]}
            activeOpacity={0.7}
          >
            {isDarkMode ? <Sun size={18} color="#fa6363" /> : <Moon size={18} color="#fa6363" />}
          </TouchableOpacity>

          <View style={styles.avatarContainer}>
            {driver.picture ? (
              <Image source={{ uri: driver.picture }} style={styles.avatarCircleImage} />
            ) : (
              <View style={[styles.avatarCircle, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={styles.avatarText}>
                  {driver.name ? driver.name.substring(0, 2).toUpperCase() : "DR"}
                </Text>
              </View>
            )}
            <View style={[styles.statusDot, { borderColor: theme.card }]} />
          </View>
        </View>

        {/* Center: Dynamic Screen Title */}
        <View style={styles.topNavBarCenter}>
          <Text style={[styles.pageTitleText, { color: theme.text }]}>{getScreenTitle()}</Text>
        </View>

        {/* Right Side: Brand Logo & Name */}
        <View style={styles.topNavBarRight}>
          <Text style={[styles.brandText, { color: theme.text }]}>
            ليبر<Text style={styles.brandHighlightText}>بيتزا</Text>
          </Text>
          <Image
            source={require("./assets/logo.png")}
            style={styles.brandLogo}
            resizeMode="cover"
          />
        </View>
      </View>

      <View style={styles.content}>{renderScreen()}</View>

      {/* Premium Dark Navigation Tab Bar */}
      <View
        style={[
          styles.tabBar,
          {
            paddingBottom: insets.bottom || 8,
            height: 56 + (insets.bottom || 12),
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setCurrentScreen("profile")}
          activeOpacity={0.8}
        >
          <User size={22} color={currentScreen === "profile" ? "#fa6363" : theme.textMuted} />
          <Text style={[styles.tabLabel, { color: theme.textMuted }, currentScreen === "profile" && styles.tabLabelActive]}>
            حسابي
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setCurrentScreen("history")}
          activeOpacity={0.8}
        >
          <History size={22} color={currentScreen === "history" ? "#fa6363" : theme.textMuted} />
          <Text style={[styles.tabLabel, { color: theme.textMuted }, currentScreen === "history" && styles.tabLabelActive]}>
            السجل
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setCurrentScreen("dashboard")}
          activeOpacity={0.8}
        >
          <ClipboardList size={22} color={currentScreen === "dashboard" ? "#fa6363" : theme.textMuted} />
          <Text style={[styles.tabLabel, { color: theme.textMuted }, currentScreen === "dashboard" && styles.tabLabelActive]}>
            المهام
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const theme = isDarkMode ? darkTheme : lightTheme;

  const [fontsLoaded] = useFonts({
    "Cairo-Regular": Cairo_400Regular,
    "Cairo-SemiBold": Cairo_600SemiBold,
    "Cairo-Bold": Cairo_700Bold,
    "Cairo-Black": Cairo_900Black,
  });

  if (!fontsLoaded) {
    return (
      <View style={[styles.loaderContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color="#fa6363" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AlertProvider theme={theme}>
        <AppContent theme={theme} isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
      </AlertProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  topNavBar: {
    height: 60,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    position: "relative",
  },
  topNavBarRight: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  brandLogo: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#fa6363",
  },
  brandText: {
    fontSize: 16,
    fontFamily: "Cairo-Black",
  },
  brandHighlightText: {
    color: "#fa6363",
  },
  topNavBarCenter: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: -1,
  },
  pageTitleText: {
    fontSize: 15,
    fontFamily: "Cairo-Black",
  },
  topNavBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  themeToggleButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarContainer: {
    position: "relative",
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircleImage: {
    width: 32,
    height: 32,
    borderRadius: 10,
  },
  avatarText: {
    color: "#fa6363",
    fontSize: 11,
    fontFamily: "Cairo-Black",
  },
  statusDot: {
    position: "absolute",
    bottom: -2,
    left: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#10b981",
    borderWidth: 2,
  },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    alignItems: "center",
    justifyContent: "space-around",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    height: "100%",
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
    marginTop: 4,
  },
  tabLabelActive: {
    color: "#fa6363",
  },
});

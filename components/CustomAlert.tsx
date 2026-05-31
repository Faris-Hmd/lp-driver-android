import React, { createContext, useContext, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View, Dimensions } from "react-native";
import { CheckCircle2, AlertTriangle, HelpCircle, Info } from "lucide-react-native";

const { width } = Dimensions.get("window");

export type AlertType = "success" | "error" | "confirm" | "info";

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: "cancel" | "default" | "destructive";
}

interface AlertOptions {
  title: string;
  message: string;
  type?: AlertType;
  buttons?: AlertButton[];
}

interface AlertContextProps {
  showAlert: (options: AlertOptions) => void;
  hideAlert: () => void;
}

const AlertContext = createContext<AlertContextProps | undefined>(undefined);

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlert must be used within an AlertProvider");
  }
  return context;
}

interface AlertProviderProps {
  children: React.ReactNode;
  theme: any;
}

export function AlertProvider({ children, theme }: AlertProviderProps) {
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<AlertOptions | null>(null);

  const showAlert = (newOptions: AlertOptions) => {
    setOptions(newOptions);
    setVisible(true);
  };

  const hideAlert = () => {
    setVisible(false);
  };

  const renderIcon = (type?: AlertType) => {
    const size = 36;
    switch (type) {
      case "success":
        return <CheckCircle2 size={size} color="#10b981" />;
      case "error":
        return <AlertTriangle size={size} color="#ef4444" />;
      case "confirm":
        return <HelpCircle size={size} color="#fa6363" />;
      case "info":
      default:
        return <Info size={size} color="#fa6363" />;
    }
  };

  const handleButtonPress = (btn: AlertButton) => {
    hideAlert();
    if (btn.onPress) {
      setTimeout(() => {
        btn.onPress?.();
      }, 100);
    }
  };

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}
      <Modal
        transparent
        visible={visible}
        animationType="fade"
        onRequestClose={hideAlert}
      >
        <View style={styles.overlay}>
          <View style={[styles.alertBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {options && (
              <>
                <View style={styles.iconContainer}>
                  {renderIcon(options.type)}
                </View>

                <Text style={[styles.title, { color: theme.text }]}>
                  {options.title}
                </Text>

                <Text style={[styles.message, { color: theme.textMuted }]}>
                  {options.message}
                </Text>

                <View style={styles.buttonContainer}>
                  {options.buttons && options.buttons.length > 0 ? (
                    options.buttons.map((btn, index) => {
                      const isCancel = btn.style === "cancel";
                      const isDestructive = btn.style === "destructive";
                      
                      let btnBg = theme.cardNested;
                      let textColor = theme.text;

                      if (isDestructive) {
                        btnBg = "#ef4444";
                        textColor = "#ffffff";
                      } else if (!isCancel) {
                        btnBg = "#fa6363";
                        textColor = "#ffffff";
                      }

                      return (
                        <TouchableOpacity
                          key={index}
                          style={[
                            styles.button,
                            { backgroundColor: btnBg },
                            options.buttons!.length > 2 && styles.buttonStacked,
                          ]}
                          onPress={() => handleButtonPress(btn)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.buttonText,
                              { color: textColor },
                            ]}
                          >
                            {btn.text}
                          </Text>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <TouchableOpacity
                      style={[styles.button, { backgroundColor: "#fa6363" }]}
                      onPress={hideAlert}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.buttonText, { color: "#ffffff" }]}>
                        موافق
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </AlertContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  alertBox: {
    width: Math.min(width * 0.85, 340),
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontFamily: "Cairo-Black",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 12,
    fontFamily: "Cairo-Bold",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  buttonContainer: {
    flexDirection: "row-reverse",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    flexWrap: "wrap",
  },
  button: {
    flex: 1,
    minWidth: 100,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  buttonStacked: {
    flex: 0,
    width: "100%",
    marginBottom: 4,
  },
  buttonText: {
    fontSize: 12,
    fontFamily: "Cairo-Black",
  },
});

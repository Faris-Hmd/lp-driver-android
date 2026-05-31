import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useAlert } from "../components/CustomAlert";
import { collection, query, where, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Driver, OrderData } from "../types";
import { LinearGradient } from "expo-linear-gradient";
import {
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Navigation,
  MessageSquare,
  Package,
  User,
  ChevronLeft,
} from "lucide-react-native";

interface DashboardScreenProps {
  driver: Driver;
  onNavigate: (screen: string) => void;
  theme: any;
  isDarkMode: boolean;
}

export default function DashboardScreen({ driver, onNavigate, theme, isDarkMode }: DashboardScreenProps) {
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState<string | null>(null);
  const { showAlert } = useAlert();

  useEffect(() => {
    if (!driver?.id) return;

    setLoading(true);
    const ordersRef = collection(db, "orders");
    const q = query(ordersRef, where("driverId", "==", driver.id));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: OrderData[] = [];
        snapshot.forEach((doc) => {
          list.push({
            id: doc.id,
            ...doc.data(),
          } as OrderData);
        });

        // Filter active orders (Processing or Shipped)
        const active = list.filter((o) => o.status !== "Delivered" && o.status !== "Cancelled");
        setOrders(active);
        setLoading(false);
      },
      (err) => {
        console.error("Firestore real-time subscription error: ", err);
        setError("فشل تحميل البيانات من السيرفر.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [driver?.id]);

  const handleOpenMaps = (shippingInfo: any) => {
    if (!shippingInfo) return;
    const link = shippingInfo.googleMapsLink;
    if (typeof link === "string" && link.trim().length > 0) {
      Linking.openURL(link.trim()).catch(() => showAlert({ title: "خطأ", message: "فشل فتح خرائط جوجل", type: "error" }));
      return;
    }
    const lat = Number(shippingInfo.latitude);
    const lng = Number(shippingInfo.longitude);
    if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`).catch(() =>
        showAlert({ title: "خطأ", message: "فشل فتح خرائط جوجل", type: "error" })
      );
      return;
    }
    const addr = encodeURIComponent(`${shippingInfo.address}, ${shippingInfo.city}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${addr}`).catch(() =>
      showAlert({ title: "خطأ", message: "فشل فتح خرائط جوجل", type: "error" })
    );
  };

  const handleCall = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => showAlert({ title: "خطأ", message: "فشل فتح الهاتف لإجراء الاتصال", type: "error" }));
  };

  const handleWhatsApp = (phone: string) => {
    if (!phone) return;
    // Format phone: remove leading plus/zeros for standard link
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    Linking.openURL(`https://wa.me/${cleanPhone}`).catch(() =>
      showAlert({ title: "خطأ", message: "فشل فتح تطبيق واتساب", type: "error" })
    );
  };

  const handleConfirmDelivery = (orderId: string) => {
    showAlert({
      title: "تأكيد تسليم الطلب",
      message: "هل أنت متأكد من تسليم هذا الطلب للعميل بنجاح؟",
      type: "confirm",
      buttons: [
        { text: "إلغاء", style: "cancel" },
        {
          text: "نعم، تم التسليم",
          onPress: async () => {
            setSubmittingOrder(orderId);
            try {
              const orderRef = doc(db, "orders", orderId);
              await updateDoc(orderRef, {
                status: "Delivered",
                deliveredAt: new Date().toISOString(),
              });
              showAlert({ title: "نجاح", message: "تمت عملية التسليم وحفظ التغييرات.", type: "success" });
            } catch (err) {
              console.error(err);
              showAlert({ title: "خطأ", message: "فشل تحديث حالة الطلب.", type: "error" });
            } finally {
              setSubmittingOrder(null);
            }
          },
        },
      ],
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Main List */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Sub-header row */}
        <View style={styles.subHeader}>
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{orders.length} مهام</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>المهام النشطة حالياً</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fa6363" />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>جاري مزامنة الطلبات النشطة...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : orders.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <CheckCircle2 size={36} color="#10b981" />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>لا توجد مهام نشطة حالياً</Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>تم تسليم جميع الطلبات المسندة إليك بنجاح.</Text>
          </View>
        ) : (
          orders.map((order) => {
            return (
              <View key={order.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                {/* Header View (Not collapsible, just a regular list item header) */}
                <View style={styles.cardHeader}>
                  {/* Top Row: Task ID */}
                  <View style={styles.headerTopRow}>
                    <View style={styles.idBadge}>
                      <Text style={styles.idBadgeText}>مهمة رقم #{order.id.slice(-6).toUpperCase()}</Text>
                    </View>
                  </View>

                  {/* Bottom Row: Recipient & Price */}
                  <View style={styles.headerBottomRow}>
                    <Text style={styles.orderPrice}>{order.totalAmount} ج.س</Text>
                    
                    <View style={styles.recipientContainer}>
                      <Text style={[styles.recipientText, { color: theme.text }]}>
                        {order.customer_name || "عميل ليبر بيتزا"}
                      </Text>
                      <View style={styles.userIconWrapper}>
                        <User size={12} color="#fa6363" />
                      </View>
                    </View>
                  </View>
                </View>

                {/* Details (Always visible) */}
                <View style={[styles.cardDetailsContainer, { borderColor: theme.border }]}>
                  <View style={styles.cardDetails}>
                    <View style={[styles.divider, { backgroundColor: theme.border }]} />

                    {/* Address & Navigation */}
                    <View style={styles.addressSection}>
                      <View style={styles.addressTextContainer}>
                        <Text style={[styles.addressText, { color: theme.text }]}>
                          {order.shippingInfo?.address}, <Text style={styles.cityText}>{order.shippingInfo?.city}</Text>
                        </Text>
                        <TouchableOpacity
                          style={styles.navigationButton}
                          onPress={() => handleOpenMaps(order.shippingInfo)}
                          activeOpacity={0.7}
                        >
                          <Navigation size={12} color="#fa6363" />
                          <Text style={styles.navigationButtonText}>بدء الملاحة</Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.mapPinWrapper}>
                        <MapPin size={16} color="#fa6363" />
                      </View>
                    </View>

                    {/* Contact Info */}
                    <View style={styles.detailsRow}>
                      <TouchableOpacity
                        onPress={() => handleCall(order.shippingInfo?.phone || "")}
                      >
                        <Text style={[styles.detailsValue, { color: theme.text }]}>
                          {order.shippingInfo?.phone || "غير متوفر"}
                        </Text>
                      </TouchableOpacity>
                      <Text style={[styles.detailsLabel, { color: theme.textMuted }]}>رقم الاتصال</Text>
                    </View>

                    {/* Action Buttons */}
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={[styles.actionButton, styles.waButton]}
                        onPress={() => handleWhatsApp(order.shippingInfo?.phone || "")}
                      >
                        <MessageSquare size={16} color="#ffffff" />
                        <Text style={styles.actionButtonText}>واتساب</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionButton, styles.callButton, { backgroundColor: theme.cardNested, borderColor: theme.border }]}
                        onPress={() => handleCall(order.shippingInfo?.phone || "")}
                      >
                        <Phone size={16} color={theme.text} />
                        <Text style={[styles.actionButtonText, { color: theme.text }]}>اتصال</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Products List */}
                    <View style={styles.detailsGroup}>
                      <Text style={styles.groupTitle}>تفاصيل الطلب</Text>
                      {order.productsList?.map((p, idx) => (
                        <View key={idx} style={[styles.productItem, { backgroundColor: theme.cardNested, borderColor: theme.border }]}>
                          <Text style={[styles.productCost, { color: theme.textMuted }]}>
                            {p.p_cost} ج.س
                          </Text>
                          <View style={styles.productNameGroup}>
                            <View style={styles.quantityBadge}>
                              <Text style={styles.quantityText}>× {p.p_qu || 1}</Text>
                            </View>
                            <Text style={[styles.productName, { color: theme.text }]}>{p.p_name}</Text>
                            <Package size={14} color={theme.textMuted} style={styles.productIcon} />
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Delivery Handover Button */}
                  <TouchableOpacity
                    style={[styles.deliveryConfirmBtn, { backgroundColor: theme.cardNested, borderTopColor: theme.border }]}
                    onPress={() => handleConfirmDelivery(order.id)}
                    disabled={submittingOrder === order.id}
                    activeOpacity={0.8}
                  >
                    {submittingOrder === order.id ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <View style={styles.confirmBtnContent}>
                        <ChevronLeft size={16} color={theme.text} />
                        <Text style={[styles.confirmBtnText, { color: theme.text }]}>إتمـام التسـليم</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  subHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  activeBadge: {
    backgroundColor: "rgba(250, 99, 99, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(250, 99, 99, 0.2)",
  },
  activeBadgeText: {
    color: "#fa6363",
    fontSize: 10,
    fontWeight: "900",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Cairo-Black",
    letterSpacing: 2,
    textAlign: "right",
    marginBottom: 0,
    paddingRight: 4,
    textTransform: "uppercase",
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 11,
    fontFamily: "Cairo-Bold",
    marginTop: 12,
  },
  errorCard: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    fontFamily: "Cairo-Bold",
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: "Cairo-Black",
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 11,
    fontFamily: "Cairo-Regular",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  cardHeader: {
    padding: 12,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 8,
  },
  idBadge: {
    backgroundColor: "rgba(250, 99, 99, 0.1)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(250, 99, 99, 0.15)",
  },
  idBadgeText: {
    color: "#fa6363",
    fontSize: 9,
    fontFamily: "Cairo-Black",
  },
  headerBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  recipientContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  recipientText: {
    fontSize: 13,
    fontFamily: "Cairo-Black",
  },
  userIconWrapper: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(250, 99, 99, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  orderPrice: {
    fontSize: 13,
    fontFamily: "Cairo-Black",
    color: "#10b981",
  },
  cardDetailsContainer: {
    borderTopWidth: 1,
  },
  cardDetails: {
    padding: 12,
  },
  divider: {
    height: 1,
    marginBottom: 10,
  },
  addressSection: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "flex-start",
    marginBottom: 10,
    gap: 8,
  },
  addressTextContainer: {
    flex: 1,
    alignItems: "flex-end",
  },
  addressText: {
    fontSize: 12,
    fontFamily: "Cairo-Bold",
    textAlign: "right",
    lineHeight: 18,
  },
  cityText: {
    color: "#fa6363",
  },
  navigationButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(250, 99, 99, 0.1)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
    gap: 4,
  },
  navigationButtonText: {
    color: "#fa6363",
    fontSize: 9,
    fontFamily: "Cairo-Black",
  },
  mapPinWrapper: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "rgba(250, 99, 99, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  detailsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  detailsLabel: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
  },
  detailsValue: {
    fontSize: 12,
    fontFamily: "Cairo-Bold",
    textAlign: "right",
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    height: 38,
    borderRadius: 10,
    gap: 6,
  },
  waButton: {
    backgroundColor: "#10b981",
  },
  callButton: {
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 11,
    fontFamily: "Cairo-Black",
  },
  detailsGroup: {
    marginBottom: 10,
  },
  groupTitle: {
    fontSize: 10,
    fontFamily: "Cairo-Black",
    color: "#fa6363",
    textAlign: "right",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  productItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 8,
    borderRadius: 10,
    marginBottom: 4,
    borderWidth: 1,
  },
  productCost: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
  },
  productNameGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  productName: {
    fontSize: 11,
    fontFamily: "Cairo-Bold",
    marginRight: 2,
  },
  productIcon: {
    opacity: 0.8,
  },
  quantityBadge: {
    backgroundColor: "rgba(250, 99, 99, 0.1)",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  quantityText: {
    color: "#fa6363",
    fontSize: 8,
    fontFamily: "Cairo-Black",
  },
  deliveryConfirmBtn: {
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  confirmBtnText: {
    fontSize: 11,
    fontFamily: "Cairo-Black",
    letterSpacing: 0.5,
  },
});

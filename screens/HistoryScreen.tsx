import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { Driver, OrderData } from "../types";
import { LinearGradient } from "expo-linear-gradient";
import {
  Calendar,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Package,
  CheckCircle2,
  Clock,
  User,
} from "lucide-react-native";

interface HistoryScreenProps {
  driver: Driver;
  onNavigate: (screen: string) => void;
  theme: any;
  isDarkMode: boolean;
}

type SortOption = "date" | "value";

export default function HistoryScreen({ driver, onNavigate, theme, isDarkMode }: HistoryScreenProps) {
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortOption>("date");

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

        // Filter delivered orders
        const delivered = list.filter((o) => o.status === "Delivered");
        setOrders(delivered);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [driver?.id]);

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      if (sortBy === "date") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return (b.totalAmount || 0) - (a.totalAmount || 0);
    });
  }, [orders, sortBy]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Sub-header row */}
      <View style={styles.subHeader}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{orders.length} منتهية</Text>
        </View>
        <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>أرشيف الطلبات</Text>
      </View>

      {/* Sorting Control */}
      <View style={styles.sortContainer}>
        <View style={[styles.sortOptions, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === "date" && [styles.sortButtonActive, { backgroundColor: theme.cardNested, borderColor: theme.border }]]}
            onPress={() => setSortBy("date")}
          >
            <Calendar size={12} color={sortBy === "date" ? "#fa6363" : theme.textMuted} />
            <Text style={[styles.sortButtonText, { color: theme.textMuted }, sortBy === "date" && styles.sortButtonTextActive]}>
              الأحدث
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sortButton, sortBy === "value" && [styles.sortButtonActive, { backgroundColor: theme.cardNested, borderColor: theme.border }]]}
            onPress={() => setSortBy("value")}
          >
            <DollarSign size={12} color={sortBy === "value" ? "#fa6363" : theme.textMuted} />
            <Text style={[styles.sortButtonText, { color: theme.textMuted }, sortBy === "value" && styles.sortButtonTextActive]}>
              القيمة الأعلى
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Orders History List */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#fa6363" />
            <Text style={[styles.loadingText, { color: theme.textMuted }]}>تحميل السجل التاريخي...</Text>
          </View>
        ) : sortedOrders.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Package size={36} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>السجل فارغ</Text>
            <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>لا توجد أي طلبات منتهية مسجلة باسمك بعد.</Text>
          </View>
        ) : (
          sortedOrders.map((order) => {
            const deliveryDate = order.deliveredAt
              ? new Date(order.deliveredAt).toLocaleDateString("ar-SA", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "غير معروف";

            return (
              <View key={order.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.cardHeader}>
                  {/* Top Row: Task ID */}
                  <View style={styles.headerTopRow}>
                    <View style={styles.idBadge}>
                      <Text style={styles.idBadgeText}>مهمة رقم #{order.id.slice(-6).toUpperCase()}</Text>
                    </View>
                  </View>

                  {/* Bottom Row: Date & Price */}
                  <View style={styles.headerBottomRow}>
                    <Text style={styles.orderPrice}>{order.totalAmount} ج.س</Text>
                    
                    <View style={styles.recipientContainer}>
                      <Text style={[styles.orderDate, { color: theme.textMuted }]}>{deliveryDate}</Text>
                      <CheckCircle2 size={12} color="#10b981" />
                    </View>
                  </View>
                </View>

                {/* Details (Always visible) */}
                <View style={styles.cardDetails}>
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />

                  <View style={styles.detailsGroup}>
                    <Text style={styles.groupTitle}>تفاصيل العميل</Text>
                    <View style={[styles.detailsRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.detailsValue, { color: theme.text }]}>
                        {order.customer_name || "عميل ليبر بيتزا"}
                      </Text>
                      <Text style={[styles.detailsLabel, { color: theme.textMuted }]}>الاسم</Text>
                    </View>
                    <View style={[styles.detailsRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.detailsValue, { color: theme.text }]}>
                        {order.shippingInfo?.phone || "غير متوفر"}
                      </Text>
                      <Text style={[styles.detailsLabel, { color: theme.textMuted }]}>الهاتف</Text>
                    </View>
                    <View style={[styles.detailsRow, { borderBottomColor: theme.border }]}>
                      <Text style={[styles.detailsValue, { color: theme.text }]}>
                        {order.shippingInfo?.address}, {order.shippingInfo?.city}
                      </Text>
                      <Text style={[styles.detailsLabel, { color: theme.textMuted }]}>العنوان</Text>
                    </View>
                  </View>

                  <View style={styles.detailsGroup}>
                    <Text style={styles.groupTitle}>المأكولات والمشروبات</Text>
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
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={[styles.detailsRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.completedTimestamp}>
                      تم التسليم:{" "}
                      {order.deliveredAt ? new Date(order.deliveredAt).toLocaleString("ar-SA") : ""}
                    </Text>
                  </View>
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
  },
  subHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Cairo-Black",
    letterSpacing: 2,
    textAlign: "right",
    textTransform: "uppercase",
  },
  badge: {
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
  },
  badgeText: {
    color: "#10b981",
    fontSize: 10,
    fontFamily: "Cairo-Black",
  },
  sortContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sortOptions: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
  },
  sortButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  sortButtonActive: {
    borderWidth: 1,
  },
  sortButtonText: {
    fontSize: 11,
    fontFamily: "Cairo-Black",
  },
  sortButtonTextActive: {
    color: "#fa6363",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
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
  emptyCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 40,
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
  orderPrice: {
    fontSize: 13,
    fontFamily: "Cairo-Black",
    color: "#10b981",
  },
  orderDate: {
    fontSize: 10,
    fontFamily: "Cairo-Bold",
  },
  cardDetails: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  divider: {
    height: 1,
    marginBottom: 10,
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
  detailsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    paddingBottom: 4,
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
  completedTimestamp: {
    color: "#10b981",
    fontSize: 10,
    fontFamily: "Cairo-Bold",
    textAlign: "right",
    flex: 1,
    marginTop: 4,
  },
});

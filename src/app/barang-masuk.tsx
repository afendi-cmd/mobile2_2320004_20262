import { AnimatedPressable } from "@/components/AnimatedPressable";
import { getAuthSession } from "@/services/authService";
import {
  BarangMasukData,
  deleteBarangMasukApi,
  fetchBarangMasukApi,
  formatTanggalIndo,
} from "@/services/barangMasukService";
import { formatRupiah } from "@/services/produkService";
import { barangMasukStyles as styles } from "@/styles/barangMasukStyles";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const PER_PAGE = 15;

export default function BarangMasukScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 16);

  const [daftarTransaksi, setDaftarTransaksi] = useState<BarangMasukData[]>([]);
  const [ringkasan, setRingkasan] = useState({
    total_transaksi: 0,
    total_nilai: 0,
    transaksi_hari_ini: 0,
  });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const isFetchingMoreRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadData = useCallback(
    async (
      kataCari: string,
      targetPage = 1,
      mode: "initial" | "refresh" | "more" = "initial",
    ) => {
      if (mode === "more") {
        if (isFetchingMoreRef.current) return;
        isFetchingMoreRef.current = true;
        setLoadingMore(true);
      } else if (mode === "refresh") {
        setRefreshing(true);
      }

      try {
        const session = await getAuthSession();
        if (!session?.token) {
          router.replace("/login");
          return;
        }

        const res = await fetchBarangMasukApi(
          session.token,
          kataCari,
          targetPage,
          PER_PAGE,
        );
        if (targetPage === 1) {
          setDaftarTransaksi(res.data);
        } else {
          setDaftarTransaksi((prev) => {
            const existingIds = new Set(prev.map((row) => row.id));
            const uniqueNew = res.data.filter(
              (row) => !existingIds.has(row.id),
            );
            return [...prev, ...uniqueNew];
          });
        }
        setRingkasan(res.ringkasan);
        setPage(res.pagination.current_page);
        setHasMore(res.pagination.has_more);
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : "Gagal memuat riwayat barang masuk.";
        Alert.alert("Terjadi Kesalahan", msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        isFetchingMoreRef.current = false;
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      loadData(debouncedSearch, 1, "initial");
    }, [loadData, debouncedSearch]),
  );

  const handleLoadMore = () => {
    if (
      loading ||
      refreshing ||
      loadingMore ||
      !hasMore ||
      isFetchingMoreRef.current
    ) {
      return;
    }
    loadData(debouncedSearch, page + 1, "more");
  };

  const handleDelete = (item: BarangMasukData) => {
    Alert.alert(
      "Batalkan Transaksi",
      `Hapus faktur "${item.no_faktur}"? Stok seluruh produk di dalam faktur akan dikembalikan otomatis (ditolak jika stok menjadi minus).`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              const session = await getAuthSession();
              if (!session?.token) return;
              const res = await deleteBarangMasukApi(session.token, item.id);
              Alert.alert("Berhasil", res.message);
              loadData(debouncedSearch, 1, "refresh");
            } catch (error) {
              const msg =
                error instanceof Error
                  ? error.message
                  : "Gagal menghapus transaksi barang masuk.";
              Alert.alert("Ditolak", msg);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({
    item,
    index,
  }: {
    item: BarangMasukData;
    index: number;
  }) => (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index % PER_PAGE, 8) * 45)
        .springify()
        .damping(18)}
      exiting={FadeOutUp.duration(180)}
      layout={LinearTransition.springify().damping(18)}
      style={styles.card}
    >
      <AnimatedPressable
        onPress={() =>
          router.push({
            pathname: "/barang-masuk-detail",
            params: { id: String(item.id) },
          } as never)
        }
        scaleTo={0.985}
        contentStyle={{ gap: 11 }}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.fakturBadge}>
            <Ionicons name="receipt-outline" size={13} color="#0F766E" />
            <Text style={styles.fakturBadgeText}>{item.no_faktur}</Text>
          </View>
          <Text style={styles.dateText}>
            {formatTanggalIndo(item.tanggal_masuk)}
          </Text>
        </View>

        <View style={styles.supplierRow}>
          <View style={styles.supplierIcon}>
            <Ionicons name="business" size={18} color="#D97706" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.supplierName} numberOfLines={1}>
              {item.supplier?.nama_supplier || "Supplier tidak tersedia"}
            </Text>
            <Text style={styles.metaSubText} numberOfLines={1}>
              Petugas: {item.user?.name || "-"}
            </Text>
          </View>
        </View>

        <View style={styles.cardSummaryRow}>
          <View style={styles.summaryPillGroup}>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>
                {item.details_count ?? 0} SKU
              </Text>
            </View>
            <View style={styles.summaryChip}>
              <Text style={styles.summaryChipText}>
                +{item.total_item} Unit
              </Text>
            </View>
          </View>
          <Text style={styles.cardTotalText}>
            {formatRupiah(item.total_harga)}
          </Text>
        </View>
      </AnimatedPressable>

      <View style={styles.cardActionRow}>
        <AnimatedPressable
          onPress={() =>
            router.push({
              pathname: "/barang-masuk-detail",
              params: { id: String(item.id) },
            } as never)
          }
          contentStyle={styles.detailHintRow}
        >
          <Text style={styles.detailHintText}>Lihat Rincian Nota</Text>
          <Ionicons name="chevron-forward" size={15} color="#0F766E" />
        </AnimatedPressable>

        <View style={styles.cardActionsGroup}>
          <AnimatedPressable
            onPress={() =>
              router.push({
                pathname: "/barang-masuk-form",
                params: { id: String(item.id) },
              } as never)
            }
            contentStyle={styles.editIconBtn}
          >
            <Ionicons name="create-outline" size={16} color="#2563EB" />
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => handleDelete(item)}
            contentStyle={styles.deleteIconBtn}
          >
            <Ionicons name="trash-outline" size={16} color="#DC2626" />
          </AnimatedPressable>
        </View>
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <Animated.View
        entering={FadeInDown.duration(300).springify()}
        style={styles.headerPanel}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <Text style={styles.heroEyebrow}>Transaksi Masuk</Text>
            <Text style={styles.heroTitle}>Riwayat Barang Masuk</Text>
            <Text style={styles.heroSubtitle}>
              Otomatis menambah stok &amp; memperbarui harga beli produk
              terbaru.
            </Text>
          </View>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeValue}>
              {ringkasan.total_transaksi}
            </Text>
            <Text style={styles.heroBadgeLabel}>Faktur</Text>
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: "#F0FDFA" }]}>
              <Ionicons name="cash-outline" size={17} color="#0D9488" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.kpiLabel}>Total Pembelian</Text>
              <Text style={styles.kpiValue} numberOfLines={1}>
                {formatRupiah(ringkasan.total_nilai)}
              </Text>
            </View>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: "#EFF6FF" }]}>
              <Ionicons name="today-outline" size={16} color="#2563EB" />
            </View>
            <View>
              <Text style={styles.kpiLabel}>Hari Ini</Text>
              <Text style={styles.kpiValue}>
                {ringkasan.transaksi_hari_ini} Faktur
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari no. faktur, supplier, atau catatan..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <AnimatedPressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </AnimatedPressable>
          )}
        </View>
      </Animated.View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#0D9488" />
          <Text style={styles.emptySubtitle}>
            Memuat riwayat barang masuk...
          </Text>
        </View>
      ) : (
        <FlatList
          data={daftarTransaksi}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: bottomInset + 96 },
          ]}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(debouncedSearch, 1, "refresh")}
              colors={["#0D9488"]}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color="#0D9488" />
                <Text style={styles.footerLoaderText}>
                  Memuat transaksi berikutnya...
                </Text>
              </View>
            ) : !hasMore && daftarTransaksi.length > 0 ? (
              <View style={styles.footerEndBox}>
                <Text style={styles.footerEndText}>
                  Semua transaksi barang masuk sudah ditampilkan
                </Text>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <Animated.View
              entering={FadeInDown.duration(300)}
              style={styles.centerState}
            >
              <View style={styles.emptyIconCircle}>
                <Ionicons name="download-outline" size={34} color="#0D9488" />
              </View>
              <Text style={styles.emptyTitle}>
                {search
                  ? "Transaksi tidak ditemukan"
                  : "Belum ada transaksi barang masuk"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {search
                  ? "Coba ubah kata kunci pencarian nomor faktur atau nama supplier."
                  : "Ketuk tombol + Catat Barang Masuk di kanan bawah untuk menerima stok dari supplier."}
              </Text>
            </Animated.View>
          }
        />
      )}

      <AnimatedPressable
        onPress={() => router.push("/barang-masuk-form" as never)}
        style={[styles.fabWrapper, { bottom: bottomInset + 16 }]}
        contentStyle={styles.fabButton}
      >
        <Ionicons name="add-circle" size={19} color="#FFFFFF" />
        <Text style={styles.fabText}>Catat Barang Masuk</Text>
      </AnimatedPressable>
    </SafeAreaView>
  );
}

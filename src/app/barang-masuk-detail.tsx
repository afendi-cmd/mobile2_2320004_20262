import { AnimatedPressable } from "@/components/AnimatedPressable";
import { getAuthSession } from "@/services/authService";
import {
  BarangMasukData,
  deleteBarangMasukApi,
  fetchBarangMasukByIdApi,
  formatTanggalIndo,
} from "@/services/barangMasukService";
import { formatRupiah } from "@/services/produkService";
import { barangMasukStyles as styles } from "@/styles/barangMasukStyles";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function BarangMasukDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [data, setData] = useState<BarangMasukData | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadDetail = async () => {
      if (!id) return;
      try {
        const session = await getAuthSession();
        if (!session?.token) {
          router.replace("/login");
          return;
        }
        const res = await fetchBarangMasukByIdApi(session.token, Number(id));
        setData(res.data);
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : "Gagal memuat detail faktur.";
        Alert.alert("Terjadi Kesalahan", msg, [
          { text: "Kembali", onPress: () => router.back() },
        ]);
      } finally {
        setLoading(false);
      }
    };
    loadDetail();
  }, [id]);

  const handleDelete = () => {
    if (!data) return;
    Alert.alert(
      "Batalkan Transaksi",
      `Yakin ingin menghapus faktur "${data.no_faktur}"? Stok seluruh produk akan dikurangi kembali (otomatis ditolak bila stok menjadi minus).`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus Transaksi",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              const session = await getAuthSession();
              if (!session?.token) return;
              const res = await deleteBarangMasukApi(session.token, data.id);
              Alert.alert("Berhasil", res.message, [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch (error) {
              const msg =
                error instanceof Error
                  ? error.message
                  : "Gagal menghapus transaksi.";
              Alert.alert("Tidak Dapat Dihapus", msg);
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.emptySubtitle}>Memuat rincian nota...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.emptyTitle}>Data faktur tidak ditemukan</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.formScrollContent,
        { paddingBottom: Math.max(insets.bottom, 20) + 28 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        entering={FadeInDown.duration(300).springify()}
        style={styles.receiptCard}
      >
        <View style={styles.receiptHeader}>
          <View style={styles.receiptIconCircle}>
            <Ionicons name="receipt" size={26} color="#0D9488" />
          </View>
          <Text style={styles.receiptNoFaktur}>{data.no_faktur}</Text>
          <Text style={styles.receiptDate}>
            Tanggal Masuk: {formatTanggalIndo(data.tanggal_masuk)}
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          <View style={styles.receiptInfoRow}>
            <Text style={styles.receiptInfoLabel}>Supplier</Text>
            <Text style={styles.receiptInfoValue}>
              {data.supplier?.nama_supplier || "-"}
            </Text>
          </View>
          <View style={styles.receiptInfoRow}>
            <Text style={styles.receiptInfoLabel}>Kode Supplier</Text>
            <Text style={styles.receiptInfoValue}>
              {data.supplier?.kode_supplier || "-"}
            </Text>
          </View>
          <View style={styles.receiptInfoRow}>
            <Text style={styles.receiptInfoLabel}>Petugas Input</Text>
            <Text style={styles.receiptInfoValue}>
              {data.user?.name || "-"}
            </Text>
          </View>
          {Boolean(data.keterangan?.trim()) && (
            <View style={styles.receiptInfoRow}>
              <Text style={styles.receiptInfoLabel}>Catatan</Text>
              <Text style={styles.receiptInfoValue}>{data.keterangan}</Text>
            </View>
          )}
        </View>

        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: "#E2E8F0",
            paddingTop: 12,
          }}
        >
          <Text style={[styles.sectionTitle, { marginBottom: 6 }]}>
            Daftar Barang Masuk ({data.details?.length ?? 0} SKU)
          </Text>
          {(data.details || []).map((item) => {
            const satuan = item.produk?.satuan?.nama_satuan ?? "unit";
            return (
              <View key={item.id} style={styles.receiptItemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.receiptItemName}>
                    {item.produk?.nama_produk || `Produk #${item.produk_id}`}
                  </Text>
                  <Text style={styles.receiptItemCalc}>
                    {item.jumlah} {satuan} &times;{" "}
                    {formatRupiah(item.harga_beli)}
                  </Text>
                </View>
                <Text style={styles.receiptItemSub}>
                  {formatRupiah(item.subtotal)}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.grandTotalCard}>
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Total Kuantitas</Text>
            <Text style={styles.grandTotalValueSmall}>
              +{data.total_item} Unit
            </Text>
          </View>
          <View style={styles.grandTotalRow}>
            <Text style={[styles.grandTotalLabel, { color: "#FFFFFF" }]}>
              Total Nilai Pembelian
            </Text>
            <Text style={styles.grandTotalValueBig}>
              {formatRupiah(data.total_harga)}
            </Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(90).duration(300).springify()}>
        <AnimatedPressable
          disabled={deleting}
          onPress={handleDelete}
          contentStyle={styles.dangerBtn}
        >
          {deleting ? (
            <ActivityIndicator color="#DC2626" />
          ) : (
            <>
              <Ionicons name="trash-outline" size={18} color="#DC2626" />
              <Text style={styles.dangerBtnText}>
                Batalkan &amp; Hapus Transaksi
              </Text>
            </>
          )}
        </AnimatedPressable>
      </Animated.View>
    </ScrollView>
  );
}

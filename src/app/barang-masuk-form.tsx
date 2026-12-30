import { AnimatedPressable } from "@/components/AnimatedPressable";
import { getAuthSession } from "@/services/authService";
import {
  BarangMasukProdukRef,
  BarangMasukSupplierRef,
  createBarangMasukApi,
  fetchBarangMasukByIdApi,
  fetchBarangMasukReferensiApi,
  updateBarangMasukApi,
} from "@/services/barangMasukService";
import { formatRupiah } from "@/services/produkService";
import { barangMasukStyles as styles } from "@/styles/barangMasukStyles";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface CartItem {
  produk: BarangMasukProdukRef;
  jumlah: string;
  harga_beli: string;
  originalJumlah: number;
  originalHargaBeli: number;
}

export default function BarangMasukFormScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 20);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editId = id ? Number(id) : null;

  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [noFaktur, setNoFaktur] = useState("");
  const [tanggalMasuk, setTanggalMasuk] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [suppliers, setSuppliers] = useState<BarangMasukSupplierRef[]>([]);
  const [produkList, setProdukList] = useState<BarangMasukProdukRef[]>([]);
  const [selectedSupplier, setSelectedSupplier] =
    useState<BarangMasukSupplierRef | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [originalQuantities, setOriginalQuantities] = useState<
    Record<number, number>
  >({});
  const [originalPurchasePrices, setOriginalPurchasePrices] = useState<
    Record<number, number>
  >({});

  const [supplierModalVisible, setSupplierModalVisible] = useState(false);
  const [supplierQuery, setSupplierQuery] = useState("");
  const [produkModalVisible, setProdukModalVisible] = useState(false);
  const [produkQuery, setProdukQuery] = useState("");

  useEffect(() => {
    const loadRef = async () => {
      try {
        const session = await getAuthSession();
        if (!session?.token) {
          router.replace("/login");
          return;
        }
        const [res, detail] = await Promise.all([
          fetchBarangMasukReferensiApi(session.token),
          editId
            ? fetchBarangMasukByIdApi(session.token, editId)
            : Promise.resolve(null),
        ]);
        setNoFaktur(detail?.data.no_faktur ?? res.no_faktur_otomatis);
        setTanggalMasuk(detail?.data.tanggal_masuk ?? res.tanggal_hari_ini);
        setKeterangan(detail?.data.keterangan ?? "");
        setSuppliers(res.supplier);
        setProdukList(res.produk);
        if (detail) {
          const quantities: Record<number, number> = {};
          const purchasePrices: Record<number, number> = {};
          for (const item of detail.data.details ?? []) {
            quantities[item.produk_id] = item.jumlah;
            purchasePrices[item.produk_id] = item.harga_beli;
          }
          setOriginalQuantities(quantities);
          setOriginalPurchasePrices(purchasePrices);
          const supplier = res.supplier.find(
            (item) => item.id === detail.data.supplier_id,
          );
          if (!supplier) {
            throw new Error("Supplier pada transaksi ini tidak ditemukan.");
          }
          setSelectedSupplier(supplier);
          setCartItems(
            (detail.data.details ?? []).map((item) => {
              const produk = res.produk.find(
                (ref) => ref.id === item.produk_id,
              );
              if (!produk) {
                throw new Error(
                  `Produk pada transaksi ini (ID ${item.produk_id}) tidak ditemukan.`,
                );
              }
              return {
                produk,
                jumlah: String(item.jumlah),
                harga_beli: String(item.harga_beli),
                originalJumlah: item.jumlah,
                originalHargaBeli: item.harga_beli,
              };
            }),
          );
        }
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : "Gagal memuat referensi supplier dan produk.";
        Alert.alert("Terjadi Kesalahan", msg, [
          { text: "Kembali", onPress: () => router.back() },
        ]);
      } finally {
        setLoadingInit(false);
      }
    };
    loadRef();
  }, [editId]);

  const filteredSuppliers = useMemo(() => {
    const q = supplierQuery.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.nama_supplier.toLowerCase().includes(q) ||
        s.kode_supplier.toLowerCase().includes(q) ||
        (s.nama_kontak || "").toLowerCase().includes(q),
    );
  }, [suppliers, supplierQuery]);

  const filteredProduk = useMemo(() => {
    const q = produkQuery.trim().toLowerCase();
    if (!q) return produkList;
    return produkList.filter(
      (p) =>
        p.nama_produk.toLowerCase().includes(q) ||
        p.kode_produk.toLowerCase().includes(q),
    );
  }, [produkList, produkQuery]);

  const addedProdukIds = useMemo(
    () => new Set(cartItems.map((ci) => ci.produk.id)),
    [cartItems],
  );

  const summary = useMemo(() => {
    let totalItem = 0;
    let totalHarga = 0;
    for (const item of cartItems) {
      const qty = Math.max(0, parseInt(item.jumlah || "0", 10) || 0);
      const harga = Math.max(0, parseInt(item.harga_beli || "0", 10) || 0);
      totalItem += qty;
      totalHarga += qty * harga;
    }
    return { totalItem, totalHarga };
  }, [cartItems]);

  const handleAddProduk = (produk: BarangMasukProdukRef) => {
    if (addedProdukIds.has(produk.id)) {
      Alert.alert(
        "Produk Sudah Ada",
        `"${produk.nama_produk}" sudah masuk dalam daftar faktur. Silakan ubah jumlahnya langsung.`,
      );
      return;
    }
    setCartItems((prev) => [
      ...prev,
      {
        produk,
        jumlah: "1",
        harga_beli: String(produk.harga_beli ?? 0),
        originalJumlah: originalQuantities[produk.id] ?? 0,
        originalHargaBeli:
          originalPurchasePrices[produk.id] ?? produk.harga_beli ?? 0,
      },
    ]);
    setProdukModalVisible(false);
    setProdukQuery("");
  };

  const handleUpdateQty = (produkId: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setCartItems((prev) =>
      prev.map((item) =>
        item.produk.id === produkId ? { ...item, jumlah: digitsOnly } : item,
      ),
    );
  };

  const handleStepQty = (produkId: number, delta: number) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.produk.id !== produkId) return item;
        const current = parseInt(item.jumlah || "1", 10) || 1;
        const next = Math.max(1, current + delta);
        return { ...item, jumlah: String(next) };
      }),
    );
  };

  const handleUpdateHarga = (produkId: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setCartItems((prev) =>
      prev.map((item) =>
        item.produk.id === produkId
          ? { ...item, harga_beli: digitsOnly }
          : item,
      ),
    );
  };

  const handleRemoveItem = (produkId: number) => {
    setCartItems((prev) => prev.filter((item) => item.produk.id !== produkId));
  };

  const handleSubmit = async () => {
    if (!noFaktur.trim()) {
      Alert.alert("Validasi", "Nomor faktur wajib diisi.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalMasuk.trim())) {
      Alert.alert("Validasi", "Format tanggal harus YYYY-MM-DD.");
      return;
    }
    if (!selectedSupplier) {
      Alert.alert("Validasi", "Silakan pilih supplier terlebih dahulu.");
      return;
    }
    if (cartItems.length === 0) {
      Alert.alert(
        "Validasi",
        "Tambahkan minimal 1 produk yang masuk ke dalam daftar faktur.",
      );
      return;
    }

    const itemsPayload = [];
    for (const item of cartItems) {
      const qty = parseInt(item.jumlah || "0", 10);
      const harga = parseInt(item.harga_beli || "0", 10);
      if (!qty || qty < 1) {
        Alert.alert(
          "Validasi",
          `Jumlah untuk "${item.produk.nama_produk}" minimal 1.`,
        );
        return;
      }
      if (isNaN(harga) || harga < 0) {
        Alert.alert(
          "Validasi",
          `Harga beli untuk "${item.produk.nama_produk}" tidak valid.`,
        );
        return;
      }
      itemsPayload.push({
        produk_id: item.produk.id,
        jumlah: qty,
        harga_beli: harga,
      });
    }

    setSubmitting(true);
    try {
      const session = await getAuthSession();
      if (!session?.token) {
        router.replace("/login");
        return;
      }
      const payload = {
        no_faktur: noFaktur.trim().toUpperCase(),
        tanggal_masuk: tanggalMasuk.trim(),
        supplier_id: selectedSupplier.id,
        keterangan: keterangan.trim() || undefined,
        items: itemsPayload,
      };
      const res = editId
        ? await updateBarangMasukApi(session.token, editId, payload)
        : await createBarangMasukApi(session.token, payload);
      Alert.alert(
        editId ? "Perubahan Disimpan" : "Transaksi Tersimpan",
        res.message || "Barang masuk dicatat.",
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Gagal menyimpan transaksi barang masuk.";
      Alert.alert("Gagal Menyimpan", msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.emptySubtitle}>
          {editId
            ? "Memuat transaksi untuk diedit..."
            : "Menyiapkan formulir barang masuk..."}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.formScrollContent,
          { paddingBottom: bottomInset + 28 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInDown.duration(260).springify()}
          style={styles.sectionCard}
        >
          <Text style={styles.sectionTitle}>
            {editId ? "Edit Transaksi Barang Masuk" : "Informasi Faktur Masuk"}
          </Text>
          <View style={styles.rowTwoCol}>
            <View style={[styles.inputGroup, { flex: 1.2 }]}>
              <Text style={styles.inputLabel}>
                No. Faktur <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="receipt-outline" size={16} color="#0D9488" />
                <TextInput
                  style={styles.textInput}
                  placeholder="BM-20261222-0001"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                  value={noFaktur}
                  onChangeText={setNoFaktur}
                />
              </View>
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>
                Tanggal <Text style={styles.requiredStar}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="calendar-outline" size={16} color="#64748B" />
                <TextInput
                  style={styles.textInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#94A3B8"
                  value={tanggalMasuk}
                  onChangeText={setTanggalMasuk}
                />
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Supplier / Pemasok <Text style={styles.requiredStar}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.selectorButton}
              activeOpacity={0.75}
              onPress={() => setSupplierModalVisible(true)}
            >
              <Ionicons
                name="business-outline"
                size={18}
                color={selectedSupplier ? "#D97706" : "#94A3B8"}
              />
              <Text
                style={[
                  styles.selectorValue,
                  !selectedSupplier && styles.selectorPlaceholder,
                ]}
                numberOfLines={1}
              >
                {selectedSupplier
                  ? `${selectedSupplier.kode_supplier} - ${selectedSupplier.nama_supplier}`
                  : "Ketuk untuk memilih supplier..."}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Catatan / No. Surat Jalan</Text>
            <View style={styles.inputWrapper}>
              <Ionicons
                name="document-text-outline"
                size={16}
                color="#64748B"
              />
              <TextInput
                style={styles.textInput}
                placeholder="Opsional, misal: Surat Jalan SJ-104"
                placeholderTextColor="#94A3B8"
                value={keterangan}
                onChangeText={setKeterangan}
              />
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(70).duration(280).springify()}
          style={styles.sectionCard}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              Rincian Produk ({cartItems.length})
            </Text>
            <AnimatedPressable
              onPress={() => setProdukModalVisible(true)}
              contentStyle={styles.addItemBtn}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addItemBtnText}>Pilih Produk</Text>
            </AnimatedPressable>
          </View>

          {cartItems.length === 0 ? (
            <TouchableOpacity
              style={styles.emptyCartBox}
              activeOpacity={0.8}
              onPress={() => setProdukModalVisible(true)}
            >
              <Ionicons name="cube-outline" size={32} color="#0D9488" />
              <Text style={styles.emptyTitle}>Belum ada produk dipilih</Text>
              <Text style={styles.emptySubtitle}>
                Ketuk di sini atau tombol &quot;+ Pilih Produk&quot; untuk
                menambahkan barang masuk.
              </Text>
            </TouchableOpacity>
          ) : (
            cartItems.map((item) => {
              const qtyNum = parseInt(item.jumlah || "0", 10) || 0;
              const hargaNum = parseInt(item.harga_beli || "0", 10) || 0;
              const subtotal = qtyNum * hargaNum;
              const stokSaatIni = item.produk.stok_produk?.stok_sekarang ?? 0;
              const stokSebelumItem = stokSaatIni - item.originalJumlah;
              const satuan = item.produk.satuan?.nama_satuan ?? "unit";
              const isPriceChanged =
                hargaNum !==
                (editId
                  ? item.originalHargaBeli
                  : item.produk.harga_beli);

              return (
                <View key={item.produk.id} style={styles.cartItemCard}>
                  <View style={styles.cartItemHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cartItemTitle} numberOfLines={2}>
                        {item.produk.nama_produk}
                      </Text>
                      <Text style={styles.cartItemMeta}>
                        {item.produk.kode_produk} &bull; Stok setelah disimpan:{" "}
                        {stokSebelumItem + qtyNum} {satuan}
                      </Text>
                      {isPriceChanged && (
                        <View style={styles.priceChangedBadge}>
                          <Ionicons
                            name="refresh-circle"
                            size={13}
                            color="#B45309"
                          />
                          <Text style={styles.priceChangedText}>
                            Harga beli master akan diperbarui (sebelumnya{" "}
                            {formatRupiah(item.produk.harga_beli)})
                          </Text>
                        </View>
                      )}
                    </View>
                    <AnimatedPressable
                      onPress={() => handleRemoveItem(item.produk.id)}
                      contentStyle={styles.deleteIconBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color="#DC2626"
                      />
                    </AnimatedPressable>
                  </View>

                  <View style={styles.cartControlRow}>
                    <View style={{ gap: 4 }}>
                      <Text style={styles.inputLabel}>Jumlah</Text>
                      <View style={styles.stepperWrap}>
                        <TouchableOpacity
                          style={styles.stepperBtn}
                          onPress={() => handleStepQty(item.produk.id, -1)}
                        >
                          <Ionicons name="remove" size={16} color="#0F172A" />
                        </TouchableOpacity>
                        <TextInput
                          style={styles.stepperInput}
                          keyboardType="number-pad"
                          value={item.jumlah}
                          onChangeText={(val) =>
                            handleUpdateQty(item.produk.id, val)
                          }
                        />
                        <TouchableOpacity
                          style={styles.stepperBtn}
                          onPress={() => handleStepQty(item.produk.id, 1)}
                        >
                          <Ionicons name="add" size={16} color="#0F172A" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.inputLabel}>
                        Harga Beli / {satuan}
                      </Text>
                      <View style={styles.priceInputBox}>
                        <Text style={styles.rpPrefix}>Rp</Text>
                        <TextInput
                          style={styles.priceInput}
                          keyboardType="number-pad"
                          value={item.harga_beli}
                          onChangeText={(val) =>
                            handleUpdateHarga(item.produk.id, val)
                          }
                        />
                      </View>
                    </View>
                  </View>

                  <View style={styles.subtotalBar}>
                    <Text style={styles.subtotalLabel}>Subtotal Item</Text>
                    <Text style={styles.subtotalValue}>
                      {formatRupiah(subtotal)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(120).duration(280).springify()}
          style={styles.grandTotalCard}
        >
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Jumlah Jenis Produk</Text>
            <Text style={styles.grandTotalValueSmall}>
              {cartItems.length} SKU
            </Text>
          </View>
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Total Kuantitas Masuk</Text>
            <Text style={styles.grandTotalValueSmall}>
              +{summary.totalItem} Unit
            </Text>
          </View>
          <View
            style={[
              styles.grandTotalRow,
              {
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: "rgba(255,255,255,0.12)",
              },
            ]}
          >
            <Text style={[styles.grandTotalLabel, { color: "#FFFFFF" }]}>
              Total Nilai Faktur
            </Text>
            <Text style={styles.grandTotalValueBig}>
              {formatRupiah(summary.totalHarga)}
            </Text>
          </View>
        </Animated.View>

        <AnimatedPressable
          disabled={submitting}
          onPress={handleSubmit}
          contentStyle={[
            styles.submitBtn,
            submitting && { backgroundColor: "#5EEAD4" },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>
                {editId ? "Simpan Perubahan Transaksi" : "Simpan & Tambahkan Stok"}
              </Text>
            </>
          )}
        </AnimatedPressable>
      </ScrollView>

      <Modal
        visible={supplierModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSupplierModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalSheet, { paddingBottom: bottomInset + 12 }]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Supplier</Text>
              <TouchableOpacity onPress={() => setSupplierModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color="#64748B" />
              <TextInput
                style={styles.searchInput}
                placeholder="Cari kode atau nama supplier..."
                placeholderTextColor="#94A3B8"
                value={supplierQuery}
                onChangeText={setSupplierQuery}
              />
            </View>
            <FlatList
              data={filteredSuppliers}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const active = selectedSupplier?.id === item.id;
                return (
                  <TouchableOpacity
                    style={[
                      styles.modalOptionItem,
                      active && {
                        backgroundColor: "#FFFBEB",
                        borderColor: "#F59E0B",
                      },
                    ]}
                    onPress={() => {
                      setSelectedSupplier(item);
                      setSupplierModalVisible(false);
                      setSupplierQuery("");
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalOptionTitle}>
                        {item.nama_supplier}
                      </Text>
                      <Text style={styles.modalOptionSub}>
                        {item.kode_supplier}
                        {item.nama_kontak ? ` • PIC: ${item.nama_kontak}` : ""}
                      </Text>
                    </View>
                    {active && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color="#D97706"
                      />
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: 24, alignItems: "center" }}>
                  <Text style={styles.emptySubtitle}>
                    Supplier tidak ditemukan. Tambahkan data supplier terlebih
                    dahulu.
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={produkModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setProdukModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalSheet, { paddingBottom: bottomInset + 12 }]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Produk Masuk</Text>
              <TouchableOpacity onPress={() => setProdukModalVisible(false)}>
                <Ionicons name="close-circle" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color="#64748B" />
              <TextInput
                style={styles.searchInput}
                placeholder="Cari kode atau nama produk..."
                placeholderTextColor="#94A3B8"
                value={produkQuery}
                onChangeText={setProdukQuery}
              />
            </View>
            <FlatList
              data={filteredProduk}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const alreadyAdded = addedProdukIds.has(item.id);
                const stok = item.stok_produk?.stok_sekarang ?? 0;
                const satuan = item.satuan?.nama_satuan ?? "unit";
                return (
                  <TouchableOpacity
                    style={[
                      styles.modalOptionItem,
                      alreadyAdded && {
                        opacity: 0.55,
                        backgroundColor: "#F0FDFA",
                        borderColor: "#99F6E4",
                      },
                    ]}
                    onPress={() => handleAddProduk(item)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalOptionTitle}>
                        {item.nama_produk}
                      </Text>
                      <Text style={styles.modalOptionSub}>
                        {item.kode_produk} &bull; Stok: {stok} {satuan} &bull;
                        Beli: {formatRupiah(item.harga_beli)}
                      </Text>
                    </View>
                    <Ionicons
                      name={alreadyAdded ? "checkmark-circle" : "add-circle"}
                      size={24}
                      color={alreadyAdded ? "#0D9488" : "#2563EB"}
                    />
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: 24, alignItems: "center" }}>
                  <Text style={styles.emptySubtitle}>
                    Produk tidak ditemukan.
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

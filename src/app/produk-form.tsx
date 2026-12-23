import { getStorageImageUrl } from "@/config/api";
import { getAuthSession } from "@/services/authService";
import {
  createKategoriApi,
  createProdukApi,
  createSatuanApi,
  fetchDetailProdukApi,
  fetchReferensiProdukApi,
  GambarAssetInput,
  KategoriData,
  SatuanData,
  updateProdukApi,
} from "@/services/produkService";
import { produkStyles } from "@/styles/produkStyles";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const MAX_GAMBAR_BYTES = 5 * 1024 * 1024; // 5 MB

export default function ProdukFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const produkId = Number(id);

  // Referensi Kategori & Satuan
  const [daftarKategori, setDaftarKategori] = useState<KategoriData[]>([]);
  const [daftarSatuan, setDaftarSatuan] = useState<SatuanData[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  // Form Produk
  const [kodeProduk, setKodeProduk] = useState("");
  const [namaProduk, setNamaProduk] = useState("");
  const [kategoriId, setKategoriId] = useState<number | null>(null);
  const [satuanId, setSatuanId] = useState<number | null>(null);
  const [hargaBeli, setHargaBeli] = useState("");
  const [hargaJual, setHargaJual] = useState("");
  const [deskripsi, setDeskripsi] = useState("");

  // Form Stok (Mode Tambah vs Terkunci di Mode Edit)
  const [stokAwal, setStokAwal] = useState("");
  const [stokSekarang, setStokSekarang] = useState(0);
  const [stokMinimum, setStokMinimum] = useState("5");

  // Gambar Produk
  const [gambarBaru, setGambarBaru] = useState<GambarAssetInput | null>(null);
  const [gambarServer, setGambarServer] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Popup Quick-Add Kategori / Satuan
  const [quickModal, setQuickModal] = useState<"kategori" | "satuan" | null>(
    null,
  );
  const [quickInput, setQuickInput] = useState("");
  const [savingQuick, setSavingQuick] = useState(false);

  useEffect(() => {
    const loadAwal = async () => {
      try {
        const session = await getAuthSession();
        if (!session?.token) {
          router.replace("/login");
          return;
        }

        const ref = await fetchReferensiProdukApi(session.token);
        setDaftarKategori(ref.kategori);
        setDaftarSatuan(ref.satuan);

        if (isEdit && produkId) {
          const detail = await fetchDetailProdukApi(session.token, produkId);
          const p = detail.data;
          setKodeProduk(p.kode_produk);
          setNamaProduk(p.nama_produk);
          setKategoriId(p.kategori_id);
          setSatuanId(p.satuan_id);
          setHargaBeli(String(p.harga_beli));
          setHargaJual(String(p.harga_jual));
          setDeskripsi(p.deskripsi || "");
          setStokAwal(String(p.stok_produk?.stok_awal ?? 0));
          setStokSekarang(p.stok_produk?.stok_sekarang ?? 0);
          setStokMinimum(String(p.stok_produk?.stok_minimum ?? 5));
          setGambarServer(getStorageImageUrl(p.gambar_produk));
        } else {
          if (ref.kategori[0]) setKategoriId(ref.kategori[0].id);
          if (ref.satuan[0]) setSatuanId(ref.satuan[0].id);
        }
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : "Gagal memuat formulir produk.";
        Alert.alert("Error", msg);
      } finally {
        setLoadingInit(false);
      }
    };
    loadAwal();
  }, [isEdit, produkId]);

  const handlePilihGambar = async (source: "camera" | "gallery") => {
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Izin Kamera Ditolak",
          "Aktifkan izin kamera terlebih dahulu.",
        );
        return;
      }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Izin Galeri Ditolak",
          "Aktifkan izin galeri terlebih dahulu.",
        );
        return;
      }
    }

    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    };

    const res =
      source === "camera"
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);

    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];

    if (asset.fileSize && asset.fileSize > MAX_GAMBAR_BYTES) {
      Alert.alert(
        "Ukuran Terlalu Besar",
        "Maksimal gambar produk adalah 5 MB.",
      );
      return;
    }

    setGambarBaru({
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    });
  };

  const handleSimpanQuickAdd = async () => {
    if (!quickInput.trim() || !quickModal) return;
    setSavingQuick(true);
    try {
      const session = await getAuthSession();
      if (!session?.token) return;

      if (quickModal === "kategori") {
        const res = await createKategoriApi(session.token, quickInput.trim());
        setDaftarKategori((prev) => [...prev, res.kategori]);
        setKategoriId(res.kategori.id);
      } else {
        const res = await createSatuanApi(session.token, quickInput.trim());
        setDaftarSatuan((prev) => [...prev, res.satuan]);
        setSatuanId(res.satuan.id);
      }

      setQuickInput("");
      setQuickModal(null);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Gagal menambahkan data baru.";
      Alert.alert("Gagal", msg);
    } finally {
      setSavingQuick(false);
    }
  };

  const handleSimpanProduk = async () => {
    if (
      !kodeProduk.trim() ||
      !namaProduk.trim() ||
      !kategoriId ||
      !satuanId ||
      !hargaBeli.trim() ||
      !hargaJual.trim() ||
      (!isEdit && !stokAwal.trim())
    ) {
      Alert.alert(
        "Input Belum Lengkap",
        "Lengkapi seluruh kolom bertanda wajib.",
      );
      return;
    }

    setSaving(true);
    try {
      const session = await getAuthSession();
      if (!session?.token) {
        router.replace("/login");
        return;
      }

      const payload = {
        kode_produk: kodeProduk.trim(),
        nama_produk: namaProduk.trim(),
        kategori_id: kategoriId,
        satuan_id: satuanId,
        harga_beli: hargaBeli.trim(),
        harga_jual: hargaJual.trim(),
        stok_awal: stokAwal.trim(),
        stok_minimum: stokMinimum.trim() || "5",
        deskripsi: deskripsi.trim(),
        gambar: gambarBaru,
      };

      const res = isEdit
        ? await updateProdukApi(session.token, produkId, payload)
        : await createProdukApi(session.token, payload);

      Alert.alert("Berhasil", res.message, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Gagal menyimpan data produk.";
      Alert.alert("Simpan Gagal", msg);
    } finally {
      setSaving(false);
    }
  };

  const previewUri = gambarBaru?.uri || gambarServer;

  if (loadingInit) {
    return (
      <View
        style={[
          produkStyles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={produkStyles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{ title: isEdit ? "Edit Data Produk" : "Tambah Produk Baru" }}
      />

      <ScrollView
        contentContainerStyle={produkStyles.formScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Kartu 1: Gambar Produk */}
        <View style={produkStyles.formCard}>
          <Text style={produkStyles.cardSectionTitle}>
            Gambar Produk (Opsional)
          </Text>
          <View style={produkStyles.imagePreviewBox}>
            {previewUri ? (
              <Image
                source={{ uri: previewUri }}
                style={produkStyles.productThumbImg}
                contentFit="cover"
              />
            ) : (
              <Ionicons name="image-outline" size={44} color="#94A3B8" />
            )}
          </View>

          <View style={produkStyles.photoBtnRow}>
            <TouchableOpacity
              style={produkStyles.photoBtn}
              onPress={() => handlePilihGambar("camera")}
            >
              <Ionicons name="camera-outline" size={18} color="#2563EB" />
              <Text style={produkStyles.photoBtnText}>Kamera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={produkStyles.photoBtn}
              onPress={() => handlePilihGambar("gallery")}
            >
              <Ionicons name="images-outline" size={18} color="#2563EB" />
              <Text style={produkStyles.photoBtnText}>Galeri</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Kartu 2: Informasi Dasar & Quick-Add Kategori / Satuan */}
        <View style={produkStyles.formCard}>
          <Text style={produkStyles.cardSectionTitle}>Informasi Produk</Text>

          <View>
            <Text style={produkStyles.label}>Kode Produk *</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Contoh: PRD-001"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={kodeProduk}
              onChangeText={setKodeProduk}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Nama Produk *</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Contoh: Minyak Goreng 2L"
              placeholderTextColor="#94A3B8"
              value={namaProduk}
              onChangeText={setNamaProduk}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Kategori *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={produkStyles.chipScroll}
            >
              {daftarKategori.map((kat) => (
                <TouchableOpacity
                  key={kat.id}
                  style={[
                    produkStyles.chip,
                    kategoriId === kat.id && produkStyles.chipActive,
                  ]}
                  onPress={() => setKategoriId(kat.id)}
                >
                  <Text
                    style={[
                      produkStyles.chipText,
                      kategoriId === kat.id && produkStyles.chipTextActive,
                    ]}
                  >
                    {kat.nama_kategori}
                  </Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={produkStyles.chipAddQuick}
                onPress={() => {
                  setQuickInput("");
                  setQuickModal("kategori");
                }}
              >
                <Ionicons name="add" size={15} color="#059669" />
                <Text style={produkStyles.chipAddQuickText}>Baru</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          <View>
            <Text style={produkStyles.label}>Satuan *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={produkStyles.chipScroll}
            >
              {daftarSatuan.map((sat) => (
                <TouchableOpacity
                  key={sat.id}
                  style={[
                    produkStyles.chip,
                    satuanId === sat.id && produkStyles.chipActive,
                  ]}
                  onPress={() => setSatuanId(sat.id)}
                >
                  <Text
                    style={[
                      produkStyles.chipText,
                      satuanId === sat.id && produkStyles.chipTextActive,
                    ]}
                  >
                    {sat.nama_satuan}
                  </Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={produkStyles.chipAddQuick}
                onPress={() => {
                  setQuickInput("");
                  setQuickModal("satuan");
                }}
              >
                <Ionicons name="add" size={15} color="#059669" />
                <Text style={produkStyles.chipAddQuickText}>Baru</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>

        {/* Kartu 3: Harga & Stok Terpisah */}
        <View style={produkStyles.formCard}>
          <Text style={produkStyles.cardSectionTitle}>
            Harga & Pengaturan Stok
          </Text>

          <View style={produkStyles.rowTwoCol}>
            <View style={{ flex: 1 }}>
              <Text style={produkStyles.label}>Harga Beli (Rp) *</Text>
              <TextInput
                style={produkStyles.inputBox}
                placeholder="32000"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                value={hargaBeli}
                onChangeText={setHargaBeli}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={produkStyles.label}>Harga Jual (Rp) *</Text>
              <TextInput
                style={produkStyles.inputBox}
                placeholder="38000"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                value={hargaJual}
                onChangeText={setHargaJual}
              />
            </View>
          </View>

          {isEdit ? (
            <View style={produkStyles.lockedStockBox}>
              <View style={produkStyles.lockedStockHeader}>
                <Ionicons name="lock-closed" size={16} color="#475569" />
                <Text style={produkStyles.lockedStockTitle}>
                  Data Stok Terkunci (Read-Only)
                </Text>
              </View>
              <Text style={produkStyles.lockedStockValue}>
                Stok Awal: {stokAwal} • Stok Sekarang: {stokSekarang}
              </Text>
              <Text style={produkStyles.lockedStockNote}>
                Perubahan jumlah stok dilakukan melalui menu Barang Masuk,
                Barang Keluar, atau Transaksi Kasir.
              </Text>
            </View>
          ) : null}

          <View style={produkStyles.rowTwoCol}>
            {!isEdit && (
              <View style={{ flex: 1 }}>
                <Text style={produkStyles.label}>Stok Awal *</Text>
                <TextInput
                  style={produkStyles.inputBox}
                  placeholder="20"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  value={stokAwal}
                  onChangeText={setStokAwal}
                />
              </View>
            )}

            <View style={{ flex: 1 }}>
              <Text style={produkStyles.label}>Batas Stok Minimum</Text>
              <TextInput
                style={produkStyles.inputBox}
                placeholder="5"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                value={stokMinimum}
                onChangeText={setStokMinimum}
              />
            </View>
          </View>

          <View>
            <Text style={produkStyles.label}>Deskripsi (Opsional)</Text>
            <TextInput
              style={produkStyles.textAreaBox}
              placeholder="Catatan tambahan produk..."
              placeholderTextColor="#94A3B8"
              multiline
              value={deskripsi}
              onChangeText={setDeskripsi}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            produkStyles.submitButton,
            saving && produkStyles.submitButtonDisabled,
          ]}
          activeOpacity={0.85}
          disabled={saving}
          onPress={handleSimpanProduk}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#FFFFFF" />
              <Text style={produkStyles.submitButtonText}>
                {isEdit
                  ? "Simpan Perubahan Produk"
                  : "Simpan Produk & Stok Awal"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Popup Modal Tambah Cepat Kategori / Satuan */}
      <Modal
        visible={quickModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setQuickModal(null)}
      >
        <View style={produkStyles.modalBackdrop}>
          <View style={produkStyles.modalCard}>
            <Text style={produkStyles.modalTitle}>
              {quickModal === "kategori"
                ? "Tambah Kategori Baru"
                : "Tambah Satuan Baru"}
            </Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder={
                quickModal === "kategori"
                  ? "Contoh: Alat Tulis"
                  : "Contoh: renceng / liter"
              }
              placeholderTextColor="#94A3B8"
              value={quickInput}
              onChangeText={setQuickInput}
              autoFocus
            />
            <View style={produkStyles.modalActions}>
              <TouchableOpacity
                style={produkStyles.modalBtnCancel}
                onPress={() => setQuickModal(null)}
                disabled={savingQuick}
              >
                <Text style={{ fontWeight: "700", color: "#475569" }}>
                  Batal
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={produkStyles.modalBtnSave}
                onPress={handleSimpanQuickAdd}
                disabled={savingQuick}
              >
                {savingQuick ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={{ fontWeight: "700", color: "#FFFFFF" }}>
                    Simpan
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

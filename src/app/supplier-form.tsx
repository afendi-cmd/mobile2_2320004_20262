import { getAuthSession } from "@/services/authService";
import {
  createSupplierApi,
  fetchDetailSupplierApi,
  updateSupplierApi,
} from "@/services/masterDataService";
import { produkStyles } from "@/styles/produkStyles";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function SupplierFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const itemId = Number(id);

  const [loadingInit, setLoadingInit] = useState(true);
  const [saving, setSaving] = useState(false);

  const [kodeSupplier, setKodeSupplier] = useState("");
  const [namaSupplier, setNamaSupplier] = useState("");
  const [namaKontak, setNamaKontak] = useState("");
  const [noHp, setNoHp] = useState("");
  const [email, setEmail] = useState("");
  const [alamat, setAlamat] = useState("");

  useEffect(() => {
    const loadAwal = async () => {
      try {
        const session = await getAuthSession();
        if (!session?.token) {
          router.replace("/login");
          return;
        }
        if (isEdit && itemId) {
          const res = await fetchDetailSupplierApi(session.token, itemId);
          setKodeSupplier(res.data.kode_supplier);
          setNamaSupplier(res.data.nama_supplier);
          setNamaKontak(res.data.nama_kontak || "");
          setNoHp(res.data.no_hp);
          setEmail(res.data.email || "");
          setAlamat(res.data.alamat || "");
        }
      } catch (error) {
        Alert.alert(
          "Error",
          error instanceof Error
            ? error.message
            : "Gagal memuat form supplier.",
        );
      } finally {
        setLoadingInit(false);
      }
    };
    loadAwal();
  }, [isEdit, itemId]);

  const handleSimpan = async () => {
    if (!kodeSupplier.trim() || !namaSupplier.trim() || !noHp.trim()) {
      Alert.alert(
        "Input Belum Lengkap",
        "Kode supplier, nama supplier, dan nomor HP wajib diisi.",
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
        kode_supplier: kodeSupplier.trim(),
        nama_supplier: namaSupplier.trim(),
        nama_kontak: namaKontak.trim(),
        no_hp: noHp.trim(),
        email: email.trim(),
        alamat: alamat.trim(),
      };

      const res = isEdit
        ? await updateSupplierApi(session.token, itemId, payload)
        : await createSupplierApi(session.token, payload);

      Alert.alert("Berhasil", res.message, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert(
        "Simpan Gagal",
        error instanceof Error ? error.message : "Gagal menyimpan supplier.",
      );
    } finally {
      setSaving(false);
    }
  };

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
        options={{ title: isEdit ? "Edit Supplier" : "Tambah Supplier" }}
      />

      <ScrollView
        contentContainerStyle={produkStyles.formScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={produkStyles.formCard}>
          <Text style={produkStyles.cardSectionTitle}>Informasi Supplier</Text>

          <View>
            <Text style={produkStyles.label}>Kode Supplier *</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Contoh: SUP-001"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={kodeSupplier}
              onChangeText={setKodeSupplier}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>
              Nama Perusahaan / Distributor *
            </Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Nama supplier"
              placeholderTextColor="#94A3B8"
              value={namaSupplier}
              onChangeText={setNamaSupplier}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Nama Kontak / Sales (PIC)</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Nama narahubung"
              placeholderTextColor="#94A3B8"
              value={namaKontak}
              onChangeText={setNamaKontak}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Nomor HP / WhatsApp *</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="081234567890"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={noHp}
              onChangeText={setNoHp}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Email Resmi (Opsional)</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="sales@supplier.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>
              Alamat Kantor / Gudang (Opsional)
            </Text>
            <TextInput
              style={produkStyles.textAreaBox}
              placeholder="Alamat supplier..."
              placeholderTextColor="#94A3B8"
              multiline
              value={alamat}
              onChangeText={setAlamat}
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
          onPress={handleSimpan}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#FFFFFF" />
              <Text style={produkStyles.submitButtonText}>
                {isEdit ? "Simpan Perubahan" : "Simpan Supplier"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

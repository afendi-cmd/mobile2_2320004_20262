import { getAuthSession } from "@/services/authService";
import {
  createPelangganApi,
  fetchDetailPelangganApi,
  updatePelangganApi,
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

export default function PelangganFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const itemId = Number(id);

  const [loadingInit, setLoadingInit] = useState(true);
  const [saving, setSaving] = useState(false);

  const [kodePelanggan, setKodePelanggan] = useState("");
  const [namaPelanggan, setNamaPelanggan] = useState("");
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
          const res = await fetchDetailPelangganApi(session.token, itemId);
          setKodePelanggan(res.data.kode_pelanggan);
          setNamaPelanggan(res.data.nama_pelanggan);
          setNoHp(res.data.no_hp || "");
          setEmail(res.data.email || "");
          setAlamat(res.data.alamat || "");
        }
      } catch (error) {
        Alert.alert(
          "Error",
          error instanceof Error
            ? error.message
            : "Gagal memuat form pelanggan.",
        );
      } finally {
        setLoadingInit(false);
      }
    };
    loadAwal();
  }, [isEdit, itemId]);

  const handleSimpan = async () => {
    if (!kodePelanggan.trim() || !namaPelanggan.trim()) {
      Alert.alert(
        "Input Belum Lengkap",
        "Kode dan nama pelanggan wajib diisi.",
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
        kode_pelanggan: kodePelanggan.trim(),
        nama_pelanggan: namaPelanggan.trim(),
        no_hp: noHp.trim(),
        email: email.trim(),
        alamat: alamat.trim(),
      };

      const res = isEdit
        ? await updatePelangganApi(session.token, itemId, payload)
        : await createPelangganApi(session.token, payload);

      Alert.alert("Berhasil", res.message, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert(
        "Simpan Gagal",
        error instanceof Error ? error.message : "Gagal menyimpan pelanggan.",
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
        options={{ title: isEdit ? "Edit Pelanggan" : "Tambah Pelanggan" }}
      />

      <ScrollView
        contentContainerStyle={produkStyles.formScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={produkStyles.formCard}>
          <Text style={produkStyles.cardSectionTitle}>Informasi Pelanggan</Text>

          <View>
            <Text style={produkStyles.label}>Kode Pelanggan *</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Contoh: PLG-001"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={kodePelanggan}
              onChangeText={setKodePelanggan}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Nama Lengkap Pelanggan *</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="Nama pelanggan / member"
              placeholderTextColor="#94A3B8"
              value={namaPelanggan}
              onChangeText={setNamaPelanggan}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Nomor HP / WhatsApp</Text>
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
            <Text style={produkStyles.label}>Alamat Email (Opsional)</Text>
            <TextInput
              style={produkStyles.inputBox}
              placeholder="pelanggan@email.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View>
            <Text style={produkStyles.label}>Alamat (Opsional)</Text>
            <TextInput
              style={produkStyles.textAreaBox}
              placeholder="Alamat tempat tinggal / pengiriman..."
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
                {isEdit ? "Simpan Perubahan" : "Simpan Pelanggan"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

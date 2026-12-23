import { getAuthSession } from "@/services/authService";
import {
  deleteSupplierApi,
  fetchSupplierApi,
  SupplierData,
} from "@/services/masterDataService";
import { produkStyles } from "@/styles/produkStyles";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function SupplierScreen() {
  const [items, setItems] = useState<SupplierData[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (q: string, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const session = await getAuthSession();
      if (!session?.token) {
        router.replace("/login");
        return;
      }
      const res = await fetchSupplierApi(session.token, q);
      setItems(res.data);
    } catch (error) {
      Alert.alert(
        "Kesalahan",
        error instanceof Error ? error.message : "Gagal memuat data supplier.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(search);
    }, [loadData, search]),
  );

  const handleHapus = (item: SupplierData) => {
    Alert.alert(
      "Hapus Supplier",
      `Yakin ingin menghapus supplier "${item.nama_supplier}"?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              const session = await getAuthSession();
              if (!session?.token) return;
              await deleteSupplierApi(session.token, item.id);
              loadData(search);
            } catch (error) {
              Alert.alert(
                "Gagal",
                error instanceof Error
                  ? error.message
                  : "Gagal menghapus supplier.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <View style={produkStyles.container}>
      <View style={produkStyles.headerSection}>
        <View style={produkStyles.kpiCardBlue}>
          <Text style={produkStyles.kpiLabel}>Total Supplier</Text>
          <Text style={produkStyles.kpiValueBlue}>{items.length} Pemasok</Text>
        </View>

        <View style={produkStyles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={produkStyles.searchInput}
            placeholder="Cari kode, nama supplier, PIC, atau HP..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={produkStyles.emptyBox}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={produkStyles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(search, true)}
              colors={["#2563EB"]}
            />
          }
          renderItem={({ item }) => (
            <View style={produkStyles.productCard}>
              <View style={produkStyles.productBody}>
                <View style={produkStyles.topMetaRow}>
                  <View style={produkStyles.codeBadge}>
                    <Text style={produkStyles.codeBadgeText}>
                      {item.kode_supplier}
                    </Text>
                  </View>
                </View>
                <Text style={produkStyles.productTitle}>
                  {item.nama_supplier}
                </Text>
                <Text style={produkStyles.productCategory}>
                  PIC: {item.nama_kontak || "-"} • HP: {item.no_hp}
                </Text>
                <Text style={produkStyles.productCategory} numberOfLines={2}>
                  Alamat: {item.alamat || "-"}
                </Text>

                <View style={produkStyles.bottomActionRow}>
                  <View />
                  <View style={produkStyles.actionButtons}>
                    <TouchableOpacity
                      style={produkStyles.btnEdit}
                      onPress={() =>
                        router.push({
                          pathname: "/supplier-form",
                          params: { id: String(item.id) },
                        } as never)
                      }
                    >
                      <Ionicons
                        name="create-outline"
                        size={17}
                        color="#2563EB"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={produkStyles.btnDelete}
                      onPress={() => handleHapus(item)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={17}
                        color="#DC2626"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={produkStyles.emptyBox}>
              <Ionicons name="business-outline" size={44} color="#94A3B8" />
              <Text style={produkStyles.emptyTitle}>Belum ada supplier</Text>
              <Text style={produkStyles.emptySubtitle}>
                {/* Tekan tombol "+ Tambah" untuk menambahkan data pemasok. */}
              </Text>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={produkStyles.fabButton}
        activeOpacity={0.85}
        onPress={() => router.push("/supplier-form" as never)}
      >
        <Ionicons name="add" size={22} color="#FFFFFF" />
        <Text style={produkStyles.fabText}>Tambah</Text>
      </TouchableOpacity>
    </View>
  );
}

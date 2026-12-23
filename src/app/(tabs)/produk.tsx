import { getStorageImageUrl } from "@/config/api";
import { getAuthSession } from "@/services/authService";
import {
  deleteProdukApi,
  fetchProdukApi,
  fetchReferensiProdukApi,
  formatRupiah,
  KategoriData,
  ProdukData,
} from "@/services/produkService";
import { produkStyles } from "@/styles/produkStyles";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ProdukScreen() {
  const [daftarProduk, setDaftarProduk] = useState<ProdukData[]>([]);
  const [daftarKategori, setDaftarKategori] = useState<KategoriData[]>([]);
  const [ringkasan, setRingkasan] = useState({
    total_produk: 0,
    stok_menipis: 0,
  });
  const [search, setSearch] = useState("");
  const [selectedKategoriId, setSelectedKategoriId] = useState<number | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (kataCari: string, kategoriId: number | null, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const session = await getAuthSession();
        if (!session?.token) {
          router.replace("/login");
          return;
        }
        const [resProduk, resRef] = await Promise.all([
          fetchProdukApi(session.token, kataCari, kategoriId),
          fetchReferensiProdukApi(session.token),
        ]);
        setDaftarProduk(resProduk.data);
        setRingkasan(resProduk.ringkasan);
        setDaftarKategori(resRef.kategori);
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : "Gagal memuat katalog produk.";
        Alert.alert("Terjadi Kesalahan", msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  // Otomatis refresh setiap kali kembali dari halaman Form Tambah/Edit
  useFocusEffect(
    useCallback(() => {
      loadData(search, selectedKategoriId);
    }, [loadData, search, selectedKategoriId]),
  );

  const handleHapus = (item: ProdukData) => {
    Alert.alert(
      "Hapus Produk",
      `Yakin ingin menghapus "${item.nama_produk}" beserta data stoknya?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              const session = await getAuthSession();
              if (!session?.token) return;
              await deleteProdukApi(session.token, item.id);
              loadData(search, selectedKategoriId);
            } catch (error) {
              const msg =
                error instanceof Error
                  ? error.message
                  : "Gagal menghapus produk.";
              Alert.alert("Hapus Gagal", msg);
            }
          },
        },
      ],
    );
  };

  const renderItemProduk = ({ item }: { item: ProdukData }) => {
    const imgUrl = getStorageImageUrl(item.gambar_produk);
    const stokSekarang = item.stok_produk?.stok_sekarang ?? 0;
    const stokMin = item.stok_produk?.stok_minimum ?? 5;
    const isHabis = stokSekarang <= 0;
    const isMenipis = stokSekarang > 0 && stokSekarang <= stokMin;

    return (
      <View style={produkStyles.productCard}>
        <View style={produkStyles.productThumb}>
          {imgUrl ? (
            <Image
              source={{ uri: imgUrl }}
              style={produkStyles.productThumbImg}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <Ionicons name="cube-outline" size={30} color="#2563EB" />
          )}
        </View>

        <View style={produkStyles.productBody}>
          <View style={produkStyles.topMetaRow}>
            <View style={produkStyles.codeBadge}>
              <Text style={produkStyles.codeBadgeText}>{item.kode_produk}</Text>
            </View>
            <View
              style={
                isHabis
                  ? produkStyles.stockBadgeRed
                  : isMenipis
                    ? produkStyles.stockBadgeAmber
                    : produkStyles.stockBadgeGreen
              }
            >
              <Text
                style={
                  isHabis
                    ? produkStyles.stockTextRed
                    : isMenipis
                      ? produkStyles.stockTextAmber
                      : produkStyles.stockTextGreen
                }
              >
                {isHabis
                  ? "Stok Habis"
                  : `Stok: ${stokSekarang} ${item.satuan?.nama_satuan || ""}`}
              </Text>
            </View>
          </View>

          <Text style={produkStyles.productTitle} numberOfLines={1}>
            {item.nama_produk}
          </Text>
          <Text style={produkStyles.productCategory}>
            {item.kategori?.nama_kategori || "-"} • Stok Awal:{" "}
            {item.stok_produk?.stok_awal ?? 0}
          </Text>

          <View style={produkStyles.bottomActionRow}>
            <View>
              <Text style={produkStyles.priceSell}>
                {formatRupiah(item.harga_jual)}
              </Text>
              <Text style={produkStyles.priceBuy}>
                Modal: {formatRupiah(item.harga_beli)}
              </Text>
            </View>

            <View style={produkStyles.actionButtons}>
              <TouchableOpacity
                style={produkStyles.btnEdit}
                onPress={() =>
                  router.push({
                    pathname: "/produk-form",
                    params: { id: String(item.id) },
                  } as never)
                }
              >
                <Ionicons name="create-outline" size={17} color="#2563EB" />
              </TouchableOpacity>

              <TouchableOpacity
                style={produkStyles.btnDelete}
                onPress={() => handleHapus(item)}
              >
                <Ionicons name="trash-outline" size={17} color="#DC2626" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={produkStyles.container}>
      {/* Header KPI + Pencarian + Filter Kategori */}
      <View style={produkStyles.headerSection}>
        <View style={produkStyles.kpiRow}>
          <View style={produkStyles.kpiCardBlue}>
            <Text style={produkStyles.kpiLabel}>Total Produk</Text>
            <Text style={produkStyles.kpiValueBlue}>
              {ringkasan.total_produk} Item
            </Text>
          </View>
          <View style={produkStyles.kpiCardAmber}>
            <Text style={produkStyles.kpiLabel}>Stok Menipis</Text>
            <Text style={produkStyles.kpiValueAmber}>
              {ringkasan.stok_menipis} Item
            </Text>
          </View>
        </View>

        <View style={produkStyles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={produkStyles.searchInput}
            placeholder="Cari nama atau kode produk..."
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={produkStyles.chipScroll}
        >
          <TouchableOpacity
            style={[
              produkStyles.chip,
              selectedKategoriId === null && produkStyles.chipActive,
            ]}
            onPress={() => setSelectedKategoriId(null)}
          >
            <Text
              style={[
                produkStyles.chipText,
                selectedKategoriId === null && produkStyles.chipTextActive,
              ]}
            >
              Semua
            </Text>
          </TouchableOpacity>

          {daftarKategori.map((kat) => (
            <TouchableOpacity
              key={kat.id}
              style={[
                produkStyles.chip,
                selectedKategoriId === kat.id && produkStyles.chipActive,
              ]}
              onPress={() => setSelectedKategoriId(kat.id)}
            >
              <Text
                style={[
                  produkStyles.chipText,
                  selectedKategoriId === kat.id && produkStyles.chipTextActive,
                ]}
              >
                {kat.nama_kategori}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={produkStyles.emptyBox}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <FlatList
          data={daftarProduk}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItemProduk}
          contentContainerStyle={produkStyles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(search, selectedKategoriId, true)}
              colors={["#2563EB"]}
            />
          }
          ListEmptyComponent={
            <View style={produkStyles.emptyBox}>
              <Ionicons name="cube-outline" size={44} color="#94A3B8" />
              <Text style={produkStyles.emptyTitle}>Belum ada produk</Text>
              <Text style={produkStyles.emptySubtitle}>
                {/* Tekan tombol "+ Tambah" di kanan bawah untuk menambahkan barang. */}
              </Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button Tambah Produk */}
      <TouchableOpacity
        style={produkStyles.fabButton}
        activeOpacity={0.85}
        onPress={() => router.push("/produk-form" as never)}
      >
        <Ionicons name="add" size={22} color="#FFFFFF" />
        <Text style={produkStyles.fabText}>Tambah</Text>
      </TouchableOpacity>
    </View>
  );
}

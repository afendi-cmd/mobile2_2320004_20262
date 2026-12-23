import { API_ENDPOINTS } from "@/config/api";
import { File } from "expo-file-system";
import { Platform } from "react-native";

export interface KategoriData {
  id: number;
  nama_kategori: string;
}

export interface SatuanData {
  id: number;
  nama_satuan: string;
}

export interface StokProdukData {
  id: number;
  produk_id: number;
  stok_awal: number;
  stok_sekarang: number;
  stok_minimum: number;
}

export interface ProdukData {
  id: number;
  kode_produk: string;
  nama_produk: string;
  kategori_id: number;
  satuan_id: number;
  harga_beli: number;
  harga_jual: number;
  gambar_produk: string | null;
  deskripsi: string | null;
  kategori?: KategoriData;
  satuan?: SatuanData;
  stok_produk?: StokProdukData;
}

export interface ProdukListResponse {
  success: boolean;
  data: ProdukData[];
  ringkasan: {
    total_produk: number;
    stok_menipis: number;
  };
}

export interface ProdukReferensiResponse {
  success: boolean;
  kategori: KategoriData[];
  satuan: SatuanData[];
}

export interface GambarAssetInput {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}

export interface ProdukFormPayload {
  kode_produk: string;
  nama_produk: string;
  kategori_id: number;
  satuan_id: number;
  harga_beli: string;
  harga_jual: string;
  stok_awal?: string;
  stok_minimum?: string;
  deskripsi?: string;
  gambar?: GambarAssetInput | null;
}

export function formatRupiah(nominal: number): string {
  return "Rp " + Number(nominal || 0).toLocaleString("id-ID");
}

async function handleProdukResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (data?.errors) {
      const firstKey = Object.keys(data.errors)[0];
      const firstMsg = data.errors[firstKey]?.[0];
      if (firstMsg) throw new Error(firstMsg);
    }
    throw new Error(
      data?.message || `Permintaan gagal (HTTP ${response.status}).`,
    );
  }
  return data as T;
}

async function appendGambarToFormData(
  formData: FormData,
  field: string,
  asset: GambarAssetInput,
) {
  if (Platform.OS === "web") {
    const ext =
      asset.mimeType === "image/png"
        ? "png"
        : asset.mimeType === "image/webp"
          ? "webp"
          : "jpg";
    const fileName = asset.fileName || `produk_${Date.now()}.${ext}`;
    const res = await fetch(asset.uri);
    const blob = await res.blob();
    formData.append(field, blob, fileName);
  } else {
    const file = new File(asset.uri);
    formData.append(field, file);
  }
}

// 1. Ambil Referensi Kategori & Satuan
export async function fetchReferensiProdukApi(
  token: string,
): Promise<ProdukReferensiResponse> {
  const response = await fetch(API_ENDPOINTS.PRODUK_REFERENSI, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return await handleProdukResponse<ProdukReferensiResponse>(response);
}

// 2. Quick-Add Kategori Baru
export async function createKategoriApi(
  token: string,
  namaKategori: string,
): Promise<{ success: boolean; message: string; kategori: KategoriData }> {
  const response = await fetch(API_ENDPOINTS.KATEGORI, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ nama_kategori: namaKategori }),
  });
  return await handleProdukResponse(response);
}

// 3. Quick-Add Satuan Baru
export async function createSatuanApi(
  token: string,
  namaSatuan: string,
): Promise<{ success: boolean; message: string; satuan: SatuanData }> {
  const response = await fetch(API_ENDPOINTS.SATUAN, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ nama_satuan: namaSatuan }),
  });
  return await handleProdukResponse(response);
}

// 4. Ambil Daftar Produk (Cari + Filter Kategori)
export async function fetchProdukApi(
  token: string,
  search = "",
  kategoriId?: number | null,
): Promise<ProdukListResponse> {
  const params = new URLSearchParams();
  if (search.trim()) params.append("search", search.trim());
  if (kategoriId) params.append("kategori_id", String(kategoriId));

  const query = params.toString();
  const url = query ? `${API_ENDPOINTS.PRODUK}?${query}` : API_ENDPOINTS.PRODUK;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return await handleProdukResponse<ProdukListResponse>(response);
}

// 5. Ambil Detail 1 Produk (Untuk Mode Edit)
export async function fetchDetailProdukApi(
  token: string,
  id: number,
): Promise<{ success: boolean; data: ProdukData }> {
  const response = await fetch(`${API_ENDPOINTS.PRODUK}/${id}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return await handleProdukResponse(response);
}

// 6. Tambah Produk Baru + Stok Awal
export async function createProdukApi(
  token: string,
  payload: ProdukFormPayload,
): Promise<{ success: boolean; message: string; data: ProdukData }> {
  const formData = new FormData();
  formData.append("kode_produk", payload.kode_produk);
  formData.append("nama_produk", payload.nama_produk);
  formData.append("kategori_id", String(payload.kategori_id));
  formData.append("satuan_id", String(payload.satuan_id));
  formData.append("harga_beli", payload.harga_beli);
  formData.append("harga_jual", payload.harga_jual);
  formData.append("stok_awal", payload.stok_awal || "0");
  formData.append("stok_minimum", payload.stok_minimum || "5");
  if (payload.deskripsi?.trim()) {
    formData.append("deskripsi", payload.deskripsi.trim());
  }
  if (payload.gambar) {
    await appendGambarToFormData(formData, "gambar_produk", payload.gambar);
  }

  const response = await fetch(API_ENDPOINTS.PRODUK, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  return await handleProdukResponse(response);
}

// 7. Perbarui Master Produk & Stok Minimum (POST + _method=PUT)
export async function updateProdukApi(
  token: string,
  id: number,
  payload: ProdukFormPayload,
): Promise<{ success: boolean; message: string; data: ProdukData }> {
  const formData = new FormData();
  formData.append("_method", "PUT");
  formData.append("kode_produk", payload.kode_produk);
  formData.append("nama_produk", payload.nama_produk);
  formData.append("kategori_id", String(payload.kategori_id));
  formData.append("satuan_id", String(payload.satuan_id));
  formData.append("harga_beli", payload.harga_beli);
  formData.append("harga_jual", payload.harga_jual);
  formData.append("stok_minimum", payload.stok_minimum || "5");
  if (payload.deskripsi?.trim()) {
    formData.append("deskripsi", payload.deskripsi.trim());
  }
  if (payload.gambar) {
    await appendGambarToFormData(formData, "gambar_produk", payload.gambar);
  }

  const response = await fetch(`${API_ENDPOINTS.PRODUK}/${id}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  return await handleProdukResponse(response);
}

// 8. Hapus Produk
export async function deleteProdukApi(
  token: string,
  id: number,
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_ENDPOINTS.PRODUK}/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return await handleProdukResponse(response);
}

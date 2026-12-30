import { API_ENDPOINTS } from "@/config/api";

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  has_more: boolean;
}

export interface BarangMasukSupplierRef {
  id: number;
  kode_supplier: string;
  nama_supplier: string;
  nama_kontak?: string | null;
  no_hp?: string;
  alamat?: string | null;
}

export interface BarangMasukProdukRef {
  id: number;
  kode_produk: string;
  nama_produk: string;
  kategori_id: number;
  satuan_id: number;
  harga_beli: number;
  harga_jual: number;
  gambar_produk: string | null;
  kategori?: { id: number; nama_kategori: string };
  satuan?: { id: number; nama_satuan: string };
  stok_produk?: {
    id: number;
    produk_id: number;
    stok_sekarang: number;
    stok_minimum: number;
  };
}

export interface BarangMasukDetailItem {
  id: number;
  barang_masuk_id: number;
  produk_id: number;
  jumlah: number;
  harga_beli: number;
  subtotal: number;
  produk?: {
    id: number;
    kode_produk: string;
    nama_produk: string;
    harga_beli: number;
    gambar_produk?: string | null;
    satuan?: { id: number; nama_satuan: string };
  };
}

export interface BarangMasukData {
  id: number;
  no_faktur: string;
  tanggal_masuk: string;
  supplier_id: number;
  user_id: number;
  total_item: number;
  total_harga: number;
  keterangan: string | null;
  details_count?: number;
  supplier?: BarangMasukSupplierRef;
  user?: { id: number; name: string };
  details?: BarangMasukDetailItem[];
  created_at?: string;
}

export interface BarangMasukReferensiResponse {
  success: boolean;
  tanggal_hari_ini: string;
  no_faktur_otomatis: string;
  supplier: BarangMasukSupplierRef[];
  produk: BarangMasukProdukRef[];
}

export interface BarangMasukListResponse {
  success: boolean;
  data: BarangMasukData[];
  pagination: PaginationMeta;
  ringkasan: {
    total_transaksi: number;
    total_nilai: number;
    transaksi_hari_ini: number;
  };
}

export interface BarangMasukDetailResponse {
  success: boolean;
  message?: string;
  data: BarangMasukData;
}

export interface BarangMasukStorePayload {
  no_faktur: string;
  tanggal_masuk: string;
  supplier_id: number;
  keterangan?: string;
  items: {
    produk_id: number;
    jumlah: number;
    harga_beli: number;
  }[];
}

export function formatTanggalIndo(dateStr?: string): string {
  if (!dateStr) return "-";
  const clean = dateStr.slice(0, 10);
  const [year, month, day] = clean.split("-");
  const bulan = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const monthIdx = Number(month) - 1;
  if (!year || !day || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${day} ${bulan[monthIdx]} ${year}`;
}

async function handleApiResponse<T>(response: Response): Promise<T> {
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

export async function fetchBarangMasukReferensiApi(
  token: string,
): Promise<BarangMasukReferensiResponse> {
  const response = await fetch(API_ENDPOINTS.BARANG_MASUK_REFERENSI, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleApiResponse<BarangMasukReferensiResponse>(response);
}

export async function fetchBarangMasukApi(
  token: string,
  search = "",
  page = 1,
  perPage = 15,
): Promise<BarangMasukListResponse> {
  const params = new URLSearchParams();
  if (search.trim()) params.append("search", search.trim());
  params.append("page", String(page));
  params.append("per_page", String(perPage));

  const response = await fetch(
    `${API_ENDPOINTS.BARANG_MASUK}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  return handleApiResponse<BarangMasukListResponse>(response);
}

export async function createBarangMasukApi(
  token: string,
  payload: BarangMasukStorePayload,
): Promise<BarangMasukDetailResponse> {
  const response = await fetch(API_ENDPOINTS.BARANG_MASUK, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleApiResponse<BarangMasukDetailResponse>(response);
}

export async function updateBarangMasukApi(
  token: string,
  id: number,
  payload: BarangMasukStorePayload,
): Promise<BarangMasukDetailResponse> {
  const response = await fetch(`${API_ENDPOINTS.BARANG_MASUK}/${id}`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleApiResponse<BarangMasukDetailResponse>(response);
}

export async function fetchBarangMasukByIdApi(
  token: string,
  id: number,
): Promise<BarangMasukDetailResponse> {
  const response = await fetch(`${API_ENDPOINTS.BARANG_MASUK}/${id}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleApiResponse<BarangMasukDetailResponse>(response);
}

export async function deleteBarangMasukApi(
  token: string,
  id: number,
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_ENDPOINTS.BARANG_MASUK}/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleApiResponse<{ success: boolean; message: string }>(response);
}

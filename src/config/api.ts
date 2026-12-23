// Ganti alamat IP ini dengan IPv4 laptop Anda (cek lewat perintah 'ipconfig' di CMD)
// Pastikan HP dan Laptop terhubung ke jaringan Wi-Fi yang sama.
export const API_BASE_URL = "http://192.168.1.115:8000/api";
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");
export const API_ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/login`,
  REGISTER: `${API_BASE_URL}/register`,
  PROFILE: `${API_BASE_URL}/profile`,

  UPDATE_PROFILE: `${API_BASE_URL}/profile`,
  UPDATE_PASSWORD: `${API_BASE_URL}/profile/password`,
  UPDATE_PHOTO: `${API_BASE_URL}/profile/photo`,

  PRODUK: `${API_BASE_URL}/produk`,
  PRODUK_REFERENSI: `${API_BASE_URL}/produk/referensi`,
  KATEGORI: `${API_BASE_URL}/kategori`,
  SATUAN: `${API_BASE_URL}/satuan`,

  PELANGGAN: `${API_BASE_URL}/pelanggan`,
  SUPPLIER: `${API_BASE_URL}/supplier`,

  BARANG_MASUK: `${API_BASE_URL}/barang-masuk`,
  BARANG_MASUK_REFERENSI: `${API_BASE_URL}/barang-masuk/referensi`,

  LOGOUT: `${API_BASE_URL}/logout`,
};

export function getStorageImageUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${API_ORIGIN}/storage/${path.replace(/^\/+/, "")}`;
}

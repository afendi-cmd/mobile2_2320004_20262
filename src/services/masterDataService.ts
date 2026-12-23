import { API_ENDPOINTS } from "@/config/api";

export interface PelangganData {
  id: number;
  kode_pelanggan: string;
  nama_pelanggan: string;
  no_hp: string | null;
  email: string | null;
  alamat: string | null;
}

export interface SupplierData {
  id: number;
  kode_supplier: string;
  nama_supplier: string;
  nama_kontak: string | null;
  no_hp: string;
  email: string | null;
  alamat: string | null;
}

export interface PelangganPayload {
  kode_pelanggan: string;
  nama_pelanggan: string;
  no_hp?: string;
  email?: string;
  alamat?: string;
}

export interface SupplierPayload {
  kode_supplier: string;
  nama_supplier: string;
  nama_kontak?: string;
  no_hp: string;
  email?: string;
  alamat?: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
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

// --- PELANGGAN ---
export async function fetchPelangganApi(
  token: string,
  search = "",
): Promise<{
  success: boolean;
  data: PelangganData[];
  ringkasan?: { total_pelanggan: number };
}> {
  const params = new URLSearchParams();
  if (search.trim()) params.append("search", search.trim());
  const qs = params.toString();
  const url = qs ? `${API_ENDPOINTS.PELANGGAN}?${qs}` : API_ENDPOINTS.PELANGGAN;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
}

export async function fetchDetailPelangganApi(
  token: string,
  id: number,
): Promise<{ success: boolean; data: PelangganData }> {
  const res = await fetch(`${API_ENDPOINTS.PELANGGAN}/${id}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
}

export async function createPelangganApi(
  token: string,
  payload: PelangganPayload,
): Promise<{ success: boolean; message: string; data: PelangganData }> {
  const res = await fetch(API_ENDPOINTS.PELANGGAN, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function updatePelangganApi(
  token: string,
  id: number,
  payload: PelangganPayload,
): Promise<{ success: boolean; message: string; data: PelangganData }> {
  const res = await fetch(`${API_ENDPOINTS.PELANGGAN}/${id}`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function deletePelangganApi(
  token: string,
  id: number,
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_ENDPOINTS.PELANGGAN}/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
}

// --- SUPPLIER ---
export async function fetchSupplierApi(
  token: string,
  search = "",
): Promise<{
  success: boolean;
  data: SupplierData[];
  ringkasan?: { total_supplier: number };
}> {
  const params = new URLSearchParams();
  if (search.trim()) params.append("search", search.trim());
  const qs = params.toString();
  const url = qs ? `${API_ENDPOINTS.SUPPLIER}?${qs}` : API_ENDPOINTS.SUPPLIER;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
}

export async function fetchDetailSupplierApi(
  token: string,
  id: number,
): Promise<{ success: boolean; data: SupplierData }> {
  const res = await fetch(`${API_ENDPOINTS.SUPPLIER}/${id}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
}

export async function createSupplierApi(
  token: string,
  payload: SupplierPayload,
): Promise<{ success: boolean; message: string; data: SupplierData }> {
  const res = await fetch(API_ENDPOINTS.SUPPLIER, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function updateSupplierApi(
  token: string,
  id: number,
  payload: SupplierPayload,
): Promise<{ success: boolean; message: string; data: SupplierData }> {
  const res = await fetch(`${API_ENDPOINTS.SUPPLIER}/${id}`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function deleteSupplierApi(
  token: string,
  id: number,
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_ENDPOINTS.SUPPLIER}/${id}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
}

import { Stack } from "expo-router";
export default function RootLayout() {
  return (
    <Stack>
      {/* Layar pembuka & autentikasi menggunakan tampilan full-screen modern */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      {/* Grup Bottom Navigation (5 Tab) setelah berhasil login */}
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="produk-form"
        options={{
          title: "Form Data Produk",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="pelanggan-form"
        options={{
          title: "Form Data Pelanggan",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="supplier"
        options={{
          title: "Data Supplier",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="supplier-form"
        options={{
          title: "Form Supplier",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="barang-masuk"
        options={{
          title: "Transaksi Barang Masuk",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="barang-masuk-form"
        options={{
          title: "Catat Barang Masuk",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="barang-masuk-detail"
        options={{
          title: "Detail Faktur Masuk",
          headerStyle: { backgroundColor: "#FFFFFF" },
          headerTintColor: "#0F172A",
          headerShadowVisible: false,
        }}
      />
    </Stack>
  );
}

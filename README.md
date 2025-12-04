# FlowTask 🚀

![Expo](https://img.shields.io/badge/Expo-SDK_52-black?style=flat-square&logo=expo)
![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue?style=flat-square&logo=typescript)
![Firebase](https://img.shields.io/badge/Backend-Firebase-orange?style=flat-square&logo=firebase)

**FlowTask** adalah aplikasi manajemen produktivitas berbasis *mobile* yang dirancang untuk membantu pengguna mengatur jadwal harian, melacak tugas, dan memvisualisasikan lokasi kegiatan dalam satu platform yang terintegrasi.

Dibangun dengan teknologi modern, aplikasi ini menawarkan pengalaman pengguna yang mulus dengan fitur pelacakan lokasi dan sinkronisasi data secara *real-time*.

## 📋 Deskripsi Produk

FlowTask hadir sebagai solusi untuk meningkatkan efisiensi waktu pengguna. Aplikasi ini tidak hanya sekadar *to-do list* biasa, tetapi menggabungkan manajemen waktu dengan konteks lokasi geografis.

**Fitur Utama:**
*   **📊 Dashboard Produktivitas:** Ringkasan mingguan dan jadwal harian dalam tampilan yang bersih.
*   **🗺️ Location-Based Tasks:** Integrasi peta untuk melihat dan mengatur lokasi tugas secara visual.
*   **✅ Task Management:** Membuat, mengedit, dan melacak status tugas (*Pending, In Progress, Completed*).
*   **📈 Profile & Analytics:** Memantau statistik penyelesaian tugas pengguna.
*   **⏰ Smart Scheduling:** Penjadwalan dengan prioritas (*Low, Medium, High*) dan tenggat waktu.

---

## 🛠 Komponen Pembangun (Tech Stack)

Aplikasi ini dikembangkan menggunakan ekosistem React Native dan Expo dengan arsitektur modern:

*   **Framework:** [Expo SDK 52](https://expo.dev) (React Native)
*   **Bahasa Pemrograman:** [TypeScript](https://www.typescriptlang.org/)
*   **Routing:** [Expo Router](https://docs.expo.dev/router/introduction) (File-based routing)
*   **Backend & Autentikasi:** [Firebase](https://firebase.google.com/) (Firestore & Auth)
*   **Peta & Lokasi:** React Native Maps & Google Maps API
*   **Styling:** StyleSheet & Themed Components
*   **Icons:** Lucide React Native / Expo Symbols

---

## 💾 Sumber Data

FlowTask menggunakan layanan *cloud* untuk memastikan data selalu tersedia dan tersinkronisasi:

1.  **Firebase Firestore:** Digunakan sebagai basis data utama untuk menyimpan informasi pengguna, daftar tugas (*tasks*), status, dan metadata lainnya secara *real-time*.
2.  **Google Maps Platform:** Menyediakan data geospasial, koordinat peta, dan visualisasi lokasi untuk fitur "Peta Tugas" dan pemilihan lokasi (*geocoding*).

---

## 📱 Tangkapan Layar (Screenshots)

Berikut adalah tampilan antarmuka utama dari aplikasi FlowTask:

| **Home & Dashboard** | **Peta Tugas (Maps)** | **Daftar Tugas (Tasks)** |
|:---:|:---:|:---:|
| <img src="./assets/screenshots/home.png" width="200" alt="Home Screen" /> | <img src="./assets/screenshots/maps.png" width="200" alt="Maps Screen" /> | <img src="./assets/screenshots/tasks.png" width="200" alt="Tasks Screen" /> |
| *Ringkasan produktivitas* | *Visualisasi lokasi tugas* | *Kalender & daftar tugas* |

| **Profil Pengguna** | **Detail Tugas** | **Form Tambah/Edit** |
|:---:|:---:|:---:|
| <img src="./assets/screenshots/profile.png" width="200" alt="Profile Screen" /> | <img src="./assets/screenshots/detail.png" width="200" alt="Detail Task" /> | <img src="./assets/screenshots/form.png" width="200" alt="Add Task Form" /> |
| *Statistik aktivitas* | *Informasi lengkap & lokasi* | *Input data & koordinat* |

> *Catatan: Gambar di atas merepresentasikan fungsionalitas utama aplikasi.*

---

## 🚀 Cara Menjalankan (Get Started)

Ikuti langkah-langkah berikut untuk menjalankan proyek ini di mesin lokal Anda.

### 1. Prasyarat
Pastikan Anda telah menginstal:
*   [Node.js](https://nodejs.org/) (LTS version)
*   npm atau yarn
*   Aplikasi **Expo Go** di HP Anda (Android/iOS) atau Emulator Android/iOS Simulator.

### 2. Instalasi Dependensi
Clone repositori ini (jika belum) dan install *dependencies*:

```bash
npm install
```
### 3. Konfigurasi Environment
Pastikan Anda memiliki konfigurasi Firebase dan Google Maps API Key yang sesuai.
Buat file konfigurasi di folder firebase/config.ts atau .env (sesuai struktur proyek Anda).
Pastikan API Key Google Maps sudah diaktifkan di Google Cloud Console.

### 4. Menjalankan Aplikasi
Jalankan perintah berikut untuk memulai server pengembangan code:
```Bash
npx expo start
```
Setelah perintah dijalankan, Anda dapat membuka aplikasi melalui:
Expo Go: Scan QR code yang muncul di terminal menggunakan kamera HP (iOS) atau aplikasi Expo Go (Android).
Emulator/Simulator: 
```
Tekan a untuk Android atau i untuk iOS di terminal.
```
```
📂 Struktur Proyek
code
Text
FlowTask/
├── app/                 # Source code utama & Routing (Expo Router)
│   ├── (tabs)/          # Halaman utama dengan Tab Bar (Home, Maps, Tasks, Profile)
│   ├── addtask.tsx      # Halaman tambah tugas
│   ├── detailtask.tsx   # Halaman detail tugas
│   └── ...
├── components/          # Komponen UI yang dapat digunakan kembali
├── firebase/            # Konfigurasi koneksi Firebase
├── assets/              # Gambar, font, dan icon
├── types/               # Definisi tipe data TypeScript
└── ...
🤝 Kontribusi
Kontribusi selalu diterima! Silakan buat Pull Request atau laporkan Issues jika menemukan bug atau memiliki saran fitur baru.
```
Created by Fauzil Adhim
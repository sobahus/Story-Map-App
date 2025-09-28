# 📖 Story Map App

Aplikasi peta cerita dengan fitur offline dan push notification yang dibangun menggunakan vanilla JavaScript dengan arsitektur MVP (Model-View-Presenter).

## ✨ Fitur Utama

### 🗺️ Peta Interaktif
- Integrasi dengan Leaflet.js untuk peta interaktif
- Marker untuk setiap lokasi cerita
- Popup informasi cerita di marker
- Responsive map container

### 📱 PWA (Progressive Web App)
- **Installable**: Bisa di-install di device
- **Offline Mode**: Berfungsi tanpa internet
- **Push Notification**: Notifikasi real-time
- **Service Worker**: Caching dan background sync

### 💾 Offline Storage
- **IndexedDB**: Penyimpanan data offline
- **User Interaction Based**: Data hanya disimpan saat user klik "Simpan Offline"
- **Manual Control**: User bisa hapus cerita offline individual
- **Clear All**: Fitur hapus semua cerita offline

### 📖 Fitur "Baca Selengkapnya"
- **Smart Truncation**: Teks panjang dipotong otomatis (150 karakter)
- **Smooth Animation**: Transisi halus saat expand/collapse
- **Icon Animation**: Chevron icon berputar saat toggle
- **Auto Scroll**: Scroll otomatis ke button saat expand
- **Responsive**: Bekerja di semua ukuran layar
- **Offline Support**: Fitur juga tersedia di cerita offline

### 🔔 Push Notification
- **VAPID**: Menggunakan VAPID key untuk push service
- **Permission Handling**: Request permission dengan graceful fallback
- **Toggle Control**: User bisa aktifkan/nonaktifkan
- **Rich Notifications**: Icon, actions, dan deep linking

## 🛠️ Teknologi

- **Vanilla JavaScript** (ES6+)
- **Leaflet.js** untuk peta
- **IndexedDB** untuk storage offline
- **Workbox** untuk service worker
- **VAPID** untuk push notification
- **CSS3** dengan animasi dan transitions

## 🚀 Cara Menjalankan

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd story-map-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Jalankan development server**
   ```bash
   npm run dev
   ```

4. **Buka browser**
   - Buka `http://localhost:5173`
   - Pastikan menggunakan HTTPS atau localhost untuk service worker

# Pengolahan Citra Digital — Workbench Web Interaktif

Aplikasi web client-side untuk demonstrasi dan analisis **Pengolahan Citra Digital** (Modul A–E), dibangun sebagai *workbench* laboratorium tiga panel. Seluruh operasi pengolahan citra dijalankan langsung di browser dengan memanipulasi array piksel `Uint8ClampedArray` pada `ImageData` tanpa library pengolahan citra pihak ketiga.

- **NPM:** `2517051031`
- **Fitur Pilihan Aktif:** **Penapisan Spasial** (digit terakhir NPM `1`) — Modul E: Low-Pass Filter (Gaussian, Mean, Box) dan High-Pass Sharpening (Laplacian-4, Laplacian-8, Unsharp Boost).

---

## Fitur

### A. Konversi Warna
- **RGB → Grayscale** dengan metode Luminance (BT.601), Average, dan Lightness (HSL).
- **RGB → Biner** dengan ambang batas (threshold) yang dapat diatur.
- **RGB → HSV** untuk tampilan gabungan maupun kanal terpisah H, S, V.
- **RGB → YCbCr** (BT.601) untuk tampilan gabungan maupun kanal terpisah Y, Cb, Cr.

### B. Operasi Piksel
- **Aritmetika** penjumlahan, pengurangan (termasuk opsi selisih absolut), perkalian, dan pembagian; operan berupa skalar atau Citra B.
- **Logika** AND, OR, NOT, dan XOR dalam mode bitwise maupun biner.
- **Intensitas** Brightness, Contrast, dan Image Negative.
- **Thresholding** Global, Otsu (otomatis), dan Adaptive (Local Mean / Gaussian).
- Citra B yang berbeda dimensi otomatis di-*resample* ke dimensi Citra A; pembagian aman dari pembagian nol dan semua kanal di-*clamp* ke `[0, 255]`.

### C. Histogram
- **Histogram & Normalisasi** dengan visualisasi live histogram kanal Gray/R/G/B dan statistik citra (Mean, Standar Deviasi, Min, Max).
- **Histogram Stretching** dengan persentil *clipping* per kanal.
- **Histogram Matching** (spesifikasi histogram) terhadap Citra B.

### D. Transformasi Geometri
- **Translasi** (`dx`, `dy`).
- **Rotasi** dengan *inverse mapping*, interpolasi Nearest Neighbor / Bilinear, dan opsi perluasan kanvas (*expand*).
- **Scaling** dengan interpolasi Nearest Neighbor / Bilinear serta kunci rasio aspek.
- **Flipping** horizontal, vertikal, atau keduanya.

### E. Penapisan Spasial (Fitur Pilihan)
- **Low-Pass Filter:**
  - **Gaussian** — ukuran kernel 3×3, 5×5, 7×7; parameter `σ` (sigma); mode batas `clamp` atau `zero`.
  - **Mean** dan **Box** — ukuran kernel 3×3, 5×5, 7×7 dengan bobot seragam; mode batas `clamp` atau `zero`.
- **High-Pass Filter (Sharpening):**
  - **Laplacian-4**, **Laplacian-8**, dan **Unsharp Boost** dengan kekuatan (*strength*) yang dapat diatur; mode batas `clamp` atau `zero`.
- **Convolution 2D** per kanal RGB dengan *replicate/zero padding* di tepi citra.
- **Pratinjau matriks kernel** beserta jumlah bobot (*weight sum*) secara real-time di inspector.

### Workbench & Antarmuka
- **Tata letak tiga panel tetap** (*Technical Darkroom Instrument*): Top Bar, Navigation Rail, Viewport fluida, dan Right Inspector.
- **Empat preset citra uji sintetis:** Kontras Rendah, Citra Ber-Noise, Pola Tepi & Tekstur, dan Mask Geometris.
- **Unggah Citra A dan Citra B** (PNG, JPG, WebP; dimensi otomatis dibatasi maks. 1600 px).
- **Mode tampilan:** Split (*curtain* interaktif), Berdampingan, dan Hasil.
- **Kontrol zoom:** Fit, 100%, `+`, `-`.
- **Status bar** menampilkan dimensi citra, waktu komputasi (ms), dan pembacaan piksel live RGB asli vs hasil saat kursor berada di atas kanvas.
- **Inspector tab Kontrol | Teori & Rumus** berisi penjelasan metode, rumus matematis, langkah perhitungan, dan poin analisis untuk setiap operasi.
- **Ekspor hasil sebagai PNG** dan **Reset** workbench.

---

## Arsitektur & Teknologi

- **Vite 8** + **React 19** + **TypeScript**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **lucide-react** untuk ikon
- **Vitest** untuk pengujian unit
- **Pure Engine** (`src/engine/`) bebas React/DOM: seluruh fungsi murni, tidak memutasi buffer input, dan hanya bekerja pada `{ width, height, data: Uint8ClampedArray }`.
- **Tanpa CSS filter / canvas filter** dan tanpa library pengolahan citra kotak hitam — seluruh piksel diproses manual.

### Struktur Direktori

```text
src/
├── engine/              # Pure image-processing engine + unit tests
│   ├── color.ts         # Grayscale, biner, HSV, YCbCr
│   ├── geometry.ts      # Translasi, rotasi, scaling, flip (inverse mapping)
│   ├── histogram.ts     # Histogram, stretching, matching
│   ├── mathUtils.ts     # Clamp, sampling, resample, statistik
│   ├── pixelOps.ts      # Aritmetika, logika, intensitas, thresholding
│   ├── spatialFilter.ts # Kernel, konvolusi, low-pass & high-pass
│   ├── testImages.ts    # Generator preset citra uji sintetis
│   └── __tests__/       # Unit test Vitest
├── components/          # Layout, workbench, inspector
├── data/                # Katalog operasi & konten teori
├── lib/                 # I/O citra & kanvas
├── store/               # State management & eksekusi operasi
└── __tests__/           # Smoke test render
```

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js** 20+ dan **npm**.

```bash
# 1. Instalasi dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev

# 3. Jalankan unit test
npx vitest run

# 4. Build produksi
npm run build

# 5. Pratinjau hasil build produksi (opsional)
npm run preview
```

Build produksi menghasilkan berkas statis di folder `dist/` yang siap di-deploy ke Vercel atau hosting statis lainnya.

---

## Live Demo

_(Akan diperbarui setelah deployment Vercel selesai.)_

## Video Penjelasan

_(Akan diperbarui dengan tautan video penjelasan.)_

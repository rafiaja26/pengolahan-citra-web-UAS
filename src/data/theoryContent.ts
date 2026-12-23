import type { ModuleCode } from './operations'

export interface TheoryFormula {
  label: string
  expression: string
  note?: string
}

export interface TheoryVariant {
  id: string
  param: string
  values: readonly string[]
  label: string
  formula: string
  explanation: string
  analysis?: string
}

export interface TheoryEntry {
  operationId: string
  moduleCode: ModuleCode
  title: string
  definition: string
  formulas: readonly TheoryFormula[]
  steps: readonly string[]
  analysis: readonly string[]
  variants?: readonly TheoryVariant[]
  extraSections?: ReadonlyArray<{
    title: string
    items: readonly string[]
  }>
}

export interface SpatialComparisonRow {
  name: string
  frequency: string
  edges: string
  noise: string
  usage: string
}

export interface SpatialFrequencyDeepDive {
  heading: string
  summary: string
  comparison: readonly SpatialComparisonRow[]
  frequencyBehavior: readonly string[]
  edgeAndNoise: readonly string[]
  practicalRules: readonly string[]
}

export const SPATIAL_FREQUENCY_DEEP_DIVE: SpatialFrequencyDeepDive = {
  heading: 'Analisis Domain Frekuensi Spasial (Modul E)',
  summary:
    'Frekuensi spasial menyatakan seberapa cepat intensitas berubah antar piksel. Bidang seragam dan gradien landai berada pada frekuensi rendah, sedangkan tepi tajam, tekstur halus, titik terang-gelap, dan derau acak berada pada frekuensi tinggi. Penapisan spasial tidak mengubah ukuran citra, tetapi membobot ulang komponen frekuensi melalui konvolusi kernel.',
  comparison: [
    {
      name: 'Low-Pass · Gaussian',
      frequency:
        'Meloloskan frekuensi rendah dan meredam frekuensi tinggi secara mulus mengikuti kurva Gaussian 1/(2πσ²)·exp(−(x²+y²)/(2σ²)). Tidak memiliki sisi samping (sidelobe) yang berarti sehingga respons frekuensinya monoton turun.',
      edges:
        'Tepi tetap berada pada posisi aslinya, tetapi transisi intensitasnya melunak secara isotropik (sama ke segala arah). Halo dan artefak riak relatif kecil dibanding kernel seragam.',
      noise:
        'Menekan derau frekuensi tinggi dan tekstur halus secara efektif. Bobot positif yang mengecil halus membuat piksel pusat tetap dominan; derau impuls ekstrem (salt-and-pepper) masih dapat menyisakan bercak karena filter ini bukan filter peringkat.',
      usage:
        'Penghalusan awal sebelum segmentasi atau deteksi tepi, peredaman derau Gaussian, dan pengurangan detail halus sambil menjaga struktur tepi sebaik mungkin.',
    },
    {
      name: 'Low-Pass · Mean / Box',
      frequency:
        'Menggunakan jendela persegi seragam dengan bobot 1/k². Transformasi Fourier-nya berbentuk sinc dengan sisi samping (sidelobe) dan titik nol periodik, sehingga tidak sedatar Gaussian dalam meredam frekuensi tinggi.',
      edges:
        'Menghaluskan tepi secara seragam dalam jendela kotak. Tepi bergeser lebih terasa pada jendela besar dan pola periodik berfrekuensi tinggi dapat memunculkan riak atau efek kotak yang khas.',
      noise:
        'Efektif menurunkan varians derau acak sebesar faktor 1/k² pada area homogen. Namun, titik ekstrem tetap menyebar ke tetangganya sebagai rata-rata, sehingga derau impuls tidak hilang melainkan melebar.',
      usage:
        'Baseline perata-rataan lokal yang cepat dan mudah dihitung (dapat dipisahkan menjadi dua lintasan 1D), cocok untuk demonstrasi konsep smoothing sebelum membandingkan Gaussian.',
    },
    {
      name: 'High-Pass Sharpening · Laplacian & Unsharp',
      frequency:
        'Menekan komponen DC/frekuensi rendah lalu menonjolkan frekuensi tinggi. Kernel Laplacian-4, Laplacian-8, dan Unsharp Boost seluruhnya memiliki Σw = 1 agar kecerahan rata-rata citra seragam tidak bergeser.',
      edges:
        'Mempertajam transisi tepi dan menaikkan kontras lokal di sekitar batas objek. Laplacian-8 lebih agresif daripada Laplacian-4; Unsharp Boost mengatur besar penajaman melalui parameter s sehingga dapat diredam mendekati identitas saat s = 0.',
      noise:
        'Karena ikut menguatkan frekuensi tinggi, derau acak dan tekstur granular juga diperkuat. Pada tepi berkontras tinggi dapat muncul halo atau overshoot di kedua sisi tepi, terutama bila kekuatan s atau bobot negatif terlalu besar.',
      usage:
        'Penajaman visual pascapemrosesan, penonjolan detail dan batas objek, serta memperjelas citra yang sedikit buram. Tidak digunakan sebagai peredam derau; bila citra berderau, lakukan Low-Pass terlebih dahulu.',
    },
  ],
  frequencyBehavior: [
    'Low-Pass Filter bersifat melewatkan frekuensi rendah: rata-rata lokal berbobot menekan perubahan cepat antar piksel, sehingga citra terlihat lebih halus dan informasi tepi berfrekuensi tinggi berkurang.',
    'High-Pass Filter bersifat melewatkan frekuensi tinggi: kernel penajaman menambahkan kembali komponen selisih terhadap tetangga (turunan kedua pada Laplacian, atau pengurangan versi blur pada Unsharp), sehingga detail tepi menonjol.',
    'Semakin besar ukuran kernel k atau sigma σ pada Gaussian, semakin banyak tetangga yang dilibatkan dan semakin rendah batas frekuensi yang diloloskan. Untuk Gaussian, ukuran kernel harus cukup besar relatif terhadap σ agar bobot di tepi kernel tidak terpotong.',
    'Mean/Box Filter memiliki respons frekuensi berbentuk sinc; energi pada frekuensi tinggi tidak teredam mulus, sehingga tepi dan pola periodik dapat menunjukkan riak yang tidak muncul pada Gaussian.',
    'Konstanta Σw = 1 pada semua kernel Low-Pass dan High-Pass Sharpening menjamin citra seragam tetap bernilai sama. Tanpa normalisasi, Low-Pass akan menggelapkan citra dan High-Pass akan mengubah kecerahan global.',
  ],
  edgeAndNoise: [
    'Tepi (edge) adalah perubahan intensitas tajam yang mengandung banyak frekuensi tinggi. Low-Pass melembutkan tepi sehingga gradiennya mengecil; High-Pass mempertegas gradien tersebut tetapi dapat menambah overshoot.',
    'Derau acak (Gaussian noise) tersebar di seluruh pita frekuensi tinggi. Low-Pass menekannya secara langsung; High-Pass justru memperbesarnya sehingga rasio sinyal terhadap derau pada area datar menurun.',
    'Derau impuls (salt-and-pepper) adalah pencilan lokal. Rata-rata Gaussian maupun Box tidak menghapusnya secara tuntas, hanya menyebarkannya; filter median (di luar lingkup Modul E ini) lebih sesuai untuk kasus tersebut.',
    'Mode batas tepi memengaruhi piksel di dekat perbatasan citra: edge-clamp mereplikasi piksel tepi sehingga kecerahan tepi terjaga, sedangkan zero-padding menganggap luar citra bernilai 0 sehingga memunculkan pita gelap pada tepi setelah konvolusi.',
    'Urutan pemrosesan yang lazim: denoising Low-Pass lebih dahulu untuk menurunkan derau, kemudian High-Pass Sharpening dengan kekuatan terkendali agar tepi yang dihasilkan tidak sampai menonjolkan sisa derau.',
  ],
  practicalRules: [
    'Gunakan Gaussian ketika kualitas visual dan kesinambungan tepi lebih penting daripada kecepatan; pilih σ dan k proporsional (mis. k ≥ 6σ + 1) agar bobot tepi tidak terpotong.',
    'Gunakan Mean/Box ketika membutuhkan perata-rataan cepat, demonstrasi konsep konvolusi seragam, atau pemotongan frekuensi sederhana; waspadai riak sinc pada citra dengan pola periodik.',
    'Gunakan Laplacian-4 untuk penajaman ringan yang hemat, Laplacian-8 untuk penajaman lebih kuat pada citra beresolusi tinggi, dan Unsharp Boost bila intensitas penajaman perlu diatur kontinu.',
    'Selalu periksa metrik histogram sebelum dan sesudah penapisan. Low-Pass mempersempit rentang kontras lokal, sedangkan High-Pass Sharpening dapat memperlebar rentang dan memicu clipping pada nilai 0 atau 255.',
  ],
}

const GRAYSCALE_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'grayscale-luminance',
    param: 'method',
    values: ['luminance'],
    label: 'Luminance (BT.601)',
    formula: 'Y = round(0.299·R + 0.587·G + 0.114·B)',
    explanation:
      'Memberi bobot terbesar pada kanal hijau dan bobot terkecil pada kanal biru sesuai kepekaan visual mata manusia.',
    analysis:
      'Paling sesuai untuk analisis teknis dan konversi standar karena persepsi kecerahan warna tetap terjaga.',
  },
  {
    id: 'grayscale-average',
    param: 'method',
    values: ['average'],
    label: 'Average',
    formula: 'Y = round((R + G + B) / 3)',
    explanation:
      'Menganggap ketiga kanal memiliki kontribusi setara tanpa mempertimbangkan kepekaan mata.',
    analysis:
      'Sederhana dan netral untuk data sensor, tetapi warna biru pekat dapat terlihat lebih terang daripada persepsi manusia.',
  },
  {
    id: 'grayscale-lightness',
    param: 'method',
    values: ['lightness'],
    label: 'Lightness (HSL)',
    formula: 'Y = round((max(R, G, B) + min(R, G, B)) / 2)',
    explanation:
      'Mengambil titik tengah antara nilai kanal maksimum dan minimum, sesuai definisi lightness pada ruang warna HSL/HSV.',
    analysis:
      'Baik untuk menonjolkan perbedaan nilai terang-gelap pada warna jenuh; dapat menaikkan kecerahan warna kuning/cyan dibanding luminance.',
  },
]

const HSV_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'hsv-composite',
    param: 'channel',
    values: ['composite'],
    label: 'Gabungan H · S · V',
    formula: 'R_out = round(H/360·255), G_out = round(S·255), B_out = round(V·255)',
    explanation:
      'Ketiga komponen dipetakan ke kanal RGB agar hue, saturasi, dan value dapat diamati sekaligus pada satu citra tampilan.',
    analysis:
      'Hue tampil sebagai warna semu, saturasi dan value sebagai pita intensitas; berguna untuk demonstrasi pemisahan komponen warna.',
  },
  {
    id: 'hsv-h',
    param: 'channel',
    values: ['h'],
    label: 'Kanal H (Hue)',
    formula: 'H_out = round(H/360·255) → R = G = B = H_out',
    explanation:
      'Menampilkan sudut hue 0°–360° sebagai grayscale 8-bit; nilai 0 dan 360 sama-sama mewakili merah.',
    analysis:
      'Menonjolkan jenis warna tanpa pengaruh terang-gelap; perhatikan diskontinuitas hue di sekitar merah (0°/360°).',
  },
  {
    id: 'hsv-s',
    param: 'channel',
    values: ['s'],
    label: 'Kanal S (Saturation)',
    formula: 'S_out = round(S·255) → R = G = B = S_out',
    explanation: 'Menampilkan tingkat kemurnian warna; 0 berarti abu-abu dan 255 berarti warna paling jenuh.',
    analysis: 'Berguna untuk segmentasi objek berwarna pada latar abu-abu/netral.',
  },
  {
    id: 'hsv-v',
    param: 'channel',
    values: ['v'],
    label: 'Kanal V (Value)',
    formula: 'V_out = round(V·255) → R = G = B = V_out, dengan V = max(R′, G′, B′)',
    explanation: 'Menampilkan kecerahan maksimum kanal ternormalisasi tanpa menghitung luminansi berbobot.',
    analysis: 'Setara dengan kanal maksimum RGB; mempertahankan informasi kecerahan objek berwarna.',
  },
]

const YCBCR_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'ycbcr-composite',
    param: 'channel',
    values: ['composite'],
    label: 'Gabungan Y · Cb · Cr',
    formula: 'R_out = Y, G_out = Cb, B_out = Cr',
    explanation:
      'Kanal luminansi Y ditempatkan di R, krominansi Cb di G, dan Cr di B untuk memperlihatkan pemisahan terang-gelap dari warna.',
    analysis:
      'Memudahkan pengamatan bahwa Cb/Cr bernilai 128 pada piksel netral (tanpa krominansi).',
  },
  {
    id: 'ycbcr-y',
    param: 'channel',
    values: ['y'],
    label: 'Kanal Y (Luminance)',
    formula: 'Y_out = round(0.299·R + 0.587·G + 0.114·B)',
    explanation: 'Menampilkan komponen luminansi BT.601 sebagai grayscale 8-bit.',
    analysis: 'Identik dengan metode luminance pada operasi Grayscale; menjadi masukan utama thresholding.',
  },
  {
    id: 'ycbcr-cb',
    param: 'channel',
    values: ['cb'],
    label: 'Kanal Cb (Chroma-blue)',
    formula: 'Cb = round(128 − 0.168736·R − 0.331264·G + 0.5·B)',
    explanation: 'Menampilkan selisih krominansi biru terhadap titik netral 128.',
    analysis: 'Nilai > 128 cenderung kebiruan, < 128 kekuningan; berguna untuk deteksi warna biru.',
  },
  {
    id: 'ycbcr-cr',
    param: 'channel',
    values: ['cr'],
    label: 'Kanal Cr (Chroma-red)',
    formula: 'Cr = round(128 + 0.5·R − 0.418688·G − 0.081312·B)',
    explanation: 'Menampilkan selisih krominansi merah terhadap titik netral 128.',
    analysis: 'Nilai > 128 cenderung kemerahan, < 128 kehijauan; berguna untuk deteksi warna merah.',
  },
]

const ARITHMETIC_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'arithmetic-add',
    param: 'op',
    values: ['add'],
    label: 'Penjumlahan (+)',
    formula: 'Citra: C = clamp(A + B)\nSkalar: C = clamp(A + k)',
    explanation: 'Menambahkan intensitas per kanal lalu menjepit hasil ke rentang [0, 255].',
    analysis: 'Menaikkan kecerahan; area yang mencapai 255 mengalami saturasi (clipping) sehingga detail terang hilang.',
  },
  {
    id: 'arithmetic-subtract',
    param: 'op',
    values: ['subtract'],
    label: 'Pengurangan (−)',
    formula: 'Citra: C = clamp(A − B) atau |A − B|\nSkalar: C = clamp(A − k) atau |A − k|',
    explanation: 'Mengurangkan operan B atau skalar k dari Citra A; opsi selisih absolut menghilangkan tanda negatif.',
    analysis: 'Menggelapkan citra atau menyoroti perbedaan antar dua citra; tanpa |·| area negatif terpotong menjadi 0.',
  },
  {
    id: 'arithmetic-multiply',
    param: 'op',
    values: ['multiply'],
    label: 'Perkalian (×)',
    formula: 'Citra: C = clamp((A × B) / 255)\nSkalar: C = clamp(A × k)',
    explanation: 'Perkalian citra dinormalisasi oleh 255 agar rentang tetap 8-bit; skalar langsung mengalikan intensitas.',
    analysis: 'Cenderung menggelapkan citra dan memperbesar kontras relatif; k > 1 menaikkan kecerahan dengan risiko saturasi.',
  },
  {
    id: 'arithmetic-divide',
    param: 'op',
    values: ['divide'],
    label: 'Pembagian (÷)',
    formula: 'Citra: C = clamp((A × 255) / max(B, 1))\nSkalar: C = clamp(A / k)',
    explanation: 'Pembagian citra diskalakan kembali ke 0–255; penyebut minimal 1 atau dijaga dari nol untuk mencegah division by zero.',
    analysis: 'Menonjolkan rasio kanal; area dengan nilai B kecil dapat menjadi sangat terang dan mengalami saturasi.',
  },
]

const LOGIC_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'logic-and',
    param: 'op',
    values: ['and'],
    label: 'AND',
    formula: 'Bitwise: C = A & B\nBiner: C = 255 jika (Y_A > T) ∧ (Y_B > T), selainnya 0',
    explanation: 'Hanya mempertahankan bagian yang aktif pada kedua citra.',
    analysis: 'Ideal untuk irisan (intersection) mask atau region of interest.',
  },
  {
    id: 'logic-or',
    param: 'op',
    values: ['or'],
    label: 'OR',
    formula: 'Bitwise: C = A | B\nBiner: C = 255 jika (Y_A > T) ∨ (Y_B > T), selainnya 0',
    explanation: 'Menggabungkan bagian aktif dari kedua citra.',
    analysis: 'Ideal untuk gabungan (union) mask atau menumpuk objek dari dua sumber.',
  },
  {
    id: 'logic-not',
    param: 'op',
    values: ['not'],
    label: 'NOT',
    formula: 'Bitwise: C = (~A) & 0xFF = 255 − A\nBiner: C = 255 jika Y_A ≤ T, selainnya 0',
    explanation: 'Membalik status aktif piksel Citra A; Citra B tidak digunakan.',
    analysis: 'Membalik latar dan objek mask; perhatikan bahwa NOT bitwise setara dengan negatif 8-bit (255 − A).',
  },
  {
    id: 'logic-xor',
    param: 'op',
    values: ['xor'],
    label: 'XOR',
    formula: 'Bitwise: C = A ^ B\nBiner: C = 255 jika (Y_A > T) ≠ (Y_B > T), selainnya 0',
    explanation: 'Menandai bagian yang aktif hanya pada salah satu citra.',
    analysis: 'Berguna untuk mendeteksi perbedaan wilayah aktif di antara dua mask.',
  },
]

const INTENSITY_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'intensity-brightness',
    param: 'op',
    values: ['brightness'],
    label: 'Brightness',
    formula: "I' = clamp(I + Δ), Δ ∈ [−150, +150]",
    explanation: 'Menambahkan konstanta Δ yang sama ke setiap kanal R, G, B.',
    analysis: 'Menaikkan atau menurunkan kecerahan global; Δ positif besar memicu clipping putih, Δ negatif besar memicu clipping hitam.',
  },
  {
    id: 'intensity-contrast',
    param: 'op',
    values: ['contrast'],
    label: 'Contrast',
    formula: "F = 259(c + 255) / (255(259 − c)), c ∈ [−100, +100]\nI' = clamp(F·(I − 128) + 128)",
    explanation: 'Merentangkan atau memampatkan intensitas terhadap titik tengah 128 menggunakan faktor F.',
    analysis: 'c > 0 meningkatkan kontras dan dapat memicu clipping; c < 0 menurunkan kontras mendekati abu-abu 128.',
  },
  {
    id: 'intensity-negative',
    param: 'op',
    values: ['negative'],
    label: 'Image Negative',
    formula: "I' = 255 − I",
    explanation: 'Membalik intensitas setiap kanal terhadap sumbu 255 tanpa parameter tambahan.',
    analysis: 'Citra negatif memudahkan pengamatan struktur gelap pada latar terang; tidak mengubah informasi tepi.',
  },
]

const ROTATE_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'rotate-nearest',
    param: 'interpolation',
    values: ['nearest'],
    label: 'Nearest Neighbor',
    formula: 'I′(x, y) = I(round(x_s), round(y_s))',
    explanation: 'Mengambil piksel sumber terdekat dari koordinat hasil inverse mapping.',
    analysis: 'Cepat dan mempertahankan nilai piksel asli tanpa nilai baru, tetapi tepi miring tampak bergerigi (aliasing).',
  },
  {
    id: 'rotate-bilinear',
    param: 'interpolation',
    values: ['bilinear'],
    label: 'Bilinear',
    formula: 'I′(x, y) = (1−α)(1−β)I₀₀ + α(1−β)I₁₀ + (1−α)βI₀₁ + αβI₁₁',
    explanation: 'Menginterpolasi empat piksel tetangga berdasarkan bagian pecahan koordinat sumber.',
    analysis: 'Menghasilkan tepi miring lebih halus tanpa lubang piksel, dengan konsekuensi sedikit pelembutan.',
  },
]

const SCALE_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'scale-nearest',
    param: 'interpolation',
    values: ['nearest'],
    label: 'Nearest Neighbor',
    formula: 'x_s = round((x + 0.5)·(W/W′) − 0.5), y_s = round((y + 0.5)·(H/H′) − 0.5)',
    explanation: 'Memilih piksel sumber terdekat untuk setiap piksel keluaran.',
    analysis: 'Mempertahankan ketajaman dan nilai asli; saat pembesaran tampak blok-blok piksel, saat pengecilan mudah aliasing.',
  },
  {
    id: 'scale-bilinear',
    param: 'interpolation',
    values: ['bilinear'],
    label: 'Bilinear',
    formula: 'I′(x, y) = interpolasi empat tetangga pada (x_s, y_s) dengan penjepitan tepi',
    explanation: 'Menghitung rata-rata berbobot empat piksel sumber di sekitar koordinat pecahan.',
    analysis: 'Pembesaran lebih mulus; pengecilan tetap perlu perhatian karena rata-rata empat piksel dapat melembutkan detail.',
  },
]

const FLIP_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'flip-horizontal',
    param: 'direction',
    values: ['horizontal'],
    label: 'Horizontal',
    formula: '(x, y) → (W − 1 − x, y)',
    explanation: 'Mencerminkan citra terhadap sumbu vertikal.',
    analysis: 'Menukar kiri dan kanan tanpa interpolasi; berguna untuk koreksi orientasi atau augmentasi data.',
  },
  {
    id: 'flip-vertical',
    param: 'direction',
    values: ['vertical'],
    label: 'Vertikal',
    formula: '(x, y) → (x, H − 1 − y)',
    explanation: 'Mencerminkan citra terhadap sumbu horizontal.',
    analysis: 'Menukar atas dan bawah tanpa interpolasi; berguna untuk koreksi orientasi kamera.',
  },
  {
    id: 'flip-both',
    param: 'direction',
    values: ['both'],
    label: 'Keduanya',
    formula: '(x, y) → (W − 1 − x, H − 1 − y)',
    explanation: 'Mencerminkan horizontal dan vertikal sekaligus (setara rotasi 180° tanpa interpolasi).',
    analysis: 'Membalik kedua sumbu; hasil identik dengan rotasi 180° karena koordinat piksel dipetakan tepat ke piksel lain.',
  },
]

const ADAPTIVE_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'adaptive-mean',
    param: 'adaptiveMethod',
    values: ['mean'],
    label: 'Local Mean',
    formula: 'T(x, y) = (1 / k²) · ΣΣ Y(x + i, y + j) − C',
    explanation:
      'Rata-rata luminansi dihitung pada jendela kotak k×k di sekitar piksel; jendela dipotong di tepi citra melalui integral image.',
    analysis:
      'Cepat dan responsif terhadap perubahan pencahayaan lokal; batas blok dapat menimbulkan artefak halus bila k terlalu kecil.',
  },
  {
    id: 'adaptive-gaussian',
    param: 'adaptiveMethod',
    values: ['gaussian'],
    label: 'Gaussian',
    formula: 'T(x, y) = ΣΣ w(i, j)·Y(x + i, y + j) − C, dengan w(i, j) ∝ exp(−(i² + j²)/(2σ²))',
    explanation:
      'Rata-rata lokal diberi bobot Gaussian yang lebih besar di pusat jendela dan mengecil ke tepi; bobot dinormalisasi Σw = 1.',
    analysis:
      'Transisi antar wilayah lebih halus dan lebih tahan terhadap tepi jendela, dengan biaya komputasi lebih tinggi daripada Local Mean.',
  },
]

const HIGH_PASS_VARIANTS: readonly TheoryVariant[] = [
  {
    id: 'highpass-laplacian-4',
    param: 'variant',
    values: ['laplacian-4'],
    label: 'Laplacian-4',
    formula: 'K = [[0, −1, 0], [−1, 5, −1], [0, −1, 0]] · Σw = 1',
    explanation:
      'Menambahkan operator Laplacian 4-tetangga ke citra identitas: pusat bernilai 5, empat tetangga ortogonal bernilai −1.',
    analysis:
      'Penajaman ringan yang menonjolkan tepi horizontal dan vertikal; lebih hemat dan lebih halus daripada Laplacian-8.',
  },
  {
    id: 'highpass-laplacian-8',
    param: 'variant',
    values: ['laplacian-8'],
    label: 'Laplacian-8',
    formula: 'K = [[−1, −1, −1], [−1, 9, −1], [−1, −1, −1]] · Σw = 1',
    explanation:
      'Menambahkan Laplacian 8-tetangga (termasuk diagonal) ke citra identitas: pusat bernilai 9, delapan tetangga bernilai −1.',
    analysis:
      'Penajaman lebih kuat ke segala arah; lebih agresif menguatkan derau dan memicu halo dibanding Laplacian-4.',
  },
  {
    id: 'highpass-unsharp-boost',
    param: 'variant',
    values: ['unsharp-boost'],
    label: 'Unsharp Boost',
    formula: 'K = −s·G + (1 + s)·δ · Σw = 1, s ∈ [0, 5]',
    explanation:
      'Mengurangkan versi Gaussian G dari citra identitas δ lalu menambahkan kembali komponen tersebut dengan kekuatan s; kernel 3×3 dengan σ = 1.',
    analysis:
      'Kekuatan penajaman dapat diatur kontinu: s = 0 menghasilkan kernel identitas (citra tidak berubah), s besar mempertegas tepi sekaligus derau.',
  },
]

export const THEORY_CONTENT: Readonly<Record<string, TheoryEntry>> = {
  grayscale: {
    operationId: 'grayscale',
    moduleCode: 'A',
    title: 'RGB → Grayscale (Konversi Luminansi)',
    definition:
      'Mengubah citra berkanal RGB menjadi citra satu kanal intensitas dengan menyalin nilai Y yang sama ke kanal R, G, dan B. Tersedia tiga pendekatan: luminance berbobot, average, dan lightness.',
    formulas: [
      {
        label: 'Luminance (BT.601)',
        expression: 'Y = round(0.299·R + 0.587·G + 0.114·B)',
      },
      {
        label: 'Average',
        expression: 'Y = round((R + G + B) / 3)',
      },
      {
        label: 'Lightness',
        expression: 'Y = round((max(R, G, B) + min(R, G, B)) / 2)',
      },
      {
        label: 'Tampilan keluaran',
        expression: "R' = G' = B' = Y, A' = A",
        note: 'Nilai Y dijepit ke bilangan bulat [0, 255]; kanal alpha dipertahankan.',
      },
    ],
    steps: [
      'Baca setiap piksel RGBA dari buffer citra masukan.',
      'Pilih metode konversi: luminance, average, atau lightness.',
      'Hitung nilai Y dari kanal R, G, dan B menggunakan rumus metode terpilih.',
      'Bulatkan dan jepit Y ke rentang [0, 255], lalu tulis ke kanal R, G, B keluaran dengan alpha tetap.',
    ],
    analysis: [
      'Luminance paling sesuai dengan persepsi manusia karena kanal hijau diberi bobot terbesar; standar untuk analisis citra dan prasyarat thresholding.',
      'Average memberi bobot setara sehingga warna biru pekat tampak lebih terang daripada tampilan visual alaminya.',
      'Lightness mengambil nilai tengah kanal ekstrem sehingga warna jenuh seperti kuning dan cyan dapat terlihat lebih terang.',
      'Karena informasi warna hilang, gunakan grayscale hanya jika kebutuhan analisis memang berbasis intensitas, misalnya histogram dan penapisan spasial.',
    ],
    variants: GRAYSCALE_VARIANTS,
  },

  binary: {
    operationId: 'binary',
    moduleCode: 'A',
    title: 'RGB → Biner (Thresholding Dasar)',
    definition:
      'Mengubah citra RGB menjadi citra biner hitam-putih (0 atau 255) berdasarkan perbandingan luminansi setiap piksel terhadap ambang T.',
    formulas: [
      {
        label: 'Luminansi',
        expression: 'Y(x, y) = round(0.299·R + 0.587·G + 0.114·B)',
      },
      {
        label: 'Aturan keputusan',
        expression: "B(x, y) = 255 jika Y(x, y) > T\nB(x, y) = 0   jika Y(x, y) ≤ T",
        note: 'T berada pada [0, 255]; nilai default T = 128.',
      },
    ],
    steps: [
      'Hitung luminansi Y untuk setiap piksel RGB.',
      'Bandingkan Y dengan ambang T yang dipilih.',
      'Tetapkan 255 untuk piksel di atas ambang dan 0 untuk piksel lainnya.',
      'Tulis nilai biner yang sama ke kanal R, G, B dengan alpha dipertahankan.',
    ],
    analysis: [
      'Ambang T rendah membuat lebih banyak area menjadi putih (objek melebar); T tinggi membuat citra lebih gelap (objek menyusut).',
      'Sangat sensitif terhadap pencahayaan tidak merata; untuk citra dengan iluminasi beragam gunakan Adaptive Thresholding.',
      'Hasil biner cocok untuk mask, analisis bentuk, dan operasi logika; gunakan Auto Otsu pada modul Thresholding untuk memilih T secara otomatis.',
      'Titik dengan nilai tepat sama dengan T diperlakukan sebagai 0 karena aturan menggunakan perbandingan lebih besar (>).',
    ],
  },

  hsv: {
    operationId: 'hsv',
    moduleCode: 'A',
    title: 'RGB → HSV (Hue, Saturation, Value)',
    definition:
      'Mengonversi RGB menjadi ruang warna HSV yang memisahkan jenis warna (Hue), kemurnian warna (Saturation), dan kecerahan (Value). Aplikasi dapat menampilkan gabungan atau salah satu kanal saja.',
    formulas: [
      {
        label: 'Normalisasi kanal',
        expression: "R' = R/255, G' = G/255, B' = B/255",
      },
      {
        label: 'Value dan Saturation',
        expression:
          "V = max(R', G', B')\nS = 0 jika V = 0; (V − min(R', G', B')) / V jika V > 0",
      },
      {
        label: 'Hue (H ∈ [0°, 360°))',
        expression:
          "Jika max = R': H = 60·(((G' − B') / Δ) mod 6)\nJika max = G': H = 60·(((B' − R') / Δ) + 2)\nJika max = B': H = 60·(((R' − G') / Δ) + 4)\nΔ = V − min(R', G', B')",
      },
      {
        label: 'Pemetaan tampilan 8-bit',
        expression:
          'Gabungan: R_out = round(H/360·255), G_out = round(S·255), B_out = round(V·255)\nKanal tunggal: nilai kanal disalin ke R = G = B',
      },
    ],
    steps: [
      'Normalisasi setiap kanal RGB ke rentang [0, 1].',
      'Hitung V sebagai nilai kanal maksimum dan selisih Δ terhadap kanal minimum.',
      'Tentukan S dari Δ/V (nol bila V = 0) dan hitung H sesuai kanal maksimum.',
      'Petakan H, S, dan V ke keluaran 8-bit: komposit ke R, G, B atau kanal tunggal ke grayscale.',
      'Jepit nilai ke [0, 255] dan pertahankan alpha.',
    ],
    analysis: [
      'Hue memisahkan jenis warna dari kecerahan sehingga HSV populer untuk segmentasi objek berwarna.',
      'Saturation rendah berarti warna mendekati abu-abu; Value rendah berarti warna gelap.',
      'Hue bersifat siklik: merah berada di 0° dan 360°, sehingga ambang hue di sekitar merah perlu penanganan dua rentang.',
      'Pada tampilan gabungan, warna semu bukan warna asli citra; gunakan kanal tunggal untuk analisis intensitas komponen.',
    ],
    variants: HSV_VARIANTS,
  },

  ycbcr: {
    operationId: 'ycbcr',
    moduleCode: 'A',
    title: 'RGB → YCbCr (Luminance–Chrominance BT.601)',
    definition:
      'Mengonversi RGB menjadi ruang warna YCbCr yang memisahkan luminansi Y dari dua komponen krominansi Cb dan Cr. Standar ITU-R BT.601 dengan rentang 8-bit penuh.',
    formulas: [
      {
        label: 'Luminansi Y',
        expression: 'Y = round(0.299·R + 0.587·G + 0.114·B)',
      },
      {
        label: 'Krominansi Cb',
        expression: 'Cb = round(128 − 0.168736·R − 0.331264·G + 0.5·B)',
      },
      {
        label: 'Krominansi Cr',
        expression: 'Cr = round(128 + 0.5·R − 0.418688·G − 0.081312·B)',
      },
      {
        label: 'Pemetaan tampilan',
        expression:
          'Gabungan: R_out = Y, G_out = Cb, B_out = Cr\nKanal tunggal: nilai kanal disalin ke R = G = B',
      },
    ],
    steps: [
      'Ambil nilai R, G, B tiap piksel dalam rentang 0–255.',
      'Hitung Y, Cb, dan Cr dengan koefisien BT.601.',
      'Bulatkan dan jepit setiap komponen ke [0, 255].',
      'Tampilkan gabungan (Y→R, Cb→G, Cr→B) atau kanal tunggal sebagai grayscale; pertahankan alpha.',
    ],
    analysis: [
      'Y identik dengan metode luminance pada Grayscale sehingga cocok sebagai masukan thresholding dan filter spasial.',
      'Cb dan Cr berpusat di 128; piksel abu-abu memiliki Cb ≈ Cr ≈ 128 sehingga langsung terlihat sebagai netral.',
      'Pemisahan luminansi dan krominansi menjadi dasar kompresi JPEG, subsampling krominansi, dan deteksi warna kulit.',
      'Nilai krominansi dapat keluar dari rentang [0, 255] sebelum dijepit untuk warna jenuh ekstrem, sehingga perlu clamp.',
    ],
    variants: YCBCR_VARIANTS,
  },

  arithmetic: {
    operationId: 'arithmetic',
    moduleCode: 'B',
    title: 'Operasi Aritmetika (+, −, ×, ÷)',
    definition:
      'Mengoperasikan dua citra atau satu citra dengan skalar per piksel dan per kanal: penjumlahan, pengurangan, perkalian, atau pembagian. Operasi bersifat point-wise dan hasil selalu dijepit ke [0, 255].',
    formulas: [
      {
        label: 'Penjumlahan',
        expression: 'Citra B: C = clamp(A + B)\nSkalar: C = clamp(A + k)',
      },
      {
        label: 'Pengurangan',
        expression:
          'Citra B: C = clamp(A − B) atau |A − B|\nSkalar: C = clamp(A − k) atau |A − k|',
        note: 'Opsi selisih absolut menghilangkan tanda negatif sebelum penjepitan.',
      },
      {
        label: 'Perkalian',
        expression: 'Citra B: C = clamp((A × B) / 255)\nSkalar: C = clamp(A × k)',
      },
      {
        label: 'Pembagian',
        expression:
          'Citra B: C = clamp((A × 255) / max(B, 1))\nSkalar: C = clamp(A / k)',
        note: 'Penyebut citra minimal 1 dan skalar nol dijaga untuk mencegah division by zero.',
      },
      {
        label: 'Prasyarat dua citra',
        expression: 'B ′ = resample(B, W_A, H_A)',
        note: 'Citra B berukuran berbeda di-resample otomatis ke dimensi Citra A sebelum operasi (default bilinear).',
      },
    ],
    steps: [
      'Siapkan operan: jika mode Citra B dan dimensinya berbeda, resample Citra B ke dimensi Citra A.',
      'Tentukan operasi (+ / − / × / ÷) dan operan (Citra B atau skalar k).',
      'Hitung nilai baru setiap kanal R, G, B sesuai rumus; untuk mode pengurangan, terapkan |A − B| bila opsi absolut aktif.',
      'Jepit hasil ke [0, 255], bulatkan melalui Uint8ClampedArray, dan salin alpha dari Citra A.',
    ],
    analysis: [
      'Penjumlahan menaikkan kecerahan; area yang melampaui 255 mengalami clipping sehingga gradien halus dapat hilang.',
      'Pengurangan menggelapkan citra; selisih absolut berguna untuk menonjolkan perbedaan antara dua citra (misalnya background subtraction).',
      'Perkalian citra cenderung menggelapkan dan memperkuat kontras; pembagian menonjolkan rasio kanal dan sangat sensitif di dekat penyebut nol.',
      'Karena operasi dilakukan per kanal, hasil dapat mengubah keseimbangan warna bila kanal R, G, dan B memiliki distribusi berbeda.',
    ],
    variants: ARITHMETIC_VARIANTS,
  },

  logic: {
    operationId: 'logic',
    moduleCode: 'B',
    title: 'Operasi Logika (AND, OR, NOT, XOR)',
    definition:
      'Menggabungkan citra pada tingkat bit 8-bit (bitwise) atau pada tingkat Boolean berdasarkan threshold luminansi (mode biner). Operasi meliputi AND, OR, NOT, dan XOR.',
    formulas: [
      {
        label: 'Bitwise 8-bit (per kanal)',
        expression:
          'AND: C = A & B\nOR:  C = A | B\nXOR: C = A ^ B\nNOT: C = (~A) & 0xFF = 255 − A',
      },
      {
        label: 'Mode biner',
        expression:
          'A_on = (Y_A > T), B_on = (Y_B > T)\nAND: C = 255 jika A_on ∧ B_on\nOR: C = 255 jika A_on ∨ B_on\nXOR: C = 255 jika A_on ≠ B_on\nNOT: C = 255 jika ¬A_on',
        note: 'Keluaran mode biner selalu 0 atau 255; ambang default T = 128.',
      },
      {
        label: 'Operan',
        expression:
          'Citra B di-resample ke dimensi Citra A bila berbeda.\nNOT hanya membutuhkan Citra A.',
      },
    ],
    steps: [
      'Pilih mode: Bitwise 8-bit untuk operasi per bit nilai kanal, atau Biner untuk gerbang Boolean setelah threshold luminansi.',
      'Untuk operasi selain NOT, siapkan Citra B dan resample ke dimensi Citra A bila perlu.',
      'Terapkan operator logika (AND, OR, XOR, atau NOT) pada setiap piksel; pada mode biner, hitung status aktif dari luminansi > T.',
      'Tulis hasil 0/255 pada mode biner atau hasil 8-bit pada mode bitwise; salin alpha Citra A.',
    ],
    analysis: [
      'Mode bitwise bekerja pada representasi biner 8-bit tiap kanal, sehingga hasilnya dapat tampak sebagai warna aneh dan berguna untuk pengolahan bit-plan atau watermark.',
      'Mode biner mengubah citra menjadi mask logika, sehingga sangat cocok untuk penggabungan region of interest, irisan (AND), gabungan (OR), dan perbedaan (XOR).',
      'NOT bitwise ekuivalen dengan negatif kanal (255 − A); NOT biner membalik latar dan objek.',
      'Diperlukan ambang biner T yang tepat; ambang buruk membuat mask tidak sesuai dengan objek yang dimaksud.',
    ],
    variants: LOGIC_VARIANTS,
  },

  intensity: {
    operationId: 'intensity',
    moduleCode: 'B',
    title: 'Operasi Intensitas (Brightness, Contrast, Negative)',
    definition:
      'Mengubah intensitas piksel secara point-wise tanpa melibatkan piksel tetangga: menambah kecerahan (brightness), meregangkan kontras di sekitar titik tengah, atau membalik intensitas (negative).',
    formulas: [
      {
        label: 'Brightness',
        expression: "I' = clamp(I + Δ), Δ ∈ [−150, +150]",
        note: 'Berlaku sama untuk kanal R, G, dan B.',
      },
      {
        label: 'Contrast',
        expression:
          "F = 259(c + 255) / (255(259 − c)), c ∈ [−100, +100]\nI' = clamp(F·(I − 128) + 128)",
      },
      {
        label: 'Image Negative',
        expression: "I' = 255 − I",
      },
    ],
    steps: [
      'Pilih jenis operasi: brightness, contrast, atau negative.',
      'Untuk brightness, tambahkan Δ ke setiap kanal; untuk contrast, hitung faktor F dari parameter c lalu transformasikan terhadap 128.',
      'Untuk negative, balik setiap kanal dengan 255 − I tanpa parameter tambahan.',
      'Jepit hasil ke [0, 255] dan pertahankan alpha citra asli.',
    ],
    analysis: [
      'Brightness positif mencerahkan seluruh citra, tetapi area terang dapat jenuh (clipping 255) dan kehilangan detail.',
      'Contrast positif melebarkan rentang intensitas sehingga citra tampak lebih tegas; nilai ekstrem memicu clipping di kedua ujung.',
      'Contrast negatif memampatkan rentang menuju abu-abu 128 sehingga citra tampak pudar.',
      'Negative membalik terang-gelap dan berguna untuk memperjelas struktur gelap pada latar terang; operasi ini tidak mengubah kontras lokal secara relatif.',
    ],
    variants: INTENSITY_VARIANTS,
  },

  thresholding: {
    operationId: 'thresholding',
    moduleCode: 'B',
    title: 'Thresholding (Global, Otsu, Adaptive)',
    definition:
      'Mensegmentasi citra menjadi dua kelas (0 dan 255) berdasarkan perbandingan luminansi terhadap ambang. Tersedia ambang global manual, ambang otomatis Otsu, serta ambang adaptif terhadap rata-rata lokal.',
    formulas: [
      {
        label: 'Global',
        expression: 'g(x, y) = 255 jika Y(x, y) > T; 0 jika sebaliknya',
      },
      {
        label: 'Otsu',
        expression: 'T* = argmax_T [ω₀(T)·ω₁(T)·(μ₀(T) − μ₁(T))²]',
      },
      {
        label: 'Adaptive',
        expression:
          'T(x, y) = localMean(x, y) − C\ng(x, y) = 255 jika Y(x, y) > T(x, y); 0 jika sebaliknya',
        note: 'localMean dihitung pada blok k×k (ganjil, 3–31) dengan metode Local Mean atau Gaussian.',
      },
    ],
    steps: [
      'Pilih metode thresholding: Global (dengan slider T atau tombol Auto Otsu) atau Adaptive.',
      'Untuk Global, tetapkan ambang T pada [0, 255]; Auto Otsu menghitung T* dari histogram luminansi Citra A.',
      'Untuk Adaptive, pilih metode Local Mean/Gaussian, ukuran blok k ganjil 3–31, dan konstanta C.',
      'Bandingkan luminansi setiap piksel terhadap ambang yang berlaku dan tulis hasil 0 atau 255 ke RGB dengan alpha dipertahankan.',
    ],
    analysis: [
      'Global Thresholding efektif bila citra memiliki distribusi bimodal dan pencahayaan seragam.',
      'Otsu memilih ambang yang memaksimalkan pemisahan varians antarkelas sehingga mengurangi coba-coba manual.',
      'Adaptive Thresholding mengikuti perubahan pencahayaan lokal sehingga lebih baik untuk dokumen atau citra dengan bayangan bertahap.',
      'Nilai C menggeser ambang lokal: C lebih besar membuat lebih banyak piksel menjadi putih; C negatif membuat hasil lebih gelap.',
    ],
  },

  'thresholding-global': {
    operationId: 'thresholding-global',
    moduleCode: 'B',
    title: 'Thresholding Global',
    definition:
      'Menetapkan satu ambang T untuk seluruh citra. Setiap piksel bernilai 255 bila luminansinya lebih besar dari T dan 0 bila sebaliknya. Tombol Auto Otsu mengisi T dengan hasil optimasi Otsu.',
    formulas: [
      {
        label: 'Luminansi',
        expression: 'Y = round(0.299·R + 0.587·G + 0.114·B)',
      },
      {
        label: 'Aturan segmentasi',
        expression: "g(x, y) = 255 jika Y(x, y) > T\n0 jika Y(x, y) ≤ T",
        note: 'T ∈ [0, 255]; default T = 128.',
      },
    ],
    steps: [
      'Hitung luminansi setiap piksel dari kanal RGB.',
      'Pilih T secara manual dengan slider/input angka atau tekan Auto Otsu untuk memakai T* dari computeOtsuThreshold.',
      'Terapkan aturan gating Y > T untuk seluruh piksel.',
      'Tulis nilai 0/255 ke kanal R, G, B dan pertahankan alpha.',
    ],
    analysis: [
      'T dapat diatur langsung untuk eksplorasi pengaruh ambang pada objek dan latar.',
      'Cocok untuk citra dua kelas dengan kontras tinggi dan pencahayaan merata.',
      'Jika T terlalu rendah, area latar masuk ke objek (lebih banyak putih); jika terlalu tinggi, objek gelap hilang.',
      'Tombol Auto Otsu membantu memilih T yang memisahkan dua puncak histogram secara otomatis.',
    ],
  },

  'thresholding-otsu': {
    operationId: 'thresholding-otsu',
    moduleCode: 'B',
    title: 'Thresholding Otsu (Ambang Otomatis)',
    definition:
      'Menentukan ambang global optimal secara otomatis dengan memaksimalkan varians antarkelas (between-class variance) dari histogram luminansi citra.',
    formulas: [
      {
        label: 'Normalisasi histogram',
        expression: 'p(k) = n_k / (M · N), k = 0…255',
      },
      {
        label: 'Bobot kumulatif kelas',
        expression:
          'ω₀(T) = Σ_{k=0}^{T} p(k)\nω₁(T) = 1 − ω₀(T)',
      },
      {
        label: 'Rata-rata kelas',
        expression:
          'μ₀(T) = (Σ_{k=0}^{T} k·p(k)) / ω₀(T)\nμ₁(T) = (Σ_{k=T+1}^{255} k·p(k)) / ω₁(T)',
      },
      {
        label: 'Varians antarkelas',
        expression: 'σ_b²(T) = ω₀(T)·ω₁(T)·(μ₀(T) − μ₁(T))²\nT* = argmax_{0 ≤ T < 255} σ_b²(T)',
      },
    ],
    steps: [
      'Hitung histogram luminansi 256 bin dari Citra A.',
      'Iterasi T dari 0 sampai 254; akumulasikan bobot dan jumlah intensitas latar.',
      'Hitung varians antarkelas untuk setiap T dan simpan T dengan varians terbesar.',
      'Gunakan T* sebagai ambang pada aturan global Y > T*.',
    ],
    analysis: [
      'Otsu bekerja paling baik pada histogram bimodal dengan dua puncak yang terpisah.',
      'Pada citra tidak merata pencahayaannya, satu ambang global dapat gagal; gunakan Adaptive Thresholding.',
      'Nilai T* adalah integer 0–255 yang relatif stabil terhadap perubahan skala kecil, namun tetap bergantung pada proporsi area objek dan latar.',
      'Implementasi engine memakai histogram luminansi dan pemindaian 256 tingkat sehingga biaya komputasinya rendah.',
    ],
  },

  'thresholding-adaptive': {
    operationId: 'thresholding-adaptive',
    moduleCode: 'B',
    title: 'Adaptive Thresholding (Local Mean / Gaussian)',
    definition:
      'Menghitung ambang berbeda untuk setiap piksel berdasarkan rata-rata luminansi lingkungan lokalnya. Mengatasi pencahayaan tidak merata dengan menggeser ambang melalui konstanta C.',
    formulas: [
      {
        label: 'Local Mean',
        expression:
          'T(x, y) = (1 / k²)·Σ_{i=−h}^{h} Σ_{j=−h}^{h} Y(x + i, y + j) − C\nh = (k − 1)/2',
        note: 'Jendela dipotong pada batas citra; k ganjil 3–31.',
      },
      {
        label: 'Gaussian lokal',
        expression:
          'T(x, y) = ΣΣ w(i, j)·Y(x + i, y + j) − C\nw(i, j) ∝ exp(−(i² + j²)/(2σ²)), Σw = 1',
        note: 'σ mengikuti ukuran blok (0.3·((k − 1)·0.5 − 1) + 0.8).',
      },
      {
        label: 'Keputusan',
        expression: 'g(x, y) = 255 jika Y(x, y) > T(x, y); 0 jika sebaliknya',
      },
    ],
    steps: [
      'Hitung luminansi seluruh piksel citra.',
      'Tentukan ukuran blok ganjil k (3–31) dan metode Local Mean atau Gaussian.',
      'Hitung rata-rata lokal untuk setiap piksel dengan penanganan tepi (jendela terpotong atau replikasi tepi).',
      'Kurangkan konstanta C dari rata-rata lokal untuk memperoleh ambang T(x, y), lalu terapkan aturan Y > T(x, y).',
    ],
    analysis: [
      'Adaptif terhadap bayangan dan gradien pencahayaan sehingga lebih andal untuk citra dokumen atau kamera dengan iluminasi tidak rata.',
      'Blok kecil membuat ambang sangat lokal dan responsif tetapi dapat memunculkan noise; blok besar mendekati perilaku global.',
      'C positif membuat ambang lebih rendah sehingga lebih banyak piksel menjadi putih; C negatif membuat hasil lebih gelap.',
      'Metode Gaussian memberi bobot lebih besar pada pusat jendela sehingga transisi lebih halus dibanding Local Mean kotak.',
    ],
    variants: ADAPTIVE_VARIANTS,
  },

  histogram: {
    operationId: 'histogram',
    moduleCode: 'C',
    title: 'Histogram & Normalisasi p(rk)',
    definition:
      'Menghitung distribusi frekuensi intensitas piksel untuk kanal luminansi dan tiap kanal RGB, serta menampilkan probabilitas ternormalisasi p(rk) dan CDF. Operasi ini tidak mengubah piksel citra.',
    formulas: [
      {
        label: 'Probabilitas ternormalisasi',
        expression: 'p(r_k) = n_k / (M · N), k = 0, 1, …, 255',
        note: 'n_k = jumlah piksel bernilai intensitas k; M·N = total piksel.',
      },
      {
        label: 'Sifat distribusi',
        expression: 'Σ_{k=0}^{255} p(r_k) = 1, 0 ≤ p(r_k) ≤ 1',
      },
      {
        label: 'Fungsi distribusi kumulatif',
        expression: 'CDF(r_k) = Σ_{j=0}^{k} p(r_j)',
        note: 'CDF bernilai akhir 1 dan menjadi dasar Histogram Matching.',
      },
    ],
    steps: [
      'Telusuri setiap piksel citra dan hitung histogram luminansi serta kanal R, G, B pada 256 bin.',
      'Normalisasi setiap bin dengan membagi frekuensi dengan total piksel M·N.',
      'Hitung CDF kumulatif dari probabilitas ternormalisasi.',
      'Tampilkan grafik pada panel Histogram; citra hasil disalin identik karena operasi ini bersifat analisis.',
    ],
    analysis: [
      'Histogram lebar dan menyebar menandakan kontras tinggi; histogram sempit di tengah menandakan kontras rendah.',
      'Dua puncak terpisah mengindikasikan citra bimodal yang cocok untuk thresholding global/Otsu.',
      'Puncak tunggal di dekat 0 atau 255 menandakan under-exposure atau over-exposure dengan area clipping.',
      'Normalisasi p(rk) memudahkan perbandingan antar citra dengan ukuran berbeda karena jumlah total selalu 1.',
    ],
  },

  'histogram-stretching': {
    operationId: 'histogram-stretching',
    moduleCode: 'C',
    title: 'Histogram Stretching (Peregangan Kontras)',
    definition:
      'Memetakan ulang rentang intensitas aktual [low, high] ke rentang penuh [0, 255] secara linear per kanal sehingga kontras citra meningkat. Persentil clipping dapat digunakan untuk mengabaikan pencilan di kedua ujung histogram.',
    formulas: [
      {
        label: 'Batas bawah dan atas',
        expression:
          'clip = clipPercent / 100\nlow = min{ r | CDF(r) ≥ clip }\nhigh = min{ r | CDF(r) ≥ 1 − clip }',
        note: 'Bila clipPercent = 0, low/high adalah intensitas minimum/maksimum aktual; clipPercent ∈ [0, 5]%.',
      },
      {
        label: 'Transformasi linear (LUT)',
        expression: "r' = clamp(round((r − low) · 255 / (high − low)))",
        note: 'Bila high ≤ low (citra konstan), LUT bersifat identitas r′ = r.',
      },
      {
        label: 'Penerapan',
        expression: 'R′ = LUT_R(R), G′ = LUT_G(G), B′ = LUT_B(B)',
      },
    ],
    steps: [
      'Hitung histogram dan CDF terpisah untuk kanal R, G, dan B.',
      'Tentukan low dan high per kanal dari persentil clipping atau min/max aktual.',
      'Bangun LUT 256 entri dengan pemetaan linear ke [0, 255]; gunakan identitas bila rentang nol.',
      'Terapkan LUT ke setiap kanal piksel dan pertahankan alpha.',
    ],
    analysis: [
      'Sangat efektif untuk citra berkontras rendah dengan rentang intensitas sempit, karena histogram melebar memenuhi 0–255.',
      'Clipping 0% memakai min–max aktual; clipping kecil (mis. 1–2%) mengabaikan segelintir pencilan/noise agar rentang tidak terhambat.',
      'Karena dilakukan per kanal, perbedaan rentang R/G/B dapat mengubah keseimbangan warna; jika ingin mempertahankan hue, gunakan rasio yang sama untuk ketiga kanal.',
      'Pada citra yang sudah memenuhi 0–255 atau citra konstan, stretching tidak memberikan perubahan berarti.',
    ],
  },

  'histogram-matching': {
    operationId: 'histogram-matching',
    moduleCode: 'C',
    title: 'Histogram Matching (Spesifikasi Histogram)',
    definition:
      'Mengubah distribusi intensitas Citra A agar menyerupai distribusi Citra Referensi (Citra B) menggunakan pemetaan melalui CDF. Dilakukan per kanal R, G, B dengan LUT 256 tingkat.',
    formulas: [
      {
        label: 'CDF sumber dan referensi',
        expression:
          's = T(r) = CDF_src(r)\nG(z) = CDF_ref(z)',
      },
      {
        label: 'Pemetaan balik',
        expression: 'z = G⁻¹(s) = min{ z | CDF_ref(z) ≥ CDF_src(r) }',
      },
      {
        label: 'LUT per kanal',
        expression: 'LUT_C(r) = z untuk C ∈ {R, G, B}\nC′ = LUT_C(C)',
        note: 'Dimensi Citra Referensi bebas karena yang dicocokkan adalah histogram, bukan posisi piksel.',
      },
    ],
    steps: [
      'Hitung histogram dan CDF kanal R, G, B untuk Citra A (sumber) dan Citra Referensi.',
      'Untuk setiap tingkat r pada sumber, cari z terkecil pada referensi yang CDF-nya mencapai atau melewati CDF sumber.',
      'Susun LUT 256 entri per kanal dari hasil pencarian tersebut.',
      'Petakan setiap piksel Citra A melalui LUT kanal yang sesuai dan pertahankan alpha.',
    ],
    analysis: [
      'Menghasilkan citra dengan sebaran warna/intensitas menyerupai referensi sehingga berguna untuk color transfer dan penyeragaman antar citra.',
      'Jika Citra Referensi kontras tinggi, hasil cenderung kontras tinggi; jika referensi gelap, hasil ikut bergeser gelap.',
      'Karena masing-masing kanal dipetakan terpisah, warna dapat berubah cukup jauh; pilih referensi yang paletnya sesuai kebutuhan.',
      'Pemetaan bersifat monoton tetapi dapat banyak-ke-satu, sehingga detail halus pada tingkat intensitas tertentu bisa terkompresi.',
    ],
  },

  translate: {
    operationId: 'translate',
    moduleCode: 'D',
    title: 'Translasi (Pergeseran Posisi)',
    definition:
      'Menggeser seluruh piksel citra sejauh dx horizontal dan dy vertikal tanpa mengubah nilai piksel. Area yang bergeser keluar kanvas dipotong dan area kosong diisi hitam opaque.',
    formulas: [
      {
        label: 'Pemetaan keluaran',
        expression: 'I′(x, y) = I(x − dx, y − dy)',
      },
      {
        label: 'Aturan batas',
        expression:
          'Jika (x − dx, y − dy) di luar [0, W−1]×[0, H−1], maka I′ = (0, 0, 0, 255)',
        note: 'dx > 0 menggeser ke kanan, dy > 0 menggeser ke bawah (sumbu y layar).',
      },
    ],
    steps: [
      'Bulatkan dx dan dy ke nilai piksel terdekat.',
      'Untuk setiap piksel keluaran (x, y), hitung koordinat sumber (x − dx, y − dy).',
      'Jika koordinat sumber di dalam citra, salin RGBA; jika di luar, isi hitam opaque.',
    ],
    analysis: [
      'Translasi tidak melibatkan interpolasi sehingga citra tidak dihaluskan dan tidak timbul artefak interpolasi.',
      'Pergeseran besar memotong sebagian citra di sisi yang berlawanan dengan arah geser dan menambah area hitam di sisi lainnya.',
      'Berguna untuk demonstrasi registrasi citra dan pemahaman koordinat piksel, termasuk konvensi sumbu y yang mengarah ke bawah.',
    ],
  },

  rotate: {
    operationId: 'rotate',
    moduleCode: 'D',
    title: 'Rotasi (Inverse Mapping + Interpolasi)',
    definition:
      'Memutar citra terhadap titik pusat dengan sudut tertentu menggunakan inverse mapping. Tersedia interpolasi Nearest Neighbor atau Bilinear serta opsi memperluas kanvas mengikuti bounding box hasil rotasi.',
    formulas: [
      {
        label: 'Pusat rotasi',
        expression:
          'c_src = ((W − 1)/2, (H − 1)/2)\nc_dst = ((W′ − 1)/2, (H′ − 1)/2)',
      },
      {
        label: 'Inverse mapping',
        expression:
          'dx = x − c_dst,x, dy = y − c_dst,y\nx_src = cosθ·dx + sinθ·dy + c_src,x\ny_src = −sinθ·dx + cosθ·dy + c_src,y',
        note: 'θ = angle·π/180; sudut positif searah jarum jam pada layar dengan sumbu y ke bawah.',
      },
      {
        label: 'Dimensi dengan Expand',
        expression:
          'W′ = ceil(|W·cosθ| + |H·sinθ|)\nH′ = ceil(|W·sinθ| + |H·cosθ|)',
        note: 'Tanpa Expand, W′ = W dan H′ = H sehingga sudut miring memotong sebagian sudut citra.',
      },
    ],
    steps: [
      'Tentukan sudut rotasi dan opsi Expand; hitung pusat serta dimensi keluaran.',
      'Untuk setiap piksel keluaran, lakukan inverse mapping ke koordinat sumber.',
      'Tolak piksel yang koordinat sumbernya di luar citra dan isi hitam opaque.',
      'Ambil sampel dengan Nearest Neighbor atau Bilinear, jepit ke [0, 255], dan tulis dengan alpha sumber.',
    ],
    analysis: [
      'Inverse mapping memastikan setiap piksel keluaran terisi (tidak ada lubang piksel) karena iterasi dilakukan dari kanvas tujuan.',
      'Nearest Neighbor mempertahankan nilai asli tetapi menimbulkan gerigi (aliasing) pada tepi miring.',
      'Bilinear menghasilkan tepi lebih halus dengan sedikit pelembutan; nilai baru dihitung dari empat tetangga.',
      'Tanpa Expand, citra berukuran tetap sehingga sudut-sudut yang terputar keluar kanvas hilang; Expand mencegah kehilangan area.',
    ],
    variants: ROTATE_VARIANTS,
  },

  scale: {
    operationId: 'scale',
    moduleCode: 'D',
    title: 'Scaling (Pembesaran / Pengecilan)',
    definition:
      'Mengubah ukuran citra berdasarkan faktor skala horizontal scaleX dan vertikal scaleY dengan inverse mapping pixel-center. Dimensi keluaran dihitung dari ukuran asli dikali faktor skala, dengan opsi kunci rasio aspek.',
    formulas: [
      {
        label: 'Dimensi keluaran',
        expression: 'W′ = max(1, round(W · scaleX))\nH′ = max(1, round(H · scaleY))',
      },
      {
        label: 'Inverse mapping pixel-center',
        expression:
          'x_src = (x + 0.5)·(W / W′) − 0.5\ny_src = (y + 0.5)·(H / H′) − 0.5',
        note: 'Koordinat sumber di luar batas dijepit ke tepi citra (edge-clamp).',
      },
      {
        label: 'Interpolasi',
        expression:
          'Nearest: I′(x, y) = I(round(x_src), round(y_src))\nBilinear: interpolasi empat tetangga di sekitar (x_src, y_src)',
      },
    ],
    steps: [
      'Tentukan scaleX dan scaleY (0.25–2 di UI) serta interpolasi Nearest Neighbor atau Bilinear.',
      'Hitung dimensi keluaran W′ dan H′ dari faktor skala.',
      'Untuk setiap piksel keluaran, lakukan inverse mapping pixel-center ke koordinat sumber.',
      'Ambil sampel sesuai interpolasi, jepit koordinat ke tepi citra, lalu tulis RGBA hasil.',
    ],
    analysis: [
      'Pembesaran (skala > 1) dengan Bilinear menghasilkan transisi lebih mulus; Nearest Neighbor mempertahankan nilai asli tetapi tampak blok saat zoom.',
      'Pengecilan (skala < 1) dengan Nearest Neighbor mudah menimbulkan aliasing; Bilinear memberi hasil lebih halus tetapi tetap bisa kehilangan detail halus.',
      'Kunci rasio aspek memastikan scaleX = scaleY sehingga objek tidak terdistorsi; melepas kunci memungkinkan peregangan non-uniform.',
      'Pixel-center mapping menjaga pusat citra tetap di tengah dan menghindari pergeseran setengah piksel saat ukuran berubah.',
    ],
    variants: SCALE_VARIANTS,
  },

  flip: {
    operationId: 'flip',
    moduleCode: 'D',
    title: 'Flipping (Pencerminan Citra)',
    definition:
      'Mencerminkan citra secara horizontal, vertikal, atau keduanya dengan memetakan koordinat piksel secara langsung tanpa interpolasi. Nilai piksel tidak berubah, hanya posisinya yang ditukar.',
    formulas: [
      {
        label: 'Horizontal',
        expression: 'I′(x, y) = I(W − 1 − x, y)',
      },
      {
        label: 'Vertikal',
        expression: 'I′(x, y) = I(x, H − 1 − y)',
      },
      {
        label: 'Keduanya',
        expression: 'I′(x, y) = I(W − 1 − x, H − 1 − y)',
      },
    ],
    steps: [
      'Pilih arah flipping: horizontal, vertikal, atau keduanya.',
      'Untuk setiap piksel (x, y) pada keluaran, tentukan koordinat sumber sesuai rumus arah.',
      'Salin seluruh kanal RGBA dari piksel sumber; tidak ada interpolasi atau perubahan nilai.',
    ],
    analysis: [
      'Operasi lossless terhadap nilai piksel karena hanya menukar posisi; tidak ada pelembutan atau artefak.',
      'Flipping horizontal sering dipakai untuk koreksi orientasi kamera atau augmentasi data; flipping vertikal untuk koreksi cermin.',
      'Flipping keduanya ekuivalen dengan rotasi 180° karena pemetaan koordinatnya tepat pada pusat piksel tanpa interpolasi.',
    ],
    variants: FLIP_VARIANTS,
  },

  gaussian: {
    operationId: 'gaussian',
    moduleCode: 'E',
    title: 'Low-Pass · Gaussian Filter',
    definition:
      'Menghaluskan citra dengan konvolusi kernel Gaussian 2D yang berbobot lebih besar di pusat dan mengecil mulus ke tepi. Kernel dinormalisasi Σw = 1 sehingga kecerahan rata-rata citra terjaga; ukuran 3×3, 5×5, atau 7×7 dan sigma σ dapat diatur.',
    formulas: [
      {
        label: 'Fungsi Gaussian kontinu',
        expression: 'G(x, y) = (1 / (2πσ²)) · exp(−(x² + y²) / (2σ²))',
      },
      {
        label: 'Kernel diskret ternormalisasi',
        expression:
          'w(i, j) = exp(−(i² + j²) / (2σ²)) / Σ_{i,j} exp(−(i² + j²) / (2σ²))',
        note: 'i, j adalah offset relatif terhadap pusat kernel; Σw = 1.',
      },
      {
        label: 'Konvolusi 2D',
        expression:
          'g(x, y) = clamp(Σ_{j=−h}^{h} Σ_{i=−h}^{h} w(i, j)·f(x + i, y + j))\nh = (k − 1)/2',
        note: 'Batas tepi menggunakan edge-clamp (replikasi) atau zero-padding (luar = 0).',
      },
    ],
    steps: [
      'Pilih ukuran kernel ganjil k (3, 5, atau 7) dan sigma σ (0.1–5).',
      'Hitung bobot Gaussian setiap sel kernel dari offset pusat, lalu normalisasi agar total bobot Σw = 1.',
      'Untuk setiap piksel, kalikan kernel dengan tetangga sesuai mode batas tepi (clamp atau zero), lalu jumlahkan per kanal R, G, B.',
      'Jepit hasil ke [0, 255], bulatkan, dan pertahankan alpha. Lakukan per kanal secara independen.',
    ],
    analysis: [
      'Sigma lebih besar menghasilkan bobot lebih menyebar sehingga penghalusan lebih kuat; ukuran kernel harus cukup besar agar bobot di tepi tidak terpotong.',
      'Gaussian bersifat isotropik dan respons frekuensinya menurun mulus, sehingga tepi melunak tanpa riak yang khas pada kernel kotak.',
      'Menekan derau frekuensi tinggi dan tekstur halus, tetapi juga mengurangi ketajaman tepi dan detail kecil.',
      'Gunakan sebagai tahap prapemrosesan sebelum segmentasi atau deteksi tepi; bandingkan dengan Mean/Box untuk melihat perbedaan kualitas tepi.',
    ],
    extraSections: [
      {
        title: 'Catatan Khusus Gaussian',
        items: [
          'Bobot pusat selalu terbesar; tetangga diagonal menerima bobot lebih kecil daripada tetangga ortogonal karena jarak kuadratnya lebih besar.',
          'Jika sigma sangat kecil relatif terhadap ukuran kernel, bobot tepi mendekati nol dan kernel efektif menyusut; naikkan ukuran kernel atau sesuaikan sigma.',
          'Mode batas tepi clamp menjaga kecerahan area perbatasan, sedangkan zero-padding menciptakan tepi gelap karena piksel luar dianggap nol.',
        ],
      },
    ],
  },

  mean: {
    operationId: 'mean',
    moduleCode: 'E',
    title: 'Low-Pass · Mean Filter',
    definition:
      'Menghaluskan citra dengan mengganti setiap piksel dengan rata-rata aritmetika seluruh piksel dalam jendela k×k seragam. Setiap bobot bernilai 1/k² sehingga Σw = 1 dan kecerahan global tidak berubah.',
    formulas: [
      {
        label: 'Bobot kernel',
        expression: 'w(i, j) = 1 / k², untuk semua i, j ∈ {−(k−1)/2, …, (k−1)/2}',
      },
      {
        label: 'Konvolusi Mean',
        expression:
          'g(x, y) = clamp((1 / k²) · Σ_{j} Σ_{i} f(x + i, y + j))',
        note: 'Σw = k²·(1/k²) = 1; k ∈ {3, 5, 7}; tepi clamp atau zero.',
      },
    ],
    steps: [
      'Pilih ukuran kernel k (3×3, 5×5, atau 7×7) dan mode batas tepi.',
      'Bangun kernel seragam dengan setiap sel bernilai 1/k².',
      'Jumlahkan nilai tetangga pada jendela k×k (dengan clamp/zero di tepi) lalu bagi dengan k².',
      'Jepit hasil ke [0, 255] per kanal dan pertahankan alpha.',
    ],
    analysis: [
      'Meratakan derau acak secara lokal: varians derau turun sebanding 1/k² pada area homogen.',
      'Semakin besar k, semakin kuat blur dan semakin banyak detail tepi yang hilang.',
      'Respons frekuensi berbentuk sinc sehingga memiliki sidelobe; pola periodik dapat memunculkan riak yang tidak muncul pada Gaussian.',
      'Implementasi dapat dipisahkan (separable) menjadi dua lintasan 1D sehingga cepat, meskipun hasil akhirnya tetap kotak.',
    ],
    extraSections: [
      {
        title: 'Catatan Khusus Mean Filter',
        items: [
          'Mean Filter adalah bentuk paling dasar Low-Pass Filter dan sering menjadi baseline pembanding untuk Gaussian.',
          'Karena semua bobot sama, piksel pencilan (noise impuls) tetap menyebar ke seluruh jendela sebagai nilai rata-rata.',
          'Kernel 3×3 cocok untuk perataan ringan; 5×5 dan 7×7 memberi efek blur jauh lebih kuat dengan risiko kehilangan struktur halus.',
        ],
      },
    ],
  },

  box: {
    operationId: 'box',
    moduleCode: 'E',
    title: 'Low-Pass · Box Filter',
    definition:
      'Menghaluskan citra dengan jendela persegi seragam (box) berukuran k×k. Pada implementasi ini Box Filter identik secara matematis dengan Mean Filter: seluruh bobot bernilai 1/k² dan dinormalisasi Σw = 1.',
    formulas: [
      {
        label: 'Kernel Box',
        expression:
          'K = (1 / k²) · J_{k×k}\nJ_{k×k} = matriks berukuran k×k yang seluruh elemennya 1',
      },
      {
        label: 'Konvolusi Box',
        expression:
          'g(x, y) = clamp(Σ_{j} Σ_{i} w(i, j)·f(x + i, y + j)), w = 1/k²',
        note: 'Σw = 1; ukuran k ∈ {3, 5, 7}; tepi clamp atau zero.',
      },
    ],
    steps: [
      'Pilih ukuran kernel k (3×3, 5×5, atau 7×7) dan mode batas tepi.',
      'Bentuk matriks persegi dengan bobot seragam 1/k².',
      'Terapkan konvolusi 2D pada setiap kanal RGB.',
      'Jepit ke [0, 255] dan pertahankan alpha citra asli.',
    ],
    analysis: [
      'Secara matematis Box Filter dan Mean Filter adalah operator yang sama untuk jendela persegi seragam; perbedaan penamaan menekankan bentuk kotak pada domain spasial.',
      'Transformasi Fourier-nya adalah sinc 2D: ada riak (ringing) pada tepi tajam dan tidak ada pilihan bobot berbasis jarak seperti Gaussian.',
      'Sangat mudah dihitung dan dapat dipercepat dengan integral image atau pemisahan 1D; cocok untuk demonstrasi dasar konvolusi Low-Pass.',
      'Untuk kualitas penghalusan yang lebih halus di sekitar tepi, Gaussian dengan sigma terkendali biasanya lebih disukai.',
    ],
    extraSections: [
      {
        title: 'Catatan Khusus Box Filter',
        items: [
          'Seluruh bobot positif dan jumlahnya tepat 1; citra seragam (semua piksel 120) akan tetap menghasilkan 120 pada mode clamp.',
          'Semakin besar ukuran kotak, semakin rendah frekuensi cut-off dan semakin lebar area yang tampak kabur.',
          'Karena bobot seragam, Box Filter bereaksi sama terhadap piksel pusat dan piksel tepi jendela; ini membedakannya dari Gaussian yang memberi prioritas pada pusat.',
        ],
      },
    ],
  },

  highpass: {
    operationId: 'highpass',
    moduleCode: 'E',
    title: 'High-Pass Sharpening (Laplacian & Unsharp Boost)',
    definition:
      'Menonjolkan frekuensi tinggi (tepi) dengan kernel penajaman yang mempertahankan komponen identitas (δ) dan menambahkan komponen diferensial. Tersedia Laplacian-4, Laplacian-8, dan Unsharp Boost dengan kekuatan s yang dapat diatur; seluruh kernel dinormalisasi Σw = 1.',
    formulas: [
      {
        label: 'Laplacian-4 (3×3)',
        expression: 'K₄ = [[0, −1, 0], [−1, 5, −1], [0, −1, 0]]\nΣw = 0 − 1 + 0 − 1 + 5 − 1 + 0 − 1 + 0 = 1',
      },
      {
        label: 'Laplacian-8 (3×3)',
        expression: 'K₈ = [[−1, −1, −1], [−1, 9, −1], [−1, −1, −1]]\nΣw = −8 + 9 = 1',
      },
      {
        label: 'Unsharp Boost (3×3)',
        expression:
          'G = Gaussian 3×3 (σ = 1)\nK_s = −s·G + (1 + s)·δ\nΣw = −s·1 + (1 + s)·1 = 1, s ∈ [0, 5]',
        note: 'δ adalah kernel identitas (1 di pusat, 0 di lainnya); s = 0 menghasilkan identitas.',
      },
      {
        label: 'Konvolusi High-Pass',
        expression:
          'g(x, y) = clamp(Σ_{j=−1}^{1} Σ_{i=−1}^{1} K(i, j)·f(x + i, y + j))',
      },
    ],
    steps: [
      'Pilih varian kernel: Laplacian-4, Laplacian-8, atau Unsharp Boost.',
      'Untuk Unsharp Boost, atur kekuatan s pada rentang 0–5; untuk Laplacian, bobot sudah tetap.',
      'Terapkan konvolusi 3×3 pada setiap kanal dengan mode batas tepi clamp atau zero.',
      'Jepit hasil ke [0, 255] dan pertahankan alpha; periksa histogram untuk mendeteksi clipping dan halo.',
    ],
    analysis: [
      'Menajamkan tepi dengan menambah komponen frekuensi tinggi ke citra; hasil tampak lebih tegas tetapi derau ikut menguat.',
      'Laplacian-8 lebih agresif daripada Laplacian-4 karena melibatkan delapan tetangga termasuk diagonal dan bobot negatif lebih besar.',
      'Unsharp Boost memberi kontrol kontinu: s kecil untuk penajaman halus, s besar berisiko halo/overshoot di sekitar tepi kontras tinggi.',
      'Karena Σw = 1, area homogen (termasuk citra seragam 120) tidak berubah nilai; hanya perubahan lokal yang diperkuat.',
      'Gunakan High-Pass setelah Low-Pass jika citra berderau, atau turunkan kekuatan s untuk menghindari artefak.',
    ],
    variants: HIGH_PASS_VARIANTS,
    extraSections: [
      {
        title: 'Catatan Khusus High-Pass Sharpening',
        items: [
          'Laplacian-4 responsif terhadap tepi horizontal/vertikal; Laplacian-8 juga memperkuat tepi diagonal.',
          'Halo muncul ketika nilai hasil melewati batas terang/gelap di sekitar tepi, terutama pada s besar atau Laplacian-8.',
          'High-Pass Sharpening bukan filter peredam derau; jika tujuan utama pengurangan derau, gunakan Low-Pass atau filter median.',
        ],
      },
    ],
  },
}

export function getTheoryContent(
  operationId: string,
  params: Record<string, unknown> = {},
): TheoryEntry | null {
  if (operationId === 'thresholding') {
    const method = typeof params.method === 'string' ? params.method : 'global'
    if (method === 'otsu') return THEORY_CONTENT['thresholding-otsu'] ?? null
    if (method === 'adaptive') return THEORY_CONTENT['thresholding-adaptive'] ?? null
    return THEORY_CONTENT['thresholding-global'] ?? null
  }
  return THEORY_CONTENT[operationId] ?? null
}

export function getActiveTheoryVariant(
  entry: TheoryEntry,
  params: Record<string, unknown>,
): TheoryVariant | null {
  if (!entry.variants) return null
  for (const variant of entry.variants) {
    const value = params[variant.param]
    if (typeof value === 'string' && variant.values.includes(value)) return variant
  }
  return null
}

export const THEORY_ENTRY_COUNT = Object.keys(THEORY_CONTENT).length

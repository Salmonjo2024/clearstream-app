# ImpoClear Enterprise MVP

## Ringkasan
Membangun aplikasi operasional customs clearance impor Indonesia dengan pengalaman desktop-first yang tetap nyaman di tablet dan ponsel. Rilis awal mencakup autentikasi, dashboard berbasis peran, shipment dan dokumen, workflow CS/PIB, simulator CEISA, customs tracking, exception, pembayaran, DO/trucking, serta dashboard eksekutif.

## Yang akan dibangun
- Login email/password dan Google, dilanjutkan ke workspace sesuai peran pengguna.
- Navigasi aplikasi enterprise dengan enam dashboard: Customer, CS, PIB, Customs Simulator, Operations, dan Executive.
- Dashboard eksekutif berisi KPI, SLA, risiko demurrage, distribusi jalur, tren clearance, exception, dan aktivitas terbaru.
- Daftar shipment yang dapat dicari/filter, detail shipment, timeline checkpoint, status dokumen, pembayaran, exception, DO, dan trucking.
- Form pembuatan shipment dan upload dokumen ke penyimpanan privat.
- Board kerja CS untuk verifikasi dokumen, permintaan revisi, dan penerusan ke tim PIB.
- Workspace PIB untuk validasi data, HS Code, draft/submission PIB, dan respons kepabeanan.
- Simulator CEISA 4.0 dengan respons acak dan override admin, termasuk alur Jalur Hijau dan Jalur Merah.
- Workspace operasi untuk DO, jadwal truk, gate in/out, delivery, dan penutupan shipment.
- Hak akses berbasis peran; semua perubahan penting tercatat di audit log.
- Data contoh realistis agar semua dashboard langsung dapat dievaluasi.

## Data dan keamanan
- Entitas inti: profil, perusahaan/customer, shipment, dokumen, permintaan dokumen, PIB, respons/rute customs, pembayaran, exception, delivery order, jadwal truk, timeline, SLA, notifikasi, dan audit log.
- Peran disimpan terpisah dari profil: Customer, CS, PIB, Customs Simulator, Operations, dan Admin.
- Aturan akses database membatasi customer pada shipment perusahaannya; staf memperoleh akses sesuai peran; admin memiliki akses penuh.
- Dokumen disimpan dalam bucket privat dan hanya dapat diakses oleh pihak yang berwenang.

## Arah visual
- Gaya enterprise logistics yang padat, jelas, dan cepat dipindai; terinspirasi Flexport, Project44, SAP Logistics, dan Oracle TMS.
- Navy sebagai warna fondasi, hijau untuk sukses, amber untuk peringatan, merah untuk exception, dan biru untuk informasi.
- Sidebar ringkas, header kontekstual, tabel operasional, KPI cards, pipeline, kanban, timeline, grafik, dan indikator SLA yang konsisten.
- Responsif dengan prioritas desktop; tabel dan board tetap usable di layar kecil.

## Teknis
- React 19 + TypeScript + Tailwind CSS v4 pada TanStack Start.
- Komponen antarmuka memakai pola shadcn, Lucide icons, TanStack Query, React Hook Form, Zustand, dan Recharts.
- Operasi privat dijalankan melalui server functions dengan validasi sesi dan aturan database.
- Metadata unik disediakan untuk setiap halaman publik; area operasional berada di balik autentikasi.

## Verifikasi
- Memastikan login, akses peran, pembuatan shipment, upload dokumen, transisi workflow, simulasi customs, dan penutupan shipment berjalan.
- Memeriksa dashboard dan alur utama pada desktop serta ponsel.
- Menjalankan pengujian terarah, pemeriksaan keamanan database, dan pemeriksaan visual akhir.

<!-- source: features.md 7fce9297767f -->

# Fitur

Aplikasi pendalaman Alkitab untuk macOS dan Windows, untuk membaca Alkitab, tafsiran, kamus, dan buku di samping catatan Anda sendiri. Aplikasi ini sudah membawa pustakanya sendiri, jadi langsung berfungsi tanpa memasang apa pun: [panduan Pustaka](library.md#built-in-modules) mendaftarkannya. Aplikasi ini juga membaca modul dalam format e-Sword X: modul yang Anda tambahkan sendiri, dan di Mac juga pustaka e-Sword X jika Anda memilikinya. Modul-modul itu tidak pernah diubah: jurnal, sorotan, dan rencana Anda disimpan terpisah.

<!-- github -->
**Isi:** [Pertama kali dibuka](#first-run) · [Pembaruan](#updates) · [Di Windows](#on-windows) · [Berpindah-pindah](#getting-around) · [Bahasa](#languages) · [Bantu memeriksa terjemahan](#help-check-a-translation) · [Pengaturan](#settings) · [Sinkronisasi dengan ponsel](#sync-with-your-phone) · [Lisensi dan ucapan terima kasih](#licence-and-credits)
<!-- /github -->

| Halaman | Isinya |
|---|---|
| [Panduan awal](getting-started.md) | Panduan langkah demi langkah untuk semua yang dapat dilakukan aplikasi ini |
| [Tutorial](https://two-edged-sword.davies.co.za/tutorials/) | Di situs web: lima tutorial, masing-masing satu tugas nyata dengan gambar untuk setiap langkah |
| [Membaca](reading.md) | Membaca dengan panel kajian, buku dan renungan, Dengarkan, lagu untuk pasal |
| [Kajian](study.md) | Membandingkan terjemahan, Cari, Kajian Kata |
| [Terjemahan dan naskah](manuscripts.md) | Perbedaan dari KJV, Yunani dan Ibrani, Sejarah KJV, Targum dan Talmud |
| [Jurnal](journal.md) | Entri yang terhubung ke ayat, diselaraskan dengan aplikasi catatan Markdown seperti [Brainstead](https://brainstead.davies.co.za/), dan dicetak sebagai PDF |
| [Waktu teduh](quiet-time.md) | Rencana bacaan, musik penyembahan, pengingat, bilah menu |
| [Doa](prayer.md) | Daftar doa Anda: kategori, pokok doa, doa yang dijawab, mendoakan semuanya |
| [Tanya](ask.md) | Asisten AI dan apa yang dikirimkannya |
| [Pustaka](library.md) | Modul-modul Anda, menambah dan membuat modul baru |

## Pertama kali dibuka

<!-- mac -->
Aplikasi ini dinotarisasi oleh Apple, jadi terbuka seperti aplikasi Mac lainnya.

Setelah itu, macOS meminta izin sekali untuk setiap hal yang dipakai aplikasi:

| Permintaan | Kapan | Untuk |
|---|---|---|
| Mengakses data dari app lain | Pembukaan pertama, jika e-Sword X terpasang | Membaca pustaka e-Sword X |
| Folder Dokumen | Pertama kali jurnal disimpan | Jurnal, di Dokumen › Two-edged Sword |
| Notifikasi | Saat pengingat harian dinyalakan | [Pengingat](quiet-time.md#daily-reminder) |
| Mengontrol Musik | Lagu penyembahan pertama | [Musik penyembahan](quiet-time.md#worship-music) |

Izin yang tidak sengaja ditolak dapat diberikan di Pengaturan Sistem › Privasi & Keamanan.
<!-- /mac -->

<!-- windows -->
Aplikasi ini tidak ditandatangani secara digital. Jika Windows mengatakan telah melindungi PC Anda saat penginstal dijalankan, klik **Info selengkapnya**, lalu **Tetap jalankan**. Aplikasi terpasang hanya untuk akun Anda, tidak memerlukan kata sandi administrator, dan tidak meminta izin lain.
<!-- /windows -->

## Pembaruan

- Aplikasi memeriksa versi baru sekali sehari, dan tidak lama setelah dibuka.
- Jika ada, aplikasi memberi tahu apa yang baru saat jendelanya berada di depan berikutnya, dan menawarkan **Pasang dan Mulai Ulang**, **Nanti** (ditanyakan lagi esok hari), atau **Lewati Versi Ini**. Esc sama dengan Nanti.
- Saat dipasang, kemajuan unduhan ditampilkan, pekerjaan Anda disimpan, dan aplikasi dimulai ulang.
- **Periksa Pembaruan…** langsung memeriksa. Tombol ini ada di bagian bawah Pengaturan, dan di <!-- mac -->menu aplikasi<!-- /mac --><!-- github --> di Mac atau di <!-- /github --><!-- windows -->menu area notifikasi<!-- /windows --><!-- github --> di Windows<!-- /github -->.<!-- windows --> Pembaruan dipasang dengan jendela kemajuan, lalu aplikasi dibuka kembali.<!-- /windows -->
- Pembaruan menunggu selama Tanya sedang menjawab atau indeks pencarian sedang dibuat.

<!-- windows -->
## Di Windows

Di Windows semuanya berfungsi sama, kecuali:

| | Di Windows |
|---|---|
| Pintasan | Ctrl sebagai ganti ⌘, seperti yang ditampilkan menu dan bantuan |
| e-Sword | Modul e-Sword untuk Windows tidak dapat dibaca: teksnya dienkripsi. Modul dalam format e-Sword X berfungsi, di folder modul Anda ([Menambahkan modul](library.md#adding-modules)) |
| Data Anda | Di `%APPDATA%\Two-edged Sword`. Menghapus instalan dengan **Delete the application data** dicentang akan menghapusnya; jurnal Anda di Dokumen tetap ada |
| Suara | Suara bawaan Windows: tambahkan lebih banyak, termasuk Ibrani dan Yunani, seperti dijelaskan di [Suara yang lebih baik](reading.md#better-voices) |
| Ejaan | Pemeriksa ejaan bawaan Windows. Tata bahasa diperiksa oleh Harper, sama seperti di Mac |
| Lagu penyembahan | File musik di folder Musik Anda, diputar oleh aplikasi ([Musik penyembahan](quiet-time.md#worship-music)) |
| Jendela | Tanpa bilah judul: tombol perkecil, perbesar, dan tutup ada di kanan atas. Seret bagian kosong bilah atas untuk memindahkan jendela, dan klik dua kali untuk memperbesarnya. Arahkan penunjuk ke tombol perbesar untuk tata letak snap Windows 11 |
| Ikon bilah menu | Di area notifikasi, dekat jam, dengan Bantuan dan Periksa Pembaruan… |
| Tanya | Setiap alat AI dipasang di akun Windows Anda ([Tanya](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Berpindah-pindah

| Tombol | Fungsi |
|---|---|
| ⌘1 sampai ⌘9 | Berpindah layar |
| ⌘K | Buka referensi, kata, nomor Strong's, atau perintah |
| ⌘[ dan ⌘] | Kembali dan maju, ke tempat Anda sebelumnya |
| ⌘, | Pengaturan |
| ⌘+ dan ⌘− | Perbesar atau perkecil teks bacaan: Alkitab, buku, jurnal, dan Panel kajian |
| ⌘P | Putar atau jeda pembacaan dengan suara ([Dengarkan](reading.md#listen)) |
| ? atau ⌘? | Bantuan untuk layar yang sedang dibuka |

- Tombol **Kembali** dan **Ke depan** ada di kiri atas.
- **Bilah samping** mendaftarkan penanda dan pasal terbaru Anda. Arahkan penunjuk ke salah satunya untuk pratinjau; × menghapusnya. Pasal terbaru dibuka dalam Alkitab tempat pasal itu dibaca.
- Arahkan penunjuk ke kontrol mana pun untuk melihat fungsinya.
- **?** di kanan atas membuka bantuan di samping layar, pada bagian untuk layar itu. Ketik untuk mencari di semua panduan. **Panduan awal** dan **Semua topik** membuka panduan lainnya. **Tanya tentang Two-edged Sword**, di bagian bawah, bertanya kepada asisten. Esc menutupnya.
<!-- mac -->
- Menu **Help** juga berisi **Two-edged Sword Website**. **About Two-edged Sword**, di menu aplikasi, menampilkan versinya.
<!-- /mac -->

## Bahasa

- **Bahasa**, di [Pengaturan](app:settings#appearance), mengganti bahasa antarmuka antara bahasa Inggris dan lima puluh empat bahasa lain. Setiap bahasa ditulis dalam aksaranya sendiri: Español, 简体中文, العربية, עברית.
- Semuanya sudah diterjemahkan penuh, tetapi sebagian besar belum dibaca oleh penutur bahasa itu, jadi beberapa kata mungkin janggal atau salah. Menu menandainya dengan "belum diperiksa".
- Nama kitab di bilah samping, pembaca, dan pemilih ditampilkan dalam bahasa antarmuka: 創世記 dalam bahasa Jepang, Бытие dalam bahasa Rusia.
- Mengganti bahasa juga mengganti terjemahan bawaan ke Alkitab yang paling banyak dipakai dalam bahasa itu, jika ada di pustaka Anda.
- العربية (Arab), עברית (Ibrani), dan ܣܘܪܝܝܐ (Suryani) dibaca dari kanan ke kiri: seluruh tata letak dicerminkan, sementara setiap Alkitab tetap memakai arahnya sendiri.
- Selain Alkitab bawaan, bahasa antarmuka tidak mengubah apa pun. Alkitab, tafsiran, dan jurnal Anda tetap dalam bahasanya masing-masing, dan tulisan Anda tidak pernah diterjemahkan.
- Panduan bantuan dan aplikasi ponsel juga ditampilkan dalam bahasa antarmuka; aplikasi ponsel mengikuti bahasa ponsel itu sendiri sampai Anda memilih bahasa lain di Pengaturan-nya. Menu aplikasi di Mac untuk sementara masih berbahasa Inggris.

## Bantu memeriksa terjemahan

Jika Anda menguasai salah satu bahasa itu, Anda dapat membantu orang lain membaca aplikasi dalam bahasa tersebut.

- Baca seluruh aplikasi dalam bahasa Anda dan catat apa pun yang salah, kurang jelas, atau tidak wajar.
- Periksa dan ubah terjemahannya di [halaman terjemahan](https://translate.two-edged-sword.workers.dev), di peramban web Anda. Halaman itu menampilkan aplikasi dalam bahasa Inggris dan bahasa Anda berdampingan, dan memberi tahu apa yang harus dilakukan.
- Nama Anda dicantumkan dalam catatan rilis saat versi baru terbit dengan perubahan Anda.
- Setelah seseorang membaca satu bahasa sampai selesai, tanda "belum diperiksa" dihapus, beserta namanya jika ia berkenan.

## Pengaturan

Bagian-bagian Pengaturan, berurutan:

- **[Tampilan](app:settings#appearance)**: tema, [bahasa](#languages), font dan ukuran bacaan, kata-kata Yesus berwarna merah, bahasa Inggris di bawah setiap kata dalam Alkitab Yunani dan Ibrani, apakah ayat yang disalin menyertakan nomornya, dan satu ayat per baris atau paragraf.
- **[Alkitab](app:settings#bibles)**: terjemahan bawaan, sampai tiga favorit, kolom [Bandingkan](app:compare), dan berapa banyak modul yang dibaca.
- **[Sorotan](app:settings#highlights)**: nama untuk tiap warna dari delapan warna, misalnya tema yang Anda tandai dengannya ("Janji").
- **[Mendengarkan](app:settings#listening)**: suara, suara offline alami yang akan diunduh, suara Ibrani, Yunani, dan Latin, pengucapan, kecepatan, dan saat membaca dengan suara: sorot tiap kata, lanjut ke pasal atau entri jurnal berikutnya, bacakan nomor ayat. Juga gambar yang ditampilkan saat lagu diputar, dengan ayat di bawah masing-masing dan Alkitab sumbernya.
- **[Jurnal](app:settings#journal)**: tempat entri disimpan, catatan di samping ayat, dan pemeriksaan tata bahasa.
- **[Asisten AI](app:settings#ai-assistant)**: alat mana yang terpasang, model bawaan, apa yang boleh dibaca dan dikirim oleh Tanya, apakah ia menyarankan pertanyaan berikutnya, dan chat Anda ([Tanya](ask.md)).
- **[Waktu teduh](app:settings#quiet-time)**: pengingat harian, dan apa yang dilakukan saat Anda tertinggal.
- **[Ponsel dan tablet](app:settings#phones-and-tablets)**: memasangkan ponsel, dan perangkat yang sudah dipasangkan, beserta waktu sinkronisasi terakhir masing-masing ([Sinkronisasi dengan ponsel](#sync-with-your-phone)).
- Di bagian bawah: versi aplikasi, lisensinya, **Situs web**, dan **Periksa Pembaruan…**.

## Sinkronisasi dengan ponsel

Aplikasi ponsel, untuk iPhone, iPad, dan Android, menjaga hal-hal ini tetap sama dengan di komputer ini:

- penanda dan sorotan
- jurnal: entri yang ditulis atau diubah di ponsel disimpan di file jurnal Anda di sini
- daftar doa
- rencana bacaan, hari yang sudah dicentang, dan langkah-langkah Waktu teduh
- situs web renungan yang Anda tambahkan
- Terbaru, dan pasal tempat Anda berada di setiap buku

Lagu penyembahan dan ayat penutup hari ini, yang dipilih di sini, dikirim ke ponsel untuk diputar dan dibaca.

Untuk memasangkan ponsel atau tablet:

1. Di [Pengaturan › Ponsel dan tablet](app:settings#phones-and-tablets), klik **Tampilkan kode pemasangan**.
2. Di aplikasi ponsel, buka ☰ › Pengaturan › Sinkronisasi, ketuk **Pasangkan dengan komputer Anda**, lalu masukkan kodenya.

- Kode berlaku 2 menit, selama Pengaturan terbuka. Jika salah dimasukkan lima kali, kode tidak berlaku lagi: tampilkan kode baru.
- Sampai ada perangkat yang dipasangkan atau kode sedang ditampilkan, komputer ini sama sekali tidak menunggu ponsel.
- Sinkronisasi dienkripsi, jadi tidak ada orang lain di Wi-Fi yang dapat membacanya.

Setelah itu, sinkronisasi berjalan sendiri setiap kali aplikasi ponsel terbuka di Wi-Fi yang sama dengan komputer ini, dan Two-edged Sword sedang berjalan di sini.

- Perubahan yang dibuat di satu ponsel sampai ke ponsel Anda yang lain melalui komputer ini.
- Jika hal yang sama diubah di dua tempat, perubahan yang terakhir yang dipakai. Entri jurnal yang diubah di dua tempat disimpan dua kali: versi komputer ini, dan versi ponsel sebagai salinan berjudul "(from iPhone)".
- Sesuatu dihapus oleh sinkronisasi hanya jika dihapus di aplikasi. Entri jurnal yang dihapus di aplikasi catatan lain akan kembali.
- Sebelum sinkronisasi mengubah file jurnal, salinannya disimpan terlebih dahulu.
- Jika folder jurnal diubah di Pengaturan, entri dari ponsel disimpan ke folder yang baru.

Pengaturan › Ponsel dan tablet menampilkan sinkronisasi terakhir setiap perangkat: "Tersinkron 2 menit lalu · 3 terkirim, 1 diterima", atau alasan kegagalannya. Jika ada yang tidak beres, sebuah titik muncul pada **Pengaturan** di bilah samping. Kuning berarti sinkronisasi terakhir suatu perangkat gagal atau belum tersinkron lebih dari seminggu; merah berarti perlu tindakan Anda. Tooltip-nya menyebutkan perangkat mana; mengkliknya membuka Ponsel dan tablet.

## Lisensi dan ucapan terima kasih

Two-edged Sword adalah perangkat lunak bebas di bawah GNU General Public License, versi 3 atau yang lebih baru.

- Anda boleh memakainya, membagikannya, dan mengubahnya.
- Apa pun yang Anda teruskan, diubah atau tidak, harus tetap bebas di bawah lisensi yang sama, beserta kode sumbernya.
- Aplikasi ini tidak disertai jaminan apa pun.
- Lisensinya ada di `LICENSE` dalam kode sumber, dan di [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

Alkitab dan buku memiliki ketentuannya sendiri:

| Apa | Ketentuan |
|---|---|
| Modul bawaan | Sebagian besar domain publik. ⓘ setiap modul di layar Pustaka menyebutkan sumbernya. Sampulnya digambar untuk aplikasi ini, dengan font dari Google Fonts (SIL Open Font License). Berlisensi terbuka: tempat, referensi silang, dan tempat-tempat pada peta dari OpenBible.info (CC BY), bahasa Inggris kata demi kata dari STEPBible (CC BY), bentuk kata Septuaginta dari GLAUx dalam LXX-Brenton+ (CC BY-SA), Alkitab Ibrani Ginsburg (Apache 2.0 dan GPL 3), Miqra menurut Masorah dari Wikisource Ibrani (CC BY-SA). Hanya nonkomersial: Vulg-C+, yang penandaannya berasal dari model yang dilatih dengan treebank PROIEL (CC BY-NC-SA), serta Targum+ dan Ps-Jon+, yang bahasa Inggrisnya sebagian berasal dari digitalisasi kamus Jastrow (CC BY-NC); keluarkan ketiganya dari build apa pun yang dijual |
| Modul yang dibuat dari skrip kode sumber | Sesuai keterangan masing-masing skrip: sebagian besar domain publik atau CC BY (STEPBible, Open Scriptures), beberapa untuk pendalaman pribadi |
| Modul e-Sword X | Lisensi e-Sword: dibaca dari tempat e-Sword menyimpannya, tidak pernah disalin |
| Suara offline alami | Kokoro: Apache 2.0 (data eSpeak NG-nya GPL 3). Ibrani (BlueTTS): MIT, dekoder audionya BigScience OpenRAIL-M, tanda vokal oleh RenikudPlus (Apache 2.0), suara dari LibriTTS-R (CC BY 4.0). Yunani (Pocket): CC BY 4.0, dari Pocket TTS milik Kyutai, suara dari Mozilla Common Voice (CC0). Suara ini tidak boleh dipakai untuk meniru orang sungguhan, atau untuk menyajikan ucapannya seolah-olah rekaman asli |

Font aplikasi ini berada di bawah SIL Open Font License.

Terima kasih kepada Rick Meyers untuk e-Sword ([Terima kasih kepada e-Sword](library.md#thanks-to-e-sword)).

Terima kasih kepada Tony Liu ([feitonyliu](https://github.com/feitonyliu)) untuk terjemahan aplikasi ini ke dalam 55 bahasa dan suara offline alaminya dalam sepuluh bahasa.

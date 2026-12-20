import HashOpen from '@/components/HashOpen';

export const metadata = { title: 'Di balik HUNIKITA' };
const Row = ({ a, b }) => <tr><td>{a}</td><td>{b}</td></tr>;

/** Kartu ringkas; diketuk untuk membuka penjelasan lengkap */
const Card = ({ id, no, t, s, c = 'blue', children }) => (
  <details className={'cx ' + c} id={id}>
    <summary><span className="cno">{no}</span><span><b>{t}</b><small>{s}</small></span><i aria-hidden="true" /></summary>
    <div className="cbody">{children}</div>
  </details>
);

export default function Kebijakan() {
  return (
    <article className="doc">
      <HashOpen />
      <h1>Di balik HUNIKITA</h1>
      <p className="lead">Pekerja Jakarta Selatan berpenghasilan Rp 12–20 juta sanggup mencicil rusun, tetapi <b>tidak menemukan hunian layak dekat kantor</b>. HUNIKITA mengusulkan rusun di lahan dan gedung negara dekat stasiun: tanah tetap milik negara, pembeli hanya membayar bangunan, dengan cicilan tetap sampai lunas.</p>
      <p className="tapnote">Ketuk kartu untuk melihat penjelasan.</p>

      <h2 className="sec">Gagasan</h2>
      <div className="cards">
        <Card id="tujuan" no="1" t="Tujuan prototipe" s="Desirability, feasibility, viability" c="red">
          <p className="goal">HUNIKITA adalah prototipe layanan yang memperlihatkan bagaimana pekerja mengakses hunian vertikal terjangkau dekat tempat kerja di lahan dan gedung negara yang kurang termanfaatkan — dari cek kelayakan sampai pra-pemesanan — sekaligus menguji apakah solusi ini <b>diinginkan</b>, <b>layak dijalankan</b> berdasarkan regulasi, dan <b>terjangkau</b>.</p>
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Kacamata</th><th>Pertanyaan</th><th>Dijawab oleh</th></tr></thead><tbody>
            <tr><td><b>Desirability</b></td><td>Apakah pekerja mau?</td><td>Peserta menjalani 4 langkah sampai daftar minat (pra-pemesanan), lalu mengisi kuesioner: minat, gedung vs lahan, pemahaman cicilan tetap vs mengambang, prioritas, kesanggupan bayar, kesediaan pra-pesan, kekhawatiran.</td></tr>
            <tr><td><b>Feasibility</b></td><td>Bisakah dijalankan?</td><td>Lokasi lahan & gedung ≤800 m dari stasiun, preseden Hunian Manggarai, dasar regulasi pemanfaatan aset negara.</td></tr>
            <tr><td><b>Viability</b></td><td>Apakah angkanya masuk akal?</td><td>Cicilan tipe 36 (Rp 504 jt, 6% tetap, 40 tahun) ±Rp 2,77 jt = 14–23% penghasilan Rp 12–20 jt; dibandingkan sewa sekarang dan rumah subsidi pinggiran.</td></tr>
          </tbody></table></div>
          <p className="note">Uji prototipe: 5–8 pekerja Jakarta Selatan (think aloud, 30–45 menit). Target: ≥80% menyelesaikan simulasi tanpa bantuan dan dapat menjelaskan beda cicilan tetap dan mengambang.</p>
        </Card>
        <Card id="masalah" no="2" t="Masalah & persona" s="Raka & Sinta, terjepit di tengah" c="amber">
          <p><b>Masalah (tervalidasi dari 4 wawancara):</b> harga rumah tidak sebanding dengan kemampuan finansial. Hipotesis berikutnya: rumah terjangkau berada &gt;35 km dari kantor, dan kualitas bangunan/lingkungannya terbatas. Saat ini pekerja menyewa dulu di Jakarta Selatan dan menunda membeli rumah.</p>
          <p><b>Persona:</b> Raka (28) dan Sinta (26), perantau yang sudah menikah, bekerja dan mengontrak di Jakarta Selatan, penghasilan gabungan Rp 12–20 juta. Di atas batas subsidi, tetapi belum sanggup membeli di harga pasar.</p>
          <div className="flow">
            <div><b>Masalah (pain)</b>Harga & uang muka · lokasi jauh dan kualitas · cicilan tidak pasti (bunga mengambang 11–13,25% setelah masa promo).</div>
            <div><b>Harapan (gain)</b>Hunian layak dekat kantor · uang muka dibantu · cicilan tetap sampai lunas.</div>
          </div>
          <p className="note">Sasaran: karyawan di Jakarta Selatan usia 25–40, berkeluarga, masih mengontrak. Pengguna awal: 25–35 tahun.</p>
        </Card>
        <Card id="solusi" no="3" t="Solusi: lima pilar" s="Lahan negara → rusun dekat stasiun" c="green">
          <div className="flow">
            <div><b>1 · Lahan aset negara</b>Lahan idle BUMN/Pemprov dekat stasiun disewakan jangka panjang atau BGS; tanah tidak dijual. Gedung kantor minim okupansi sebagai sumber kedua.</div>
            <div><b>2 · Rusun umum 21–45 m²</b>Harga maksimal Rp 14 juta/m² di Jakarta Selatan: unit 36 m² ≤ Rp 504 juta.</div>
            <div><b>3 · Pembiayaan pembeli</b>KPR FLPP rusun bunga tetap 6% s.d. 40 tahun; uang muka dibantu FPPR DKI atau PUMP BPJS Ketenagakerjaan.</div>
            <div><b>4 · Kunci keterjangkauan</b>Wajib dihuni pemilik, tanpa sewa harian, jual kembali dengan formula harga.</div>
            <div><b>5 · Platform HUNIKITA</b>Cek kelayakan, lokasi dekat stasiun, simulasi cicilan, dan pra-pemesanan lewat perusahaan mitra.</div>
          </div>
        </Card>
        <Card id="cara" no="4" t="Cara memakai HUNIKITA" s="Cek kelayakan → Lokasi → Simulasi → Daftar minat">
          <ol className="steps4">
            <li><b>Cek kelayakan.</b> Status, penghasilan, sudah punya rumah, kepesertaan BPJS TK, KTP DKI, kondisi tinggal sekarang, lalu lokasi kantor. Hasilnya Tier 1 atau Tier 2.</li>
            <li><b>Lokasi dekat stasiun.</b> Lahan & gedung ≤800 m (±10 menit jalan kaki) dari stasiun, diurutkan menurut waktu ke kantor dengan transportasi umum (bawaan ≤30 menit).</li>
            <li><b>Simulasi cicilan.</b> Harga unit, uang muka, bunga, tenor; cicilan dan persen penghasilan dengan garis batas aman 30%; grafik cicilan tetap vs mengambang; perbandingan dengan kondisi sekarang.</li>
            <li><b>Daftar minat.</b> Setujui tiga ketentuan keterjangkauan, isi perusahaan untuk verifikasi, lalu pra-pemesanan tercatat (simulasi) dan kuesioner singkat.</li>
          </ol>
        </Card>
        <Card id="tier" no="5" t="Dua tier pembiayaan" s="FLPP rusun dan KPR MLT/komersial">
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Tier</th><th>Untuk siapa</th><th>Pembiayaan</th></tr></thead><tbody>
            <tr><td><b>Tier 1 · segmen inti</b></td><td>Penghasilan ≤ batas MBR (Rp 12 jt lajang / Rp 14 jt menikah), belum punya rumah</td><td>KPR FLPP rusun 6% tetap, tenor s.d. 40 tahun</td></tr>
            <tr><td><b>Tier 2 · perluasan</b></td><td>Di atas batas MBR s.d. Rp 20 jt, belum punya rumah</td><td>KPR MLT BPJS Ketenagakerjaan (peserta JHT ≥1 tahun; plafon Rp 500 jt, s.d. 30 tahun, bunga BI-Rate + maks. 5%) atau KPR komersial. Tanpa dana APBN; manfaatnya dari harga unit tanpa tanah.</td></tr>
            <tr><td><b>Uang muka Rp0</b></td><td>Peserta BPJS TK, atau pemegang KTP DKI</td><td>PUMP BPJS TK (s.d. Rp 150 jt) atau FPPR Pemprov DKI. Perantau tanpa KTP DKI memakai PUMP.</td></tr>
          </tbody></table></div>
        </Card>
      </div>

      <h2 className="sec">Kebijakan & pelaksanaan</h2>
      <div className="cards">
        <Card id="sekarang" no="6" t="Mengapa sekarang" s="Dana & regulasi ada, pasokan belum" c="red">
          <div className="facts"><div><b>39,36%</b>rumah tangga DKI belum punya rumah sendiri (BPS 2026)</div><div><b>30 unit</b>KPR subsidi rusun s.d. 17 Nov 2026, dibanding 206.993 rumah tapak</div><div><b>40 tahun</b>tenor baru KPR rusun subsidi, bunga 6% tetap</div><div><b>402.287</b>kekurangan hunian Jakarta (2023)</div></div>
          <p><b>Preseden 2026:</b> Hunian Manggarai (KAI–BTN), groundbreaking 21 Agustus 2026 — 3.784 unit di lahan PT KAI di samping Stasiun Manggarai, KPR 40 tahun bunga 6%. Model lahan negara sudah berjalan; HUNIKITA mereplikasinya ke aset lain dan menambahkan kunci keterjangkauan serta permintaan terverifikasi.</p>
        </Card>
        <Card id="pasokan" no="7" t="Dari mana pasokan unitnya" s="Lahan negara/BUMN, gedung minim okupansi" c="amber">
          <div className="flow">
            <div><b>Lahan negara & BUMN</b>Contoh yang diberitakan: eks rumah jabatan DPR Kalibata (±23 ha, rencana rusun MBR), lahan KAI Kampung Bandan (±11 ha), Perumnas Pulogebang, lahan Angkasa Pura Senen. Disewakan jangka panjang (KSP, BGS/BSG) atau KPBU.</div>
            <div><b>Lahan kosong lain</b>Tanah telantar hasil penertiban, daftar tanah menganggur ATR/BPN, Bank Tanah. Di aplikasi: lahan belum terbangun dari OpenStreetMap (ilustratif).</div>
            <div><b>Gedung kantor minim okupansi</b>±3 juta m² ruang kantor kosong di Jakarta (Colliers, T3 2026); okupansi di luar CBD ±70%. Alih fungsi perlu kajian struktur, zonasi, dan utilitas.</div>
          </div>
          <p className="note">Masih perlu: daftar bidang lahan menganggur dan gedung minim okupansi di Jakarta Selatan dari Kantor Pertanahan dan Dinas Perumahan.</p>
        </Card>
        <Card id="regulasi" no="8" t="Dasar regulasi" s="UU, PP, Perpres, Permen, Kepmen, Pergub">
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Regulasi</th><th>Peran dalam HUNIKITA</th></tr></thead><tbody>
            <Row a="UU No. 1/2011 (Perumahan & Kawasan Permukiman); UU No. 20/2011 (Rumah Susun)" b="Dasar rusun umum; pengelolaan oleh PPPSRS; sertifikat kepemilikan bangunan gedung (SKBG) untuk rusun di atas tanah sewa." />
            <Row a="PP No. 27/2014 jo. PP No. 28/2020 (Pengelolaan BMN/BMD); PMK No. 115/PMK.06/2020" b="Lahan/gedung negara dimanfaatkan tanpa mengubah kepemilikan: sewa, pinjam pakai, KSP, BGS/BSG, KSPI." />
            <Row a="Perpres No. 38/2015 (KPBU)" b="Skema kerja sama pembiayaan pembangunan dan pengelolaan oleh badan usaha." />
            <Row a="PP No. 16/2021 (Bangunan Gedung)" b="PBG dan SLF untuk bangunan baru; PBG perubahan untuk alih fungsi kantor menjadi hunian." />
            <Row a="PP No. 20/2021 (Penertiban Tanah Telantar); PP No. 64/2021 (Bank Tanah)" b="Jalur memperoleh lahan menganggur untuk perumahan rakyat." />
            <Row a="Pergub DKI No. 31/2022 (RDTR)" b="Kesesuaian zonasi lokasi untuk fungsi hunian." />
            <Row a="Permen PKP No. 5/2025 (kriteria MBR)" b="Batas penghasilan Tier 1: Rp 12 jt lajang / Rp 14 jt menikah." />
            <Row a="Kepmen PKP No. 23/KPTS/M/2026" b="Batas harga rusun subsidi per m² (Jakarta Selatan Rp 14 jt) dan luas 21–45 m²." />
            <Row a="Kepmen PKP No. 1721/KPTS/M/2026; keputusan Komite Tapera Juni 2026" b="Bunga KPR FLPP rusun 6% tetap dan tenor s.d. 40 tahun." />
          </tbody></table></div>
        </Card>
        <Card id="bisnis" no="9" t="Model bisnis & percontohan" s="Satu tower 400 unit" c="green">
          <div className="flow">
            <div><b>Lahan</b>Aset BUMN/Pemprov; sewa jangka panjang atau BGS.</div>
            <div><b>Konstruksi</b>Kredit konstruksi BPJS TK s.d. 80%, BUMN, atau CSR.</div>
            <div><b>Pembiayaan pembeli</b>Tier 1 FLPP; Tier 2 KPR komersial/MLT; uang muka FPPR/PUMP.</div>
            <div><b>Dana bergulir</b>Penjualan melunasi kredit konstruksi; cicilan mengembalikan pokok FLPP.</div>
          </div>
          <p><b>Pendapatan HUNIKITA</b> (pekerja tidak dipungut biaya): success fee per unit terserap (±1%), langganan perusahaan mitra (verifikasi & potong gaji), referral KPR.</p>
          <div className="scroll"><table className="tbl stack"><tbody>
            <Row a="Biaya bangun 400 unit (di luar lahan)" b="Rp 157–180 miliar; 80% kredit konstruksi, 20% modal pengembang" />
            <Row a="Penjualan 400 × Rp 504 juta" b="Rp 201,6 miliar; selisih pengembang 11–22% sebelum biaya lain" />
            <Row a="Kontribusi" b="400 keluarga pekerja; ±35% target rusun Pemprov DKI 2026 (1.153 unit)" />
          </tbody></table></div>
          <p className="note">Syarat percontohan: ≥400 pekerja terverifikasi melakukan pra-pemesanan. Risiko: biaya konstruksi Rp 12–14 juta/m² bisa membuat selisih pengembang mendekati nol.</p>
        </Card>
        <Card id="dampak" no="10" t="SDG 11 & peta jalan" s="Dampak dan rencana 2027">
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Target</th><th>Kontribusi HUNIKITA</th></tr></thead><tbody>
            <Row a="11.1 Hunian layak & terjangkau" b="Cicilan ±14–23% penghasilan; percontohan 400 keluarga." />
            <Row a="11.2 Transportasi berkelanjutan" b="Lokasi ≤30 menit ke kantor dengan transportasi umum; kini 79% komuter Jabodetabek memakai kendaraan pribadi." />
            <Row a="11.3 Urbanisasi inklusif" b="Memakai lahan & gedung tak terpakai di dalam kota, bukan membuka lahan pinggiran." />
          </tbody></table></div>
          <ol className="steps4">
            <li><b>Jan–Mar 2027 · Uji & validasi.</b> Uji prototipe ke 5–8 pekerja; ≥80% selesai simulasi.</li>
            <li><b>Apr–Jun 2027 · Kemitraan.</b> ≥3 perusahaan mitra di Jakarta Selatan; daftar calon lokasi.</li>
            <li><b>Jul–Des 2027 · Kelayakan & pra-pemesanan.</b> Studi kelayakan satu lokasi; 400 pra-pemesanan terverifikasi.</li>
            <li><b>2028+ · Percontohan & replikasi.</b> Satu tower 400 unit; ukur dampak; replikasi.</li>
          </ol>
        </Card>
      </div>

      <h2 className="sec">Data, ketentuan & bantuan</h2>
      <div className="cards">
        <Card id="metode" no="11" t="Data, metode & keterbatasan" s="OSM, rumus waktu tempuh, kapasitas">
          <ul>
            <li>Gedung, stasiun, halte, sekolah, fasilitas kesehatan, batas wilayah: OpenStreetMap (Desember 2026). Basemap: OpenFreeMap. Pencarian: daftar tempat OSM + Photon.</li>
            <li>Lokasi HUNIKITA = kandidat gedung atau lahan yang berjarak ≤ 800 m dari stasiun KRL/MRT/LRT terdekat. Waktu ke kantor = jalan kaki ke stasiun (75 m/menit) + jarak garis lurus × 1,35 ÷ 30 km/jam + 12 menit tunggu & jalan di sisi kantor. Harga unit = luas × batas harga rusun subsidi per kota. Cicilan = anuitas (pokok × r ÷ (1 − (1 + r)^−n)).</li>
            <li>Kandidat gedung disaring otomatis (gedung pemerintah/kantor swasta, di luar kawasan premium, ≤ 1 km dari stasiun, tapak ≥ 500 m² atau ≥ 4 lantai) lalu dipilih tim. <b>Okupansi per gedung tidak tersedia terbuka</b> — kandidat ilustratif.</li>
            <li>Kapasitas gedung: luas lantai × 50% dialihfungsikan × 65% efisiensi ÷ 30 m². Lantai kosong di OSM diasumsikan 4.</li>
            <li>Lahan kosong: poligon OSM <code>landuse=greenfield</code> ≥ 3.000 m² di DKI yang &lt;25% tertutup bangunan, ditambah lahan yang diberitakan untuk program perumahan. Potensi unit = luas × KLB 3,5 × 70% efisiensi ÷ 36 m² (asumsi, lihat Asumsi & data). Kepemilikan dan status lahan belum diverifikasi — ilustratif.</li>
            <li>Waktu tempuh & ongkos: jarak garis lurus × faktor belok ÷ kecepatan rata-rata moda. Bukan rute sebenarnya.</li>
          </ul>
        </Card>
        <Card id="ketentuan" no="12" t="Ketentuan penggunaan" s="Status prototipe & data Anda" c="amber">
          <ul>
            <li><b>Prototipe, bukan layanan resmi.</b> HUNIKITA dibuat untuk tugas mata kuliah (design thinking, SDG 11). Tidak ada program pemerintah, unit, atau pendaftaran sungguhan di baliknya.</li>
            <li><b>Gedung kandidat bersifat ilustratif.</b> Status hunian dan rencana pemanfaatan gedung tidak diketahui; nama gedung tidak berarti gedung itu kosong atau akan dialihfungsikan.</li>
            <li><b>Angka adalah estimasi</b> berdasarkan asumsi yang tercantum di halaman Asumsi & data. Bukan penawaran harga, bukan nasihat keuangan.</li>
            <li><b>"Daftar minat" adalah simulasi.</b> Tidak ada pra-pemesanan atau verifikasi perusahaan sungguhan; nomor referensi hanya untuk penelitian.</li>
            <li><b>Data yang tersimpan:</b> isian profil (tanpa nama lengkap), lokasi dan simulasi yang dipilih, nama perusahaan yang Anda tulis, jawaban kuesioner, dan email bila Anda mengisinya. Dipakai tim hanya untuk analisis tugas ini dan untuk menghubungi Anda bila Anda setuju; tidak dibagikan ke pihak lain. Minta penghapusan lewat dosen/tim.</li>
          </ul>
        </Card>
        <Card id="bantuan" no="13" t="Bantuan" s="Pertanyaan yang sering muncul" c="green">
          <dl className="faq">
            <dt>Kantor saya tidak ketemu di pencarian.</dt><dd>Ketik nama gedung atau jalan, atau tekan <b>Pilih di peta</b> lalu geser peta sampai pin tepat di kantor (di HP, langkah 2 langsung berupa peta).</dd>
            <dt>Kenapa saya "belum memenuhi syarat"?</dt><dd>HUNIKITA untuk rumah pertama dan penghasilan s.d. Rp 20 jt. Tier 1 (FLPP) untuk penghasilan ≤ Rp 12 jt lajang / Rp 14 jt menikah; di atasnya masuk Tier 2 (KPR MLT bila peserta BPJS TK, atau KPR komersial).</dd>
            <dt>Lokasi yang saya mau tidak muncul.</dt><dd>Naikkan <b>maks. waktu ke kantor</b> di langkah Lokasi. Hanya lokasi ≤ 800 m dari stasiun yang ditampilkan.</dd>
            <dt>Waktu tempuhnya terasa tidak tepat.</dt><dd>Waktu tempuh dihitung kasar dari jarak garis lurus dan kecepatan rata-rata, bukan rute sebenarnya.</dd>
            <dt>Di HP kartu bawah menutupi peta.</dt><dd>Di langkah Lokasi, tekan <b>Daftar</b> atau <b>Lihat di peta</b>. Di langkah Simulasi, tekan <b>Lihat lokasi & fasilitas di peta</b>.</dd>
            <dt>Bagaimana mengulang dari awal?</dt><dd>Setelah daftar minat dan mengirim kuesioner, tekan <b>Mulai simulasi baru</b>.</dd>
          </dl>
        </Card>
      </div>
    </article>
  );
}

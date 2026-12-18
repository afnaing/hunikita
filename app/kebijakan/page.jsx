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
      <p className="lead">Pekerja berpenghasilan menengah di Jakarta Selatan sebenarnya sanggup mencicil rusun bersubsidi. Yang tidak ada adalah <b>pasokan unit dekat tempat kerja</b>. HUNIKITA mengusulkan pemerintah memakai gedung dan lahan yang kurang termanfaatkan untuk menciptakan pasokan itu.</p>
      <p className="tapnote">Ketuk kartu untuk melihat penjelasan.</p>

      <h2 className="sec">Gagasan</h2>
      <div className="cards">
        <Card id="tujuan" no="1" t="Tujuan prototipe" s="Desirability, feasibility, viability" c="red">
          <p className="goal">HUNIKITA adalah prototipe layanan dari program pemerintah yang menyediakan hunian vertikal terjangkau dekat tempat kerja, dengan memanfaatkan gedung dan lahan yang kurang termanfaatkan di Jakarta. Prototipe ini memperlihatkan bagaimana pekerja mengakses program tersebut — dari cek kelayakan hingga rencana hunian — sekaligus menguji apakah solusi ini <b>diinginkan</b>, <b>layak dijalankan</b> pemerintah berdasarkan regulasi, dan <b>terjangkau</b>.</p>
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Kacamata</th><th>Pertanyaan</th><th>Dijawab oleh</th></tr></thead><tbody>
            <tr><td><b>Desirability</b></td><td>Apakah pekerja mau?</td><td>Pengguna menjalani layanan sampai mendapat rencana hunian lalu memutuskan mengajukan minat; setelah itu wajib mengisi masukan singkat (minat, gedung alih fungsi vs lahan kosong, skema, harga maksimal, prioritas, kekhawatiran).</td></tr>
            <tr><td><b>Feasibility</b></td><td>Bisakah pemerintah menjalankannya?</td><td>Potensi pasokan per area, gedung contoh, kapasitas unit, dasar regulasi.</td></tr>
            <tr><td><b>Viability</b></td><td>Apakah angkanya masuk akal?</td><td>Biaya skema A/B/C termasuk IPL ≤ 30% penghasilan, dibandingkan kondisi sekarang dan rumah subsidi pinggiran.</td></tr>
          </tbody></table></div>
        </Card>
        <Card id="masalah" no="2" t="Empathize → Define → Ideate" s="Masalah, sasaran, ide" c="amber">
          <p><b>Masalah:</b> harga rumah di sekitar Jakarta Selatan tidak sejalan dengan kemampuan finansial pekerjanya.</p>
          <p><b>Sasaran:</b> pekerja di Jakarta Selatan berpenghasilan Rp 12–15 juta per bulan, usia 25–45 tahun. <b>Early adopter:</b> karyawan perantau 25–35 tahun, sudah berkeluarga, masih mengontrak di Jakarta Selatan.</p>
          <p><b>Ide:</b> subsidi pemerintah untuk hunian layak — memanfaatkan lahan kosong dan mengalihfungsikan gedung perkantoran atau bangunan berokupansi rendah menjadi hunian. Pekerja tetap bekerja di Jakarta Selatan; huniannya boleh di mana saja di DKI selama waktu tempuhnya pendek.</p>
        </Card>
        <Card id="cara" no="3" t="Cara memakai HUNIKITA" s="Profil → Kantor → Area → Solusi" c="green">
          <ol className="steps4">
            <li><b>Profil.</b> Status (dan apakah pasangan juga bekerja), anak dan jenjangnya (termasuk batita/balita), penghasilan, tempat tinggal sekarang (sewa, KPR, atau keluarga), waktu tempuh, moda.</li>
            <li><b>Kantor.</b> Cari atau geser peta ke lokasi kantor (lalu kantor pasangan bila ada).</li>
            <li><b>Area.</b> Kecamatan di DKI diurutkan berdasarkan waktu tempuh, stasiun, fasilitas sesuai anak, dan potensi pasokan. Gedung contoh hanya opsi.</li>
            <li><b>Solusi.</b> Skema yang memenuhi syarat, biaya per bulan, waktu tempuh, perbandingan, dokumen, alur pendaftaran; jelajahi lokasi dan fasilitas sekitar di peta, lalu ajukan minat.</li>
          </ol>
        </Card>
        <Card id="skema" no="4" t="Tiga skema" s="Sewa, sewa-beli, milik bersubsidi">
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Skema</th><th>Untuk siapa</th><th>Mekanisme</th></tr></thead><tbody>
            <tr><td><b>A. Sewa terjangkau</b></td><td>Penghasilan sampai batas program, termasuk yang sudah punya rumah jauh dari kantor</td><td>Sewa jangka panjang, tarif per m² di bawah pasar</td></tr>
            <tr><td><b>B. Sewa-beli</b></td><td>Belum punya rumah, termasuk missing middle di atas batas MBR</td><td>Tanpa uang muka; cicilan sewa, unit menjadi milik di akhir tenor</td></tr>
            <tr><td><b>C. Milik bersubsidi</b></td><td>MBR (Permen PKP 5/2025) yang belum punya rumah</td><td>KPR FLPP rusun subsidi; harga di bawah batas Kepmen karena tanpa biaya lahan</td></tr>
          </tbody></table></div>
        </Card>
      </div>

      <h2 className="sec">Kebijakan & pelaksanaan</h2>
      <div className="cards">
        <Card id="celah" no="5" t="Celah kebijakan" s="Missing middle & kosongnya pasokan" c="red">
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Aturan saat ini</th><th>Artinya bagi sasaran</th></tr></thead><tbody>
            <Row a="Batas penghasilan MBR Jabodetabek Rp 12 juta (lajang) dan Rp 14 juta (menikah) — Permen PKP No. 5/2025" b="Pasangan bergaji Rp 14–15 juta tidak lagi berhak atas subsidi: kelompok missing middle. HUNIKITA menambah Skema B (sewa-beli)." />
            <Row a="Batas harga rusun subsidi Jakarta Selatan Rp 14 juta/m², luas 21–45 m² — Kepmen PKP No. 23/KPTS/M/2026" b="Dengan KPR FLPP, cicilan tipe 36 di bawah 30% penghasilan sasaran. Pembiayaan bukan hambatan utama." />
            <Row a="Batas harga rumah tapak subsidi Jabodetabek Rp 185 juta" b="Rumah tapak seharga ini hanya ada di pinggiran dengan waktu tempuh ±1,5–2 jam ke Jakarta Selatan." />
            <Row a="Pengembang enggan membangun rusun subsidi di Jakarta karena harga lahan" b="Pasokan kosong. Peran pemerintah: menyediakan lahan atau gedung tanpa biaya akuisisi." />
          </tbody></table></div>
          <p className="note">Preseden: rusun subsidi berbasis transit mulai dibangun, misalnya kerja sama BTN–KAI di kawasan Manggarai (diberitakan Mei 2026, cicilan sekitar Rp 2,9 juta per bulan).</p>
        </Card>
        <Card id="pasokan" no="6" t="Dari mana pasokan unitnya" s="Aset pemerintah, swasta, KPBU, kawasan" c="amber">
          <div className="flow">
            <div><b>Aset pemerintah</b>Gedung kementerian/lembaga yang kurang termanfaatkan atau ditinggalkan (mis. relokasi ke IKN) dialihfungsikan menjadi hunian.</div>
            <div><b>Gedung swasta okupansi rendah</b>Disewa jangka panjang atau dibeli lewat APBN/APBD. Non-CBD Jakarta Selatan: ±1,56 juta m² kantor, okupansi ±75,8% (CBRE, Q1 2026).</div>
            <div><b>KPBU</b>Badan usaha membiayai renovasi; pengembalian dari sewa penghuni dan dukungan pemerintah.</div>
            <div><b>Lahan kosong</b>Rusun baru di lahan belum terbangun: tanah negara/daerah atau BUMN (mis. lahan Perumnas dan KAI yang sudah diumumkan untuk program 3 juta rumah), tanah telantar hasil penertiban, atau lahan dari Bank Tanah. Lebih lama dibangun daripada alih fungsi gedung, tetapi unitnya bisa jauh lebih banyak.</div>
            <div><b>Penataan kawasan</b>Kawasan tidak layak huni diremajakan menjadi hunian vertikal (tahap berikutnya).</div>
          </div>
        </Card>
        <Card id="regulasi" no="7" t="Dasar regulasi" s="UU, PP, Perpres, Permen, Pergub">
          <div className="scroll"><table className="tbl stack"><thead><tr><th>Regulasi</th><th>Peran dalam HUNIKITA</th></tr></thead><tbody>
            <Row a="UU No. 1/2011 (Perumahan & Kawasan Permukiman); UU No. 20/2011 (Rumah Susun)" b="Kewajiban negara menyediakan hunian layak dan dasar penyelenggaraan rusun umum." />
            <Row a="PP No. 27/2014 jo. PP No. 28/2020 (Pengelolaan BMN/BMD); PMK No. 115/PMK.06/2020" b="Gedung milik negara dapat dimanfaatkan tanpa mengubah status kepemilikan: sewa, pinjam pakai, KSP, BGS/BSG, KSPI." />
            <Row a="PP No. 16/2021 (Bangunan Gedung)" b="Perubahan fungsi kantor menjadi hunian mewajibkan PBG perubahan dan Sertifikat Laik Fungsi." />
            <Row a="Perpres No. 38/2015 (KPBU)" b="Skema pembiayaan renovasi dan pengelolaan oleh badan usaha." />
            <Row a="PP No. 20/2021 (Penertiban Kawasan & Tanah Telantar); PP No. 64/2021 (Badan Bank Tanah)" b="Tanah yang ditelantarkan dapat ditertibkan negara; Bank Tanah menghimpun dan menyediakan tanah untuk kepentingan umum, termasuk perumahan rakyat." />
            <Row a="PP No. 16/2021 (Bangunan Gedung) — bangunan baru" b="Rusun baru di lahan kosong memerlukan PBG dan SLF; kesesuaian zonasi (RDTR) dicek lebih dulu." />
            <Row a="Pergub DKI No. 31/2022 (RDTR)" b="Kesesuaian zonasi lokasi untuk fungsi hunian." />
            <Row a="Permen PKP No. 5/2025; Kepmen PKP No. 23/KPTS/M/2026" b="Kriteria penerima (MBR) dan batas harga/luas rusun subsidi untuk Skema C." />
          </tbody></table></div>
        </Card>
        <Card id="alur" no="8" t="Alur layanan" s="Regulator, pemilik aset, operator, penghuni" c="green">
          <div className="flow">
            <div><b>Regulator</b>Kementerian PKP dan Pemprov DKI menetapkan alih fungsi, zonasi, standar keselamatan, kriteria penghuni.</div>
            <div><b>Pemilik aset</b>Kementerian/lembaga (BMN), Pemprov (BMD), atau pemilik gedung swasta.</div>
            <div><b>Operator</b>BUMN/BUMD perumahan mengelola renovasi, seleksi penghuni, dan penagihan.</div>
            <div><b>Penghuni</b>Mendaftar lewat HUNIKITA, memilih skema, tinggal dekat kantor.</div>
          </div>
        </Card>
      </div>

      <h2 className="sec">Data, ketentuan & bantuan</h2>
      <div className="cards">
        <Card id="metode" no="9" t="Data, metode & keterbatasan" s="OSM, rumus waktu tempuh, kapasitas">
          <ul>
            <li>Gedung, stasiun, halte, sekolah, fasilitas kesehatan, batas wilayah: OpenStreetMap (Desember 2026). Basemap: OpenFreeMap. Pencarian: daftar tempat OSM + Photon.</li>
            <li>Area = 42 kecamatan DKI. Waktu tempuh dari stasiun terbaik di area (KRL/MRT/LRT) atau titik tengah area (motor/mobil). Potensi unit = kapasitas gedung kandidat ditambah potensi lahan kosong yang terpetakan di area. Harga unit mengikuti batas harga rusun subsidi per kota.</li>
            <li>Kandidat gedung disaring otomatis (gedung pemerintah/kantor swasta, di luar kawasan premium, ≤ 1 km dari stasiun, tapak ≥ 500 m² atau ≥ 4 lantai) lalu dipilih tim. <b>Okupansi per gedung tidak tersedia terbuka</b> — kandidat ilustratif.</li>
            <li>Kapasitas gedung: luas lantai × 50% dialihfungsikan × 65% efisiensi ÷ 30 m². Lantai kosong di OSM diasumsikan 4.</li>
            <li>Lahan kosong: poligon OSM <code>landuse=greenfield</code> ≥ 3.000 m² di DKI yang &lt;25% tertutup bangunan, ditambah lahan yang diberitakan untuk program perumahan. Potensi unit = luas × KLB 3,5 × 70% efisiensi ÷ 36 m² (asumsi, lihat Asumsi & data). Kepemilikan dan status lahan belum diverifikasi — ilustratif.</li>
            <li>Waktu tempuh & ongkos: jarak garis lurus × faktor belok ÷ kecepatan rata-rata moda. Bukan rute sebenarnya.</li>
          </ul>
        </Card>
        <Card id="ketentuan" no="10" t="Ketentuan penggunaan" s="Status prototipe & data Anda" c="amber">
          <ul>
            <li><b>Prototipe, bukan layanan resmi.</b> HUNIKITA dibuat untuk tugas mata kuliah (design thinking, SDG 11). Tidak ada program pemerintah, unit, atau pendaftaran sungguhan di baliknya.</li>
            <li><b>Gedung kandidat bersifat ilustratif.</b> Status hunian dan rencana pemanfaatan gedung tidak diketahui; nama gedung tidak berarti gedung itu kosong atau akan dialihfungsikan.</li>
            <li><b>Angka adalah estimasi</b> berdasarkan asumsi yang tercantum di halaman Asumsi & data. Bukan penawaran harga, bukan nasihat keuangan.</li>
            <li><b>"Ajukan minat" adalah simulasi.</b> Nomor referensi hanya untuk penelitian.</li>
            <li><b>Data yang tersimpan:</b> isian profil (tanpa nama lengkap), jawaban masukan, dan email bila Anda mengisinya. Dipakai tim hanya untuk analisis tugas ini dan untuk menghubungi Anda bila Anda setuju; tidak dibagikan ke pihak lain. Minta penghapusan lewat dosen/tim.</li>
          </ul>
        </Card>
        <Card id="bantuan" no="11" t="Bantuan" s="Pertanyaan yang sering muncul" c="green">
          <dl className="faq">
            <dt>Kantor saya tidak ketemu di pencarian.</dt><dd>Ketik nama gedung atau jalan, atau tekan <b>Pilih di peta</b> lalu geser peta sampai pin tepat di kantor (di HP, langkah 2 langsung berupa peta).</dd>
            <dt>Kenapa skema B/C "tidak memenuhi"?</dt><dd>Skema C hanya untuk MBR (≤ Rp 12 jt lajang / Rp 14 jt menikah). B dan C hanya untuk yang belum punya rumah. Pemilik KPR tetap bisa memakai Skema A (sewa).</dd>
            <dt>Area yang saya mau tidak muncul.</dt><dd>Naikkan <b>waktu tempuh maksimal</b> di langkah Area, atau ketuk wilayahnya di peta.</dd>
            <dt>Waktu tempuhnya terasa tidak tepat.</dt><dd>Waktu tempuh dihitung kasar dari jarak garis lurus dan kecepatan rata-rata, bukan rute sebenarnya.</dd>
            <dt>Di HP kartu bawah menutupi peta.</dt><dd>Di langkah Area, tekan <b>Daftar</b> atau <b>Lihat di peta</b> untuk berganti tampilan. Di langkah Solusi, tekan <b>Jelajahi lokasi di peta</b> untuk melihat peta penuh dan fasilitas sekitar.</dd>
            <dt>Bagaimana mengulang dari awal?</dt><dd>Setelah mengajukan minat dan mengirim masukan, tekan <b>Mulai simulasi baru</b>.</dd>
          </dl>
        </Card>
      </div>
    </article>
  );
}

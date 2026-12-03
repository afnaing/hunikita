export const metadata = { title: 'Di balik HUNIKITA' };
const Row = ({ a, b }) => <tr><td>{a}</td><td>{b}</td></tr>;
export default function Kebijakan() {
  return (
    <article className="doc">
      <h1>Di balik HUNIKITA: hunian dekat kerja dari gedung dan lahan yang sudah ada</h1>
      <p className="lead">Pekerja berpenghasilan menengah di Jakarta Selatan sebenarnya sanggup mencicil rusun bersubsidi. Yang tidak ada adalah pasokan unit di dekat tempat kerja. HUNIKITA mengusulkan pemerintah memakai kewenangannya atas lahan dan gedung untuk menciptakan pasokan itu, dalam kerangka regulasi yang sudah ada.</p>

      <h2>Tujuan prototipe</h2>
      <p className="goal">HUNIKITA adalah prototipe layanan dari program pemerintah yang menyediakan hunian vertikal terjangkau dekat tempat kerja, dengan memanfaatkan gedung dan lahan yang kurang termanfaatkan di Jakarta. Prototipe ini memperlihatkan bagaimana pekerja berpenghasilan menengah di Jakarta Selatan mengakses program tersebut — dari cek kelayakan hingga memilih hunian — sekaligus menguji apakah solusi ini <b>diinginkan</b> pekerja, <b>layak dijalankan</b> pemerintah berdasarkan regulasi yang berlaku, dan <b>terjangkau</b> secara finansial.</p>
      <div className="scroll"><table className="tbl stack"><thead><tr><th>Kacamata</th><th>Pertanyaan</th><th>Dijawab oleh</th></tr></thead><tbody>
        <tr><td><b>Desirability</b></td><td>Apakah pekerja mau?</td><td>Narasumber menjalani layanan sampai mendapat rencana hunian, lalu memutuskan apakah mengajukan minat; masukan opsional: minat tinggal di gedung alih fungsi, skema, harga maksimal, prioritas, kekhawatiran</td></tr>
        <tr><td><b>Feasibility</b></td><td>Bisakah pemerintah menjalankannya?</td><td>Potensi pasokan per area, gedung contoh, kapasitas unit, dasar regulasi</td></tr>
        <tr><td><b>Viability</b></td><td>Apakah angkanya masuk akal?</td><td>Biaya skema A/B/C termasuk IPL ≤ 30% penghasilan, dibandingkan kondisi sekarang dan rumah subsidi pinggiran</td></tr>
      </tbody></table></div>

      <h2>Cara pekerja memakai HUNIKITA</h2>
      <div className="flow">
        <div><b>1. Kantor</b>Cari atau ketuk lokasi kantor (dan kantor pasangan bila ada).</div>
        <div><b>2. Profil</b>Status, anak dan jenjangnya (termasuk batita/balita), penghasilan, tempat tinggal sekarang (sewa, KPR, atau keluarga), waktu tempuh, moda.</div>
        <div><b>3. Area</b>Kecamatan di DKI diurutkan berdasarkan waktu tempuh, stasiun, fasilitas sesuai anak, dan potensi pasokan. Gedung contoh hanya opsi.</div>
        <div><b>4. Solusi</b>Rencana pribadi: skema yang memenuhi syarat, biaya per bulan, waktu tempuh, perbandingan, dokumen, dan alur pendaftaran. Lalu ajukan minat.</div>
      </div>

      <h2>Empathize → Define → Ideate</h2>
      <p><b>Masalah utama:</b> harga rumah di sekitar Jakarta Selatan tidak sejalan dengan kemampuan finansial pekerjanya.</p>
      <p><b>Sasaran:</b> pekerja di Jakarta Selatan berpenghasilan Rp 12–15 juta per bulan, usia 25–45 tahun. <b>Early adopter:</b> karyawan perantau usia 25–35 tahun, sudah berkeluarga, masih mengontrak atau menyewa di Jakarta Selatan.</p>
      <p><b>Ide:</b> subsidi pemerintah untuk hunian layak — memanfaatkan lahan kosong dan mengalihfungsikan gedung perkantoran atau bangunan berokupansi rendah menjadi hunian. Pekerja tetap bekerja di Jakarta Selatan; huniannya boleh di mana saja di DKI selama waktu tempuhnya pendek.</p>

      <h2>Celah kebijakan yang ditemukan</h2>
      <div className="scroll"><table className="tbl stack"><thead><tr><th>Aturan saat ini</th><th>Artinya bagi sasaran</th></tr></thead><tbody>
        <Row a="Batas penghasilan MBR Jabodetabek Rp 12 juta (lajang) dan Rp 14 juta (menikah) — Permen PKP No. 5/2025" b="Pasangan bergaji Rp 14–15 juta tidak lagi berhak atas subsidi: kelompok missing middle. HUNIKITA menambah Skema B (sewa-beli) untuk mereka." />
        <Row a="Batas harga rusun subsidi Jakarta Selatan Rp 14 juta/m², luas 21–45 m² — Kepmen PKP No. 23/KPTS/M/2026" b="Dengan KPR FLPP, cicilan tipe 36 di bawah 30% penghasilan sasaran. Pembiayaan bukan hambatan utama." />
        <Row a="Batas harga rumah tapak subsidi Jabodetabek Rp 185 juta" b="Rumah tapak seharga ini hanya ada di pinggiran (Bogor, Bekasi, Tangerang) dengan waktu tempuh ±1,5–2 jam ke Jakarta Selatan." />
        <Row a="Pengembang enggan membangun rusun subsidi di Jakarta karena harga lahan" b="Pasokan kosong. Di sini peran pemerintah: menyediakan lahan atau gedung tanpa biaya akuisisi." />
      </tbody></table></div>
      <p className="note">Preseden: rusun subsidi berbasis transit sudah mulai dibangun, misalnya kerja sama BTN–KAI di kawasan Manggarai (diberitakan Mei 2026, cicilan sekitar Rp 2,9 juta per bulan).</p>

      <h2>Dari mana pasokan unitnya</h2>
      <div className="flow">
        <div><b>1. Aset pemerintah</b>Gedung kementerian/lembaga yang ditinggalkan karena relokasi ke IKN atau kurang termanfaatkan dialihfungsikan menjadi hunian.</div>
        <div><b>2. Gedung swasta berokupansi rendah</b>Disewa jangka panjang atau dibeli pemerintah lewat APBN/APBD. Non-CBD Jakarta Selatan: ±1,56 juta m² ruang kantor dengan okupansi ±75,8% (CBRE, Q1 2026).</div>
        <div><b>3. KPBU</b>Badan usaha membiayai renovasi; pengembalian dari sewa penghuni dan dukungan pemerintah.</div>
        <div><b>4. Penataan kawasan</b>Lahan kosong dan kawasan tidak layak huni diremajakan menjadi hunian vertikal. Tahap berikutnya — data terbukanya belum tersedia.</div>
      </div>

      <h2>Dasar regulasi</h2>
      <div className="scroll"><table className="tbl stack"><thead><tr><th>Regulasi</th><th>Peran dalam HUNIKITA</th></tr></thead><tbody>
        <Row a="UU No. 1/2011 tentang Perumahan dan Kawasan Permukiman; UU No. 20/2011 tentang Rumah Susun" b="Kewajiban negara menyediakan hunian layak dan dasar penyelenggaraan rusun umum." />
        <Row a="PP No. 27/2014 jo. PP No. 28/2020 tentang Pengelolaan Barang Milik Negara/Daerah; PMK No. 115/PMK.06/2020 tentang Pemanfaatan BMN" b="Gedung milik negara dapat dimanfaatkan pihak lain tanpa mengubah status kepemilikan, antara lain melalui sewa, pinjam pakai, kerja sama pemanfaatan (KSP), bangun guna serah/bangun serah guna, dan kerja sama penyediaan infrastruktur (KSPI)." />
        <Row a="PP No. 16/2021 tentang Bangunan Gedung" b="Fungsi bangunan (termasuk fungsi hunian) dicantumkan dalam PBG; perubahan fungsi kantor menjadi hunian mewajibkan PBG perubahan dan Sertifikat Laik Fungsi." />
        <Row a="Perpres No. 38/2015 tentang Kerja Sama Pemerintah dengan Badan Usaha (KPBU)" b="Skema pembiayaan renovasi dan pengelolaan oleh badan usaha." />
        <Row a="Pergub DKI No. 31/2022 tentang RDTR Wilayah Perencanaan DKI Jakarta" b="Kesesuaian zonasi lokasi untuk fungsi hunian." />
        <Row a="Permen PKP No. 5/2025; Kepmen PKP No. 23/KPTS/M/2026" b="Kriteria penerima (MBR) dan batas harga/luas rusun subsidi untuk Skema C." />
      </tbody></table></div>

      <h2>Alur layanan</h2>
      <div className="flow">
        <div><b>Regulator</b>Kementerian PKP dan Pemprov DKI menetapkan alih fungsi, zonasi, standar keselamatan, dan kriteria penghuni.</div>
        <div><b>Pemilik aset</b>Kementerian/lembaga (BMN), Pemprov (BMD), atau pemilik gedung swasta.</div>
        <div><b>Operator</b>BUMN/BUMD perumahan mengelola renovasi, seleksi penghuni, dan penagihan.</div>
        <div><b>Penghuni</b>Mendaftar lewat HUNIKITA, memilih Skema A, B, atau C, tinggal dekat kantor.</div>
      </div>

      <h2>Tiga skema</h2>
      <div className="scroll"><table className="tbl stack"><thead><tr><th>Skema</th><th>Untuk siapa</th><th>Mekanisme</th></tr></thead><tbody>
        <tr><td><b>A. Sewa terjangkau</b></td><td>Penghasilan sampai batas program, termasuk yang sudah punya rumah jauh dari kantor</td><td>Sewa jangka panjang, tarif per m² dipatok di bawah pasar</td></tr>
        <tr><td><b>B. Sewa-beli</b></td><td>Belum punya rumah, termasuk missing middle di atas batas MBR</td><td>Tanpa uang muka; cicilan sewa, unit menjadi milik di akhir tenor</td></tr>
        <tr><td><b>C. Milik bersubsidi</b></td><td>MBR sesuai Permen PKP 5/2025 yang belum punya rumah</td><td>KPR FLPP rusun subsidi; harga di bawah batas Kepmen karena tanpa biaya lahan</td></tr>
      </tbody></table></div>

      <h2>Data, metode, dan keterbatasan</h2>
      <ul>
        <li>Gedung, stasiun, halte, sekolah, fasilitas kesehatan, dan batas wilayah: OpenStreetMap (diunduh Desember 2026). Basemap: OpenFreeMap. Pencarian lokasi: daftar tempat OSM + Photon.</li>
        <li>Area = kecamatan DKI (42). Waktu tempuh dihitung dari stasiun terbaik di area (moda KRL/MRT/LRT) atau titik tengah area (motor/mobil). Potensi unit = jumlah kapasitas gedung terpetakan di area tersebut. Harga unit mengikuti batas harga rusun subsidi per kota.</li>
        <li>Kandidat gedung disaring otomatis: gedung pemerintah atau kantor swasta, di luar kawasan premium (SCBD, Mega Kuningan, Sudirman–Thamrin, ring Monas), ≤ 1 km dari stasiun, tapak ≥ 500 m² atau ≥ 4 lantai; lalu dipilih tim. <b>Okupansi per gedung tidak tersedia secara terbuka</b> — kandidat bersifat ilustratif, bukan rencana resmi.</li>
        <li>Kapasitas unit: luas lantai × 50% bagian yang dialihfungsikan × 65% efisiensi ÷ 30 m². Kompleks besar: luas tapak × 40% × 4 lantai. Jumlah lantai yang kosong di OSM diasumsikan 4.</li>
        <li>Waktu tempuh dan ongkos: jarak garis lurus × faktor belok ÷ kecepatan rata-rata moda. Bukan rute jalan sebenarnya.</li>
        <li>Seluruh angka harga dan tarif ada di halaman Asumsi & data, beserta sumbernya.</li>
      </ul>
    </article>
  );
}

import React from 'react';
import Link from 'next/link';
import LegalPage from '@/components/public/LegalPage';

export const metadata = {
  title: 'Syarat & Ketentuan | CV Life Solution Technology (LST)',
  description: 'Syarat dan ketentuan penggunaan situs lifesolution.co.id serta layanan CV Life Solution Technology.',
};

export default function TermsPage(): React.ReactNode {
  return (
    <LegalPage
      title="Syarat & Ketentuan"
      updated="30 November 2026"
      intro={
        <p>
          Dengan mengakses situs lifesolution.co.id (&quot;Situs&quot;) yang dikelola oleh CV Life Solution Technology
          (&quot;LST&quot;, &quot;kami&quot;), Anda menyetujui syarat dan ketentuan berikut. Jika Anda tidak setuju,
          mohon untuk tidak menggunakan Situs.
        </p>
      }
      sections={[
        {
          heading: 'Informasi di Situs',
          body: (
            <p>
              Informasi produk, spesifikasi, ketersediaan, dan harga di Situs bersifat umum dan dapat berubah sewaktu-waktu
              tanpa pemberitahuan. Penawaran yang mengikat hanya yang tertuang dalam surat penawaran (quotation) resmi atau
              kontrak tertulis dari LST.
            </p>
          ),
        },
        {
          heading: 'Permintaan Konsultasi & Penawaran',
          body: (
            <p>
              Formulir kontak, WhatsApp, dan asisten AI di Situs digunakan untuk menerima permintaan konsultasi. Pengiriman
              formulir tidak menimbulkan kewajiban jual-beli bagi kedua pihak hingga terdapat kesepakatan tertulis.
            </p>
          ),
        },
        {
          heading: 'Asisten AI',
          body: (
            <p>
              Jawaban asisten AI dihasilkan secara otomatis sebagai panduan awal dan dapat mengandung kekeliruan. Keputusan
              teknis maupun pengadaan sebaiknya dikonfirmasi dengan tim LST.
            </p>
          ),
        },
        {
          heading: 'Hak Kekayaan Intelektual',
          body: (
            <p>
              Konten Situs (teks, logo, desain, dan foto proyek) adalah milik LST atau pemberi lisensinya. Merek pihak ketiga
              adalah milik pemiliknya masing-masing. Penggunaan konten untuk pelatihan model AI tidak diizinkan; ketentuan
              penggunaan otomatis dinyatakan melalui Content-Signal pada <code>/robots.txt</code>.
            </p>
          ),
        },
        {
          heading: 'Batasan Tanggung Jawab',
          body: (
            <p>
              Situs disediakan &quot;sebagaimana adanya&quot;. Sejauh diizinkan hukum, LST tidak bertanggung jawab atas
              kerugian tidak langsung yang timbul dari penggunaan Situs. Garansi produk dan layanan mengikuti ketentuan dalam
              kontrak atau kartu garansi masing-masing.
            </p>
          ),
        },
        {
          heading: 'Privasi',
          body: (
            <p>
              Pengelolaan data pribadi dijelaskan dalam <Link href="/privacy" className="text-brand-600 underline">Kebijakan Privasi</Link>.
            </p>
          ),
        },
        {
          heading: 'Hukum yang Berlaku & Kontak',
          body: (
            <p>
              Syarat ini tunduk pada hukum Republik Indonesia. Pertanyaan dapat disampaikan melalui halaman{' '}
              <Link href="/contact" className="text-brand-600 underline">Kontak</Link>.
            </p>
          ),
        },
      ]}
    />
  );
}

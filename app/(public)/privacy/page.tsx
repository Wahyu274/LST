import React from 'react';
import Link from 'next/link';
import LegalPage from '@/components/public/LegalPage';

export const metadata = {
  title: 'Kebijakan Privasi | CV Life Solution Technology (LST)',
  description: 'Bagaimana CV Life Solution Technology mengumpulkan, menggunakan, dan melindungi data pribadi pengunjung dan pelanggan.',
};

export default function PrivacyPage(): React.ReactNode {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      updated="30 November 2026"
      intro={
        <p>
          CV Life Solution Technology (&quot;LST&quot;) menghormati privasi Anda dan mengelola data pribadi sesuai
          Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
        </p>
      }
      sections={[
        {
          heading: 'Data yang Kami Kumpulkan',
          body: (
            <ul className="list-disc pl-5 space-y-1">
              <li>Data yang Anda kirim melalui formulir kontak atau asisten AI: nama, instansi, nomor telepon/WhatsApp, email, lokasi, dan kebutuhan.</li>
              <li>Isi percakapan dengan asisten AI dan tim customer service.</li>
              <li>Data penggunaan situs secara agregat (halaman yang dikunjungi, klik tombol) dengan pengenal pengunjung anonim.</li>
            </ul>
          ),
        },
        {
          heading: 'Penggunaan Data',
          body: (
            <p>
              Data digunakan untuk menanggapi permintaan konsultasi, menyusun penawaran, memberikan layanan purna jual, dan
              meningkatkan kualitas Situs. Kami tidak menjual data pribadi Anda.
            </p>
          ),
        },
        {
          heading: 'Pihak Ketiga',
          body: (
            <p>
              Pesan pada asisten AI diproses oleh penyedia model AI pihak ketiga untuk menghasilkan jawaban. Data juga
              disimpan pada penyedia hosting dan basis data kami. Pihak-pihak tersebut hanya memproses data untuk keperluan
              layanan kepada LST.
            </p>
          ),
        },
        {
          heading: 'Penyimpanan & Keamanan',
          body: (
            <p>
              Data disimpan selama diperlukan untuk tujuan di atas atau sesuai kewajiban hukum, dan dilindungi dengan kontrol
              akses berbasis peran serta enkripsi saat transmisi.
            </p>
          ),
        },
        {
          heading: 'Hak Anda',
          body: (
            <p>
              Anda dapat meminta akses, perbaikan, atau penghapusan data pribadi Anda dengan menghubungi kami melalui halaman{' '}
              <Link href="/contact" className="text-brand-600 underline">Kontak</Link>.
            </p>
          ),
        },
        {
          heading: 'Ketentuan Lain',
          body: (
            <p>
              Lihat juga <Link href="/terms" className="text-brand-600 underline">Syarat & Ketentuan</Link>. Kebijakan ini
              dapat diperbarui sewaktu-waktu; tanggal pembaruan tercantum di atas.
            </p>
          ),
        },
      ]}
    />
  );
}

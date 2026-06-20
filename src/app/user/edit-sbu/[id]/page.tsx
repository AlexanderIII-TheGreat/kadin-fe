"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Building2, Upload, ChevronLeft, Check, AlertCircle, FileText, Loader2, ArrowLeft } from "lucide-react";

interface FileItem {
  key: string;
  label: string;
}

const FILES: FileItem[] = [
  {key:"akte",label:"Akte Pendirian & Perubahan Terakhir"},
  {key:"nib_oss",label:"NIB OSS"},
  {key:"domisili",label:"Keterangan Domisili Perusahaan"},
  {key:"izin_sektoral",label:"Surat Izin Khusus Sektoral"},
  {key:"ktp_pimpinan",label:"KTP Pimpinan / Pengurus"},
  {key:"pas_photo",label:"Pas Photo Pimpinan 3x4 (2 lbr)"},
  {key:"keanggotaan_kadin",label:"Tanda Keanggotaan KADIN Jateng"},
  {key:"npwp_badan",label:"NPWP Badan / Perusahaan"},
  {key:"npwp_direktur",label:"NPWP Direktur Utama"},
  {key:"sppt_pph",label:"SPPT-PPh Badan (tahun terakhir)"},
];

export default function EditSbuPage() {
  const router = useRouter();
  const { id } = useParams();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    bentukUsaha: "",
    namaPerusahaan: "",
    npwp: "",
    nib: "",
    nomorKtab: "",
    jenisUsaha: "",
    jumlahKaryawan: "",
    npwpDirektur: "",
    alamat: "",
    kabupatenKota: "",
    pmdn: "",
    // Legalitas
    aktaNotaris: "", aktaNomor: "", aktaTanggal: "",
    aktaPerubahanNotaris: "", aktaPerubahanNomor: "", aktaPerubahanTanggal: "",
    modalStatuta: "", modalDasar: "", modalDitempatkan: "",
    modalNonEkuitas: "", kemampuanKeuangan: "", suratDukunganBank: "",
    nilaiProyek: "", omsetTahunan: "",
    pnNomorTanggal: "", kehakimanNomorTanggal: "",
    beritaNegaraNomor: "", beritaNegaraTanggal: "",
    pmdnNomorIjin: "", pmdnTanggalIjin: "",
    supNomorIjin: "", supTanggalIjin: "",
    siksNomorIjin: "", siksTanggalIjin: "",
  });

  const [files, setFiles] = useState<Record<string, File | null>>({});

  useEffect(() => {
    const token = localStorage.getItem("user_token");
    if (!token) {
      router.push("/login-user");
      return;
    }

    // Load data SBU detail dari API
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
    fetch(`${apiUrl}/auth/sbu-detail/${id}`, {
      headers: {
        "Accept": "application/json",
        "Authorization": `Bearer ${token}`
      }
    })
      .then(res => {
        if (res.status === 401 || res.status === 403) {
          router.push("/user/dashboard");
        }
        return res.json();
      })
      .then(resData => {
        if (resData && resData.success && resData.data) {
          const d = resData.data;
          
          // Redirect jika sudah terbit
          if (d.status === "siap_diambil") {
            alert("Data tidak bisa diedit karena sertifikat sudah terbit.");
            router.push("/user/dashboard");
            return;
          }

          setForm({
            bentukUsaha: d.bentuk_usaha || "",
            namaPerusahaan: d.nama_perusahaan || "",
            npwp: d.npwp || "",
            nib: d.nib || "",
            nomorKtab: d.nomor_ktab || "",
            jenisUsaha: d.jenis_usaha?.nama || d.jenis_usaha_id?.toString() || "",
            jumlahKaryawan: d.jumlah_karyawan || "",
            npwpDirektur: d.npwp_direktur || "",
            alamat: d.alamat || "",
            kabupatenKota: d.kabupaten_kota || "",
            pmdn: d.pmdn || "",
            aktaNotaris: d.akta_notaris || "",
            aktaNomor: d.akta_nomor || "",
            aktaTanggal: d.akta_tanggal || "",
            aktaPerubahanNotaris: d.akta_perubahan_notaris || "",
            aktaPerubahanNomor: d.akta_perubahan_nomor || "",
            aktaPerubahanTanggal: d.akta_perubahan_tanggal || "",
            modalStatuta: d.modal_statuta || "",
            modalDasar: d.modal_dasar || "",
            modalDitempatkan: d.modal_ditempatkan || "",
            modalNonEkuitas: d.modal_non_ekuitas || "",
            kemampuanKeuangan: d.kemampuan_keuangan || "",
            suratDukunganBank: d.surat_dukungan_bank || "",
            nilaiProyek: d.nilai_proyek || "",
            omsetTahunan: d.omset_tahunan || "",
            pnNomorTanggal: d.pn_nomor_tanggal || "",
            kehakimanNomorTanggal: d.kehakiman_nomor_tanggal || "",
            beritaNegaraNomor: d.berita_negara_nomor || "",
            beritaNegaraTanggal: d.berita_negara_tanggal || "",
            pmdnNomorIjin: d.pmdn_nomor_ijin || "",
            pmdnTanggalIjin: d.pmdn_tanggal_ijin || "",
            supNomorIjin: d.sup_nomor_ijin || "",
            supTanggalIjin: d.sup_tanggal_ijin || "",
            siksNomorIjin: d.siks_nomor_ijin || "",
            siksTanggalIjin: d.siks_tanggal_ijin || "",
          });
        }
      })
      .catch(err => setError("Gagal meload data SBU."))
      .finally(() => setLoading(false));
  }, [id, router]);

  const set = useCallback((f: string, v: string) => {
    setForm(p => ({ ...p, [f]: v }));
  }, []);

  const handleFileChange = (key: string, file: File | null) => {
    setFiles(p => ({ ...p, [key]: file }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const token = localStorage.getItem("user_token");

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        // Map camelCase to snake_case
        const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
        fd.append(snakeKey, val);
      });

      // Files
      let fileIndex = 0;
      Object.entries(files).forEach(([key, file]) => {
        if (file) {
          fd.append('files[]', file);
          const fItem = FILES.find(f => f.key === key);
          fd.append('file_labels[]', fItem?.label || 'Dokumen Update');
          fileIndex++;
        }
      });

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
      const res = await fetch(`${apiUrl}/auth/sbu-update/${id}`, {
        method: "POST", // Laravel standard spoofing
        headers: {
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: fd
      });

      // Laravel needs PUT request to be sent with _method spoofing if using FormData
      // So we can send it to POST with POST body containing _method: PUT
      const responseText = await res.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (err) {
        throw new Error("Gagal parsing JSON");
      }

      if (res.ok && data.success) {
        alert("Data SBU berhasil diperbarui.");
        router.push("/user/dashboard");
      } else {
        setError(data.message || "Gagal mengupdate data.");
      }
    } catch (e) {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#131D80] mx-auto mb-3" />
          <p className="text-sm text-gray-500 font-light">Memuat detail SBU...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50/50 pb-16">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/user/dashboard" className="h-9 w-9 rounded-lg bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors">
            <ArrowLeft className="h-4.5 w-4.5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-gray-800">Edit Pengajuan SBU</h1>
            <p className="text-[11px] text-gray-400 font-light mt-0.5">Ubah informasi pendaftaran perusahaan Anda</p>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 mt-10">
        {error && (
          <div className="bg-red-50 text-red-600 text-xs font-semibold p-4 rounded-xl mb-6 text-center border border-red-100 flex items-center justify-center gap-2">
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 border border-gray-100 rounded-3xl shadow-sm">
          {/* Section 1: Data Perusahaan */}
          <div className="space-y-5">
            <h2 className="text-sm font-bold text-[#131D80] uppercase tracking-wider border-b border-gray-100 pb-3 flex items-center gap-2">
              <Building2 className="h-4 w-4" /> Data Detail Perusahaan
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Bentuk Usaha *</label>
                <select className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none" value={form.bentukUsaha} onChange={e => set("bentukUsaha",e.target.value)}>
                  {['PT (Perseroan Terbatas)','CV (Commanditaire Vennootschap)','UD (Usaha Dagang)','Firma','Koperasi'].map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nama Perusahaan *</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none" value={form.namaPerusahaan} onChange={e => set("namaPerusahaan",e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">NPWP</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none" value={form.npwp} onChange={e => set("npwp",e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">NIB</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none" value={form.nib} onChange={e => set("nib",e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nomor KTAB Kadin</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none" value={form.nomorKtab} onChange={e => set("nomorKtab",e.target.value)} />
              </div>
            </div>
          </div>

          {/* Section 2: Legalitas & Permodalan */}
          <div className="space-y-5">
            <h2 className="text-sm font-bold text-[#131D80] uppercase tracking-wider border-b border-gray-100 pb-3">Akta Pendirian</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nama Notaris</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={form.aktaNotaris} onChange={e => set("aktaNotaris",e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nomor Akte</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={form.aktaNomor} onChange={e => set("aktaNomor",e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tanggal Pendirian</label>
                <input type="text" className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={form.aktaTanggal} onChange={e => set("aktaTanggal",e.target.value)} placeholder="DD/MM/YYYY" />
              </div>
            </div>
          </div>

          {/* Document Upload */}
          <div className="space-y-5">
            <h2 className="text-sm font-bold text-[#131D80] uppercase tracking-wider border-b border-gray-100 pb-3 flex items-center gap-2">
              <Upload className="h-4 w-4" /> Upload Ulang / Berkas Baru
            </h2>
            <p className="text-[11px] text-gray-400 font-light -mt-2">Kosongkan jika tidak ingin mengupload ulang berkas lama</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FILES.map((f) => (
                <div key={f.key} className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-600">{f.label}</label>
                  <label className={`w-full flex items-center gap-3 px-3 py-2 border border-dashed border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors ${files[f.key] ? "bg-emerald-50 border-emerald-300 text-emerald-700" : "bg-gray-50"}`}>
                    <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={e => handleFileChange(f.key, e.target.files?.[0] || null)} />
                    <Upload className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="text-xs truncate font-medium">{files[f.key] ? files[f.key]!.name : "Pilih file..."}</span>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
            <Link href="/user/dashboard" className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition-colors">
              Batal
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#131D80] hover:bg-[#0b1250] text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-[#131D80]/10 flex items-center gap-1.5 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

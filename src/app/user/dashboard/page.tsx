"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, User, LogOut, PlusCircle, AlertCircle, FileText, ArrowRight, ShieldAlert, X, Eye, Loader2, FileCheck } from "lucide-react";

interface Company {
  id: number;
  kode: string;
  nama_perusahaan: string;
  bentuk_usaha: string;
  status: string;
  status_label: string;
}

export default function UserDashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);

  // Preview Modal States
  const [previewData, setPreviewData] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("user_token");
    if (!token) {
      router.push("/login-user");
      return;
    }

    setUserName(localStorage.getItem("user_name") || "Pendaftar SBU");
    setUserEmail(localStorage.getItem("user_email") || "");
    
    // Ambil daftar perusahaan dari localstorage (diupdate saat login)
    const storedCompanies = localStorage.getItem("user_companies");
    if (storedCompanies) {
      setCompanies(JSON.parse(storedCompanies));
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("user_token");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_companies");
    router.push("/login-user");
  };

  const handlePreview = async (id: number) => {
    setIsModalOpen(true);
    setLoadingPreview(true);
    setPreviewError(null);
    setPreviewData(null);

    const token = localStorage.getItem("user_token");
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';

    try {
      const res = await fetch(`${apiUrl}/auth/sbu-detail/${id}`, {
        headers: {
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      const resData = await res.json();
      if (res.ok && resData.success) {
        setPreviewData(resData.data);
      } else {
        setPreviewError(resData.message || "Gagal mengambil rincian data.");
      }
    } catch (err) {
      setPreviewError("Terjadi kesalahan koneksi saat memuat data.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const getStatusColorClass = (status: string) => {
    switch (status) {
      case "menunggu_verifikasi":
        return "bg-amber-50 text-amber-700 border-amber-100";
      case "menunggu_pembayaran":
        return "bg-blue-50 text-blue-700 border-blue-100";
      case "proses_cetak":
        return "bg-purple-50 text-purple-700 border-purple-100";
      case "siap_diambil":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      default:
        return "bg-gray-50 text-gray-700 border-gray-100";
    }
  };

  return (
    <main className="min-h-screen bg-gray-50/50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#131D80] flex items-center justify-center text-white font-bold">K</div>
            <div>
              <h1 className="text-base font-bold text-gray-800 leading-tight">Portal SBU Kadin</h1>
              <p className="text-[11px] text-gray-400 font-light uppercase tracking-wider">Jawa Tengah</p>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs text-red-500 font-semibold hover:bg-red-50 px-3.5 py-2 rounded-xl border border-transparent hover:border-red-100 transition-all">
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col items-center text-center">
            <div className="h-20 w-20 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4 border-2 border-gray-50">
              <User className="h-9 w-9 text-gray-500" />
            </div>
            <h2 className="text-lg font-bold text-gray-800 leading-snug">{userName}</h2>
            <p className="text-sm text-gray-400 font-light mt-0.5">{userEmail}</p>

            <div className="w-full border-t border-gray-100 my-6"></div>

            <div className="w-full text-left space-y-4">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Status Akun</p>
                <p className="text-xs text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span> Terverifikasi Aktif
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <Link href="/daftar" className="w-full flex items-center justify-between p-4 bg-[#131D80] hover:bg-[#0b1250] text-white rounded-2xl transition-all shadow-lg shadow-[#131D80]/10 font-semibold group">
            <div className="flex items-center gap-3">
              <PlusCircle className="h-5 w-5" />
              <div className="text-left">
                <p className="text-xs font-bold leading-tight">Buat Pengajuan Baru</p>
                <p className="text-[10px] text-white/60 font-light mt-0.5">Daftarkan perusahaan lain dengan email Anda</p>
              </div>
            </div>
            <ArrowRight className="h-4.5 w-4.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Company List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <h2 className="text-base font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#131D80]" /> Daftar Perusahaan / Pengajuan SBU
            </h2>

            {companies.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <ShieldAlert className="h-12 w-12 mx-auto mb-3 opacity-25" />
                <p className="text-sm font-light">Belum ada pengajuan SBU perusahaan.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {companies.map((c) => (
                  <div key={c.id} className="p-5 border border-gray-150 rounded-xl hover:border-gray-300 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{c.kode}</span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusColorClass(c.status)}`}>
                          {c.status_label}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-gray-800">{c.bentuk_usaha} {c.nama_perusahaan}</h3>
                    </div>

                    <div className="flex items-center gap-2 mt-2 md:mt-0">
                      <button 
                        onClick={() => handlePreview(c.id)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </button>

                      {c.status === "menunggu_verifikasi" && (
                        <Link href={`/user/edit-sbu/${c.id}`} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg transition-colors">
                          Ubah Data
                        </Link>
                      )}
                      
                      {c.status === "siap_diambil" && (
                        <span className="text-xs text-gray-400 font-light flex items-center gap-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                          <FileText className="h-3.5 w-3.5" /> Sertifikat Terbit
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Preview */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] transition-all">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-3">
                <Building2 className="h-6 w-6 text-[#131D80]" />
                <div>
                  <h3 className="text-base font-bold text-gray-800">Preview Data Pengajuan SBU</h3>
                  <p className="text-xs text-gray-400 font-light mt-0.5">Rincian data terdaftar di sistem</p>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="h-8 w-8 rounded-lg hover:bg-gray-200 flex items-center justify-center transition-colors text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-8 overflow-y-auto flex-1 space-y-8">
              {loadingPreview && (
                <div className="text-center py-16">
                  <Loader2 className="h-8 w-8 animate-spin text-[#131D80] mx-auto mb-3" />
                  <p className="text-sm text-gray-500 font-light">Memuat rincian data...</p>
                </div>
              )}

              {previewError && (
                <div className="bg-red-50 text-red-600 text-xs font-semibold p-4 rounded-xl text-center border border-red-100 flex items-center justify-center gap-2">
                  <AlertCircle className="h-4 w-4" /> {previewError}
                </div>
              )}

              {previewData && (
                <>
                  {/* Bagian 1: Data Utama Perusahaan */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-[#131D80] uppercase tracking-wider border-b border-gray-100 pb-2">
                      1. Informasi Utama Perusahaan
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Bentuk Usaha</span>
                        <span className="text-sm font-semibold text-gray-800">{previewData.bentuk_usaha || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Nama Perusahaan</span>
                        <span className="text-sm font-semibold text-gray-800">{previewData.nama_perusahaan || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Kode Pengajuan</span>
                        <span className="text-xs font-mono font-bold text-[#131D80] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">{previewData.kode || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">NPWP Perusahaan</span>
                        <span className="text-sm text-gray-800">{previewData.npwp || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">NIB OSS</span>
                        <span className="text-sm text-gray-800">{previewData.nib || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Nomor KTAB Kadin</span>
                        <span className="text-sm text-gray-800">{previewData.nomor_ktab || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Nama Pimpinan</span>
                        <span className="text-sm text-gray-800">{previewData.nama_lengkap || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Email Pimpinan</span>
                        <span className="text-sm text-gray-800">{previewData.email || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Telepon / HP</span>
                        <span className="text-sm text-gray-800">{previewData.telepon || "-"}</span>
                      </div>
                      <div className="md:col-span-3">
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Alamat Perusahaan</span>
                        <span className="text-sm text-gray-800">{previewData.alamat || "-"} ({previewData.kabupaten_kota || "-"})</span>
                      </div>
                    </div>
                  </div>

                  {/* Bagian 2: Legalitas & Permodalan */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-[#131D80] uppercase tracking-wider border-b border-gray-100 pb-2">
                      2. Akta Pendirian & Legalitas
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Nama Notaris (Akta Pendirian)</span>
                        <span className="text-sm text-gray-800">{previewData.akta_notaris || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Nomor Akta Pendirian</span>
                        <span className="text-sm text-gray-800">{previewData.akta_nomor || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Tanggal Akta Pendirian</span>
                        <span className="text-sm text-gray-800">{previewData.akta_tanggal || "-"}</span>
                      </div>
                      
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Notaris Akta Perubahan</span>
                        <span className="text-sm text-gray-800">{previewData.akta_perubahan_notaris || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Nomor Akta Perubahan</span>
                        <span className="text-sm text-gray-800">{previewData.akta_perubahan_nomor || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Tanggal Akta Perubahan</span>
                        <span className="text-sm text-gray-800">{previewData.akta_perubahan_tanggal || "-"}</span>
                      </div>

                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Modal Statuta</span>
                        <span className="text-sm text-gray-800">{previewData.modal_statuta || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Modal Dasar</span>
                        <span className="text-sm text-gray-800">{previewData.modal_dasar || "-"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold text-gray-400">Modal Ditempatkan</span>
                        <span className="text-sm text-gray-800">{previewData.modal_ditempatkan || "-"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bagian 3: Dokumen Lampiran */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-[#131D80] uppercase tracking-wider border-b border-gray-100 pb-2">
                      3. Dokumen Persyaratan SBU
                    </h4>
                    {previewData.files && previewData.files.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {previewData.files.map((file: any) => (
                          <div key={file.id} className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-150 rounded-xl">
                            <div className="h-10 w-10 bg-blue-50 border border-blue-100 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                              <FileCheck className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-gray-700 truncate">{file.label}</p>
                              <p className="text-[10px] text-gray-400 truncate">{file.original_name}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic">Belum ada file dokumen diupload.</p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}


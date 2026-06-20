"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Clock,
  CreditCard,
  BadgeCheck,
  ArrowRight,
  MapPin,
  Phone,
  Calendar,
  Building2,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  QrCode,
  Upload,
  X,
  ImageIcon,
} from "lucide-react";

interface Registration {
  kode: string;
  nama_perusahaan: string;
  status: "on_progress" | "menunggu_verifikasi" | "menunggu_pembayaran" | "terverifikasi";
  status_label: string;
  payment_status?: string | null;
  nominal_pembayaran?: string | number | null;
  email?: string;
  sertifikat_pdf_path?: string | null;
  sertifikat_pdf_url?: string | null;
  sertifikat_docx_url?: string | null;
}

const STATUS_CONFIG = {
  on_progress: {
    label: "On Progress",
    badge: "badge-progress",
    icon: Clock,
    color: "text-warning",
    bg: "bg-warning/8",
    desc: "Pendaftaran Anda sedang dalam proses verifikasi oleh tim KADIN Jawa Tengah.",
  },
  menunggu_verifikasi: {
    label: "Menunggu Verifikasi",
    badge: "badge-progress",
    icon: Clock,
    color: "text-warning",
    bg: "bg-warning/8",
    desc: "Pendaftaran Anda sedang dalam proses verifikasi oleh tim KADIN Jawa Tengah.",
  },
  menunggu_pembayaran: {
    label: "Menunggu Pembayaran",
    badge: "badge-payment",
    icon: CreditCard,
    color: "text-primary",
    bg: "bg-primary/8",
    desc: "Pendaftaran telah disetujui. Silakan lakukan pembayaran biaya SBU via QRIS.",
  },
  terverifikasi: {
    label: "Terverifikasi",
    badge: "badge-verified",
    icon: BadgeCheck,
    color: "text-success",
    bg: "bg-success/8",
    desc: "Selamat! Sertifikat Badan Usaha Anda telah terbit dan siap diambil.",
  },
};

function CekStatusContent() {
  const searchParams = useSearchParams();
  const kodeFromUrl = searchParams.get("kode");

  const [kode, setKode] = useState(kodeFromUrl || "");
  const [result, setResult] = useState<Registration | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  // QRIS
  const [qrisUrl, setQrisUrl] = useState<string | null>(null);
  const [qrisLoading, setQrisLoading] = useState(false);

  // Upload bukti
  const [buktiFile, setBuktiFile] = useState<File | null>(null);
  const [buktiPreview, setBuktiPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "https://adminsertifikasi.kadinjateng.com/api";

  // Auto search dari URL
  useEffect(() => {
    if (kodeFromUrl && !result && !loading) {
      handleSearch();
    }
  }, [kodeFromUrl]);

  // Fetch QRIS saat status menunggu_pembayaran
  useEffect(() => {
    if (result?.status === "menunggu_pembayaran" && !qrisUrl) {
      fetchQris();
    }
  }, [result]);

  const fetchQris = async () => {
    setQrisLoading(true);
    try {
      const res = await fetch(`${apiUrl}/setting/qris`, {
        headers: { Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success && json.url) {
        setQrisUrl(json.url);
      }
    } catch {
      // silent fail — gambar tidak tampil
    } finally {
      setQrisLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!kode.trim()) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);
    setQrisUrl(null);
    setBuktiFile(null);
    setBuktiPreview(null);
    setUploadSuccess(false);

    try {
      const res = await fetch(`${apiUrl}/pendaftar/cek-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ kode: kode.trim().toUpperCase() }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setResult(json.data);
      } else {
        setNotFound(true);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBuktiFile(file);
    setUploadSuccess(false);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (ev) => setBuktiPreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setBuktiPreview(null);
    }
  };

  const handleUploadBukti = async () => {
    if (!buktiFile || !result) return;
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("kode", result.kode);
      fd.append("bukti_bayar", buktiFile);

      const res = await fetch(`${apiUrl}/pendaftar/upload-bukti`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setUploadSuccess(true);
        setBuktiFile(null);
        setBuktiPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        alert(json.message || "Gagal mengupload bukti pembayaran.");
      }
    } catch {
      alert("Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setIsUploading(false);
    }
  };

  let cfg = result ? { ...STATUS_CONFIG[result.status] } : null;
  if (result && cfg) {
    if (result.status_label) cfg.label = result.status_label;
    if (
      (result.status === "menunggu_verifikasi" || result.status === "on_progress") &&
      result.status_label?.toLowerCase().includes("cetak")
    ) {
      cfg.icon = FileText;
      cfg.color = "text-primary";
      cfg.bg = "bg-primary/8";
      cfg.desc = "Sertifikat Badan Usaha Anda sedang dalam tahap pencetakan oleh tim KADIN Jawa Tengah.";
    }
  }

  const StatusIcon = cfg?.icon || Clock;

  const getStepKey = (res: Registration) => {
    if (res.status === "menunggu_verifikasi" || res.status === "on_progress") {
      return res.status_label?.toLowerCase().includes("cetak") ? "cetak" : "verifikasi";
    }
    return res.status;
  };

  const steps = [
    { key: "verifikasi", label: "Verifikasi", icon: Clock },
    { key: "menunggu_pembayaran", label: "Pembayaran", icon: CreditCard },
    { key: "cetak", label: "Proses Cetak", icon: FileText },
    { key: "terverifikasi", label: "Selesai", icon: BadgeCheck },
  ];

  const getStepStatus = (k: string) => {
    if (!result) return "inactive";
    const currentStepKey = getStepKey(result);
    const order = ["verifikasi", "menunggu_pembayaran", "cetak", "terverifikasi"];
    const ci = order.indexOf(currentStepKey);
    const si = order.indexOf(k);
    return si < ci ? "completed" : si === ci ? "active" : "inactive";
  };

  // Cek apakah sudah upload bukti (payment_status = menunggu_konfirmasi)
  const sudahUploadBukti = result?.payment_status === "menunggu_konfirmasi";
  const sudahLunas = result?.payment_status === "paid";

  return (
    <main className="min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-12 md:py-16">
        {/* Header */}
        <div className="mb-10">
          <div className="gold-line mb-5" />
          <h1 className="font-[var(--font-heading)] text-[1.75rem] md:text-[2.25rem] font-semibold text-foreground mb-1">
            Cek Status Pendaftaran
          </h1>
          <p className="text-foreground/40 text-[0.875rem]">
            Masukkan kode registrasi Anda
          </p>
        </div>

        {/* Search */}
        <div className="flex gap-3 mb-14">
          <input
            type="text"
            className="form-input flex-1 uppercase tracking-[0.15em] font-mono font-bold text-center text-base"
            placeholder="KADIN-XXXXXX"
            value={kode}
            onChange={(e) => setKode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button
            onClick={handleSearch}
            disabled={loading || !kode.trim()}
            className="btn-primary px-6 shrink-0"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
          </button>
        </div>

        {/* Not Found */}
        {notFound && (
          <div className="text-center py-12">
            <div className="mx-auto h-16 w-16 rounded-full bg-danger/8 flex items-center justify-center mb-5">
              <AlertCircle className="h-7 w-7 text-danger" />
            </div>
            <h3 className="text-lg font-bold mb-2">Kode Tidak Ditemukan</h3>
            <p className="text-[0.85rem] text-foreground/45 mb-8 max-w-sm mx-auto">
              Kode <span className="font-mono font-bold">{kode}</span> tidak terdaftar. Pastikan kode yang Anda masukkan benar.
            </p>
            <Link href="/daftar" className="btn-primary">
              Daftar SBU <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Result */}
        {result && cfg && (
          <div className="space-y-8">
            {/* Stepper */}
            <div className="flex items-center justify-center gap-0 mb-4">
              {steps.map((s, i) => {
                const st = getStepStatus(s.key);
                return (
                  <div key={s.key} className="flex items-center">
                    <div className="flex flex-col items-center">
                      <div className={`step-indicator ${st}`}>
                        {st === "completed" ? <CheckCircle2 className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                      </div>
                      <span className={`text-[0.6rem] font-bold mt-2 ${st !== "inactive" ? "text-primary" : "text-foreground/25"}`}>
                        {s.label}
                      </span>
                    </div>
                    {i < steps.length - 1 && (
                      <div className={`w-14 sm:w-24 h-px mx-2 mb-5 ${st === "completed" ? "bg-success" : "bg-foreground/8"}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Status badge */}
            <div className="text-center py-6">
              <div className={`inline-flex mx-auto h-14 w-14 rounded-full ${cfg.bg} items-center justify-center mb-4`}>
                <StatusIcon className={`h-6 w-6 ${cfg.color}`} />
              </div>
              <div className={`badge ${cfg.badge} mx-auto mb-3`}>{cfg.label}</div>
              <p className="text-[0.85rem] text-foreground/45 max-w-md mx-auto">{cfg.desc}</p>
            </div>

            {/* Info rows */}
            <div className="space-y-3 py-6 border-t border-b border-foreground/[0.04]">
              {[
                { l: "Kode Registrasi", v: result.kode, mono: true },
                { l: "Perusahaan", v: result.nama_perusahaan },
                { l: "Status", v: result.status_label },
                ...(result.nomor_ktab ? [{ l: "Nomor KTAB Kadin", v: result.nomor_ktab }] : []),
              ].map((row, i) => (
                <div key={i} className="flex justify-between items-center py-1">
                  <span className="text-[0.75rem] text-foreground/35 uppercase tracking-wider">{row.l}</span>
                  <span className={`text-[0.85rem] font-semibold ${row.mono ? "font-mono tracking-widest" : ""}`}>{row.v}</span>
                </div>
              ))}
            </div>

            {/* Menunggu verifikasi */}
            {(result.status === "menunggu_verifikasi" || result.status === "on_progress") &&
              !result.status_label?.toLowerCase().includes("cetak") && (
              <div className="bg-gold/[0.04] rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <MapPin className="h-5 w-5 text-gold-dark shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-[0.9rem] font-bold mb-2">Kumpulkan Berkas Fisik</h3>
                    <p className="text-[0.8125rem] text-foreground/45 leading-relaxed mb-4">
                      Selagi menunggu verifikasi, Anda <strong className="text-foreground/60">wajib datang</strong> ke
                      kantor KADIN Jateng untuk menyerahkan berkas fisik.
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="h-3.5 w-3.5 text-primary/40" />
                        <span className="text-[0.8rem] font-semibold text-foreground/70">KADIN Provinsi Jawa Tengah</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-3.5 w-3.5 text-foreground/25" />
                        <span className="text-[0.8rem] text-foreground/40">Jl. Papandayan Sel. No.7, Gajahmungkur, Semarang 50232</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-3.5 w-3.5 text-foreground/25" />
                        <span className="text-[0.8rem] text-foreground/40">Senin — Jumat, 08.00 — 16.00 WIB</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Phone className="h-3.5 w-3.5 text-foreground/25" />
                        <span className="text-[0.8rem] text-foreground/40">(024) 3561463</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Proses cetak */}
            {(result.status === "menunggu_verifikasi" || result.status === "on_progress") &&
              result.status_label?.toLowerCase().includes("cetak") && (
              <div className="bg-primary/[0.04] rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <FileText className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-[0.9rem] font-bold mb-2">Sertifikat Sedang Dicetak</h3>
                    <p className="text-[0.8125rem] text-foreground/45 leading-relaxed mb-4">
                      Berkas pendaftaran fisik Anda telah diterima. Saat ini{" "}
                      <strong className="text-foreground/60">Sertifikat Badan Usaha (SBU)</strong> Anda sedang dalam tahap pencetakan.
                    </p>
                    <div className="p-3 bg-white/50 rounded-xl border border-foreground/5">
                      <div className="flex items-center gap-3">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-[0.8rem] text-foreground/60">
                          Mohon menunggu pembaruan status untuk informasi selanjutnya.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===== PEMBAYARAN QRIS ===== */}
            {result.status === "menunggu_pembayaran" && (
              <div className="rounded-2xl border border-foreground/[0.06] overflow-hidden">
                {/* Header */}
                <div className="bg-primary/[0.03] px-6 py-4 border-b border-foreground/[0.05] flex items-center gap-3">
                  <QrCode className="h-5 w-5 text-primary shrink-0" />
                  <div className="flex-1">
                    <h3 className="text-[0.9rem] font-bold">Pembayaran via QRIS</h3>
                    <p className="text-[0.75rem] text-foreground/40">
                      Scan QR di bawah menggunakan aplikasi mobile banking atau e-wallet
                    </p>
                  </div>
                  {result.nominal_pembayaran && (
                    <div className="text-right shrink-0">
                      <p className="text-[0.7rem] text-foreground/35 uppercase tracking-wider mb-0.5">Total</p>
                      <p className="font-bold text-[1rem] text-primary">
                        Rp {parseInt(result.nominal_pembayaran?.toString() || "0").toLocaleString("id-ID")}
                      </p>
                    </div>
                  )}
                </div>

                <div className="px-6 py-6 space-y-6">
                  {/* Lunas badge */}
                  {sudahLunas && (
                    <div className="flex items-center gap-3 p-4 bg-success/[0.06] rounded-xl border border-success/20">
                      <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                      <div>
                        <p className="text-[0.875rem] font-bold text-success">Pembayaran Telah Dikonfirmasi</p>
                        <p className="text-[0.775rem] text-success/70">Sertifikat Anda sedang diproses.</p>
                      </div>
                    </div>
                  )}

                  {/* Bukti sudah dikirim */}
                  {!sudahLunas && sudahUploadBukti && (
                    <div className="flex items-center gap-3 p-4 bg-primary/[0.05] rounded-xl border border-primary/15">
                      <Clock className="h-5 w-5 text-primary shrink-0" />
                      <div>
                        <p className="text-[0.875rem] font-bold text-primary">Bukti Pembayaran Terkirim</p>
                        <p className="text-[0.775rem] text-foreground/50">
                          Menunggu konfirmasi dari admin KADIN Jawa Tengah.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Gambar QRIS */}
                  {!sudahLunas && (
                    <div className="flex flex-col items-center gap-3">
                      {qrisLoading ? (
                        <div className="flex flex-col items-center gap-3 py-8">
                          <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
                          <p className="text-[0.8rem] text-foreground/35">Memuat QRIS...</p>
                        </div>
                      ) : qrisUrl ? (
                        <>
                          <div className="p-3 bg-white rounded-2xl shadow-sm border border-foreground/[0.06] inline-block">
                            <img
                              src={qrisUrl}
                              alt="QRIS Pembayaran KADIN Jawa Tengah"
                              className="w-56 h-56 object-contain block"
                            />
                          </div>
                          <p className="text-[0.75rem] text-foreground/35 text-center">
                            Scan dengan GoPay, OVO, Dana, ShopeePay, atau mobile banking
                          </p>
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-3 py-8 text-center">
                          <div className="h-14 w-14 rounded-full bg-foreground/[0.04] flex items-center justify-center">
                            <QrCode className="h-6 w-6 text-foreground/20" />
                          </div>
                          <p className="text-[0.8rem] text-foreground/35 max-w-xs">
                            Gambar QRIS belum tersedia. Silakan hubungi KADIN Jawa Tengah di (024) 3561463.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Divider */}
                  {!sudahLunas && <div className="border-t border-foreground/[0.05]" />}

                  {/* Upload bukti */}
                  {!sudahLunas && (
                    <div>
                      <p className="text-[0.8rem] font-bold text-foreground/70 mb-3 flex items-center gap-2">
                        <Upload className="h-4 w-4" />
                        Upload Bukti Pembayaran
                      </p>

                      {uploadSuccess ? (
                        <div className="flex items-center gap-3 p-4 bg-success/[0.06] rounded-xl border border-success/20">
                          <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                          <div>
                            <p className="text-[0.875rem] font-bold text-success">Bukti Berhasil Dikirim!</p>
                            <p className="text-[0.775rem] text-success/70">
                              Admin akan mengkonfirmasi pembayaran Anda segera.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Drop area */}
                          <label
                            htmlFor="bukti-input"
                            className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-dashed border-foreground/[0.12] hover:border-primary/40 hover:bg-primary/[0.02] transition-all cursor-pointer"
                          >
                            {buktiPreview ? (
                              <div className="relative">
                                <img
                                  src={buktiPreview}
                                  alt="Preview"
                                  className="max-h-40 max-w-full rounded-lg object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setBuktiFile(null);
                                    setBuktiPreview(null);
                                    if (fileInputRef.current) fileInputRef.current.value = "";
                                  }}
                                  className="absolute -top-2 -right-2 h-6 w-6 bg-danger text-white rounded-full flex items-center justify-center"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : buktiFile ? (
                              <div className="flex items-center gap-3">
                                <FileText className="h-8 w-8 text-primary/50" />
                                <div>
                                  <p className="text-[0.825rem] font-semibold text-foreground/70">{buktiFile.name}</p>
                                  <p className="text-[0.75rem] text-foreground/35">
                                    {(buktiFile.size / 1024).toFixed(0)} KB
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="h-10 w-10 rounded-full bg-primary/[0.06] flex items-center justify-center">
                                  <ImageIcon className="h-5 w-5 text-primary/40" />
                                </div>
                                <div className="text-center">
                                  <p className="text-[0.825rem] font-semibold text-foreground/60">
                                    Pilih atau drag file di sini
                                  </p>
                                  <p className="text-[0.75rem] text-foreground/30 mt-0.5">
                                    JPG, PNG, atau PDF — maks 5MB
                                  </p>
                                </div>
                              </>
                            )}
                          </label>
                          <input
                            id="bukti-input"
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpg,image/jpeg,image/png,application/pdf"
                            className="hidden"
                            onChange={handleFilePick}
                          />

                          {buktiFile && (
                            <button
                              onClick={handleUploadBukti}
                              disabled={isUploading}
                              className="btn-primary w-full justify-center py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isUploading ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  Mengirim...
                                </>
                              ) : (
                                <>
                                  <Upload className="h-4 w-4" />
                                  Kirim Bukti Pembayaran
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Terverifikasi */}
            {result.status === "terverifikasi" && (
              <div className="bg-success/[0.03] rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <BadgeCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-[0.9rem] font-bold mb-2">Pengambilan Sertifikat</h3>
                    <div className="flex flex-col sm:flex-row gap-3 mb-4">
                      {result.sertifikat_docx_url && (
                        <a
                          href={result.sertifikat_docx_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary flex-1 justify-center py-3 flex items-center gap-2"
                        >
                          <FileText className="h-4 w-4" />
                          Download Word (.docx)
                        </a>
                      )}
                      {result.sertifikat_pdf_url && (
                        <a
                          href={result.sertifikat_pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary flex-1 justify-center py-3 flex items-center gap-2"
                          style={{ backgroundColor: "#16a34a" }}
                        >
                          <FileText className="h-4 w-4" />
                          Download PDF (.pdf)
                        </a>
                      )}
                    </div>
                    <p className="text-[0.8125rem] text-foreground/45 leading-relaxed mb-4">
                      Sertifikat telah diterbitkan. Silakan{" "}
                      <strong className="text-foreground/60">datang langsung</strong> untuk mengambil sertifikat Anda.
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="h-3.5 w-3.5 text-primary/40" />
                        <span className="text-[0.8rem] font-semibold text-foreground/70">KADIN Provinsi Jawa Tengah</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-3.5 w-3.5 text-foreground/25" />
                        <span className="text-[0.8rem] text-foreground/40">Jl. Papandayan Sel. No.7, Gajahmungkur, Semarang 50232</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-3.5 w-3.5 text-foreground/25" />
                        <span className="text-[0.8rem] text-foreground/40">Senin — Jumat, 08.00 — 16.00 WIB</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Phone className="h-3.5 w-3.5 text-foreground/25" />
                        <span className="text-[0.8rem] text-foreground/40">(024) 3561463</span>
                      </div>
                    </div>
                    <p className="text-[0.7rem] text-foreground/30 mt-4">
                      * Bawa KTP asli pimpinan dan bukti pembayaran.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!result && !notFound && !loading && (
          <div className="text-center py-16">
            <div className="mx-auto h-16 w-16 rounded-full bg-primary/[0.04] flex items-center justify-center mb-6">
              <Search className="h-7 w-7 text-primary/20" />
            </div>
            <p className="text-[0.85rem] text-foreground/30 max-w-xs mx-auto">
              Kode registrasi diberikan setelah menyelesaikan pendaftaran SBU.{" "}
              <Link href="/daftar" className="text-primary font-semibold hover:underline">
                Daftar di sini
              </Link>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CekStatusPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen">
          <div className="max-w-2xl mx-auto px-6 py-12 md:py-16">
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </div>
        </main>
      }
    >
      <CekStatusContent />
    </Suspense>
  );
}
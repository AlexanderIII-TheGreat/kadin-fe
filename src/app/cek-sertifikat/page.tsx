"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search,
  BadgeCheck,
  ArrowRight,
  MapPin,
  Phone,
  Calendar,
  Building2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface SertifikatData {
  nomor_sertifikat: string;
  nama_perusahaan: string;
  bentuk_usaha: string;
  jenis_usaha: string;
  nama_lengkap: string;
  status: string;
  status_label: string;
  sudah_dicetak: boolean;
  siap_diambil: boolean;
}

export default function CekSertifikatPage() {
  const [nomor, setNomor] = useState("");
  const [result, setResult] = useState<SertifikatData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!nomor.trim()) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
      const res = await fetch(`${apiUrl}/validate/cek-sertifikat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ nomor_sertifikat: nomor.trim().toUpperCase() }),
      });
      const json = await res.json();
      
      if (res.ok && json.success) {
        setResult(json.data);
      } else {
        setNotFound(true);
      }
    } catch (error) {
      console.error("Error fetching sertifikat:", error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-12 md:py-16">
        {/* Header */}
        <div className="mb-10">
          <div className="gold-line mb-5" />
          <h1 className="font-[var(--font-heading)] text-[1.75rem] md:text-[2.25rem] font-semibold text-foreground mb-1">
            Validasi Keaslian Sertifikat
          </h1>
          <p className="text-foreground/40 text-[0.875rem]">
            Masukkan nomor sertifikat untuk memvalidasi keaslian (maksimal 10 digit)
          </p>
        </div>

        {/* Search */}
        <div className="flex gap-3 mb-14">
          <input
            type="text"
            className="form-input flex-1 uppercase tracking-[0.15em] font-mono font-bold text-center text-base"
            placeholder="CERT001"
            maxLength={10}
            value={nomor}
            onChange={(e) => setNomor(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button
            onClick={handleSearch}
            disabled={loading || !nomor.trim()}
            className="btn-primary px-6 shrink-0"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
          </button>
        </div>

        {/* Not Found */}
        {notFound && (
          <div className="text-center py-12">
            <div className="mx-auto h-16 w-16 rounded-full bg-danger/8 flex items-center justify-center mb-5">
              <XCircle className="h-7 w-7 text-danger" />
            </div>
            <h3 className="text-lg font-bold mb-2">Sertifikat Tidak Valid</h3>
            <p className="text-[0.85rem] text-foreground/45 mb-8 max-w-sm mx-auto">
              Nomor sertifikat <span className="font-mono font-bold">{nomor}</span> tidak terdaftar dalam sistem kami. Sertifikat ini kemungkinan palsu atau nomor yang Anda masukkan salah.
            </p>
            <Link href="/cek-status" className="btn-primary">
              Cek Status Pendaftaran <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="space-y-8">
            {/* Status */}
            <div className="text-center py-6">
              <div className="inline-flex mx-auto h-14 w-14 rounded-full bg-success/8 items-center justify-center mb-4">
                <CheckCircle2 className="h-6 w-6 text-success" />
              </div>
              <div className="badge badge-verified mx-auto mb-3">
                Sertifikat Asli & Terverifikasi
              </div>
              <p className="text-[0.85rem] text-foreground/45 max-w-md mx-auto">
                Sertifikat ini terdaftar resmi dan telah diterbitkan oleh KADIN Jawa Tengah.
              </p>
            </div>

            {/* Info */}
            <div className="space-y-3 py-6 border-t border-b border-foreground/[0.04]">
              {[
                { l: "Nomor Sertifikat", v: result.nomor_sertifikat, mono: true },
                { l: "Nama Perusahaan", v: result.nama_perusahaan },
                { l: "Bentuk Usaha", v: result.bentuk_usaha },
                { l: "Jenis Usaha", v: result.jenis_usaha },
                { l: "Nama Pimpinan", v: result.nama_lengkap },
                { l: "Status", v: result.status_label },
              ].map((row, i) => (
                <div key={i} className="flex justify-between items-center py-1">
                  <span className="text-[0.75rem] text-foreground/35 uppercase tracking-wider">{row.l}</span>
                  <span className={`text-[0.85rem] font-semibold ${row.mono ? "font-mono tracking-widest" : ""}`}>{row.v}</span>
                </div>
              ))}
            </div>

            {/* Info Kontak */}
            <div className="bg-success/[0.03] rounded-2xl p-6">
              <div className="flex items-start gap-4">
                <BadgeCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-[0.9rem] font-bold mb-2">Informasi Kontak</h3>
                  <p className="text-[0.8125rem] text-foreground/45 leading-relaxed mb-4">
                    Untuk informasi lebih lanjut mengenai sertifikat ini, silakan hubungi kantor KADIN Jawa Tengah.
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
          </div>
        )}

        {/* Empty state */}
        {!result && !notFound && !loading && (
          <div className="text-center py-16">
            <div className="mx-auto h-16 w-16 rounded-full bg-primary/[0.04] flex items-center justify-center mb-6">
              <BadgeCheck className="h-7 w-7 text-primary/20" />
            </div>
            <p className="text-[0.85rem] text-foreground/30 max-w-xs mx-auto">
              Masukkan nomor sertifikat untuk memvalidasi keasliannya.{" "}
              <Link href="/cek-status" className="text-primary font-semibold hover:underline">
                Cek status pendaftaran
              </Link>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

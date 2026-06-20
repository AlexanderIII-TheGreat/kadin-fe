"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  User, Building2, Upload, ChevronRight, ChevronLeft, Check,
  Eye, EyeOff, AlertCircle, Copy, CheckCircle2, FileText,
  PartyPopper, MapPin, Loader2, ClipboardList
} from "lucide-react";

interface KBLIItem {
  id: number;
  kode: string;
  nama: string;
  level: number;
  parent_id: number | null;
  children_count?: number;
}

interface FileItem {
  key: string;
  label: string;
  multiple?: boolean;
}

interface FileGroup {
  title: string;
  icon: any;
  files: FileItem[];
}

interface FormData {
  namaLengkap: string; email: string; telepon: string;
  password: string; confirmPassword: string; bentukUsaha: string;
  namaPerusahaan: string; npwp: string; nib: string; nomorKtab: string;
  jenisUsaha: string; jumlahKaryawan: string;
  kbli_id: string; // KBLI yang sedang dipilih di cascade
  kbliList: { id: string; kode: string; nama: string }[]; // Daftar KBLI yang sudah ditambahkan
  // Step 1 tambahan
  npwpDirektur: string;
  // Step 2 tambahan
  alamat: string; kabupatenKota: string; pmdn: string;
  // Step 3 - Legalitas
  aktaNotaris: string; aktaNomor: string; aktaTanggal: string;
  aktaPerubahanNotaris: string; aktaPerubahanNomor: string; aktaPerubahanTanggal: string;
  modalStatuta: string; modalDasar: string; modalDitempatkan: string;
  modalNonEkuitas: string; kemampuanKeuangan: string; suratDukunganBank: string;
  nilaiProyek: string; omsetTahunan: string;
  pnNomorTanggal: string; kehakimanNomorTanggal: string;
  beritaNegaraNomor: string; beritaNegaraTanggal: string;
  pmdnNomorIjin: string; pmdnTanggalIjin: string;
  supNomorIjin: string; supTanggalIjin: string;
  siksNomorIjin: string; siksTanggalIjin: string;
  files: Record<string, File | null>;
  multiFiles: Record<string, File[]>;
}

const init: FormData = {
  namaLengkap:"",email:"",telepon:"",password:"",confirmPassword:"",
  bentukUsaha:"",namaPerusahaan:"",npwp:"",nib:"",nomorKtab:"",jenisUsaha:"",jumlahKaryawan:"",
  kbli_id:"",
  kbliList:[],
  npwpDirektur:"",
  alamat:"",kabupatenKota:"",pmdn:"",
  aktaNotaris:"",aktaNomor:"",aktaTanggal:"",
  aktaPerubahanNotaris:"",aktaPerubahanNomor:"",aktaPerubahanTanggal:"",
  modalStatuta:"",modalDasar:"",modalDitempatkan:"",
  modalNonEkuitas:"",kemampuanKeuangan:"",suratDukunganBank:"",
  nilaiProyek:"",omsetTahunan:"",
  pnNomorTanggal:"",kehakimanNomorTanggal:"",
  beritaNegaraNomor:"",beritaNegaraTanggal:"",
  pmdnNomorIjin:"",pmdnTanggalIjin:"",
  supNomorIjin:"",supTanggalIjin:"",
  siksNomorIjin:"",siksTanggalIjin:"",
  files:{},
  multiFiles:{},
};

const FILE_GROUPS: FileGroup[] = [
  {
    title: "Dokumen Perusahaan",
    icon: Building2,
    files: [
      {key:"akte",label:"Akte Pendirian & Perubahan Terakhir"},
      {key:"nib_oss",label:"NIB OSS"},
      {key:"domisili",label:"Keterangan Domisili Perusahaan"},
      {key:"izin_sektoral",label:"Surat Izin Khusus Sektoral"},
    ]
  },
  {
    title: "Dokumen Pimpinan",
    icon: User,
    files: [
      {key:"ktp_pimpinan",label:"KTP Pimpinan / Pengurus"},
      {key:"pas_photo",label:"Pas Photo Pimpinan 3x4 (2 lbr)"},
      {key:"keanggotaan_kadin",label:"Tanda Keanggotaan KADIN Jateng"},
    ]
  },
  {
    title: "Dokumen Pajak",
    icon: FileText,
    files: [
      {key:"npwp_badan",label:"NPWP Badan / Perusahaan"},
      {key:"npwp_direktur",label:"NPWP Direktur Utama"},
      {key:"sppt_pph",label:"SPPT-PPh Badan (tahun terakhir)"},
    ]
  },
  {
    title: "Dokumen Pendukung",
    icon: Upload,
    files: [
      {key:"ijazah_tenaga_ahli",label:"Ijazah & KTP Tenaga Ahli", multiple: true},
      {key:"kontrak_spk",label:"Kontrak/SPK (5-8 tahun terakhir)", multiple: true},
    ]
  }
];

const FILES: FileItem[] = FILE_GROUPS.flatMap(g => g.files);

const BENTUK = ["PT (Perseroan Terbatas)","CV (Commanditaire Vennootschap)","UD (Usaha Dagang)","Firma","Koperasi","Perusahaan Perorangan"];
const JENIS = ["Jasa Konstruksi","Jasa Konsultansi Konstruksi","Pekerjaan Konstruksi Terintegrasi","Jasa Perencanaan","Jasa Pengawasan","Lainnya"];

function genCode() {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)];
  return `KADIN-${s}`;
}

function pwCheck(pw: string) {
  return { len: pw.length >= 8, up: /[A-Z]/.test(pw), lo: /[a-z]/.test(pw), num: /[0-9]/.test(pw), sym: /[^A-Za-z0-9]/.test(pw) };
}
function pwOk(pw: string) { const v = pwCheck(pw); return v.len && v.up && v.lo && v.num && v.sym; }

export default function DaftarPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(init);
  const [showPw, setShowPw] = useState(false);
  const [showCf, setShowCf] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jenisUsahaOptions, setJenisUsahaOptions] = useState<string[]>(JENIS);
  const [expandedGroup, setExpandedGroup] = useState<number>(0);
  
  // KBLI cascade states
  const [kbliKategori, setKbliKategori] = useState<KBLIItem[]>([]);
  const [kbliBidang, setKbliBidang] = useState<KBLIItem[]>([]);
  const [kbliSubBidang, setKbliSubBidang] = useState<KBLIItem[]>([]);
  const [kbliCabang, setKbliCabang] = useState<KBLIItem[]>([]);
  const [selectedKategori, setSelectedKategori] = useState("");
  const [selectedBidang, setSelectedBidang] = useState("");
  const [selectedSubBidang, setSelectedSubBidang] = useState("");
  const [loadingKBLI, setLoadingKBLI] = useState(false);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
    
    // Load jenis usaha
    fetch(`${apiUrl}/jenis-usaha`, {
      headers: {
        "Accept": "application/json"
      }
    })
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        if (data && data.success && data.data) {
          setJenisUsahaOptions(data.data.map((item: any) => item.nama));
        }
      })
      .catch(err => console.error("Gagal load jenis usaha:", err));
    
    // Load KBLI kategori (level 1)
    fetch(`${apiUrl}/kbli?level=1`, {
      headers: {
        "Accept": "application/json"
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data && data.success && data.data) {
          setKbliKategori(data.data);
        }
      })
      .catch(err => console.error("Gagal load KBLI kategori:", err));
  }, []);

  // Load KBLI Bidang when Kategori selected
  useEffect(() => {
    if (!selectedKategori) {
      setKbliBidang([]);
      setKbliSubBidang([]);
      setKbliCabang([]);
      setSelectedBidang("");
      setSelectedSubBidang("");
      setForm(p => ({ ...p, kbli_id: "" }));
      return;
    }
    
    setLoadingKBLI(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
    fetch(`${apiUrl}/kbli?parent_id=${selectedKategori}`, {
      headers: { "Accept": "application/json" }
    })
      .then(res => res.json())
      .then(data => {
        if (data && data.success && data.data) {
          setKbliBidang(data.data);
        }
      })
      .catch(err => console.error("Gagal load KBLI bidang:", err))
      .finally(() => setLoadingKBLI(false));
  }, [selectedKategori]);

  // Load KBLI Sub Bidang when Bidang selected
  useEffect(() => {
    if (!selectedBidang) {
      setKbliSubBidang([]);
      setKbliCabang([]);
      setSelectedSubBidang("");
      setForm(p => ({ ...p, kbli_id: "" }));
      return;
    }
    
    setLoadingKBLI(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
    fetch(`${apiUrl}/kbli?parent_id=${selectedBidang}`, {
      headers: { "Accept": "application/json" }
    })
      .then(res => res.json())
      .then(data => {
        if (data && data.success && data.data) {
          setKbliSubBidang(data.data);
          // If no children, this is the final selection
          if (data.data.length === 0) {
            setForm(p => ({ ...p, kbli_id: selectedBidang }));
          }
        }
      })
      .catch(err => console.error("Gagal load KBLI sub bidang:", err))
      .finally(() => setLoadingKBLI(false));
  }, [selectedBidang]);

  // Load KBLI Cabang when Sub Bidang selected
  useEffect(() => {
    if (!selectedSubBidang) {
      setKbliCabang([]);
      setForm(p => ({ ...p, kbli_id: "" }));
      return;
    }
    
    setLoadingKBLI(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
    fetch(`${apiUrl}/kbli?parent_id=${selectedSubBidang}`, {
      headers: { "Accept": "application/json" }
    })
      .then(res => res.json())
      .then(data => {
        if (data && data.success && data.data) {
          setKbliCabang(data.data);
          // If no children, this is the final selection
          if (data.data.length === 0) {
            setForm(p => ({ ...p, kbli_id: selectedSubBidang }));
          }
        }
      })
      .catch(err => console.error("Gagal load KBLI cabang:", err))
      .finally(() => setLoadingKBLI(false));
  }, [selectedSubBidang]);

  const set = useCallback((f: keyof FormData, v: string) => {
    setForm(p => ({ ...p, [f]: v }));
    setErrs(p => { const c = { ...p }; delete c[f]; return c; });
  }, []);

  const setFile = useCallback((k: string, f: File | null) => {
    setForm(p => ({ ...p, files: { ...p.files, [k]: f } }));
    setErrs(p => { const c = { ...p }; delete c[k]; return c; });
  }, []);

  const addMultiFile = useCallback((k: string, files: FileList | null) => {
    if (!files) return;
    setForm(p => {
      const existing = p.multiFiles[k] || [];
      const newFiles = Array.from(files);
      return { ...p, multiFiles: { ...p.multiFiles, [k]: [...existing, ...newFiles] } };
    });
    setErrs(p => { const c = { ...p }; delete c[k]; return c; });
  }, []);

  const removeMultiFile = useCallback((k: string, index: number) => {
    setForm(p => {
      const existing = p.multiFiles[k] || [];
      const updated = existing.filter((_, i) => i !== index);
      return { ...p, multiFiles: { ...p.multiFiles, [k]: updated } };
    });
  }, []);

  const next = () => { 
    if (step < 4) {
      setErrs({});
      setStep(step + 1);
    }
  };

  const submit = async () => {
    // Validate all steps before submit
    const errors: Record<string, string> = {};
    
    // Step 1 validation
    if (!form.namaLengkap.trim()) errors.namaLengkap = "Wajib diisi";
    if (!form.email.trim()) errors.email = "Wajib diisi";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = "Format email tidak valid";
    if (!form.telepon.trim()) errors.telepon = "Wajib diisi";
    if (!form.password) errors.password = "Wajib diisi";
    else if (!pwOk(form.password)) errors.password = "Belum memenuhi ketentuan";
    if (form.password !== form.confirmPassword) errors.confirmPassword = "Tidak cocok";
    
    // Step 2 validation
    if (!form.bentukUsaha) errors.bentukUsaha = "Wajib dipilih";
    if (!form.namaPerusahaan.trim()) errors.namaPerusahaan = "Wajib diisi";
    if (form.npwp.trim() && !/^\d{15,16}$/.test(form.npwp.replace(/\D/g, ""))) errors.npwp = "NPWP harus 15-16 digit angka";
    if (form.nib.trim() && !/^\d{13}$/.test(form.nib.replace(/\D/g, ""))) errors.nib = "NIB harus 13 digit angka";
    if (!form.jenisUsaha) errors.jenisUsaha = "Wajib dipilih";
    if (form.kbliList.length === 0) errors.kbli_id = "Wajib pilih minimal 1 bidang KBLI";
    if (!form.jumlahKaryawan.trim()) errors.jumlahKaryawan = "Wajib diisi";
    
    // Step 4 validation (Upload)
    FILES.forEach(f => { 
      if (f.multiple) {
        if (!form.multiFiles[f.key] || form.multiFiles[f.key].length === 0) {
          errors[f.key] = "Wajib diupload minimal 1 file";
        }
      } else {
        if (!form.files[f.key]) errors[f.key] = "Wajib diupload";
      }
    });
    
    if (Object.keys(errors).length > 0) {
      setErrs(errors);

      // Step 1
      if (
        errors.namaLengkap ||
        errors.email ||
        errors.telepon ||
        errors.password ||
        errors.confirmPassword
      ) {
        setStep(1);
      }

      // Step 2
      else if (
        errors.bentukUsaha ||
        errors.namaPerusahaan ||
        errors.npwp ||
        errors.nib ||
        errors.jenisUsaha ||
        errors.kbli_id ||
        errors.jumlahKaryawan
      ) {
        setStep(2);
      }

      // Step 3
      else if (
        errors.aktaNotaris ||
        errors.aktaNomor
      ) {
        setStep(3);
      }

      // Step 4
      else {
        setStep(4);
      }

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });

      const labelMap: Record<string, string> = {
        namaLengkap: "Nama Lengkap",
        email: "Email",
        telepon: "Nomor Telepon",
        password: "Kata Sandi",
        confirmPassword: "Konfirmasi Kata Sandi",
        bentukUsaha: "Bentuk Usaha",
        namaPerusahaan: "Nama Perusahaan",
        npwp: "NPWP",
        nib: "NIB",
        jenisUsaha: "Jenis Usaha",
        kbli_id: "KBLI",
        jumlahKaryawan: "Jumlah Karyawan",
      };

      FILES.forEach(f => {
        labelMap[f.key] = f.label;
      });

      const errorMessages = Object.entries(errors)
        .map(([key, msg]) => `- ${labelMap[key] || key}: ${msg}`)
        .join("\n");

      alert("Masih ada data atau dokumen yang belum lengkap atau tidak valid:\n\n" + errorMessages);

      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const fd = new FormData();
      
      // Data wajib
      fd.append("bentuk_usaha", form.bentukUsaha);
      fd.append("jenis_usaha", form.jenisUsaha);
      fd.append("nama_perusahaan", form.namaPerusahaan);
      fd.append("nama_lengkap", form.namaLengkap);
      fd.append("email", form.email);
      fd.append("telepon", form.telepon);
      fd.append("password", form.password);
      fd.append("jumlah_karyawan", form.jumlahKaryawan);
      
      // KBLI list - kirim sebagai kompetensis JSON
      if (form.kbliList.length > 0) {
        fd.append("kbli_id", form.kbliList[0].id); // primary
        fd.append("kompetensis", JSON.stringify(form.kbliList.map(k => ({ kbli_id: k.id }))));
      }
      // Data opsional
      if (form.npwp.trim()) fd.append("npwp", form.npwp);
      if (form.nib.trim()) fd.append("nib", form.nib);
      if (form.nomorKtab.trim()) fd.append("nomor_ktab", form.nomorKtab);
      if (form.npwpDirektur.trim()) fd.append("npwp_direktur", form.npwpDirektur);
      if (form.alamat.trim()) fd.append("alamat", form.alamat);
      if (form.kabupatenKota.trim()) fd.append("kabupaten_kota", form.kabupatenKota);
      if (form.pmdn) fd.append("pmdn", form.pmdn);
      if (form.aktaNotaris.trim()) fd.append("akta_notaris", form.aktaNotaris);
      if (form.aktaNomor.trim()) fd.append("akta_nomor", form.aktaNomor);
      if (form.aktaTanggal.trim()) fd.append("akta_tanggal", form.aktaTanggal);
      if (form.aktaPerubahanNotaris.trim()) fd.append("akta_perubahan_notaris", form.aktaPerubahanNotaris);
      if (form.aktaPerubahanNomor.trim()) fd.append("akta_perubahan_nomor", form.aktaPerubahanNomor);
      if (form.aktaPerubahanTanggal.trim()) fd.append("akta_perubahan_tanggal", form.aktaPerubahanTanggal);
      if (form.modalStatuta.trim()) fd.append("modal_statuta", form.modalStatuta);
      if (form.modalDasar.trim()) fd.append("modal_dasar", form.modalDasar);
      if (form.modalDitempatkan.trim()) fd.append("modal_ditempatkan", form.modalDitempatkan);
      if (form.modalNonEkuitas.trim()) fd.append("modal_non_ekuitas", form.modalNonEkuitas);
      if (form.kemampuanKeuangan.trim()) fd.append("kemampuan_keuangan", form.kemampuanKeuangan);
      if (form.suratDukunganBank.trim()) fd.append("surat_dukungan_bank", form.suratDukunganBank);
      if (form.nilaiProyek.trim()) fd.append("nilai_proyek", form.nilaiProyek);
      if (form.omsetTahunan.trim()) fd.append("omset_tahunan", form.omsetTahunan);
      if (form.pnNomorTanggal.trim()) fd.append("pn_nomor_tanggal", form.pnNomorTanggal);
      if (form.kehakimanNomorTanggal.trim()) fd.append("kehakiman_nomor_tanggal", form.kehakimanNomorTanggal);
      if (form.beritaNegaraNomor.trim()) fd.append("berita_negara_nomor", form.beritaNegaraNomor);
      if (form.beritaNegaraTanggal.trim()) fd.append("berita_negara_tanggal", form.beritaNegaraTanggal);
      if (form.pmdnNomorIjin.trim()) fd.append("pmdn_nomor_ijin", form.pmdnNomorIjin);
      if (form.pmdnTanggalIjin.trim()) fd.append("pmdn_tanggal_ijin", form.pmdnTanggalIjin);
      if (form.supNomorIjin.trim()) fd.append("sup_nomor_ijin", form.supNomorIjin);
      if (form.supTanggalIjin.trim()) fd.append("sup_tanggal_ijin", form.supTanggalIjin);
      if (form.siksNomorIjin.trim()) fd.append("siks_nomor_ijin", form.siksNomorIjin);
      if (form.siksTanggalIjin.trim()) fd.append("siks_tanggal_ijin", form.siksTanggalIjin);
      
      // Files
      let fileIndex = 0;
      FILES.forEach((f) => {
        if (f.multiple) {
          const files = form.multiFiles[f.key] || [];
          files.forEach((file) => {
            fd.append('files[]', file);
            fd.append('file_labels[]', f.label);
            fileIndex++;
          });
        } else {
          if (form.files[f.key]) {
            fd.append('files[]', form.files[f.key]!);
            fd.append('file_labels[]', f.label);
            fileIndex++;
          }
        }
      });

      // Debug log
      console.log('Form data being sent:');
      console.log('bentuk_usaha:', form.bentukUsaha);
      console.log('kbli_id:', form.kbli_id);
      console.log('jenis_usaha:', form.jenisUsaha);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
      const res = await fetch(`${apiUrl}/pendaftar`, {
        method: "POST",
        body: fd,
        headers: {
          "Accept": "application/json"
        }
      });
      
      const data = await res.json();
      
      console.log('API Response:', data);
      
      if (res.ok && data.success) {
        setCode(data.data.kode || genCode());
      } else {
        // Handle validation errors from API
        if (data.errors) {
          console.error("Validation errors from API:", data.errors);
          
          // Map API errors to form errors
          const apiErrors: Record<string, string> = {};
          Object.keys(data.errors).forEach(key => {
            const errorMessages = data.errors[key];
            apiErrors[key] = Array.isArray(errorMessages) ? errorMessages[0] : errorMessages;
          });
          setErrs(apiErrors);
          
          // Show alert with main message
          alert(data.message || "Gagal melakukan pendaftaran. Periksa kembali form Anda.");
        } else {
          alert(data.message || "Gagal melakukan pendaftaran. Periksa kembali form Anda.");
        }
      }
    } catch (e) {
      console.error("Submit error:", e);
      alert("Terjadi kesalahan koneksi ke server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyCode = () => { if (code) { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } };
  const pw = pwCheck(form.password);
  const ec = (f: string) => errs[f] ? "border-danger!" : "";

  if (code) {
    return (
      <main className="min-h-screen">
        <div className="max-w-lg mx-auto px-6 py-20 text-center">
          <div className="mx-auto h-20 w-20 rounded-full bg-success/10 flex items-center justify-center mb-7">
            <PartyPopper className="h-9 w-9 text-success" />
          </div>
          <h1 className="font-[var(--font-heading)] text-[1.75rem] font-semibold text-foreground mb-2">Pendaftaran Berhasil!</h1>
          <p className="text-foreground/45 text-[0.875rem] mb-10 font-light">Simpan kode registrasi untuk mengecek status pendaftaran SBU Anda.</p>

          <div className="bg-primary rounded-2xl p-8 mb-8">
            <div className="text-[0.65rem] font-semibold text-white/35 uppercase tracking-[0.2em] mb-3">Kode Registrasi</div>
            <div className="text-3xl font-bold text-white tracking-[0.15em] font-mono mb-5">{code}</div>
            <button onClick={copyCode} className="inline-flex items-center gap-2 text-[0.8125rem] font-medium text-white/50 hover:text-white transition-colors">
              {copied ? <CheckCircle2 className="h-4 w-4 text-gold" /> : <Copy className="h-4 w-4" />}
              {copied ? "Tersalin!" : "Salin Kode"}
            </button>
          </div>

          <div className="text-left bg-gold/[0.06] rounded-2xl p-6 mb-10">
            <div className="flex items-start gap-3.5">
              <MapPin className="h-5 w-5 text-gold-dark shrink-0 mt-0.5" />
              <div>
                <p className="text-[0.8125rem] font-semibold text-foreground mb-1">Langkah Selanjutnya</p>
                <p className="text-[0.8125rem] text-foreground/50 leading-relaxed font-light">
                  Anda <strong className="font-semibold text-foreground/70">wajib datang langsung</strong> ke kantor KADIN Jateng untuk mengumpulkan berkas fisik.
                </p>
                <p className="text-[0.75rem] text-foreground/40 font-light mt-3">📍 Jl. Papandayan Sel. No.7, Gajahmungkur, Semarang</p>
                <p className="text-[0.75rem] text-foreground/40 font-light mt-1">🕐 Senin — Jumat, 08.00 — 16.00 WIB</p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Link href="/cek-status" className="btn-primary flex-1 py-3.5">Cek Status</Link>
            <Link href="/" className="btn-secondary flex-1 py-3.5">Beranda</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <div className="max-w-4xl mx-auto px-6 lg:px-10 py-12 md:py-16">
        <div className="mb-10">
          <div className="gold-line mb-5" />
          <h1 className="font-[var(--font-heading)] text-[1.75rem] md:text-[2.25rem] font-semibold text-foreground mb-1">Pendaftaran SBU</h1>
          <p className="text-foreground/40 text-[0.875rem] font-light">Langkah {step} dari 4</p>
        </div>

        {/* Steps */}
        <div className="flex items-center justify-between mb-12 max-w-xl mx-auto">
          {[{n:1,l:"Data Pimpinan",ic:User},{n:2,l:"Data Perusahaan",ic:Building2},{n:3,l:"Data Legalitas",ic:ClipboardList},{n:4,l:"Upload Berkas",ic:Upload}].map((s,i) => (
            <div key={s.n} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-2 flex-shrink-0">
                <div className={`step-indicator ${step > s.n ? "completed" : step === s.n ? "active" : "inactive"}`}>
                  {step > s.n ? <Check className="h-4 w-4" /> : <s.ic className="h-4 w-4" />}
                </div>
                <span className={`text-[0.7rem] font-medium whitespace-nowrap ${step >= s.n ? "text-primary" : "text-foreground/25"}`}>{s.l}</span>
              </div>
              {i < 3 && <div className={`flex-1 h-px mx-4 mb-6 ${step > s.n ? "bg-success" : "bg-foreground/8"}`} />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div className="mb-2"><h2 className="text-lg mb-1 font-semibold">Data Pimpinan</h2><p className="text-[0.8125rem] text-foreground/40 font-light mb-4">Informasi pimpinan perusahaan</p></div>
            <div><label className="form-label">Nama Lengkap <span className="required">*</span></label><input type="text" className={`form-input ${ec("namaLengkap")}`} placeholder="Nama lengkap pimpinan" value={form.namaLengkap} onChange={e => set("namaLengkap",e.target.value)} />{errs.namaLengkap && <p className="text-xs text-danger mt-1.5 font-medium">{errs.namaLengkap}</p>}</div>
            <div><label className="form-label">Email <span className="required">*</span></label><input type="email" className={`form-input ${ec("email")}`} placeholder="email@perusahaan.com" value={form.email} onChange={e => set("email",e.target.value)} />{errs.email && <p className="text-xs text-danger mt-1.5 font-medium">{errs.email}</p>}</div>
            <div><label className="form-label">Nomor Telepon <span className="required">*</span></label><input type="tel" className={`form-input ${ec("telepon")}`} placeholder="08xxxxxxxxxx" value={form.telepon} onChange={e => set("telepon",e.target.value)} />{errs.telepon && <p className="text-xs text-danger mt-1.5 font-medium">{errs.telepon}</p>}</div>
            <div>
              <label className="form-label">Kata Sandi <span className="required">*</span></label>
              <div className="relative">
                <input type={showPw?"text":"password"} className={`form-input pr-12 ${ec("password")}`} placeholder="Buat kata sandi" value={form.password} onChange={e => set("password",e.target.value)} />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/30 hover:text-foreground transition-colors">{showPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}</button>
              </div>
              {form.password && (
                <div className="mt-3 grid grid-cols-2 gap-y-1.5 gap-x-4">
                  {[{ok:pw.len,t:"Min. 8 karakter"},{ok:pw.up,t:"Huruf besar"},{ok:pw.lo,t:"Huruf kecil"},{ok:pw.num,t:"Angka"},{ok:pw.sym,t:"Simbol"}].map((r,i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className={`h-3.5 w-3.5 rounded-full flex items-center justify-center ${r.ok?"bg-success":"bg-foreground/8"}`}>{r.ok && <Check className="h-2 w-2 text-white" />}</div>
                      <span className={`text-[0.7rem] ${r.ok?"text-success font-medium":"text-foreground/30"}`}>{r.t}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="form-label">Konfirmasi Kata Sandi <span className="required">*</span></label>
              <div className="relative">
                <input type={showCf?"text":"password"} className={`form-input pr-12 ${ec("confirmPassword")}`} placeholder="Ulangi kata sandi" value={form.confirmPassword} onChange={e => set("confirmPassword",e.target.value)} />
                <button type="button" onClick={() => setShowCf(!showCf)} className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground/30 hover:text-foreground transition-colors">{showCf ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}</button>
              </div>
              {errs.confirmPassword && <p className="text-xs text-danger mt-1.5 font-medium">{errs.confirmPassword}</p>}
            </div>
            <div><label className="form-label">NPWP Direktur Utama <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><input type="text" inputMode="numeric" maxLength={16} className="form-input" placeholder="15-16 digit angka" value={form.npwpDirektur} onChange={e => set("npwpDirektur", e.target.value.replace(/\D/g,"").slice(0,16))} /></div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="mb-2"><h2 className="text-lg font-semibold mb-1">Data Perusahaan</h2><p className="text-[0.8125rem] text-foreground/40 font-light mb-4">Informasi detail perusahaan</p></div>
            <div><label className="form-label">Bentuk Usaha <span className="required">*</span></label><select className={`form-select ${ec("bentukUsaha")}`} value={form.bentukUsaha} onChange={e => set("bentukUsaha",e.target.value)}><option value="">Pilih bentuk usaha</option>{BENTUK.map(b => <option key={b} value={b}>{b}</option>)}</select>{errs.bentukUsaha && <p className="text-xs text-danger mt-1.5 font-medium">{errs.bentukUsaha}</p>}</div>
            <div><label className="form-label">Nama Perusahaan <span className="required">*</span></label><input type="text" className={`form-input ${ec("namaPerusahaan")}`} placeholder="PT / CV / UD Nama Perusahaan" value={form.namaPerusahaan} onChange={e => set("namaPerusahaan",e.target.value)} />{errs.namaPerusahaan && <p className="text-xs text-danger mt-1.5 font-medium">{errs.namaPerusahaan}</p>}</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div><label className="form-label">NPWP <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><input type="text" inputMode="numeric" maxLength={16} className={`form-input ${ec("npwp")}`} placeholder="15-16 digit angka" value={form.npwp} onChange={e => set("npwp",e.target.value.replace(/\D/g,"").slice(0,16))} />{errs.npwp && <p className="text-xs text-danger mt-1.5 font-medium">{errs.npwp}</p>}</div>
              <div><label className="form-label">NIB <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><input type="text" inputMode="numeric" maxLength={13} className={`form-input ${ec("nib")}`} placeholder="13 digit angka" value={form.nib} onChange={e => set("nib",e.target.value.replace(/\D/g,"").slice(0,13))} />{errs.nib && <p className="text-xs text-danger mt-1.5 font-medium">{errs.nib}</p>}</div>
              <div><label className="form-label">Nomor KTAB KADIN <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><input type="text" className="form-input" placeholder="Masukkan nomor KTAB" value={form.nomorKtab} onChange={e => set("nomorKtab",e.target.value)} /></div>
            </div>
            <div><label className="form-label">Jenis Usaha <span className="required">*</span></label><select className={`form-select ${ec("jenisUsaha")}`} value={form.jenisUsaha} onChange={e => set("jenisUsaha",e.target.value)}><option value="">Pilih jenis usaha</option>{jenisUsahaOptions.map(j => <option key={j} value={j}>{j}</option>)}</select>{errs.jenisUsaha && <p className="text-xs text-danger mt-1.5 font-medium">{errs.jenisUsaha}</p>}</div>
            
            {/* KBLI Cascade Dropdown */}
            <div className="space-y-4 bg-foreground/[0.02] rounded-xl p-5 border border-foreground/[0.04]">
              <div className="flex items-center gap-2 mb-1">
                <label className="form-label mb-0">Klasifikasi Baku Lapangan Usaha Indonesia (KBLI) <span className="required">*</span></label>
                {loadingKBLI && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
              </div>
              <p className="text-[0.75rem] text-foreground/40 font-light -mt-2">Pilih kategori secara bertahap hingga menemukan klasifikasi usaha yang sesuai</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Kategori */}
                <div>
                  <label className="text-[0.75rem] font-medium text-foreground/60 mb-1.5 block">1. Kategori</label>
                  <select 
                    className={`form-select ${ec("kbli_id")}`}
                    value={selectedKategori} 
                    onChange={e => {
                      setSelectedKategori(e.target.value);
                      setSelectedBidang("");
                      setSelectedSubBidang("");
                      setErrs(p => { const c = { ...p }; delete c.kbli_id; return c; });
                    }}
                  >
                    <option value="">Pilih kategori</option>
                    {kbliKategori.map(k => (
                      <option key={k.id} value={k.id}>
                        {k.kode} - {k.nama}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Bidang */}
                {selectedKategori && (
                  <div>
                    <label className="text-[0.75rem] font-medium text-foreground/60 mb-1.5 block">2. Bidang</label>
                    <select 
                      className="form-select"
                      value={selectedBidang} 
                      onChange={e => {
                        setSelectedBidang(e.target.value);
                        setSelectedSubBidang("");
                      }}
                      disabled={loadingKBLI || kbliBidang.length === 0}
                    >
                      <option value="">Pilih bidang</option>
                      {kbliBidang.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.kode} - {b.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Sub Bidang */}
                {selectedBidang && kbliSubBidang.length > 0 && (
                  <div>
                    <label className="text-[0.75rem] font-medium text-foreground/60 mb-1.5 block">3. Sub Bidang</label>
                    <select 
                      className="form-select"
                      value={selectedSubBidang} 
                      onChange={e => {
                        setSelectedSubBidang(e.target.value);
                      }}
                      disabled={loadingKBLI}
                    >
                      <option value="">Pilih sub bidang</option>
                      {kbliSubBidang.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.kode} - {s.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Cabang */}
                {selectedSubBidang && kbliCabang.length > 0 && (
                  <div>
                    <label className="text-[0.75rem] font-medium text-foreground/60 mb-1.5 block">4. Cabang</label>
                    <select 
                      className="form-select"
                      value={form.kbli_id} 
                      onChange={e => set("kbli_id", e.target.value)}
                      disabled={loadingKBLI}
                    >
                      <option value="">Pilih cabang</option>
                      {kbliCabang.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.kode} - {c.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              
              {errs.kbli_id && <p className="text-xs text-danger mt-1.5 font-medium">{errs.kbli_id}</p>}

              {/* Tombol Tambahkan ke Daftar */}
              {form.kbli_id && (
                <div className="flex items-center justify-between gap-3 bg-primary/[0.05] rounded-lg p-3 mt-3 border border-primary/15">
                  <div className="flex items-start gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[0.75rem] font-semibold text-primary mb-0.5">KBLI Sedang Dipilih</p>
                      <p className="text-[0.7rem] text-foreground/60 truncate">
                        {(() => {
                          const selected =
                            kbliCabang.find(c => c.id.toString() === form.kbli_id) ||
                            kbliSubBidang.find(s => s.id.toString() === form.kbli_id) ||
                            kbliBidang.find(b => b.id.toString() === form.kbli_id);
                          return selected ? `${selected.kode} - ${selected.nama}` : `ID: ${form.kbli_id}`;
                        })()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={form.kbliList.length >= 4 || form.kbliList.some(k => k.id === form.kbli_id)}
                    onClick={() => {
                      const sel =
                        kbliCabang.find(c => c.id.toString() === form.kbli_id) ||
                        kbliSubBidang.find(s => s.id.toString() === form.kbli_id) ||
                        kbliBidang.find(b => b.id.toString() === form.kbli_id);
                      if (!sel) return;
                      setForm(p => ({
                        ...p,
                        kbliList: [...p.kbliList, { id: form.kbli_id, kode: sel.kode, nama: sel.nama }],
                        kbli_id: "",
                      }));
                      setSelectedKategori("");
                      setSelectedBidang("");
                      setSelectedSubBidang("");
                      setErrs(p => { const c = { ...p }; delete c.kbli_id; return c; });
                    }}
                    className="shrink-0 text-[0.75rem] font-semibold text-primary bg-white px-3 py-1.5 rounded-lg border border-primary/30 hover:bg-primary hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    + Tambahkan
                  </button>
                </div>
              )}

              {/* Daftar KBLI Terpilih */}
              {form.kbliList.length > 0 && (
                <div className="mt-4">
                  <p className="text-[0.75rem] font-semibold text-foreground/60 mb-2">
                    Daftar KBLI Terpilih ({form.kbliList.length}/4)
                  </p>
                  <div className="space-y-2">
                    {form.kbliList.map((k, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-success/[0.06] rounded-lg p-2.5 border border-success/15">
                        <span className="shrink-0 w-6 h-6 rounded-full bg-success/15 text-success text-[0.7rem] font-bold flex items-center justify-center">{idx+1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[0.72rem] text-foreground/70 truncate"><span className="font-semibold">{k.kode}</span> - {k.nama}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm(p => ({ ...p, kbliList: p.kbliList.filter((_, i) => i !== idx) }))}
                          className="shrink-0 text-danger/50 hover:text-danger text-sm"
                          title="Hapus"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  {form.kbliList.length >= 4 && (
                    <p className="text-[0.7rem] text-foreground/40 mt-2">Maksimal 4 bidang KBLI tercapai.</p>
                  )}
                </div>
              )}
            </div>
            
            <div><label className="form-label">Jumlah Karyawan <span className="required">*</span></label><select className={`form-select ${ec("jumlahKaryawan")}`} value={form.jumlahKaryawan} onChange={e => set("jumlahKaryawan",e.target.value)}><option value="">Pilih jumlah karyawan</option><option value="1-10">1-10 orang</option><option value="10-50">10-50 orang</option><option value="50-100">50-100 orang</option><option value=">100">Lebih dari 100 orang</option></select>{errs.jumlahKaryawan && <p className="text-xs text-danger mt-1.5 font-medium">{errs.jumlahKaryawan}</p>}</div>
            <div><label className="form-label">Alamat Perusahaan <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><textarea className="form-input" rows={2} style={{resize:"vertical"}} placeholder="Jl. Nama Jalan No. X, Kelurahan, Kecamatan" value={form.alamat} onChange={e => set("alamat", e.target.value)} /></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div><label className="form-label">Kabupaten / Kota <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><select className="form-select" value={form.kabupatenKota} onChange={e => set("kabupatenKota", e.target.value)}><option value="">-- Pilih --</option>{["Kota Semarang","Kota Solo","Kota Salatiga","Kota Magelang","Kota Tegal","Kota Pekalongan","Kab. Semarang","Kab. Kendal","Kab. Demak","Kab. Grobogan","Kab. Kudus","Kab. Jepara","Kab. Pati","Kab. Rembang","Kab. Blora","Kab. Boyolali","Kab. Klaten","Kab. Sukoharjo","Kab. Wonogiri","Kab. Karanganyar","Kab. Sragen","Kab. Magelang","Kab. Temanggung","Kab. Wonosobo","Kab. Purworejo","Kab. Kebumen","Kab. Cilacap","Kab. Banyumas","Kab. Purbalingga","Kab. Banjarnegara","Kab. Pekalongan","Kab. Batang","Kab. Pemalang","Kab. Tegal","Kab. Brebes"].map(k => <option key={k} value={k}>{k}</option>)}</select></div>
              <div><label className="form-label">Status PMDN/PMA <span className="text-foreground/30 text-[0.7rem]">(Opsional)</span></label><select className="form-select" value={form.pmdn} onChange={e => set("pmdn", e.target.value)}><option value="">Pilih status</option><option value="PMDN">PMDN</option><option value="PMA">PMA</option></select></div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="mb-2"><h2 className="text-lg font-semibold mb-1">Data Legalitas & Keuangan</h2><p className="text-[0.8125rem] text-foreground/40 font-light">Semua field opsional — isi sesuai dokumen perusahaan</p></div>
            <div className="space-y-4 bg-foreground/[0.02] rounded-xl p-5 border border-foreground/[0.04]">
              <p className="text-[0.8rem] font-bold text-foreground/70">Akta Pendirian</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="form-label">Nama Notaris</label><input type="text" className="form-input" placeholder="Nama notaris" value={form.aktaNotaris} onChange={e => set("aktaNotaris", e.target.value)} /></div>
                <div><label className="form-label">Nomor Akte</label><input type="text" className="form-input" placeholder="Nomor akte" value={form.aktaNomor} onChange={e => set("aktaNomor", e.target.value)} /></div>
                <div><label className="form-label">Tanggal Pendirian</label><input type="text" className="form-input" placeholder="DD/MM/YYYY" value={form.aktaTanggal} onChange={e => set("aktaTanggal", e.target.value)} /></div>
              </div>
            </div>
            <div className="space-y-4 bg-foreground/[0.02] rounded-xl p-5 border border-foreground/[0.04]">
              <p className="text-[0.8rem] font-bold text-foreground/70">Akta Perubahan Terakhir <span className="text-foreground/30 font-normal text-[0.75rem]">(Jika ada)</span></p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="form-label">Nama Notaris</label><input type="text" className="form-input" placeholder="Nama notaris" value={form.aktaPerubahanNotaris} onChange={e => set("aktaPerubahanNotaris", e.target.value)} /></div>
                <div><label className="form-label">Nomor Akte</label><input type="text" className="form-input" placeholder="Nomor akte perubahan" value={form.aktaPerubahanNomor} onChange={e => set("aktaPerubahanNomor", e.target.value)} /></div>
                <div><label className="form-label">Tanggal</label><input type="text" className="form-input" placeholder="DD/MM/YYYY" value={form.aktaPerubahanTanggal} onChange={e => set("aktaPerubahanTanggal", e.target.value)} /></div>
              </div>
            </div>
            <div className="space-y-4 bg-foreground/[0.02] rounded-xl p-5 border border-foreground/[0.04]">
              <p className="text-[0.8rem] font-bold text-foreground/70">Pendaftaran & Legalitas Lainnya <span className="text-foreground/30 font-normal text-[0.75rem]">(Opsional)</span></p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="form-label">Pendaftaran di Pengadilan Negeri (No/Tgl)</label><input type="text" className="form-input" placeholder="No. 123 / 01-01-2020" value={form.pnNomorTanggal} onChange={e => set("pnNomorTanggal", e.target.value)} /></div>
                <div><label className="form-label">Pengesahan Menteri Kehakiman RI (No/Tgl)</label><input type="text" className="form-input" placeholder="No. AHU-123 / 01-01-2020" value={form.kehakimanNomorTanggal} onChange={e => set("kehakimanNomorTanggal", e.target.value)} /></div>
                <div><label className="form-label">Berita Negara Nomor</label><input type="text" className="form-input" placeholder="Nomor" value={form.beritaNegaraNomor} onChange={e => set("beritaNegaraNomor", e.target.value)} /></div>
                <div><label className="form-label">Berita Negara Tanggal</label><input type="text" className="form-input" placeholder="DD/MM/YYYY" value={form.beritaNegaraTanggal} onChange={e => set("beritaNegaraTanggal", e.target.value)} /></div>
                <div><label className="form-label">PMDN/PMA Nomor Ijin</label><input type="text" className="form-input" placeholder="Nomor ijin" value={form.pmdnNomorIjin} onChange={e => set("pmdnNomorIjin", e.target.value)} /></div>
                <div><label className="form-label">PMDN/PMA Tanggal Ijin</label><input type="text" className="form-input" placeholder="DD/MM/YYYY" value={form.pmdnTanggalIjin} onChange={e => set("pmdnTanggalIjin", e.target.value)} /></div>
                <div><label className="form-label">Surat Usaha Perdagangan Nomor Ijin</label><input type="text" className="form-input" placeholder="Nomor ijin" value={form.supNomorIjin} onChange={e => set("supNomorIjin", e.target.value)} /></div>
                <div><label className="form-label">Surat Usaha Perdagangan Tanggal Ijin</label><input type="text" className="form-input" placeholder="DD/MM/YYYY" value={form.supTanggalIjin} onChange={e => set("supTanggalIjin", e.target.value)} /></div>
                <div><label className="form-label">Surat Ijin Khusus Sektoral Nomor</label><input type="text" className="form-input" placeholder="Nomor ijin" value={form.siksNomorIjin} onChange={e => set("siksNomorIjin", e.target.value)} /></div>
                <div><label className="form-label">Surat Ijin Khusus Sektoral Tanggal</label><input type="text" className="form-input" placeholder="DD/MM/YYYY" value={form.siksTanggalIjin} onChange={e => set("siksTanggalIjin", e.target.value)} /></div>
              </div>
            </div>
            <div className="space-y-4 bg-foreground/[0.02] rounded-xl p-5 border border-foreground/[0.04]">
              <p className="text-[0.8rem] font-bold text-foreground/70">Kemampuan Permodalan</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="form-label">Modal Statuta</label><input type="text" className="form-input" placeholder="Rp 0" value={form.modalStatuta} onChange={e => set("modalStatuta", e.target.value)} /></div>
                <div><label className="form-label">Modal Dasar</label><input type="text" className="form-input" placeholder="Rp 0" value={form.modalDasar} onChange={e => set("modalDasar", e.target.value)} /></div>
                <div><label className="form-label">Modal Ditempatkan</label><input type="text" className="form-input" placeholder="Rp 0" value={form.modalDitempatkan} onChange={e => set("modalDitempatkan", e.target.value)} /></div>
                <div><label className="form-label">Modal Non-Ekuitas</label><input type="text" className="form-input" placeholder="Rp 0" value={form.modalNonEkuitas} onChange={e => set("modalNonEkuitas", e.target.value)} /></div>
                <div><label className="form-label">Kemampuan Keuangan</label><input type="text" className="form-input" placeholder="Rp 0" value={form.kemampuanKeuangan} onChange={e => set("kemampuanKeuangan", e.target.value)} /></div>
                <div><label className="form-label">Surat Dukungan Bank</label><input type="text" className="form-input" placeholder="Nomor/nama bank" value={form.suratDukunganBank} onChange={e => set("suratDukunganBank", e.target.value)} /></div>
              </div>
            </div>
            <div className="space-y-4 bg-foreground/[0.02] rounded-xl p-5 border border-foreground/[0.04]">
              <p className="text-[0.8rem] font-bold text-foreground/70">Referensi Proyek</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="form-label">Nilai Proyek Tertinggi 5 Tahun Terakhir</label><input type="text" className="form-input" placeholder="Rp 0" value={form.nilaiProyek} onChange={e => set("nilaiProyek", e.target.value)} /></div>
                <div><label className="form-label">Omset Tahunan Tertinggi 5 Tahun Terakhir</label><input type="text" className="form-input" placeholder="Rp 0" value={form.omsetTahunan} onChange={e => set("omsetTahunan", e.target.value)} /></div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <div className="mb-6">
              <h2 className="text-lg mb-1 font-semibold">Upload Berkas</h2>
              <p className="text-[0.8125rem] text-foreground/40 font-light mb-4">Format: PDF / JPG / PNG (maks. 5MB per file)</p>
            </div>
            
            <div className="flex items-start gap-3 bg-primary/[0.03] rounded-2xl p-4 mb-6">
              <AlertCircle className="h-4 w-4 text-primary/50 shrink-0 mt-0.5" />
              <p className="text-[0.75rem] text-foreground/45 leading-relaxed font-light">
                Berkas online bersifat <strong className="font-semibold text-foreground/60">sementara</strong>. Anda wajib menyerahkan berkas fisik ke kantor KADIN Jateng.
              </p>
            </div>

            {/* Progress Indicator */}
            <div className="mb-8 bg-foreground/[0.02] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[0.75rem] font-medium text-foreground/60">Progress Upload</span>
                <span className="text-[0.75rem] font-bold text-primary">
                  {(() => {
                    const total = FILES.length;
                    const uploaded = FILES.filter(f => 
                      f.multiple 
                        ? (form.multiFiles[f.key]?.length || 0) > 0
                        : form.files[f.key]
                    ).length;
                    return `${uploaded}/${total}`;
                  })()}
                </span>
              </div>
              <div className="h-2 bg-foreground/[0.06] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-gold transition-all duration-300"
                  style={{
                    width: `${(() => {
                      const total = FILES.length;
                      const uploaded = FILES.filter(f => 
                        f.multiple 
                          ? (form.multiFiles[f.key]?.length || 0) > 0
                          : form.files[f.key]
                      ).length;
                      return (uploaded / total) * 100;
                    })()}%`
                  }}
                />
              </div>
            </div>
        
            {/* Grouped File Upload */}
            <div className="space-y-4">
              {FILE_GROUPS.map((group, groupIdx) => {
                const Icon = group.icon;
                const groupFiles = group.files;
                const uploadedCount = groupFiles.filter(f => 
                  f.multiple 
                    ? (form.multiFiles[f.key]?.length || 0) > 0
                    : form.files[f.key]
                ).length;
                const isExpanded = expandedGroup === groupIdx;
                
                return (
                  <div key={groupIdx} className="border border-foreground/[0.06] rounded-xl overflow-hidden">
                    {/* Group Header */}
                    <button
                      type="button"
                      onClick={() => setExpandedGroup(isExpanded ? -1 : groupIdx)}
                      className="w-full flex items-center justify-between p-4 bg-foreground/[0.02] hover:bg-foreground/[0.04] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/[0.08] flex items-center justify-center">
                          <Icon className="h-4.5 w-4.5 text-primary" />
                        </div>
                        <div className="text-left">
                          <h3 className="text-[0.875rem] font-semibold text-foreground">{group.title}</h3>
                          <p className="text-[0.7rem] text-foreground/40">
                            {uploadedCount}/{groupFiles.length} file terupload
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {uploadedCount === groupFiles.length && (
                          <div className="flex items-center gap-1.5 bg-success/10 px-2.5 py-1 rounded-full">
                            <CheckCircle2 className="h-3 w-3 text-success" />
                            <span className="text-[0.65rem] font-semibold text-success">Lengkap</span>
                          </div>
                        )}
                        <ChevronRight className={`h-4 w-4 text-foreground/30 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                      </div>
                    </button>
                    
                    {/* Group Content */}
                    {isExpanded && (
                      <div className="p-4 space-y-4 bg-white">
                        {groupFiles.map((f, fileIdx) => (
                          <div key={f.key} className="space-y-2">
                            <label className="form-label text-[0.75rem] flex items-center gap-2 mb-2">
                              <span className="w-5 h-5 rounded-md bg-primary/[0.06] flex items-center justify-center text-[0.6rem] font-bold text-primary">
                                {groupIdx + 1}.{fileIdx + 1}
                              </span>
                              {f.label} <span className="required">*</span>
                              {f.multiple && <span className="text-foreground/30 text-[0.65rem]">(Bisa upload beberapa file)</span>}
                            </label>
                            
                            {f.multiple ? (
                              <div className="space-y-2">
                                {/* Display uploaded files */}
                                {form.multiFiles[f.key]?.map((file, idx) => (
                                  <div key={idx} className="file-upload has-file">
                                    <FileText className="h-4 w-4 text-success shrink-0" />
                                    <span className="text-[0.8125rem] text-success font-medium truncate">{file.name}</span>
                                    <button 
                                      type="button"
                                      onClick={() => removeMultiFile(f.key, idx)}
                                      className="ml-auto text-danger hover:text-danger/80 text-[0.7rem] font-medium"
                                    >
                                      Hapus
                                    </button>
                                  </div>
                                ))}
                                
                                {/* Add more files button */}
                                <label className={`file-upload ${ec(f.key)}`}>
                                  <input 
                                    type="file" 
                                    className="hidden" 
                                    accept=".pdf,.jpg,.jpeg,.png" 
                                    multiple
                                    onChange={e => addMultiFile(f.key, e.target.files)} 
                                  />
                                  <Upload className="h-4 w-4 text-foreground/25 shrink-0" />
                                  <span className="text-[0.8125rem] text-foreground/30 font-light">
                                    {form.multiFiles[f.key]?.length ? "Tambah file lagi..." : "Pilih file..."}
                                  </span>
                                </label>
                                {errs[f.key] && <p className="text-xs text-danger mt-1 font-medium">{errs[f.key]}</p>}
                              </div>
                            ) : (
                              <>
                                <label className={`file-upload ${form.files[f.key]?"has-file":""} ${ec(f.key)}`}>
                                  <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setFile(f.key,e.target.files?.[0]||null)} />
                                  {form.files[f.key] ? (
                                    <>
                                      <FileText className="h-4 w-4 text-success shrink-0" />
                                      <span className="text-[0.8125rem] text-success font-medium truncate">{form.files[f.key]!.name}</span>
                                      <Check className="h-3.5 w-3.5 text-success ml-auto shrink-0" />
                                    </>
                                  ) : (
                                    <>
                                      <Upload className="h-4 w-4 text-foreground/25 shrink-0" />
                                      <span className="text-[0.8125rem] text-foreground/30 font-light">Pilih file...</span>
                                    </>
                                  )}
                                </label>
                                {errs[f.key] && <p className="text-xs text-danger mt-1 font-medium">{errs[f.key]}</p>}
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mt-12 pt-8 border-t border-foreground/[0.04]">
          {step > 1 ? (<button onClick={() => {setErrs({});setStep(step-1);}} className="btn-secondary py-3 px-6 text-[0.875rem]"><ChevronLeft className="h-4 w-4" /> Kembali</button>) : (<Link href="/" className="btn-secondary py-3 px-6 text-[0.875rem]"><ChevronLeft className="h-4 w-4" /> Beranda</Link>)}
          {step < 4 ? (<button onClick={next} className="btn-primary py-3 px-8 text-[0.875rem]">Selanjutnya <ChevronRight className="h-4 w-4" /></button>) : (<button onClick={submit} disabled={isSubmitting} className="btn-gold py-3 px-8 text-[0.875rem] disabled:opacity-50 flex items-center gap-2">{isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {isSubmitting ? "Mengirim..." : "Kirim Pendaftaran"}</button>)}
        </div>
      </div>
    </main>
  );
}
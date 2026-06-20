"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Lock, Mail, Loader2 } from "lucide-react";

declare global {
  interface Window {
    google: any;
  }
}

export default function LoginUserPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load Google Identity Services script
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google) {
        // Fallback Client ID jika env belum terisi
        const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "1028751559815-7q06f2360fpepjsj7n9n4mmsf8rc69s5.apps.googleusercontent.com";
        
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
        });
        
        window.google.accounts.id.renderButton(
          document.getElementById("google-signin-button"),
          { 
            theme: "outline", 
            size: "large", 
            width: 384, // Lebar penuh sesuai container input
            text: "signin_with",
            shape: "rectangular"
          }
        );
      }
    };

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleCredentialResponse = async (response: any) => {
    setGoogleLoading(true);
    setError(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
      const res = await fetch(`${apiUrl}/auth/google-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ id_token: response.credential }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem("user_token", data.token);
        localStorage.setItem("user_email", data.user.email);
        localStorage.setItem("user_name", data.user.nama_lengkap);
        localStorage.setItem("user_companies", JSON.stringify(data.companies));
        
        router.push("/user/dashboard");
      } else {
        setError(data.message || "Gagal masuk menggunakan Google.");
      }
    } catch (err) {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://adminsertifikasi.kadinjateng.com/api';
      const res = await fetch(`${apiUrl}/auth/login-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem("user_token", data.token);
        localStorage.setItem("user_email", data.user.email);
        localStorage.setItem("user_name", data.user.nama_lengkap);
        localStorage.setItem("user_companies", JSON.stringify(data.companies));
        
        router.push("/user/dashboard");
      } else {
        setError(data.message || "Email atau password salah.");
      }
    } catch (err) {
      setError("Terjadi kesalahan koneksi ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-[#0b1250] to-[#131D80] px-6 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 border border-white/10">
        <div className="text-center mb-8">
          <Image
            src="/logo_kadin.png"
            alt="Logo KADIN"
            width={80}
            height={80}
            className="mx-auto mb-4 object-contain"
          />
          <h1 className="text-2xl font-bold text-[#131D80]">Login Portal SBU</h1>
          <p className="text-sm text-gray-500 font-light mt-1">Masuk untuk mengelola pendaftaran sertifikat Kadin Anda</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-xs font-semibold p-4 rounded-xl mb-6 text-center border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wider">Email Perusahaan</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Mail className="h-4.5 w-4.5" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#131D80] focus:bg-white transition-all"
                placeholder="nama@perusahaan.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wider">Kata Sandi</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#131D80] focus:bg-white transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#131D80] hover:bg-[#0b1250] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#131D80]/20 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : "Masuk"}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-150"></div></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-3 text-gray-450 font-light">Atau</span></div>
        </div>

        {/* Official Google Sign-In Button Container */}
        <div className="flex flex-col items-center justify-center w-full min-h-[50px]">
          {googleLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500 font-semibold">
              <Loader2 className="h-4.5 w-4.5 animate-spin text-gray-500" />
              Menghubungkan akun Google...
            </div>
          ) : (
            <div id="google-signin-button" className="w-full flex justify-center"></div>
          )}
        </div>

        <div className="mt-8 text-center text-xs text-gray-450 font-light">
          Belum terdaftar? <Link href="/daftar" className="text-[#131D80] font-semibold hover:underline">Daftar SBU Baru</Link>
        </div>
      </div>
    </main>
  );
}

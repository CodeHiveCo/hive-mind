"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [step, setStep] = useState<"identifier" | "password">("identifier");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"buyer" | "vendor">("buyer");
  const [businessName, setBusinessName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "login" && step === "identifier") {
      if (!email.trim()) return;
      setStep("password");
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              role,
              businessName: role === "vendor" ? businessName : undefined,
              logoUrl: role === "vendor" && logoUrl ? logoUrl : undefined,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }

      const userRole = data.user?.role;
      const target =
        userRole === "vendor"
          ? "/vendor"
          : userRole === "admin"
          ? "/admin"
          : userRole === "support"
          ? "/support"
          : "/";

      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSocialClick = (provider: "Google" | "Apple") => {
    setError(
      `${provider} Sign-In requires OAuth client keys in .env. Please sign in with your email.`
    );
  };

  return (
    <div className="grid h-screen overflow-hidden grid-cols-1 lg:grid-cols-12 bg-african-roots-light">
      {/* Left Column — Clean Vella-style Editorial Auth */}
      <div className="relative flex flex-col justify-center px-6 sm:px-12 lg:col-span-7">
        <Link
          href="/"
          className="absolute left-6 top-6 sm:left-10 sm:top-8 text-xl font-bold tracking-tight text-[#090E1A]"
        >
          HiveMind<span className="text-[#B17C27]">.</span>
        </Link>

        <div className="mx-auto w-full max-w-[320px]">
          <div className="mb-7 text-center">
            <div className="text-2xl font-bold tracking-tight text-[#090E1A]">
              HiveMind<span className="text-[#B17C27]">.</span>
            </div>
            <h1 className="mt-1.5 text-lg font-medium text-[#090E1A]">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "register" && (
              <>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg bg-[#EFEFEF] px-3.5 py-2.5 text-sm text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("buyer")}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      role === "buyer"
                        ? "bg-[#090E1A] text-white"
                        : "bg-[#EFEFEF] text-neutral-600 hover:text-[#090E1A]"
                    }`}
                  >
                    Buyer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("vendor")}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      role === "vendor"
                        ? "bg-[#090E1A] text-white"
                        : "bg-[#EFEFEF] text-neutral-600 hover:text-[#090E1A]"
                    }`}
                  >
                    Vendor
                  </button>
                </div>
                {role === "vendor" && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Store name"
                      className="w-full rounded-lg bg-[#EFEFEF] px-3 py-2 text-xs text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                    />
                    <input
                      type="url"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Logo URL (optional)"
                      className="w-full rounded-lg bg-[#EFEFEF] px-3 py-2 text-xs text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                    />
                  </div>
                )}
              </>
            )}

            {mode === "login" && step === "identifier" && (
              <div>
                <label className="mb-1.5 block text-sm font-medium leading-snug text-[#090E1A]">
                  What&apos;s your phone number or email?
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter phone number or email"
                  className="w-full rounded-lg bg-[#EFEFEF] px-3.5 py-2.5 text-sm text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                />
              </div>
            )}

            {mode === "login" && step === "password" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span className="truncate">{email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("identifier");
                      setPassword("");
                      setError("");
                    }}
                    className="font-semibold text-[#090E1A] hover:text-[#B17C27]"
                  >
                    Change
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg bg-[#EFEFEF] py-2.5 pl-3.5 pr-10 text-sm text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-[#090E1A]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === "register" && (
              <>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-lg bg-[#EFEFEF] px-3.5 py-2.5 text-sm text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                />
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
                    className="w-full rounded-lg bg-[#EFEFEF] py-2.5 pl-3.5 pr-10 text-sm text-[#090E1A] placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#090E1A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-[#090E1A]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </>
            )}

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#090E1A] py-2.5 text-sm font-medium text-white transition hover:bg-[#141c30] disabled:opacity-50"
            >
              {loading ? "Please wait..." : "Continue"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-neutral-200" />
            <span className="text-[11px] text-neutral-400">or</span>
            <div className="h-px flex-1 bg-neutral-200" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleSocialClick("Google")}
              className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#EFEFEF] py-2.5 text-xs font-medium text-[#090E1A] transition hover:bg-neutral-200"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={() => handleSocialClick("Apple")}
              className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#EFEFEF] py-2.5 text-xs font-medium text-[#090E1A] transition hover:bg-neutral-200"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
              </svg>
              Continue with Apple
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-neutral-400">
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setStep("identifier");
                setError("");
              }}
              className="font-semibold text-[#090E1A] hover:text-[#B17C27]"
            >
              {mode === "login" ? "Register" : "Sign in"}
            </button>
          </p>
        </div>
      </div>

      {/* Right Column — Pure Edge-to-Edge Editorial Photography */}
      <div className="relative hidden lg:block lg:col-span-5 bg-[#090E1A]">
        <Image
          src="/images/login-editorial.jpg"
          alt="HiveMind editorial showcase"
          fill
          sizes="(min-width: 1024px) 42vw, 100vw"
          className="object-cover"
          priority
        />
      </div>
    </div>
  );
}

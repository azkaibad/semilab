import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "@/components/ui/SignIn";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk agar progres belajar dan jadwal kuliahmu tersimpan di akun dan ikut ke perangkat lain.",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 pb-20 pt-12 sm:px-6">
      {/* Reads ?lanjut= from the URL, which is only known in the browser. */}
      <Suspense fallback={<div className="h-80 rounded-2xl border border-line bg-surface" />}>
        <SignIn />
      </Suspense>
    </div>
  );
}

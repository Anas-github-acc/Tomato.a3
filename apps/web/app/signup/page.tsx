import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Tomato · Create an account",
  description: "Create a Tomato account to place food delivery orders with live tracking or deliver as a rider.",
  alternates: { canonical: "/signup" },
  robots: { index: false, follow: true },
};

export default function SignupPage() {
  return (
    <AuthShell
      title={
        <>
          Start moving
          <br />
          <span className="italic text-foreground">food.</span>
        </>
      }
      subtitle="Order food and follow it to your door, or sign up to ride."
      footerPrompt="Already have one?"
      footerLinkText="Sign in"
      footerLinkHref="/login"
    >
      <AuthForm
        mode="signup"
        fields={["name", "email", "password", "role"]}
        submitLabel="Create account"
      />
    </AuthShell>
  );
}

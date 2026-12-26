import { SiteNav } from "@/components/site-nav";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata = {
  title: "Tomato Live · Create an account",
};

export default function SignupPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <AuthShell
        eyebrow="Create account"
        title={
          <>
            Start moving
            <br />
            <span className="italic text-primary">food.</span>
          </>
        }
        subtitle="One account for the customer app, the rider app, and the operator console."
        footerPrompt="Already have one?"
        footerLinkText="Sign in"
        footerLinkHref="/login"
      >
        <AuthForm
          mode="signup"
          fields={["name", "email", "password"]}
          submitLabel="Create account"
        />
      </AuthShell>
    </div>
  );
}

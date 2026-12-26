import { SiteNav } from "@/components/site-nav";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata = {
  title: "Tomato Live · Sign in",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />
      <AuthShell
        eyebrow="Sign in"
        title={
          <>
            Welcome
            <br />
            <span className="italic text-primary">back.</span>
          </>
        }
        subtitle="Pick up where you left off — track an order or go online as a rider."
        footerPrompt="New here?"
        footerLinkText="Create an account"
        footerLinkHref="/signup"
      >
        <AuthForm
          mode="signin"
          fields={["email", "password"]}
          submitLabel="Sign in"
        />
      </AuthShell>
    </div>
  );
}

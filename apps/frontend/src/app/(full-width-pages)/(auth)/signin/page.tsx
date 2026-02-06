import SignInForm from "@/components/auth/SignInForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | TPCS",
  description: "Sign in to TPCS - Thepvimol Production Control System",
};

export default function SignIn() {
  return <SignInForm />;
}

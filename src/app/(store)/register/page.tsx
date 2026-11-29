import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create an account to track orders, save your wishlist and check out faster.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}

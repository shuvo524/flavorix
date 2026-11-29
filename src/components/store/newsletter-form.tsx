"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const schema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

type FormValues = z.infer<typeof schema>;

/** Newsletter signup — POSTs to /api/newsletter, degrades gracefully. */
export function NewsletterForm() {
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email }),
      });
      if (!res.ok) {
        let message = "Could not subscribe right now. Please try again.";
        try {
          const data = (await res.json()) as { message?: string; error?: string };
          message = data.message ?? data.error ?? message;
        } catch {
          // Keep the default message when the body is not JSON.
        }
        toast.error(message);
        return;
      }
      setDone(true);
      reset();
      toast.success("You are subscribed!", { description: "Welcome to the community." });
    } catch {
      toast.error("Could not subscribe right now. Please try again.");
    }
  };

  if (done) {
    return (
      <p className="flex items-center justify-center gap-2 text-sm font-medium text-success">
        <Mail className="h-4 w-4" aria-hidden />
        Thank you for subscribing — welcome to the community!
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto w-full max-w-md" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          placeholder="Your email address"
          aria-label="Email address"
          autoComplete="email"
          {...register("email")}
          className="h-11 flex-1"
        />
        <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 shrink-0">
          {isSubmitting ? "Subscribing…" : "Subscribe"}
        </Button>
      </div>
      {errors.email && (
        <p role="alert" className="mt-2 text-sm text-error">
          {errors.email.message}
        </p>
      )}
    </form>
  );
}

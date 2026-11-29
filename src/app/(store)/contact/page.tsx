"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { brand } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label-badge";

const schema = z.object({
  name: z.string().min(2, "Please enter your name."),
  email: z.string().email("Please enter a valid email address."),
  subject: z.string().min(3, "Please enter a subject."),
  message: z.string().min(10, "Please write at least 10 characters."),
});

type FormValues = z.infer<typeof schema>;

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    // No contact API exists yet — simulate a send and confirm by toast.
    await new Promise((r) => setTimeout(r, 600));
    setSent(true);
    reset();
    toast.success("Message sent", {
      description: `Thanks ${values.name.split(" ")[0]} — we will reply to ${values.email} soon.`,
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Contact Us</h1>
      <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
        Questions about an order, a size, or a return? Send us a message — we usually reply within a few
        hours during working hours.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <MapPin className="h-5 w-5" aria-hidden /> Visit Us
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{brand.contact.address}</p>
          </div>
          <div className="rounded-lg border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <Phone className="h-5 w-5" aria-hidden /> Call Us
            </h2>
            <a
              href={`tel:${brand.contact.phone.replace(/[\s-]/g, "")}`}
              className="mt-2 block text-sm text-muted hover:text-ink hover:underline"
            >
              {brand.contact.phone}
            </a>
          </div>
          <div className="rounded-lg border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <Mail className="h-5 w-5" aria-hidden /> Email Us
            </h2>
            <a
              href={`mailto:${brand.contact.email}`}
              className="mt-2 block break-all text-sm text-muted hover:text-ink hover:underline"
            >
              {brand.contact.email}
            </a>
          </div>
          <div className="rounded-lg border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <Clock className="h-5 w-5" aria-hidden /> Working Hours
            </h2>
            <p className="mt-2 text-sm text-muted">{brand.contact.hours}</p>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-card p-5 sm:p-6">
          {sent ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <Mail className="h-12 w-12 text-success" aria-hidden />
              <h2 className="mt-4 font-display text-xl font-semibold">Message sent!</h2>
              <p className="mt-2 max-w-sm text-sm text-muted">
                Thank you for reaching out. Our team will get back to you as soon as possible.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">Name</Label>
                  <Input id="contact-name" placeholder="Your name" autoComplete="name" {...register("name")} />
                  {errors.name && (
                    <p role="alert" className="text-xs text-error">
                      {errors.name.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-email">Email</Label>
                  <Input id="contact-email" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
                  {errors.email && (
                    <p role="alert" className="text-xs text-error">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-subject">Subject</Label>
                <Input id="contact-subject" placeholder="How can we help?" {...register("subject")} />
                {errors.subject && (
                  <p role="alert" className="text-xs text-error">
                    {errors.subject.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-message">Message</Label>
                <Textarea id="contact-message" placeholder="Write your message…" rows={5} {...register("message")} />
                {errors.message && (
                  <p role="alert" className="text-xs text-error">
                    {errors.message.message}
                  </p>
                )}
              </div>
              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
                {isSubmitting ? "Sending…" : "Send Message"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

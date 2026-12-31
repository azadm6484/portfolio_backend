
"use client";

import { useState } from "react";
import { submitContact } from "./actions";

interface FormData {
  name: string;
  email: string;
  message: string;
}

export default function Home() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    message: "",
  });

  const [formStatus, setFormStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormStatus("sending");

    try {
      const result = await submitContact(formData);

      if (!result.ok) {
        throw new Error(result.message || "Failed to send message");
      }

      setFormStatus("success");

      setFormData({
        name: "",
        email: "",
        message: "",
      });
    } catch (error) {
      console.error("Contact form error:", error);
      setFormStatus("error");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl sm:p-10">

        <div className="mb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-400">
            Get In Touch
          </p>

          <h1 className="text-3xl font-bold text-white sm:text-4xl">
            Let's Work Together
          </h1>

          <p className="mt-3 text-slate-400">
            Have a project or opportunity in mind? Send me a message.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Name
            </label>

            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Email
            </label>

            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="your@email.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Message
            </label>

            <textarea
              name="message"
              required
              rows={5}
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell me about your project..."
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={formStatus === "sending"}
            className="w-full rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {formStatus === "sending"
              ? "Sending..."
              : "Send Message"}
          </button>

          {formStatus === "success" && (
            <p className="text-center text-sm text-green-400">
              Message sent successfully!
            </p>
          )}

          {formStatus === "error" && (
            <p className="text-center text-sm text-red-400">
              Failed to send message. Please try again.
            </p>
          )}

        </form>
      </div>
    </main>
  );
}

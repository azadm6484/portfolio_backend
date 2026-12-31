"use server";

import { headers } from "next/headers";
import { NextRequest } from "next/server";
import { POST } from "./api/contact/route";

export async function submitContact(data: {
  name: string;
  email: string;
  message: string;
}) {
  const reqHeaders = await headers();
  const host = reqHeaders.get("host") || "localhost:3000";
  const proto = reqHeaders.get("x-forwarded-proto") || "http";
  const forwardHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "x-api-key": process.env.API_KEY || "",
  };

  for (const key of ["origin", "x-forwarded-for", "x-real-ip"]) {
    const val = reqHeaders.get(key);
    if (val) forwardHeaders[key] = val;
  }

  const request = new NextRequest(`${proto}://${host}/api/contact`, {
    method: "POST",
    headers: forwardHeaders,
    body: JSON.stringify(data),
  });

  const response = await POST(request);
  const result = await response.json();
  return { ok: response.ok, ...result };
}

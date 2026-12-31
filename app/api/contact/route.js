
import crypto from "crypto";
import nodemailer from "nodemailer";
import { NextResponse } from "next/server";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const rateLimitMap = new Map();

function getCorsHeaders(request) {
    const origin = request.headers.get("origin");
    const allowed = (process.env.ALLOWED_ORIGINS || "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean);

    const isAllowed =
        !origin ||
        origin === request.nextUrl.origin ||
        allowed.includes("*") ||
        allowed.includes(origin);

    const headers = {
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, x-api-key",
        Vary: "Origin",
    };

    if (origin && isAllowed) {
        headers["Access-Control-Allow-Origin"] = allowed.includes("*") ? "*" : origin;
    }

    return { headers, isAllowed };
}

function isRateLimited(ip) {
    const now = Date.now();
    const entry = rateLimitMap.get(ip);

    if (!entry || now - entry.start > RATE_LIMIT_WINDOW_MS) {
        rateLimitMap.set(ip, { count: 1, start: now });
        return false;
    }

    if (entry.count >= RATE_LIMIT_MAX) return true;
    entry.count += 1;
    return false;
}

function isValidApiKey(provided) {
    const expected = process.env.API_KEY;
    if (!expected) return true;
    if (!provided) return false;

    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function OPTIONS(request) {
    const { headers, isAllowed } = getCorsHeaders(request);
    return new NextResponse(null, { status: isAllowed ? 204 : 403, headers });
}

export async function POST(request) {
    const { headers, isAllowed } = getCorsHeaders(request);

    if (!isAllowed) {
        return NextResponse.json(
            { success: false, message: "Forbidden origin" },
            { status: 403, headers }
        );
    }

    if (!isValidApiKey(request.headers.get("x-api-key"))) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401, headers }
        );
    }

    const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        request.headers.get("x-real-ip") ||
        "unknown";

    if (isRateLimited(ip)) {
        return NextResponse.json(
            { success: false, message: "Too many requests. Please try again later." },
            { status: 429, headers }
        );
    }

    try {
        const body = await request.json().catch(() => null);
        const name = typeof body?.name === "string" ? body.name.trim() : "";
        const email = typeof body?.email === "string" ? body.email.trim() : "";
        const message = typeof body?.message === "string" ? body.message.trim() : "";

        if (!name || !email || !message) {
            return NextResponse.json(
                { success: false, message: "All fields are required" },
                { status: 400, headers }
            );
        }

        const hasLineBreak = /[\r\n]/.test(name) || /[\r\n]/.test(email);
        const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (hasLineBreak || !isEmailValid || name.length > 100 || email.length > 254 || message.length > 5000) {
            return NextResponse.json(
                { success: false, message: "Invalid input provided" },
                { status: 400, headers }
            );
        }

        const port = Number(process.env.MAIL_PORT);
        const transporter = nodemailer.createTransport({
            host: process.env.MAIL_HOST,
            port,
            secure: port === 465,
            auth: {
                user: process.env.MAIL_USERNAME,
                pass: process.env.MAIL_PASSWORD,
            },
        });

        await transporter.sendMail({
            from: `"Portfolio Contact" <${process.env.MAIL_FROM}>`,
            to: process.env.CONTACT_EMAIL,
            replyTo: email,
            subject: `New Portfolio Message from ${name}`,
            text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
        });

        await transporter.sendMail({
            from: `"Portfolio" <${process.env.MAIL_FROM}>`,
            to: email,
            subject: "Thank you for reaching out!",
            text: `Hi ${name},\n\nThank you for getting in touch! I have received your message and will connect with you very soon.\n\nBest regards`,
        });

        return NextResponse.json(
            { success: true, message: "Email sent successfully!" },
            { status: 200, headers }
        );
    } catch (error) {
        console.error("Email error:", error);

        return NextResponse.json(
            { success: false, message: "Failed to send email" },
            { status: 500, headers }
        );
    }
}

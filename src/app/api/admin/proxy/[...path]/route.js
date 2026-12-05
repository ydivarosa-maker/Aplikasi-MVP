export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
    ADMIN_SESSION_COOKIE,
    verifyAdminSessionToken,
} from "../../../../../lib/adminAuth";

const BACKEND_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const ADMIN_API_KEY =
    process.env.ADMIN_API_KEY || "safiranaila-internal-key-2026";

async function handleProxy(request, context) {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (!verifyAdminSessionToken(token)) {
        return NextResponse.json(
            { detail: "Sesi admin tidak valid atau sudah berakhir." },
            { status: 401 },
        );
    }

    const { path } = await context.params;
    const targetPath = Array.isArray(path) ? path.join("/") : "";
    const search = request.nextUrl.search || "";
    const targetUrl = `${BACKEND_URL}/api/${targetPath}${search}`;

    const fetchOptions = {
        method: request.method,
        headers: {
            "X-Admin-Key": ADMIN_API_KEY,
        },
        cache: "no-store",
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
        const bodyText = await request.text();
        if (bodyText) {
            fetchOptions.headers["Content-Type"] = "application/json";
            fetchOptions.body = bodyText;
        }
    }

    try {
        const upstream = await fetch(targetUrl, fetchOptions);
        const data = await upstream.json().catch(() => ({}));
        return NextResponse.json(data, { status: upstream.status });
    } catch (error) {
        return NextResponse.json(
            { detail: `Gagal menghubungi backend FastAPI: ${error.message}` },
            { status: 502 },
        );
    }
}

export async function GET(request, context) {
    return handleProxy(request, context);
}

export async function POST(request, context) {
    return handleProxy(request, context);
}

export async function PUT(request, context) {
    return handleProxy(request, context);
}

export async function PATCH(request, context) {
    return handleProxy(request, context);
}

export async function DELETE(request, context) {
    return handleProxy(request, context);
}
import { NextResponse } from "next/server";

// Koordinat Pamekasan, Madura (Sentra Produksi Safiranaila Batik)
const LAT = -7.1568;
const LON = 113.4746;

function interpretWmoCode(code) {
    if (code === 0) return { label: "Cerah", icon: "☀️", isRain: false };
    if ([1, 2].includes(code)) return { label: "Cerah Berawan", icon: "⛅", isRain: false };
    if (code === 3) return { label: "Berawan", icon: "☁️", isRain: false };
    if ([45, 48].includes(code)) return { label: "Berkabut", icon: "🌫️", isRain: false };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: "Gerimis", icon: "🌦️", isRain: true };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: "Hujan", icon: "🌧️", isRain: true };
    if ([95, 96, 99].includes(code)) return { label: "Hujan Petir", icon: "⛈️", isRain: true };
    return { label: "Cerah Berawan", icon: "⛅", isRain: false };
}

export async function GET() {
    try {
        const url =
            `https://api.open-meteo.com/v1/forecast` +
            `?latitude=${LAT}&longitude=${LON}` +
            `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
            `&timezone=Asia%2FJakarta&forecast_days=5`;

        const res = await fetch(url, { next: { revalidate: 900 } }); // Cache 15 menit
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        const cur = data.current || {};
        const curInfo = interpretWmoCode(cur.weather_code);

        const daily = (data.daily?.time || []).map((date, idx) => {
            const info = interpretWmoCode(data.daily.weather_code[idx]);
            return {
                date,
                label: info.label,
                icon: info.icon,
                isRain: info.isRain,
                tempMax: Math.round(data.daily.temperature_2m_max[idx]),
                tempMin: Math.round(data.daily.temperature_2m_min[idx]),
                rainChance: data.daily.precipitation_probability_max[idx] ?? 0,
            };
        });

        // Tentukan status produksi: Hujan jika saat ini hujan/gerimis ATAU peluang hujan hari ini >= 60%
        const todayRainChance = daily[0]?.rainChance ?? 0;
        const isHujan = curInfo.isRain || (cur.precipitation ?? 0) > 0 || todayRainChance >= 60;

        return NextResponse.json({
            location: "Pamekasan, Madura",
            updatedAt: cur.time || new Date().toISOString(),
            kondisiProduksi: isHujan ? "Hujan" : "Cerah",
            tambahanHari: isHujan ? 3 : 0,
            current: {
                temp: Math.round(cur.temperature_2m ?? 30),
                humidity: Math.round(cur.relative_humidity_2m ?? 75),
                windSpeed: Math.round(cur.wind_speed_10m ?? 10),
                precipitation: cur.precipitation ?? 0,
                rainChance: todayRainChance,
                label: curInfo.label,
                icon: curInfo.icon,
            },
            daily,
        });
    } catch (error) {
        return NextResponse.json(
            { detail: `Gagal memuat cuaca realtime: ${error.message}` },
            { status: 502 },
        );
    }
}
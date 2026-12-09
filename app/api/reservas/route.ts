import { NextResponse } from "next/server";
import {
    CABINS,
    MAX_GUESTS,
    OCCASIONS,
    type ReservationData,
    summaryRows,
} from "../../components/reservation/reservationData";

const clean = (value: unknown, maxLength: number) =>
    typeof value === "string" ? value.trim().slice(0, maxLength) : "";

const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const emailIsValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const dateIsValid = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const fail = (message: string, status: number) => NextResponse.json({ message }, { status });

export async function POST(request: Request) {
    let body: Record<string, unknown>;
    try {
        body = (await request.json()) as Record<string, unknown>;
        if (!body || typeof body !== "object") throw new Error();
    } catch {
        return fail("Não foi possível ler os dados enviados.", 400);
    }

    // Robôs que preencherem o campo invisível recebem resposta neutra, sem e-mail.
    if (clean(body.website, 200)) {
        return NextResponse.json({ message: "Solicitação recebida." });
    }

    const occasion = clean(body.occasion, 40);
    const data: ReservationData = {
        cabin: CABINS.find((cabin) => cabin.id === body.cabin)?.id ?? "",
        checkIn: clean(body.checkIn, 10),
        checkOut: clean(body.checkOut, 10),
        guests: clean(body.guests, 2),
        basket: body.basket === true,
        picnic: body.picnic === true,
        pet: body.pet === true,
        occasion: OCCASIONS.includes(occasion) ? occasion : "",
        name: clean(body.name, 120).replace(/[\r\n\t]+/g, " "),
        phone: clean(body.phone, 30),
        email: clean(body.email, 254).toLowerCase(),
        message: clean(body.message, 1500),
        consent: body.consent === true,
    };

    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    const guests = Number(data.guests);

    if (
        !data.cabin ||
        !dateIsValid(data.checkIn) ||
        !dateIsValid(data.checkOut) ||
        data.checkIn < today ||
        data.checkOut <= data.checkIn ||
        !Number.isInteger(guests) ||
        guests < 1 ||
        guests > MAX_GUESTS ||
        data.name.length < 2 ||
        data.phone.replace(/\D/g, "").length < 10 ||
        !emailIsValid(data.email) ||
        !data.consent
    ) {
        return fail("Confira os campos obrigatórios e tente novamente.", 400);
    }

    const apiKey = process.env.RESEND_API_KEY;
    const destination = process.env.RESERVATION_NOTIFICATION_EMAIL;
    const sender = process.env.RESERVATION_FROM_EMAIL;
    const unavailable = "Não foi possível enviar por aqui agora. Fale com a gente pelo WhatsApp.";

    if (!apiKey || !destination || !sender) {
        console.error("[reservas] Configure RESEND_API_KEY, RESERVATION_NOTIFICATION_EMAIL e RESERVATION_FROM_EMAIL.");
        return fail(unavailable, 503);
    }

    const rows = summaryRows(data)
        .map(
            ([label, value]) =>
                `<tr><td style="padding:8px;border-bottom:1px solid #ddd"><strong>${label}</strong></td><td style="padding:8px;border-bottom:1px solid #ddd">${escapeHtml(value).replace(/\n/g, "<br />")}</td></tr>`,
        )
        .join("");

    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: sender,
                to: [destination],
                reply_to: data.email,
                subject: `Nova reserva — ${data.name}`,
                html: `
                    <div style="font-family:Arial,sans-serif;color:#1F0905;line-height:1.6">
                      <h1 style="font-size:22px">Nova solicitação de reserva</h1>
                      <p>Pedido feito pelo site da Pousada Alvorada.</p>
                      <table style="border-collapse:collapse;width:100%;max-width:620px">${rows}</table>
                    </div>
                `,
            }),
            cache: "no-store",
        });

        if (!response.ok) {
            console.error("[reservas] Falha no Resend:", response.status, await response.text().catch(() => ""));
            return fail(unavailable, 502);
        }

        return NextResponse.json({ message: "Solicitação enviada com sucesso." });
    } catch (error) {
        console.error("[reservas] Erro de comunicação com o serviço de e-mail:", error);
        return fail(unavailable, 502);
    }
}

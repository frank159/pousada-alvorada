export const WHATSAPP_NUMBER = "5541996262562";

export const MAX_GUESTS = 2;

export const CABINS = [
    {
        id: "saudade",
        name: "Cabana Saudade",
        highlight: "Hidromassagem externa e churrasqueira",
        image: "/imgs/carrocel/1/1.jpg",
    },
    {
        id: "sorriso",
        name: "Cabana Sorriso",
        highlight: "Hidromassagem com vista para a natureza",
        image: "/imgs/carrocel/3/1.jpg",
    },
] as const;

export type CabinId = (typeof CABINS)[number]["id"];

export const EXTRAS = [
    { id: "basket", name: "Cesta surpresa", description: "Vinhos, iguarias locais e buquê de flores" },
    { id: "picnic", name: "Piquenique romântico", description: "Nas belezas do nosso espaço" },
    { id: "pet", name: "Vou levar meu pet", description: "Seu pet é bem-vindo" },
] as const;

export const OCCASIONS = ["Aniversário", "Pedido especial", "Celebrar o amor", "Outra"];

export type ReservationData = {
    cabin: CabinId | "";
    checkIn: string;
    checkOut: string;
    guests: string;
    basket: boolean;
    picnic: boolean;
    pet: boolean;
    occasion: string;
    name: string;
    phone: string;
    email: string;
    message: string;
    consent: boolean;
};

export const formatDate = (iso: string) => iso.split("-").reverse().join("/");

export function addDays(iso: string, days: number) {
    const date = new Date(`${iso}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export const countNights = (checkIn: string, checkOut: string) =>
    Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);

export function summaryRows(data: ReservationData): [string, string][] {
    const cabin = CABINS.find((item) => item.id === data.cabin)?.name ?? "";
    const extras = EXTRAS.filter((extra) => data[extra.id])
        .map((extra) => (extra.id === "pet" ? "Pet" : extra.name))
        .join(", ");
    const nights = countNights(data.checkIn, data.checkOut);

    return [
        ["Cabana", cabin],
        ["Chegada", formatDate(data.checkIn)],
        ["Saída", formatDate(data.checkOut)],
        ["Noites", String(nights)],
        ["Hóspedes", data.guests],
        ["Extras", extras || "Nenhum"],
        ["Ocasião", data.basket || data.picnic ? data.occasion : ""],
        ["Nome", data.name],
        ["Telefone", data.phone],
        ["E-mail", data.email],
        ["Observações", data.message],
    ].filter(([, value]) => value) as [string, string][];
}

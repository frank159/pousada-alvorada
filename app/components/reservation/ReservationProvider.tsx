"use client";

import {
    createContext,
    type FormEvent,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import Image from "next/image";
import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import Title from "../Title";
import SunRow from "../SunRow";
import { EASE } from "../../lib/motion";
import {
    addDays,
    CABINS,
    type CabinId,
    countNights,
    EXTRAS,
    MAX_GUESTS,
    OCCASIONS,
    type ReservationData,
    summaryRows,
    WHATSAPP_NUMBER,
} from "./reservationData";

type ReservationContextValue = {
    openReservation: (cabin?: CabinId, highlightBasket?: boolean) => void;
};

const EMPTY_FIELDS: ReservationData = {
    cabin: "",
    checkIn: "",
    checkOut: "",
    guests: String(MAX_GUESTS),
    basket: false,
    picnic: false,
    pet: false,
    occasion: "",
    name: "",
    phone: "",
    email: "",
    message: "",
    consent: false,
};

const ReservationContext = createContext<ReservationContextValue | null>(null);

export function useReservation() {
    const context = useContext(ReservationContext);

    if (!context) {
        throw new Error("useReservation deve ser usado dentro de ReservationProvider.");
    }

    return context;
}

function localDateString() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

const fieldClass =
    "h-11 w-full min-w-0 rounded-none border border-[#E1D5BF]/30 bg-transparent px-3 font-sans text-base font-light normal-case tracking-normal text-[#E1D5BF] outline-none transition-colors [color-scheme:dark] placeholder:text-[#E1D5BF]/40 focus:border-[#C8911F]";

const labelClass =
    "flex min-w-0 flex-col gap-2 font-alata text-xs uppercase tracking-[0.14em] text-[#E1D5BF]/80";

const legendClass = "mb-4 font-cinzel text-lg tracking-wide text-[#E1D5BF]";

const scrollbarClass =
    "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#E1D5BF]/25 [&::-webkit-scrollbar-thumb:hover]:bg-[#C8911F] [@supports_not_selector(::-webkit-scrollbar)]:[scrollbar-width:thin] [@supports_not_selector(::-webkit-scrollbar)]:[scrollbar-color:#5a3d33_transparent]";

const actionClass =
    "inline-flex cursor-pointer items-center justify-center border border-[#E1D5BF] px-6 py-2.5 font-sans text-base font-light tracking-wide text-[#E1D5BF] transition-colors duration-300 hover:bg-[#E1D5BF] hover:text-[#5C3E2E] disabled:cursor-wait disabled:opacity-50";

function ReservationModal({
    initialCabin,
    highlightBasket,
    onClose,
}: {
    initialCabin: CabinId | "";
    highlightBasket: boolean;
    onClose: () => void;
}) {
    const [fields, setFields] = useState<ReservationData>(() => ({
        ...EMPTY_FIELDS,
        cabin: initialCabin,
        basket: highlightBasket,
    }));
    const [website, setWebsite] = useState("");
    const [today] = useState(() => localDateString());
    const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const isSendingRef = useRef(false);

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !isSendingRef.current) {
                onClose();
            }
        };

        window.addEventListener("keydown", onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [onClose]);

    const updateField = <K extends keyof ReservationData>(key: K, value: ReservationData[K]) => {
        setFields((current) => ({ ...current, [key]: value }));
    };

    const updateCheckIn = (checkIn: string) => {
        setFields((current) => ({
            ...current,
            checkIn,
            checkOut: current.checkOut > checkIn ? current.checkOut : "",
        }));
    };

    const nights =
        fields.checkIn && fields.checkOut ? countNights(fields.checkIn, fields.checkOut) : 0;

    const whatsappUrl = () => {
        const text = [
            "Olá! Gostaria de reservar:",
            ...summaryRows(fields).map(([label, value]) => `${label}: ${value}`),
        ].join("\n");

        return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (status === "sending") return;

        try {
            isSendingRef.current = true;
            setStatus("sending");
            setErrorMessage("");

            const response = await fetch("/api/reservas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...fields, website }),
            });

            const result = (await response.json().catch(() => ({}))) as { message?: string };

            if (!response.ok) {
                throw new Error(result.message || "Não foi possível enviar sua solicitação.");
            }

            setStatus("success");
        } catch (error) {
            setStatus("error");
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Não foi possível enviar agora. Tente novamente em instantes.",
            );
        } finally {
            isSendingRef.current = false;
        }
    };

    return (
        <m.div
            className="fixed inset-0 z-[300] flex items-center justify-center bg-[#120503]/85 p-3 backdrop-blur-sm sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && status !== "sending") {
                    onClose();
                }
            }}
            role="presentation"
        >
            <m.section
                role="dialog"
                aria-modal="true"
                aria-label={highlightBasket ? "Reserve com cesta surpresa" : "Reserve sua cabana"}
                className="relative w-full max-w-[660px] border border-[#E1D5BF]/25 bg-[#1F0905] text-[#E1D5BF] shadow-2xl"
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.6, ease: EASE }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    disabled={status === "sending"}
                    aria-label="Fechar formulário de reserva"
                    className="absolute right-3 top-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center bg-[#1F0905] text-[#E1D5BF] transition-colors hover:text-[#C8911F] disabled:opacity-40"
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>

                <div
                    key={status === "success" ? "success" : "form"}
                    className={`max-h-[92dvh] overflow-y-auto overscroll-contain px-5 pb-8 pt-12 sm:px-10 ${scrollbarClass}`}
                >
                    {highlightBasket && status !== "success" && (
                        <div className="relative -mx-5 -mt-12 mb-6 h-48 sm:-mx-10 sm:h-60">
                            <Image
                                src="/imgs/surpresa02.png"
                                alt="Cesta surpresa com queijos, vinhos e frutas"
                                fill
                                sizes="(max-width: 660px) 100vw, 660px"
                                className="object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#1F0905] via-[#1F0905]/20 to-transparent" />
                        </div>
                    )}

                    <header className="flex flex-col items-center gap-4 text-center">
                        <Title
                            as="h2"
                            scriptFirstLetter
                            firstLetterMargin="0.1em"
                            className="text-[28px]! md:text-[38px]! [&>span]:text-[2em]"
                        >
                            {status === "success"
                                ? "Solicitação enviada"
                                : highlightBasket
                                  ? "Surpreenda quem você ama"
                                  : "Reserve sua cabana"}
                        </Title>
                        <p className="max-w-md font-sans text-sm font-light leading-relaxed text-[#E1D5BF]/80">
                            {status === "success"
                                ? "Recebemos seu pedido. Nossa equipe entrará em contato para confirmar a disponibilidade."
                                : highlightBasket
                                  ? "Cestas personalizadas com vinhos, iguarias locais e um delicado buquê de flores. A sua já está marcada: escolha a cabana e as datas."
                                  : "Escolha a cabana e as datas. A reserva é confirmada pela nossa equipe."}
                        </p>
                        <SunRow className="w-full" />
                    </header>

                    {status === "success" ? (
                        <div className="mt-6 flex flex-col items-center gap-8">
                            <dl className="w-full max-w-sm font-sans text-sm font-light">
                                {summaryRows(fields)
                                    .slice(0, 6)
                                    .map(([label, value]) => (
                                        <div key={label} className="flex justify-between gap-4 border-b border-[#E1D5BF]/15 py-2">
                                            <dt className="text-[#E1D5BF]/60">{label}</dt>
                                            <dd className="text-right">{value}</dd>
                                        </div>
                                    ))}
                            </dl>
                            <button type="button" onClick={onClose} className={actionClass}>
                                Fechar
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-9">
                            <fieldset>
                                <legend className={legendClass}>A cabana</legend>
                                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                    {CABINS.map((cabin) => (
                                        <label
                                            key={cabin.id}
                                            className="group flex cursor-pointer flex-col border border-[#E1D5BF]/20 transition-colors hover:border-[#E1D5BF]/50 has-[:checked]:border-[#C8911F] has-[:checked]:bg-[#C8911F]/10 has-[:focus-visible]:outline has-[:focus-visible]:outline-[#E1D5BF]"
                                        >
                                            <input
                                                type="radio"
                                                name="cabin"
                                                value={cabin.id}
                                                checked={fields.cabin === cabin.id}
                                                onChange={() => updateField("cabin", cabin.id)}
                                                required
                                                className="sr-only"
                                            />
                                            <span className="relative block aspect-[4/3] w-full overflow-hidden bg-[#3a1d14]">
                                                <Image
                                                    src={cabin.image}
                                                    alt=""
                                                    fill
                                                    sizes="(max-width: 640px) 45vw, 290px"
                                                    className="object-cover opacity-60 transition-opacity group-has-[:checked]:opacity-100"
                                                />
                                            </span>
                                            <span className="flex flex-col gap-1 p-3">
                                                <span className="font-cinzel text-sm sm:text-base">{cabin.name}</span>
                                                <span className="font-sans text-xs font-light text-[#E1D5BF]/70">
                                                    {cabin.highlight}
                                                </span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset>
                                <legend className={legendClass}>As datas</legend>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <label className={labelClass}>
                                        Chegada *
                                        <input
                                            type="date"
                                            className={fieldClass}
                                            min={today}
                                            value={fields.checkIn}
                                            onChange={(event) => updateCheckIn(event.target.value)}
                                            required
                                        />
                                    </label>
                                    <label className={labelClass}>
                                        Saída *
                                        <input
                                            type="date"
                                            className={fieldClass}
                                            min={addDays(fields.checkIn || today, 1)}
                                            value={fields.checkOut}
                                            onChange={(event) => updateField("checkOut", event.target.value)}
                                            required
                                        />
                                    </label>
                                    <label className={labelClass}>
                                        Hóspedes *
                                        <select
                                            className={fieldClass}
                                            value={fields.guests}
                                            onChange={(event) => updateField("guests", event.target.value)}
                                        >
                                            {Array.from({ length: MAX_GUESTS }, (_, index) => index + 1).map((number) => (
                                                <option key={number} value={number} className="bg-[#1F0905]">
                                                    {number} {number === 1 ? "pessoa" : "pessoas"}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                </div>
                                <p aria-live="polite" className="mt-3 font-sans text-xs font-light text-[#E1D5BF]/60">
                                    {nights > 0 && `${nights} ${nights === 1 ? "noite" : "noites"} · `}
                                    Check-in às 14h e check-out às 12h.
                                </p>
                            </fieldset> (opcional)

                            <fieldset>
                                <legend className={legendClass}>Para surpreender</legend>
                                <div className={`grid gap-3 ${highlightBasket ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
                                    {EXTRAS.map((extra) => {
                                        const featured = highlightBasket && extra.id === "basket";

                                        return (
                                        <label
                                            key={extra.id}
                                            className={`flex cursor-pointer items-start gap-3 border border-[#E1D5BF]/20 p-3 transition-colors hover:border-[#E1D5BF]/50 has-[:checked]:border-[#C8911F] has-[:checked]:bg-[#C8911F]/10 ${featured ? "border-[#C8911F]! p-5! sm:col-span-2" : ""}`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={fields[extra.id]}
                                                onChange={(event) => updateField(extra.id, event.target.checked)}
                                                className="mt-1 shrink-0 accent-[#C8911F] [color-scheme:dark]"
                                            />
                                            <span className="flex flex-col gap-1">
                                                <span className={featured ? "font-cinzel text-xl" : "font-alata text-sm"}>{extra.name}</span>
                                                <span className="font-sans text-xs font-light text-[#E1D5BF]/70">
                                                    {extra.description}
                                                </span>
                                                {featured && (
                                                    <span className="mt-1 font-alata text-xs uppercase tracking-[0.14em] text-[#C8911F]">
                                                        {fields.basket ? "Incluída no seu pedido" : "Toque para incluir"}
                                                    </span>
                                                )}
                                            </span>
                                        </label>
                                        );
                                    })}
                                </div>
                                {(fields.basket || fields.picnic) && (
                                    <label className={`${labelClass} mt-4`}>
                                        Qual é a ocasião?
                                        <select
                                            className={fieldClass}
                                            value={fields.occasion}
                                            onChange={(event) => updateField("occasion", event.target.value)}
                                        >
                                            <option value="" className="bg-[#1F0905]">Prefiro não informar</option>
                                            {OCCASIONS.map((occasion) => (
                                                <option key={occasion} value={occasion} className="bg-[#1F0905]">
                                                    {occasion}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                            </fieldset>

                            <fieldset>
                                <legend className={legendClass}>Seus dados</legend>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className={`${labelClass} sm:col-span-2`}>
                                        Nome completo *
                                        <input
                                            className={fieldClass}
                                            autoComplete="name"
                                            placeholder="Seu nome"
                                            maxLength={120}
                                            value={fields.name}
                                            onChange={(event) => updateField("name", event.target.value)}
                                            required
                                        />
                                    </label>
                                    <label className={labelClass}>
                                        WhatsApp *
                                        <input
                                            type="tel"
                                            className={fieldClass}
                                            autoComplete="tel"
                                            placeholder="(41) 99999-9999"
                                            maxLength={30}
                                            value={fields.phone}
                                            onChange={(event) => updateField("phone", event.target.value)}
                                            required
                                        />
                                    </label>
                                    <label className={labelClass}>
                                        E-mail *
                                        <input
                                            type="email"
                                            className={fieldClass}
                                            autoComplete="email"
                                            placeholder="voce@email.com"
                                            maxLength={254}
                                            value={fields.email}
                                            onChange={(event) => updateField("email", event.target.value)}
                                            required
                                        />
                                    </label>
                                    <label className={`${labelClass} sm:col-span-2`}>
                                        Observações
                                        <textarea
                                            className={`${fieldClass} h-auto min-h-24 resize-y py-2.5`}
                                            placeholder="Conte algo que devemos saber."
                                            maxLength={1500}
                                            rows={3}
                                            value={fields.message}
                                            onChange={(event) => updateField("message", event.target.value)}
                                        />
                                    </label>
                                </div>
                            </fieldset>

                            <label aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
                                Não preencher
                                <input
                                    tabIndex={-1}
                                    autoComplete="off"
                                    value={website}
                                    onChange={(event) => setWebsite(event.target.value)}
                                />
                            </label>

                            <div className="flex flex-col items-center gap-5 border-t border-[#E1D5BF]/20 pt-6">
                                <label className="flex cursor-pointer items-start gap-3 font-sans text-xs font-light leading-relaxed text-[#E1D5BF]/80">
                                    <input
                                        type="checkbox"
                                        checked={fields.consent}
                                        onChange={(event) => updateField("consent", event.target.checked)}
                                        required
                                        className="mt-0.5 shrink-0 accent-[#C8911F] [color-scheme:dark]"
                                    />
                                    Concordo que meus dados sejam utilizados pela Pousada Alvorada para tratar esta solicitação. *
                                </label>

                                {status === "error" && (
                                    <div role="alert" className="w-full border border-[#C8911F]/70 p-3 text-center font-sans text-sm font-light">
                                        <p>{errorMessage}</p>
                                        <a
                                            href={whatsappUrl()}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-2 inline-block text-[#C8911F] underline underline-offset-4"
                                        >
                                            Enviar pelo WhatsApp
                                        </a>
                                    </div>
                                )}

                                <button type="submit" disabled={status === "sending"} className={actionClass}>
                                    {status === "sending"
                                        ? "Enviando..."
                                        : highlightBasket && fields.basket
                                          ? "Reservar com cesta"
                                          : "Solicitar reserva"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </m.section>
        </m.div>
    );
}

export default function ReservationProvider({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const [initialCabin, setInitialCabin] = useState<CabinId | "">("");
    const [highlightBasket, setHighlightBasket] = useState(false);
    const [modalInstance, setModalInstance] = useState(0);
    const hasHistoryEntryRef = useRef(false);

    useEffect(() => {
        const handlePopState = () => {
            if (!hasHistoryEntryRef.current) return;

            hasHistoryEntryRef.current = false;
            setOpen(false);
        };

        window.addEventListener("popstate", handlePopState);

        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    const openReservation = useCallback((cabin?: CabinId, basket = false) => {
        if (!hasHistoryEntryRef.current) {
            window.history.pushState({ reservationModal: true }, "");
            hasHistoryEntryRef.current = true;
        }

        setInitialCabin(cabin ?? "");
        setHighlightBasket(basket);
        setModalInstance((current) => current + 1);
        setOpen(true);
    }, []);

    const closeReservation = useCallback(() => {
        setOpen(false);

        if (hasHistoryEntryRef.current) {
            hasHistoryEntryRef.current = false;
            window.history.back();
        }
    }, []);

    const contextValue = useMemo(() => ({ openReservation }), [openReservation]);

    return (
        <ReservationContext.Provider value={contextValue}>
            {children}

            <LazyMotion features={domAnimation}>
                <AnimatePresence>
                    {open && (
                        <ReservationModal
                            key={modalInstance}
                            initialCabin={initialCabin}
                            highlightBasket={highlightBasket}
                            onClose={closeReservation}
                        />
                    )}
                </AnimatePresence>
            </LazyMotion>
        </ReservationContext.Provider>
    );
}

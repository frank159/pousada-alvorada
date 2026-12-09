"use client";

import type { ReactNode } from "react";
import Button from "../Button";
import type { CabinId } from "./reservationData";
import { useReservation } from "./ReservationProvider";

export default function ReserveButton({
    cabin,
    basket,
    className,
    children = "Fazer reserva",
}: {
    cabin?: CabinId;
    basket?: boolean;
    className?: string;
    children?: ReactNode;
}) {
    const { openReservation } = useReservation();

    return (
        <Button
            href="#reservar"
            aria-haspopup="dialog"
            className={className}
            onClick={(event) => {
                event.preventDefault();
                openReservation(cabin, basket);
            }}
        >
            {children}
        </Button>
    );
}

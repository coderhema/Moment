"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/lime/ui/button";
import { CopyButton } from "@/components/lime/ui/copy-button";

export function GalleryQr({ eventId }: { eventId: string }) {
  const [dataUrl, setDataUrl] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const url = `${window.location.origin}/gallery?event=${eventId}`;
    setLink(url);
    QRCode.toDataURL(url, { width: 640, margin: 3, errorCorrectionLevel: "M" })
      .then(setDataUrl)
      .catch(() => setError("The QR code could not be generated. Copy the gallery link instead."));
  }, [eventId]);

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="flex size-44 shrink-0 items-center justify-center rounded-panel border border-line bg-surface p-4">
        {dataUrl ? <Image src={dataUrl} alt={`QR code linking to the ${eventId} gallery`} width={144} height={144} unoptimized /> : <p className="text-sm text-fg-2">Generating QR…</p>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <p className="text-sm text-fg-2">Point a phone camera at the code to open the attendee gallery. This link works on the device running this prototype.</p>
        <div className="flex flex-wrap gap-2">
          <CopyButton value={link} disabled={!link}>Copy gallery link</CopyButton>
          <Button variant="outline" disabled={!dataUrl} render={<a href={dataUrl} download={`moment-${eventId}-qr.png`} />}>Download QR</Button>
          <Button variant="ghost" render={<Link href={`/gallery?event=${eventId}`} />}>Open gallery</Button>
        </div>
        {error && <p className="text-sm text-danger-text" role="alert">{error}</p>}
      </div>
    </div>
  );
}

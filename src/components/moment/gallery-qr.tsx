import * as QRCode from "qrcode";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack, HStack } from "@astryxdesign/core/Stack";
import { Icon } from "@astryxdesign/core/Icon";
import { ClipboardDocumentIcon, ArrowDownTrayIcon, QrCodeIcon, CheckIcon } from "@heroicons/react/24/outline";
export function GalleryQr() {
  const [link, setLink] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [image, setImage] = useState("");
  useEffect(() => { const base = process.env.NEXT_PUBLIC_MOMENT_BASE_URL || window.location.origin; const url = `${base.replace(/\/$/, "")}/gallery`; QRCode.toDataURL(url, { width: 440, margin: 2, color: { dark: "#241832", light: "#fffbff" } }).then((value) => { setLink(url); setImage(value); }).catch(() => setNotice("QR generation could not finish. You can still copy the gallery link.")); }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setNotice("Gallery link copied."); setTimeout(() => setCopied(false), 1800); } catch { setNotice("Copy is unavailable here. Select the gallery link manually."); } };
  const download = () => { if (!image) return; const a = document.createElement("a"); a.href = image; a.download = "moment-mara-jon-gallery-qr.png"; a.click(); setNotice("QR image download started."); };
  return <Card><VStack gap={4} className="moment-qr-panel"><VStack gap={2}><Icon icon={QrCodeIcon} size="lg" /><Heading level={2}>One scan. Every moment.</Heading><Text color="secondary">Share Mara & Jon’s gallery with a QR code or a private link.</Text></VStack><div className="moment-qr-frame">{image ? <Image src={image} unoptimized width={440} height={440} alt="QR code linking to the Mara and Jon sample event gallery" /> : <span aria-hidden>Preparing your QR code…</span>}</div><p className="moment-qr-link">{link || "Your local gallery link"}</p><HStack gap={3} wrap="wrap" justify="center"><Button label={copied ? "Copied" : "Copy gallery link"} variant="secondary" icon={<Icon icon={copied ? CheckIcon : ClipboardDocumentIcon} />} onClick={copy} /><Button label="Download QR code" variant="secondary" icon={<Icon icon={ArrowDownTrayIcon} />} onClick={download} isDisabled={!image} /></HStack>{notice && <Text role="status">{notice}</Text>}<Text type="supporting" color="secondary">This code opens the sample gallery in the current app. Set NEXT_PUBLIC_MOMENT_BASE_URL for a deployed gallery. No live access control is applied.</Text></VStack></Card>;
}

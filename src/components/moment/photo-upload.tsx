"use client";
import { useEffect, useRef, useState } from "react";
import { VStack } from "@astryxdesign/core/Stack";
import { HStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Button } from "@astryxdesign/core/Button";
import { Thumbnail } from "@astryxdesign/core/Thumbnail";
import { Banner } from "@astryxdesign/core/Banner";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Icon } from "@astryxdesign/core/Icon";
import { PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";

type LocalPhoto = { id: string; file: File; url: string };
export function PhotoUpload({ onChange }: { onChange: (count: number) => void }) {
  const [files, setFiles] = useState<LocalPhoto[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const items = useRef<LocalPhoto[]>([]);
  useEffect(() => () => items.current.forEach((photo) => URL.revokeObjectURL(photo.url)), []);
  function add(selected: File[]) {
    setNotice("");
    const supported = selected.filter((file) => ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type) && file.size <= 10 * 1024 * 1024);
    const skipped = selected.length - supported.length;
    const unique = supported.filter((file) => !items.current.some((photo) => photo.file.name === file.name && photo.file.size === file.size));
    setError(skipped ? `${skipped} file${skipped === 1 ? " was" : "s were"} skipped. Choose JPEG, PNG, GIF or WebP images under 10 MB.` : "");
    const added = unique.map((file, index) => ({ id: `local-${Date.now()}-${index}`, file, url: URL.createObjectURL(file) }));
    const next = [...items.current, ...added];
    items.current = next;
    setFiles(next);
    onChange(next.length);
  }
  function remove(id: string) {
    const next = items.current.filter((photo) => {
      if (photo.id === id) URL.revokeObjectURL(photo.url);
      return photo.id !== id;
    });
    items.current = next;
    setFiles(next);
    onChange(next.length);
    setNotice(`${next.length} photo${next.length === 1 ? "" : "s"} ready to add.`);
  }
  return <VStack gap={4}>
    <VStack gap={2}><Heading level={3}>Choose your photographs</Heading><Text color="secondary">Select a whole set at once. Preview, remove or add more before adding them to this browser session.</Text></VStack>
    <FileInput mode="dropzone" accept="image/jpeg,image/png,image/gif,image/webp" isMultiple maxSize={10 * 1024 * 1024} maxFiles={30} value={files.map((photo) => photo.file)} onChange={(selected) => add(Array.isArray(selected) ? selected : selected ? [selected] : [])} label="Event photographs" isLabelHidden description="JPEG, PNG, GIF or WebP · up to 10 MB each" placeholder="Drop photographs here or choose files" />
    {error && <Banner status="error" title="Some files could not be added" description={error} isDismissable onDismiss={() => setError("")} />}
    {files.length > 0 && <VStack gap={3}><HStack justify="between" align="center" wrap="wrap" gap={3}><Heading level={4}>{files.length} selected photograph{files.length === 1 ? "" : "s"}</Heading><Text color="secondary">Local preview only</Text></HStack><div className="moment-upload-files">{files.map((photo) => <div key={photo.id} className="moment-upload-item"><Thumbnail src={photo.url} alt={photo.file.name} /><span title={photo.file.name}>{photo.file.name}</span><Button variant="ghost" icon={<Icon icon={XMarkIcon} size="sm" />} aria-label={`Remove ${photo.file.name}`} onClick={() => remove(photo.id)} label={`Remove ${photo.file.name}`} isIconOnly /></div>)}</div><div className="moment-toolbar"><Button label="Clear selection" variant="ghost" onClick={() => { items.current.forEach((photo) => URL.revokeObjectURL(photo.url)); items.current = []; setFiles([]); onChange(0); setNotice("Selection cleared."); }} /><Button label="Add to local preview" icon={<Icon icon={PhotoIcon} />} onClick={() => setNotice(`${files.length} photograph${files.length === 1 ? "" : "s"} added to this local preview. Nothing has left your browser.`)} /></div></VStack>}
    <div aria-live="polite">{notice && <Banner status="success" title={notice} description="A connected upload service will be needed to save these photographs permanently." />}</div>
  </VStack>;
}




